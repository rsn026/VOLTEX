import { useRef, useMemo } from "react";
import * as THREE from "three";
import { Stars } from "@react-three/drei";
import { useFrame, RootState } from "@react-three/fiber";
import { getActiveMap } from "@/lib/trackData";

export default function Environment() {
  const map = getActiveMap();

  if (map.id === "desert-storm") return <DesertStormEnvironment />;
  if (map.id === "night-city") return <NightCityEnvironment />;
  return <NeonOvalEnvironment />;
}

// ─── NEON OVAL — Synthwave Cyberpunk ─────────────────────────────────────────

function NeonOvalEnvironment() {
  return (
    <>
      <mesh>
        <sphereGeometry args={[500, 32, 16]} />
        <meshBasicMaterial color="#0a0120" side={THREE.BackSide} />
      </mesh>

      <fog attach="fog" args={["#08011a", 70, 340]} />

      <ambientLight intensity={0.25} color="#4400cc" />
      <directionalLight position={[60, 80, 50]} intensity={0.6} color="#00eeff" />
      <directionalLight position={[-50, 60, -80]} intensity={0.7} color="#ff00cc" />
      <pointLight position={[0, 35, 0]} intensity={3} color="#9900ff" distance={250} decay={1.5} />

      {/* Ground — deep purple */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <planeGeometry args={[1200, 1200]} />
        <meshStandardMaterial color="#080012" roughness={0.95} metalness={0.05} />
      </mesh>

      {/* Synthwave grid */}
      <NeonGrid />

      <Stars radius={300} depth={80} count={5000} factor={6} saturation={1} fade speed={0.4} />

      <NeonBuildings />
      <AnimatedArches />
      <GroundBeams />
    </>
  );
}

function NeonGrid() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state: RootState) => {
    if (ref.current && ref.current.material instanceof THREE.MeshBasicMaterial) {
      ref.current.material.opacity = 0.07 + Math.sin(state.clock.elapsedTime * 0.8) * 0.03;
    }
  });
  return (
    <>
      <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <planeGeometry args={[700, 700, 70, 70]} />
        <meshBasicMaterial color="#00ffff" wireframe transparent opacity={0.08} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <planeGeometry args={[700, 700, 14, 14]} />
        <meshBasicMaterial color="#ff00ff" wireframe transparent opacity={0.05} />
      </mesh>
    </>
  );
}

