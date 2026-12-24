import { useRef, useMemo, useEffect } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import {
  getSampledTrackPoints,
  getBoostPadPositions,
  getActiveMap,
  TOTAL_LAPS,
} from "@/lib/trackData";
import {
  buildTrackPath,
  getAiProfile,
  locateOnTrack,
  sampleTrack,
  stepAi,
  trackGap,
  wrapAngle,
  type AiDifficulty,
  type Driver,
  type Personality,
  type TrackPath,
} from "@/lib/aiDriver";

export type { AiDifficulty };

const BOOST_PAD_RADIUS = 7;
const UPDATE_INTERVAL = 0.4;

interface BotConfig {
  name: string;
  color: string;
  emissive: string;
  /** Grid slot: metres behind the start line and offset from centre. */
  gridBehind: number;
  gridLateral: number;
  boostInterval: number;
  boostDuration: number;
  personality: Personality;
}

export const BOT_CONFIGS: BotConfig[] = [
  {
    name: "VIPER", color: "#cc1111", emissive: "#ff2200",
    gridBehind: 6, gridLateral: -3.2, boostInterval: 7, boostDuration: 3,
    personality: { topSpeed: 1, acceleration: 1, cornering: 1.1, apex: 0.85 },
  },
  {
    name: "BLAZE", color: "#22aa22", emissive: "#00ff44",
    gridBehind: 12, gridLateral: 3.2, boostInterval: 9, boostDuration: 2.5,
    personality: { topSpeed: 0.95, acceleration: 1.15, cornering: 1, apex: 0.65 },
  },
  {
    name: "GHOST", color: "#cc7700", emissive: "#ffaa00",
    gridBehind: 18, gridLateral: -3.2, boostInterval: 11, boostDuration: 2.4,
    personality: { topSpeed: 0.98, acceleration: 0.9, cornering: 0.85, apex: 0.45 },
  },
];

/** Shared per-race positions so rivals can see one another. */
const BOT_RUNTIME: (Driver | null)[] = [null, null, null];

interface AiBotProps {
  config: BotConfig;
  index: number;
  path: TrackPath;
  isRacing: boolean;
  difficulty: AiDifficulty;
  level?: number;
  playerPositionRef?: React.MutableRefObject<THREE.Vector3>;
  onUpdate?: (index: number, lap: number, boostActive: boolean) => void;
}

