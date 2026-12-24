export type NavTarget =
  | "home"
  | "play"
  | "championship"
  | "freeRace"
  | "multiplayer"
  | "garage"
  | "shop"
  | "leaderboard"
  | "settings";

export const SCREEN_TITLES: Record<NavTarget, string> = {
  home: "Main menu",
  play: "Select mode",
  championship: "Championship",
  freeRace: "Free race",
  multiplayer: "Multiplayer",
  garage: "Garage",
  shop: "Shop",
  leaderboard: "Records",
  settings: "Settings",
};

/** Where BACK and Esc lead. Settings instead returns to wherever it was opened. */
export function parentOf(screen: NavTarget): NavTarget {
  return screen === "championship" || screen === "freeRace" || screen === "multiplayer" ? "play" : "home";
}
