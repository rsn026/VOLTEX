/**
 * Audio engine (Web Audio API).
 * The player's engine is a recorded Audi V8, looped and pitched by the car's
 * state. Tyres, braking, off-road, wind, nitrous and the one-shot cues are
 * synthesised, so they need no asset files.
 */

import { RACE_MUSIC_RATE, renderRaceMusic } from "@/lib/raceMusic";
import { DEFAULT_SETTINGS } from "@/lib/settings";
import engineSampleUrl from "@assets/freesound_community-audi-v8-acceleration-sound-6067_1778927054664.mp3";

/** Fundamental of the looped engine recording, used to tune the layer under it. */
const ENGINE_BASE_HZ = 67;

export interface DrivingSound {
  /** m/s, unsigned. */
  speed: number;
  /** m/s, without boost. */
  maxSpeed: number;
  throttle: boolean;
  braking: boolean;
  /** -1 to 1. */
  steer: number;
  offTrack: boolean;
  boost: boolean;
}

interface Layer {
  gain: GainNode;
  filter: BiquadFilterNode;
}

/** Every looping voice of one race. Built once, then only modulated. */
interface RaceVoices {
  bus: GainNode;
  engine: Layer;
  engineSource: AudioBufferSourceNode | null;
  sub: OscillatorNode;
  subLayer: Layer;
  squeal: OscillatorNode;
  squealGain: GainNode;
  skid: Layer;
  brake: Layer;
  road: Layer;
  wind: Layer;
  nitro: Layer;
  sources: AudioScheduledSourceNode[];
  boosting: boolean;
}

