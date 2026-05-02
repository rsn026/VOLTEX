import { useState, useCallback, useRef, useEffect } from "react";
import GameScene from "@/components/game/GameScene";
import type { HudState } from "@/components/game/Car";
import { formatTime, TOTAL_LAPS } from "@/lib/trackData";

interface MultiplayerPageProps {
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

export default function MultiplayerPage({ onMenu }: MultiplayerPageProps) {
  const [status, setStatus] = useState<GameStatus>("countdown");
  const [countdown, setCountdown] = useState(3);
  const [winner, setWinner] = useState<number | null>(null);
  const [p1State, setP1State] = useState<HudState>(DEFAULT_HUD);
  const [p2State, setP2State] = useState<HudState>(DEFAULT_HUD);
  const winnerDecided = useRef(false);

  useEffect(() => {
    if (status !== "countdown") return;
    if (countdown > 0) {
      const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
      return () => clearTimeout(t);
    } else {
      const t = setTimeout(() => setStatus("racing"), 600);
      return () => clearTimeout(t);
    }
  }, [status, countdown]);

  const makeFinishHandler = useCallback(
    (player: number) => () => {
      if (!winnerDecided.current) {
        winnerDecided.current = true;
        setWinner(player);
        setStatus("finished");
      }
    },
    []
  );

  return (
    <div className="relative w-full h-full flex overflow-hidden bg-background">
      {/* ── Player 1 – left half ── */}
      <div className="relative h-full" style={{ flex: 1 }}>
        <GameScene
          isRacing={status === "racing"}
          onHudUpdate={setP1State}
          onFinish={makeFinishHandler(1)}
          controlScheme="wasd"
          showBots={false}
        />
        <PlayerHUD state={p1State} player={1} color="#00ffff" keys="WASD" />
      </div>

      {/* ── Divider ── */}
      <div
        className="z-20"
        style={{
          width: 2,
          background: "hsl(185 90% 55%)",
          boxShadow: "0 0 10px hsl(185 90% 55%)",
          flexShrink: 0,
        }}
      />

      {/* ── Player 2 – right half ── */}
      <div className="relative h-full" style={{ flex: 1 }}>
        <GameScene
          isRacing={status === "racing"}
          onHudUpdate={setP2State}
          onFinish={makeFinishHandler(2)}
          controlScheme="arrows"
          showBots={false}
        />
        <PlayerHUD state={p2State} player={2} color="#ff00ff" keys="ARROW KEYS" />
      </div>

      {/* ── Countdown overlay (spans full width) ── */}
      {status === "countdown" && (
        <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
          <div className="flex flex-col items-center gap-3">
            <p
              className="font-mono text-sm tracking-[0.4em] uppercase"
              style={{ color: "hsl(185 90% 55% / 0.7)" }}
            >
              GET READY
            </p>
            <div
              key={countdown}
              className="font-black font-mono"
              style={{
                fontSize: "8rem",
                lineHeight: 1,
                color: countdown === 0 ? "hsl(45 100% 55%)" : "hsl(185 90% 55%)",
                textShadow: "0 0 40px currentColor",
                animation: "mpCountdown 0.5s ease-out forwards",
              }}
            >
              {countdown === 0 ? "GO!" : countdown}
            </div>
            <div
              className="flex gap-12 font-mono text-xs mt-2"
              style={{ color: "hsl(220 15% 40%)" }}
            >
              <span>P1 — WASD</span>
              <span>P2 — ARROW KEYS</span>
            </div>
          </div>
          <style>{`
            @keyframes mpCountdown {
              0%   { transform: scale(1.5); opacity: 0.4; }
              100% { transform: scale(1);   opacity: 1; }
            }
          `}</style>
        </div>
      )}

      {/* ── Winner overlay ── */}
      {status === "finished" && winner !== null && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center"
          style={{ background: "hsl(234 25% 5% / 0.88)", backdropFilter: "blur(8px)" }}
        >
          <div className="flex flex-col items-center gap-6">
            <p
              className="font-mono text-sm tracking-[0.4em] uppercase"
              style={{ color: "hsl(185 90% 55% / 0.7)" }}
            >
              RACE OVER
            </p>

            <h2
              className="font-black font-mono text-6xl tracking-wider"
              style={{
                color: winner === 1 ? "#00ffff" : "#ff00ff",
                textShadow: `0 0 40px ${winner === 1 ? "#00ffff" : "#ff00ff"}`,
              }}
            >
              PLAYER {winner} WINS!
            </h2>

            {/* Times */}
            <div className="flex gap-4">
              {[
                { label: "P1 TIME", time: p1State.time, color: "#00ffff" },
                { label: "P2 TIME", time: p2State.time, color: "#ff00ff" },
              ].map(({ label, time, color }) => (
                <div
                  key={label}
                  className="font-mono text-sm text-center px-8 py-3"
                  style={{
                    background: "hsl(234 25% 10%)",
                    border: "1px solid hsl(230 25% 20%)",
                  }}
                >
                  <div style={{ color: "hsl(220 15% 45%)" }}>{label}</div>
                  <div className="text-xl font-bold tabular-nums mt-1" style={{ color }}>
                    {formatTime(time)}
                  </div>
                </div>
              ))}
            </div>

            {/* Buttons */}
            <div className="flex gap-3 mt-2">
              <button
                onClick={onMenu}
                className="px-10 py-3 font-mono font-bold tracking-widest uppercase transition-all hover:scale-105 active:scale-95"
                style={{
                  border: "1px solid hsl(185 90% 55% / 0.4)",
                  color: "hsl(185 90% 55%)",
                }}
              >
                MENU
              </button>
              <button
                onClick={() => window.location.reload()}
                className="px-10 py-3 font-mono font-bold tracking-widest uppercase transition-all hover:scale-105 active:scale-95"
                style={{
                  background: "hsl(185 90% 55%)",
                  color: "hsl(234 25% 7%)",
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

/* ── Compact per-player HUD (fits in 50% width) ── */
interface PlayerHUDProps {
  state: HudState;
  player: number;
  color: string;
  keys: string;
}

function PlayerHUD({ state, player, color, keys }: PlayerHUDProps) {
  const speedKmh = Math.round(state.speed);

  return (
    <div className="absolute inset-0 pointer-events-none z-10 font-mono">
      {/* Player label – top centre */}
      <div
        className="absolute top-3 left-1/2 -translate-x-1/2 text-xs font-bold tracking-widest px-3 py-1"
        style={{
          background: "hsl(234 25% 7% / 0.85)",
          border: `1px solid ${color}55`,
          color,
        }}
      >
        P{player} · {keys}
      </div>

      {/* Lap – top left */}
      <div className="absolute top-3 left-3">
        <div className="text-xs tracking-widest" style={{ color: "hsl(220 15% 45%)" }}>
          LAP
        </div>
        <div className="text-2xl font-black leading-none" style={{ color: "hsl(210 20% 90%)" }}>
          {Math.min(state.lap, TOTAL_LAPS)}
          <span className="text-sm" style={{ color: "hsl(220 15% 40%)" }}>
            /{TOTAL_LAPS}
          </span>
        </div>
      </div>

      {/* Time – top right */}
      <div className="absolute top-3 right-3 text-right">
        <div className="text-xs tracking-widest" style={{ color: "hsl(220 15% 45%)" }}>
          TIME
        </div>
        <div className="text-sm font-bold tabular-nums" style={{ color }}>
          {formatTime(state.time)}
        </div>
      </div>

      {/* Speed – bottom centre */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 text-center">
        <div
          className="text-4xl font-black tabular-nums leading-none"
          style={{ color, textShadow: `0 0 12px ${color}` }}
        >
          {speedKmh}
        </div>
        <div className="text-xs tracking-widest mt-0.5" style={{ color: `${color}88` }}>
          KM/H
        </div>
      </div>

      {/* Boost badge */}
      {state.boostActive && (
        <div
          className="absolute bottom-5 right-3 text-xs font-black tracking-widest boost-active"
          style={{ color: "hsl(40 100% 55%)" }}
        >
          BOOST!
        </div>
      )}

      {/* Speed bar */}
      <div className="absolute bottom-0 left-0 right-0 h-1" style={{ background: "hsl(234 25% 10%)" }}>
        <div
          className="h-full"
          style={{
            width: `${Math.min(100, (speedKmh / 120) * 100)}%`,
            background: state.boostActive ? "hsl(40 100% 55%)" : color,
            boxShadow: `0 0 6px ${color}`,
            transition: "width 0.1s",
          }}
        />
      </div>
    </div>
  );
}
