import { useRef, useMemo } from "react";
import * as THREE from "three";
import { Stars, Sky } from "@react-three/drei";
import { useFrame, RootState } from "@react-three/fiber";
import { getActiveMap } from "@/lib/trackData";

export default function Environment() {
  const map = getActiveMap();
  if (map.id === "desert-storm") return <DesertStormEnvironment />;
  if (map.id === "night-city") return <NightCityEnvironment />;
  return <NeonOvalEnvironment />;
}

// ─── NEON OVAL — Synthwave Cyberpunk ─────────────────────────────────────────

const NEON_BUILDINGS = [
  { x: 155, z: -40, w: 10, h: 60,  d: 10, neon: "#ff00ff" },
  { x: 170, z: 5,   w: 7,  h: 95,  d: 7,  neon: "#00eeff" },
  { x: 163, z: 50,  w: 12, h: 48,  d: 12, neon: "#8800ff" },
  { x: 152, z: -85, w: 8,  h: 72,  d: 8,  neon: "#ff0088" },
  { x: 182, z: -62, w: 6,  h: 105, d: 6,  neon: "#aa00ff" },
  { x: 170, z: 80,  w: 9,  h: 58,  d: 9,  neon: "#00ff88" },
  { x: -155, z: -40, w: 10, h: 62, d: 10, neon: "#00eeff" },
  { x: -170, z: 5,   w: 7,  h: 88, d: 7,  neon: "#ff00ff" },
  { x: -163, z: 50,  w: 12, h: 50, d: 12, neon: "#ff8800" },
  { x: -152, z: -85, w: 8,  h: 74, d: 8,  neon: "#00ff88" },
  { x: -182, z: -62, w: 6,  h: 108,d: 6,  neon: "#8800ff" },
  { x: 30,   z: 162, w: 9,  h: 55, d: 9,  neon: "#ff00ff" },
  { x: -30,  z: -165,w: 7,  h: 75, d: 7,  neon: "#00ff88" },
  { x: 30,   z: -162,w: 9,  h: 58, d: 9,  neon: "#8800ff" },
];

function NeonOvalEnvironment() {
  return (
    <>
      <mesh>
        <sphereGeometry args={[480, 16, 10]} />
        <meshBasicMaterial color="#06001a" side={THREE.BackSide} />
      </mesh>

      <fog attach="fog" args={["#08011a", 80, 360]} />

      <ambientLight intensity={0.2} color="#3300aa" />
      <directionalLight position={[60, 80, 50]} intensity={0.7} color="#00ddff" />
      <directionalLight position={[-50, 60, -80]} intensity={0.8} color="#ff00cc" />

      {/* Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <planeGeometry args={[1200, 1200]} />
        <meshBasicMaterial color="#070011" />
      </mesh>

      {/* Neon grid — low segment count for performance */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <planeGeometry args={[700, 700, 22, 22]} />
        <meshBasicMaterial color="#00ffff" wireframe transparent opacity={0.09} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <planeGeometry args={[700, 700, 7, 7]} />
        <meshBasicMaterial color="#ff00ff" wireframe transparent opacity={0.05} />
      </mesh>

      <Stars radius={280} depth={60} count={2500} factor={5} saturation={1} fade speed={0.4} />

      <NeonBuildingsMesh />
      <AnimatedArches />
    </>
  );
}

function NeonBuildingsMesh() {
  return (
    <>
      {NEON_BUILDINGS.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]}>
          <mesh position={[0, b.h / 2, 0]}>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshBasicMaterial color="#050010" />
          </mesh>
          <mesh position={[0, b.h / 2, 0]}>
            <boxGeometry args={[b.w + 0.3, b.h + 0.3, b.d + 0.3]} />
            <meshBasicMaterial color={b.neon} wireframe transparent opacity={0.32} />
          </mesh>
          <mesh position={[0, b.h + 0.6, 0]}>
            <sphereGeometry args={[0.65, 5, 5]} />
            <meshBasicMaterial color={b.neon} />
          </mesh>
        </group>
      ))}
    </>
  );
}

