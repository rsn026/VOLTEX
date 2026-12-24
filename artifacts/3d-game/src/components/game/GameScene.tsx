import { useRef, Suspense, useEffect, useState } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { KeyboardControls } from "@react-three/drei";
import { Controls } from "./Car";
import { loadSettings, subscribeSettings, type KeyBindings } from "@/lib/settings";
import Car from "./Car";
import Track from "./Track";
import BoostPads from "./BoostPads";
import BoostFX from "./BoostFX";
import Environment from "./Environment";
import AiBots, { type AiDifficulty } from "./AiBots";
import RemotePlayer from "./RemotePlayer";
import type { HudState, CarStats } from "./Car";
import type { MultiplayerPlayer } from "@/lib/useMultiplayer";
import { getActiveMap, BOOST_ENERGY_MAX } from "@/lib/trackData";

// Bindings are exclusive: each action uses ONLY the user's configured key.
// This keeps the settings page's duplicate detection truthful — there are no
// hidden fallback keys that could silently override a custom binding.
function buildKeyMap(k: KeyBindings) {
  return [
    { name: Controls.forward, keys: [k.forward] },
    { name: Controls.back, keys: [k.back] },
    { name: Controls.left, keys: [k.left] },
    { name: Controls.right, keys: [k.right] },
    { name: Controls.boost, keys: [k.boost] },
  ];
}

interface GameSceneProps {
  isRacing: boolean;
  onHudUpdate: (state: HudState) => void;
  onFinish: (time: number) => void;
  remotePlayers?: MultiplayerPlayer[];
  onPositionUpdate?: (x: number, y: number, z: number, rotY: number, lap: number) => void;
  multiplayerMode?: boolean;
  onBotUpdate?: (index: number, lap: number, boostActive: boolean) => void;
  aiDifficulty?: AiDifficulty;
  championshipLevel?: number;
  carStats?: CarStats;
  bodyColor?: string;
  glowColor?: string;
}

export default function GameScene({
  isRacing,
  onHudUpdate,
  onFinish,
  remotePlayers = [],
  onPositionUpdate,
  multiplayerMode = false,
  onBotUpdate,
  aiDifficulty = "MEDIUM",
  championshipLevel,
  carStats,
  bodyColor,
  glowColor,
}: GameSceneProps) {
  const map = getActiveMap();
  const startPos = map.startPosition;

  const [keyBindings, setKeyBindings] = useState<KeyBindings>(() => loadSettings().keys);
  useEffect(() => subscribeSettings((s) => setKeyBindings(s.keys)), []);
  const keyMap = buildKeyMap(keyBindings);
  // Force KeyboardControls to remount when bindings change so drei rebuilds
  // its internal key→action lookup table.
  const keyMapKey = `${keyBindings.left}|${keyBindings.right}|${keyBindings.forward}|${keyBindings.back}|${keyBindings.boost}`;

  const carPositionRef = useRef(new THREE.Vector3(startPos.x, startPos.y, startPos.z));
  const boostActiveRef = useRef(false);
  const boostEnergyRef = useRef(BOOST_ENERGY_MAX);
  const carRotationYRef = useRef(0);

  return (
    <KeyboardControls key={keyMapKey} map={keyMap}>
      <Canvas
        className="game-canvas"
        camera={{
          position: [startPos.x, 8, startPos.z + 16],
          fov: 65,
          near: 0.5,
          far: 2500,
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
          <BoostPads boostEnergyRef={boostEnergyRef} carPosition={carPositionRef} />
          {!multiplayerMode && (
            <AiBots
              isRacing={isRacing}
              onUpdate={onBotUpdate}
              difficulty={aiDifficulty}
              level={championshipLevel}
              playerPositionRef={carPositionRef}
            />
          )}
          <Car
            isRacing={isRacing}
            onHudUpdate={onHudUpdate}
            onFinish={onFinish}
            carPositionRef={carPositionRef}
            boostActiveRef={boostActiveRef}
            boostEnergyRef={boostEnergyRef}
            carRotationYRef={carRotationYRef}
            onPositionUpdate={onPositionUpdate}
            carStats={carStats}
            bodyColor={bodyColor}
            glowColor={glowColor}
          />
          <BoostFX
            carPositionRef={carPositionRef}
            boostActiveRef={boostActiveRef}
            carRotationYRef={carRotationYRef}
          />
          {remotePlayers.map((rp) => (
            <RemotePlayer key={rp.id} {...rp} />
          ))}
        </Suspense>
      </Canvas>
    </KeyboardControls>
  );
}
