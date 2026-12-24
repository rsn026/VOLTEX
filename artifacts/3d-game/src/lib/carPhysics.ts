/**
 * Player car physics. World units are metres and speeds are m/s, the same
 * scale the AI uses, so km/h is always `speed * 3.6`.
 */
export const BOOST_SPEED_MULTIPLIER = 1.25;
export const CAR_BRAKE = 75;
export const CAR_REVERSE_MAX = 14;
export const OFF_TRACK_SPEED = 0.55;

const STEP = 1 / 120;

export interface CarState {
  x: number;
  z: number;
  /** Radians; the car points along (sin, cos). */
  heading: number;
  speed: number;
  /** Smoothed steering wheel position, -1 (right) to 1 (left). */
  steer: number;
}

export interface CarInput {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
}

export interface CarParams {
  maxSpeed: number;
  acceleration: number;
  turnSpeed: number;
  boost: boolean;
  offTrack: boolean;
  /** 1 = asphalt, lower = slippery. */
  grip: number;
}

function approach(value: number, target: number, step: number): number {
  return value < target ? Math.min(target, value + step) : Math.max(target, value - step);
}

function substep(s: CarState, input: CarInput, p: CarParams, dt: number): void {
  const wheel = (input.left ? 1 : 0) - (input.right ? 1 : 0);
  // Turn in progressively; centre and counter-steer quicker.
  const rate = wheel === 0 ? 9 : wheel * s.steer < 0 ? 10 : 5.5;
  s.steer = approach(s.steer, wheel, rate * dt);

  const limit = p.maxSpeed * (p.boost ? BOOST_SPEED_MULTIPLIER : 1) * (p.offTrack ? OFF_TRACK_SPEED : 1);

  if (input.forward) {
    if (s.speed < 0) {
      s.speed = Math.min(0, s.speed + CAR_BRAKE * dt);
    } else if (s.speed < limit) {
      // Strong off the line, tapering towards top speed.
      const ratio = s.speed / limit;
      const pull = p.acceleration * (p.boost ? 1.6 : 1) * (1 - 0.7 * ratio * ratio);
      s.speed = Math.min(limit, s.speed + pull * dt);
    }
  } else if (input.back) {
    if (s.speed > 0) s.speed = Math.max(0, s.speed - CAR_BRAKE * dt);
    else s.speed = Math.max(-CAR_REVERSE_MAX, s.speed - p.acceleration * 0.6 * dt);
  } else {
    const drag = (6 + 0.0012 * s.speed * s.speed) * p.grip * (p.offTrack ? 2.5 : 1);
    s.speed = approach(s.speed, 0, drag * dt);
  }

  // Leaving the track or running out of boost bleeds speed instead of snapping it.
  if (s.speed > limit) s.speed = Math.max(limit, s.speed - (p.offTrack ? 55 : 30) * dt);

  const lowSpeed = Math.min(1, Math.abs(s.speed) / 10);
  const highSpeed = 1 + (s.speed / 150) ** 2;
  const yawRate = (p.turnSpeed * (0.55 + 0.45 * p.grip)) / highSpeed;
  s.heading += s.steer * yawRate * lowSpeed * Math.sign(s.speed) * dt;

  s.x += Math.sin(s.heading) * s.speed * dt;
  s.z += Math.cos(s.heading) * s.speed * dt;
}

/** Advance in fixed sub-steps so handling is the same at any frame rate. */
export function stepCar(s: CarState, input: CarInput, p: CarParams, dt: number): void {
  const steps = Math.max(1, Math.ceil(dt / STEP));
  for (let i = 0; i < steps; i++) substep(s, input, p, dt / steps);
}
