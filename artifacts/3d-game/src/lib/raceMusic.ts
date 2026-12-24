/**
 * The race soundtrack: an original 16-bar loop in E minor, composed here and
 * synthesised sample by sample, so there is no asset or licence to manage.
 */
const BPM = 140;
const BEAT = 60 / BPM;
const STEP = BEAT / 4;
const BARS = 16;
const RATE = 32000;
const LENGTH = Math.round(BARS * 4 * BEAT * RATE);

/** Frequency of a MIDI note number. */
const hz = (note: number) => 440 * Math.pow(2, (note - 69) / 12);

// One chord per bar, repeating every four: Em, Em, C, D.
const ROOTS = [40, 40, 36, 38];
const CHORDS = [[64, 67, 71], [64, 67, 71], [60, 64, 67], [62, 66, 69]];
// Lead phrase for the second half, as [step within four bars, note, steps held].
const LEAD: [number, number, number][] = [
  [0, 76, 6], [6, 79, 2], [8, 78, 4], [12, 76, 4],
  [16, 71, 8], [24, 74, 4], [28, 76, 4],
  [32, 72, 6], [38, 76, 2], [40, 79, 8],
  [48, 78, 6], [54, 76, 2], [56, 74, 4], [60, 71, 4],
];

type Wave = "saw" | "square";

/** Smooths the jump in a saw or square wave so high notes do not alias. */
function blep(phase: number, step: number): number {
  if (phase < step) {
    const x = phase / step;
    return x + x - x * x - 1;
  }
  if (phase > 1 - step) {
    const x = (phase - 1) / step;
    return x * x + x + x + 1;
  }
  return 0;
}

/** One-pole low-pass coefficient. */
const pole = (cutoff: number) => 1 - Math.exp((-2 * Math.PI * cutoff) / RATE);

function compose(out: Float32Array) {
  // Seeded noise, so the track is identical every time.
  let seed = 1;
  const random = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };

  // Writing past the end wraps to the start, which is what makes the loop seamless.
  const voice = (at: number, length: number, volume: number, sample: (t: number) => number) => {
    const start = Math.round(at * RATE);
    const count = Math.round(length * RATE);
    const attack = 0.005 * RATE;
    for (let i = 0; i < count; i++) {
      const envelope = Math.min(1, i / attack) * Math.pow(0.001, i / count);
      out[(start + i) % out.length] += sample(i / RATE) * envelope * volume;
    }
  };

  const note = (wave: Wave, pitch: number, at: number, length: number, volume: number, cutoff: number) => {
    const step = hz(pitch) / RATE;
    const k = pole(cutoff);
    let phase = 0;
    let low = 0;
    voice(at, length, volume, () => {
      const raw =
        wave === "saw"
          ? 2 * phase - 1 - blep(phase, step)
          : (phase < 0.5 ? 1 : -1) + blep(phase, step) - blep((phase + 0.5) % 1, step);
      phase = (phase + step) % 1;
      low += k * (raw - low);
      return low;
    });
  };

  /** Filtered noise: everything between the two cutoffs. */
  const hit = (from: number, to: number, at: number, length: number, volume: number) => {
    const kLow = pole(to);
    const kHigh = pole(from);
    let low = 0;
    let floor = 0;
    voice(at, length, volume, () => {
      low += kLow * (random() - low);
      floor += kHigh * (low - floor);
      return low - floor;
    });
  };

  const kick = (at: number) => {
    let phase = 0;
    voice(at, 0.24, 0.8, (t) => {
      phase += (45 + 90 * Math.exp(-t / 0.035)) / RATE;
      return Math.sin(2 * Math.PI * phase);
    });
  };

  for (let bar = 0; bar < BARS; bar++) {
    const barStart = bar * 16 * STEP;
    const root = ROOTS[bar % 4];
    const chord = CHORDS[bar % 4];

    for (let step = 0; step < 16; step++) {
      const at = barStart + step * STEP;
      if (step % 4 === 0) kick(at);
      if (step === 4 || step === 12) hit(900, 5000, at, 0.18, 0.75);
      const open = step % 4 === 2;
      hit(7000, 15000, at, open ? 0.1 : 0.04, open ? 0.35 : 0.16);
      // Snare roll that leads back to the top of the loop.
      if (bar === BARS - 1 && step >= 10) hit(1200, 6000, at, 0.1, 0.25 + 0.08 * (step - 10));

      // Driving eighth-note bass with an octave kick on the off-beats.
      if (step % 2 === 0) note("saw", root + (step % 8 === 6 ? 12 : 0), at, STEP * 1.9, 0.5, 600);
      // Sixteenth-note arpeggio.
      note("square", chord[step % 3] + (step % 8 >= 4 ? 12 : 0), at, STEP * 0.9, 0.11, 2600);
    }

    for (const pitch of chord) note("saw", pitch - 12, barStart, 16 * STEP, 0.09, 1400);
  }

  for (const phrase of [8, 12]) {
    for (const [step, pitch, held] of LEAD) {
      note("saw", pitch, (phrase * 16 + step) * STEP, held * STEP, 0.3, 3200);
    }
  }
}

/** The finished loop as raw samples at RACE_MUSIC_RATE. */
export function renderRaceMusic(): Float32Array<ArrayBuffer> {
  const out = new Float32Array(LENGTH);
  compose(out);
  // Gentle saturation evens out the drum peaks so the track reads at low volume.
  let peak = 0;
  for (let i = 0; i < out.length; i++) {
    out[i] = Math.tanh(out[i] * 1.3);
    peak = Math.max(peak, Math.abs(out[i]));
  }
  for (let i = 0; i < out.length; i++) out[i] *= 0.9 / (peak || 1);
  return out;
}

export const RACE_MUSIC_RATE = RATE;
