import { useState, useCallback, useEffect, useRef } from "react";
import GameScene from "@/components/game/GameScene";
import HUD from "@/components/game/HUD";
import type { HudState } from "@/components/game/Car";
import { BOT_CONFIGS } from "@/components/game/AiBots";
import { formatTime, saveToLeaderboard, BOOST_ENERGY_MAX, TOTAL_LAPS } from "@/lib/trackData";
import type { MapConfig } from "@/lib/maps";
import type { MultiplayerPlayer, UseMultiplayerReturn } from "@/lib/useMultiplayer";
import { loadEconomy, earnCredits } from "@/lib/economy";
import { getCarById, getEffectiveStats } from "@/lib/carDefs";
import { useGameAudio } from "@/hooks/useGameAudio";

interface GamePageProps {
  map: MapConfig;
  onMenu: () => void;
  multiplayer?: UseMultiplayerReturn;
}

type GameStatus = "countdown" | "racing" | "paused" | "finished";

interface BotState {
  name: string;
  color: string;
  emissive: string;
  lap: number;
  boosting: boolean;
}

const DEFAULT_HUD: HudState = {
  speed: 0,
  lap: 1,
  time: 0,
  boostActive: false,
  boostTimer: 0,
  boostEnergy: BOOST_ENERGY_MAX,
  finished: false,
  finalTime: 0,
  isTurning: false,
  isOffTrack: false,
};

const PLACE_REWARDS: Record<number, number> = {
  1: 600,
  2: 400,
  3: 250,
  4: 100,
};

