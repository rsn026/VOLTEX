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
import ToastViewport from "@/components/ToastViewport";
import { shouldShowAd, pickAdKind, type AdKind } from "@/lib/adManager";
import { getCarById, getEffectiveStats } from "@/lib/carDefs";
import { IconCheck, IconCredits, IconHome, IconPause, IconPlay, IconRestart, IconTrophy } from "@/lib/icons";
import { rankColor } from "@/lib/theme";
import { toast } from "@/lib/toast";
import { Button, Panel, Tag } from "@/components/vx/ui";
import { Countdown, LiveStandings, PauseMenu, ResultRow, lapsLabel, type StandingRow } from "@/components/game/RaceOverlays";
import { useGameAudio } from "@/hooks/useGameAudio";
import { TouchControls } from "@/components/game/TouchControls";
import { resetTouchInput } from "@/lib/touchInput";
import { loadSettings, subscribeSettings } from "@/lib/settings";
import { CHAMPIONSHIP_TOTAL, completeLevel as completeChampionshipLevel, isLevelCompleted } from "@/lib/championship";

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
  // Touch controls visibility is driven by the user's PLATFORM setting
  // (DESKTOP = hidden, MOBILE = shown during racing).
  const [platform, setPlatform] = useState(() => loadSettings().platform);
  useEffect(() => subscribeSettings((s) => setPlatform(s.platform)), []);
  const touchControlsVisible = platform === "mobile";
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
        const botsAheadCount = bots.filter((b) => b.lap > TOTAL_LAPS).length;
        const place = Math.min(botsAheadCount + 1, 4);
        const reward = PLACE_REWARDS[place] ?? 100;
        earnCredits(reward);
        setEarnedCredits(reward);
        toast.success(`+${reward} CR earned`, `You finished ${["1st", "2nd", "3rd", "4th"][place - 1]}.`);
      }
      if (championshipLevel !== undefined) {
        const firstClear = !isLevelCompleted(championshipLevel);
        completeChampionshipLevel(championshipLevel);
        if (firstClear) {
          toast.success(
            `Level ${championshipLevel} complete`,
            championshipLevel < CHAMPIONSHIP_TOTAL ? `Level ${championshipLevel + 1} is unlocked.` : undefined,
          );
        }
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
    { name: "YOU", color: "var(--vx-cyan)", lap: Math.min(hudState.lap, TOTAL_LAPS), boosting: isBoosting, isPlayer: true },
    ...botStates.map((b) => ({ ...b, isPlayer: false })),
  ]
    .sort((a, b) => b.lap - a.lap)
    .map((s) => ({ ...s, lap: Math.min(s.lap, TOTAL_LAPS) }));

  const playerPlace = standings.findIndex((s) => s.isPlayer) + 1;

  const liveRows: StandingRow[] = isMultiplayer
    ? [...(mpState?.players ?? [])]
        .sort((a, b) => b.lap - a.lap)
        .map((p) => ({ id: p.id, name: p.name, color: p.color, lap: p.lap, isPlayer: p.id === mpState?.playerId }))
    : standings.map((s) => ({ ...s, id: s.name }));

  const finishResults = mpState?.finishResults ?? [];
  const won = !isMultiplayer && playerPlace === 1;

  useGameAudio({ status, countdown, won });

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-background"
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

      {(status === "racing" || status === "paused") && <HUD state={hudState} touch={touchControlsVisible} />}

      <TouchControls
        visible={touchControlsVisible && status === "racing"}
        boostReady={hudState.boostReady && !hudState.boostActive}
        boostCooldown={
          hudState.boostActive
            ? 0
            : Math.max(0, (1 - (hudState.boostEnergy ?? BOOST_ENERGY_MAX) / BOOST_ENERGY_MAX) * BOOST_RECHARGE_TIME)
        }
      />

      {status === "racing" && <LiveStandings rows={liveRows} />}

      {canPause && (
        <Button
          size="sm"
          onClick={togglePause}
          className="race-pause !absolute z-[25] !min-h-10 !px-3.5"
          aria-label={status === "paused" ? "Resume" : "Pause"}
          data-testid="button-pause"
        >
          {status === "paused" ? <IconPlay size={16} /> : <IconPause size={16} />}
          <span className="max-sm:hidden">{status === "paused" ? "Resume" : "Pause"}</span>
        </Button>
      )}

      {isMultiplayer && status !== "finished" && (
        <Button
          size="sm"
          onClick={onMenu}
          className="race-pause !absolute z-[35] !min-h-10 !px-3.5"
          aria-label="Leave race"
          data-testid="button-leave-race"
        >
          <IconHome size={16} />
          <span>Leave race</span>
        </Button>
      )}

      {status === "paused" && <PauseMenu onResume={togglePause} onRestart={handleRestart} onMenu={onMenu} />}

      {status === "countdown" && (
        <>
          <Countdown
            count={countdown}
            title={map.name}
            detail={
              isMultiplayer
                ? `${(mpState?.players ?? []).length} racers`
                : championshipLevel !== undefined
                  ? `Championship level ${championshipLevel}`
                  : undefined
            }
          />
          <div className="race-lap race-chip pointer-events-none flex items-baseline gap-2 px-4 py-2">
            <span className="vx-label">Lap</span>
            <span className="vx-num text-2xl">
              1<span className="text-base text-ink-2">/{TOTAL_LAPS}</span>
            </span>
          </div>
        </>
      )}

      {/* Inter-race ad overlay (gates the finish screen) */}
      {status === "finished" && pendingAd && (
        <AdOverlay kind={pendingAd} onClose={() => setPendingAd(null)} />
      )}

      {/* Finished overlay: completely static. No animations, no transitions,
          no moving backgrounds. Fully opaque so anything still rendering
          behind it cannot cause any perceived movement. */}
      {status === "finished" && !pendingAd && (
        <div className="vx-scroll absolute inset-0 z-30 overflow-y-auto bg-void">
          <div className="mx-auto grid min-h-full w-full max-w-[940px] content-center gap-6 px-5 py-8 md:grid-cols-2 md:gap-8">
            {/* Your result */}
            <div className="flex flex-col gap-5">
              <div>
                <p className="text-[17px] font-semibold text-ink-2">
                  {map.name}
                  {isMultiplayer && ", waiting for the others"}
                </p>
                <h2 className="vx-heading mt-1 text-[clamp(44px,6vw,68px)] !font-black" style={{ color: won ? "var(--vx-gold)" : undefined }}>
                  FINISH
                </h2>
              </div>

              <div className="border-l-[3px] border-cy pl-4">
                <p className="vx-label">Your time</p>
                <p className="mt-1 font-mono text-[52px] leading-none text-cy" data-testid="text-final-time">{formatTime(finalTime)}</p>
              </div>

              {!isMultiplayer && (
                <Panel
                  className="grid grid-cols-2 p-5"
                  style={
                    won
                      ? ({
                          "--edge": "color-mix(in srgb, var(--vx-gold) 75%, transparent)",
                          "--fill": "color-mix(in srgb, var(--vx-gold) 8%, var(--vx-deck))",
                        } as React.CSSProperties)
                      : undefined
                  }
                >
                  <div>
                    <p className="vx-label">Place</p>
                    <p className="mt-2 flex items-center gap-2.5" style={{ color: rankColor(playerPlace) }}>
                      <span className="vx-num text-[36px]" data-testid="text-place">{playerPlace}</span>
                      {won && <IconTrophy size={34} />}
                    </p>
                  </div>
                  <div className="border-l border-line pl-5">
                    <p className="vx-label">Credits earned</p>
                    <p className="mt-2 flex items-center gap-2.5 text-gold">
                      <span className="vx-num text-[36px]" data-testid="text-earned">+{earnedCredits.toLocaleString()}</span>
                      <IconCredits size={26} />
                    </p>
                  </div>
                </Panel>
              )}
            </div>

            {/* Order, name, next step */}
            <div className="flex flex-col justify-end gap-5">
              {(!isMultiplayer || finishResults.length > 0) && (
                <Panel>
                  <ol data-testid="list-results">
                    {isMultiplayer
                      ? finishResults.map((r) => (
                          <ResultRow
                            key={r.id}
                            place={r.place}
                            name={r.id === mpState?.playerId ? `${r.name} (you)` : r.name}
                            color={r.color}
                            isPlayer={r.id === mpState?.playerId}
                            value={formatTime(r.time)}
                          />
                        ))
                      : standings.map((entry, i) => (
                          <ResultRow
                            key={entry.name}
                            place={i + 1}
                            name={entry.name}
                            color={entry.color}
                            isPlayer={entry.isPlayer}
                            value={lapsLabel(entry.lap)}
                          />
                        ))}
                  </ol>
                </Panel>
              )}

              {!isMultiplayer && !nameSaved && (
                <div className="flex gap-3 max-[420px]:flex-col">
                  <input
                    type="text"
                    aria-label="Name for the records board"
                    placeholder="Enter your name"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSaveName()}
                    maxLength={20}
                    className="vx-input min-w-0 flex-1"
                    autoFocus
                    data-testid="input-score-name"
                  />
                  <Button onClick={handleSaveName} data-testid="button-save-score">Save score</Button>
                </div>
              )}
              {!isMultiplayer && nameSaved && (
                <p className="flex min-h-[46px] items-center" role="status">
                  <Tag color="var(--vx-ok)" className="!px-3 !py-1.5 !text-[16px]">
                    <IconCheck size={18} />
                    Score saved
                  </Tag>
                </p>
              )}

              <div className="flex gap-3">
                <Button onClick={onMenu} className="flex-1 !min-h-[54px]" data-testid="button-finish-menu">
                  <IconHome size={18} />
                  Menu
                </Button>
                {!isMultiplayer && (
                  <Button variant="primary" onClick={() => window.location.reload()} className="flex-[1.4] !min-h-[54px]" data-testid="button-race-again">
                    <IconRestart size={18} />
                    Race again
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <ToastViewport place={status === "finished" ? "race-end" : touchControlsVisible ? "race-touch" : "race"} />
    </div>
  );
}
