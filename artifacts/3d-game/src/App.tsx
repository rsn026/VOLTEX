import { useState } from "react";
import MenuPage from "@/pages/MenuPage";
import GamePage from "@/pages/GamePage";
import LeaderboardPage from "@/pages/LeaderboardPage";
import MultiplayerPage from "@/pages/MultiplayerPage";

type Screen = "menu" | "game" | "multiplayer" | "leaderboard";

export default function App() {
  const [screen, setScreen] = useState<Screen>("menu");

  if (screen === "game") {
    return (
      <div className="w-screen h-screen overflow-hidden">
        <GamePage onMenu={() => setScreen("menu")} />
      </div>
    );
  }

  if (screen === "multiplayer") {
    return (
      <div className="w-screen h-screen overflow-hidden">
        <MultiplayerPage onMenu={() => setScreen("menu")} />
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
        onStart={() => setScreen("game")}
        onMultiplayer={() => setScreen("multiplayer")}
        onLeaderboard={() => setScreen("leaderboard")}
      />
    </div>
  );
}
