import { useMemo } from "react";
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
      {/* Main track surface */}
      <mesh geometry={trackGeo}>
        <meshStandardMaterial
          color={map.trackColor}
          roughness={0.9}
          metalness={0.05}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Left neon edge */}
      <mesh geometry={leftEdgeGeo}>
        <meshStandardMaterial
          color={map.edgeColorLeft}
          emissive={map.edgeColorLeft}
          emissiveIntensity={2}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Right neon edge */}
      <mesh geometry={rightEdgeGeo}>
        <meshStandardMaterial
          color={map.edgeColorRight}
          emissive={map.edgeColorRight}
          emissiveIntensity={2}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Barrier walls */}
      <Barriers />

      {/* Start/finish line */}
      <StartFinishLine />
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
        pos: [point.x + right.x * offset, 0.6, point.z + right.z * offset],
        rotY,
        side: 1,
      });
      result.push({
        pos: [point.x - right.x * offset, 0.6, point.z - right.z * offset],
        rotY,
        side: -1,
      });
    }
    return result;
  }, [pts]);

  return (
    <>
      {barrierPositions.map((b, i) => (
        <mesh key={i} position={b.pos} rotation={[0, b.rotY, 0]}>
          <boxGeometry args={[1.2, 1.2, 2.5]} />
          <meshStandardMaterial
            color={b.side > 0 ? map.barrierBaseLeft : map.barrierBaseRight}
            emissive={b.side > 0 ? map.barrierEmissiveLeft : map.barrierEmissiveRight}
            emissiveIntensity={0.3}
            roughness={0.5}
          />
        </mesh>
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
    <group position={[startPoint.x, 0.03, startPoint.z]} rotation={[0, rotY, 0]}>
      {Array.from({ length: 8 }).map((_, col) =>
        Array.from({ length: 3 }).map((_, row) => (
          <mesh
            key={`${col}-${row}`}
            position={[(col - 3.5) * 1.75, 0.02, (row - 1) * 1.5]}
          >
            <boxGeometry args={[1.7, 0.01, 1.4]} />
            <meshStandardMaterial
              color={(col + row) % 2 === 0 ? "#ffffff" : "#111111"}
              emissive={(col + row) % 2 === 0 ? "#ffffff" : "#000000"}
              emissiveIntensity={0.5}
            />
          </mesh>
        ))
      )}
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[TRACK_WIDTH, 0.02, 0.2]} />
        <meshBasicMaterial color="#ffff00" transparent opacity={0.8} />
      </mesh>
    </group>
  );
}
