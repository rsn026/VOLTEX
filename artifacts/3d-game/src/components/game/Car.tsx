import { useRef, useCallback } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useKeyboardControls } from "@react-three/drei";
import {
  getStartPosition,
  getStartDirection,
  findNearestSegment,
  getDistanceFromTrackCenter,
  CAR_MAX_SPEED,
  CAR_BOOST_MAX_SPEED,
  CAR_ACCELERATION,
  CAR_BRAKE,
  CAR_FRICTION,
  CAR_TURN_SPEED,
  TOTAL_LAPS,
  TRACK_SEGMENTS,
  TRACK_WIDTH,
  BOOST_ENERGY_MAX,
  BOOST_ENERGY_DRAIN,
  BOOST_ENERGY_RECHARGE,
} from "@/lib/trackData";

// Pre-allocated vectors — reused every frame to avoid GC pressure
const _yAxis = new THREE.Vector3(0, 1, 0);
const _camOffset = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _lookAt = new THREE.Vector3();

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
  finished: boolean;
  finalTime: number;
}

interface CarProps {
  isRacing: boolean;
  onHudUpdate: (state: HudState) => void;
  onFinish: (time: number) => void;
  carPositionRef: React.MutableRefObject<THREE.Vector3>;
  boostActiveRef: React.MutableRefObject<boolean>;
  onPositionUpdate?: (x: number, y: number, z: number, rotY: number, lap: number) => void;
}

