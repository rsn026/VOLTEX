export type ControlAction = "left" | "right" | "forward" | "back" | "boost";
export type Platform = "desktop" | "mobile";

export interface KeyBindings {
  left: string;
  right: string;
  forward: string;
  back: string;
  boost: string;
}

export interface GameSettings {
  muted: boolean;
  /** 0 to 1. */
  musicVolume: number;
  platform: Platform;
  keys: KeyBindings;
}

export const DEFAULT_KEYS: KeyBindings = {
  left: "ArrowLeft",
  right: "ArrowRight",
  forward: "ArrowUp",
  back: "ArrowDown",
  boost: "Space",
};

export const DEFAULT_SETTINGS: GameSettings = {
  muted: false,
  musicVolume: 0.15,
  platform: "desktop",
  keys: { ...DEFAULT_KEYS },
};

const KEY = "hyper_drive_settings_v1";

type Listener = (s: GameSettings) => void;
const listeners = new Set<Listener>();
let cache: GameSettings | null = null;

function read(): GameSettings {
  if (cache) return cache;
  if (typeof localStorage === "undefined") {
    cache = { ...DEFAULT_SETTINGS, keys: { ...DEFAULT_KEYS } };
    return cache;
  }
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      cache = { ...DEFAULT_SETTINGS, keys: { ...DEFAULT_KEYS } };
      return cache;
    }
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    cache = {
      muted: typeof parsed.muted === "boolean" ? parsed.muted : DEFAULT_SETTINGS.muted,
      musicVolume:
        typeof parsed.musicVolume === "number"
          ? Math.min(1, Math.max(0, parsed.musicVolume))
          : DEFAULT_SETTINGS.musicVolume,
      platform: parsed.platform === "mobile" ? "mobile" : "desktop",
      keys: { ...DEFAULT_KEYS, ...(parsed.keys ?? {}) },
    };
    return cache;
  } catch {
    cache = { ...DEFAULT_SETTINGS, keys: { ...DEFAULT_KEYS } };
    return cache;
  }
}

function write(s: GameSettings): void {
  cache = s;
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
  for (const l of listeners) l(s);
}

export function loadSettings(): GameSettings {
  return read();
}

export function updateSettings(patch: Partial<GameSettings>): GameSettings {
  const next: GameSettings = {
    ...read(),
    ...patch,
    keys: { ...read().keys, ...(patch.keys ?? {}) },
  };
  write(next);
  return next;
}

export function rebindKey(action: ControlAction, key: string): GameSettings {
  const cur = read();
  const next: GameSettings = { ...cur, keys: { ...cur.keys, [action]: key } };
  write(next);
  return next;
}

export function resetKeys(): GameSettings {
  const cur = read();
  const next: GameSettings = { ...cur, keys: { ...DEFAULT_KEYS } };
  write(next);
  return next;
}

export function subscribeSettings(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function prettyKeyLabel(code: string): string {
  if (!code) return "—";
  if (code === "Space") return "SPACE";
  if (code === "ArrowLeft") return "← LEFT";
  if (code === "ArrowRight") return "→ RIGHT";
  if (code === "ArrowUp") return "↑ UP";
  if (code === "ArrowDown") return "↓ DOWN";
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  if (code === "ShiftLeft") return "L SHIFT";
  if (code === "ShiftRight") return "R SHIFT";
  if (code === "ControlLeft") return "L CTRL";
  if (code === "ControlRight") return "R CTRL";
  if (code === "AltLeft") return "L ALT";
  if (code === "AltRight") return "R ALT";
  return code.toUpperCase();
}