function NeonBuildings() {
  const buildings = useMemo(() => [
    { x: 155, z: -40, w: 10, h: 60, d: 10, neon: "#ff00ff" },
    { x: 170, z: 5, w: 7, h: 95, d: 7, neon: "#00eeff" },
    { x: 162, z: 45, w: 12, h: 48, d: 12, neon: "#8800ff" },
    { x: 150, z: -85, w: 8, h: 72, d: 8, neon: "#ff0088" },
    { x: 180, z: -62, w: 6, h: 105, d: 6, neon: "#aa00ff" },
    { x: 168, z: 75, w: 9, h: 58, d: 9, neon: "#00ff88" },
    { x: 188, z: 30, w: 7, h: 78, d: 7, neon: "#ffaa00" },
    { x: -155, z: -40, w: 10, h: 62, d: 10, neon: "#00eeff" },
    { x: -170, z: 5, w: 7, h: 88, d: 7, neon: "#ff00ff" },
    { x: -162, z: 45, w: 12, h: 50, d: 12, neon: "#ff8800" },
    { x: -150, z: -85, w: 8, h: 74, d: 8, neon: "#00ff88" },
    { x: -180, z: -62, w: 6, h: 108, d: 6, neon: "#8800ff" },
    { x: -168, z: 75, w: 9, h: 55, d: 9, neon: "#ff0088" },
    { x: 30, z: 158, w: 9, h: 55, d: 9, neon: "#ff00ff" },
    { x: -30, z: 165, w: 7, h: 78, d: 7, neon: "#00eeff" },
    { x: 65, z: 172, w: 8, h: 42, d: 8, neon: "#ff0088" },
    { x: 30, z: -162, w: 9, h: 58, d: 9, neon: "#8800ff" },
    { x: -30, z: -170, w: 7, h: 75, d: 7, neon: "#00ff88" },
    { x: -65, z: -158, w: 10, h: 44, d: 10, neon: "#ff8800" },
    { x: 65, z: -172, w: 8, h: 62, d: 8, neon: "#0088ff" },
  ], []);

  const refs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((state: RootState) => {
    refs.current.forEach((mesh, i) => {
      if (mesh && mesh.material instanceof THREE.MeshBasicMaterial) {
        mesh.material.opacity = 0.2 + Math.sin(state.clock.elapsedTime * 1.5 + i * 1.3) * 0.12;
      }
    });
  });

  return (
    <>
      {buildings.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]}>
          <mesh position={[0, b.h / 2, 0]}>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshStandardMaterial
              color="#040010"
              emissive={b.neon}
              emissiveIntensity={0.25}
              roughness={0.7}
              metalness={0.3}
            />
          </mesh>
          <mesh
            ref={(el) => { refs.current[i] = el; }}
            position={[0, b.h / 2, 0]}
          >
            <boxGeometry args={[b.w + 0.25, b.h + 0.25, b.d + 0.25]} />
            <meshBasicMaterial color={b.neon} wireframe transparent opacity={0.28} />
          </mesh>
          <mesh position={[0, b.h + 0.8, 0]}>
            <sphereGeometry args={[0.6, 8, 8]} />
            <meshBasicMaterial color={b.neon} />
          </mesh>
          <pointLight position={[0, b.h + 0.8, 0]} color={b.neon} intensity={1.5} distance={30} decay={2} />
        </group>
      ))}
    </>
  );
}

function AnimatedArches() {
  const ref = useRef<THREE.Group>(null);
  useFrame((state: RootState) => {
    if (!ref.current) return;
    ref.current.children.forEach((child, i) => {
      child.rotation.z = Math.sin(state.clock.elapsedTime * 0.4 + i * 2.1) * 0.03;
      child.position.y = 14 + Math.sin(state.clock.elapsedTime * 0.6 + i * 1.5) * 1.5;
    });
  });

  const arches = [
    { z: -90, color: "#ff00ff", r: 18 },
    { z: 0, color: "#00eeff", r: 20 },
    { z: 90, color: "#8800ff", r: 18 },
  ];

  return (
    <group ref={ref}>
      {arches.map((a, i) => (
        <group key={i} position={[0, 14, a.z]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[a.r, 0.4, 8, 48, Math.PI]} />
            <meshBasicMaterial color={a.color} />
          </mesh>
          <pointLight color={a.color} intensity={4} distance={50} decay={2} />
        </group>
      ))}
    </group>
  );
}

function GroundBeams() {
  const ref = useRef<THREE.Group>(null);
  useFrame((state: RootState) => {
    if (!ref.current) return;
    ref.current.children.forEach((child, i) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshBasicMaterial) {
        child.material.opacity = 0.12 + Math.sin(state.clock.elapsedTime * 2 + i * 2.5) * 0.08;
      }
    });
  });

  const beams = useMemo(() => [
    { x: -60, z: 0, color: "#ff00ff" },
    { x: 60, z: 0, color: "#00eeff" },
    { x: 0, z: -60, color: "#8800ff" },
    { x: 0, z: 60, color: "#ff0088" },
    { x: -40, z: -80, color: "#00ff88" },
    { x: 40, z: 80, color: "#ff8800" },
  ], []);

  return (
    <group ref={ref}>
      {beams.map((b, i) => (
        <mesh key={i} position={[b.x, 0.03, b.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3, 200]} />
          <meshBasicMaterial color={b.color} transparent opacity={0.12} />
        </mesh>
      ))}
    </group>
  );
}

