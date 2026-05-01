import { useState } from "react";
import MenuPage from "@/pages/MenuPage";
import GamePage from "@/pages/GamePage";
import LeaderboardPage from "@/pages/LeaderboardPage";

type Screen = "menu" | "game" | "leaderboard";

export default function App() {
  const [screen, setScreen] = useState<Screen>("menu");

  if (screen === "game") {
    return (
      <div className="w-screen h-screen overflow-hidden">
        <GamePage onMenu={() => setScreen("menu")} />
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
        onLeaderboard={() => setScreen("leaderboard")}
      />
    </div>
  );
}
