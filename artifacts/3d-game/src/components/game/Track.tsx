import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import {
  createTrackGeometry,
  createTrackEdgeGeometry,
  createTrackCurve,
  getSampledTrackPoints,
  TRACK_WIDTH,
  getActiveMap,
} from "@/lib/trackData";

export default function Track() {
  const map = getActiveMap();
  const trackGeo = useMemo(() => createTrackGeometry(), []);
  const leftEdgeGeo = useMemo(() => createTrackEdgeGeometry("left"), []);
  const rightEdgeGeo = useMemo(() => createTrackEdgeGeometry("right"), []);

  return (
    <>
      {/* Underglow plane below track surface (subtle neon underglow) */}
      <mesh geometry={trackGeo} position={[0, -0.05, 0]} scale={[1.04, 1, 1.04]}>
        <meshBasicMaterial color={map.edgeColorLeft} transparent opacity={0.18} side={THREE.DoubleSide} />
      </mesh>

      {/* Main track surface — darker asphalt look */}
      <mesh geometry={trackGeo}>
        <meshStandardMaterial
          color="#1a1a26"
          roughness={0.95}
          metalness={0.05}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Subtle track tint (map color, semi-transparent) */}
      <mesh geometry={trackGeo} position={[0, 0.005, 0]}>
        <meshBasicMaterial color={map.trackColor} transparent opacity={0.18} side={THREE.DoubleSide} />
      </mesh>

      {/* Left neon edge (brighter) */}
      <mesh geometry={leftEdgeGeo}>
        <meshStandardMaterial
          color={map.edgeColorLeft}
          emissive={map.edgeColorLeft}
          emissiveIntensity={3.5}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Right neon edge (brighter) */}
      <mesh geometry={rightEdgeGeo}>
        <meshStandardMaterial
          color={map.edgeColorRight}
          emissive={map.edgeColorRight}
          emissiveIntensity={3.5}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Lane markings (dashed white center line) */}
      <LaneMarkings />

      {/* Rumble strips (red/white alternating bands inside the neon edges) */}
      <RumbleStrips />

      {/* Barrier walls */}
      <Barriers />

      {/* Start/finish line */}
      <StartFinishLine />
    </>
  );
}

/** Identical boxes along the track, drawn in a single call. */
function Repeated({ items, size, children }: {
  items: { pos: [number, number, number]; rotY: number }[];
  size: [number, number, number];
  children: ReactNode;
}) {
  const ref = useRef<THREE.InstancedMesh>(null!);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    items.forEach((item, i) => {
      dummy.position.set(...item.pos);
      dummy.rotation.set(0, item.rotY, 0);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [items]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, items.length]}>
      <boxGeometry args={size} />
      {children}
    </instancedMesh>
  );
}

/* ─── Dashed white center line along the track ─────────────────────────── */
function LaneMarkings() {
  const dashes = useMemo(() => {
    const pts = getSampledTrackPoints();
    const n = pts.length;
    const result: { pos: [number, number, number]; rotY: number }[] = [];
    // Place dash every 3 segments so they're spaced (dash, gap, dash, gap)
    for (let i = 0; i < n; i += 3) {
      const point = pts[i];
      const nextPoint = pts[(i + 1) % n];
      const tangent = new THREE.Vector3().subVectors(nextPoint, point).normalize();
      const rotY = Math.atan2(tangent.x, tangent.z);
      result.push({ pos: [point.x, 0.03, point.z], rotY });
    }
    return result;
  }, []);

  return (
    <Repeated items={dashes} size={[0.32, 0.01, 1.4]}>
      <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.8} />
    </Repeated>
  );
}

