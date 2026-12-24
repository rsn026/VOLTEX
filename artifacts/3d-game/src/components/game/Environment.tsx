import { TRACK_SCALE } from "@/lib/maps";
import { useRef, useMemo } from "react";
import * as THREE from "three";
import { Stars, Sky } from "@react-three/drei";
import { useFrame, RootState } from "@react-three/fiber";
import { getActiveMap } from "@/lib/trackData";

// Scenery spreads with the tracks on the ground plane; heights are unchanged.
const SCENERY_SCALE: [number, number, number] = [TRACK_SCALE, 1, TRACK_SCALE];
const ROUND: [number, number, number] = [1 / TRACK_SCALE, 1, 1 / TRACK_SCALE];

export default function Environment() {
  const map = getActiveMap();
  if (map.id === "desert-storm") return <DesertStormEnvironment />;
  if (map.id === "night-city") return <NightCityEnvironment />;
  if (map.id === "glacier-run") return <GlacierRunEnvironment />;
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
    <group scale={SCENERY_SCALE}>
      {/* Sky dome — gradient navy to deep purple */}
      <mesh>
        <sphereGeometry args={[480, 24, 16]} />
        <meshBasicMaterial color="#04001a" side={THREE.BackSide} />
      </mesh>

      {/* Horizon glow band (pink/purple haze near ground level) */}
      <mesh position={[0, 18, 0]}>
        <cylinderGeometry args={[420, 420, 60, 24, 1, true]} />
        <meshBasicMaterial color="#ff2d78" transparent opacity={0.10} side={THREE.BackSide} />
      </mesh>
      <mesh position={[0, 6, 0]}>
        <cylinderGeometry args={[420, 420, 24, 24, 1, true]} />
        <meshBasicMaterial color="#aa00ff" transparent opacity={0.16} side={THREE.BackSide} />
      </mesh>

      <fog attach="fog" args={["#0a021c", 200, 760]} />

      <ambientLight intensity={0.25} color="#3300aa" />
      <directionalLight position={[60, 80, 50]} intensity={0.8} color="#00ddff" />
      <directionalLight position={[-50, 60, -80]} intensity={0.9} color="#ff00cc" />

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

      {/* Distant neon city skyline silhouette */}
      <DistantCitySkyline />

      <NeonBuildingsMesh />
      <AnimatedArches />
    </group>
  );
}

/* ─── Distant city skyline — ring of low-poly building silhouettes ─── */
function DistantCitySkyline() {
  const buildings = useMemo(() => {
    const arr: { x: number; z: number; w: number; h: number; d: number; col: string; cap: string }[] = [];
    const caps = ["#ff2d78", "#00e5ff", "#ffcc00", "#bb44ff", "#ff8800", "#00ff88"];
    const innerR = 250;
    const outerR = 360;
    const count = 90;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.05;
      const radius = innerR + Math.random() * (outerR - innerR);
      const w = 8 + Math.random() * 18;
      const h = 30 + Math.random() * 110;
      const d = 8 + Math.random() * 14;
      arr.push({
        x: Math.cos(angle) * radius,
        z: Math.sin(angle) * radius,
        w, h, d,
        col: "#020012",
        cap: caps[i % caps.length],
      });
    }
    return arr;
  }, []);

  return (
    <group>
      {buildings.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]}>
          {/* Silhouette */}
          <mesh position={[0, b.h / 2, 0]}>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshBasicMaterial color={b.col} />
          </mesh>
          {/* Glowing rooftop cap */}
          <mesh position={[0, b.h + 0.4, 0]}>
            <boxGeometry args={[b.w * 0.85, 0.8, b.d * 0.85]} />
            <meshBasicMaterial color={b.cap} transparent opacity={0.85} />
          </mesh>
          {/* Tiny antenna light */}
          {b.h > 80 && (
            <mesh position={[0, b.h + 2, 0]}>
              <sphereGeometry args={[0.6, 5, 5]} />
              <meshBasicMaterial color={b.cap} />
            </mesh>
          )}
        </group>
      ))}
    </group>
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
    <group scale={SCENERY_SCALE}>
      {/* Real sky with atmospheric scattering + sun */}
      <Sky
        distance={450000}
        sunPosition={SUN_POS}
        turbidity={14}
        rayleigh={0.6}
        mieCoefficient={0.07}
        mieDirectionalG={0.9}
      />

      <fog attach="fog" args={["#e8a050", 260, 800]} />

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
      <mesh position={SUN_POS} scale={ROUND}>
        <sphereGeometry args={[7, 10, 10]} />
        <meshBasicMaterial color="#ffffcc" />
      </mesh>
      <mesh position={SUN_POS} scale={ROUND}>
        <sphereGeometry args={[16, 10, 10]} />
        <meshBasicMaterial color="#ffcc44" transparent opacity={0.18} />
      </mesh>

      <DesertRocks />
      <DesertDunes />
      <DesertDust />
    </group>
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

