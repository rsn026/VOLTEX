import { useRef, Suspense } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { KeyboardControls } from "@react-three/drei";
import { Controls } from "./Car";
import Car from "./Car";
import Track from "./Track";
import BoostPads from "./BoostPads";
import Environment from "./Environment";
import AiBots from "./AiBots";
import type { HudState } from "./Car";

const KEY_MAP = [
  { name: Controls.forward, keys: ["ArrowUp", "KeyW"] },
  { name: Controls.back, keys: ["ArrowDown", "KeyS"] },
  { name: Controls.left, keys: ["ArrowLeft", "KeyA"] },
  { name: Controls.right, keys: ["ArrowRight", "KeyD"] },
];

interface GameSceneProps {
  isRacing: boolean;
  onHudUpdate: (state: HudState) => void;
  onFinish: (time: number) => void;
}

export default function GameScene({ isRacing, onHudUpdate, onFinish }: GameSceneProps) {
  const carPositionRef = useRef(new THREE.Vector3(70, 0.5, 0));
  const boostActiveRef = useRef(false);

  const handleBoost = () => {
    boostActiveRef.current = true;
  };

  return (
    <KeyboardControls map={KEY_MAP}>
      <Canvas
        className="game-canvas"
        camera={{
          position: [70, 8, 16],
          fov: 65,
          near: 0.1,
          far: 800,
        }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 0.9,
        }}
        shadows={false}
      >
        <Suspense fallback={null}>
          <Environment />
          <Track />
          <BoostPads
            onBoost={handleBoost}
            carPosition={carPositionRef}
          />
          <AiBots />
          <Car
            isRacing={isRacing}
            onHudUpdate={onHudUpdate}
            onFinish={onFinish}
            carPositionRef={carPositionRef}
            boostActiveRef={boostActiveRef}
          />
        </Suspense>
      </Canvas>
    </KeyboardControls>
  );
}