function AnimatedArches() {
  const ref = useRef<THREE.Group>(null);
  useFrame((state: RootState) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.children.forEach((child, i) => {
      child.rotation.z = Math.sin(t * 0.4 + i * 2.1) * 0.03;
      child.position.y = 14 + Math.sin(t * 0.6 + i * 1.5) * 1.5;
    });
  });

  const arches: { z: number; color: string; r: number }[] = [
    { z: -90, color: "#ff00ff", r: 18 },
    { z: 0,   color: "#00eeff", r: 20 },
    { z: 90,  color: "#8800ff", r: 18 },
  ];

  return (
    <group ref={ref}>
      {arches.map((a, i) => (
        <group key={i} position={[0, 14, a.z]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[a.r, 0.4, 6, 30, Math.PI]} />
            <meshBasicMaterial color={a.color} />
          </mesh>
          <pointLight color={a.color} intensity={3} distance={45} decay={2} />
        </group>
      ))}
    </group>
  );
}

// ─── DESERT STORM — Sunny Alien Canyon ───────────────────────────────────────

const SUN_POS: [number, number, number] = [100, 18, -200];

const DESERT_ROCKS = [
  { x: 180,  z: -55,  r: 24, h: 60 },
  { x: 200,  z: 40,   r: 20, h: 75 },
  { x: 170,  z: 105,  r: 26, h: 50 },
  { x: -185, z: -35,  r: 22, h: 65 },
  { x: -200, z: 55,   r: 17, h: 85 },
  { x: -170, z: 112,  r: 24, h: 55 },
  { x: 45,   z: 185,  r: 28, h: 45 },
  { x: -50,  z: -190, r: 20, h: 78 },
  { x: 148,  z: -105, r: 7,  h: 30 },
  { x: -148, z: 130,  r: 8,  h: 35 },
  { x: 110,  z: 172,  r: 6,  h: 25 },
  { x: -115, z: -172, r: 7,  h: 28 },
];

const SAND_DUNES = [
  { x: 130,  z: -145, sx: 55, sz: 25, h: 6  },
  { x: -130, z: 145,  sx: 50, sz: 22, h: 5  },
  { x: 145,  z: 148,  sx: 48, sz: 26, h: 5  },
  { x: -145, z: -148, sx: 60, sz: 28, h: 7  },
  { x: 0,    z: 178,  sx: 65, sz: 20, h: 4  },
  { x: 0,    z: -180, sx: 58, sz: 18, h: 5  },
  { x: 165,  z: -10,  sx: 40, sz: 18, h: 4  },
  { x: -165, z: 10,   sx: 42, sz: 20, h: 4  },
  { x: 100,  z: -170, sx: 45, sz: 20, h: 5  },
  { x: -100, z: 170,  sx: 48, sz: 22, h: 6  },
];