export default function GamePage({ map, onMenu, multiplayer }: GamePageProps) {
  const [status, setStatus] = useState<GameStatus>("countdown");
  const [countdown, setCountdown] = useState(3);
  const [hudState, setHudState] = useState<HudState>(DEFAULT_HUD);
  const [finalTime, setFinalTime] = useState(0);
  const [playerName, setPlayerName] = useState(multiplayer?.state.playerName ?? "");
  const [nameSaved, setNameSaved] = useState(false);
  const [earnedCredits, setEarnedCredits] = useState(0);
  const [botStates, setBotStates] = useState<BotState[]>(
    BOT_CONFIGS.map((cfg) => ({ name: cfg.name, color: cfg.color, emissive: cfg.emissive, lap: 1, boosting: false }))
  );
  const [raceKey, setRaceKey] = useState(0);

  const isRacingRef = useRef(false);
  const finishedSentRef = useRef(false);
  const botStatesRef = useRef(botStates);

  const isMultiplayerLocal = !!multiplayer?.state.roomCode;
  const canPause = !isMultiplayerLocal && (status === "racing" || status === "paused");

  const togglePause = useCallback(() => {
    setStatus((s) => {
      if (s === "racing") {
        isRacingRef.current = false;
        return "paused";
      }
      if (s === "paused") {
        isRacingRef.current = true;
        return "racing";
      }
      return s;
    });
  }, []);

  const handleRestart = useCallback(() => {
    isRacingRef.current = false;
    finishedSentRef.current = false;
    setHudState(DEFAULT_HUD);
    setFinalTime(0);
    setEarnedCredits(0);
    setNameSaved(false);
    setBotStates(
      BOT_CONFIGS.map((cfg) => ({ name: cfg.name, color: cfg.color, emissive: cfg.emissive, lap: 1, boosting: false }))
    );
    botStatesRef.current = BOT_CONFIGS.map((cfg) => ({
      name: cfg.name, color: cfg.color, emissive: cfg.emissive, lap: 1, boosting: false,
    }));
    setCountdown(3);
    setRaceKey((k) => k + 1);
    setStatus("countdown");
  }, []);

  // Keyboard: P or Escape toggles pause during gameplay
  useEffect(() => {
    if (!canPause) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "p" || e.key === "P" || e.key === "Escape") {
        e.preventDefault();
        togglePause();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [canPause, togglePause]);

  const mpState = multiplayer?.state;
  const isMultiplayer = !!mpState?.roomCode;

  const remotePlayers: MultiplayerPlayer[] = isMultiplayer
    ? (mpState?.players ?? []).filter((p) => p.id !== mpState?.playerId)
    : [];

  // Load car stats from economy
  const eco = loadEconomy();
  const selectedCar = getCarById(eco.selectedCarId);
  const carUpgrades = eco.upgrades[eco.selectedCarId] ?? { speed: 0, acceleration: 0, handling: 0 };
  const carStats = getEffectiveStats(selectedCar, carUpgrades);

  // Audio
  const { muted, toggleMute } = useGameAudio({
    isRacing: status === "racing",
    speedKmh: hudState.speed,
    maxSpeedKmh: carStats.maxSpeed * 3.6,
    boostActive: hudState.boostActive,
    isTurning: hudState.isTurning,
    isOffTrack: hudState.isOffTrack,
    countdown,
    isCountingDown: status === "countdown",
    isFinished: status === "finished",
  });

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
      if (!isMultiplayer) {
        const bots = botStatesRef.current;
        const botsAheadCount = bots.filter((b) => b.lap >= TOTAL_LAPS).length;
        const place = Math.min(botsAheadCount + 1, 4);
        const reward = PLACE_REWARDS[place] ?? 100;
        earnCredits(reward);
        setEarnedCredits(reward);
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

  const handleBotUpdate = useCallback((index: number, lap: number, boosting: boolean) => {
    setBotStates((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], lap, boosting };
      botStatesRef.current = next;
      return next;
    });
  }, []);

  const handleSaveName = () => {
    const name = playerName.trim() || "Anonymous";
    saveToLeaderboard({ name, time: finalTime, date: new Date().toLocaleDateString(), mapId: map.id });
    setNameSaved(true);
  };

  const isBoosting = hudState.boostActive;

  const standings = [
    { name: "YOU", color: "#00ffff", lap: Math.min(hudState.lap, TOTAL_LAPS), boosting: isBoosting, isPlayer: true },
    ...botStates.map((b) => ({ ...b, isPlayer: false })),
  ].sort((a, b) => b.lap - a.lap);

  const playerPlace = standings.findIndex((s) => s.isPlayer) + 1;

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-background"
      style={isBoosting ? { animation: "boostShake 0.08s ease-in-out infinite" } : undefined}
    >
      <style>{`
        @keyframes boostShake {
          0%   { transform: translate(0px, 0px) rotate(0deg); }
          20%  { transform: translate(-1.5px, 1px) rotate(-0.15deg); }
          40%  { transform: translate(1.5px, -1px) rotate(0.15deg); }
          60%  { transform: translate(-1px, 1.5px) rotate(-0.1deg); }
          80%  { transform: translate(1px, -0.5px) rotate(0.1deg); }
          100% { transform: translate(0px, 0px) rotate(0deg); }
        }
      `}</style>

      <GameScene
        key={raceKey}
        isRacing={status === "racing"}
        onHudUpdate={handleHudUpdate}
        onFinish={handleFinish}
        remotePlayers={remotePlayers}
        onPositionUpdate={handlePositionUpdate}
        multiplayerMode={isMultiplayer}
        onBotUpdate={!isMultiplayer ? handleBotUpdate : undefined}
        carStats={carStats}
        bodyColor={selectedCar.bodyColor}
        glowColor={selectedCar.glowColor}
      />

      {(status === "racing" || status === "paused") && (
        <HUD state={hudState} muted={muted} onToggleMute={toggleMute} />
      )}

      {/* ── PAUSE button — top centre ─────────────────────────── */}
      {canPause && (
        <button
          onClick={togglePause}
          className="absolute pointer-events-auto font-mono text-xs px-3 py-1.5 transition-all hover:scale-105 active:scale-95"
          style={{
            top: "24px",
            left: "calc(50% + 110px)",
            zIndex: 25,
            background: "rgba(13, 13, 26, 0.85)",
            border: "1px solid #00e5ff",
            color: "#00e5ff",
            letterSpacing: "0.15em",
            textTransform: "uppercase",
            fontFamily: "Courier New, monospace",
            backdropFilter: "blur(6px)",
            boxShadow: "0 0 12px rgba(0, 229, 255, 0.25)",
          }}
        >
          {status === "paused" ? "▶ RESUME" : "⏸ PAUSE"}
        </button>
      )}

      {/* ── PAUSE overlay ────────────────────────────────────── */}
      {status === "paused" && (
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ background: "rgba(0, 0, 0, 0.75)", backdropFilter: "blur(4px)", zIndex: 40 }}
        >
          <div
            className="flex flex-col items-center gap-6 px-12 py-10"
            style={{
              background: "#0d0d1a",
              border: "1px solid #00e5ff",
              boxShadow: "0 0 40px rgba(0, 229, 255, 0.35), inset 0 0 30px rgba(0, 229, 255, 0.05)",
              minWidth: "340px",
            }}
          >
            <h2
              className="font-black text-4xl"
              style={{
                color: "#00e5ff",
                fontFamily: "Courier New, monospace",
                letterSpacing: "0.25em",
                textShadow: "0 0 20px rgba(0, 229, 255, 0.7)",
              }}
            >
              ⏸ PAUSED
            </h2>

            <div className="flex flex-col gap-3 w-full">
              <button
                onClick={togglePause}
                className="w-full py-3 px-6 font-bold text-base transition-all hover:scale-105 active:scale-95"
                style={{
                  background: "linear-gradient(180deg, hsl(0 80% 55%), hsl(0 75% 42%))",
                  color: "#ffffff",
                  border: "1px solid hsl(0 80% 65%)",
                  fontFamily: "Courier New, monospace",
                  letterSpacing: "0.15em",
                  textTransform: "uppercase",
                  boxShadow: "0 0 15px rgba(255, 60, 60, 0.4)",
                }}
              >
                ▶ RESUME
              </button>
              <button
                onClick={handleRestart}
                className="w-full py-3 px-6 font-bold text-base transition-all hover:scale-105 active:scale-95"
                style={{
                  background: "transparent",
                  color: "#00e5ff",
                  border: "1px solid #00e5ff",
                  fontFamily: "Courier New, monospace",
                  letterSpacing: "0.15em",
                  textTransform: "uppercase",
                }}
              >
                ↺ RESTART
              </button>
              <button
                onClick={onMenu}
                className="w-full py-3 px-6 font-bold text-base transition-all hover:scale-105 active:scale-95"
                style={{
                  background: "transparent",
                  color: "hsl(220 15% 70%)",
                  border: "1px solid hsl(220 15% 40%)",
                  fontFamily: "Courier New, monospace",
                  letterSpacing: "0.15em",
                  textTransform: "uppercase",
                }}
              >
                ⌂ MAIN MENU
              </button>
            </div>

            <p
              className="text-xs"
              style={{
                color: "hsl(220 15% 45%)",
                fontFamily: "Courier New, monospace",
                letterSpacing: "0.2em",
                textTransform: "uppercase",
              }}
            >
              Press P or ESC to resume
            </p>
          </div>
        </div>
      )}

      {/* Standings panel */}
      {status === "racing" && !isMultiplayer && (
        <div
          className="absolute top-6 left-6 flex flex-col gap-0.5 pointer-events-none"
          style={{ zIndex: 11 }}
        >
          <span
            className="font-mono text-xs tracking-[0.25em] uppercase mb-1"
            style={{ color: "hsl(220 15% 35%)" }}
          >
            STANDINGS
          </span>
          {standings.map((entry, i) => (
            <div
              key={entry.name}
              className="flex items-center gap-2 px-2.5 py-1.5 font-mono text-xs"
              style={{
                background: entry.isPlayer
                  ? "hsl(185 60% 10% / 0.9)"
                  : "hsl(234 25% 7% / 0.85)",
                border: `1px solid ${entry.isPlayer ? entry.color + "55" : entry.color + "33"}`,
                backdropFilter: "blur(6px)",
                minWidth: "10rem",
              }}
            >
              <span
                className="font-black w-4 text-center"
                style={{
                  color:
                    i === 0
                      ? "hsl(45 100% 55%)"
                      : i === 1
                      ? "hsl(220 20% 70%)"
                      : i === 2
                      ? "hsl(25 80% 50%)"
                      : "hsl(220 15% 40%)",
                  fontSize: "0.65rem",
                }}
              >
                {i + 1}
              </span>
              <div
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ background: entry.color, boxShadow: `0 0 4px ${entry.color}` }}
              />
              <span
                className="flex-1 tracking-wide"
                style={{
                  color: entry.isPlayer ? entry.color : "hsl(210 15% 75%)",
                  fontWeight: entry.isPlayer ? "700" : "400",
                }}
              >
                {entry.name}
              </span>
              <span style={{ color: "hsl(220 15% 45%)" }}>L{entry.lap}</span>
              {entry.boosting && (
                <span
                  style={{
                    color: "hsl(40 100% 55%)",
                    textShadow: "0 0 6px hsl(40 100% 55%)",
                    fontSize: "0.7rem",
                  }}
                >
                  ⚡
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Multiplayer mini-standings */}
      {status === "racing" && isMultiplayer && (
        <div className="absolute top-4 right-4 flex flex-col gap-1 pointer-events-none" style={{ zIndex: 10 }}>
          {[...(mpState?.players ?? []).map((p) => ({ name: p.name, lap: p.lap, color: p.color, isMe: p.id === mpState?.playerId }))]
            .sort((a, b) => b.lap - a.lap)
            .map((p, i) => (
              <div
                key={p.name}
                className="flex items-center gap-2 px-2 py-1 font-mono text-xs"
                style={{ background: "hsl(234 25% 8% / 0.85)", border: `1px solid ${p.color}44` }}
              >
                <span style={{ color: "hsl(220 15% 45%)" }}>#{i + 1}</span>
                <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
                <span style={{ color: p.isMe ? p.color : "hsl(210 20% 70%)" }}>{p.name}</span>
                <span style={{ color: "hsl(220 15% 40%)" }}>L{p.lap}</span>
              </div>
            ))}
        </div>
      )}

      {/* Countdown overlay */}
      {status === "countdown" && (
        <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
          <div className="flex flex-col items-center gap-4">
            <p className="font-mono text-sm tracking-widest uppercase" style={{ color: `${map.accentColor}bb` }}>
              GET READY — {map.name}
              {isMultiplayer && ` · ${(mpState?.players ?? []).length} players`}
            </p>
            <div
              key={countdown}
              className="font-black font-mono tabular-nums"
              style={{
                fontSize: countdown === 0 ? "5rem" : "9rem",
                color: countdown === 0 ? "hsl(45 100% 55%)" : countdown === 1 ? "hsl(0 80% 60%)" : map.accentColor,
                textShadow: countdown === 0 ? "0 0 40px hsl(45 100% 55%)" : "0 0 40px currentColor",
                animation: "countdownPop 0.5s ease-out forwards",
              }}
            >
              {countdown === 0 ? "GO!" : countdown}
            </div>
          </div>
          <style>{`
            @keyframes countdownPop {
              0%   { transform: scale(1.4); opacity: 0.5; }
              50%  { transform: scale(1.05); opacity: 1; }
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
          <div className="flex flex-col items-center gap-5 max-w-sm w-full px-6">
            <p className="font-mono text-sm tracking-[0.4em] uppercase" style={{ color: `${map.accentColor}bb` }}>
              {isMultiplayer ? "Race Complete · Waiting for others..." : `Race Complete — ${map.name}`}
            </p>
            <h2
              className="font-black font-mono text-5xl tracking-wider"
              style={{ color: "hsl(45 100% 55%)", textShadow: "0 0 30px hsl(45 100% 55%)" }}
            >
              FINISH!
            </h2>

            {/* Credits earned */}
            {!isMultiplayer && (
              <div
                className="flex items-center justify-between w-full px-5 py-3"
                style={{
                  background: "hsl(45 60% 8%)",
                  border: "1px solid hsl(45 100% 55% / 0.4)",
                }}
              >
                <div className="flex flex-col">
                  <span className="font-mono text-xs tracking-widest" style={{ color: "hsl(220 15% 45%)" }}>
                    PLACE
                  </span>
                  <span
                    className="font-mono font-black text-2xl"
                    style={{
                      color:
                        playerPlace === 1
                          ? "hsl(45 100% 55%)"
                          : playerPlace === 2
                          ? "hsl(220 20% 75%)"
                          : playerPlace === 3
                          ? "hsl(25 80% 55%)"
                          : "hsl(220 15% 50%)",
                    }}
                  >
                    #{playerPlace}
                  </span>
                </div>
                <div className="flex flex-col items-end">
                  <span className="font-mono text-xs tracking-widest" style={{ color: "hsl(220 15% 45%)" }}>
                    CREDITS EARNED
                  </span>
                  <span
                    className="font-mono font-black text-2xl tabular-nums"
                    style={{ color: "hsl(45 100% 55%)", textShadow: "0 0 10px hsl(45 100% 55% / 0.5)" }}
                  >
                    +{earnedCredits.toLocaleString()} CR
                  </span>
                </div>
              </div>
            )}

            {/* Final standings */}
            {!isMultiplayer && (
              <div className="flex flex-col gap-1.5 w-full">
                <span className="font-mono text-xs tracking-[0.25em] uppercase text-center mb-1" style={{ color: "hsl(220 15% 40%)" }}>
                  FINAL STANDINGS
                </span>
                {standings.map((entry, i) => (
                  <div
                    key={entry.name}
                    className="flex items-center gap-3 px-3 py-2 font-mono text-sm"
                    style={{
                      background: entry.isPlayer ? "hsl(185 60% 8%)" : "hsl(234 25% 10%)",
                      border: `1px solid ${entry.color}${entry.isPlayer ? "55" : "33"}`,
                    }}
                  >
                    <span
                      className="font-black w-5"
                      style={{
                        color: i === 0 ? "hsl(45 100% 55%)" : i === 1 ? "hsl(220 20% 70%)" : i === 2 ? "hsl(25 80% 50%)" : "hsl(220 15% 40%)",
                      }}
                    >
                      {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}
                    </span>
                    <div className="w-2 h-2 rounded-full" style={{ background: entry.color }} />
                    <span className="flex-1" style={{ color: entry.isPlayer ? entry.color : "hsl(210 15% 75%)", fontWeight: entry.isPlayer ? "700" : "400" }}>
                      {entry.name}
                    </span>
                    <span style={{ color: "hsl(220 15% 45%)" }}>L{entry.lap}/{TOTAL_LAPS}</span>
                  </div>
                ))}
              </div>
            )}

            <div
              className="flex flex-col items-center gap-1 px-8 py-3 w-full"
              style={{ background: "hsl(234 25% 10%)", border: `1px solid ${map.accentColor}55` }}
            >
              <span className="font-mono text-xs tracking-widest" style={{ color: "hsl(220 15% 45%)" }}>YOUR TIME</span>
              <span className="font-mono font-black text-3xl tabular-nums" style={{ color: map.accentColor, textShadow: `0 0 15px ${map.accentColor}` }}>
                {formatTime(finalTime)}
              </span>
            </div>

            {isMultiplayer && (mpState?.finishResults ?? []).length > 0 && (
              <div className="flex flex-col gap-2 w-full">
                {(mpState?.finishResults ?? []).map((r) => (
                  <div key={r.id} className="flex items-center gap-3 px-3 py-2" style={{ background: "hsl(234 25% 10%)", border: `1px solid ${r.color}33` }}>
                    <span className="font-mono font-bold text-sm w-6" style={{ color: r.place === 1 ? "hsl(45 100% 55%)" : "hsl(220 15% 50%)" }}>#{r.place}</span>
                    <div className="w-2 h-2 rounded-full" style={{ background: r.color }} />
                    <span className="font-mono text-sm flex-1" style={{ color: "hsl(210 20% 80%)" }}>{r.name}{r.id === mpState?.playerId ? " (you)" : ""}</span>
                    <span className="font-mono text-sm tabular-nums" style={{ color: r.color }}>{formatTime(r.time)}</span>
                  </div>
                ))}
              </div>
            )}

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
                  style={{ background: "hsl(234 25% 12%)", border: `1px solid ${map.accentColor}44`, color: "hsl(210 20% 90%)" }}
                  autoFocus
                />
                <button
                  onClick={handleSaveName}
                  className="w-full py-3 font-mono font-bold tracking-widest uppercase transition-all hover:scale-105 active:scale-95"
                  style={{ background: map.accentColor, color: "hsl(234 25% 7%)", clipPath: "polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)" }}
                >
                  SAVE SCORE
                </button>
              </div>
            )}
            {!isMultiplayer && nameSaved && (
              <div className="font-mono text-sm text-center" style={{ color: "hsl(120 60% 55%)" }}>Score saved!</div>
            )}

            <div className="flex gap-3 w-full">
              <button
                onClick={onMenu}
                className="flex-1 py-3 font-mono font-bold text-sm tracking-widest uppercase transition-all hover:scale-105 active:scale-95"
                style={{ background: "transparent", color: map.accentColor, border: `1px solid ${map.accentColor}55`, clipPath: "polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)" }}
              >
                MENU
              </button>
              {!isMultiplayer && (
                <button
                  onClick={() => window.location.reload()}
                  className="flex-1 py-3 font-mono font-bold text-sm tracking-widest uppercase transition-all hover:scale-105 active:scale-95"
                  style={{ background: "hsl(270 60% 60%)", color: "hsl(210 20% 95%)", clipPath: "polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)" }}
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
