import { useRef, useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { getSampledTrackPoints, TRACK_SEGMENTS, TRACK_WIDTH } from "@/lib/trackData";

const BOT_CONFIGS = [
  { startSegment: 248, speed: 22, color: "#cc2222", emissive: "#ff0000" },
  { startSegment: 245, speed: 20, color: "#22aa22", emissive: "#00ff44" },
  { startSegment: 242, speed: 21, color: "#cc8800", emissive: "#ffaa00" },
];

const LOOKAHEAD = 4;
const WAYPOINT_THRESHOLD = 3.5;

// Pre-allocated to avoid per-frame GC pressure
const _toTarget = new THREE.Vector3();

interface BotConfig {
  startSegment: number;
  speed: number;
  color: string;
  emissive: string;
}

function AiBot({ config }: { config: BotConfig }) {
  const groupRef = useRef<THREE.Group>(null!);
  const segRef = useRef(config.startSegment);

  const pts = useMemo(() => getSampledTrackPoints(), []);

  const posRef = useRef(pts[config.startSegment].clone().setY(0.5));
  const dirRef = useRef(
    new THREE.Vector3()
      .subVectors(pts[(config.startSegment + 1) % TRACK_SEGMENTS], pts[config.startSegment])
      .normalize()
      .setY(0)
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const pos = posRef.current;
    const dir = dirRef.current;

    // Steer toward a waypoint ahead on the curve
    const targetSeg = (segRef.current + LOOKAHEAD) % TRACK_SEGMENTS;
    const target = pts[targetSeg];

    _toTarget.set(target.x - pos.x, 0, target.z - pos.z);
    if (_toTarget.lengthSq() > 0.0001) {
      _toTarget.normalize();
      dir.lerp(_toTarget, Math.min(1, 5 * dt));
      dir.normalize();
    }

    // Move forward
    pos.x += dir.x * config.speed * dt;
    pos.z += dir.z * config.speed * dt;
    pos.y = 0.5;

    // Advance segment when close enough to current target
    const cur = pts[segRef.current];
    const dx = pos.x - cur.x;
    const dz = pos.z - cur.z;
    if (dx * dx + dz * dz < WAYPOINT_THRESHOLD * WAYPOINT_THRESHOLD) {
      segRef.current = (segRef.current + 1) % TRACK_SEGMENTS;
    }

    // Wall clamp — keep bot inside track boundary using local search
    const WALL = TRACK_WIDTH / 2 - 0.6;
    let nearDistSq = Infinity;
    let nearPtX = cur.x;
    let nearPtZ = cur.z;
    for (let i = -20; i <= 20; i++) {
      const idx = ((segRef.current + i) % TRACK_SEGMENTS + TRACK_SEGMENTS) % TRACK_SEGMENTS;
      const cdx = pos.x - pts[idx].x;
      const cdz = pos.z - pts[idx].z;
      const dsq = cdx * cdx + cdz * cdz;
      if (dsq < nearDistSq) { nearDistSq = dsq; nearPtX = pts[idx].x; nearPtZ = pts[idx].z; }
    }
    const nearDist = Math.sqrt(nearDistSq);
    if (nearDist > WALL && nearDist > 0.001) {
      const inv = WALL / nearDist;
      pos.x = nearPtX + (pos.x - nearPtX) * inv;
      pos.z = nearPtZ + (pos.z - nearPtZ) * inv;
    }

    // Apply to mesh
    if (groupRef.current) {
      groupRef.current.position.copy(pos);
      groupRef.current.rotation.y = Math.atan2(dir.x, dir.z);
    }
  });

  return (
    <group ref={groupRef}>
      {/* Body */}
      <mesh position={[0, 0.15, 0]}>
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
        <meshStandardMaterial color={config.color} emissive={config.emissive} emissiveIntensity={0.2} metalness={0.9} />
      </mesh>

      {/* Rear wing */}
      <mesh position={[0, 0.5, -1.6]}>
        <boxGeometry args={[2.2, 0.1, 0.4]} />
        <meshStandardMaterial color={config.color} emissive={config.emissive} emissiveIntensity={0.2} metalness={0.9} />
      </mesh>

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
          <meshStandardMaterial color="#111118" roughness={0.8} />
        </mesh>
      ))}

      {/* Color glow */}
      <pointLight color={config.emissive} intensity={0.5} distance={10} />
    </group>
  );
}

export default function AiBots() {
  return (
    <>
      {BOT_CONFIGS.map((cfg, i) => (
        <AiBot key={i} config={cfg} />
      ))}
    </>
  );
}
