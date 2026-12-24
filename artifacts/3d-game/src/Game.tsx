import { useState, useEffect } from "react";
import MenuPage from "@/pages/MenuPage";
import GamePage from "@/pages/GamePage";
import LeaderboardPage from "@/pages/LeaderboardPage";
import MultiplayerLobbyPage from "@/pages/MultiplayerLobbyPage";
import GaragePage from "@/pages/GaragePage";
import ShopPage from "@/pages/ShopPage";
import SettingsPage from "@/pages/SettingsPage";
import { MAPS, getMapById, type MapConfig } from "@/lib/maps";
import { setActiveMap } from "@/lib/trackData";
import { useMultiplayer } from "@/lib/useMultiplayer";
import { loadEconomy } from "@/lib/economy";
import { refreshWallet, useWallet } from "@/lib/wallet";
import { loadSettings, subscribeSettings } from "@/lib/settings";
import { audioManager } from "@/lib/audioManager";
import { toast } from "@/lib/toast";
import ToastViewport from "@/components/ToastViewport";
import Shell from "@/components/shell/Shell";
import { parentOf, type NavTarget } from "@/components/shell/nav";
import { useEscapeBack } from "@/lib/useEscapeBack";

type Screen = "menu" | "game" | "leaderboard" | "multiplayer" | "garage" | "shop" | "settings";
type MenuView = "main" | "play" | "championship" | "freeRace";