/* ─── Red/white alternating rumble strips on track edges ───────────────── */
function RumbleStrips() {
  const stripPositions = useMemo(() => {
    const pts = getSampledTrackPoints();
    const n = pts.length;
    const result: {
      pos: [number, number, number];
      rotY: number;
      color: string;
      side: number;
    }[] = [];

    // Every other sample keeps the mesh count close to what it was.
    for (let i = 0; i < n; i += 2) {
      const point = pts[i];
      const nextPoint = pts[(i + 1) % n];
      const tangent = new THREE.Vector3().subVectors(nextPoint, point).normalize();
      const right = new THREE.Vector3(tangent.z, 0, -tangent.x);
      const rotY = Math.atan2(tangent.x, tangent.z);
      const offset = TRACK_WIDTH / 2 - 0.6; // just inside the neon edge
      const color = i % 4 === 0 ? "#ff2030" : "#ffffff";

      result.push({
        pos: [point.x + right.x * offset, 0.04, point.z + right.z * offset],
        rotY,
        color,
        side: 1,
      });
      result.push({
        pos: [point.x - right.x * offset, 0.04, point.z - right.z * offset],
        rotY,
        color,
        side: -1,
      });
    }
    return result;
  }, []);

  return (
    <>
      {["#ff2030", "#ffffff"].map((color) => (
        <Repeated key={color} items={stripPositions.filter((s) => s.color === color)} size={[1.0, 0.05, 3.2]}>
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={color === "#ff2030" ? 0.6 : 0.4}
            roughness={0.4}
          />
        </Repeated>
      ))}
    </>
  );
}

function Barriers() {
  const map = getActiveMap();
  const pts = useMemo(() => getSampledTrackPoints(), []);

  const barrierPositions = useMemo(() => {
    const n = pts.length;
    const step = 5;
    const result: Array<{ pos: [number, number, number]; rotY: number; side: number }> = [];

    for (let i = 0; i < n; i += step) {
      const point = pts[i];
      const nextPoint = pts[(i + 1) % n];
      const tangent = new THREE.Vector3().subVectors(nextPoint, point).normalize();
      const right = new THREE.Vector3(tangent.z, 0, -tangent.x);

      const offset = TRACK_WIDTH / 2 + 1.2;
      const rotY = Math.atan2(tangent.x, tangent.z);

      result.push({
        pos: [point.x + right.x * offset, 0.7, point.z + right.z * offset],
        rotY,
        side: 1,
      });
      result.push({
        pos: [point.x - right.x * offset, 0.7, point.z - right.z * offset],
        rotY,
        side: -1,
      });
    }
    return result;
  }, [pts]);

  return (
    <>
      {[1, -1].map((side) => (
        <Repeated key={side} items={barrierPositions.filter((b) => b.side === side)} size={[0.6, 1.4, 2.5]}>
          <meshStandardMaterial
            color={side > 0 ? map.barrierBaseLeft : map.barrierBaseRight}
            emissive={side > 0 ? map.barrierEmissiveLeft : map.barrierEmissiveRight}
            emissiveIntensity={1.2}
            roughness={0.4}
          />
        </Repeated>
      ))}
    </>
  );
}

function StartFinishLine() {
  const curve = useMemo(() => createTrackCurve(), []);
  const startPoint = useMemo(() => curve.getPoint(0), [curve]);
  const startTangent = useMemo(() => curve.getTangent(0), [curve]);
  const rotY = useMemo(() => Math.atan2(startTangent.x, startTangent.z), [startTangent]);

  return (
    <group position={[startPoint.x, 0.06, startPoint.z]} rotation={[0, rotY, 0]}>
      {Array.from({ length: 8 }).map((_, col) =>
        Array.from({ length: 3 }).map((_, row) => (
          <mesh
            key={`${col}-${row}`}
            position={[(col - 3.5) * 1.75, 0.02, (row - 1) * 1.5]}
          >
            <boxGeometry args={[1.7, 0.02, 1.4]} />
            <meshStandardMaterial
              color={(col + row) % 2 === 0 ? "#ffffff" : "#111111"}
              emissive={(col + row) % 2 === 0 ? "#ffffff" : "#000000"}
              emissiveIntensity={0.7}
            />
          </mesh>
        ))
      )}
      <mesh position={[0, 0.07, 0]}>
        <boxGeometry args={[TRACK_WIDTH, 0.03, 0.25]} />
        <meshBasicMaterial color="#ffff00" transparent opacity={0.9} />
      </mesh>
    </group>
  );
}