// ─── GREEN VALLEY — Nature Circuit ───────────────────────────────────────────

const SUN_POS_NATURE: [number, number, number] = [80, 120, -150];

const TREES = [
  { x: 160,  z: -50,  h: 18, r: 6  },
  { x: 175,  z: 10,   h: 22, r: 7  },
  { x: 165,  z: 65,   h: 16, r: 5  },
  { x: 155,  z: -100, h: 20, r: 6  },
  { x: 185,  z: -75,  h: 25, r: 8  },
  { x: -160, z: -50,  h: 19, r: 6  },
  { x: -175, z: 10,   h: 23, r: 7  },
  { x: -165, z: 65,   h: 17, r: 5  },
  { x: -155, z: -100, h: 21, r: 6  },
  { x: -185, z: -75,  h: 24, r: 8  },
  { x: 35,   z: 170,  h: 20, r: 6  },
  { x: -35,  z: 178,  h: 18, r: 5  },
  { x: 35,   z: -175, h: 22, r: 7  },
  { x: -35,  z: -182, h: 19, r: 6  },
  { x: 110,  z: 160,  h: 16, r: 5  },
  { x: -110, z: -160, h: 17, r: 5  },
];

const BUSHES = [
  { x: 140, z: 20,   r: 3.5 },
  { x: -140, z: -20, r: 3   },
  { x: 130, z: -130, r: 4   },
  { x: -130, z: 130, r: 3.5 },
  { x: 50,  z: 155,  r: 3   },
  { x: -50, z: -155, r: 3.5 },
  { x: 170, z: 40,   r: 2.5 },
  { x: -170, z: -40, r: 2.5 },
];

function NightCityEnvironment() {
  return (
    <group scale={SCENERY_SCALE}>
      {/* Real blue sky with sun */}
      <Sky
        distance={450000}
        sunPosition={SUN_POS_NATURE}
        turbidity={4}
        rayleigh={2}
        mieCoefficient={0.005}
        mieDirectionalG={0.8}
      />

      {/* Soft atmospheric haze — very short so sky is visible */}
      <fog attach="fog" args={["#c8e8c0", 320, 1000]} />

      {/* Hemisphere: blue sky above, green bounce below */}
      <hemisphereLight args={["#87ceeb", "#4a8c2a", 0.7]} />
      <directionalLight
        position={SUN_POS_NATURE}
        intensity={1.8}
        color="#fff8e8"
        castShadow={false}
      />

      {/* Grass ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <planeGeometry args={[1200, 1200]} />
        <meshLambertMaterial color="#5aaa38" />
      </mesh>

      {/* Darker grass variation ring around track */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]}>
        <ringGeometry args={[80, 220, 48]} />
        <meshLambertMaterial color="#4e9630" />
      </mesh>

      <NatureTrees />
      <NatureBushes />
      <NatureFlowers />
    </group>
  );
}

function NatureTrees() {
  return (
    <>
      {TREES.map((t, i) => (
        <group key={i} position={[t.x, 0, t.z]}>
          {/* Trunk */}
          <mesh position={[0, t.h * 0.28, 0]}>
            <cylinderGeometry args={[0.7, 1.0, t.h * 0.55, 5]} />
            <meshLambertMaterial color="#6b3d1e" />
          </mesh>
          {/* Lower foliage */}
          <mesh position={[0, t.h * 0.62, 0]}>
            <coneGeometry args={[t.r, t.h * 0.6, 6]} />
            <meshLambertMaterial color="#2d7a1e" />
          </mesh>
          {/* Upper foliage */}
          <mesh position={[0, t.h * 0.85, 0]}>
            <coneGeometry args={[t.r * 0.65, t.h * 0.45, 6]} />
            <meshLambertMaterial color="#3a9428" />
          </mesh>
          {/* Top cap */}
          <mesh position={[0, t.h * 1.05, 0]}>
            <coneGeometry args={[t.r * 0.35, t.h * 0.28, 6]} />
            <meshLambertMaterial color="#44aa2e" />
          </mesh>
        </group>
      ))}
    </>
  );
}

