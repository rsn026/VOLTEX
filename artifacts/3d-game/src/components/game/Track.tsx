import { useMemo } from "react";
import * as THREE from "three";
import {
  createTrackGeometry,
  createTrackEdgeGeometry,
  createTrackCurve,
  getSampledTrackPoints,
  TRACK_WIDTH,
  TRACK_SEGMENTS,
} from "@/lib/trackData";

export default function Track() {
  const trackGeo = useMemo(() => createTrackGeometry(), []);
  const leftEdgeGeo = useMemo(() => createTrackEdgeGeometry("left"), []);
  const rightEdgeGeo = useMemo(() => createTrackEdgeGeometry("right"), []);

  return (
    <>
      {/* Main track surface */}
      <mesh geometry={trackGeo}>
        <meshStandardMaterial
          color="#1a1a28"
          roughness={0.9}
          metalness={0.05}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Center lane markings */}
      <CenterLine />

      {/* Left neon edge */}
      <mesh geometry={leftEdgeGeo}>
        <meshStandardMaterial
          color="#00ffff"
          emissive="#00ffff"
          emissiveIntensity={2}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Right neon edge */}
      <mesh geometry={rightEdgeGeo}>
        <meshStandardMaterial
          color="#ff00ff"
          emissive="#ff00ff"
          emissiveIntensity={2}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Barrier walls */}
      <Barriers />

      {/* Start/finish line */}
      <StartFinishLine />

      {/* Track lighting */}
      <TrackLights />
    </>
  );
}

function CenterLine() {
  const geo = useMemo(() => {
    const pts = getSampledTrackPoints();
    const n = pts.length;
    const positions: number[] = [];
    const indices: number[] = [];

    const dashLength = 8;
    const gapLength = 6;
    const totalLen = dashLength + gapLength;
    let acc = 0;
    let drawing = true;
    let segStart = 0;

    for (let i = 0; i < n; i++) {
      const curr = pts[i];
      const next = pts[(i + 1) % n];
      const segLen = curr.distanceTo(next);
      acc += segLen;

      const phase = acc % totalLen;
      if (drawing && phase > dashLength) {
        drawing = false;
      } else if (!drawing && phase < (acc % totalLen > phase ? phase : 0)) {
        drawing = true;
      }

      if (i % 10 === 0) {
        positions.push(curr.x, 0.06, curr.z);
        positions.push(curr.x, 0.06, curr.z);
        if (positions.length / 3 > 2) {
          const base = positions.length / 3 - 2;
          indices.push(base - 2, base, base - 1);
          indices.push(base - 1, base, base + 1);
        }
      }
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    g.setIndex(indices);
    return g;
  }, []);

  return null;
}

function Barriers() {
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
        pos: [
          point.x + right.x * offset,
          0.6,
          point.z + right.z * offset,
        ],
        rotY,
        side: 1,
      });
      result.push({
        pos: [
          point.x - right.x * offset,
          0.6,
          point.z - right.z * offset,
        ],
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
            color={b.side > 0 ? "#1a0a2e" : "#0a1a1a"}
            emissive={b.side > 0 ? "#ff00ff" : "#00ffff"}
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
  const rotY = useMemo(
    () => Math.atan2(startTangent.x, startTangent.z),
    [startTangent]
  );

  return (
    <group position={[startPoint.x, 0.03, startPoint.z]} rotation={[0, rotY, 0]}>
      {/* Checkered pattern - alternating squares */}
      {Array.from({ length: 8 }).map((_, col) =>
        Array.from({ length: 3 }).map((_, row) => (
          <mesh
            key={`${col}-${row}`}
            position={[
              (col - 3.5) * 1.75,
              0.02,
              (row - 1) * 1.5,
            ]}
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

      {/* Start line glow */}
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[TRACK_WIDTH, 0.02, 0.2]} />
        <meshBasicMaterial color="#ffff00" transparent opacity={0.8} />
      </mesh>
    </group>
  );
}

function TrackLights() {
  const positions = useMemo(() => {
    const pts = getSampledTrackPoints();
    const n = pts.length;
    const step = 20;
    const lights: Array<{ x: number; y: number; z: number; color: string }> = [];

    for (let i = 0; i < n; i += step) {
      const pt = pts[i];
      const next = pts[(i + 1) % n];
      const tangent = new THREE.Vector3().subVectors(next, pt).normalize();
      const right = new THREE.Vector3(tangent.z, 0, -tangent.x);
      const offset = TRACK_WIDTH / 2 + 3;

      lights.push({
        x: pt.x + right.x * offset,
        y: 3,
        z: pt.z + right.z * offset,
        color: "#00ffff",
      });
      lights.push({
        x: pt.x - right.x * offset,
        y: 3,
        z: pt.z - right.z * offset,
        color: "#ff00ff",
      });
    }
    return lights;
  }, []);

  return (
    <>
      {positions.map((l, i) => (
        <pointLight
          key={i}
          position={[l.x, l.y, l.z]}
          intensity={0.4}
          distance={25}
          color={l.color}
        />
      ))}
    </>
  );
}
