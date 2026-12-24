/** Remembers which screen a player left to sign in, so they land back on it. */
export type AuthReturn = "menu" | "shop";

const KEY = "voltex_auth_return";

export function setAuthReturn(target: AuthReturn): void {
  try {
    sessionStorage.setItem(KEY, target);
  } catch {
    /* private mode: fall back to the shop */
  }
}

export function getAuthReturn(): AuthReturn {
  try {
    return sessionStorage.getItem(KEY) === "menu" ? "menu" : "shop";
  } catch {
    return "shop";
  }
}