// ─── DESERT STORM — Alien Canyon ─────────────────────────────────────────────

function DesertStormEnvironment() {
  return (
    <>
      <mesh>
        <sphereGeometry args={[500, 32, 16]} />
        <meshBasicMaterial color="#2e0d00" side={THREE.BackSide} />
      </mesh>

      <fog attach="fog" args={["#1e0800", 55, 290]} />

      <ambientLight intensity={0.35} color="#ff7722" />
      <directionalLight position={[200, 160, -250]} intensity={1.5} color="#ffbb44" castShadow={false} />
      <directionalLight position={[-60, 40, 100]} intensity={0.4} color="#ff4400" />
      <pointLight position={[0, 50, 0]} intensity={2} color="#ff6600" distance={280} decay={1.2} />

      {/* Sandy cracked ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <planeGeometry args={[1200, 1200]} />
        <meshStandardMaterial color="#1e1005" roughness={1} metalness={0} />
      </mesh>

      {/* Cracked dirt overlay */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <planeGeometry args={[600, 600, 30, 30]} />
        <meshBasicMaterial color="#cc5500" wireframe transparent opacity={0.04} />
      </mesh>

      {/* Alien sun */}
      <mesh position={[200, 180, -280]}>
        <sphereGeometry args={[28, 16, 16]} />
        <meshBasicMaterial color="#ffdd00" />
      </mesh>
      <mesh position={[200, 180, -280]}>
        <sphereGeometry args={[40, 16, 16]} />
        <meshBasicMaterial color="#ff8800" transparent opacity={0.15} />
      </mesh>
      <pointLight position={[200, 180, -280]} intensity={10} color="#ffaa00" distance={800} decay={1} />

      <DesertMesas />
      <SandDunes />
      <DustParticles />
      <HeatHaze />
    </>
  );
}

function DesertMesas() {
  const mesas = useMemo(() => [
    { x: 185, z: -55, r: 24, h: 65, shade: "#4a1e06" },
    { x: 205, z: 40, r: 20, h: 82, shade: "#5a2508" },
    { x: 172, z: 108, r: 28, h: 52, shade: "#3d1a04" },
    { x: -192, z: -35, r: 22, h: 70, shade: "#4a1e06" },
    { x: -205, z: 55, r: 17, h: 90, shade: "#5a2508" },
    { x: -175, z: 115, r: 25, h: 58, shade: "#3d1a04" },
    { x: 45, z: 188, r: 30, h: 48, shade: "#4a1e06" },
    { x: -45, z: 198, r: 22, h: 72, shade: "#5a2508" },
    { x: 45, z: -192, r: 26, h: 55, shade: "#3d1a04" },
    { x: -55, z: -198, r: 20, h: 80, shade: "#4a1e06" },
    // Rock pillars
    { x: 148, z: -105, r: 8, h: 32, shade: "#6a2d0a" },
    { x: 158, z: 138, r: 6, h: 28, shade: "#6a2d0a" },
    { x: -148, z: -95, r: 7, h: 30, shade: "#6a2d0a" },
    { x: -158, z: 128, r: 9, h: 38, shade: "#6a2d0a" },
    { x: 108, z: 175, r: 10, h: 22, shade: "#6a2d0a" },
    { x: -112, z: -175, r: 8, h: 25, shade: "#6a2d0a" },
    { x: -125, z: 158, r: 7, h: 18, shade: "#6a2d0a" },
    { x: 125, z: -155, r: 9, h: 28, shade: "#6a2d0a" },
  ], []);

  return (
    <>
      {mesas.map((m, i) => (
        <group key={i} position={[m.x, 0, m.z]}>
          <mesh position={[0, m.h * 0.28, 0]}>
            <cylinderGeometry args={[m.r * 1.15, m.r * 1.45, m.h * 0.55, 7]} />
            <meshStandardMaterial color={m.shade} roughness={1} />
          </mesh>
          <mesh position={[0, m.h * 0.78, 0]}>
            <cylinderGeometry args={[m.r * 0.88, m.r * 1.05, m.h * 0.55, 7]} />
            <meshStandardMaterial color={m.shade} roughness={1} emissive="#331100" emissiveIntensity={0.4} />
          </mesh>
          <mesh position={[0, m.h + 1.5, 0]}>
            <cylinderGeometry args={[m.r * 0.72, m.r * 0.88, 3.5, 7]} />
            <meshStandardMaterial color="#6a2d0a" roughness={1} />
          </mesh>
        </group>
      ))}
    </>
  );
}

function SandDunes() {
  const dunes = useMemo(() => [
    { x: 130, z: -140, sx: 60, sz: 30, h: 8 },
    { x: -130, z: 140, sx: 55, sz: 25, h: 6 },
    { x: 140, z: 150, sx: 50, sz: 28, h: 7 },
    { x: -140, z: -150, sx: 65, sz: 32, h: 9 },
    { x: 0, z: 175, sx: 70, sz: 22, h: 5 },
    { x: 0, z: -178, sx: 65, sz: 20, h: 6 },
  ], []);
  return (
    <>
      {dunes.map((d, i) => (
        <mesh key={i} position={[d.x, 0, d.z]}>
          <sphereGeometry args={[1, 8, 4]} />
          <meshStandardMaterial color="#2a1506" roughness={1} />
          <mesh scale={[d.sx, d.h, d.sz]}>
            <sphereGeometry args={[1, 8, 4]} />
            <meshStandardMaterial color="#2a1506" roughness={1} />
          </mesh>
        </mesh>
      ))}
    </>
  );
}

function DustParticles() {
  const ref = useRef<THREE.Points>(null);
  const count = 1200;

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 500;
      arr[i * 3 + 1] = Math.random() * 35 + 0.5;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 500;
    }
    return arr;
  }, []);

  useFrame((_: RootState, delta: number) => {
    if (!ref.current) return;
    const pos = ref.current.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < count; i++) {
      pos[i * 3] += delta * 4;
      pos[i * 3 + 1] += Math.sin(i) * delta * 0.5;
      if (pos[i * 3] > 250) pos[i * 3] -= 500;
    }
    ref.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#cc7733" size={0.5} transparent opacity={0.55} sizeAttenuation />
    </points>
  );
}

