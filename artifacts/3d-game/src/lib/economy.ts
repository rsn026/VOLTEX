import { getWallet, spendPurchased } from "./wallet";

export interface CarUpgrades {
  speed: number;
  acceleration: number;
  handling: number;
}

export interface EconomyState {
  balance: number;
  ownedCarIds: string[];
  selectedCarId: string;
  upgrades: Record<string, CarUpgrades>;
}

// Race and ad winnings live in this browser. Purchased credits, and anything
// bought with them, live on the server (see wallet.ts) and are layered on top.
const STORAGE_KEY = "hyper_drive_economy";

const DEFAULT_STATE: EconomyState = {
  balance: 300,
  ownedCarIds: ["phantom-x1"],
  selectedCarId: "phantom-x1",
  upgrades: {
    "phantom-x1": { speed: 0, acceleration: 0, handling: 0 },
  },
};

/** Only what is stored in this browser. All writes start from this. */
function loadLocal(): EconomyState {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return JSON.parse(JSON.stringify(DEFAULT_STATE)) as EconomyState;
    const parsed = JSON.parse(data) as EconomyState;
    return parsed;
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_STATE)) as EconomyState;
  }
}

/** Browser state plus the signed-in player's purchased credits and unlocks. */
export function loadEconomy(): EconomyState {
  const state = loadLocal();
  const wallet = getWallet();
  state.balance += wallet.balance;
  for (const itemId of wallet.unlocks) applyItem(state, itemId);
  if (!state.ownedCarIds.includes(state.selectedCarId)) state.selectedCarId = "phantom-x1";
  return state;
}

/** Apply `car:<id>` or `upgrade:<carId>:<stat>:<level>` to a state. */
function applyItem(state: EconomyState, itemId: string): void {
  const [kind, carId, stat, level] = itemId.split(":");
  state.upgrades[carId] ??= { speed: 0, acceleration: 0, handling: 0 };
  if (kind === "car") {
    if (!state.ownedCarIds.includes(carId)) state.ownedCarIds.push(carId);
  } else {
    const key = stat as keyof CarUpgrades;
    state.upgrades[carId][key] = Math.max(state.upgrades[carId][key], Number(level));
  }
}

export function saveEconomy(state: EconomyState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export const MAX_UPGRADE_LEVEL = 5;

export function getUpgradeCost(stat: keyof CarUpgrades, currentLevel: number): number {
  const baseCosts: Record<keyof CarUpgrades, number> = {
    speed: 200,
    acceleration: 180,
    handling: 150,
  };
  return baseCosts[stat] * Math.pow(2, currentLevel);
}

export function earnCredits(amount: number): EconomyState {
  const state = loadLocal();
  state.balance += amount;
  saveEconomy(state);
  return loadEconomy();
}

export interface PurchaseResult {
  success: boolean;
  state: EconomyState;
  error?: string;
}

/**
 * Pay from race winnings if they cover the price, otherwise from purchased
 * credits. The two are never combined: the server cannot verify winnings.
 */
async function buy(
  itemId: string,
  price: number,
  onBought: (state: EconomyState) => void = () => {},
): Promise<PurchaseResult> {
  let spend = price;
  if (loadLocal().balance < price) {
    const fail = (error: string) => ({ success: false, state: loadEconomy(), error });
    if (loadEconomy().balance < price) return fail("Not enough credits!");
    if (getWallet().balance < price) {
      return fail(
        `Winnings and purchased credits can't be combined. One of them must cover ${price.toLocaleString()} CR.`,
      );
    }
    try {
      await spendPurchased(itemId);
      spend = 0;
    } catch (err) {
      return fail(err instanceof Error ? err.message : "Could not complete purchase");
    }
  }
  // Re-read: winnings may have changed while the server was responding.
  const state = loadLocal();
  state.balance = Math.max(0, state.balance - spend);
  applyItem(state, itemId);
  onBought(state);
  saveEconomy(state);
  return { success: true, state: loadEconomy() };
}

export function purchaseCar(carId: string, price: number): Promise<PurchaseResult> {
  return buy(`car:${carId}`, price, (state) => {
    state.selectedCarId = carId;
  });
}

export function selectCar(carId: string): EconomyState {
  if (loadEconomy().ownedCarIds.includes(carId)) {
    const state = loadLocal();
    state.selectedCarId = carId;
    saveEconomy(state);
  }
  return loadEconomy();
}

export async function upgradeStat(carId: string, stat: keyof CarUpgrades): Promise<PurchaseResult> {
  const state = loadEconomy();
  const currentLevel = state.upgrades[carId]?.[stat] ?? 0;
  if (currentLevel >= MAX_UPGRADE_LEVEL) return { success: false, state };
  return buy(`upgrade:${carId}:${stat}:${currentLevel + 1}`, getUpgradeCost(stat, currentLevel));
}
