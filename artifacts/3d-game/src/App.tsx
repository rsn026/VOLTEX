import { useState } from "react";
import MenuPage from "@/pages/MenuPage";
import GamePage from "@/pages/GamePage";
import LeaderboardPage from "@/pages/LeaderboardPage";
import { MAPS, type MapConfig } from "@/lib/maps";
import { setActiveMap } from "@/lib/trackData";

type Screen = "menu" | "game" | "leaderboard";

export default function App() {
  const [screen, setScreen] = useState<Screen>("menu");
  const [selectedMap, setSelectedMap] = useState<MapConfig>(MAPS[0]);

  const handleStart = (map: MapConfig) => {
    setSelectedMap(map);
    setActiveMap(map);
    setScreen("game");
  };

  if (screen === "game") {
    return (
      <div className="w-screen h-screen overflow-hidden">
        <GamePage map={selectedMap} onMenu={() => setScreen("menu")} />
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

  return (
    <div className="w-screen h-screen overflow-hidden">
      <MenuPage
        selectedMapId={selectedMap.id}
        onSelectMap={setSelectedMap}
        onStart={handleStart}
        onLeaderboard={() => setScreen("leaderboard")}
      />
    </div>
  );
}