/** Level of the menu synth bed at the default music volume. */
const MENU_MUSIC_LEVEL = 0.07;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;

  private engineBuffer: AudioBuffer | null = null;
  private engineBufferLoading: Promise<AudioBuffer> | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private race: RaceVoices | null = null;

  private musicVolume = DEFAULT_SETTINGS.musicVolume;
  // Race soundtrack: source → fade → duck → volume → master.
  private trackBuffer: AudioBuffer | null = null;
  private trackSource: AudioBufferSourceNode | null = null;
  private trackFade: GainNode | null = null;
  private trackDuck: GainNode | null = null;
  private trackVolume: GainNode | null = null;
  private trackState: "playing" | "paused" | "off" = "off";
  private trackStartedAt = 0;
  private trackOffset = 0;

  private init() {
    if (this.ctx) return;
    this.ctx = new AudioContext();
    // A limiter keeps stacked effects from clipping.
    const limiter = this.ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.ratio.value = 8;
    limiter.connect(this.ctx.destination);
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 1;
    this.masterGain.connect(limiter);

    this.trackVolume = this.ctx.createGain();
    this.trackVolume.gain.value = this.musicVolume;
    this.trackVolume.connect(this.masterGain);
    this.trackDuck = this.ctx.createGain();
    this.trackDuck.connect(this.trackVolume);

    // Two seconds of white noise, the raw material for most effects.
    const len = this.ctx.sampleRate * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    // Nothing should keep droning while the tab is in the background.
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) void this.ctx?.suspend();
      else void this.ctx?.resume();
    });
  }

  private ensureCtxRunning() {
    if (!document.hidden && this.ctx?.state === "suspended") void this.ctx.resume();
  }

  /**
   * Unlock the AudioContext synchronously inside a user gesture (click/touch/keydown).
   * Must be called from a real DOM event handler — otherwise Safari/iOS keep the
   * context suspended forever and no sounds will play.
   */
  unlock() {
    this.init();
    this.ensureCtxRunning();
    // Schedule a 1-sample silent buffer to confirm the context is live
    if (this.ctx && this.masterGain) {
      const buf = this.ctx.createBuffer(1, 1, 22050);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.connect(this.masterGain);
      src.start(0);
    }
  }

  // ─── Engine sample ─────────────────────────────────────────────────────────

  private async loadEngineBuffer(): Promise<AudioBuffer> {
    if (this.engineBuffer) return this.engineBuffer;
    if (this.engineBufferLoading) return this.engineBufferLoading;
    if (!this.ctx) throw new Error("AudioContext not initialised");
    const ctx = this.ctx;
    const loading = (async () => {
      try {
        const res = await fetch(engineSampleUrl);
        const arr = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arr);
        const looped = this.buildSeamlessLoop(ctx, decoded, 7.7, 1.2, 0.15);
        this.engineBuffer = looped;
        return looped;
      } finally {
        this.engineBufferLoading = null;
      }
    })();
    this.engineBufferLoading = loading;
    return loading;
  }

  /**
   * Build a seamlessly loopable buffer of length `loopSec` from a steady
   * mid-region of `src` starting at `startSec`. We require `fadeSec` extra
   * samples AFTER the loop region in the source, and overlap-add them into
   * the head of the loop. Result: when playback wraps from the last sample
   * of the output to the first sample, the audio continues with the same
   * source sample-to-next-sample transition the original recording had at
   * `startSample + loopLen - 1 → startSample + loopLen`. No click, no pitch
   * reset.
   */
  private buildSeamlessLoop(
    ctx: AudioContext,
    src: AudioBuffer,
    startSec: number,
    loopSec: number,
    fadeSec: number
  ): AudioBuffer {
    const sr = src.sampleRate;
    const startSample = Math.max(0, Math.floor(startSec * sr));
    let loopLen = Math.max(1, Math.floor(loopSec * sr));
    let fadeLen = Math.max(1, Math.floor(fadeSec * sr));
    // Ensure we have loopLen + fadeLen samples of source available.
    const available = src.length - startSample;
    if (loopLen + fadeLen > available) {
      loopLen = Math.max(1, available - fadeLen);
      if (loopLen < fadeLen) {
        fadeLen = Math.max(1, Math.floor(loopLen / 3));
        loopLen = Math.max(1, available - fadeLen);
      }
    }
    if (fadeLen > Math.floor(loopLen / 2)) fadeLen = Math.floor(loopLen / 2);
    const channels = src.numberOfChannels;
    const out = ctx.createBuffer(channels, loopLen, sr);
    for (let c = 0; c < channels; c++) {
      const s = src.getChannelData(c);
      const d = out.getChannelData(c);
      // Body: copy natural samples [startSample, startSample + loopLen).
      for (let i = 0; i < loopLen; i++) d[i] = s[startSample + i];
      // Overlap-add the post-loop continuation into the head of the loop so
      // the wrap d[loopLen-1] → d[0] matches the original recording's
      // src[start+loopLen-1] → src[start+loopLen] transition.
      //   At i=0:           d[0]            ≈ src[start+loopLen]      (continuation)
      //   At i=fadeLen-1:   d[fadeLen-1]    ≈ src[start+fadeLen-1]    (natural body)
      // Equal-power (sin²+cos²=1) keeps perceived loudness flat through the blend.
      for (let i = 0; i < fadeLen; i++) {
        const t = (i + 1) / (fadeLen + 1);
        const headGain = Math.sin((t * Math.PI) / 2); // 0 → 1
        const tailGain = Math.cos((t * Math.PI) / 2); // 1 → 0
        const headSample = s[startSample + i];
        const tailSample = s[startSample + loopLen + i];
        d[i] = headSample * headGain + tailSample * tailGain;
      }
    }
    return out;
  }

  // ─── Race voices ───────────────────────────────────────────────────────────

  private layer(bus: AudioNode, type: BiquadFilterType, frequency: number, q: number): Layer {
    const filter = this.ctx!.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = this.ctx!.createGain();
    gain.gain.value = 0;
    filter.connect(gain);
    gain.connect(bus);
    return { filter, gain };
  }

  /** Start the engine at idle and arm the other loops. Safe to call again. */
  startRace() {
    this.init();
    this.ensureCtxRunning();
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || this.race) return;
    // Deferred so the countdown screen paints first.
    setTimeout(() => this.loadTrack(), 50);

    const bus = ctx.createGain();
    bus.connect(this.masterGain);

    const noise = () => {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      src.start(0, Math.random());
      return src;
    };
    const osc = (type: OscillatorType, hz: number) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = hz;
      o.start();
      return o;
    };

    const skid = this.layer(bus, "bandpass", 1900, 7);
    const brake = this.layer(bus, "bandpass", 3400, 3);
    const road = this.layer(bus, "lowpass", 220, 0.7);
    const wind = this.layer(bus, "highpass", 900, 0.4);
    const nitro = this.layer(bus, "bandpass", 1200, 0.8);
    const noises = [skid, brake, road, wind, nitro].map((l) => {
      const src = noise();
      src.connect(l.filter);
      return src;
    });

    // Tonal part of a sliding tyre, with a little wobble.
    const squeal = osc("triangle", 920);
    const wobble = osc("sine", 13);
    const wobbleDepth = ctx.createGain();
    wobbleDepth.gain.value = 45;
    wobble.connect(wobbleDepth);
    wobbleDepth.connect(squeal.frequency);
    const squealGain = ctx.createGain();
    squealGain.gain.value = 0;
    squeal.connect(squealGain);
    squealGain.connect(bus);

    const sub = osc("sawtooth", ENGINE_BASE_HZ * 0.75);
    const subLayer = this.layer(bus, "lowpass", 260, 0.8);
    sub.connect(subLayer.filter);

    const race: RaceVoices = {
      bus,
      engine: this.layer(bus, "lowpass", 1100, 0.6),
      engineSource: null,
      sub, subLayer, squeal, squealGain, skid, brake, road, wind, nitro,
      sources: [...noises, squeal, wobble, sub],
      boosting: false,
    };
    this.race = race;

    this.loadEngineBuffer()
      .then((buffer) => {
        if (this.race !== race) return; // The race ended while loading.
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        src.playbackRate.value = 0.75;
        src.connect(race.engine.filter);
        src.start();
        race.engineSource = src;
        race.sources.push(src);
        race.engine.gain.gain.setTargetAtTime(0.17, ctx.currentTime, 0.25);
      })
      .catch((err) => console.warn("Engine sound could not be loaded", err));
  }

  /** Called every frame with what the car is really doing. */
  updateDriving(d: DrivingSound) {
    const race = this.race;
    const ctx = this.ctx;
    if (!race || !ctx) return;
    this.ensureCtxRunning();
    const t = ctx.currentTime;
    const to = (p: AudioParam, value: number, smooth: number) => p.setTargetAtTime(value, t, smooth);

    const ratio = clamp01(d.speed / Math.max(1, d.maxSpeed));
    const load = d.throttle ? 1 : 0;

    // No gearbox in the game, so revs follow speed continuously, lifting with
    // throttle and falling away more slowly when it is released.
    const rate = 0.75 + 1.45 * Math.pow(ratio, 0.8) + 0.16 * load + (d.boost ? 0.15 : 0);
    const revSmooth = d.throttle ? 0.09 : 0.22;
    if (race.engineSource) {
      to(race.engineSource.playbackRate, rate, revSmooth);
      to(race.engine.gain.gain, 0.17 + 0.17 * load + 0.14 * ratio, 0.1);
      to(race.engine.filter.frequency, 800 + 3200 * load + 2600 * ratio, 0.12);
    }
    to(race.sub.frequency, ENGINE_BASE_HZ * rate, revSmooth);
    to(race.subLayer.gain.gain, 0.04 + 0.05 * load, 0.1);

    // Tyres slide when turned hard at high speed.
    const kmh = d.speed * 3.6;
    const slide = clamp01((Math.abs(d.steer) - 0.55) / 0.45) * clamp01((kmh - 140) / 120) * (d.offTrack ? 0 : 1);
    to(race.skid.gain.gain, 0.32 * slide, slide > 0 ? 0.06 : 0.1);
    to(race.squealGain.gain, 0.025 * slide, 0.08);
    to(race.squeal.frequency, 820 + 260 * ratio, 0.15);

    const braking = d.braking && !d.offTrack ? clamp01((kmh - 25) / 160) : 0;
    to(race.brake.gain.gain, 0.2 * braking, braking > 0 ? 0.04 : 0.08);
    to(race.brake.filter.frequency, 2300 + 1500 * ratio, 0.1);

    const rumble = d.offTrack ? clamp01(kmh / 90) : 0;
    to(race.road.gain.gain, 0.6 * rumble + 0.05 * ratio, 0.08);
    to(race.road.filter.frequency, d.offTrack ? 420 : 200, 0.1);

    // Step the music back while tyres, brakes or nitrous need to be heard.
    if (this.trackDuck) to(this.trackDuck.gain, slide > 0 || braking > 0 || rumble > 0 || d.boost ? 0.65 : 1, 0.25);

    to(race.wind.gain.gain, 0.07 * ratio * ratio, 0.2);

    if (d.boost && !race.boosting) this.burst(900, 4200, 0.3, 0.55);
    race.boosting = d.boost;
    to(race.nitro.gain.gain, d.boost ? 0.14 : 0, d.boost ? 0.08 : 0.2);
    to(race.nitro.filter.frequency, d.boost ? 2600 : 900, 0.3);
  }

  setRacePaused(paused: boolean) {
    if (!this.race || !this.ctx) return;
    this.race.bus.gain.setTargetAtTime(paused ? 0 : 1, this.ctx.currentTime, 0.04);
  }

  /** Fade out and release every race voice. */
  stopRace() {
    this.setRaceMusic("off");
    const race = this.race;
    if (!race || !this.ctx) return;
    this.race = null;
    const t = this.ctx.currentTime;
    race.bus.gain.cancelScheduledValues(t);
    race.bus.gain.setTargetAtTime(0, t, 0.15);
    for (const src of race.sources) src.stop(t + 0.8);
    setTimeout(() => race.bus.disconnect(), 1000);
  }

  // ─── Race soundtrack ───────────────────────────────────────────────────────

  /** Builds the loop once; takes a fraction of a second, during the countdown. */
  private loadTrack() {
    if (this.trackBuffer || !this.ctx) return;
    const samples = renderRaceMusic();
    this.trackBuffer = this.ctx.createBuffer(1, samples.length, RACE_MUSIC_RATE);
    this.trackBuffer.copyToChannel(samples, 0);
  }

  /** "paused" keeps the place in the track; "off" rewinds it. */
  setRaceMusic(state: "playing" | "paused" | "off") {
    if (state === this.trackState) return;
    const before = this.trackState;
    this.trackState = state;
    if (state === "playing") {
      this.cue();
      this.loadTrack();
      this.playTrack(before === "paused" ? 0.25 : 0.7);
      return;
    }
    if (state === "off") this.trackOffset = 0;
    const ctx = this.ctx;
    const source = this.trackSource;
    const fade = this.trackFade;
    if (!ctx || !source || !fade || !this.trackBuffer) return;
    const t = ctx.currentTime;
    if (state === "paused") {
      this.trackOffset = (this.trackOffset + t - this.trackStartedAt) % this.trackBuffer.duration;
    }
    const smooth = state === "paused" ? 0.07 : 0.4;
    fade.gain.cancelScheduledValues(t);
    fade.gain.setTargetAtTime(0, t, smooth);
    source.stop(t + smooth * 5);
    source.onended = () => fade.disconnect();
    this.trackSource = null;
    this.trackFade = null;
  }

  private playTrack(fadeIn = 0.7) {
    const ctx = this.ctx;
    if (!ctx || !this.trackDuck || !this.trackBuffer || this.trackSource) return;
    const fade = ctx.createGain();
    fade.gain.value = 0;
    fade.gain.setTargetAtTime(1, ctx.currentTime, fadeIn);
    fade.connect(this.trackDuck);
    const source = ctx.createBufferSource();
    source.buffer = this.trackBuffer;
    source.loop = true;
    source.connect(fade);
    source.start(0, this.trackOffset);
    this.trackSource = source;
    this.trackFade = fade;
    this.trackStartedAt = ctx.currentTime;
  }

  /** 0 to 1, shared by the menu and race music. */
  setMusicVolume(volume: number) {
    this.musicVolume = clamp01(volume);
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.trackVolume?.gain.setTargetAtTime(this.musicVolume, t, 0.05);
    this.musicGain?.gain.setTargetAtTime(this.menuMusicLevel(), t, 0.05);
  }

  private menuMusicLevel() {
    return (MENU_MUSIC_LEVEL * this.musicVolume) / DEFAULT_SETTINGS.musicVolume;
  }

  // ─── One-shot cues ─────────────────────────────────────────────────────────

  private tone(hz: number, at: number, length: number, volume: number, type: OscillatorType = "sine") {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime + at;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = hz;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + length + 0.05);
  }

  /** A swept whoosh of noise. */
  private burst(fromHz: number, toHz: number, volume: number, length: number) {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(fromHz, t);
    filter.frequency.exponentialRampToValueAtTime(toHz, t + length);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(t);
    src.stop(t + length + 0.05);
  }

  private cue() {
    this.init();
    this.ensureCtxRunning();
  }

  /** 3, 2, 1 beeps, then a horn chord on GO. */
  playCountdownBeep(isFinal: boolean) {
    this.cue();
    if (!isFinal) {
      this.tone(440, 0, 0.22, 0.22, "square");
      return;
    }
    for (const hz of [440, 554.37, 659.25]) this.tone(hz * 2, 0, 0.7, 0.1, "sawtooth");
    this.tone(220, 0, 0.7, 0.18, "square");
    this.burst(500, 3000, 0.2, 0.6);
  }

  playBoostPickup() {
    this.cue();
    this.tone(660, 0, 0.12, 0.14, "triangle");
    this.tone(990, 0.08, 0.2, 0.14, "triangle");
  }

  playLap(isFinalLap: boolean) {
    this.cue();
    this.tone(784, 0, 0.18, 0.16, "triangle");
    this.tone(1046.5, 0.12, 0.3, 0.16, "triangle");
    if (isFinalLap) this.tone(1318.5, 0.24, 0.45, 0.16, "triangle");
  }

  /** A full fanfare for a win, a shorter flourish otherwise. */
  playFinish(won: boolean) {
    this.cue();
    this.burst(2500, 400, 0.18, 0.7);
    const notes = won ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 659.25, 783.99];
    notes.forEach((hz, i) => this.tone(hz, i * 0.13, 0.45, 0.17, "triangle"));
    if (won) for (const hz of [523.25, 659.25, 783.99, 1046.5]) this.tone(hz, 0.55, 1.1, 0.09, "sawtooth");
  }

  playUIClick() {
    this.cue();
    this.tone(1500, 0, 0.045, 0.07, "triangle");
  }

  // ─── Background music (synthwave loop) ─────────────────────────────────────

  private musicGain: GainNode | null = null;
  private musicNodes: { osc: OscillatorNode; gain: GainNode; lfo?: OscillatorNode; lfoGain?: GainNode }[] = [];
  private musicTimer: number | null = null;
  private musicRunning = false;

  startMusic() {
    this.init();
    this.ensureCtxRunning();
    if (this.musicRunning || !this.ctx || !this.masterGain) return;
    this.musicRunning = true;

    const ctx = this.ctx;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(this.masterGain);
    out.gain.setTargetAtTime(this.menuMusicLevel(), ctx.currentTime, 1.2);
    this.musicGain = out;

    // Soft-clip / warm filter for the whole bed
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 2400;
    lp.Q.value = 0.4;
    lp.connect(out);

    // ── Pad: two slightly detuned saws through the LP, gentle LFO on cutoff
    const padFreqs = [
      [110.0, 110.6],   // A2
      [130.81, 131.5],  // C3
      [98.0, 98.5],     // G2
      [123.47, 124.1],  // B2
    ];
    const padBus = ctx.createGain();
    padBus.gain.value = 0.22;
    padBus.connect(lp);

    let chordIdx = 0;
    const padOscA = ctx.createOscillator();
    const padOscB = ctx.createOscillator();
    padOscA.type = "sawtooth";
    padOscB.type = "sawtooth";
    padOscA.frequency.value = padFreqs[0][0];
    padOscB.frequency.value = padFreqs[0][1];
    padOscA.connect(padBus);
    padOscB.connect(padBus);
    padOscA.start();
    padOscB.start();

    // LFO on filter cutoff for movement
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.12;
    lfoGain.gain.value = 600;
    lfo.connect(lfoGain);
    lfoGain.connect(lp.frequency);
    lfo.start();

    this.musicNodes.push(
      { osc: padOscA, gain: padBus },
      { osc: padOscB, gain: padBus },
      { osc: lfo, gain: lfoGain, lfo, lfoGain },
    );

    // ── Bass: square one octave below the chord root, sequenced
    const bassGain = ctx.createGain();
    bassGain.gain.value = 0.16;
    bassGain.connect(lp);
    const bassOsc = ctx.createOscillator();
    bassOsc.type = "square";
    bassOsc.frequency.value = padFreqs[0][0] / 2;
    bassOsc.connect(bassGain);
    bassOsc.start();
    this.musicNodes.push({ osc: bassOsc, gain: bassGain });

    // ── Arp: triangle, plays 8th-note pattern; scheduled in JS timer
    const arpGain = ctx.createGain();
    arpGain.gain.value = 0;
    arpGain.connect(lp);
    const arpOsc = ctx.createOscillator();
    arpOsc.type = "triangle";
    arpOsc.connect(arpGain);
    arpOsc.start();
    this.musicNodes.push({ osc: arpOsc, gain: arpGain });

    // Scale degrees (relative to current chord root) for a synthwave-y arp
    const arpPattern = [0, 7, 12, 7, 4, 7, 12, 16];
    const semitone = (root: number, n: number) => root * Math.pow(2, n / 12);

    let step = 0;
    const tick = () => {
      if (!this.musicRunning || !this.ctx) return;
      const t = this.ctx.currentTime;

      // Advance chord every 8 steps (1 bar of 8th notes)
      if (step % 8 === 0) {
        chordIdx = (chordIdx + (step === 0 ? 0 : 1)) % padFreqs.length;
        const [a, b] = padFreqs[chordIdx];
        padOscA.frequency.setTargetAtTime(a, t, 0.4);
        padOscB.frequency.setTargetAtTime(b, t, 0.4);
        bassOsc.frequency.setTargetAtTime(a / 2, t, 0.05);
      }

      const root = padFreqs[chordIdx][0];
      const arpFreq = semitone(root, arpPattern[step % arpPattern.length]) * 2; // up an octave
      arpOsc.frequency.setValueAtTime(arpFreq, t);
      arpGain.gain.cancelScheduledValues(t);
      arpGain.gain.setValueAtTime(0.0, t);
      arpGain.gain.linearRampToValueAtTime(0.09, t + 0.01);
      arpGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.22);

      step++;
    };
    tick();
    // 8th notes at ~92 BPM → 326 ms
    this.musicTimer = window.setInterval(tick, 326);
  }

  stopMusic() {
    if (!this.musicRunning) return;
    this.musicRunning = false;

    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }

    const ctx = this.ctx;
    if (!ctx || !this.musicGain) return;
    const t = ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(t);
    this.musicGain.gain.setTargetAtTime(0, t, 0.4);
    const fading = this.musicGain;
    this.musicGain = null;

    const nodes = this.musicNodes.slice();
    const fadeMs = 1500;
    setTimeout(() => {
      for (const n of nodes) {
        try { n.osc.stop(); } catch { /* noop */ }
        try { n.osc.disconnect(); } catch { /* noop */ }
        try { n.gain.disconnect(); } catch { /* noop */ }
      }
      try { fading.disconnect(); } catch { /* noop */ }
    }, fadeMs);
    this.musicNodes = [];
  }

  isMusicRunning() {
    return this.musicRunning;
  }

  // ─── Mute ──────────────────────────────────────────────────────────────────

  setMuted(muted: boolean) {
    this.muted = muted;
    if (!this.ctx || !this.masterGain) return;
    this.masterGain.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.05);
  }

  isMuted() {
    return this.muted;
  }
}

export const audioManager = new AudioManager();
