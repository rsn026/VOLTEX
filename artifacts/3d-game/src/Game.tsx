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
import { loadSettings } from "@/lib/settings";
import { audioManager } from "@/lib/audioManager";

type Screen = "menu" | "game" | "leaderboard" | "multiplayer" | "garage" | "shop" | "settings";

interface Toast {
  kind: "success" | "error";
  text: string;
}

export default function Game() {
  const [screen, setScreen] = useState<Screen>(() =>
    new URLSearchParams(window.location.search).get("screen") === "shop" ? "shop" : "menu",
  );
  const [selectedMap, setSelectedMap] = useState<MapConfig>(MAPS[0]);
  const [championshipLevel, setChampionshipLevel] = useState<number | undefined>(undefined);
  const [aiDifficulty, setAiDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">("MEDIUM");
  const [balance, setBalance] = useState(() => loadEconomy().balance);
  const [toast, setToast] = useState<Toast | null>(null);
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

  // Apply persisted mute setting on app boot
  useEffect(() => {
    audioManager.setMuted(loadSettings().muted);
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
      setToast({ kind: "error", text: "Purchase cancelled. No charge was made." });
      cleanUrl();
      return;
    }

    if (status === "success") {
      const sessionId = params.get("session_id");
      if (!sessionId) {
        setToast({ kind: "error", text: "Missing session id. Contact support if charged." });
        cleanUrl();
        return;
      }
      fetch(`/api/shop/verify-session?id=${encodeURIComponent(sessionId)}`)
        .then((r) => r.json())
        .then((data: { paid?: boolean; credits?: number; error?: string }) => {
          if (data.paid && data.credits && data.credits > 0) {
            // The server has already credited the account; just re-read it.
            void refreshWallet();
            setToast({ kind: "success", text: `+${data.credits.toLocaleString()} CR added to your account!` });
          } else if (data.paid) {
            setToast({ kind: "error", text: "Payment received but not credited. Contact support." });
          } else {
            setToast({ kind: "error", text: data.error ?? "Payment not confirmed." });
          }
        })
        .catch(() => setToast({ kind: "error", text: "Could not verify payment. Try refreshing." }))
        .finally(cleanUrl);
    }
  }, []);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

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

  const handleMenuBack = () => {
    multiplayer.disconnect();
    multiplayer.resetRace();
    setBalance(loadEconomy().balance);
    setScreen("menu");
  };

  const handleGarageBack = () => {
    setBalance(loadEconomy().balance);
    setScreen("menu");
  };

  const handleShopBack = () => {
    setBalance(loadEconomy().balance);
    setScreen("menu");
  };

  const toastEl = toast ? <ToastBanner toast={toast} onClose={() => setToast(null)} /> : null;

  if (screen === "game") {
    return (
      <div className="w-screen h-screen overflow-hidden">
        {toastEl}
        <GamePage
          map={selectedMap}
          onMenu={handleMenuBack}
          multiplayer={mpState.roomCode ? multiplayer : undefined}
          championshipLevel={championshipLevel}
          aiDifficulty={aiDifficulty}
        />
      </div>
    );
  }

  if (screen === "leaderboard") {
    return (
      <div className="w-screen h-screen overflow-hidden">
        {toastEl}
        <LeaderboardPage onBack={() => setScreen("menu")} />
      </div>
    );
  }

  if (screen === "multiplayer") {
    return (
      <div className="w-screen h-screen overflow-hidden">
        {toastEl}
        <MultiplayerLobbyPage
          state={mpState}
          selectedMapId={selectedMap.id}
          onConnect={(name, action, mapId, code) => multiplayer.connect(name, action, mapId, code)}
          onStartRace={multiplayer.startRace}
          onBack={handleMenuBack}
        />
      </div>
    );
  }

  if (screen === "garage") {
    return (
      <div className="w-screen h-screen overflow-hidden">
        {toastEl}
        <GaragePage onBack={handleGarageBack} />
      </div>
    );
  }

  if (screen === "shop") {
    return (
      <div className="w-screen h-screen overflow-hidden">
        {toastEl}
        <ShopPage onBack={handleShopBack} balance={balance} />
      </div>
    );
  }

  if (screen === "settings") {
    return (
      <div className="w-screen h-screen overflow-hidden">
        {toastEl}
        <SettingsPage onBack={() => setScreen("menu")} />
      </div>
    );
  }

  return (
    <div className="w-screen h-screen overflow-hidden">
      {toastEl}
      <MenuPage
        selectedMapId={selectedMap.id}
        onSelectMap={setSelectedMap}
        onStart={handleSoloStart}
        onLeaderboard={() => setScreen("leaderboard")}
        onMultiplayer={() => setScreen("multiplayer")}
        onGarage={() => setScreen("garage")}
        onShop={() => setScreen("shop")}
        onSettings={() => setScreen("settings")}
        balance={balance}
      />
    </div>
  );
}

function ToastBanner({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  const isSuccess = toast.kind === "success";
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        top: 18,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 10000,
        padding: "12px 20px",
        background: isSuccess
          ? "linear-gradient(180deg, rgba(34,204,85,0.95), rgba(20,120,50,0.95))"
          : "linear-gradient(180deg, rgba(212,34,20,0.95), rgba(120,20,12,0.95))",
        color: "#fff",
        fontFamily: "system-ui, sans-serif",
        fontWeight: 700,
        fontSize: 13,
        letterSpacing: "0.06em",
        border: `1px solid ${isSuccess ? "#3df76b" : "#ff6a55"}`,
        boxShadow: `0 0 24px ${isSuccess ? "rgba(34,204,85,0.5)" : "rgba(212,34,20,0.5)"}, 0 6px 20px rgba(0,0,0,0.5)`,
        cursor: "pointer",
        clipPath: "polygon(10px 0%,100% 0%,calc(100% - 10px) 100%,0% 100%)",
        maxWidth: "92vw",
        textAlign: "center",
      }}
    >
      {isSuccess ? "✓ " : "✕ "}
      {toast.text}
    </div>
  );
}
