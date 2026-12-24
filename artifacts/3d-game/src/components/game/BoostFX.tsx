import { useRef, useMemo, useEffect } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { BOOST_ENERGY_MAX } from "@/lib/trackData";

// Pre-allocated — no GC pressure
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

const PARTICLE_COUNT = 60;
const TRAIL_LENGTH = 22;

interface ParticleData {
  active: boolean;
  px: number; py: number; pz: number;
  vx: number; vy: number; vz: number;
  life: number;
  maxLife: number;
}

interface BoostFXProps {
  carPositionRef: React.MutableRefObject<THREE.Vector3>;
  carRotationYRef: React.MutableRefObject<number>;
  boostActiveRef: React.MutableRefObject<boolean>;
}

export default function BoostFX({ carPositionRef, carRotationYRef, boostActiveRef }: BoostFXProps) {
  const { scene } = useThree();

  const flameGeom = useMemo(() => new THREE.SphereGeometry(0.42, 5, 5), []);
  const flameMat = useMemo(
    () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
    []
  );
  const flameMesh = useMemo(() => {
    const m = new THREE.InstancedMesh(flameGeom, flameMat, PARTICLE_COUNT);
    m.frustumCulled = false;
    // Hide all on init
    _dummy.position.set(0, -9999, 0);
    _dummy.scale.setScalar(0.001);
    _dummy.updateMatrix();
    for (let i = 0; i < PARTICLE_COUNT; i++) m.setMatrixAt(i, _dummy.matrix);
    m.instanceMatrix.needsUpdate = true;
    return m;
  }, [flameGeom, flameMat]);

  const trailGeom = useMemo(() => new THREE.SphereGeometry(0.6, 5, 5), []);
  const trailMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#00bbff", transparent: true, opacity: 0.35, depthWrite: false }),
    []
  );
  const trailMesh = useMemo(() => {
    const m = new THREE.InstancedMesh(trailGeom, trailMat, TRAIL_LENGTH);
    m.frustumCulled = false;
    _dummy.position.set(0, -9999, 0);
    _dummy.scale.setScalar(0.001);
    _dummy.updateMatrix();
    for (let i = 0; i < TRAIL_LENGTH; i++) m.setMatrixAt(i, _dummy.matrix);
    m.instanceMatrix.needsUpdate = true;
    return m;
  }, [trailGeom, trailMat]);

  useEffect(() => {
    scene.add(flameMesh);
    scene.add(trailMesh);
    return () => {
      scene.remove(flameMesh);
      scene.remove(trailMesh);
    };
  }, [scene, flameMesh, trailMesh]);

  const particles = useRef<ParticleData[]>(
    Array.from({ length: PARTICLE_COUNT }, () => ({
      active: false,
      px: 0, py: 0, pz: 0,
      vx: 0, vy: 0, vz: 0,
      life: 0, maxLife: 0.4,
    }))
  );
  const trailPositions = useRef<THREE.Vector3[]>([]);
  const spawnTimer = useRef(0);
  const lastCarPos = useRef<THREE.Vector3 | null>(null);
  const trailTimer = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const isBoost = boostActiveRef.current;
    const carPos = carPositionRef.current;
    const rotY = carRotationYRef.current;
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);

    // Particles inherit the car's velocity so the flame stays on the exhaust at any speed.
    lastCarPos.current ??= carPos.clone();
    const carVx = dt > 0 ? (carPos.x - lastCarPos.current.x) / Math.max(delta, 0.001) : 0;
    const carVz = dt > 0 ? (carPos.z - lastCarPos.current.z) / Math.max(delta, 0.001) : 0;
    lastCarPos.current.copy(carPos);

    // ── Flame particles ──────────────────────────────────────
    spawnTimer.current += dt;
    if (isBoost && spawnTimer.current > 0.014) {
      spawnTimer.current = 0;
      let spawned = 0;
      for (let i = 0; i < PARTICLE_COUNT && spawned < 4; i++) {
        const p = particles.current[i];
        if (p.active) continue;

        p.active = true;
        p.maxLife = 0.22 + Math.random() * 0.28;
        p.life = p.maxLife;

        // Exhaust offsets in local space → rotate to world
        const side = spawned % 2 === 0 ? -0.4 : 0.4;
        const lz = -2.0;
        const wx = side * cosR + lz * sinR;
        const wz = -side * sinR + lz * cosR;

        p.px = carPos.x + wx + (Math.random() - 0.5) * 0.3;
        p.py = carPos.y - 0.05;
        p.pz = carPos.z + wz + (Math.random() - 0.5) * 0.3;

        const speed = 20 + Math.random() * 14;
        p.vx = carVx * 0.85 - sinR * speed + (Math.random() - 0.5) * 6;
        p.vy = Math.random() * 5 + 0.5;
        p.vz = carVz * 0.85 - cosR * speed + (Math.random() - 0.5) * 6;

        spawned++;
      }
    } else if (!isBoost) {
      spawnTimer.current = 0;
    }

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = particles.current[i];
      if (!p.active) {
        _dummy.position.set(0, -9999, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        flameMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _dummy.position.set(0, -9999, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        flameMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      p.px += p.vx * dt;
      p.py += p.vy * dt;
      p.pz += p.vz * dt;
      p.vy -= 10 * dt;

      const t = p.life / p.maxLife;
      _dummy.position.set(p.px, p.py, p.pz);
      _dummy.scale.setScalar(t * 0.55 + 0.08);
      _dummy.updateMatrix();
      flameMesh.setMatrixAt(i, _dummy.matrix);

      if (t > 0.75) _color.setRGB(1, 0.95, 0.4);
      else if (t > 0.45) _color.setRGB(1, 0.45, 0.05);
      else _color.setRGB(0.7, 0.08, 0.01);
      flameMesh.setColorAt(i, _color);
    }

    flameMesh.instanceMatrix.needsUpdate = true;
    if (flameMesh.instanceColor) flameMesh.instanceColor.needsUpdate = true;

    // ── Glowing trail ────────────────────────────────────────
    trailTimer.current += dt;
    if (isBoost && trailTimer.current >= 0.035) {
      trailTimer.current = 0;
      const tp = trailPositions.current;
      tp.unshift(new THREE.Vector3(carPos.x, carPos.y - 0.3, carPos.z));
      if (tp.length > TRAIL_LENGTH) tp.pop();
    } else if (!isBoost && trailPositions.current.length > 0) {
      trailTimer.current += dt * 3;
      if (trailTimer.current >= 0.04) {
        trailTimer.current = 0;
        trailPositions.current.pop();
      }
    }

    for (let i = 0; i < TRAIL_LENGTH; i++) {
      const pos = trailPositions.current[i];
      if (!pos) {
        _dummy.position.set(0, -9999, 0);
        _dummy.scale.setScalar(0.001);
      } else {
        const t = 1 - i / TRAIL_LENGTH;
        _dummy.position.copy(pos);
        _dummy.scale.setScalar(t * 0.9 + 0.05);
      }
      _dummy.updateMatrix();
      trailMesh.setMatrixAt(i, _dummy.matrix);
    }
    trailMesh.instanceMatrix.needsUpdate = true;
  });

  return null;
}
