import { useState, useCallback, useEffect, useRef } from "react";
import GameScene from "@/components/game/GameScene";
import HUD from "@/components/game/HUD";
import type { HudState } from "@/components/game/Car";
import { BOT_CONFIGS, type AiDifficulty } from "@/components/game/AiBots";
import { formatTime, saveToLeaderboard, BOOST_ENERGY_MAX, BOOST_RECHARGE_TIME, TOTAL_LAPS } from "@/lib/trackData";
import type { MapConfig } from "@/lib/maps";
import type { MultiplayerPlayer, UseMultiplayerReturn } from "@/lib/useMultiplayer";
import { loadEconomy, earnCredits } from "@/lib/economy";
import AdOverlay from "@/components/AdOverlay";
import { shouldShowAd, pickAdKind, type AdKind } from "@/lib/adManager";
import { getCarById, getEffectiveStats } from "@/lib/carDefs";
import { IconTrophy, IconHome, IconRestart, IconPause, IconPlay, IconMedal } from "@/lib/icons";
import { useGameAudio } from "@/hooks/useGameAudio";
import { TouchControls } from "@/components/game/TouchControls";
import { isTouchDevice, resetTouchInput } from "@/lib/touchInput";
import { completeLevel as completeChampionshipLevel } from "@/lib/championship";

interface GamePageProps {
  map: MapConfig;
  onMenu: () => void;
  multiplayer?: UseMultiplayerReturn;
  championshipLevel?: number;
  aiDifficulty?: AiDifficulty;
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
  boostReady: true,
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

export default function GamePage({ map, onMenu, multiplayer, championshipLevel, aiDifficulty = "MEDIUM" }: GamePageProps) {
  const [status, setStatus] = useState<GameStatus>("countdown");
  const [touchControlsVisible, setTouchControlsVisible] = useState(false);
  const isTouch = useRef<boolean>(false);
  if (typeof window !== "undefined" && !isTouch.current) {
    isTouch.current = isTouchDevice();
  }
  useEffect(() => {
    if (!isTouch.current) return;
    const reveal = () => setTouchControlsVisible(true);
    window.addEventListener("pointerdown", reveal, { once: true });
    window.addEventListener("touchstart", reveal, { once: true });
    return () => {
      window.removeEventListener("pointerdown", reveal);
      window.removeEventListener("touchstart", reveal);
    };
  }, []);
  useEffect(() => () => resetTouchInput(), []);
  useEffect(() => {
    if (status !== "racing") resetTouchInput();
  }, [status]);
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
  const [pendingAd, setPendingAd] = useState<AdKind | null>(null);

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
      if (championshipLevel !== undefined) {
        completeChampionshipLevel(championshipLevel);
      }
      if (shouldShowAd()) {
        setPendingAd(pickAdKind());
      }
    },
    [isMultiplayer, multiplayer, championshipLevel]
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
        aiDifficulty={aiDifficulty}
        championshipLevel={championshipLevel}
        carStats={carStats}
        bodyColor={selectedCar.bodyColor}
        glowColor={selectedCar.glowColor}
      />

      {(status === "racing" || status === "paused") && (
        <HUD state={hudState} muted={muted} onToggleMute={toggleMute} />
      )}

      <TouchControls
        visible={touchControlsVisible && status === "racing"}
        boostReady={hudState.boostReady && !hudState.boostActive}
        boostCooldown={
          hudState.boostActive
            ? 0
            : Math.max(0, (1 - (hudState.boostEnergy ?? BOOST_ENERGY_MAX) / BOOST_ENERGY_MAX) * BOOST_RECHARGE_TIME)
        }
      />

