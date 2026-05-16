import { MAPS, type MapConfig } from "@/lib/maps";

export type LevelDifficulty = "Easy" | "Medium" | "Hard";

export interface ChampionshipLevel {
  level: number;
  mapId: string;
  mapName: string;
  difficulty: LevelDifficulty;
}

export interface ChampionshipState {
  unlockedThrough: number;
  completed: number[];
}

export const CHAMPIONSHIP_TOTAL = 20;
const STORAGE_KEY = "hyper_drive_championship";

const DEFAULT_STATE: ChampionshipState = {
  unlockedThrough: 1,
  completed: [],
};

function difficultyForLevel(level: number): LevelDifficulty {
  if (level <= 7) return "Easy";
  if (level <= 14) return "Medium";
  return "Hard";
}

// Deterministic per-level map rotation. With 4 maps over 20 levels this gives
// each map roughly 5 appearances spread across easy/medium/hard tiers, so the
// new GLACIER RUN (index 3) shows up alongside the others without a flat cycle.
const LEVEL_MAP_ORDER = [0, 1, 3, 2, 1, 0, 2, 3, 0, 1, 3, 2, 1, 3, 0, 2, 3, 1, 2, 3];

function mapForLevel(level: number): MapConfig {
  const idx = LEVEL_MAP_ORDER[(level - 1) % LEVEL_MAP_ORDER.length] % MAPS.length;
  return MAPS[idx];
}

export function getChampionshipLevels(): ChampionshipLevel[] {
  const out: ChampionshipLevel[] = [];
  for (let i = 1; i <= CHAMPIONSHIP_TOTAL; i++) {
    const map = mapForLevel(i);
    out.push({
      level: i,
      mapId: map.id,
      mapName: map.name,
      difficulty: difficultyForLevel(i),
    });
  }
  return out;
}

export function getChampionshipLevel(level: number): ChampionshipLevel | undefined {
  if (level < 1 || level > CHAMPIONSHIP_TOTAL) return undefined;
  const map = mapForLevel(level);
  return {
    level,
    mapId: map.id,
    mapName: map.name,
    difficulty: difficultyForLevel(level),
  };
}

export function loadChampionship(): ChampionshipState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE, completed: [] };
    const parsed = JSON.parse(raw) as Partial<ChampionshipState>;
    return {
      unlockedThrough: Math.max(1, Math.min(CHAMPIONSHIP_TOTAL, parsed.unlockedThrough ?? 1)),
      completed: Array.isArray(parsed.completed)
        ? parsed.completed.filter((n) => typeof n === "number" && n >= 1 && n <= CHAMPIONSHIP_TOTAL)
        : [],
    };
  } catch {
    return { ...DEFAULT_STATE, completed: [] };
  }
}

export function saveChampionship(state: ChampionshipState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore quota / privacy errors */
  }
}

export function isLevelUnlocked(level: number, state?: ChampionshipState): boolean {
  const s = state ?? loadChampionship();
  return level <= s.unlockedThrough;
}

export function isLevelCompleted(level: number, state?: ChampionshipState): boolean {
  const s = state ?? loadChampionship();
  return s.completed.includes(level);
}

export function completeLevel(level: number): ChampionshipState {
  const s = loadChampionship();
  if (level < 1 || level > CHAMPIONSHIP_TOTAL) return s;
  if (!s.completed.includes(level)) s.completed.push(level);
  const nextUnlock = Math.min(CHAMPIONSHIP_TOTAL, level + 1);
  if (nextUnlock > s.unlockedThrough) s.unlockedThrough = nextUnlock;
  saveChampionship(s);
  return s;
}
