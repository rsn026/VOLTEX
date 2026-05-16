import { useState, useEffect } from "react";
import MenuPage from "@/pages/MenuPage";
import GamePage from "@/pages/GamePage";
import LeaderboardPage from "@/pages/LeaderboardPage";
import MultiplayerLobbyPage from "@/pages/MultiplayerLobbyPage";
import GaragePage from "@/pages/GaragePage";
import { MAPS, getMapById, type MapConfig } from "@/lib/maps";
import { setActiveMap } from "@/lib/trackData";
import { useMultiplayer } from "@/lib/useMultiplayer";
import { loadEconomy } from "@/lib/economy";

type Screen = "menu" | "game" | "leaderboard" | "multiplayer" | "garage";

export default function App() {
  const [screen, setScreen] = useState<Screen>("menu");
  const [selectedMap, setSelectedMap] = useState<MapConfig>(MAPS[0]);
  const [championshipLevel, setChampionshipLevel] = useState<number | undefined>(undefined);
  const [aiDifficulty, setAiDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">("MEDIUM");
  const [balance, setBalance] = useState(() => loadEconomy().balance);
  const multiplayer = useMultiplayer();
  const { state: mpState } = multiplayer;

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

  if (screen === "game") {
    return (
      <div className="w-screen h-screen overflow-hidden">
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
        <LeaderboardPage onBack={() => setScreen("menu")} />
      </div>
    );
  }

  if (screen === "multiplayer") {
    return (
      <div className="w-screen h-screen overflow-hidden">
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
        <GaragePage onBack={handleGarageBack} />
      </div>
    );
  }

  return (
    <div className="w-screen h-screen overflow-hidden">
      <MenuPage
        selectedMapId={selectedMap.id}
        onSelectMap={setSelectedMap}
        onStart={handleSoloStart}
        onLeaderboard={() => setScreen("leaderboard")}
        onMultiplayer={() => setScreen("multiplayer")}
        onGarage={() => setScreen("garage")}
        balance={balance}
      />
    </div>
  );
}
