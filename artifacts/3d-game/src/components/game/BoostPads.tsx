import { useRef, useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { getBoostPadPositions, BOOST_COOLDOWN } from "@/lib/trackData";

interface BoostPadProps {
  position: THREE.Vector3;
  onBoost: () => void;
  carPosition: React.MutableRefObject<THREE.Vector3>;
  index: number;
}

function BoostPad({ position, onBoost, carPosition, index }: BoostPadProps) {
  const meshRef = useRef<THREE.Mesh>(null!);
  const ringRef = useRef<THREE.Mesh>(null!);
  const cooldownRef = useRef(0);
  const lightRef = useRef<THREE.PointLight>(null!);
  const PICKUP_RADIUS = 5;

  useFrame((_, delta) => {
    if (cooldownRef.current > 0) {
      cooldownRef.current -= delta;
    }

    const isReady = cooldownRef.current <= 0;

    // Animate pad
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 1.5;
      const scale = isReady ? 1 : 0.4;
      meshRef.current.scale.setScalar(
        THREE.MathUtils.lerp(meshRef.current.scale.x, scale, delta * 5)
      );
      (meshRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = isReady
        ? 1.5 + Math.sin(Date.now() * 0.004) * 0.5
        : 0.2;
    }

    if (ringRef.current) {
      ringRef.current.rotation.y -= delta * 2;
      ringRef.current.rotation.z += delta * 0.5;
    }

    if (lightRef.current) {
      lightRef.current.intensity = isReady
        ? 1.5 + Math.sin(Date.now() * 0.004) * 0.5
        : 0;
    }

    // Check pickup
    if (isReady) {
      const dx = carPosition.current.x - position.x;
      const dz = carPosition.current.z - position.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist < PICKUP_RADIUS) {
        cooldownRef.current = BOOST_COOLDOWN;
        onBoost();
      }
    }
  });

  return (
    <group position={[position.x, position.y + 0.3, position.z]}>
      {/* Base glow pad */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.25, 0]}>
        <circleGeometry args={[3.5, 32]} />
        <meshBasicMaterial
          color="#ffaa00"
          transparent
          opacity={0.15}
        />
      </mesh>

      {/* Main pad */}
      <mesh ref={meshRef}>
        <boxGeometry args={[2.5, 0.25, 2.5]} />
        <meshStandardMaterial
          color="#ff8800"
          emissive="#ff6600"
          emissiveIntensity={1.5}
          roughness={0.3}
          metalness={0.8}
        />
      </mesh>

      {/* Rotating ring */}
      <mesh ref={ringRef} position={[0, 0.5, 0]}>
        <torusGeometry args={[1.8, 0.12, 8, 32]} />
        <meshStandardMaterial
          color="#ffdd00"
          emissive="#ffdd00"
          emissiveIntensity={2}
        />
      </mesh>

      {/* Second ring tilted */}
      <mesh position={[0, 0.8, 0]} rotation={[Math.PI / 3, 0, 0]}>
        <torusGeometry args={[1.4, 0.08, 8, 32]} />
        <meshStandardMaterial
          color="#ff8800"
          emissive="#ff8800"
          emissiveIntensity={2}
        />
      </mesh>

      {/* Light */}
      <pointLight
        ref={lightRef}
        color="#ff9900"
        intensity={1.5}
        distance={15}
      />

      {/* Arrow indicator */}
      <mesh position={[0, 1.5, 0]}>
        <coneGeometry args={[0.3, 0.8, 4]} />
        <meshStandardMaterial
          color="#ffff00"
          emissive="#ffff00"
          emissiveIntensity={2}
        />
      </mesh>
    </group>
  );
}

interface BoostPadsProps {
  onBoost: () => void;
  carPosition: React.MutableRefObject<THREE.Vector3>;
}

export default function BoostPads({ onBoost, carPosition }: BoostPadsProps) {
  const positions = useMemo(() => getBoostPadPositions(), []);

  return (
    <>
      {positions.map((pos, i) => (
        <BoostPad
          key={i}
          index={i}
          position={pos}
          onBoost={onBoost}
          carPosition={carPosition}
        />
      ))}
    </>
  );
}
