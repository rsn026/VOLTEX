import { useRef, useMemo, useEffect } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import {
  getSampledTrackPoints,
  getBoostPadPositions,
  getActiveMap,
  TRACK_SEGMENTS,
  TOTAL_LAPS,
  TRACK_WIDTH,
} from "@/lib/trackData";

const BOT_BOOST_MULT = 1.75;
const BOOST_PAD_RADIUS = 7;
const UPDATE_INTERVAL = 0.4;
const COLLISION_RADIUS = 2.6;
const AVOID_FORWARD_DIST = 11;
const MAX_LATERAL = TRACK_WIDTH / 2 - 2.4;

export type AiDifficulty = "EASY" | "MEDIUM" | "HARD";

interface Personality {
  cornerGrip: number;     // higher → loses less speed in corners
  apexBias: number;       // racing-line aggressiveness toward inside
  aggression: number;     // eagerness to overtake & boost
  mistakeRate: number;    // baseline chance of a mistake per scheduled tick
  straightBoost: number;  // top-speed multiplier on straights
  brakeReact: number;     // how aggressively it scrubs speed before corners
}

interface BotConfig {
  name: string;
  color: string;
  emissive: string;
  startSegment: number;
  speed: number;
  lookahead: number;
  boostInterval: number;
  boostDuration: number;
  personality: Personality;
}

export const BOT_CONFIGS: BotConfig[] = [
  {
    name: "VIPER",
    color: "#cc1111",
    emissive: "#ff2200",
    startSegment: 248,
    speed: 30,
    lookahead: 6,
    boostInterval: 6,
    boostDuration: 3.0,
    personality: { cornerGrip: 1.18, apexBias: 1.05, aggression: 1.15, mistakeRate: 0.35, straightBoost: 1.02, brakeReact: 1.15 },
  },
  {
    name: "BLAZE",
    color: "#22aa22",
    emissive: "#00ff44",
    startSegment: 245,
    speed: 27,
    lookahead: 5,
    boostInterval: 9,
    boostDuration: 2.5,
    personality: { cornerGrip: 1.0, apexBias: 0.85, aggression: 0.7, mistakeRate: 0.55, straightBoost: 1.0, brakeReact: 1.0 },
  },
  {
    name: "GHOST",
    color: "#cc7700",
    emissive: "#ffaa00",
    startSegment: 242,
    speed: 28,
    lookahead: 4,
    boostInterval: 11,
    boostDuration: 2.4,
    personality: { cornerGrip: 0.82, apexBias: 0.6, aggression: 0.85, mistakeRate: 0.7, straightBoost: 1.18, brakeReact: 0.85 },
  },
];

interface BotBehavior {
  speedMul: number;
  mistakeMul: number;
  brakeMul: number;
  aggressionMul: number;
  cornerGripMul: number;
}

