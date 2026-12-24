import { useRef, useCallback } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useKeyboardControls } from "@react-three/drei";
import { touchInput } from "@/lib/touchInput";
import {
  getStartPosition,
  getStartDirection,
  findNearestSegment,
  getDistanceFromTrackCenter,
  getActiveMap,
  TOTAL_LAPS,
  TRACK_SEGMENTS,
  TRACK_WIDTH,
  BOOST_ENERGY_MAX,
  BOOST_RECHARGE_TIME,
  BOOST_DURATION,
} from "@/lib/trackData";
import { BOOST_SPEED_MULTIPLIER, stepCar, type CarState } from "@/lib/carPhysics";
import { wrapAngle } from "@/lib/aiDriver";
import { getCarById } from "@/lib/carDefs";
import { audioManager } from "@/lib/audioManager";

const _yAxis = new THREE.Vector3(0, 1, 0);
const _camTargetPos = new THREE.Vector3();
const _lookAt = new THREE.Vector3();

const BASE_FOV = 65;
const BOOST_FOV = 88;
/** How much the view widens at top speed, to sell the pace. */
const SPEED_FOV = 10;

export enum Controls {
  forward = "forward",
  back = "back",
  left = "left",
  right = "right",
  boost = "boost",
}

export interface HudState {
  speed: number;
  lap: number;
  time: number;
  boostActive: boolean;
  boostTimer: number;
  boostEnergy: number;
  boostReady: boolean;
  finished: boolean;
  finalTime: number;
  isTurning: boolean;
  isOffTrack: boolean;
}

export interface CarStats {
  maxSpeed: number;
  acceleration: number;
  turnSpeed: number;
}

interface CarProps {
  isRacing: boolean;
  onHudUpdate: (state: HudState) => void;
  onFinish: (time: number) => void;
  carPositionRef: React.MutableRefObject<THREE.Vector3>;
  boostActiveRef: React.MutableRefObject<boolean>;
  boostEnergyRef: React.MutableRefObject<number>;
  carRotationYRef: React.MutableRefObject<number>;
  onPositionUpdate?: (x: number, y: number, z: number, rotY: number, lap: number) => void;
  carStats?: CarStats;
  bodyColor?: string;
  glowColor?: string;
}

