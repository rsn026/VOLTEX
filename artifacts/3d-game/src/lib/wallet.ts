/**
 * Client view of the signed-in player's server-side wallet (purchased credits).
 * The server is the source of truth; nothing here is persisted in the browser.
 */
import { useSyncExternalStore } from "react";

export interface Wallet {
  status: "signed-out" | "loading" | "ready" | "error";
  balance: number;
  unlocks: string[];
}

const SIGNED_OUT: Wallet = { status: "signed-out", balance: 0, unlocks: [] };

let wallet: Wallet = SIGNED_OUT;
let currentUser: string | null = null;
let latestRequest = 0;
const listeners = new Set<() => void>();

function setWallet(next: Wallet): void {
  wallet = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getWallet(): Wallet {
  return wallet;
}

export function useWallet(): Wallet {
  return useSyncExternalStore(subscribe, getWallet);
}

export function setWalletUser(userId: string | null): void {
  if (userId === currentUser) return;
  currentUser = userId;
  latestRequest++;
  setWallet(userId ? { ...SIGNED_OUT, status: "loading" } : SIGNED_OUT);
  void refreshWallet();
}

export async function refreshWallet(): Promise<void> {
  if (!currentUser) return;
  const request = ++latestRequest;
  try {
    const res = await fetch("/api/shop/wallet");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { balance: number; unlocks: string[] };
    if (request === latestRequest) setWallet({ status: "ready", ...data });
  } catch {
    if (request === latestRequest) setWallet({ ...wallet, status: "error" });
  }
}

/** Spend purchased credits on an item. `charged` is false if already owned. */
export async function spendPurchased(
  itemId: string,
  earnedUsed: number,
): Promise<{ charged: boolean }> {
  const user = currentUser;
  const res = await fetch("/api/shop/spend", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ itemId, earnedUsed }),
  });
  const data = (await res.json()) as {
    balance: number;
    unlocks: string[];
    charged: boolean;
    error?: string;
  };
  if (!res.ok) {
    void refreshWallet();
    throw new Error(data.error ?? "Could not complete purchase");
  }
  if (user === currentUser) {
    latestRequest++;
    setWallet({ status: "ready", balance: data.balance, unlocks: data.unlocks });
  }
  return { charged: data.charged };
}
