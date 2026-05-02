import { useRef, useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import {
  getSampledTrackPoints,
  getBoostPadPositions,
  TRACK_SEGMENTS,
  TOTAL_LAPS,
} from "@/lib/trackData";

const BOT_BOOST_MULT = 1.75;
const BOOST_PAD_RADIUS = 7;
const WAYPOINT_THRESHOLD = 3.5;
const UPDATE_INTERVAL = 0.4; // seconds between standings callbacks

const _toTarget = new THREE.Vector3();

interface BotConfig {
  name: string;
  color: string;
  emissive: string;
  startSegment: number;
  speed: number;
  lookahead: number;
  boostInterval: number;
  boostDuration: number;
}

export const BOT_CONFIGS: BotConfig[] = [
  {
    name: "VIPER",
    color: "#cc1111",
    emissive: "#ff2200",
    startSegment: 248,
    speed: 25,
    lookahead: 6,
    boostInterval: 6,
    boostDuration: 3.0,
  },
  {
    name: "BLAZE",
    color: "#22aa22",
    emissive: "#00ff44",
    startSegment: 245,
    speed: 20,
    lookahead: 4,
    boostInterval: 10,
    boostDuration: 2.2,
  },
  {
    name: "GHOST",
    color: "#cc7700",
    emissive: "#ffaa00",
    startSegment: 242,
    speed: 17,
    lookahead: 3,
    boostInterval: 16,
    boostDuration: 1.5,
  },
];

interface AiBotProps {
  config: BotConfig;
  index: number;
  onUpdate?: (index: number, lap: number, boostActive: boolean) => void;
}

function AiBot({ config, index, onUpdate }: AiBotProps) {
  const groupRef = useRef<THREE.Group>(null!);
  const bodyRef = useRef<THREE.Mesh>(null!);
  const exhaustLeftRef = useRef<THREE.Mesh>(null!);
  const exhaustRightRef = useRef<THREE.Mesh>(null!);
  const exhaustLightRef = useRef<THREE.PointLight>(null!);
  const glowLightRef = useRef<THREE.PointLight>(null!);

  const pts = useMemo(() => getSampledTrackPoints(), []);
  const boostPads = useMemo(() => getBoostPadPositions(), []);

  const segRef = useRef(config.startSegment);
  const posRef = useRef(pts[config.startSegment].clone().setY(0.5));
  const dirRef = useRef(
    new THREE.Vector3()
      .subVectors(pts[(config.startSegment + 1) % TRACK_SEGMENTS], pts[config.startSegment])
      .normalize()
      .setY(0)
  );

  // Boost state
  const boostActiveRef = useRef(false);
  const boostTimerRef = useRef(0);
  const boostCooldownRef = useRef(config.boostInterval * (0.4 + Math.random() * 0.8));

  // Lap tracking
  const lapRef = useRef(1);
  const prevSegRef = useRef(config.startSegment);
  const midpointReached = useRef(false);
  const finishedRef = useRef(false);

  // Callback throttle
  const updateTimerRef = useRef(0);

  useFrame((_, delta) => {
    if (finishedRef.current) return;
    const dt = Math.min(delta, 0.05);

    // ── Boost countdown ─────────────────────────────────────
    if (boostTimerRef.current > 0) {
      boostTimerRef.current -= dt;
      if (boostTimerRef.current <= 0) {
        boostTimerRef.current = 0;
        boostActiveRef.current = false;
        boostCooldownRef.current = config.boostInterval * (0.7 + Math.random() * 0.6);
      }
    } else {
      boostCooldownRef.current -= dt;
      if (boostCooldownRef.current <= 0) {
        boostActiveRef.current = true;
        boostTimerRef.current = config.boostDuration * (0.8 + Math.random() * 0.4);
      }
    }

    // Boost near boost pads
    if (!boostActiveRef.current) {
      const pos = posRef.current;
      for (const pad of boostPads) {
        const dx = pos.x - pad.x;
        const dz = pos.z - pad.z;
        if (dx * dx + dz * dz < BOOST_PAD_RADIUS * BOOST_PAD_RADIUS) {
          boostActiveRef.current = true;
          boostTimerRef.current = 3.2;
          boostCooldownRef.current = config.boostInterval;
          break;
        }
      }
    }

    const isBoost = boostActiveRef.current;
    const currentSpeed = isBoost ? config.speed * BOT_BOOST_MULT : config.speed;

    // ── Steering toward lookahead waypoint ───────────────────
    const pos = posRef.current;
    const dir = dirRef.current;
    const targetSeg = (segRef.current + config.lookahead) % TRACK_SEGMENTS;
    const target = pts[targetSeg];

    _toTarget.set(target.x - pos.x, 0, target.z - pos.z);
    if (_toTarget.lengthSq() > 0.0001) {
      _toTarget.normalize();
      dir.lerp(_toTarget, Math.min(1, 5 * dt));
      dir.normalize();
    }

    pos.x += dir.x * currentSpeed * dt;
    pos.z += dir.z * currentSpeed * dt;
    pos.y = 0.5;

    // Advance waypoint segment
    const cur = pts[segRef.current];
    const dx = pos.x - cur.x;
    const dz = pos.z - cur.z;
    if (dx * dx + dz * dz < WAYPOINT_THRESHOLD * WAYPOINT_THRESHOLD) {
      segRef.current = (segRef.current + 1) % TRACK_SEGMENTS;
    }

    // ── Lap detection ────────────────────────────────────────
    const seg = segRef.current;
    const prevSeg = prevSegRef.current;
    const mid = Math.floor(TRACK_SEGMENTS / 2);

    if (seg > mid - 10 && seg < mid + 10) midpointReached.current = true;

    if (
      midpointReached.current &&
      prevSeg > TRACK_SEGMENTS * 0.9 &&
      seg < TRACK_SEGMENTS * 0.1
    ) {
      midpointReached.current = false;
      lapRef.current += 1;
      if (lapRef.current > TOTAL_LAPS) {
        lapRef.current = TOTAL_LAPS;
        finishedRef.current = true;
        boostActiveRef.current = false;
      }
    }
    prevSegRef.current = seg;

    // ── Mesh update ──────────────────────────────────────────
    if (groupRef.current) {
      groupRef.current.position.copy(pos);
      groupRef.current.rotation.y = Math.atan2(dir.x, dir.z);
    }

    // Body glow during boost
    if (bodyRef.current) {
      (bodyRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = isBoost
        ? 0.75 + Math.sin(Date.now() * 0.012) * 0.3
        : 0.3;
    }

    // Exhaust flame visuals
    const exIntensity = isBoost ? 3.5 + Math.sin(Date.now() * 0.025) * 1.5 : 0.5;
    const exColor = isBoost ? "#ff6600" : "#ff4400";
    const exScaleZ = isBoost ? 1 + Math.sin(Date.now() * 0.04) * 0.5 : 1;

    if (exhaustLeftRef.current) {
      const mat = exhaustLeftRef.current.material as THREE.MeshStandardMaterial;
      mat.emissive.set(exColor);
      mat.emissiveIntensity = exIntensity;
      exhaustLeftRef.current.scale.z = exScaleZ;
    }
    if (exhaustRightRef.current) {
      const mat = exhaustRightRef.current.material as THREE.MeshStandardMaterial;
      mat.emissive.set(exColor);
      mat.emissiveIntensity = exIntensity;
      exhaustRightRef.current.scale.z = exScaleZ;
    }
    if (exhaustLightRef.current) {
      exhaustLightRef.current.color.set(isBoost ? "#ff6600" : "#ff4400");
      exhaustLightRef.current.intensity = isBoost ? 4 + Math.sin(Date.now() * 0.025) * 2 : 0.8;
    }
    if (glowLightRef.current) {
      glowLightRef.current.intensity = isBoost ? 1.2 : 0.6;
    }

    // Throttled callback for standings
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
      {/* Body */}
      <mesh ref={bodyRef} position={[0, 0.15, 0]}>
        <boxGeometry args={[1.8, 0.5, 3.8]} />
        <meshStandardMaterial
          color={config.color}
          emissive={config.emissive}
          emissiveIntensity={0.3}
          roughness={0.3}
          metalness={0.8}
        />
      </mesh>

      {/* Cockpit */}
      <mesh position={[0, 0.55, 0.3]}>
        <boxGeometry args={[1.3, 0.4, 1.6]} />
        <meshStandardMaterial color="#050510" roughness={0.2} metalness={0.8} transparent opacity={0.9} />
      </mesh>

      {/* Front wing */}
      <mesh position={[0, -0.1, 1.8]}>
        <boxGeometry args={[2.4, 0.1, 0.5]} />
        <meshStandardMaterial color={config.color} emissive={config.emissive} emissiveIntensity={0.25} metalness={0.9} />
      </mesh>

      {/* Rear wing */}
      <mesh position={[0, 0.5, -1.6]}>
        <boxGeometry args={[2.2, 0.1, 0.4]} />
        <meshStandardMaterial color={config.color} emissive={config.emissive} emissiveIntensity={0.25} metalness={0.9} />
      </mesh>

      {/* Side pods */}
      <mesh position={[-1.1, -0.05, 0.1]}>
        <boxGeometry args={[0.4, 0.35, 2.2]} />
        <meshStandardMaterial color={config.color} emissive={config.emissive} emissiveIntensity={0.1} metalness={0.7} />
      </mesh>
      <mesh position={[1.1, -0.05, 0.1]}>
        <boxGeometry args={[0.4, 0.35, 2.2]} />
        <meshStandardMaterial color={config.color} emissive={config.emissive} emissiveIntensity={0.1} metalness={0.7} />
      </mesh>

      {/* Headlights */}
      <mesh position={[-0.5, 0.1, 1.95]}>
        <boxGeometry args={[0.35, 0.18, 0.06]} />
        <meshStandardMaterial color="#ffffff" emissive={config.emissive} emissiveIntensity={2} />
      </mesh>
      <mesh position={[0.5, 0.1, 1.95]}>
        <boxGeometry args={[0.35, 0.18, 0.06]} />
        <meshStandardMaterial color="#ffffff" emissive={config.emissive} emissiveIntensity={2} />
      </mesh>

      {/* Exhausts */}
      <mesh ref={exhaustLeftRef} position={[-0.4, -0.05, -2.0]}>
        <boxGeometry args={[0.2, 0.15, 0.1]} />
        <meshStandardMaterial color="#ff4400" emissive="#ff4400" emissiveIntensity={0.5} />
      </mesh>
      <mesh ref={exhaustRightRef} position={[0.4, -0.05, -2.0]}>
        <boxGeometry args={[0.2, 0.15, 0.1]} />
        <meshStandardMaterial color="#ff4400" emissive="#ff4400" emissiveIntensity={0.5} />
      </mesh>
      <pointLight ref={exhaustLightRef} position={[0, 0, -2.1]} intensity={0.8} distance={8} color="#ff4400" />

      {/* Wheels */}
      {(
        [
          [-1.1, -0.2, 1.2],
          [1.1, -0.2, 1.2],
          [-1.1, -0.2, -1.2],
          [1.1, -0.2, -1.2],
        ] as [number, number, number][]
      ).map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.35, 0.35, 0.28, 12]} />
          <meshStandardMaterial color="#111118" roughness={0.8} metalness={0.3} />
        </mesh>
      ))}

      {/* Color glow */}
      <pointLight ref={glowLightRef} color={config.emissive} intensity={0.6} distance={12} />
    </group>
  );
}

interface AiBotsProps {
  onUpdate?: (index: number, lap: number, boostActive: boolean) => void;
}

export default function AiBots({ onUpdate }: AiBotsProps) {
  return (
    <>
      {BOT_CONFIGS.map((cfg, i) => (
        <AiBot key={i} config={cfg} index={i} onUpdate={onUpdate} />
      ))}
    </>
  );
}