function AiBot({ config, index, path, isRacing, difficulty, level, playerPositionRef, onUpdate }: AiBotProps) {
  const groupRef = useRef<THREE.Group>(null!);
  const bodyRef = useRef<THREE.Mesh>(null!);
  const exhaustLeftRef = useRef<THREE.Mesh>(null!);
  const exhaustRightRef = useRef<THREE.Mesh>(null!);
  const exhaustLightRef = useRef<THREE.PointLight>(null!);
  const glowLightRef = useRef<THREE.PointLight>(null!);

  const boostPads = useMemo(() => getBoostPadPositions(), []);
  const profile = getAiProfile(difficulty, level);

  const driver = useRef<Driver>({ distance: -config.gridBehind, lateral: config.gridLateral, speed: 0 });
  const player = useRef<Driver>({ distance: 0, lateral: 0, speed: 0 });
  const headingRef = useRef<number | null>(null);
  const boostTimerRef = useRef(0);
  const boostCooldownRef = useRef(config.boostInterval * (0.4 + Math.random() * 0.6));
  const finishedRef = useRef(false);
  const updateTimerRef = useRef(0);

  useEffect(() => {
    BOT_RUNTIME[index] = driver.current;
    return () => { BOT_RUNTIME[index] = null; };
  }, [index]);

  const place = (x: number, z: number, rotY: number) => {
    groupRef.current?.position.set(x, 0.5, z);
    if (groupRef.current) groupRef.current.rotation.y = rotY;
  };

  // Show the grid during the countdown.
  useEffect(() => {
    const car = driver.current;
    const at = sampleTrack(path, car.distance);
    place(at.x + Math.cos(at.heading) * car.lateral, at.z - Math.sin(at.heading) * car.lateral, at.heading);
  }, [path]);

  useFrame((_, delta) => {
    if (!isRacing) return;
    const dt = Math.min(delta, 0.1);
    const car = driver.current;

    const others: Driver[] = [];
    for (let i = 0; i < BOT_RUNTIME.length; i++) {
      const other = BOT_RUNTIME[i];
      if (i !== index && other) others.push(other);
    }

    let pace = 1;
    if (playerPositionRef) {
      const at = locateOnTrack(path, playerPositionRef.current.x, playerPositionRef.current.z);
      const seen = player.current;
      const moved = trackGap(path, seen.distance, at.s);
      seen.speed = THREE.MathUtils.damp(seen.speed, Math.max(0, moved / Math.max(dt, 0.001)), 6, dt);
      seen.distance = at.s;
      seen.lateral = at.lateral;
      others.push(seen);
      const gap = trackGap(path, car.distance, at.s);
      if (gap > 80) pace = 1.05;
      else if (gap < -80) pace = 0.95;
    }

    // Boost on straights, and whenever it drives over a pad.
    if (boostTimerRef.current > 0) {
      boostTimerRef.current -= dt;
    } else {
      boostCooldownRef.current -= dt;
      const straight = [0, 30, 60].every((d) => Math.abs(sampleTrack(path, car.distance + d).curvature) < 0.008);
      const x = groupRef.current?.position.x ?? 0;
      const z = groupRef.current?.position.z ?? 0;
      const onPad = boostPads.some((pad) => (x - pad.x) ** 2 + (z - pad.z) ** 2 < BOOST_PAD_RADIUS ** 2);
      if (onPad || (boostCooldownRef.current <= 0 && straight)) {
        boostTimerRef.current = config.boostDuration;
        boostCooldownRef.current = config.boostInterval;
      }
    }
    const isBoost = boostTimerRef.current > 0 && !finishedRef.current;

    // After the flag, cruise on so nobody is left parked on the line.
    if (finishedRef.current) pace = 0.5;

    const steps = Math.ceil(dt / (1 / 60));
    for (let i = 0; i < steps; i++) {
      stepAi(car, {
        path, profile, personality: config.personality, others, boost: isBoost,
        grip: getActiveMap().gripMultiplier ?? 1, pace,
      }, dt / steps);
    }

    const at = sampleTrack(path, car.distance);
    const x = at.x + Math.cos(at.heading) * car.lateral;
    const z = at.z - Math.sin(at.heading) * car.lateral;
    // Point the nose where the car is actually travelling, smoothly.
    const from = groupRef.current?.position;
    const moved = from ? Math.hypot(x - from.x, z - from.z) : 0;
    const travel = from && moved > 0.02 ? Math.atan2(x - from.x, z - from.z) : at.heading;
    headingRef.current ??= at.heading;
    headingRef.current += wrapAngle(travel - headingRef.current) * (1 - Math.exp(-12 * dt));
    place(x, z, headingRef.current);

    const lap = Math.max(1, Math.floor(car.distance / path.length) + 1);
    let justFinished = false;
    if (!finishedRef.current && car.distance >= path.length * TOTAL_LAPS) {
      finishedRef.current = true;
      justFinished = true;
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
      if (justFinished || updateTimerRef.current >= UPDATE_INTERVAL) {
        updateTimerRef.current = 0;
        // One past the last lap marks a car that has taken the flag.
        onUpdate(index, finishedRef.current ? TOTAL_LAPS + 1 : Math.min(lap, TOTAL_LAPS), isBoost);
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
  const path = useMemo(() => buildTrackPath(getSampledTrackPoints()), []);
  return (
    <>
      {BOT_CONFIGS.map((cfg, i) => (
        <AiBot
          key={i}
          config={cfg}
          index={i}
          path={path}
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
