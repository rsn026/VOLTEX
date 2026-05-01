import { useState, useCallback, useEffect, useRef } from "react";
import GameScene from "@/components/game/GameScene";
import HUD from "@/components/game/HUD";
import type { HudState } from "@/components/game/Car";
import { formatTime, saveToLeaderboard } from "@/lib/trackData";

interface GamePageProps {
  onMenu: () => void;
}

type GameStatus = "countdown" | "racing" | "finished";

const DEFAULT_HUD: HudState = {
  speed: 0,
  lap: 1,
  time: 0,
  boostActive: false,
  boostTimer: 0,
  finished: false,
  finalTime: 0,
};

export default function GamePage({ onMenu }: GamePageProps) {
  const [status, setStatus] = useState<GameStatus>("countdown");
  const [countdown, setCountdown] = useState(3);
  const [hudState, setHudState] = useState<HudState>(DEFAULT_HUD);
  const [finalTime, setFinalTime] = useState(0);
  const [playerName, setPlayerName] = useState("");
  const [nameSaved, setNameSaved] = useState(false);
  const isRacingRef = useRef(false);

  // Countdown sequence
  useEffect(() => {
    if (status !== "countdown") return;

    if (countdown > 0) {
      const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
      return () => clearTimeout(t);
    } else {
      const t = setTimeout(() => {
        setStatus("racing");
        isRacingRef.current = true;
      }, 600);
      return () => clearTimeout(t);
    }
  }, [status, countdown]);

  const handleHudUpdate = useCallback((state: HudState) => {
    setHudState(state);
  }, []);

  const handleFinish = useCallback((time: number) => {
    setFinalTime(time);
    setStatus("finished");
    isRacingRef.current = false;
  }, []);

  const handleSaveName = () => {
    const name = playerName.trim() || "Anonymous";
    saveToLeaderboard({
      name,
      time: finalTime,
      date: new Date().toLocaleDateString(),
    });
    setNameSaved(true);
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-background">
      {/* 3D Scene */}
      <GameScene
        isRacing={status === "racing"}
        onHudUpdate={handleHudUpdate}
        onFinish={handleFinish}
      />

      {/* HUD overlay - only shown when racing */}
      {status === "racing" && <HUD state={hudState} />}

      {/* Countdown overlay */}
      {status === "countdown" && (
        <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
          <div className="flex flex-col items-center gap-4">
            <p
              className="font-mono text-sm tracking-widest uppercase"
              style={{ color: "hsl(185 90% 55% / 0.7)" }}
            >
              GET READY
            </p>
            <div
              key={countdown}
              className="font-black font-mono tabular-nums"
              style={{
                fontSize: countdown === 0 ? "5rem" : "9rem",
                color:
                  countdown === 0
                    ? "hsl(45 100% 55%)"
                    : countdown === 1
                    ? "hsl(0 80% 60%)"
                    : "hsl(185 90% 55%)",
                textShadow:
                  countdown === 0
                    ? "0 0 40px hsl(45 100% 55%)"
                    : `0 0 40px currentColor`,
                animation: "countdownPop 0.5s ease-out forwards",
              }}
            >
              {countdown === 0 ? "GO!" : countdown}
            </div>
          </div>
          <style>{`
            @keyframes countdownPop {
              0% { transform: scale(1.4); opacity: 0.5; }
              50% { transform: scale(1.05); opacity: 1; }
              100% { transform: scale(1); opacity: 1; }
            }
          `}</style>
        </div>
      )}

      {/* Race HUD time + lap even during countdown */}
      {status === "countdown" && (
        <div className="absolute top-6 left-1/2 -translate-x-1/2 font-mono text-sm pointer-events-none"
          style={{ color: "hsl(220 15% 35%)" }}>
          LAP 1 / 3
        </div>
      )}

      {/* Finished overlay */}
      {status === "finished" && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center"
          style={{ background: "hsl(234 25% 5% / 0.85)", backdropFilter: "blur(6px)" }}
        >
          <div className="flex flex-col items-center gap-6 max-w-sm w-full px-6">
            <p
              className="font-mono text-sm tracking-[0.4em] uppercase"
              style={{ color: "hsl(185 90% 55% / 0.7)" }}
            >
              Race Complete
            </p>
            <h2
              className="font-black font-mono text-5xl tracking-wider"
              style={{
                color: "hsl(45 100% 55%)",
                textShadow: "0 0 30px hsl(45 100% 55%)",
              }}
            >
              FINISH!
            </h2>

            {/* Final time */}
            <div
              className="flex flex-col items-center gap-1 px-8 py-4 w-full"
              style={{
                background: "hsl(234 25% 10%)",
                border: "1px solid hsl(185 90% 55% / 0.3)",
              }}
            >
              <span className="font-mono text-xs tracking-widest" style={{ color: "hsl(220 15% 45%)" }}>
                FINAL TIME
              </span>
              <span
                className="font-mono font-black text-4xl tabular-nums"
                style={{
                  color: "hsl(185 90% 55%)",
                  textShadow: "0 0 15px hsl(185 90% 55%)",
                }}
              >
                {formatTime(finalTime)}
              </span>
            </div>

            {/* Save score */}
            {!nameSaved ? (
              <div className="flex flex-col gap-3 w-full">
                <input
                  type="text"
                  placeholder="Enter your name"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSaveName()}
                  maxLength={20}
                  className="w-full px-4 py-3 font-mono text-base outline-none"
                  style={{
                    background: "hsl(234 25% 12%)",
                    border: "1px solid hsl(185 90% 55% / 0.3)",
                    color: "hsl(210 20% 90%)",
                  }}
                  autoFocus
                />
                <button
                  onClick={handleSaveName}
                  className="w-full py-3 font-mono font-bold tracking-widest uppercase transition-all hover:scale-105 active:scale-95"
                  style={{
                    background: "hsl(185 90% 55%)",
                    color: "hsl(234 25% 7%)",
                    clipPath: "polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)",
                  }}
                >
                  SAVE SCORE
                </button>
              </div>
            ) : (
              <div
                className="font-mono text-sm text-center"
                style={{ color: "hsl(120 60% 55%)" }}
              >
                Score saved!
              </div>
            )}

            {/* Action buttons */}
            <div className="flex gap-3 w-full">
              <button
                onClick={onMenu}
                className="flex-1 py-3 font-mono font-bold text-sm tracking-widest uppercase transition-all hover:scale-105 active:scale-95"
                style={{
                  background: "transparent",
                  color: "hsl(185 90% 55%)",
                  border: "1px solid hsl(185 90% 55% / 0.4)",
                  clipPath: "polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)",
                }}
              >
                MENU
              </button>
              <button
                onClick={() => window.location.reload()}
                className="flex-1 py-3 font-mono font-bold text-sm tracking-widest uppercase transition-all hover:scale-105 active:scale-95"
                style={{
                  background: "hsl(270 60% 60%)",
                  color: "hsl(210 20% 95%)",
                  clipPath: "polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)",
                }}
              >
                RACE AGAIN
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
