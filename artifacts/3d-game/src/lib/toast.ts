/**
 * The one feedback channel for the whole game. Call `toast.success(...)` etc.
 * from anywhere; <ToastViewport /> renders the queue.
 */
import { useSyncExternalStore } from "react";

export type ToastKind = "success" | "error" | "warning" | "info";

export interface ToastItem {
  id: number;
  kind: ToastKind;
  title: string;
  detail?: string;
  leaving: boolean;
  /** Increments when an identical message arrives while this one is showing. */
  repeats: number;
}

const DURATION: Record<ToastKind, number> = { success: 3800, info: 3800, warning: 4800, error: 6000 };
const EXIT_MS = 200;
const MAX_VISIBLE = 3;

let items: ToastItem[] = [];
let nextId = 1;
const timers = new Map<number, ReturnType<typeof setTimeout>>();
const listeners = new Set<() => void>();

function commit(next: ToastItem[]): void {
  items = next;
  listeners.forEach((l) => l());
}

function startTimer(item: ToastItem): void {
  clearTimeout(timers.get(item.id));
  timers.set(item.id, setTimeout(() => dismissToast(item.id), DURATION[item.kind]));
}

export function dismissToast(id: number): void {
  clearTimeout(timers.get(id));
  timers.delete(id);
  if (!items.some((t) => t.id === id && !t.leaving)) return;
  commit(items.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
  setTimeout(() => commit(items.filter((t) => t.id !== id)), EXIT_MS);
}

/** Keep a message on screen while the player is reading it. */
export function holdToast(id: number): void {
  clearTimeout(timers.get(id));
}

export function releaseToast(id: number): void {
  const item = items.find((t) => t.id === id && !t.leaving);
  if (item) startTimer(item);
}

function show(kind: ToastKind, title: string, detail?: string): void {
  const live = items.filter((t) => !t.leaving);
  const same = live.find((t) => t.kind === kind && t.title === title && t.detail === detail);
  if (same) {
    commit(items.map((t) => (t.id === same.id ? { ...t, repeats: t.repeats + 1 } : t)));
    startTimer(same);
    return;
  }
  if (live.length >= MAX_VISIBLE) dismissToast(live[0].id);
  const item: ToastItem = { id: nextId++, kind, title, detail, leaving: false, repeats: 0 };
  commit([...items, item]);
  startTimer(item);
}

export const toast = {
  success: (title: string, detail?: string) => show("success", title, detail),
  error: (title: string, detail?: string) => show("error", title, detail),
  warning: (title: string, detail?: string) => show("warning", title, detail),
  info: (title: string, detail?: string) => show("info", title, detail),
};

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useToasts(): ToastItem[] {
  return useSyncExternalStore(subscribe, () => items);
}