      {/* ── PAUSE button — top centre ─────────────────────────── */}
      {canPause && (
        <button
          onClick={togglePause}
          className="btn-glow absolute pointer-events-auto font-display text-xs px-3 py-1.5 flex items-center gap-2"
          style={{
            top: "24px",
            left: "calc(50% + 110px)",
            zIndex: 25,
            background: "rgba(13, 13, 26, 0.85)",
            border: "1px solid #00e5ff",
            color: "#00e5ff",
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            fontWeight: 700,
            backdropFilter: "blur(6px)",
            boxShadow: "0 0 12px rgba(0, 229, 255, 0.25)",
          }}
        >
          {status === "paused"
            ? <><IconPlay size={12} color="#00e5ff" glow="#00e5ff" className="icon-shine" />RESUME</>
            : <><IconPause size={12} color="#00e5ff" glow="#00e5ff" className="icon-shine" />PAUSE</>}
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
              className="font-black text-4xl font-display flex items-center gap-3"
              style={{
                color: "#00e5ff",
                letterSpacing: "0.25em",
                textShadow: "0 0 20px rgba(0, 229, 255, 0.7)",
              }}
            >
              <IconPause size={28} color="#00e5ff" glow="#00e5ff" />
              PAUSED
            </h2>

            <div className="flex flex-col gap-3 w-full">
              <button
                onClick={togglePause}
                className="btn-glow w-full py-3 px-6 font-bold text-base font-display flex items-center justify-center gap-3"
                style={{
                  background: "linear-gradient(180deg, hsl(0 80% 55%), hsl(0 75% 42%))",
                  color: "#ffffff",
                  border: "1px solid hsl(0 80% 65%)",
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                  boxShadow: "0 0 15px rgba(255, 60, 60, 0.4)",
                }}
              >
                <IconPlay size={14} color="#fff" glow="#ffaaaa" className="icon-shine" />
                RESUME
              </button>
              <button
                onClick={handleRestart}
                className="btn-glow w-full py-3 px-6 font-bold text-base font-display flex items-center justify-center gap-3"
                style={{
                  background: "transparent",
                  color: "#00e5ff",
                  border: "1px solid #00e5ff",
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                }}
              >
                <IconRestart size={14} color="#00e5ff" glow="#00e5ff" className="icon-shine" />
                RESTART
              </button>
              <button
                onClick={onMenu}
                className="btn-glow w-full py-3 px-6 font-bold text-base font-display flex items-center justify-center gap-3"
                style={{
                  background: "transparent",
                  color: "hsl(220 15% 70%)",
                  border: "1px solid hsl(220 15% 40%)",
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                }}
              >
                <IconHome size={14} color="hsl(220 15% 75%)" className="icon-shine" />
                MAIN MENU
              </button>
            </div>

            <p
              className="text-xs font-hud"
              style={{
                color: "hsl(220 15% 45%)",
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
              className="font-black font-display tabular-nums"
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

      {/* Inter-race ad overlay (gates the finish screen) */}
      {status === "finished" && pendingAd && (
        <AdOverlay kind={pendingAd} onClose={() => setPendingAd(null)} />
      )}

      {/* Finished overlay */}
      {status === "finished" && !pendingAd && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center overflow-hidden"
          style={{ background: "hsl(234 30% 4% / 0.92)", backdropFilter: "blur(10px)" }}
        >
          {/* Animated background — radial sweep + drifting particles */}
          <style>{`
            @keyframes finishGlow {
              0%, 100% { text-shadow: 0 0 20px hsl(45 100% 55% / 0.7), 0 0 40px hsl(45 100% 55% / 0.5), 0 0 70px hsl(45 100% 55% / 0.3); }
              50%      { text-shadow: 0 0 30px hsl(45 100% 55% / 1),   0 0 60px hsl(45 100% 55% / 0.7), 0 0 100px hsl(45 100% 55% / 0.5); }
            }
            @keyframes finishSweep {
              0% { transform: translate(-50%, -50%) rotate(0deg); }
              100% { transform: translate(-50%, -50%) rotate(360deg); }
            }
            @keyframes timerPulse {
              0%, 100% { text-shadow: 0 0 12px var(--accent), 0 0 24px var(--accent); }
              50% { text-shadow: 0 0 20px var(--accent), 0 0 40px var(--accent), 0 0 60px var(--accent); }
            }
            @keyframes trophySpin {
              0%, 100% { filter: drop-shadow(0 0 6px hsl(45 100% 55% / 0.6)); }
              50%      { filter: drop-shadow(0 0 12px hsl(45 100% 55% / 0.95)); }
            }
            @keyframes particleFloat {
              0% { transform: translateY(0) translateX(0); opacity: 0; }
              10% { opacity: 0.6; }
              90% { opacity: 0.6; }
              100% { transform: translateY(-120vh) translateX(20px); opacity: 0; }
            }
            .finish-particle {
              position: absolute; bottom: -10px; width: 3px; height: 3px; border-radius: 50%;
              animation: particleFloat linear infinite;
            }
            .finish-title { animation: finishGlow 2.4s ease-in-out infinite; }
            .finish-sweep {
              position: absolute; left: 50%; top: 50%; width: 200vmax; height: 200vmax;
              background: conic-gradient(from 0deg, transparent 0%, hsl(45 100% 55% / 0.04) 25%, transparent 50%, hsl(185 100% 55% / 0.04) 75%, transparent 100%);
              animation: finishSweep 28s linear infinite; pointer-events: none;
            }
            .finish-timer { animation: timerPulse 2s ease-in-out infinite; }
            .finish-trophy { display: inline-block; animation: trophySpin 2.6s ease-in-out infinite; }
          `}</style>
          <div className="finish-sweep" />
          {Array.from({ length: 24 }).map((_, i) => {
            const colors = ["hsl(45 100% 55%)", "hsl(185 100% 55%)", "hsl(280 80% 65%)", "hsl(0 80% 60%)"];
            const c = colors[i % colors.length];
            return (
              <span
                key={i}
                className="finish-particle"
                style={{
                  left: `${(i * 4.17) % 100}%`,
                  background: c,
                  boxShadow: `0 0 8px ${c}`,
                  animationDuration: `${8 + (i % 5) * 2}s`,
                  animationDelay: `${(i * 0.4) % 6}s`,
                }}
              />
            );
          })}

          <div className="relative flex flex-col items-center gap-6 max-w-md w-full px-7 py-8 z-10">
            <p className="font-mono text-xs tracking-[0.45em] uppercase" style={{ color: `${map.accentColor}cc` }}>
              {isMultiplayer ? "Race Complete · Waiting for others..." : `Race Complete — ${map.name}`}
            </p>
            <h2
              className="finish-title font-black font-display text-7xl tracking-widest leading-none"
              style={{ color: "hsl(45 100% 60%)" }}
            >
              FINISH!
            </h2>

            {/* Place + Credits — winner gets gold glow + trophy */}
            {!isMultiplayer && (
              <div
                className="relative flex items-center justify-between w-full px-6 py-4"
                style={{
                  background: playerPlace === 1
                    ? "linear-gradient(135deg, hsl(45 70% 12%) 0%, hsl(45 50% 8%) 100%)"
                    : "hsl(234 25% 9%)",
                  border: `1px solid ${playerPlace === 1 ? "hsl(45 100% 55% / 0.7)" : `${map.accentColor}55`}`,
                  boxShadow: playerPlace === 1
                    ? "0 0 30px hsl(45 100% 55% / 0.35), inset 0 0 20px hsl(45 100% 55% / 0.08)"
                    : "none",
                  clipPath: "polygon(12px 0, 100% 0, calc(100% - 12px) 100%, 0 100%)",
                }}
              >
                <div className="flex items-center gap-3">
                  {playerPlace === 1 && (
                    <span className="finish-trophy" style={{ display: "inline-flex" }}>
                      <IconTrophy size={32} color="hsl(45 100% 65%)" glow="hsl(45 100% 55%)" />
                    </span>
                  )}
                  <div className="flex flex-col">
                    <span className="font-mono text-[10px] tracking-[0.3em]" style={{ color: "hsl(220 15% 50%)" }}>
                      PLACE
                    </span>
                    <span
                      className="font-mono font-black text-3xl leading-none mt-0.5"
                      style={{
                        color:
                          playerPlace === 1 ? "hsl(45 100% 60%)"
                            : playerPlace === 2 ? "hsl(220 20% 80%)"
                              : playerPlace === 3 ? "hsl(25 80% 60%)"
                                : "hsl(220 15% 55%)",
                        textShadow: playerPlace === 1 ? "0 0 12px hsl(45 100% 55%)" : "none",
                      }}
                    >
                      #{playerPlace}
                    </span>
                  </div>
                </div>
                <div className="flex flex-col items-end">
                  <span className="font-mono text-[10px] tracking-[0.3em]" style={{ color: "hsl(220 15% 50%)" }}>
                    CREDITS
                  </span>
                  <span
                    className="font-mono font-black text-3xl tabular-nums leading-none mt-0.5"
                    style={{ color: "hsl(45 100% 60%)", textShadow: "0 0 14px hsl(45 100% 55% / 0.6)" }}
                  >
                    +{earnedCredits.toLocaleString()}
                  </span>
                </div>
              </div>
            )}

            {/* Final standings */}
            {!isMultiplayer && (
              <div className="flex flex-col gap-2 w-full">
                <span className="font-mono text-[10px] tracking-[0.35em] uppercase text-center" style={{ color: "hsl(220 15% 45%)" }}>
                  FINAL STANDINGS
                </span>
                {standings.map((entry, i) => {
                  const isWinner = i === 0;
                  const medalColor = i === 0 ? "hsl(45 100% 60%)" : i === 1 ? "hsl(220 20% 78%)" : i === 2 ? "hsl(25 80% 58%)" : "hsl(220 15% 45%)";
                  return (
                    <div
                      key={entry.name}
                      className="relative flex items-center gap-3 px-4 py-2.5 font-mono text-sm transition-all"
                      style={{
                        background: entry.isPlayer
                          ? "linear-gradient(90deg, hsl(185 60% 9%) 0%, hsl(185 50% 7%) 100%)"
                          : isWinner
                            ? "linear-gradient(90deg, hsl(45 50% 10%) 0%, hsl(45 40% 7%) 100%)"
                            : "hsl(234 25% 10%)",
                        border: `1px solid ${entry.isPlayer ? `${entry.color}88` : isWinner ? "hsl(45 100% 55% / 0.5)" : `${entry.color}33`}`,
                        boxShadow: entry.isPlayer
                          ? `0 0 18px ${entry.color}33, inset 0 0 10px ${entry.color}15`
                          : isWinner
                            ? "0 0 14px hsl(45 100% 55% / 0.25)"
                            : "none",
                        clipPath: "polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)",
                      }}
                    >
                      <span
                        className="font-display font-black text-sm w-7 text-center inline-flex items-center justify-center"
                        style={{ color: medalColor, textShadow: i < 3 ? `0 0 8px ${medalColor}` : "none" }}
                      >
                        {i < 3 ? <IconMedal size={18} color={medalColor} glow={medalColor} /> : `#${i + 1}`}
                      </span>
                      <div className="w-2 h-2 rounded-full" style={{ background: entry.color, boxShadow: `0 0 6px ${entry.color}` }} />
                      <span
                        className="flex-1 tracking-wider"
                        style={{
                          color: entry.isPlayer ? entry.color : "hsl(210 15% 80%)",
                          fontWeight: entry.isPlayer ? 700 : 500,
                          textShadow: entry.isPlayer ? `0 0 8px ${entry.color}66` : "none",
                        }}
                      >
                        {entry.name}{entry.isPlayer ? " ◂" : ""}
                      </span>
                      <span className="text-xs tracking-wider" style={{ color: "hsl(220 15% 50%)" }}>L{entry.lap}/{TOTAL_LAPS}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Timer with neon pulse */}
            <div
              className="flex flex-col items-center gap-1 px-8 py-4 w-full relative"
              style={{
                background: "linear-gradient(180deg, hsl(234 25% 11%) 0%, hsl(234 30% 7%) 100%)",
                border: `1px solid ${map.accentColor}77`,
                boxShadow: `0 0 24px ${map.accentColor}33, inset 0 0 16px ${map.accentColor}10`,
                clipPath: "polygon(14px 0, 100% 0, calc(100% - 14px) 100%, 0 100%)",
                ["--accent" as string]: map.accentColor,
              } as React.CSSProperties}
            >
              <span className="font-mono text-[10px] tracking-[0.45em]" style={{ color: "hsl(220 15% 50%)" }}>YOUR TIME</span>
              <span
                className="finish-timer font-mono font-black text-5xl tabular-nums leading-none mt-1"
                style={{ color: map.accentColor }}
              >
                {formatTime(finalTime)}
              </span>
            </div>

            {isMultiplayer && (mpState?.finishResults ?? []).length > 0 && (
              <div className="flex flex-col gap-2 w-full">
                {(mpState?.finishResults ?? []).map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center gap-3 px-4 py-2.5"
                    style={{
                      background: r.place === 1 ? "linear-gradient(90deg, hsl(45 50% 10%) 0%, hsl(45 40% 7%) 100%)" : "hsl(234 25% 10%)",
                      border: `1px solid ${r.place === 1 ? "hsl(45 100% 55% / 0.5)" : `${r.color}33`}`,
                      boxShadow: r.place === 1 ? "0 0 14px hsl(45 100% 55% / 0.25)" : "none",
                      clipPath: "polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)",
                    }}
                  >
                    {(() => {
                      const mc = r.place === 1 ? "hsl(45 100% 60%)" : r.place === 2 ? "hsl(220 20% 78%)" : r.place === 3 ? "hsl(25 80% 58%)" : "hsl(220 15% 50%)";
                      return (
                        <span
                          className="font-display font-black text-sm w-7 text-center inline-flex items-center justify-center"
                          style={{ color: mc, textShadow: r.place <= 3 ? "0 0 8px currentColor" : "none" }}
                        >
                          {r.place <= 3 ? <IconMedal size={18} color={mc} glow={mc} /> : `#${r.place}`}
                        </span>
                      );
                    })()}
                    <div className="w-2 h-2 rounded-full" style={{ background: r.color, boxShadow: `0 0 6px ${r.color}` }} />
                    <span className="font-mono text-sm flex-1 tracking-wider" style={{ color: "hsl(210 20% 82%)" }}>
                      {r.name}{r.id === mpState?.playerId ? " ◂" : ""}
                    </span>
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
                  className="w-full px-4 py-3 font-mono text-base outline-none focus:ring-1"
                  style={{
                    background: "hsl(234 25% 11%)",
                    border: `1px solid ${map.accentColor}55`,
                    color: "hsl(210 20% 92%)",
                    clipPath: "polygon(10px 0, 100% 0, calc(100% - 10px) 100%, 0 100%)",
                  }}
                  autoFocus
                />
                <button
                  onClick={handleSaveName}
                  className="w-full py-3.5 font-mono font-black tracking-[0.25em] uppercase transition-all hover:brightness-110 active:scale-95"
                  style={{
                    background: `linear-gradient(180deg, ${map.accentColor} 0%, ${map.accentColor}dd 100%)`,
                    color: "hsl(234 30% 6%)",
                    boxShadow: `0 0 20px ${map.accentColor}66`,
                    clipPath: "polygon(10px 0%, 100% 0%, calc(100% - 10px) 100%, 0% 100%)",
                  }}
                >
                  SAVE SCORE
                </button>
              </div>
            )}
            {!isMultiplayer && nameSaved && (
              <div
                className="font-mono text-sm text-center tracking-widest py-2 px-4 w-full"
                style={{
                  color: "hsl(120 70% 60%)",
                  background: "hsl(120 50% 8%)",
                  border: "1px solid hsl(120 70% 50% / 0.4)",
                  clipPath: "polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)",
                }}
              >
                ✓ SCORE SAVED
              </div>
            )}

            <div className="flex gap-3 w-full mt-1">
              <button
                onClick={onMenu}
                className="btn-glow flex-1 py-3.5 font-display font-black text-sm tracking-[0.24em] uppercase flex items-center justify-center gap-2"
                style={{
                  background: "linear-gradient(180deg, hsl(234 25% 12%) 0%, hsl(234 30% 8%) 100%)",
                  color: map.accentColor,
                  border: `1px solid ${map.accentColor}88`,
                  boxShadow: `inset 0 0 12px ${map.accentColor}22`,
                  clipPath: "polygon(10px 0%, 100% 0%, calc(100% - 10px) 100%, 0% 100%)",
                }}
              >
                <IconHome size={14} color={map.accentColor} glow={`${map.accentColor}88`} className="icon-shine" />
                MENU
              </button>
              {!isMultiplayer && (
                <button
                  onClick={() => window.location.reload()}
                  className="btn-glow flex-1 py-3.5 font-display font-black text-sm tracking-[0.24em] uppercase flex items-center justify-center gap-2"
                  style={{
                    background: "linear-gradient(180deg, hsl(280 70% 65%) 0%, hsl(270 65% 50%) 100%)",
                    color: "hsl(210 20% 98%)",
                    boxShadow: "0 0 20px hsl(275 70% 55% / 0.5)",
                    clipPath: "polygon(10px 0%, 100% 0%, calc(100% - 10px) 100%, 0% 100%)",
                  }}
                >
                  <IconRestart size={14} color="#fff" glow="#e0c0ff" className="icon-shine" />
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
