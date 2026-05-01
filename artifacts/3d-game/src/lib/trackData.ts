import * as THREE from "three";

export const TRACK_WIDTH = 14;
export const TOTAL_LAPS = 3;
export const TRACK_SEGMENTS = 250;

export const BOOST_PAD_T_VALUES = [0.18, 0.42, 0.68, 0.88];
export const BOOST_SPEED_MULTIPLIER = 1.8;
export const BOOST_DURATION = 3.5;
export const BOOST_COOLDOWN = 6;
export const BOOST_PICKUP_RADIUS = 5;

export const CAR_MAX_SPEED = 32;
export const CAR_BOOST_MAX_SPEED = CAR_MAX_SPEED * BOOST_SPEED_MULTIPLIER;
export const CAR_ACCELERATION = 22;
export const CAR_BRAKE = 35;
export const CAR_FRICTION = 10;
export const CAR_TURN_SPEED = 2.2;

const TRACK_CONTROL_POINTS = [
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
];

let _curve: THREE.CatmullRomCurve3 | null = null;
export function createTrackCurve(): THREE.CatmullRomCurve3 {
  if (!_curve) {
    _curve = new THREE.CatmullRomCurve3(TRACK_CONTROL_POINTS, true, "catmullrom", 0.5);
  }
  return _curve;
}

let _sampledPoints: THREE.Vector3[] | null = null;
export function getSampledTrackPoints(): THREE.Vector3[] {
  if (!_sampledPoints) {
    const curve = createTrackCurve();
    const all = curve.getPoints(TRACK_SEGMENTS);
    _sampledPoints = all.slice(0, TRACK_SEGMENTS);
  }
  return _sampledPoints;
}

export function findNearestSegment(position: THREE.Vector3): number {
  const pts = getSampledTrackPoints();
  let minDist = Infinity;
  let nearest = 0;
  for (let i = 0; i < pts.length; i++) {
    const dx = position.x - pts[i].x;
    const dz = position.z - pts[i].z;
    const d = dx * dx + dz * dz;
    if (d < minDist) {
      minDist = d;
      nearest = i;
    }
  }
  return nearest;
}

/** Fast local search — only scans ±40 segments around hint. Returns index, point coords and distance. */
export function getNearestTrackInfo(
  position: THREE.Vector3,
  hint: number
): { index: number; pointX: number; pointZ: number; dist: number } {
  const pts = getSampledTrackPoints();
  const n = pts.length;
  let minDistSq = Infinity;
  let nearest = hint;
  for (let i = -40; i <= 40; i++) {
    const idx = ((hint + i) % n + n) % n;
    const dx = position.x - pts[idx].x;
    const dz = position.z - pts[idx].z;
    const dsq = dx * dx + dz * dz;
    if (dsq < minDistSq) {
      minDistSq = dsq;
      nearest = idx;
    }
  }
  const pt = pts[nearest];
  return { index: nearest, pointX: pt.x, pointZ: pt.z, dist: Math.sqrt(minDistSq) };
}

export function getDistanceFromTrackCenter(position: THREE.Vector3): number {
  const pts = getSampledTrackPoints();
  let minDist = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const dx = position.x - pts[i].x;
    const dz = position.z - pts[i].z;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d < minDist) minDist = d;
  }
  return minDist;
}

export function createTrackGeometry(): THREE.BufferGeometry {
  const curve = createTrackCurve();
  const pts = getSampledTrackPoints();
  const n = pts.length;

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < n; i++) {
    const point = pts[i];
    const nextPoint = pts[(i + 1) % n];

    const tangent = new THREE.Vector3().subVectors(nextPoint, point).normalize();
    const right = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();

    const leftPos = new THREE.Vector3().copy(point).addScaledVector(right, -(TRACK_WIDTH / 2));
    const rightPos = new THREE.Vector3().copy(point).addScaledVector(right, TRACK_WIDTH / 2);

    positions.push(leftPos.x, 0.02, leftPos.z);
    positions.push(rightPos.x, 0.02, rightPos.z);
    normals.push(0, 1, 0, 0, 1, 0);
    uvs.push(0, i / n, 1, i / n);
  }

  for (let i = 0; i < n; i++) {
    const a = i * 2;
    const b = i * 2 + 1;
    const c = ((i + 1) % n) * 2;
    const d = ((i + 1) % n) * 2 + 1;
    indices.push(a, c, b);
    indices.push(b, c, d);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createTrackEdgeGeometry(side: "left" | "right"): THREE.BufferGeometry {
  const pts = getSampledTrackPoints();
  const n = pts.length;
  const edgeWidth = 1.2;
  const halfEdge = edgeWidth / 2;
  const sideSign = side === "left" ? -1 : 1;
  const edgeOffset = sideSign * (TRACK_WIDTH / 2 + halfEdge);
  const innerOffset = sideSign * (TRACK_WIDTH / 2 - halfEdge);

  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < n; i++) {
    const point = pts[i];
    const nextPoint = pts[(i + 1) % n];
    const tangent = new THREE.Vector3().subVectors(nextPoint, point).normalize();
    const right = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();

    const outer = new THREE.Vector3().copy(point).addScaledVector(right, edgeOffset);
    const inner = new THREE.Vector3().copy(point).addScaledVector(right, innerOffset);

    positions.push(inner.x, 0.04, inner.z);
    positions.push(outer.x, 0.04, outer.z);
    normals.push(0, 1, 0, 0, 1, 0);
  }

  for (let i = 0; i < n; i++) {
    const a = i * 2;
    const b = i * 2 + 1;
    const c = ((i + 1) % n) * 2;
    const d = ((i + 1) % n) * 2 + 1;
    indices.push(a, c, b);
    indices.push(b, c, d);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  return geometry;
}

export function getStartPosition(): THREE.Vector3 {
  return new THREE.Vector3(70, 0.5, 0);
}

export function getStartDirection(): THREE.Vector3 {
  const pts = getSampledTrackPoints();
  const dir = new THREE.Vector3().subVectors(pts[1], pts[0]).normalize();
  dir.y = 0;
  return dir;
}

export function getBoostPadPositions(): THREE.Vector3[] {
  const curve = createTrackCurve();
  return BOOST_PAD_T_VALUES.map((t) => {
    const p = curve.getPoint(t);
    return new THREE.Vector3(p.x, 0.1, p.z);
  });
}

export function formatTime(ms: number): string {
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const centis = Math.floor((ms % 1000) / 10);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(centis).padStart(2, "0")}`;
}

export interface LeaderboardEntry {
  name: string;
  time: number;
  date: string;
}

const LEADERBOARD_KEY = "futuristic_racer_leaderboard";

export function getLeaderboard(): LeaderboardEntry[] {
  try {
    const data = localStorage.getItem(LEADERBOARD_KEY);
    if (!data) return [];
    return JSON.parse(data) as LeaderboardEntry[];
  } catch {
    return [];
  }
}

export function saveToLeaderboard(entry: LeaderboardEntry): void {
  const board = getLeaderboard();
  board.push(entry);
  board.sort((a, b) => a.time - b.time);
  const top10 = board.slice(0, 10);
  localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(top10));
}
