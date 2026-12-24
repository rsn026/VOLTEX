import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { wrapAngle } from "@/lib/aiDriver";

interface RemotePlayerProps {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  lap: number;
}

const _target = new THREE.Vector3();
const _lerpPos = new THREE.Vector3();

export default function RemotePlayer({ name, color, x, y, z, rotY }: RemotePlayerProps) {
  const groupRef = useRef<THREE.Group>(null!);
  const targetPos = useRef(new THREE.Vector3(x, y, z));
  const targetRotY = useRef(rotY);

  targetPos.current.set(x, y === 0 ? 0.5 : y, z);
  targetRotY.current = rotY;

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const dt = Math.min(delta, 0.1);
    _target.copy(targetPos.current);
    _lerpPos.copy(groupRef.current.position);
    _lerpPos.lerp(_target, Math.min(1, dt * 15));
    groupRef.current.position.copy(_lerpPos);
    // Turn the short way round, so a heading crossing ±180° does not spin the car.
    groupRef.current.rotation.y += wrapAngle(targetRotY.current - groupRef.current.rotation.y) * Math.min(1, dt * 15);
  });

  const emissive = color;

  return (
    <group ref={groupRef} position={[x, 0.5, z]}>
      {/* Name label */}
      <Html position={[0, 2.4, 0]} center distanceFactor={20} zIndexRange={[0, 10]}>
        <div
          style={{
            background: "rgba(0,0,0,0.75)",
            border: `1px solid ${color}`,
            color: color,
            fontFamily: "monospace",
            fontSize: "11px",
            fontWeight: "bold",
            padding: "2px 8px",
            borderRadius: "2px",
            whiteSpace: "nowrap",
            textShadow: `0 0 6px ${color}`,
            pointerEvents: "none",
          }}
        >
          {name}
        </div>
      </Html>

      {/* Body */}
      <mesh position={[0, 0.15, 0]}>
        <boxGeometry args={[1.8, 0.5, 3.8]} />
        <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={0.3} roughness={0.3} metalness={0.8} />
      </mesh>

      {/* Cockpit */}
      <mesh position={[0, 0.55, 0.3]}>
        <boxGeometry args={[1.3, 0.4, 1.6]} />
        <meshStandardMaterial color="#050510" roughness={0.2} metalness={0.8} transparent opacity={0.9} />
      </mesh>

      {/* Front wing */}
      <mesh position={[0, -0.1, 1.8]}>
        <boxGeometry args={[2.4, 0.1, 0.5]} />
        <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={0.2} metalness={0.9} />
      </mesh>

      {/* Rear wing */}
      <mesh position={[0, 0.5, -1.6]}>
        <boxGeometry args={[2.2, 0.1, 0.4]} />
        <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={0.2} metalness={0.9} />
      </mesh>

      {/* Side pods */}
      <mesh position={[-1.1, -0.05, 0.1]}>
        <boxGeometry args={[0.4, 0.35, 2.2]} />
        <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={0.1} metalness={0.7} />
      </mesh>
      <mesh position={[1.1, -0.05, 0.1]}>
        <boxGeometry args={[0.4, 0.35, 2.2]} />
        <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={0.1} metalness={0.7} />
      </mesh>

      {/* Wheels */}
      {(
        [
          [-1.1, -0.2, 1.2],
          [1.1, -0.2, 1.2],
          [-1.1, -0.2, -1.2],
          [1.1, -0.2, -1.2],
        ] as [number, number, number][]
      ).map(([wx, wy, wz], i) => (
        <mesh key={i} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.35, 0.35, 0.28, 12]} />
          <meshStandardMaterial color="#111118" roughness={0.8} />
        </mesh>
      ))}

      <pointLight color={color} intensity={0.5} distance={10} />
    </group>
  );
}