function NatureBushes() {
  return (
    <>
      {BUSHES.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]}>
          <mesh position={[0, b.r * 0.6, 0]}>
            <sphereGeometry args={[b.r, 6, 5]} />
            <meshLambertMaterial color="#3a8822" />
          </mesh>
          <mesh position={[b.r * 0.5, b.r * 0.45, 0]}>
            <sphereGeometry args={[b.r * 0.7, 5, 4]} />
            <meshLambertMaterial color="#44992a" />
          </mesh>
          <mesh position={[-b.r * 0.5, b.r * 0.45, 0]}>
            <sphereGeometry args={[b.r * 0.7, 5, 4]} />
            <meshLambertMaterial color="#359020" />
          </mesh>
        </group>
      ))}
    </>
  );
}

// ─── GLACIER RUN — Ice & Aurora Borealis ─────────────────────────────────────

const ICE_PEAKS = [
  { x: 170,  z: -60,  r: 30, h: 60 },
  { x: 195,  z: 30,   r: 26, h: 78 },
  { x: 175,  z: 110,  r: 32, h: 52 },
  { x: -180, z: -50,  r: 28, h: 70 },
  { x: -210, z: 35,   r: 24, h: 92 },
  { x: -175, z: 125,  r: 30, h: 58 },
  { x: 60,   z: 195,  r: 34, h: 48 },
  { x: -55,  z: -200, r: 28, h: 80 },
  { x: 145,  z: -160, r: 22, h: 62 },
  { x: -150, z: 165,  r: 24, h: 55 },
  { x: 0,    z: -210, r: 36, h: 70 },
  { x: 0,    z: 215,  r: 32, h: 60 },
];

// Hazard beacons placed near the technical winding/hairpin sections.
const HAZARD_BEACONS: [number, number][] = [
  [-105, -55], [-108, -30], [-78, -10], [-50, 8], [-58, 55], [-32, 75],
  [70, -145], [25, -158], [-25, -153], [-60, -138],
];

// Snow banks (low rounded mounds outside the track).
const SNOW_BANKS = [
  { x: 130,  z: -150, sx: 60, sz: 28, h: 5 },
  { x: -130, z: 150,  sx: 55, sz: 26, h: 5 },
  { x: 150,  z: 145,  sx: 50, sz: 24, h: 4 },
  { x: -150, z: -148, sx: 62, sz: 30, h: 6 },
  { x: 0,    z: 178,  sx: 70, sz: 22, h: 4 },
  { x: 0,    z: -180, sx: 60, sz: 20, h: 5 },
  { x: 165,  z: -10,  sx: 42, sz: 20, h: 4 },
  { x: -165, z: 10,   sx: 44, sz: 22, h: 4 },
];

function GlacierRunEnvironment() {
  return (
    <group scale={SCENERY_SCALE}>
      {/* Deep night sky */}
      <mesh>
        <sphereGeometry args={[480, 24, 16]} />
        <meshBasicMaterial color="#040818" side={THREE.BackSide} />
      </mesh>

      {/* Aurora horizon haze */}
      <mesh position={[0, 35, 0]}>
        <cylinderGeometry args={[420, 420, 80, 24, 1, true]} />
        <meshBasicMaterial color="#22ff99" transparent opacity={0.07} side={THREE.BackSide} />
      </mesh>
      <mesh position={[0, 70, 0]}>
        <cylinderGeometry args={[420, 420, 60, 24, 1, true]} />
        <meshBasicMaterial color="#aa44ff" transparent opacity={0.06} side={THREE.BackSide} />
      </mesh>

      <fog attach="fog" args={["#0a1430", 280, 880]} />

      {/* Cool moonlight + aurora bounce */}
      <ambientLight intensity={0.45} color="#88aaff" />
      <hemisphereLight args={["#a8d8ff", "#e8f4ff", 0.55]} />
      <directionalLight position={[80, 140, -120]} intensity={1.1} color="#cce4ff" />
      <directionalLight position={[-100, 90, 80]} intensity={0.5} color="#aaff88" />

      {/* Snow ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <planeGeometry args={[1200, 1200]} />
        <meshLambertMaterial color="#e6efff" />
      </mesh>
      {/* Faint blue-tint patches around the track */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]}>
        <ringGeometry args={[80, 230, 48]} />
        <meshLambertMaterial color="#cfe0f5" />
      </mesh>

      <Stars radius={300} depth={70} count={1800} factor={3} saturation={0} fade speed={0.2} />

      <AuroraBorealis />
      <FrozenLake />
      <IcePeaks />
      <SnowBanks />
      <IceCaveTunnel />
      <HazardBeacons />
      <SnowParticles />
    </group>
  );
}