export const BOT_TUNING = {
  difficulty: {
    EASY:   { speedMul: 1.00, mistakeMul: 1.10, brakeMul: 0.95, aggressionMul: 0.95, cornerGripMul: 0.95 },
    MEDIUM: { speedMul: 1.20, mistakeMul: 0.55, brakeMul: 1.15, aggressionMul: 1.30, cornerGripMul: 1.10 },
    HARD:   { speedMul: 1.45, mistakeMul: 0.10, brakeMul: 1.40, aggressionMul: 1.80, cornerGripMul: 1.25 },
  } as Record<AiDifficulty, BotBehavior>,
  level: {
    min: 1,
    max: 20,
    speedMul:       { atMin: 1.05, atMax: 1.50 },
    mistakeMul:     { atMin: 1.10, atMax: 0.10 },
    brakeMul:       { atMin: 0.95, atMax: 1.20 },
    aggressionMul:  { atMin: 0.95, atMax: 1.45 },
    cornerGripMul:  { atMin: 0.95, atMax: 1.20 },
  },
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function getBotBehavior(difficulty: AiDifficulty, level?: number): BotBehavior {
  const base = BOT_TUNING.difficulty[difficulty];
  if (level === undefined || !Number.isFinite(level)) return { ...base };
  const { min, max } = BOT_TUNING.level;
  const t = Math.max(0, Math.min(1, (level - min) / (max - min)));
  const L = BOT_TUNING.level;
  return {
    speedMul:      base.speedMul      * lerp(L.speedMul.atMin,      L.speedMul.atMax,      t),
    mistakeMul:    base.mistakeMul    * lerp(L.mistakeMul.atMin,    L.mistakeMul.atMax,    t),
    brakeMul:      base.brakeMul      * lerp(L.brakeMul.atMin,      L.brakeMul.atMax,      t),
    aggressionMul: base.aggressionMul * lerp(L.aggressionMul.atMin, L.aggressionMul.atMax, t),
    cornerGripMul: base.cornerGripMul * lerp(L.cornerGripMul.atMin, L.cornerGripMul.atMax, t),
  };
}

interface RacingLine {
  right: THREE.Vector3[];     // unit perpendicular to tangent, "right" of travel
  curvature: number[];        // smoothed signed turn angle per segment
  curvAbs: number[];          // |smoothed| normalized 0..1 (1 = tightest corner)
  apexOffset: number[];       // lateral offset along racing line per segment
}

function buildRacingLine(pts: THREE.Vector3[]): RacingLine {
  const N = pts.length;
  const tangent: THREE.Vector3[] = new Array(N);
  const right: THREE.Vector3[] = new Array(N);
  for (let i = 0; i < N; i++) {
    const t = new THREE.Vector3().subVectors(pts[(i + 1) % N], pts[i]);
    t.y = 0; t.normalize();
    tangent[i] = t;
    right[i] = new THREE.Vector3(t.z, 0, -t.x);
  }
  const signed: number[] = new Array(N);
  for (let i = 0; i < N; i++) {
    const a = tangent[i];
    const b = tangent[(i + 1) % N];
    const cross = a.z * b.x - a.x * b.z;
    const dot = a.x * b.x + a.z * b.z;
    signed[i] = Math.atan2(cross, dot);
  }
  // Smooth, slightly forward-weighted (we brake for upcoming turns)
  const smooth: number[] = new Array(N);
  for (let i = 0; i < N; i++) {
    let sum = 0, w = 0;
    for (let k = -2; k <= 6; k++) {
      const idx = (i + k + N) % N;
      const weight = 1 / (1 + Math.abs(k) * 0.7);
      sum += signed[idx] * weight; w += weight;
    }
    smooth[i] = sum / w;
  }
  let maxAbs = 0;
  for (let i = 0; i < N; i++) maxAbs = Math.max(maxAbs, Math.abs(smooth[i]));
  if (maxAbs < 1e-6) maxAbs = 1;
  const curvAbs = smooth.map((c) => Math.min(1, Math.abs(c) / maxAbs));
  const apexOffset = smooth.map((c, i) =>
    -Math.sign(c) * Math.min(1, Math.abs(c) * 5) * (MAX_LATERAL * 0.85) * curvAbs[i]
  );
  return { right, curvature: smooth, curvAbs, apexOffset };
}

interface BotRuntime {
  pos: THREE.Vector3;
  seg: number;
  lateral: number;
}
const BOT_RUNTIME: (BotRuntime | null)[] = [null, null, null];

function modDelta(a: number, b: number, N: number): number {
  let d = (a - b) % N;
  if (d < -N / 2) d += N;
  if (d > N / 2) d -= N;
  return d;
}

interface AiBotProps {
  config: BotConfig;
  index: number;
  isRacing: boolean;
  difficulty: AiDifficulty;
  level?: number;
  playerPositionRef?: React.MutableRefObject<THREE.Vector3>;
  onUpdate?: (index: number, lap: number, boostActive: boolean) => void;
}

function AiBot({ config, index, isRacing, difficulty, level, playerPositionRef, onUpdate }: AiBotProps) {
  const groupRef = useRef<THREE.Group>(null!);
  const bodyRef = useRef<THREE.Mesh>(null!);
  const exhaustLeftRef = useRef<THREE.Mesh>(null!);
  const exhaustRightRef = useRef<THREE.Mesh>(null!);
  const exhaustLightRef = useRef<THREE.PointLight>(null!);
  const glowLightRef = useRef<THREE.PointLight>(null!);

  const pts = useMemo(() => getSampledTrackPoints(), []);
  const line = useMemo(() => buildRacingLine(pts), [pts]);
  const boostPads = useMemo(() => getBoostPadPositions(), []);
  const diff = getBotBehavior(difficulty, level);
  const speedMul = diff.speedMul;
  const pers = config.personality;

  const segRef = useRef(config.startSegment);
  const posRef = useRef(pts[config.startSegment].clone().setY(0.5));
  const dirRef = useRef(
    new THREE.Vector3()
      .subVectors(pts[(config.startSegment + 1) % TRACK_SEGMENTS], pts[config.startSegment])
      .normalize()
      .setY(0)
  );
  const speedRef = useRef(0);
  const lateralRef = useRef(0);

  const aggroForBoost = Math.max(0.6, pers.aggression * diff.aggressionMul);
  const boostActiveRef = useRef(false);
  const boostTimerRef = useRef(0);
  const boostCooldownRef = useRef((config.boostInterval * (0.4 + Math.random() * 0.6)) / aggroForBoost);

  const mistakeUntilRef = useRef(0);
  const mistakeNextRef = useRef(8 + Math.random() * 14);
  const mistakeOffsetRef = useRef(0);
  const mistakeBrakeRef = useRef(1);

  const bumpedUntilRef = useRef(0);

  const lapRef = useRef(1);
  const prevSegRef = useRef(config.startSegment);
  const midpointReached = useRef(false);
  const finishedRef = useRef(false);
  const updateTimerRef = useRef(0);
  const elapsedRef = useRef(0);

  useEffect(() => {
    BOT_RUNTIME[index] = { pos: posRef.current, seg: segRef.current, lateral: 0 };
    return () => { BOT_RUNTIME[index] = null; };
  }, [index]);

  useFrame((_, delta) => {
    if (finishedRef.current) return;
    if (!isRacing) return;
    const dt = Math.min(delta, 0.05);
    elapsedRef.current += dt;
    const N = TRACK_SEGMENTS;
    const seg = segRef.current;
    const myPos = posRef.current;
    const dir = dirRef.current;

    // ─── Mistake scheduling ────────────────────────────
    if (elapsedRef.current >= mistakeNextRef.current) {
      const willMistake = Math.random() < Math.min(1, pers.mistakeRate * diff.mistakeMul * 0.5);
      if (willMistake) {
        mistakeUntilRef.current = elapsedRef.current + 0.6 + Math.random() * 0.9;
        // Wide on corner: outward push (sign of curvature = direction away from apex)
        const c = line.curvature[seg];
        const outward = c === 0 ? (Math.random() < 0.5 ? 1 : -1) : Math.sign(c);
        mistakeOffsetRef.current = outward * (1.4 + Math.random() * 1.8);
        // Sometimes brake late (drop brake reaction briefly)
        mistakeBrakeRef.current = Math.random() < 0.45 ? 0.5 : 1;
      }
      mistakeNextRef.current = elapsedRef.current + 9 + Math.random() * 16;
    }
    if (mistakeUntilRef.current <= elapsedRef.current) {
      mistakeOffsetRef.current = 0;
      mistakeBrakeRef.current = 1;
    }

    // ─── Boost timing (smart: prefer straights, behind player, after corner exit) ────
    if (boostTimerRef.current > 0) {
      boostTimerRef.current -= dt;
      if (boostTimerRef.current <= 0) {
        boostTimerRef.current = 0;
        boostActiveRef.current = false;
        boostCooldownRef.current = (config.boostInterval * (0.55 + Math.random() * 0.5)) / aggroForBoost;
      }
    } else {
      boostCooldownRef.current -= dt;
      if (boostCooldownRef.current <= 0) {
        let upcomingClear = true;
        for (let k = 1; k <= 10; k++) {
          if (line.curvAbs[(seg + k) % N] > 0.4) { upcomingClear = false; break; }
        }
        const here = line.curvAbs[seg];
        const cornerThreshold = aggroForBoost > 1.4 ? 0.45 : 0.32;
        const goodSpot = here < cornerThreshold && upcomingClear;
        const eagerness = 0.35 + 0.5 * Math.max(0, aggroForBoost - 0.9);
        const wantBoost = goodSpot && (aggroForBoost >= 1.2 || Math.random() < eagerness);
        if (wantBoost) {
          boostActiveRef.current = true;
          const durMul = 0.8 + Math.random() * 0.4 + Math.max(0, (aggroForBoost - 1) * 0.25);
          boostTimerRef.current = config.boostDuration * durMul;
        }
      }
    }
    if (!boostActiveRef.current) {
      for (const pad of boostPads) {
        const dx = myPos.x - pad.x;
        const dz = myPos.z - pad.z;
        if (dx * dx + dz * dz < BOOST_PAD_RADIUS * BOOST_PAD_RADIUS) {
          boostActiveRef.current = true;
          boostTimerRef.current = 3.2;
          boostCooldownRef.current = config.boostInterval;
          break;
        }
      }
    }
    const isBoost = boostActiveRef.current;

    // ─── Locate player (segment + lateral) once ───────
    let playerSeg = -1;
    let playerLat = 0;
    let playerDistAhead = Infinity;
    if (playerPositionRef) {
      const ppos = playerPositionRef.current;
      let best = Infinity;
      for (let k = -12; k <= 30; k++) {
        const idx = (seg + k + N) % N;
        const dx = ppos.x - pts[idx].x;
        const dz = ppos.z - pts[idx].z;
        const d = dx * dx + dz * dz;
        if (d < best) { best = d; playerSeg = idx; }
      }
      const r0 = line.right[playerSeg];
      const rx = ppos.x - pts[playerSeg].x;
      const rz = ppos.z - pts[playerSeg].z;
      playerLat = rx * r0.x + rz * r0.z;
      // Forward distance along bot heading
      const ax = ppos.x - myPos.x;
      const az = ppos.z - myPos.z;
      playerDistAhead = ax * dir.x + az * dir.z;
    }

    // ─── Rubber-banding vs player ─────────────────────
    let rubber = 1;
    if (playerSeg >= 0) {
      const d = modDelta(playerSeg, seg, N);
      if (d > 6) rubber = 1.06;
      else if (d < -6) rubber = 0.94;
    }

    // ─── Steering target (racing-line + overtake) ────
    const targetSeg = (seg + config.lookahead) % N;
    const baseOffset = line.apexOffset[targetSeg] * pers.apexBias;

    let avoidOffset = 0;
    let frontBlocked = false;
    const considerOther = (op: THREE.Vector3, oseg: number, oLat: number) => {
      const segDelta = modDelta(oseg, seg, N);
      if (segDelta < 0 || segDelta > 14) return;
      const ax = op.x - myPos.x;
      const az = op.z - myPos.z;
      const fwd = ax * dir.x + az * dir.z;
      if (fwd < 0 || fwd > AVOID_FORWARD_DIST) return;
      const side = oLat >= 0 ? -1 : 1;
      const weight = 1 - fwd / AVOID_FORWARD_DIST;
      avoidOffset += side * MAX_LATERAL * 0.9 * weight * pers.aggression * diff.aggressionMul;
      const dist = Math.hypot(ax, az);
      if (fwd < 4.5 && dist < COLLISION_RADIUS * 1.7) frontBlocked = true;
    };
    for (let i = 0; i < BOT_RUNTIME.length; i++) {
      if (i === index) continue;
      const ob = BOT_RUNTIME[i];
      if (!ob) continue;
      considerOther(ob.pos, ob.seg, ob.lateral);
    }
    if (playerPositionRef && playerSeg >= 0) {
      considerOther(playerPositionRef.current, playerSeg, playerLat);
    }
    avoidOffset = THREE.MathUtils.clamp(avoidOffset, -MAX_LATERAL, MAX_LATERAL);

    const wantLateral = THREE.MathUtils.clamp(
      baseOffset + avoidOffset + mistakeOffsetRef.current,
      -MAX_LATERAL,
      MAX_LATERAL
    );
    lateralRef.current += (wantLateral - lateralRef.current) * Math.min(1, 4 * dt);

    // World steering target
    const targetPt = pts[targetSeg];
    const r = line.right[targetSeg];
    const tx = targetPt.x + r.x * lateralRef.current;
    const tz = targetPt.z + r.z * lateralRef.current;
    const toTx = tx - myPos.x;
    const toTz = tz - myPos.z;
    const tLen = Math.hypot(toTx, toTz);
    if (tLen > 1e-3) {
      const nx = toTx / tLen, nz = toTz / tLen;
      const steerLerp = Math.min(1, 5 * dt);
      dir.x += (nx - dir.x) * steerLerp;
      dir.z += (nz - dir.z) * steerLerp;
      const dl = Math.hypot(dir.x, dir.z) || 1;
      dir.x /= dl; dir.z /= dl;
    }

    // ─── Target speed (slow in, fast out) ─────────────
    const surfaceGrip = getActiveMap().gripMultiplier ?? 1;
    // Slippery surfaces force bots to slow down more for corners.
    const cornerScale =
      (0.55 / Math.max(0.5, pers.cornerGrip * diff.cornerGripMul)) / surfaceGrip;
    let safeMin = Infinity;
    for (let k = 0; k <= 14; k++) {
      const idx = (seg + k) % N;
      const v = config.speed * (1 - line.curvAbs[idx] * cornerScale) * pers.straightBoost;
      if (v < safeMin) safeMin = v;
    }
    let targetSpeed = safeMin * speedMul * rubber;
    if (isBoost) targetSpeed *= BOT_BOOST_MULT;
    if (frontBlocked) targetSpeed *= 0.7;
    if (bumpedUntilRef.current > elapsedRef.current) targetSpeed *= 0.6;

    const accel = 8 * dt;
    const brake = 18 * dt * pers.brakeReact * diff.brakeMul * mistakeBrakeRef.current;
    if (speedRef.current < targetSpeed) {
      speedRef.current = Math.min(targetSpeed, speedRef.current + accel);
    } else {
      speedRef.current = Math.max(targetSpeed, speedRef.current - brake);
    }
    if (speedRef.current < 6) speedRef.current = 6;
    const currentSpeed = speedRef.current;

    // Move
    myPos.x += dir.x * currentSpeed * dt;
    myPos.z += dir.z * currentSpeed * dt;
    myPos.y = 0.5;

    // ─── Soft collision push (bots + player) ─────────
    const softPush = (ox: number, oz: number) => {
      const dx = myPos.x - ox;
      const dz = myPos.z - oz;
      const d2 = dx * dx + dz * dz;
      if (d2 < COLLISION_RADIUS * COLLISION_RADIUS && d2 > 1e-4) {
        const d = Math.sqrt(d2);
        const push = (COLLISION_RADIUS - d) * 0.5;
        myPos.x += (dx / d) * push;
        myPos.z += (dz / d) * push;
        bumpedUntilRef.current = elapsedRef.current + 0.5;
      }
    };
    for (let i = 0; i < BOT_RUNTIME.length; i++) {
      if (i === index) continue;
      const ob = BOT_RUNTIME[i];
      if (!ob) continue;
      softPush(ob.pos.x, ob.pos.z);
    }
    if (playerPositionRef && Math.abs(playerDistAhead) < 4) {
      const pp = playerPositionRef.current;
      softPush(pp.x, pp.z);
    }

    // ─── Advance segment via projection along tangent ─
    const cur = pts[seg];
    const next = pts[(seg + 1) % N];
    const tx2 = next.x - cur.x;
    const tz2 = next.z - cur.z;
    const segLenSq = tx2 * tx2 + tz2 * tz2;
    const px = myPos.x - cur.x;
    const pz = myPos.z - cur.z;
    const proj = (px * tx2 + pz * tz2) / Math.max(0.001, segLenSq);
    if (proj > 0.85) segRef.current = (seg + 1) % N;

    // Lap detection
    const sNow = segRef.current;
    const prevSeg = prevSegRef.current;
    const mid = Math.floor(N / 2);
    if (sNow > mid - 10 && sNow < mid + 10) midpointReached.current = true;
    if (midpointReached.current && prevSeg > N * 0.9 && sNow < N * 0.1) {
      midpointReached.current = false;
      lapRef.current += 1;
      if (lapRef.current > TOTAL_LAPS) {
        lapRef.current = TOTAL_LAPS;
        finishedRef.current = true;
        boostActiveRef.current = false;
      }
    }
    prevSegRef.current = sNow;

    // Update runtime slot for sibling awareness
    const slot = BOT_RUNTIME[index];
    if (slot) { slot.pos = myPos; slot.seg = sNow; slot.lateral = lateralRef.current; }

    // Apply transform
    if (groupRef.current) {
      groupRef.current.position.copy(myPos);
      groupRef.current.rotation.y = Math.atan2(dir.x, dir.z);
    }

    // Boost visuals
    if (bodyRef.current) {
      (bodyRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = isBoost
        ? 0.75 + Math.sin(Date.now() * 0.012) * 0.3
        : 0.3;
    }
    const exIntensity = isBoost ? 3.5 + Math.sin(Date.now() * 0.025) * 1.5 : 0.5;
    const exColor = isBoost ? "#ff6600" : "#ff4400";
    const exScaleZ = isBoost ? 1 + Math.sin(Date.now() * 0.04) * 0.5 : 1;
    if (exhaustLeftRef.current) {
      const mat = exhaustLeftRef.current.material as THREE.MeshStandardMaterial;
      mat.emissive.set(exColor); mat.emissiveIntensity = exIntensity;
      exhaustLeftRef.current.scale.z = exScaleZ;
    }
    if (exhaustRightRef.current) {
      const mat = exhaustRightRef.current.material as THREE.MeshStandardMaterial;
      mat.emissive.set(exColor); mat.emissiveIntensity = exIntensity;
      exhaustRightRef.current.scale.z = exScaleZ;
    }
    if (exhaustLightRef.current) {
      exhaustLightRef.current.color.set(isBoost ? "#ff6600" : "#ff4400");
      exhaustLightRef.current.intensity = isBoost ? 4 + Math.sin(Date.now() * 0.025) * 2 : 0.8;
    }
    if (glowLightRef.current) glowLightRef.current.intensity = isBoost ? 1.2 : 0.6;

    if (onUpdate) {
      updateTimerRef.current += dt;
      if (updateTimerRef.current >= UPDATE_INTERVAL) {
        updateTimerRef.current = 0;
        onUpdate(index, lapRef.current, isBoost);
      }
    }
  });

  return (
    <group ref={groupRef}>
      <mesh ref={bodyRef} position={[0, 0.15, 0]}>
        <boxGeometry args={[1.8, 0.5, 3.8]} />
        <meshStandardMaterial color={config.color} emissive={config.emissive} emissiveIntensity={0.3} roughness={0.3} metalness={0.8} />
      </mesh>

      <mesh position={[0, 0.55, 0.3]}>
        <boxGeometry args={[1.3, 0.4, 1.6]} />
        <meshStandardMaterial color="#050510" roughness={0.2} metalness={0.8} transparent opacity={0.9} />
      </mesh>

      <mesh position={[0, -0.1, 1.8]}>
        <boxGeometry args={[2.4, 0.1, 0.5]} />
        <meshStandardMaterial color={config.color} emissive={config.emissive} emissiveIntensity={0.25} metalness={0.9} />
      </mesh>

      <mesh position={[0, 0.5, -1.6]}>
        <boxGeometry args={[2.2, 0.1, 0.4]} />
        <meshStandardMaterial color={config.color} emissive={config.emissive} emissiveIntensity={0.25} metalness={0.9} />
      </mesh>

      <mesh position={[-1.1, -0.05, 0.1]}>
        <boxGeometry args={[0.4, 0.35, 2.2]} />
        <meshStandardMaterial color={config.color} emissive={config.emissive} emissiveIntensity={0.1} metalness={0.7} />
      </mesh>
      <mesh position={[1.1, -0.05, 0.1]}>
        <boxGeometry args={[0.4, 0.35, 2.2]} />
        <meshStandardMaterial color={config.color} emissive={config.emissive} emissiveIntensity={0.1} metalness={0.7} />
      </mesh>

      <mesh position={[-0.5, 0.1, 1.95]}>
        <boxGeometry args={[0.35, 0.18, 0.06]} />
        <meshStandardMaterial color="#ffffff" emissive={config.emissive} emissiveIntensity={2} />
      </mesh>
      <mesh position={[0.5, 0.1, 1.95]}>
        <boxGeometry args={[0.35, 0.18, 0.06]} />
        <meshStandardMaterial color="#ffffff" emissive={config.emissive} emissiveIntensity={2} />
      </mesh>

      <mesh ref={exhaustLeftRef} position={[-0.4, -0.05, -2.0]}>
        <boxGeometry args={[0.2, 0.15, 0.1]} />
        <meshStandardMaterial color="#ff4400" emissive="#ff4400" emissiveIntensity={0.5} />
      </mesh>
      <mesh ref={exhaustRightRef} position={[0.4, -0.05, -2.0]}>
        <boxGeometry args={[0.2, 0.15, 0.1]} />
        <meshStandardMaterial color="#ff4400" emissive="#ff4400" emissiveIntensity={0.5} />
      </mesh>
      <pointLight ref={exhaustLightRef} position={[0, 0, -2.1]} intensity={0.8} distance={8} color="#ff4400" />

      {(
        [[-1.1, -0.2, 1.2], [1.1, -0.2, 1.2], [-1.1, -0.2, -1.2], [1.1, -0.2, -1.2]] as [number, number, number][]
      ).map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.35, 0.35, 0.28, 12]} />
          <meshStandardMaterial color="#111118" roughness={0.8} metalness={0.3} />
        </mesh>
      ))}

      <pointLight ref={glowLightRef} color={config.emissive} intensity={0.6} distance={12} />
    </group>
  );
}

interface AiBotsProps {
  isRacing: boolean;
  difficulty?: AiDifficulty;
  level?: number;
  playerPositionRef?: React.MutableRefObject<THREE.Vector3>;
  onUpdate?: (index: number, lap: number, boostActive: boolean) => void;
}

export default function AiBots({ isRacing, difficulty = "MEDIUM", level, playerPositionRef, onUpdate }: AiBotsProps) {
  return (
    <>
      {BOT_CONFIGS.map((cfg, i) => (
        <AiBot
          key={i}
          config={cfg}
          index={i}
          isRacing={isRacing}
          difficulty={difficulty}
          level={level}
          playerPositionRef={playerPositionRef}
          onUpdate={onUpdate}
        />
      ))}
    </>
  );
}