function HeatHaze() {
  const ref = useRef<THREE.Group>(null);
  useFrame((state: RootState) => {
    if (!ref.current) return;
    ref.current.children.forEach((child, i) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshBasicMaterial) {
        child.material.opacity = 0.04 + Math.sin(state.clock.elapsedTime * 1.5 + i * 0.9) * 0.02;
      }
    });
  });

  const hazes = useMemo(() => [
    { x: 0, z: 0 }, { x: 50, z: -50 }, { x: -50, z: 50 },
    { x: 80, z: 30 }, { x: -80, z: -30 },
  ], []);

  return (
    <group ref={ref}>
      {hazes.map((h, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[h.x, 0.15, h.z]}>
          <planeGeometry args={[80, 80]} />
          <meshBasicMaterial color="#ff8800" transparent opacity={0.04} />
        </mesh>
      ))}
    </group>
  );
}

// ─── NIGHT CITY — Neon Megalopolis ───────────────────────────────────────────

function NightCityEnvironment() {
  return (
    <>
      <mesh>
        <sphereGeometry args={[500, 32, 16]} />
        <meshBasicMaterial color="#020008" side={THREE.BackSide} />
      </mesh>

      <fog attach="fog" args={["#020308", 65, 310]} />

      <ambientLight intensity={0.18} color="#001508" />
      <directionalLight position={[50, 100, 50]} intensity={0.35} color="#00ff88" />
      <directionalLight position={[-50, 80, -80]} intensity={0.45} color="#aa00ff" />
      <pointLight position={[0, 45, 0]} intensity={2.5} color="#00ff44" distance={260} decay={1.5} />

      {/* Wet asphalt */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <planeGeometry args={[1200, 1200]} />
        <meshStandardMaterial color="#030806" roughness={0.15} metalness={0.65} />
      </mesh>

      {/* Neon reflection on ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 0]}>
        <planeGeometry args={[600, 600, 50, 50]} />
        <meshBasicMaterial color="#00ff44" wireframe transparent opacity={0.04} />
      </mesh>

      <Stars radius={300} depth={60} count={2500} factor={4} saturation={0.9} fade speed={0.2} />

      <NightCityBuildings />
      <RainEffect />
      <FlyingLights />
      <HolographicBillboards />
    </>
  );
}

function NightCityBuildings() {
  const buildings = useMemo(() => [
    { x: 155, z: -55, w: 14, h: 130, d: 14, neon: "#00ff88" },
    { x: 172, z: -12, w: 10, h: 195, d: 10, neon: "#aa00ff" },
    { x: 163, z: 42, w: 16, h: 100, d: 16, neon: "#00ffbb" },
    { x: 148, z: -95, w: 12, h: 160, d: 12, neon: "#8800ff" },
    { x: 180, z: -72, w: 8, h: 210, d: 8, neon: "#00ff44" },
    { x: 170, z: 78, w: 14, h: 120, d: 14, neon: "#cc00ff" },
    { x: 188, z: 22, w: 9, h: 155, d: 9, neon: "#00cc88" },
    { x: 158, z: -130, w: 11, h: 85, d: 11, neon: "#55ffaa" },
    { x: -155, z: -55, w: 14, h: 140, d: 14, neon: "#aa00ff" },
    { x: -172, z: -12, w: 10, h: 190, d: 10, neon: "#00ff88" },
    { x: -163, z: 42, w: 16, h: 105, d: 16, neon: "#8800ff" },
    { x: -148, z: -95, w: 12, h: 155, d: 12, neon: "#00ff44" },
    { x: -180, z: -72, w: 8, h: 205, d: 8, neon: "#cc00ff" },
    { x: -170, z: 78, w: 14, h: 125, d: 14, neon: "#00ffbb" },
    { x: -188, z: 22, w: 9, h: 150, d: 9, neon: "#55ffaa" },
    { x: 30, z: 162, w: 12, h: 110, d: 12, neon: "#00ff88" },
    { x: -30, z: 170, w: 9, h: 168, d: 9, neon: "#aa00ff" },
    { x: 68, z: 175, w: 10, h: 88, d: 10, neon: "#00ffbb" },
    { x: 30, z: -165, w: 12, h: 118, d: 12, neon: "#8800ff" },
    { x: -30, z: -172, w: 9, h: 172, d: 9, neon: "#00ff44" },
    { x: -68, z: -160, w: 11, h: 92, d: 11, neon: "#cc00ff" },
    { x: 68, z: -175, w: 10, h: 142, d: 10, neon: "#00cc88" },
  ], []);

  const neonRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((state: RootState) => {
    neonRefs.current.forEach((mesh, i) => {
      if (mesh && mesh.material instanceof THREE.MeshBasicMaterial) {
        const flicker = Math.sin(state.clock.elapsedTime * 4 + i * 6.7) > 0.92;
        mesh.material.opacity = flicker ? 0.05 : 0.22 + Math.sin(state.clock.elapsedTime * 0.7 + i * 1.1) * 0.07;
      }
    });
  });

  return (
    <>
      {buildings.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]}>
          <mesh position={[0, b.h / 2, 0]}>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshStandardMaterial
              color="#020808"
              emissive={b.neon}
              emissiveIntensity={0.12}
              roughness={0.25}
              metalness={0.75}
            />
          </mesh>
          <mesh ref={(el) => { neonRefs.current[i] = el; }} position={[0, b.h / 2, 0]}>
            <boxGeometry args={[b.w + 0.2, b.h + 0.2, b.d + 0.2]} />
            <meshBasicMaterial color={b.neon} wireframe transparent opacity={0.22} />
          </mesh>
          <mesh position={[0, b.h + 1, 0]}>
            <sphereGeometry args={[0.9, 8, 8]} />
            <meshBasicMaterial color={b.neon} />
          </mesh>
          <pointLight position={[0, b.h + 1, 0]} color={b.neon} intensity={2} distance={40} decay={2} />
        </group>
      ))}
    </>
  );
}

function RainEffect() {
  const ref = useRef<THREE.Points>(null);
  const count = 2000;

  const { positions, speeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 350;
      positions[i * 3 + 1] = Math.random() * 90 + 5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 350;
      speeds[i] = 18 + Math.random() * 12;
    }
    return { positions, speeds };
  }, []);

  useFrame((_: RootState, delta: number) => {
    if (!ref.current) return;
    const pos = ref.current.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 1] -= speeds[i] * delta;
      if (pos[i * 3 + 1] < 0) {
        pos[i * 3 + 1] = 90 + Math.random() * 20;
        pos[i * 3] = (Math.random() - 0.5) * 350;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 350;
      }
    }
    ref.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#44ffaa" size={0.12} transparent opacity={0.35} sizeAttenuation />
    </points>
  );
}

function FlyingLights() {
  const ref = useRef<THREE.Group>(null);
  const lights = useMemo(() => Array.from({ length: 12 }, (_, i) => ({
    radius: 130 + Math.random() * 70,
    speed: (0.12 + Math.random() * 0.22) * (i % 2 === 0 ? 1 : -1),
    height: 35 + Math.random() * 80,
    phase: (i / 12) * Math.PI * 2,
    color: i % 3 === 0 ? "#00ff88" : i % 3 === 1 ? "#aa00ff" : "#00ffff",
  })), []);

  useFrame((state: RootState) => {
    if (!ref.current) return;
    lights.forEach((l, i) => {
      const child = ref.current!.children[i];
      if (child) {
        const angle = state.clock.elapsedTime * l.speed + l.phase;
        child.position.x = Math.cos(angle) * l.radius;
        child.position.z = Math.sin(angle) * l.radius;
        child.position.y = l.height + Math.sin(state.clock.elapsedTime * 0.6 + l.phase) * 6;
      }
    });
  });

  return (
    <group ref={ref}>
      {lights.map((l, i) => (
        <group key={i}>
          <mesh>
            <sphereGeometry args={[0.7, 6, 6]} />
            <meshBasicMaterial color={l.color} />
          </mesh>
          <pointLight color={l.color} intensity={4} distance={35} decay={2} />
        </group>
      ))}
    </group>
  );
}

function HolographicBillboards() {
  const ref = useRef<THREE.Group>(null);
  const billboards = useMemo(() => [
    { x: 145, z: 0, h: 70, color: "#00ff88" },
    { x: -145, z: 0, h: 80, color: "#aa00ff" },
    { x: 0, z: 148, h: 65, color: "#00ffbb" },
    { x: 0, z: -148, h: 75, color: "#8800ff" },
  ], []);

  useFrame((state: RootState) => {
    if (!ref.current) return;
    ref.current.children.forEach((child, i) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshBasicMaterial) {
        child.material.opacity = 0.25 + Math.sin(state.clock.elapsedTime * 2 + i * 1.5) * 0.15;
      }
    });
  });

  return (
    <group ref={ref}>
      {billboards.map((b, i) => (
        <mesh key={i} position={[b.x, b.h, b.z]}>
          <planeGeometry args={[18, 10]} />
          <meshBasicMaterial color={b.color} transparent opacity={0.3} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}