/* Animated curtains of green/purple light arching over the sky */
function AuroraBorealis() {
  const ref = useRef<THREE.Group>(null);

  const ribbons = useMemo(() => {
    const arr: { color: string; y: number; tilt: number; yaw: number; phase: number; w: number; h: number }[] = [];
    const palette = ["#4dffaa", "#22ee99", "#7a55ff", "#bb66ff", "#33eecc"];
    for (let i = 0; i < 5; i++) {
      arr.push({
        color: palette[i % palette.length],
        y: 90 + i * 18,
        tilt: -Math.PI / 2 + (Math.random() - 0.5) * 0.4,
        yaw: (i / 5) * Math.PI + Math.random() * 0.8,
        phase: Math.random() * Math.PI * 2,
        w: 360 + Math.random() * 100,
        h: 70 + Math.random() * 50,
      });
    }
    return arr;
  }, []);

  useFrame((state: RootState) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.children.forEach((child, i) => {
      const r = ribbons[i];
      if (!r) return;
      const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
      mat.opacity = 0.18 + Math.sin(t * 0.4 + r.phase) * 0.08;
      child.rotation.y = r.yaw + Math.sin(t * 0.15 + r.phase) * 0.1;
    });
  });

  return (
    <group ref={ref}>
      {ribbons.map((r, i) => (
        <mesh key={i} position={[0, r.y, 0]} rotation={[r.tilt, r.yaw, 0]}>
          <planeGeometry args={[r.w, r.h, 1, 1]} />
          <meshBasicMaterial
            color={r.color}
            transparent
            opacity={0.22}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
    </group>
  );
}

/* Big translucent ice plane in the middle of the loop */
function FrozenLake() {
  return (
    <group>
      {/* Lake surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -50]}>
        <circleGeometry args={[55, 32]} />
        <meshStandardMaterial
          color="#7fb8e8"
          emissive="#1a3a55"
          emissiveIntensity={0.4}
          roughness={0.15}
          metalness={0.3}
          transparent
          opacity={0.85}
        />
      </mesh>
      {/* Sheen on top */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -50]}>
        <circleGeometry args={[55, 32]} />
        <meshBasicMaterial color="#cfeaff" transparent opacity={0.18} />
      </mesh>
      {/* Crack pattern (rough wireframe overlay) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, -50]}>
        <ringGeometry args={[5, 50, 14, 1]} />
        <meshBasicMaterial color="#88bbe0" wireframe transparent opacity={0.18} />
      </mesh>
    </group>
  );
}

/* Tall snowy mountain-ish peaks around the track perimeter */
function IcePeaks() {
  return (
    <>
      {ICE_PEAKS.map((m, i) => (
        <group key={i} position={[m.x, 0, m.z]}>
          <mesh position={[0, m.h * 0.4, 0]}>
            <coneGeometry args={[m.r, m.h * 0.8, 6]} />
            <meshLambertMaterial color="#9ab4d8" />
          </mesh>
          {/* Snow cap */}
          <mesh position={[0, m.h * 0.78, 0]}>
            <coneGeometry args={[m.r * 0.55, m.h * 0.45, 6]} />
            <meshLambertMaterial color="#ffffff" />
          </mesh>
        </group>
      ))}
    </>
  );
}

function SnowBanks() {
  return (
    <>
      {SNOW_BANKS.map((d, i) => (
        <mesh key={i} position={[d.x, 0, d.z]} scale={[d.sx, d.h, d.sz]}>
          <sphereGeometry args={[1, 8, 4]} />
          <meshLambertMaterial color="#f4f9ff" />
        </mesh>
      ))}
    </>
  );
}

/* Translucent ice arches over the hairpin section, lit from inside in purple */
function IceCaveTunnel() {
  // Anchored along the hairpin segment (around control point ~10–11)
  const anchors: { pos: [number, number, number]; rotY: number }[] = [
    { pos: [-95,  0, -80], rotY: Math.PI * 0.35 },
    { pos: [-100, 0, -60], rotY: Math.PI * 0.15 },
    { pos: [-103, 0, -40], rotY: -Math.PI * 0.05 },
    { pos: [-97,  0, -20], rotY: -Math.PI * 0.25 },
  ];

  return (
    <group>
      {anchors.map((a, i) => (
        <group key={i} position={a.pos} rotation={[0, a.rotY, 0]}>
          {/* Ice arch */}
          <mesh position={[0, 8, 0]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[10, 0.9, 6, 18, Math.PI]} />
            <meshStandardMaterial
              color="#bfe6ff"
              emissive="#5a3aff"
              emissiveIntensity={0.45}
              roughness={0.2}
              metalness={0.1}
              transparent
              opacity={0.85}
            />
          </mesh>
          {/* Bioluminescent purple light inside */}
          <pointLight color="#aa44ff" intensity={3.2} distance={32} decay={2} position={[0, 6, 0]} />
          {/* Inner glow halo */}
          <mesh position={[0, 6, 0]}>
            <sphereGeometry args={[1.2, 8, 8]} />
            <meshBasicMaterial color="#cc88ff" transparent opacity={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* Orange hazard beacon poles with flickering point lights */
function HazardBeacons() {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state: RootState) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.children.forEach((child, i) => {
      const flicker = 0.7 + Math.sin(t * 4 + i * 1.3) * 0.3;
      child.children.forEach((sub) => {
        if ((sub as THREE.PointLight).isLight) {
          (sub as THREE.PointLight).intensity = 2.2 * flicker;
        }
      });
    });
  });

  return (
    <group ref={groupRef}>
      {HAZARD_BEACONS.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          {/* Pole */}
          <mesh position={[0, 1.2, 0]}>
            <cylinderGeometry args={[0.08, 0.1, 2.4, 5]} />
            <meshStandardMaterial color="#444" />
          </mesh>
          {/* Beacon ball */}
          <mesh position={[0, 2.6, 0]}>
            <sphereGeometry args={[0.35, 8, 8]} />
            <meshStandardMaterial
              color="#ff8800"
              emissive="#ff6600"
              emissiveIntensity={2.5}
            />
          </mesh>
          <pointLight color="#ff7722" intensity={2.2} distance={18} decay={2} position={[0, 2.6, 0]} />
        </group>
      ))}
    </group>
  );
}

/* Wind-blown snow particles drifting across the scene */
function SnowParticles() {
  const ref = useRef<THREE.Points>(null);
  const count = 600;

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3]     = (Math.random() - 0.5) * 480;
      arr[i * 3 + 1] = Math.random() * 35 + 1;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 480;
    }
    return arr;
  }, []);

  useFrame((_: RootState, delta: number) => {
    if (!ref.current) return;
    const pos = ref.current.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < count; i++) {
      pos[i * 3]     += delta * 8;          // wind X
      pos[i * 3 + 1] -= delta * 1.5;        // gentle fall
      pos[i * 3 + 2] += delta * 2;          // slight Z drift
      if (pos[i * 3] > 240)     pos[i * 3]     -= 480;
      if (pos[i * 3 + 1] < 0.5) pos[i * 3 + 1] += 35;
      if (pos[i * 3 + 2] > 240) pos[i * 3 + 2] -= 480;
    }
    ref.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#ffffff" size={0.45} transparent opacity={0.85} sizeAttenuation />
    </points>
  );
}

function NatureFlowers() {
  const flowers = useMemo(() => {
    const arr: { x: number; z: number; color: string }[] = [];
    const colors = ["#ff4466", "#ffcc00", "#ff8800", "#ff44aa", "#ffffff", "#cc44ff"];
    for (let i = 0; i < 60; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 130 + Math.random() * 80;
      arr.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        color: colors[i % colors.length],
      });
    }
    return arr;
  }, []);

  return (
    <>
      {flowers.map((f, i) => (
        <mesh key={i} position={[f.x, 0.3, f.z]}>
          <sphereGeometry args={[0.55, 4, 3]} />
          <meshBasicMaterial color={f.color} />
        </mesh>
      ))}
    </>
  );
}