export default function Game() {
  const [screen, setScreen] = useState<Screen>(() =>
    new URLSearchParams(window.location.search).get("screen") === "shop" ? "shop" : "menu",
  );
  const [selectedMap, setSelectedMap] = useState<MapConfig>(MAPS[0]);
  const [championshipLevel, setChampionshipLevel] = useState<number | undefined>(undefined);
  const [aiDifficulty, setAiDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">("MEDIUM");
  const [balance, setBalance] = useState(() => loadEconomy().balance);
  const [menuView, setMenuView] = useState<MenuView>("main");
  const [settingsFrom, setSettingsFrom] = useState<NavTarget>("home");
  const multiplayer = useMultiplayer();
  const { state: mpState } = multiplayer;

  const wallet = useWallet();
  useEffect(() => {
    setBalance(loadEconomy().balance);
  }, [wallet]);

  // Drop the post-sign-in ?screen=shop marker once it has been read.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("screen")) return;
    url.searchParams.delete("screen");
    window.history.replaceState({}, "", url);
  }, []);

  // Apply persisted sound settings on app boot and whenever they change.
  useEffect(() => {
    const apply = (s: ReturnType<typeof loadSettings>) => {
      audioManager.setMuted(s.muted);
      audioManager.setMusicVolume(s.musicVolume);
    };
    apply(loadSettings());
    return subscribeSettings(apply);
  }, []);

  // Start background music on first user interaction (browser autoplay policy
  // requires a gesture). The masterGain mute path applies, so the SETTINGS
  // mute toggle silences music too.
  useEffect(() => {
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      audioManager.unlock();
      audioManager.startMusic();
      window.removeEventListener("pointerdown", start, true);
      window.removeEventListener("keydown", start, true);
      window.removeEventListener("touchstart", start, true);
    };
    window.addEventListener("pointerdown", start, true);
    window.addEventListener("keydown", start, true);
    window.addEventListener("touchstart", start, true);
    return () => {
      window.removeEventListener("pointerdown", start, true);
      window.removeEventListener("keydown", start, true);
      window.removeEventListener("touchstart", start, true);
    };
  }, []);

  // One subtle click for every menu button. Touch driving buttons are excluded.
  useEffect(() => {
    const click = (e: MouseEvent) => {
      const button = (e.target as Element).closest?.("button, a[href]");
      if (!button || button.matches(":disabled") || button.closest("[data-silent]")) return;
      audioManager.playUIClick();
    };
    window.addEventListener("click", click, true);
    return () => window.removeEventListener("click", click, true);
  }, []);

  // Pause background music while the in-race screen is up so it doesn't
  // compete with the engine. Resume otherwise.
  useEffect(() => {
    if (screen === "game") {
      audioManager.stopMusic();
    } else {
      // Only restart if user has already interacted (audioManager.startMusic
      // is a no-op without an unlocked AudioContext).
      audioManager.startMusic();
    }
  }, [screen]);

  // Handle Stripe Checkout return URL params (?shop_status=success&session_id=... | ?shop_status=cancel)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get("shop_status");
    if (!status) return;

    const cleanUrl = () => {
      params.delete("shop_status");
      params.delete("session_id");
      const qs = params.toString();
      const newUrl = window.location.pathname + (qs ? `?${qs}` : "") + window.location.hash;
      window.history.replaceState({}, "", newUrl);
    };

    if (status === "cancel") {
      toast.info("Purchase cancelled", "No charge was made.");
      cleanUrl();
      return;
    }

    if (status === "success") {
      const sessionId = params.get("session_id");
      if (!sessionId) {
        toast.error("Payment could not be checked", "Missing session id. Contact support if you were charged.");
        cleanUrl();
        return;
      }
      fetch(`/api/shop/verify-session?id=${encodeURIComponent(sessionId)}`)
        .then((r) => r.json())
        .then((data: { paid?: boolean; credits?: number; error?: string }) => {
          if (data.paid && data.credits && data.credits > 0) {
            // The server has already credited the account; just re-read it.
            void refreshWallet();
            toast.success(`+${data.credits.toLocaleString()} CR added`, "Your credit pack is on your account.");
          } else if (data.paid) {
            toast.error("Payment received but not credited", "Contact support.");
          } else {
            toast.error("Payment not confirmed", data.error);
          }
        })
        .catch(() => toast.error("Could not verify payment", "Try refreshing the page."))
        .finally(cleanUrl);
    }
  }, []);

  // Multiplayer errors arrive as state; show each one once.
  useEffect(() => {
    if (!mpState.error) return;
    if (mpState.error.startsWith("Connection failed")) {
      toast.error("Could not reach multiplayer", "Check your connection and try again.");
    } else {
      toast.error("Multiplayer error", mpState.error);
    }
  }, [mpState.error]);

  useEffect(() => {
    if (mpState.raceStarted && screen === "multiplayer") {
      const map = getMapById(mpState.mapId ?? selectedMap.id);
      setSelectedMap(map);
      setActiveMap(map);
      setChampionshipLevel(undefined);
      setScreen("game");
    }
  }, [mpState.raceStarted, screen, mpState.mapId, selectedMap.id]);

  const handleSoloStart = (map: MapConfig, level?: number, difficulty?: "EASY" | "MEDIUM" | "HARD") => {
    setSelectedMap(map);
    setActiveMap(map);
    setChampionshipLevel(level);
    if (difficulty) setAiDifficulty(difficulty);
    setScreen("game");
  };

  const active: NavTarget | null =
    screen === "game" ? null : screen === "menu" ? (menuView === "main" ? "home" : menuView) : screen;
  const backTo = active === "settings" ? settingsFrom : parentOf(active ?? "home");

  const goTo = (target: NavTarget) => {
    if (target === active) return;
    if (target === "settings" && active) setSettingsFrom(active);
    if (screen === "multiplayer" && target !== "multiplayer") {
      if (mpState.roomCode) toast.info(`You left room ${mpState.roomCode}`);
      multiplayer.disconnect();
      multiplayer.resetRace();
    }
    setBalance(loadEconomy().balance);
    if (target === "home" || target === "play" || target === "championship" || target === "freeRace") {
      setMenuView(target === "home" ? "main" : target);
      setScreen("menu");
    } else {
      setScreen(target);
    }
  };

  const handleRaceExit = () => {
    multiplayer.disconnect();
    multiplayer.resetRace();
    setBalance(loadEconomy().balance);
    setMenuView("main");
    setScreen("menu");
  };

  const handleConnect: typeof multiplayer.connect = (name, action, mapId, code) => {
    // Clear the last failure first, so failing the same way again is reported again.
    if (mpState.error) multiplayer.disconnect();
    multiplayer.connect(name, action, mapId, code);
  };

  // In a room, leaving takes a deliberate click: a stray Esc should not drop it.
  useEscapeBack(active !== null && active !== "home" && !mpState.roomCode, () => goTo(backTo));

  if (active === null) {
    return (
      <div className="h-[100dvh] w-full overflow-hidden">
        <GamePage
          map={selectedMap}
          onMenu={handleRaceExit}
          multiplayer={mpState.roomCode ? multiplayer : undefined}
          championshipLevel={championshipLevel}
          aiDifficulty={aiDifficulty}
        />
      </div>
    );
  }

  return (
    <>
      <Shell active={active} backTo={backTo} balance={balance} onNavigate={goTo}>
        {screen === "menu" && (
          <MenuPage
            view={menuView}
            selectedMapId={selectedMap.id}
            onSelectMap={setSelectedMap}
            onStart={handleSoloStart}
            onNavigate={goTo}
          />
        )}
        {screen === "leaderboard" && <LeaderboardPage onRace={() => goTo("freeRace")} />}
        {screen === "multiplayer" && (
          <MultiplayerLobbyPage
            state={mpState}
            selectedMapId={selectedMap.id}
            onConnect={handleConnect}
            onStartRace={multiplayer.startRace}
            onBack={() => goTo("play")}
          />
        )}
        {screen === "garage" && <GaragePage onBalanceChange={setBalance} />}
        {screen === "shop" && <ShopPage />}
        {screen === "settings" && <SettingsPage />}
      </Shell>
      <ToastViewport place="menu" />
    </>
  );
}
