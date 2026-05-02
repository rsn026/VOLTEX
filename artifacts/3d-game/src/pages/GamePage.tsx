import { useState, useCallback, useEffect, useRef } from "react";
import GameScene from "@/components/game/GameScene";
import HUD from "@/components/game/HUD";
import type { HudState } from "@/components/game/Car";
import { formatTime, saveToLeaderboard } from "@/lib/trackData";
import type { MapConfig } from "@/lib/maps";
import type { MultiplayerPlayer, UseMultiplayerReturn } from "@/lib/useMultiplayer";

interface GamePageProps {
  map: MapConfig;
  onMenu: () => void;
  multiplayer?: UseMultiplayerReturn;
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

export default function GamePage({ map, onMenu, multiplayer }: GamePageProps) {
  const [status, setStatus] = useState<GameStatus>("countdown");
  const [countdown, setCountdown] = useState(3);
  const [hudState, setHudState] = useState<HudState>(DEFAULT_HUD);
  const [finalTime, setFinalTime] = useState(0);
  const [playerName, setPlayerName] = useState(multiplayer?.state.playerName ?? "");
  const [nameSaved, setNameSaved] = useState(false);
  const isRacingRef = useRef(false);
  const finishedSentRef = useRef(false);

  const mpState = multiplayer?.state;
  const isMultiplayer = !!mpState?.roomCode;

  // For multiplayer, use remote players minus our own
  const remotePlayers: MultiplayerPlayer[] = isMultiplayer
    ? (mpState?.players ?? []).filter((p) => p.id !== mpState?.playerId)
    : [];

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

  const handleFinish = useCallback(
    (time: number) => {
      setFinalTime(time);
      setStatus("finished");
      isRacingRef.current = false;
      if (isMultiplayer && !finishedSentRef.current) {
        finishedSentRef.current = true;
        multiplayer?.sendFinished(time);
      }
    },
    [isMultiplayer, multiplayer]
  );

  const handlePositionUpdate = useCallback(
    (x: number, y: number, z: number, rotY: number, lap: number) => {
      if (isMultiplayer && isRacingRef.current) {
        multiplayer?.sendPlayerState(x, y, z, rotY, lap);
      }
    },
    [isMultiplayer, multiplayer]
  );

  const handleSaveName = () => {
    const name = playerName.trim() || "Anonymous";
    saveToLeaderboard({
      name,
      time: finalTime,
      date: new Date().toLocaleDateString(),
      mapId: map.id,
    });
    setNameSaved(true);
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-background">
      <GameScene
        isRacing={status === "racing"}
        onHudUpdate={handleHudUpdate}
        onFinish={handleFinish}
        remotePlayers={remotePlayers}
        onPositionUpdate={handlePositionUpdate}
        multiplayerMode={isMultiplayer}
      />

      {status === "racing" && <HUD state={hudState} />}

      {/* Multiplayer mini-standings */}
      {status === "racing" && isMultiplayer && (
        <div
          className="absolute top-4 right-4 flex flex-col gap-1 pointer-events-none"
          style={{ zIndex: 10 }}
        >
          {[
            ...(mpState?.players ?? []).map((p) => ({
              name: p.name,
              lap: p.lap,
              color: p.color,
              isMe: p.id === mpState?.playerId,
            })),
          ]
            .sort((a, b) => b.lap - a.lap)
            .map((p, i) => (
              <div
                key={p.name}
                className="flex items-center gap-2 px-2 py-1 font-mono text-xs"
                style={{
                  background: "hsl(234 25% 8% / 0.85)",
                  border: `1px solid ${p.color}44`,
                }}
              >
                <span style={{ color: "hsl(220 15% 45%)" }}>#{i + 1}</span>
                <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
                <span style={{ color: p.isMe ? p.color : "hsl(210 20% 70%)" }}>
                  {p.name}
                </span>
                <span style={{ color: "hsl(220 15% 40%)" }}>L{p.lap}</span>
              </div>
            ))}
        </div>
      )}

      {/* Countdown overlay */}
      {status === "countdown" && (
        <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
          <div className="flex flex-col items-center gap-4">
            <p
              className="font-mono text-sm tracking-widest uppercase"
              style={{ color: `${map.accentColor}bb` }}
            >
              GET READY — {map.name}
              {isMultiplayer && ` · ${(mpState?.players ?? []).length} players`}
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
                    : map.accentColor,
                textShadow:
                  countdown === 0 ? "0 0 40px hsl(45 100% 55%)" : `0 0 40px currentColor`,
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

      {status === "countdown" && (
        <div
          className="absolute top-6 left-1/2 -translate-x-1/2 font-mono text-sm pointer-events-none"
          style={{ color: "hsl(220 15% 35%)" }}
        >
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
              style={{ color: `${map.accentColor}bb` }}
            >
              {isMultiplayer ? "Race Complete · Waiting for others..." : `Race Complete — ${map.name}`}
            </p>
            <h2
              className="font-black font-mono text-5xl tracking-wider"
              style={{ color: "hsl(45 100% 55%)", textShadow: "0 0 30px hsl(45 100% 55%)" }}
            >
              FINISH!
            </h2>

            <div
              className="flex flex-col items-center gap-1 px-8 py-4 w-full"
              style={{ background: "hsl(234 25% 10%)", border: `1px solid ${map.accentColor}55` }}
            >
              <span className="font-mono text-xs tracking-widest" style={{ color: "hsl(220 15% 45%)" }}>
                YOUR TIME
              </span>
              <span
                className="font-mono font-black text-4xl tabular-nums"
                style={{ color: map.accentColor, textShadow: `0 0 15px ${map.accentColor}` }}
              >
                {formatTime(finalTime)}
              </span>
            </div>

            {/* Multiplayer results */}
            {isMultiplayer && (mpState?.finishResults ?? []).length > 0 && (
              <div className="flex flex-col gap-2 w-full">
                {(mpState?.finishResults ?? []).map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center gap-3 px-3 py-2"
                    style={{ background: "hsl(234 25% 10%)", border: `1px solid ${r.color}33` }}
                  >
                    <span className="font-mono font-bold text-sm w-6" style={{ color: r.place === 1 ? "hsl(45 100% 55%)" : "hsl(220 15% 50%)" }}>
                      #{r.place}
                    </span>
                    <div className="w-2 h-2 rounded-full" style={{ background: r.color }} />
                    <span className="font-mono text-sm flex-1" style={{ color: "hsl(210 20% 80%)" }}>
                      {r.name}{r.id === mpState?.playerId ? " (you)" : ""}
                    </span>
                    <span className="font-mono text-sm tabular-nums" style={{ color: r.color }}>
                      {formatTime(r.time)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Save score (solo only) */}
            {!isMultiplayer && !nameSaved && (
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
                    border: `1px solid ${map.accentColor}44`,
                    color: "hsl(210 20% 90%)",
                  }}
                  autoFocus
                />
                <button
                  onClick={handleSaveName}
                  className="w-full py-3 font-mono font-bold tracking-widest uppercase transition-all hover:scale-105 active:scale-95"
                  style={{
                    background: map.accentColor,
                    color: "hsl(234 25% 7%)",
                    clipPath: "polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)",
                  }}
                >
                  SAVE SCORE
                </button>
              </div>
            )}
            {!isMultiplayer && nameSaved && (
              <div className="font-mono text-sm text-center" style={{ color: "hsl(120 60% 55%)" }}>
                Score saved!
              </div>
            )}

            <div className="flex gap-3 w-full">
              <button
                onClick={onMenu}
                className="flex-1 py-3 font-mono font-bold text-sm tracking-widest uppercase transition-all hover:scale-105 active:scale-95"
                style={{
                  background: "transparent",
                  color: map.accentColor,
                  border: `1px solid ${map.accentColor}55`,
                  clipPath: "polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)",
                }}
              >
                MENU
              </button>
              {!isMultiplayer && (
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
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