export default function Car({
  isRacing,
  onHudUpdate,
  onFinish,
  carPositionRef,
  boostActiveRef,
  boostEnergyRef,
  carRotationYRef,
  onPositionUpdate,
  carStats,
  bodyColor = "#0d0d1a",
  glowColor = "#00ffff",
}: CarProps) {
  const carRef = useRef<THREE.Group>(null!);
  const bodyRef = useRef<THREE.Mesh>(null!);
  const leftWheelFR = useRef<THREE.Mesh>(null!);
  const leftWheelBR = useRef<THREE.Mesh>(null!);
  const exhaustLeftRef = useRef<THREE.Mesh>(null!);
  const exhaustRightRef = useRef<THREE.Mesh>(null!);
  const exhaustLightRef = useRef<THREE.PointLight>(null!);

  const position = useRef(getStartPosition());
  const physics = useRef<CarState | null>(null);
  if (!physics.current) {
    const start = getStartDirection();
    physics.current = { x: position.current.x, z: position.current.z, heading: Math.atan2(start.x, start.z), speed: 0, steer: 0 };
  }
  const startHeading = useRef(physics.current.heading);
  const camYaw = useRef(physics.current.heading);
  const camOffset = useRef<THREE.Vector3 | null>(null);
  const boostTimer = useRef(0);
  const boostKeyWasDown = useRef(false);
  const raceTime = useRef(0);
  const lapRef = useRef(1);
  const finishedRef = useRef(false);
  const prevSegment = useRef(0);
  const hasPassedMidpoint = useRef(false);
  const hudUpdateTimer = useRef(0);
  const tiltRef = useRef(0);
  const currentFov = useRef(BASE_FOV);
  const shakeX = useRef(0);
  const shakeZ = useRef(0);
  const isTurningRef = useRef(false);
  const isOffTrackRef = useRef(false);

  const [, getState] = useKeyboardControls<Controls>();

  const starter = getCarById("phantom-x1");
  const effectiveMaxSpeed = carStats?.maxSpeed ?? starter.baseMaxSpeed;
  const effectiveAcceleration = carStats?.acceleration ?? starter.baseAcceleration;
  const effectiveTurnSpeed = carStats?.turnSpeed ?? starter.baseTurnSpeed;

  useFrame((state, delta) => {
    if (!isRacing || finishedRef.current) {
      // Freeze the camera and skip all per-frame updates once the race ends
      // so there is zero movement behind the finish/results screen.
      return;
    }

    const kb = getState();
    const controls = {
      forward: kb.forward || touchInput.forward,
      back:    kb.back    || touchInput.back,
      left:    kb.left    || touchInput.left,
      right:   kb.right   || touchInput.right,
      boost:   kb.boost   || touchInput.boost,
    };
    const dt = Math.min(delta, 0.1);

    raceTime.current += dt * 1000;

    const wantsBoost = controls.boost;
    const freshPress = wantsBoost && !boostKeyWasDown.current;
    boostKeyWasDown.current = wantsBoost;

    if (freshPress && boostEnergyRef.current >= BOOST_ENERGY_MAX && boostTimer.current <= 0) {
      boostActiveRef.current = true;
      boostTimer.current = BOOST_DURATION;
      boostEnergyRef.current = 0;
    }

    if (boostTimer.current > 0) {
      boostTimer.current -= dt;
      if (boostTimer.current <= 0) {
        boostTimer.current = 0;
        boostActiveRef.current = false;
      }
    }

    if (!boostActiveRef.current) {
      boostEnergyRef.current = Math.min(
        BOOST_ENERGY_MAX,
        boostEnergyRef.current + (BOOST_ENERGY_MAX / BOOST_RECHARGE_TIME) * dt
      );
    }

    const isBoost = boostActiveRef.current;
    const car = physics.current!;

    const isOffTrack = getDistanceFromTrackCenter(position.current) > TRACK_WIDTH / 2 + 2;
    isOffTrackRef.current = isOffTrack;

    stepCar(car, controls, {
      maxSpeed: effectiveMaxSpeed,
      acceleration: effectiveAcceleration,
      turnSpeed: effectiveTurnSpeed,
      boost: isBoost,
      offTrack: isOffTrack,
      grip: getActiveMap().gripMultiplier ?? 1,
    }, dt);

    audioManager.updateDriving({
      speed: Math.abs(car.speed),
      maxSpeed: effectiveMaxSpeed,
      // Holding brake at a standstill drives the car backwards.
      throttle: controls.forward ? car.speed >= 0 : controls.back && car.speed <= 0,
      braking: (controls.back && car.speed > 0) || (controls.forward && car.speed < 0),
      steer: car.steer,
      offTrack: isOffTrack,
      boost: isBoost,
    });

    position.current.set(car.x, 0.5, car.z);
    carPositionRef.current.copy(position.current);
    isTurningRef.current = Math.abs(car.steer) > 0.5 && Math.abs(car.speed) > 5;

    const topSpeed = effectiveMaxSpeed * (isBoost ? BOOST_SPEED_MULTIPLIER : 1);
    const speedRatio = Math.min(1, Math.abs(car.speed) / topSpeed);
    const tiltTarget = 0.08 * car.steer * speedRatio;
    tiltRef.current = THREE.MathUtils.damp(tiltRef.current, tiltTarget, 8, dt);

    if (carRef.current) {
      carRef.current.position.copy(position.current);
      carRef.current.rotation.y = car.heading;
      carRef.current.rotation.z = tiltRef.current;
      carRotationYRef.current = car.heading;
    }

    const wheelRotDelta = (car.speed / 2) * dt * 10;
    if (leftWheelFR.current) leftWheelFR.current.rotation.x += wheelRotDelta;
    if (leftWheelBR.current) leftWheelBR.current.rotation.x += wheelRotDelta;

    if (bodyRef.current) {
      (bodyRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = isBoost
        ? 0.8 + Math.sin(Date.now() * 0.01) * 0.3
        : 0.15;
    }

    const exhaustIntensity = isBoost
      ? 3 + Math.sin(Date.now() * 0.02) * 1.5
      : Math.abs(car.speed) > 2 ? 1 + Math.sin(Date.now() * 0.01) * 0.5 : 0.3;
    const exhaustColor = isBoost ? "#ff6600" : "#ff4400";

    if (exhaustLeftRef.current) {
      (exhaustLeftRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = exhaustIntensity;
      (exhaustLeftRef.current.material as THREE.MeshStandardMaterial).emissive.set(exhaustColor);
      exhaustLeftRef.current.scale.z = isBoost ? 1 + Math.sin(Date.now() * 0.03) * 0.4 : 1;
    }
    if (exhaustRightRef.current) {
      (exhaustRightRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = exhaustIntensity;
      (exhaustRightRef.current.material as THREE.MeshStandardMaterial).emissive.set(exhaustColor);
      exhaustRightRef.current.scale.z = isBoost ? 1 + Math.sin(Date.now() * 0.03) * 0.4 : 1;
    }
    if (exhaustLightRef.current) {
      exhaustLightRef.current.intensity = isBoost ? 4 + Math.sin(Date.now() * 0.02) * 2 : 1;
      exhaustLightRef.current.color.set(isBoost ? "#ff6600" : "#ff4400");
    }

    checkLap();
    updateCamera(state, dt, isBoost, speedRatio);

    hudUpdateTimer.current += dt;
    if (hudUpdateTimer.current > 0.05) {
      hudUpdateTimer.current = 0;
      onHudUpdate({
        speed: Math.abs(car.speed) * 3.6,
        lap: lapRef.current,
        time: raceTime.current,
        boostActive: boostActiveRef.current,
        boostTimer: boostTimer.current,
        boostEnergy: boostEnergyRef.current,
        boostReady: boostEnergyRef.current >= BOOST_ENERGY_MAX && boostTimer.current <= 0,
        finished: finishedRef.current,
        finalTime: raceTime.current,
        isTurning: isTurningRef.current,
        isOffTrack: isOffTrackRef.current,
      });
      if (onPositionUpdate && carRef.current) {
        onPositionUpdate(
          position.current.x, position.current.y, position.current.z,
          carRef.current.rotation.y, lapRef.current
        );
      }
    }
  });

  function checkLap() {
    const seg = findNearestSegment(position.current);
    const prevSeg = prevSegment.current;
    const midpoint = Math.floor(TRACK_SEGMENTS / 2);
    if (seg > midpoint - 25 && seg < midpoint + 25) hasPassedMidpoint.current = true;
    if (hasPassedMidpoint.current && prevSeg > TRACK_SEGMENTS * 0.9 && seg < TRACK_SEGMENTS * 0.1) {
      hasPassedMidpoint.current = false;
      lapRef.current += 1;
      if (lapRef.current > TOTAL_LAPS) {
        lapRef.current = TOTAL_LAPS;
        finishedRef.current = true;
        onFinish(raceTime.current);
      } else {
        audioManager.playLap(lapRef.current === TOTAL_LAPS);
      }
    }
    prevSegment.current = seg;
  }

  function updateCamera(state: any, dt: number, isBoost: boolean, speedRatio: number) {
    if (!carRef.current) return;
    const targetFov = isBoost ? BOOST_FOV : BASE_FOV + SPEED_FOV * speedRatio;
    currentFov.current = THREE.MathUtils.damp(currentFov.current, targetFov, 4, dt);
    state.camera.fov = currentFov.current;
    state.camera.updateProjectionMatrix();

    if (isBoost) {
      const shakeAmt = 0.055;
      shakeX.current = (Math.random() - 0.5) * shakeAmt;
      shakeZ.current = (Math.random() - 0.5) * shakeAmt;
    } else {
      shakeX.current = THREE.MathUtils.damp(shakeX.current, 0, 12, dt);
      shakeZ.current = THREE.MathUtils.damp(shakeZ.current, 0, 12, dt);
    }

    // Smooth the camera relative to the car. Smoothing its world position would
    // leave it further behind the faster the car goes.
    camYaw.current += wrapAngle(carRef.current.rotation.y - camYaw.current) * (1 - Math.exp(-9 * dt));
    _camTargetPos.set(0, 3.2, -8.5).applyAxisAngle(_yAxis, camYaw.current);
    camOffset.current ??= state.camera.position.clone().sub(carRef.current.position) as THREE.Vector3;
    camOffset.current.lerp(_camTargetPos, 1 - Math.exp(-6 * dt));

    state.camera.position.copy(carRef.current.position).add(camOffset.current);
    state.camera.position.x += shakeX.current;
    state.camera.position.z += shakeZ.current;
    _lookAt.copy(carRef.current.position);
    _lookAt.y += 1.4;
    state.camera.lookAt(_lookAt);
  }

  return (
    <group ref={carRef} position={[position.current.x, 0.5, position.current.z]} rotation-y={startHeading.current}>
      {/* ── Main body — chassis ── */}
      <mesh ref={bodyRef} position={[0, 0.15, 0]}>
        <boxGeometry args={[1.8, 0.5, 3.4]} />
        <meshStandardMaterial color={bodyColor} emissive={glowColor} emissiveIntensity={0.15} roughness={0.3} metalness={0.9} />
      </mesh>

      {/* ── Sloped nose cone ── */}
      <mesh position={[0, 0.05, 1.95]} rotation={[-0.18, 0, 0]}>
        <boxGeometry args={[1.5, 0.32, 0.9]} />
        <meshStandardMaterial color={bodyColor} emissive={glowColor} emissiveIntensity={0.18} roughness={0.3} metalness={0.9} />
      </mesh>
      {/* Nose tip */}
      <mesh position={[0, -0.02, 2.35]}>
        <boxGeometry args={[1.0, 0.18, 0.4]} />
        <meshStandardMaterial color="#0a0a18" emissive={glowColor} emissiveIntensity={0.4} metalness={0.9} />
      </mesh>

      {/* ── Sloped rear ── */}
      <mesh position={[0, 0.18, -1.85]} rotation={[0.22, 0, 0]}>
        <boxGeometry args={[1.6, 0.4, 0.7]} />
        <meshStandardMaterial color={bodyColor} emissive={glowColor} emissiveIntensity={0.15} roughness={0.3} metalness={0.9} />
      </mesh>

      {/* ── Cockpit canopy (tinted glass) ── */}
      <mesh position={[0, 0.55, 0.25]} rotation={[0.05, 0, 0]}>
        <boxGeometry args={[1.25, 0.42, 1.5]} />
        <meshStandardMaterial color="#050510" emissive={glowColor} emissiveIntensity={0.25} roughness={0.05} metalness={0.95} transparent opacity={0.85} />
      </mesh>

      {/* ── Front splitter (thin) ── */}
      <mesh position={[0, -0.08, 2.05]}>
        <boxGeometry args={[2.1, 0.06, 0.35]} />
        <meshStandardMaterial color="#111130" emissive={glowColor} emissiveIntensity={0.6} metalness={0.9} />
      </mesh>

      {/* ── Rear wing (raised on supports) ── */}
      <mesh position={[-0.7, 0.25, -1.65]}>
        <boxGeometry args={[0.08, 0.45, 0.1]} />
        <meshStandardMaterial color="#222233" metalness={0.9} />
      </mesh>
      <mesh position={[0.7, 0.25, -1.65]}>
        <boxGeometry args={[0.08, 0.45, 0.1]} />
        <meshStandardMaterial color="#222233" metalness={0.9} />
      </mesh>
      <mesh position={[0, 0.55, -1.65]} rotation={[0.05, 0, 0]}>
        <boxGeometry args={[2.4, 0.06, 0.55]} />
        <meshStandardMaterial color="#0a0a18" emissive={glowColor} emissiveIntensity={0.7} metalness={0.95} />
      </mesh>
      {/* Wing endplates */}
      <mesh position={[-1.18, 0.5, -1.65]}>
        <boxGeometry args={[0.05, 0.22, 0.55]} />
        <meshStandardMaterial color="#222233" metalness={0.9} />
      </mesh>
      <mesh position={[1.18, 0.5, -1.65]}>
        <boxGeometry args={[0.05, 0.22, 0.55]} />
        <meshStandardMaterial color="#222233" metalness={0.9} />
      </mesh>

      {/* ── Side pods (over rear wheels) ── */}
      <mesh position={[-1.1, -0.03, -0.1]}>
        <boxGeometry args={[0.42, 0.4, 1.9]} />
        <meshStandardMaterial color="#0a0a20" emissive={glowColor} emissiveIntensity={0.15} metalness={0.7} />
      </mesh>
      <mesh position={[1.1, -0.03, -0.1]}>
        <boxGeometry args={[0.42, 0.4, 1.9]} />
        <meshStandardMaterial color="#0a0a20" emissive={glowColor} emissiveIntensity={0.15} metalness={0.7} />
      </mesh>
      {/* Side pod neon strips */}
      <mesh position={[-1.32, 0.0, -0.1]}>
        <boxGeometry args={[0.04, 0.08, 1.7]} />
        <meshStandardMaterial color={glowColor} emissive={glowColor} emissiveIntensity={2.5} />
      </mesh>
      <mesh position={[1.32, 0.0, -0.1]}>
        <boxGeometry args={[0.04, 0.08, 1.7]} />
        <meshStandardMaterial color={glowColor} emissive={glowColor} emissiveIntensity={2.5} />
      </mesh>

      {/* ── Headlights ── */}
      <mesh position={[-0.5, 0.08, 2.45]}>
        <boxGeometry args={[0.32, 0.14, 0.06]} />
        <meshStandardMaterial color="#ffffff" emissive="#aaddff" emissiveIntensity={4} />
      </mesh>
      <mesh position={[0.5, 0.08, 2.45]}>
        <boxGeometry args={[0.32, 0.14, 0.06]} />
        <meshStandardMaterial color="#ffffff" emissive="#aaddff" emissiveIntensity={4} />
      </mesh>
      <spotLight position={[0, 0.3, 2.4]} angle={0.4} penumbra={0.4} intensity={8} distance={45} color="#aaddff" />

      {/* ── Exhausts ── */}
      <mesh ref={exhaustLeftRef} position={[-0.4, -0.05, -2.15]}>
        <boxGeometry args={[0.22, 0.16, 0.12]} />
        <meshStandardMaterial color="#ff4400" emissive="#ff4400" emissiveIntensity={2} />
      </mesh>
      <mesh ref={exhaustRightRef} position={[0.4, -0.05, -2.15]}>
        <boxGeometry args={[0.22, 0.16, 0.12]} />
        <meshStandardMaterial color="#ff4400" emissive="#ff4400" emissiveIntensity={2} />
      </mesh>
      <pointLight ref={exhaustLightRef} position={[0, 0, -2.25]} intensity={1} distance={8} color="#ff4400" />

      {/* ── Wheels ── */}
      <Wheel ref={leftWheelFR} position={[-1.1, -0.2, 1.2]} />
      <Wheel position={[1.1, -0.2, 1.2]} />
      <Wheel ref={leftWheelBR} position={[-1.1, -0.2, -1.2]} />
      <Wheel position={[1.1, -0.2, -1.2]} />

      {/* Cockpit glow */}
      <pointLight position={[0, 1, 0]} intensity={0.6} distance={10} color={glowColor} />
    </group>
  );
}

import { forwardRef } from "react";

const Wheel = forwardRef<THREE.Mesh, { position: [number, number, number] }>(
  function Wheel({ position }, ref) {
    return (
      <mesh ref={ref} position={position} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.35, 0.35, 0.28, 12]} />
        <meshStandardMaterial color="#111118" emissive="#1a1a33" emissiveIntensity={0.2} roughness={0.8} metalness={0.3} />
      </mesh>
    );
  }
);
