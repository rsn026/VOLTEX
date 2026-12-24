import {
  IconFlag,
  IconGarage,
  IconGear,
  IconHome,
  IconNetwork,
  IconPodium,
  IconShop,
  IconTrophy,
} from "@/lib/icons";

export type NavTarget =
  | "home"
  | "championship"
  | "freeRace"
  | "multiplayer"
  | "garage"
  | "shop"
  | "leaderboard"
  | "settings";

export interface NavItem {
  id: NavTarget;
  label: string;
  Icon: typeof IconFlag;
}

/** Grouped as: start here, race, prepare, everything else. */
export const NAV_GROUPS: NavItem[][] = [
  [{ id: "home", label: "Main menu", Icon: IconHome }],
  [
    { id: "championship", label: "Championship", Icon: IconTrophy },
    { id: "freeRace", label: "Free race", Icon: IconFlag },
    { id: "multiplayer", label: "Multiplayer", Icon: IconNetwork },
  ],
  [
    { id: "garage", label: "Garage", Icon: IconGarage },
    { id: "shop", label: "Shop", Icon: IconShop },
    { id: "leaderboard", label: "Records", Icon: IconPodium },
  ],
  [{ id: "settings", label: "Settings", Icon: IconGear }],
];

export function getNavItem(id: NavTarget): NavItem {
  return NAV_GROUPS.flat().find((item) => item.id === id)!;
}
