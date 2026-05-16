/**
 * Procedural audio engine — Web Audio API only, no external files.
 * All sounds are synthesized: engine drone, boost whine, tire screech,
 * countdown beeps, finish fanfare, and UI clicks.
 */

class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;

  // Engine
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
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

    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = "lowpass";
    this.engineFilter.frequency.value = 220;
    this.engineFilter.Q.value = 1.8;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;

    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc1.type = "sawtooth";
    this.engineOsc1.frequency.value = 68;

    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc2.type = "triangle";
    this.engineOsc2.frequency.value = 136;

    // Osc1 → filter → gain → master
    this.engineOsc1.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);

    // Osc2 (quiet harmonic) → gain → master
    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.value = 0.35;
    this.engineOsc2.connect(osc2Gain);
    osc2Gain.connect(this.engineGain);

    this.engineOsc1.start();
    this.engineOsc2.start();

    // Fade in
    this.engineGain.gain.setTargetAtTime(0.14, this.ctx.currentTime, 0.3);
  }

  updateEngine(speedKmh: number, maxSpeedKmh: number, boostActive: boolean) {
    if (!this.ctx || !this.engineOsc1 || !this.engineOsc2 || !this.engineFilter || !this.engineGain) return;
    this.ensureCtxRunning();

    const t = this.ctx.currentTime;
    const rawNorm = Math.max(0, Math.min(1, speedKmh / maxSpeedKmh));
    // Slight ease-in curve: low-speed range is more spread out so the rev
    // build-up feels gradual instead of jumping straight to a high pitch.
    const norm = Math.pow(rawNorm, 0.85);

    // Frequency: 68 Hz idle → 195 Hz max (engine pitch).
    // Longer glide (~0.35s) makes pitch sweeps feel smooth rather than steppy.
    const freq1 = 68 + norm * 127;
    const freq2 = freq1 * 2 + (boostActive ? 18 : 0);
    this.engineOsc1.frequency.setTargetAtTime(freq1, t, 0.35);
    this.engineOsc2.frequency.setTargetAtTime(freq2, t, 0.35);

    // Filter opens as speed rises — slower glide so timbre opens gradually
    const filterFreq = 200 + norm * 900 + (boostActive ? 400 : 0);
    this.engineFilter.frequency.setTargetAtTime(filterFreq, t, 0.3);

    // Volume rises with speed — gentler so the engine doesn't punch in
    const vol = 0.08 + norm * 0.18 + (boostActive ? 0.04 : 0);
    this.engineGain.gain.setTargetAtTime(vol, t, 0.25);
  }

  stopEngine() {
    if (!this.ctx || !this.engineOsc1 || !this.engineOsc2 || !this.engineGain) return;
    const t = this.ctx.currentTime;
    const gain = this.engineGain;
    const filter = this.engineFilter;
    const osc1 = this.engineOsc1;
    const osc2 = this.engineOsc2;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setTargetAtTime(0, t, 0.4);
    osc1.stop(t + 1.5);
    osc2.stop(t + 1.5);
    // Disconnect after fade so resources can be GC'd
    setTimeout(() => {
      try { osc1.disconnect(); } catch { /* noop */ }
      try { osc2.disconnect(); } catch { /* noop */ }
      try { filter?.disconnect(); } catch { /* noop */ }
      try { gain.disconnect(); } catch { /* noop */ }
    }, 1700);
    this.engineRunning = false;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineFilter = null;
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
