/**
 * Audio engine for the racing game.
 * Engine sound uses a real recorded sample (engine.mp3) with playbackRate
 * modulation; all other sounds (boost, screech, beeps, fanfare, clicks)
 * are synthesized via Web Audio API.
 */

const ENGINE_SAMPLE_URL = `${import.meta.env.BASE_URL}sounds/engine.mp3`;

class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;

  // Engine sample
  private engineBuffer: AudioBuffer | null = null;
  private engineBufferLoading: Promise<AudioBuffer | null> | null = null;
  private engineSource: AudioBufferSourceNode | null = null;
  private engineGain: GainNode | null = null;
  private engineRunning = false;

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

    // Kick off engine sample load (non-blocking)
    void this.loadEngineBuffer();
  }

  private async loadEngineBuffer(): Promise<AudioBuffer | null> {
    if (this.engineBuffer) return this.engineBuffer;
    if (this.engineBufferLoading) return this.engineBufferLoading;
    if (!this.ctx) return null;
    const ctx = this.ctx;
    this.engineBufferLoading = (async () => {
      try {
        const res = await fetch(ENGINE_SAMPLE_URL);
        if (!res.ok) throw new Error(`fetch failed: ${res.status}`);
        const arr = await res.arrayBuffer();
        const buf = await ctx.decodeAudioData(arr);
        this.engineBuffer = buf;
        return buf;
      } catch (e) {
        console.warn("[audio] failed to load engine sample", e);
        return null;
      }
    })();
    return this.engineBufferLoading;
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

  // ─── Engine ────────────────────────────────────────────────────────────────

  startEngine() {
    this.init();
    this.ensureCtxRunning();
    if (this.engineRunning || !this.ctx || !this.masterGain) return;
    this.engineRunning = true;

    // Buffer may not be decoded yet — wait for it, then start if still wanted.
    void this.loadEngineBuffer().then((buf) => {
      if (!buf || !this.engineRunning || !this.ctx || !this.masterGain) return;
      // Guard against a pre-existing source from a quick stop/start.
      if (this.engineSource) return;

      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      gain.connect(this.masterGain);

      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      // Idle playback rate — tuned to give a low burble feel.
      src.playbackRate.value = 0.6;
      src.connect(gain);
      src.start();

      this.engineSource = src;
      this.engineGain = gain;

      // Fade in to idle level
      gain.gain.setTargetAtTime(0.35, this.ctx.currentTime, 0.25);
    });
  }

  updateEngine(speedKmh: number, maxSpeedKmh: number, boostActive: boolean) {
    if (!this.ctx || !this.engineSource || !this.engineGain) return;
    this.ensureCtxRunning();

    const t = this.ctx.currentTime;
    const rawNorm = Math.max(0, Math.min(1, speedKmh / maxSpeedKmh));
    // Ease-in curve so low-speed range feels gradual, not snappy.
    const norm = Math.pow(rawNorm, 0.85);

    // Playback rate: 0.6 idle → 1.55 redline (+0.12 boost). Smooth glide.
    const rate = 0.6 + norm * 0.95 + (boostActive ? 0.12 : 0);
    this.engineSource.playbackRate.setTargetAtTime(rate, t, 0.35);

    // Volume swells slightly with speed (sample already has dynamics baked in).
    const vol = 0.32 + norm * 0.32 + (boostActive ? 0.06 : 0);
    this.engineGain.gain.setTargetAtTime(vol, t, 0.25);
  }

  stopEngine() {
    this.engineRunning = false;
    if (!this.ctx || !this.engineSource || !this.engineGain) {
      // Source may still be loading — flag stopped so the load callback bails.
      this.engineSource = null;
      this.engineGain = null;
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
