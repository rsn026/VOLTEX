import { useState, useEffect } from "react";
import MenuPage from "@/pages/MenuPage";
import GamePage from "@/pages/GamePage";
import LeaderboardPage from "@/pages/LeaderboardPage";
import MultiplayerLobbyPage from "@/pages/MultiplayerLobbyPage";
import { MAPS, getMapById, type MapConfig } from "@/lib/maps";
import { setActiveMap } from "@/lib/trackData";
import { useMultiplayer } from "@/lib/useMultiplayer";

type Screen = "menu" | "game" | "leaderboard" | "multiplayer";

export default function App() {
  const [screen, setScreen] = useState<Screen>("menu");
  const [selectedMap, setSelectedMap] = useState<MapConfig>(MAPS[0]);
  const multiplayer = useMultiplayer();
  const { state: mpState } = multiplayer;

  // When the host starts the race, transition to game screen
  useEffect(() => {
    if (mpState.raceStarted && screen === "multiplayer") {
      const map = getMapById(mpState.mapId ?? selectedMap.id);
      setSelectedMap(map);
      setActiveMap(map);
      setScreen("game");
    }
  }, [mpState.raceStarted, screen, mpState.mapId, selectedMap.id]);

  const handleSoloStart = (map: MapConfig) => {
    setSelectedMap(map);
    setActiveMap(map);
    setScreen("game");
  };

  const handleMenuBack = () => {
    multiplayer.disconnect();
    multiplayer.resetRace();
    setScreen("menu");
  };

  if (screen === "game") {
    return (
      <div className="w-screen h-screen overflow-hidden">
        <GamePage
          map={selectedMap}
          onMenu={handleMenuBack}
          multiplayer={mpState.roomCode ? multiplayer : undefined}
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

  return (
    <div className="w-screen h-screen overflow-hidden">
      <MenuPage
        selectedMapId={selectedMap.id}
        onSelectMap={setSelectedMap}
        onStart={handleSoloStart}
        onLeaderboard={() => setScreen("leaderboard")}
        onMultiplayer={() => setScreen("multiplayer")}
      />
    </div>
  );
}