function DesertStormEnvironment() {
  return (
    <>
      {/* Real sky with atmospheric scattering + sun */}
      <Sky
        distance={450000}
        sunPosition={SUN_POS}
        turbidity={14}
        rayleigh={0.6}
        mieCoefficient={0.07}
        mieDirectionalG={0.9}
      />

      <fog attach="fog" args={["#e8a050", 130, 400]} />

      {/* Hemisphere: warm orange sky light, sandy ground bounce */}
      <hemisphereLight args={["#ffaa55", "#8b5e1a", 0.65]} />
      <directionalLight
        position={SUN_POS}
        intensity={2.0}
        color="#ffe8b0"
        castShadow={false}
      />

      {/* Sandy ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <planeGeometry args={[1200, 1200]} />
        <meshLambertMaterial color="#c8965a" />
      </mesh>

      {/* Sand ripple pattern overlay */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <planeGeometry args={[800, 800, 18, 18]} />
        <meshBasicMaterial color="#b07030" wireframe transparent opacity={0.05} />
      </mesh>

      {/* Sun corona glow */}
      <mesh position={SUN_POS}>
        <sphereGeometry args={[7, 10, 10]} />
        <meshBasicMaterial color="#ffffcc" />
      </mesh>
      <mesh position={SUN_POS}>
        <sphereGeometry args={[16, 10, 10]} />
        <meshBasicMaterial color="#ffcc44" transparent opacity={0.18} />
      </mesh>

      <DesertRocks />
      <DesertDunes />
      <DesertDust />
    </>
  );
}

function DesertRocks() {
  return (
    <>
      {DESERT_ROCKS.map((m, i) => (
        <group key={i} position={[m.x, 0, m.z]}>
          <mesh position={[0, m.h * 0.25, 0]}>
            <cylinderGeometry args={[m.r * 1.1, m.r * 1.4, m.h * 0.5, 6]} />
            <meshLambertMaterial color="#7a4520" />
          </mesh>
          <mesh position={[0, m.h * 0.72, 0]}>
            <cylinderGeometry args={[m.r * 0.85, m.r * 1.05, m.h * 0.5, 6]} />
            <meshLambertMaterial color="#8a4e25" />
          </mesh>
          <mesh position={[0, m.h + 1, 0]}>
            <cylinderGeometry args={[m.r * 0.7, m.r * 0.85, 3, 6]} />
            <meshLambertMaterial color="#9a5828" />
          </mesh>
        </group>
      ))}
    </>
  );
}

function DesertDunes() {
  return (
    <>
      {SAND_DUNES.map((d, i) => (
        <mesh
          key={i}
          position={[d.x, 0, d.z]}
          scale={[d.sx, d.h, d.sz]}
        >
          <sphereGeometry args={[1, 8, 4]} />
          <meshLambertMaterial color="#d4a56a" />
        </mesh>
      ))}
    </>
  );
}

function DesertDust() {
  const ref = useRef<THREE.Points>(null);
  const count = 400;

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3]     = (Math.random() - 0.5) * 500;
      arr[i * 3 + 1] = Math.random() * 22 + 1;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 500;
    }
    return arr;
  }, []);

  useFrame((_: RootState, delta: number) => {
    if (!ref.current) return;
    const pos = ref.current.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < count; i++) {
      pos[i * 3] += delta * 5;
      if (pos[i * 3] > 250) pos[i * 3] -= 500;
    }
    ref.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#d49050" size={0.6} transparent opacity={0.45} sizeAttenuation />
    </points>
  );
}

// ─── NIGHT CITY — Neon Megalopolis ───────────────────────────────────────────

const CITY_BUILDINGS = [
  { x: 155,  z: -55,  w: 14, h: 130, d: 14, neon: "#00ff88" },
  { x: 172,  z: -12,  w: 10, h: 195, d: 10, neon: "#aa00ff" },
  { x: 163,  z: 42,   w: 16, h: 100, d: 16, neon: "#00ffbb" },
  { x: 148,  z: -95,  w: 12, h: 160, d: 12, neon: "#8800ff" },
  { x: 178,  z: -72,  w: 8,  h: 200, d: 8,  neon: "#00ff44" },
  { x: 170,  z: 78,   w: 14, h: 120, d: 14, neon: "#cc00ff" },
  { x: -155, z: -55,  w: 14, h: 140, d: 14, neon: "#aa00ff" },
  { x: -172, z: -12,  w: 10, h: 190, d: 10, neon: "#00ff88" },
  { x: -163, z: 42,   w: 16, h: 105, d: 16, neon: "#8800ff" },
  { x: -148, z: -95,  w: 12, h: 155, d: 12, neon: "#00ff44" },
  { x: -178, z: -72,  w: 8,  h: 200, d: 8,  neon: "#cc00ff" },
  { x: 30,   z: 162,  w: 12, h: 110, d: 12, neon: "#00ff88" },
  { x: -30,  z: -172, w: 9,  h: 165, d: 9,  neon: "#00ff44" },
  { x: 68,   z: -175, w: 10, h: 138, d: 10, neon: "#00cc88" },
];

