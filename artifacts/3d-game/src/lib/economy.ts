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

const STORAGE_KEY = "hyper_drive_economy";

const DEFAULT_STATE: EconomyState = {
  balance: 300,
  ownedCarIds: ["phantom-x1"],
  selectedCarId: "phantom-x1",
  upgrades: {
    "phantom-x1": { speed: 0, acceleration: 0, handling: 0 },
  },
};

export function loadEconomy(): EconomyState {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return JSON.parse(JSON.stringify(DEFAULT_STATE)) as EconomyState;
    const parsed = JSON.parse(data) as EconomyState;
    return parsed;
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_STATE)) as EconomyState;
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
  const state = loadEconomy();
  state.balance += amount;
  saveEconomy(state);
  return state;
}

export function purchaseCar(carId: string, price: number): { success: boolean; state: EconomyState } {
  const state = loadEconomy();
  if (state.balance < price) return { success: false, state };
  state.balance -= price;
  if (!state.ownedCarIds.includes(carId)) state.ownedCarIds.push(carId);
  if (!state.upgrades[carId]) state.upgrades[carId] = { speed: 0, acceleration: 0, handling: 0 };
  state.selectedCarId = carId;
  saveEconomy(state);
  return { success: true, state };
}

export function selectCar(carId: string): EconomyState {
  const state = loadEconomy();
  if (state.ownedCarIds.includes(carId)) {
    state.selectedCarId = carId;
    saveEconomy(state);
  }
  return state;
}

export function upgradeStat(carId: string, stat: keyof CarUpgrades): { success: boolean; state: EconomyState } {
  const state = loadEconomy();
  if (!state.upgrades[carId]) state.upgrades[carId] = { speed: 0, acceleration: 0, handling: 0 };
  const currentLevel = state.upgrades[carId][stat];
  if (currentLevel >= MAX_UPGRADE_LEVEL) return { success: false, state };
  const cost = getUpgradeCost(stat, currentLevel);
  if (state.balance < cost) return { success: false, state };
  state.balance -= cost;
  state.upgrades[carId][stat] += 1;
  saveEconomy(state);
  return { success: true, state };
}
