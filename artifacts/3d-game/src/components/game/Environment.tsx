import { useRef } from "react";
import * as THREE from "three";
import { Stars } from "@react-three/drei";

export default function Environment() {
  return (
    <>
      {/* Sky / Stars */}
      <Stars radius={300} depth={60} count={3000} factor={4} saturation={0.5} fade speed={0.5} />

      {/* Fog */}
      <fog attach="fog" args={["#060915", 80, 350]} />

      {/* Lighting */}
      <ambientLight intensity={0.15} color="#1a2a4a" />
      <directionalLight
        position={[50, 100, 50]}
        intensity={0.6}
        color="#8ab4f8"
        castShadow={false}
      />
      <directionalLight
        position={[-50, 80, -80]}
        intensity={0.3}
        color="#a060e0"
      />

      {/* Ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <planeGeometry args={[1200, 1200, 60, 60]} />
        <meshStandardMaterial
          color="#050810"
          roughness={0.95}
          metalness={0.1}
          wireframe={false}
        />
      </mesh>

      {/* Ground grid overlay */}
      <GridOverlay />

      {/* Distant city silhouettes */}
      <CityScape />
    </>
  );
}

function GridOverlay() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]}>
      <planeGeometry args={[600, 600, 40, 40]} />
      <meshBasicMaterial
        color="#0a1832"
        wireframe
        transparent
        opacity={0.15}
      />
    </mesh>
  );
}

function CityScape() {
  const buildings = [
    { x: 160, z: -30, w: 8, h: 40, d: 8 },
    { x: 175, z: 10, w: 6, h: 60, d: 6 },
    { x: 165, z: 50, w: 10, h: 35, d: 10 },
    { x: 155, z: -70, w: 7, h: 55, d: 7 },
    { x: 180, z: -50, w: 5, h: 80, d: 5 },
    { x: -160, z: -30, w: 8, h: 45, d: 8 },
    { x: -175, z: 10, w: 6, h: 65, d: 6 },
    { x: -165, z: 50, w: 10, h: 38, d: 10 },
    { x: -155, z: -70, w: 7, h: 52, d: 7 },
    { x: -180, z: -50, w: 5, h: 75, d: 5 },
    { x: 30, z: 160, w: 8, h: 50, d: 8 },
    { x: -30, z: 165, w: 6, h: 70, d: 6 },
    { x: 60, z: 170, w: 7, h: 40, d: 7 },
    { x: 30, z: -165, w: 8, h: 48, d: 8 },
    { x: -30, z: -170, w: 6, h: 68, d: 6 },
    { x: -60, z: -160, w: 9, h: 42, d: 9 },
    { x: 60, z: -170, w: 7, h: 58, d: 7 },
  ];

  return (
    <>
      {buildings.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]}>
          <mesh position={[0, b.h / 2, 0]}>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshStandardMaterial
              color="#050b1a"
              emissive="#0a1530"
              emissiveIntensity={0.5}
              roughness={0.8}
            />
          </mesh>
          {/* Window lights */}
          <mesh position={[0, b.h / 2, 0]}>
            <boxGeometry args={[b.w + 0.1, b.h + 0.1, b.d + 0.1]} />
            <meshBasicMaterial
              color="#00d4ff"
              wireframe
              transparent
              opacity={0.04}
            />
          </mesh>
          {/* Rooftop beacon */}
          <pointLight
            position={[0, b.h + 1, 0]}
            intensity={0.3}
            distance={20}
            color={i % 2 === 0 ? "#00ffff" : "#ff00ff"}
          />
        </group>
      ))}
    </>
  );
}