function NightCityEnvironment() {
  return (
    <>
      <mesh>
        <sphereGeometry args={[480, 16, 10]} />
        <meshBasicMaterial color="#010006" side={THREE.BackSide} />
      </mesh>

      <fog attach="fog" args={["#020308", 70, 320]} />

      <ambientLight intensity={0.15} color="#001a0a" />
      <directionalLight position={[50, 100, 50]} intensity={0.4} color="#00ff88" />
      <directionalLight position={[-50, 80, -80]} intensity={0.5} color="#aa00ff" />

      {/* Wet asphalt */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <planeGeometry args={[1200, 1200]} />
        <meshBasicMaterial color="#030806" />
      </mesh>

      {/* Neon reflection grid */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <planeGeometry args={[600, 600, 18, 18]} />
        <meshBasicMaterial color="#00ff44" wireframe transparent opacity={0.04} />
      </mesh>

      <Stars radius={280} depth={60} count={1800} factor={4} saturation={0.9} fade speed={0.2} />

      <CityBuildingsMesh />
      <CityRain />
      <CityFlyingLights />
    </>
  );
}

function CityBuildingsMesh() {
  return (
    <>
      {CITY_BUILDINGS.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]}>
          <mesh position={[0, b.h / 2, 0]}>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshBasicMaterial color="#020808" />
          </mesh>
          <mesh position={[0, b.h / 2, 0]}>
            <boxGeometry args={[b.w + 0.25, b.h + 0.25, b.d + 0.25]} />
            <meshBasicMaterial color={b.neon} wireframe transparent opacity={0.28} />
          </mesh>
          <mesh position={[0, b.h + 0.8, 0]}>
            <sphereGeometry args={[0.8, 5, 5]} />
            <meshBasicMaterial color={b.neon} />
          </mesh>
        </group>
      ))}
    </>
  );
}

function CityRain() {
  const ref = useRef<THREE.Points>(null);
  const count = 600;

  const { positions, speeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3]     = (Math.random() - 0.5) * 300;
      positions[i * 3 + 1] = Math.random() * 80;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 300;
      speeds[i] = 20 + Math.random() * 10;
    }
    return { positions, speeds };
  }, []);

  useFrame((_: RootState, delta: number) => {
    if (!ref.current) return;
    const pos = ref.current.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 1] -= speeds[i] * delta;
      if (pos[i * 3 + 1] < 0) {
        pos[i * 3 + 1] = 80;
        pos[i * 3]     = (Math.random() - 0.5) * 300;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 300;
      }
    }
    ref.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#55ffaa" size={0.14} transparent opacity={0.4} sizeAttenuation />
    </points>
  );
}

function CityFlyingLights() {
  const ref = useRef<THREE.Group>(null);
  const lights = useMemo<{ radius: number; speed: number; height: number; phase: number; color: string }[]>(() => [
    { radius: 140, speed: 0.15,  height: 50, phase: 0,   color: "#00ff88" },
    { radius: 160, speed: -0.12, height: 70, phase: 1.2, color: "#aa00ff" },
    { radius: 150, speed: 0.18,  height: 40, phase: 2.4, color: "#00ffff" },
    { radius: 170, speed: -0.14, height: 90, phase: 3.8, color: "#00ff44" },
    { radius: 145, speed: 0.22,  height: 60, phase: 5.0, color: "#cc00ff" },
  ], []);

  useFrame((state: RootState) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    lights.forEach((l, i) => {
      const child = ref.current!.children[i];
      if (child) {
        const a = t * l.speed + l.phase;
        child.position.x = Math.cos(a) * l.radius;
        child.position.z = Math.sin(a) * l.radius;
        child.position.y = l.height + Math.sin(t * 0.5 + l.phase) * 5;
      }
    });
  });

  return (
    <group ref={ref}>
      {lights.map((l, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.9, 5, 5]} />
          <meshBasicMaterial color={l.color} />
        </mesh>
      ))}
    </group>
  );
}