export default function Car({
  isRacing,
  onHudUpdate,
  onFinish,
  carPositionRef,
  boostActiveRef,
  onPositionUpdate,
}: CarProps) {
  const carRef = useRef<THREE.Group>(null!);
  const bodyRef = useRef<THREE.Mesh>(null!);
  const leftWheelFR = useRef<THREE.Mesh>(null!);
  const leftWheelBR = useRef<THREE.Mesh>(null!);
  const exhaustLeftRef = useRef<THREE.Mesh>(null!);
  const exhaustRightRef = useRef<THREE.Mesh>(null!);
  const exhaustLightRef = useRef<THREE.PointLight>(null!);

  const position = useRef(getStartPosition());
  const direction = useRef(getStartDirection());
  const speed = useRef(0);
  const boostTimer = useRef(0);
  const boostEnergy = useRef(BOOST_ENERGY_MAX);
  const raceTime = useRef(0);
  const lapRef = useRef(1);
  const finishedRef = useRef(false);
  const prevSegment = useRef(0);
  const hasPassedMidpoint = useRef(false);
  const hudUpdateTimer = useRef(0);
  const tiltRef = useRef(0);
  const engineVibration = useRef(0);

  const [, getState] = useKeyboardControls<Controls>();

  const activateBoost = useCallback(() => {
    boostTimer.current = 3.5;
    boostActiveRef.current = true;
    boostEnergy.current = BOOST_ENERGY_MAX;
  }, [boostActiveRef]);

  // Expose activateBoost via ref for BoostPads
  (carRef as any).activateBoost = activateBoost;

  useFrame((state, delta) => {
    if (!isRacing || finishedRef.current) {
      updateCamera(state, delta);
      return;
    }

    const controls = getState();
    const dt = Math.min(delta, 0.05);

    // Update race time
    raceTime.current += dt * 1000;

    // Manual boost: Shift key drains energy while held
    const wantsBoost = controls.boost && boostEnergy.current > 0;

    if (wantsBoost) {
      boostActiveRef.current = true;
      boostTimer.current = 0.15; // keep alive while held
      boostEnergy.current = Math.max(0, boostEnergy.current - BOOST_ENERGY_DRAIN * dt);
      if (boostEnergy.current === 0) {
        boostActiveRef.current = false;
      }
    } else {
      // Recharge energy when not manually boosting
      if (!boostActiveRef.current || boostTimer.current <= 0) {
        boostEnergy.current = Math.min(
          BOOST_ENERGY_MAX,
          boostEnergy.current + BOOST_ENERGY_RECHARGE * dt
        );
      }
    }

    // Decay boost timer (handles pad boosts)
    if (boostTimer.current > 0) {
      boostTimer.current -= dt;
      if (boostTimer.current <= 0) {
        boostTimer.current = 0;
        if (!wantsBoost) {
          boostActiveRef.current = false;
        }
      }
    }

    const isBoost = boostActiveRef.current;
    const maxSpeed = isBoost ? CAR_BOOST_MAX_SPEED : CAR_MAX_SPEED;

    // Check off-track penalty
    const distFromCenter = getDistanceFromTrackCenter(position.current);
    const isOffTrack = distFromCenter > TRACK_WIDTH / 2 + 2;
    const offTrackMultiplier = isOffTrack ? 0.55 : 1;

    // Acceleration / braking
    if (controls.forward) {
      speed.current = Math.min(
        speed.current + CAR_ACCELERATION * dt * offTrackMultiplier,
        maxSpeed * offTrackMultiplier
      );
    } else if (controls.back) {
      speed.current = Math.max(
        speed.current - CAR_BRAKE * dt,
        -CAR_MAX_SPEED * 0.4
      );
    } else {
      const friction = isOffTrack ? CAR_FRICTION * 2 : CAR_FRICTION;
      if (Math.abs(speed.current) < friction * dt) {
        speed.current = 0;
      } else {
        speed.current -= Math.sign(speed.current) * friction * dt;
      }
    }

    // Steering
    if (Math.abs(speed.current) > 0.5) {
      const turnFactor = Math.min(1, Math.abs(speed.current) / 10);
      const actualTurnSpeed = CAR_TURN_SPEED * turnFactor;
      if (controls.left) {
        direction.current.applyAxisAngle(_yAxis, actualTurnSpeed * dt * Math.sign(speed.current));
      }
      if (controls.right) {
        direction.current.applyAxisAngle(_yAxis, -actualTurnSpeed * dt * Math.sign(speed.current));
      }
    }
    direction.current.normalize();

    // Move
    position.current.x += direction.current.x * speed.current * dt;
    position.current.z += direction.current.z * speed.current * dt;
    position.current.y = 0.5;

    // Sync shared ref
    carPositionRef.current.copy(position.current);

    // Car tilt based on steering
    const isTurning = controls.left || controls.right;
    const tiltTarget = isTurning
      ? (controls.right ? -0.08 : 0.08) * Math.sign(speed.current)
      : 0;
    tiltRef.current = THREE.MathUtils.lerp(tiltRef.current, tiltTarget, dt * 5);

    // Engine vibration
    engineVibration.current =
      Math.abs(speed.current) > 2
        ? Math.sin(Date.now() * 0.08) * 0.008 * (Math.abs(speed.current) / maxSpeed)
        : 0;

    // Update car mesh
    if (carRef.current) {
      carRef.current.position.copy(position.current);
      carRef.current.rotation.y = Math.atan2(direction.current.x, direction.current.z);
      carRef.current.rotation.z = tiltRef.current;
      carRef.current.position.y = 0.5 + engineVibration.current;
    }

    // Wheel spin
    const wheelRotDelta = (speed.current / 2) * dt * 10;
    if (leftWheelFR.current) leftWheelFR.current.rotation.x += wheelRotDelta;
    if (leftWheelBR.current) leftWheelBR.current.rotation.x += wheelRotDelta;

    // Body emissive glow
    if (bodyRef.current) {
      (bodyRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = isBoost
        ? 0.8 + Math.sin(Date.now() * 0.01) * 0.3
        : 0.15;
    }

    // Exhaust flame effect
    const exhaustIntensity = isBoost
      ? 3 + Math.sin(Date.now() * 0.02) * 1.5
      : Math.abs(speed.current) > 2
      ? 1 + Math.sin(Date.now() * 0.01) * 0.5
      : 0.3;

    const exhaustColor = isBoost ? "#ff6600" : "#ff4400";
    if (exhaustLeftRef.current) {
      (exhaustLeftRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = exhaustIntensity;
      (exhaustLeftRef.current.material as THREE.MeshStandardMaterial).emissive.set(exhaustColor);
      const exhaustScale = isBoost ? 1 + Math.sin(Date.now() * 0.03) * 0.4 : 1;
      exhaustLeftRef.current.scale.z = exhaustScale;
    }
    if (exhaustRightRef.current) {
      (exhaustRightRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = exhaustIntensity;
      (exhaustRightRef.current.material as THREE.MeshStandardMaterial).emissive.set(exhaustColor);
      const exhaustScale = isBoost ? 1 + Math.sin(Date.now() * 0.03) * 0.4 : 1;
      exhaustRightRef.current.scale.z = exhaustScale;
    }
    if (exhaustLightRef.current) {
      exhaustLightRef.current.intensity = isBoost ? 4 + Math.sin(Date.now() * 0.02) * 2 : 1;
      exhaustLightRef.current.color.set(isBoost ? "#ff6600" : "#ff4400");
    }

    // Lap detection
    checkLap();

    // Camera
    updateCamera(state, delta);

    // HUD update at ~20fps
    hudUpdateTimer.current += dt;
    if (hudUpdateTimer.current > 0.05) {
      hudUpdateTimer.current = 0;
      onHudUpdate({
        speed: Math.abs(speed.current) * 3.6,
        lap: lapRef.current,
        time: raceTime.current,
        boostActive: boostActiveRef.current,
        boostTimer: boostTimer.current,
        boostEnergy: boostEnergy.current,
        finished: finishedRef.current,
        finalTime: raceTime.current,
      });
      if (onPositionUpdate && carRef.current) {
        onPositionUpdate(
          position.current.x,
          position.current.y,
          position.current.z,
          carRef.current.rotation.y,
          lapRef.current
        );
      }
    }
  });

  function checkLap() {
    const seg = findNearestSegment(position.current);
    const prevSeg = prevSegment.current;
    const midpoint = Math.floor(TRACK_SEGMENTS / 2);

    if (seg > midpoint - 10 && seg < midpoint + 10) {
      hasPassedMidpoint.current = true;
    }

    if (
      hasPassedMidpoint.current &&
      prevSeg > TRACK_SEGMENTS * 0.9 &&
      seg < TRACK_SEGMENTS * 0.1
    ) {
      hasPassedMidpoint.current = false;
      lapRef.current += 1;

      if (lapRef.current > TOTAL_LAPS) {
        lapRef.current = TOTAL_LAPS;
        finishedRef.current = true;
        onFinish(raceTime.current);
      }
    }

    prevSegment.current = seg;
  }

  function updateCamera(state: any, delta: number) {
    if (!carRef.current) return;

    _camOffset.set(0, 7, -16);
    _camOffset.applyAxisAngle(_yAxis, carRef.current.rotation.y);
    _camTargetPos.copy(carRef.current.position).add(_camOffset);

    state.camera.position.lerp(_camTargetPos, delta * 8);
    _lookAt.copy(carRef.current.position);
    _lookAt.y += 1;
    state.camera.lookAt(_lookAt);
  }

  return (
    <group ref={carRef} position={[position.current.x, 0.5, position.current.z]}>
      {/* Car body */}
      <mesh ref={bodyRef} position={[0, 0.15, 0]}>
        <boxGeometry args={[1.8, 0.5, 3.8]} />
        <meshStandardMaterial
          color="#0d0d1a"
          emissive="#00ffff"
          emissiveIntensity={0.15}
          roughness={0.3}
          metalness={0.9}
        />
      </mesh>

      {/* Cockpit */}
      <mesh position={[0, 0.55, 0.3]}>
        <boxGeometry args={[1.3, 0.4, 1.6]} />
        <meshStandardMaterial
          color="#050510"
          emissive="#0033ff"
          emissiveIntensity={0.2}
          roughness={0.2}
          metalness={0.8}
          transparent
          opacity={0.9}
        />
      </mesh>

      {/* Front wing */}
      <mesh position={[0, -0.1, 1.8]}>
        <boxGeometry args={[2.4, 0.1, 0.5]} />
        <meshStandardMaterial
          color="#111130"
          emissive="#00ffff"
          emissiveIntensity={0.5}
          metalness={0.9}
        />
      </mesh>

      {/* Rear wing */}
      <mesh position={[0, 0.5, -1.6]}>
        <boxGeometry args={[2.2, 0.1, 0.4]} />
        <meshStandardMaterial
          color="#111130"
          emissive="#ff00ff"
          emissiveIntensity={0.5}
          metalness={0.9}
        />
      </mesh>

      {/* Rear wing supports */}
      <mesh position={[-0.7, 0.25, -1.6]}>
        <boxGeometry args={[0.1, 0.5, 0.1]} />
        <meshStandardMaterial color="#222233" metalness={0.9} />
      </mesh>
      <mesh position={[0.7, 0.25, -1.6]}>
        <boxGeometry args={[0.1, 0.5, 0.1]} />
        <meshStandardMaterial color="#222233" metalness={0.9} />
      </mesh>

      {/* Side pods */}
      <mesh position={[-1.1, -0.05, 0.1]}>
        <boxGeometry args={[0.4, 0.35, 2.2]} />
        <meshStandardMaterial
          color="#0a0a20"
          emissive="#00ffff"
          emissiveIntensity={0.1}
          metalness={0.7}
        />
      </mesh>
      <mesh position={[1.1, -0.05, 0.1]}>
        <boxGeometry args={[0.4, 0.35, 2.2]} />
        <meshStandardMaterial
          color="#0a0a20"
          emissive="#00ffff"
          emissiveIntensity={0.1}
          metalness={0.7}
        />
      </mesh>

      {/* Headlights */}
      <mesh position={[-0.5, 0.1, 1.95]}>
        <boxGeometry args={[0.35, 0.18, 0.06]} />
        <meshStandardMaterial color="#ffffff" emissive="#88ddff" emissiveIntensity={3} />
      </mesh>
      <mesh position={[0.5, 0.1, 1.95]}>
        <boxGeometry args={[0.35, 0.18, 0.06]} />
        <meshStandardMaterial color="#ffffff" emissive="#88ddff" emissiveIntensity={3} />
      </mesh>

      {/* Headlight beams */}
      <spotLight
        position={[0, 0.3, 2]}
        angle={0.35}
        penumbra={0.4}
        intensity={6}
        distance={40}
        color="#aaddff"
      />

      {/* Exhaust glow — animated during boost */}
      <mesh ref={exhaustLeftRef} position={[-0.4, -0.05, -2.0]}>
        <boxGeometry args={[0.2, 0.15, 0.1]} />
        <meshStandardMaterial color="#ff4400" emissive="#ff4400" emissiveIntensity={2} />
      </mesh>
      <mesh ref={exhaustRightRef} position={[0.4, -0.05, -2.0]}>
        <boxGeometry args={[0.2, 0.15, 0.1]} />
        <meshStandardMaterial color="#ff4400" emissive="#ff4400" emissiveIntensity={2} />
      </mesh>
      <pointLight ref={exhaustLightRef} position={[0, 0, -2.1]} intensity={1} distance={8} color="#ff4400" />

      {/* Wheels - Front */}
      <Wheel ref={leftWheelFR} position={[-1.1, -0.2, 1.2]} />
      <Wheel position={[1.1, -0.2, 1.2]} />

      {/* Wheels - Rear */}
      <Wheel ref={leftWheelBR} position={[-1.1, -0.2, -1.2]} />
      <Wheel position={[1.1, -0.2, -1.2]} />

      {/* Car glow light */}
      <pointLight position={[0, 1, 0]} intensity={0.5} distance={10} color="#00ffff" />
    </group>
  );
}

import { forwardRef } from "react";

const Wheel = forwardRef<
  THREE.Mesh,
  { position: [number, number, number] }
>(function Wheel({ position }, ref) {
  return (
    <mesh ref={ref} position={position} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.35, 0.35, 0.28, 12]} />
      <meshStandardMaterial
        color="#111118"
        emissive="#1a1a33"
        emissiveIntensity={0.2}
        roughness={0.8}
        metalness={0.3}
      />
    </mesh>
  );
});
