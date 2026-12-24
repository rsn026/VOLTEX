/**
 * Server-side prices for items that can be bought with purchased credits.
 * Keep in step with the game's `carDefs.ts` and `economy.ts`.
 */
const CAR_PRICES: Record<string, number> = {
  "phantom-x1": 0,
  "neon-ghost": 1500,
  "titan-void": 4000,
};

const UPGRADE_BASE_COSTS: Record<string, number> = {
  speed: 200,
  acceleration: 180,
  handling: 150,
};

const MAX_UPGRADE_LEVEL = 5;

/** Item ids: `car:<carId>` or `upgrade:<carId>:<stat>:<level reached>`. */
export function getItemPrice(itemId: string): number | null {
  const parts = itemId.split(":");
  const [kind, carId = "", stat = "", rawLevel = ""] = parts;
  if (!Object.hasOwn(CAR_PRICES, carId)) return null;
  if (kind === "car" && parts.length === 2) return CAR_PRICES[carId] || null;
  if (kind === "upgrade" && parts.length === 4 && Object.hasOwn(UPGRADE_BASE_COSTS, stat)) {
    const level = Number(rawLevel);
    if (String(level) !== rawLevel || !Number.isInteger(level)) return null;
    if (level < 1 || level > MAX_UPGRADE_LEVEL) return null;
    return UPGRADE_BASE_COSTS[stat] * 2 ** (level - 1);
  }
  return null;
}
