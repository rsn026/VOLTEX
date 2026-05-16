/**
 * Audio engine — Web Audio API.
 * Player engine sound is a real Audi V8 sample, looped, with
 * playbackRate (pitch) and gain (volume) driven by car speed.
 * All other sounds (boost whine, tire screech, countdown beeps,
 * finish fanfare, UI clicks) are still synthesized.
 */

import engineSampleUrl from "@assets/freesound_community-audi-v8-acceleration-sound-6067_1778927054664.mp3";

class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;

  // Engine (sample-based)
  private engineBuffer: AudioBuffer | null = null;
  private engineBufferLoading: Promise<AudioBuffer> | null = null;
  private engineSource: AudioBufferSourceNode | null = null;
  private engineGain: GainNode | null = null;
  private engineRunning = false;
  private engineStartPending = false;

  // Boost whine
  private boostOsc: OscillatorNode | null = null;
  private boostGain: GainNode | null = null;
  private boostActive = false;

  // Tire screech
  private noiseSource: AudioBufferSourceNode | null = null;
  private noiseFilter: BiquadFilterNode | null = null;
  private noiseGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private screechActive = false;

  private init() {
    if (this.ctx) return;
    this.ctx = new AudioContext();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 1;
    this.masterGain.connect(this.ctx.destination);

    // Pre-generate noise buffer (1 second of white noise)
    const bufLen = this.ctx.sampleRate;
    this.noiseBuffer = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;
  }

  private ensureCtxRunning() {
    if (this.ctx?.state === "suspended") this.ctx.resume();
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

  // ─── Engine (sampled Audi V8) ──────────────────────────────────────────────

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
        const looped = this.buildSeamlessLoop(ctx, decoded, 5.0, 2.0, 0.18);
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

  startEngine() {
    this.init();
    this.ensureCtxRunning();
    if (this.engineRunning || !this.ctx || !this.masterGain) return;
    this.engineRunning = true;
    this.engineStartPending = true;

    this.loadEngineBuffer()
      .then((buffer) => {
        if (!this.engineStartPending || !this.ctx || !this.masterGain) return;
        this.engineStartPending = false;

        const gain = this.ctx.createGain();
        gain.gain.value = 0;
        gain.connect(this.masterGain);

        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        // Seamless looping over the full buffer (sample-accurate via Web Audio).
        src.loopStart = 0;
        src.loopEnd = buffer.duration;
        src.playbackRate.value = 0.7;
        src.connect(gain);
        src.start();

        this.engineSource = src;
        this.engineGain = gain;

        // Smooth fade-in
        gain.gain.setTargetAtTime(0.06, this.ctx.currentTime, 0.25);
      })
      .catch(() => {
        this.engineRunning = false;
        this.engineStartPending = false;
      });
  }

  updateEngine(speedKmh: number, maxSpeedKmh: number, boostActive: boolean) {
    if (!this.ctx || !this.engineSource || !this.engineGain) return;
    this.ensureCtxRunning();

    const t = this.ctx.currentTime;
    const safeMax = maxSpeedKmh > 0 ? maxSpeedKmh : 1;
    const rawNorm = Math.max(0, Math.min(1, speedKmh / safeMax));
    // Gentle ease so low-speed rev range feels spread out instead of
    // jumping straight to peak pitch.
    const norm = Math.pow(rawNorm, 0.85);

    // Pitch (playbackRate) — idle 0.70× → top end 1.65×, +0.10 on boost.
    // Hard-clamped to [MIN_RATE, MAX_RATE] so the sample never restarts or
    // glitches at top speed; the loop on the source handles seamless playback.
    const MIN_RATE = 0.5;
    const MAX_RATE = 2.5;
    const target = 0.7 + norm * 0.95 + (boostActive ? 0.1 : 0);
    const rate = Math.min(MAX_RATE, Math.max(MIN_RATE, target));
    // setTargetAtTime gives a smooth exponential lerp toward the clamped
    // target — never a jump, never a re-trigger.
    this.engineSource.playbackRate.setTargetAtTime(rate, t, 0.18);

    // Volume — quiet at idle, full at top speed, slight boost bump.
    const vol = 0.06 + norm * 0.32 + (boostActive ? 0.06 : 0);
    this.engineGain.gain.setTargetAtTime(vol, t, 0.22);
  }

  stopEngine() {
    if (!this.ctx) return;
    this.engineStartPending = false;

    if (!this.engineSource || !this.engineGain) {
      this.engineRunning = false;
      return;
    }

    const t = this.ctx.currentTime;
    const gain = this.engineGain;
    const src = this.engineSource;

    gain.gain.cancelScheduledValues(t);
    gain.gain.setTargetAtTime(0, t, 0.4);
    try { src.stop(t + 1.5); } catch { /* noop */ }

    setTimeout(() => {
      try { src.disconnect(); } catch { /* noop */ }
      try { gain.disconnect(); } catch { /* noop */ }
    }, 1700);

    this.engineRunning = false;
    this.engineSource = null;
    this.engineGain = null;
  }

  // ─── Boost whine ───────────────────────────────────────────────────────────

  setBoost(active: boolean) {
    if (this.boostActive === active) return;
    this.boostActive = active;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    this.ensureCtxRunning();

    if (active) {
      this.boostGain = this.ctx.createGain();
      this.boostGain.gain.value = 0;
      this.boostGain.connect(this.masterGain);

      this.boostOsc = this.ctx.createOscillator();
      this.boostOsc.type = "sine";
      this.boostOsc.frequency.value = 1100;
      this.boostOsc.connect(this.boostGain);
      this.boostOsc.start();

      const t = this.ctx.currentTime;
      this.boostOsc.frequency.setTargetAtTime(2200, t, 0.15);
      this.boostGain.gain.setTargetAtTime(0.07, t, 0.08);
    } else {
      if (!this.boostOsc || !this.boostGain) return;
      const t = this.ctx.currentTime;
      this.boostGain.gain.setTargetAtTime(0, t, 0.18);
      this.boostOsc.frequency.setTargetAtTime(700, t, 0.25);
      const osc = this.boostOsc;
      const gain = this.boostGain;
      osc.stop(t + 0.8);
      setTimeout(() => {
        try { gain.disconnect(); } catch {}
      }, 900);
      this.boostOsc = null;
      this.boostGain = null;
    }
  }

  // ─── Tire screech ──────────────────────────────────────────────────────────

  setTireScreech(active: boolean) {
    if (this.screechActive === active) return;
    this.screechActive = active;
    this.init();
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    this.ensureCtxRunning();

    if (active) {
      this.noiseFilter = this.ctx.createBiquadFilter();
      this.noiseFilter.type = "bandpass";
      this.noiseFilter.frequency.value = 2800;
      this.noiseFilter.Q.value = 2.5;

      this.noiseGain = this.ctx.createGain();
      this.noiseGain.gain.value = 0;

      this.noiseSource = this.ctx.createBufferSource();
      this.noiseSource.buffer = this.noiseBuffer;
      this.noiseSource.loop = true;
      this.noiseSource.connect(this.noiseFilter);
      this.noiseFilter.connect(this.noiseGain);
      this.noiseGain.connect(this.masterGain);
      this.noiseSource.start();

      this.noiseGain.gain.setTargetAtTime(0.055, this.ctx.currentTime, 0.05);
    } else {
      if (!this.noiseGain || !this.noiseSource) return;
      const t = this.ctx.currentTime;
      this.noiseGain.gain.setTargetAtTime(0, t, 0.12);
      const src = this.noiseSource;
      const gain = this.noiseGain;
      src.stop(t + 0.5);
      setTimeout(() => {
        try { gain.disconnect(); } catch {}
      }, 600);
      this.noiseSource = null;
      this.noiseGain = null;
    }
  }

  // ─── Countdown beeps ───────────────────────────────────────────────────────

  playCountdownBeep(isFinal: boolean) {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    this.ensureCtxRunning();

    const t = this.ctx.currentTime;
    const freq = isFinal ? 880 : 440;
    const dur = isFinal ? 0.5 : 0.18;

    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.25, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  // ─── Finish fanfare ────────────────────────────────────────────────────────

  playFinish() {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    this.ensureCtxRunning();

    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      osc.type = "triangle";
      osc.frequency.value = freq;

      const gain = this.ctx!.createGain();
      const start = t + i * 0.12;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(start);
      osc.stop(start + 0.5);
    });
  }

  // ─── UI click ──────────────────────────────────────────────────────────────

  playUIClick(pitch: "low" | "high" = "high") {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    this.ensureCtxRunning();

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = pitch === "high" ? 1200 : 600;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.08);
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
    out.gain.setTargetAtTime(0.07, ctx.currentTime, 1.2);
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

    const nodes = this.musicNodes.slice();
    const fadeMs = 1500;
    setTimeout(() => {
      for (const n of nodes) {
        try { n.osc.stop(); } catch { /* noop */ }
        try { n.osc.disconnect(); } catch { /* noop */ }
        try { n.gain.disconnect(); } catch { /* noop */ }
      }
      try { this.musicGain?.disconnect(); } catch { /* noop */ }
      this.musicGain = null;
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
