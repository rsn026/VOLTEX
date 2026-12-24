/**
 * AI driving model. A rival is a distance along the track plus a sideways
 * offset from the centre line, so it covers exactly `speed * dt` metres and
 * cannot wander off or get stuck.
 */
export type AiDifficulty = "EASY" | "MEDIUM" | "HARD";

/** Lead rival's top speed per championship level, km/h. */
export const LEVEL_TOP_KMH = [
  170, 215, 265, 278, 290, 300, 308, 316, 324, 332,
  340, 346, 352, 360, 368, 376, 386, 396, 408, 420,
];

/** Free race has no level, so each difficulty borrows one. */
const FREE_RACE_LEVEL: Record<AiDifficulty, number> = { EASY: 2, MEDIUM: 4, HARD: 17 };

export interface AiProfile {
  topSpeed: number;
  acceleration: number;
  /** Sideways grip in m/s²; sets how fast a corner can be taken. */
  cornerGrip: number;
  brake: number;
}

export function getAiProfile(difficulty: AiDifficulty, level?: number): AiProfile {
  const n = Math.max(1, Math.min(LEVEL_TOP_KMH.length, level ?? FREE_RACE_LEVEL[difficulty]));
  const t = (n - 1) / (LEVEL_TOP_KMH.length - 1);
  return {
    topSpeed: LEVEL_TOP_KMH[n - 1] / 3.6,
    acceleration: 17 + 33 * t,
    cornerGrip: 70 + 160 * t,
    brake: 60 + 70 * t,
  };
}

export interface Personality {
  topSpeed: number;
  acceleration: number;
  cornering: number;
  /** How tightly it cuts to the inside of a bend, 0..1. */
  apex: number;
}

export interface TrackPath {
  length: number;
  x: number[];
  z: number[];
  /** Distance from the start line to each sample. */
  at: number[];
  /** Heading of the track at each sample. */
  heading: number[];
  /** Signed turn rate, radians per metre. */
  curvature: number[];
}

export interface TrackSample {
  x: number;
  z: number;
  heading: number;
  curvature: number;
}

