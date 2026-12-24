import * as THREE from "three";

export interface MapConfig {
  id: string;
  name: string;
  description: string;
  difficulty: "Easy" | "Medium" | "Hard";
  controlPoints: THREE.Vector3[];
  startPosition: THREE.Vector3;
  boostPadTValues: number[];
  edgeColorLeft: string;
  edgeColorRight: string;
  barrierEmissiveLeft: string;
  barrierEmissiveRight: string;
  barrierBaseLeft: string;
  barrierBaseRight: string;
  trackColor: string;
  fogColor: string;
  accentColor: string;
  /** Surface grip multiplier. 1 = normal (asphalt). <1 = slippery (ice). */
  gripMultiplier?: number;
}

/**
 * Every layout is enlarged by this much on the ground plane. Track shapes and
 * road width are unchanged; straights and corners are big enough for 400 km/h.
 */
export const TRACK_SCALE = 2.5;

const LAYOUTS: MapConfig[] = [
  {
    id: "neon-oval",
    name: "NEON OVAL",
    description: "Smooth classic oval · Build up speed",
    difficulty: "Easy",
    controlPoints: [
      new THREE.Vector3(70, 0, 0),
      new THREE.Vector3(70, 0, -30),
      new THREE.Vector3(70, 0, -60),
      new THREE.Vector3(55, 0, -90),
      new THREE.Vector3(35, 0, -107),
      new THREE.Vector3(0, 0, -115),
      new THREE.Vector3(-35, 0, -107),
      new THREE.Vector3(-55, 0, -90),
      new THREE.Vector3(-70, 0, -60),
      new THREE.Vector3(-70, 0, -30),
      new THREE.Vector3(-70, 0, 0),
      new THREE.Vector3(-70, 0, 30),
      new THREE.Vector3(-70, 0, 60),
      new THREE.Vector3(-55, 0, 90),
      new THREE.Vector3(-35, 0, 107),
      new THREE.Vector3(0, 0, 115),
      new THREE.Vector3(35, 0, 107),
      new THREE.Vector3(55, 0, 90),
      new THREE.Vector3(70, 0, 60),
      new THREE.Vector3(70, 0, 30),
    ],
    startPosition: new THREE.Vector3(70, 0.5, 0),
    boostPadTValues: [0.18, 0.42, 0.68, 0.88],
    edgeColorLeft: "#00ffff",
    edgeColorRight: "#ff00ff",
    barrierEmissiveLeft: "#ff00ff",
    barrierEmissiveRight: "#00ffff",
    barrierBaseLeft: "#1a0a2e",
    barrierBaseRight: "#0a1a1a",
    trackColor: "#1a1a28",
    fogColor: "#060915",
    accentColor: "#00ffff",
  },
  {
    id: "desert-storm",
    name: "DESERT STORM",
    description: "Technical hairpin + chicane · Stay focused",
    difficulty: "Medium",
    controlPoints: [
      new THREE.Vector3(80, 0, 0),
      new THREE.Vector3(80, 0, -50),
      new THREE.Vector3(80, 0, -90),
      new THREE.Vector3(55, 0, -120),
      new THREE.Vector3(15, 0, -130),
      new THREE.Vector3(-15, 0, -120),
      new THREE.Vector3(-35, 0, -90),
      new THREE.Vector3(-60, 0, -58),
      new THREE.Vector3(-35, 0, -28),
      new THREE.Vector3(-65, 0, 0),
      new THREE.Vector3(-80, 0, 40),
      new THREE.Vector3(-80, 0, 80),
      new THREE.Vector3(-60, 0, 110),
      new THREE.Vector3(-20, 0, 120),
      new THREE.Vector3(20, 0, 120),
      new THREE.Vector3(60, 0, 100),
      new THREE.Vector3(80, 0, 60),
      new THREE.Vector3(80, 0, 30),
    ],
    startPosition: new THREE.Vector3(80, 0.5, 0),
    boostPadTValues: [0.1, 0.35, 0.58, 0.82],
    edgeColorLeft: "#ff8800",
    edgeColorRight: "#ffff00",
    barrierEmissiveLeft: "#ff6600",
    barrierEmissiveRight: "#ddaa00",
    barrierBaseLeft: "#1a0c00",
    barrierBaseRight: "#1a1400",
    trackColor: "#1a1208",
    fogColor: "#120a03",
    accentColor: "#ff8800",
  },
  {
    id: "night-city",
    name: "GREEN VALLEY",
    description: "Wide sweeping circuit · Fresh open air",
    difficulty: "Hard",
    controlPoints: [
      new THREE.Vector3(90, 0, 0),
      new THREE.Vector3(90, 0, -50),
      new THREE.Vector3(90, 0, -100),
      new THREE.Vector3(65, 0, -135),
      new THREE.Vector3(20, 0, -145),
      new THREE.Vector3(-30, 0, -140),
      new THREE.Vector3(-75, 0, -115),
      new THREE.Vector3(-105, 0, -70),
      new THREE.Vector3(-110, 0, -20),
      new THREE.Vector3(-105, 0, 30),
      new THREE.Vector3(-80, 0, 80),
      new THREE.Vector3(-40, 0, 110),
      new THREE.Vector3(10, 0, 115),
      new THREE.Vector3(60, 0, 90),
      new THREE.Vector3(90, 0, 50),
      new THREE.Vector3(90, 0, 25),
    ],
    startPosition: new THREE.Vector3(90, 0.5, 0),
    boostPadTValues: [0.12, 0.38, 0.62, 0.86],
    edgeColorLeft: "#ffffff",
    edgeColorRight: "#ffff00",
    barrierEmissiveLeft: "#ddffdd",
    barrierEmissiveRight: "#ffffaa",
    barrierBaseLeft: "#1a3010",
    barrierBaseRight: "#2a3008",
    trackColor: "#2a3a18",
    fogColor: "#a8d8a8",
    accentColor: "#44dd44",
  },
  {
    id: "glacier-run",
    name: "GLACIER RUN",
    description: "Aurora-lit ice circuit · Slippery surface — drive smooth",
    difficulty: "Hard",
    controlPoints: [
      // Start / pit straight (long packed-snow start)
      new THREE.Vector3(75, 0, 0),
      new THREE.Vector3(75, 0, -40),
      new THREE.Vector3(75, 0, -80),
      new THREE.Vector3(72, 0, -115),
      // Sweeping right around top of the frozen lake
      new THREE.Vector3(55, 0, -140),
      new THREE.Vector3(20, 0, -150),
      new THREE.Vector3(-20, 0, -145),
      new THREE.Vector3(-55, 0, -130),
      // Approach to ice-cave hairpin
      new THREE.Vector3(-80, 0, -105),
      new THREE.Vector3(-95, 0, -75),
      // Tight hairpin inside the ice tunnel
      new THREE.Vector3(-100, 0, -45),
      new THREE.Vector3(-90, 0, -20),
      // Winding section through snowy cliffs
      new THREE.Vector3(-65, 0, -5),
      new THREE.Vector3(-40, 0, 20),
      new THREE.Vector3(-55, 0, 50),
      new THREE.Vector3(-30, 0, 80),
      new THREE.Vector3(5, 0, 95),
      new THREE.Vector3(40, 0, 88),
      // Fast downhill back to the finish
      new THREE.Vector3(65, 0, 65),
      new THREE.Vector3(75, 0, 35),
    ],
    startPosition: new THREE.Vector3(75, 0.5, 0),
    boostPadTValues: [0.08, 0.3, 0.55, 0.92],
    edgeColorLeft: "#b8eaff",
    edgeColorRight: "#ffffff",
    barrierEmissiveLeft: "#88ccff",
    barrierEmissiveRight: "#e8f4ff",
    barrierBaseLeft: "#dff0ff",
    barrierBaseRight: "#ffffff",
    trackColor: "#cfe8ff",
    fogColor: "#0a1430",
    accentColor: "#88ccff",
    gripMultiplier: 0.7,
  },
];

const scaled = (v: THREE.Vector3) => new THREE.Vector3(v.x * TRACK_SCALE, v.y, v.z * TRACK_SCALE);

export const MAPS: MapConfig[] = LAYOUTS.map((m) => ({
  ...m,
  controlPoints: m.controlPoints.map(scaled),
  startPosition: scaled(m.startPosition),
}));

export function getMapById(id: string): MapConfig {
  return MAPS.find((m) => m.id === id) ?? MAPS[0];
}