export function wrapAngle(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

export function buildTrackPath(points: { x: number; z: number }[]): TrackPath {
  const n = points.length;
  const x = points.map((p) => p.x);
  const z = points.map((p) => p.z);
  const at: number[] = [];
  let length = 0;
  for (let i = 0; i < n; i++) {
    at.push(length);
    length += Math.hypot(x[(i + 1) % n] - x[i], z[(i + 1) % n] - z[i]);
  }
  const heading = points.map((_, i) =>
    Math.atan2(x[(i + 1) % n] - x[(i - 1 + n) % n], z[(i + 1) % n] - z[(i - 1 + n) % n]),
  );
  const raw = heading.map((h, i) => {
    const next = (i + 1) % n;
    const ds = (next === 0 ? length : at[next]) - at[i];
    return wrapAngle(heading[next] - h) / Math.max(0.01, ds);
  });
  const curvature = raw.map((_, i) => {
    let sum = 0;
    for (let k = -3; k <= 3; k++) sum += raw[(i + k + n) % n];
    return sum / 7;
  });
  return { length, x, z, at, heading, curvature };
}

function indexAt(path: TrackPath, s: number): number {
  let lo = 0;
  let hi = path.at.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (path.at[mid] <= s) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

export function sampleTrack(path: TrackPath, distance: number): TrackSample {
  const s = ((distance % path.length) + path.length) % path.length;
  const i = indexAt(path, s);
  const j = (i + 1) % path.at.length;
  const end = j === 0 ? path.length : path.at[j];
  const f = (s - path.at[i]) / Math.max(0.01, end - path.at[i]);
  return {
    x: path.x[i] + (path.x[j] - path.x[i]) * f,
    z: path.z[i] + (path.z[j] - path.z[i]) * f,
    heading: path.heading[i] + wrapAngle(path.heading[j] - path.heading[i]) * f,
    curvature: path.curvature[i] + (path.curvature[j] - path.curvature[i]) * f,
  };
}

/** Project a world position onto the track: distance along it and offset from centre. */
export function locateOnTrack(path: TrackPath, px: number, pz: number): { s: number; lateral: number } {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < path.x.length; i++) {
    const d = (px - path.x[i]) ** 2 + (pz - path.z[i]) ** 2;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  const h = path.heading[best];
  const dx = px - path.x[best];
  const dz = pz - path.z[best];
  return {
    s: path.at[best] + dx * Math.sin(h) + dz * Math.cos(h),
    lateral: dx * Math.cos(h) - dz * Math.sin(h),
  };
}

export interface Driver {
  /** Total metres covered; negative on the grid behind the start line. */
  distance: number;
  lateral: number;
  speed: number;
}

export const MAX_LATERAL = 4.8;

export interface DriveContext {
  path: TrackPath;
  profile: AiProfile;
  personality: Personality;
  /** Every other car on track, including the player. */
  others: Driver[];
  boost: boolean;
  grip: number;
  /** Small catch-up / ease-off factor relative to the player. */
  pace: number;
}

/** Signed gap along the lap from `a` to `b`, in metres. */
export function trackGap(path: TrackPath, a: number, b: number): number {
  let d = (b - a) % path.length;
  if (d > path.length / 2) d -= path.length;
  if (d < -path.length / 2) d += path.length;
  return d;
}

export function stepAi(car: Driver, ctx: DriveContext, dt: number): void {
  const { path, profile, personality, others } = ctx;
  const here = sampleTrack(path, car.distance);

  // Racing line: move to the inside of the bend coming up.
  const bend = sampleTrack(path, car.distance + 12 + car.speed * 0.4).curvature;
  let line = Math.sign(bend) * Math.min(1, Math.abs(bend) * 70) * MAX_LATERAL * personality.apex;

  const top = profile.topSpeed * personality.topSpeed * ctx.pace * (ctx.boost ? 1.08 : 1);
  let target = top;

  // Brake only as late as needed for each corner ahead.
  const grip = profile.cornerGrip * personality.cornering * ctx.grip;
  const brake = profile.brake * Math.max(0.6, ctx.grip);
  const horizon = (car.speed * car.speed) / (2 * brake) + 25;
  for (let ahead = 0; ahead <= horizon; ahead += 4) {
    const k = Math.abs(sampleTrack(path, car.distance + ahead).curvature);
    if (k < 1e-4) continue;
    target = Math.min(target, Math.sqrt(grip / k + 2 * brake * ahead));
  }

  // Overtake anything slower in the way; queue briefly if not yet clear.
  for (const other of others) {
    const gap = trackGap(path, car.distance, other.distance);
    const side = other.lateral - car.lateral;
    if (gap > 0 && gap < 7 + car.speed * 0.45 && Math.abs(other.lateral - line) < 3.4) {
      let pass = other.lateral + (side > 0 ? -3.6 : 3.6);
      if (Math.abs(pass) > MAX_LATERAL) pass = other.lateral - Math.sign(pass) * 3.6;
      line = pass;
      if (gap < 6 && Math.abs(side) < 2.3) target = Math.min(target, Math.max(12, other.speed * 0.97));
    } else if (Math.abs(gap) < 4.5 && Math.abs(side) < 2.6) {
      line = car.lateral - (side >= 0 ? 1.5 : -1.5);
    }
  }

  line = Math.max(-MAX_LATERAL, Math.min(MAX_LATERAL, line));
  const slide = (6 + car.speed * 0.14) * dt;
  car.lateral += Math.max(-slide, Math.min(slide, (line - car.lateral) * Math.min(1, 5 * dt)));

  if (car.speed < target) {
    const ratio = Math.min(1, car.speed / top);
    car.speed = Math.min(target, car.speed + profile.acceleration * personality.acceleration * (1 - 0.65 * ratio ** 3) * dt);
  } else {
    car.speed = Math.max(target, car.speed - brake * dt);
  }

  // The inside of a bend is shorter than the centre line.
  const arc = Math.max(0.6, 1 - here.curvature * car.lateral);
  car.distance += (car.speed * dt) / arc;
}
