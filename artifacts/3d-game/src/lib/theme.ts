/**
 * Literal copies of the palette in index.css, for the few places that cannot
 * read CSS variables (Clerk's theme and WebGL-adjacent data).
 * Everything else should use the `vx-*` classes, Tailwind tokens or `var(--vx-*)`.
 */
export const PALETTE = {
  void: "#080a14",
  deck: "#101525",
  surface: "#171e30",
  line: "#2a3550",
  cyan: "#00d9f5",
  onCyan: "#04141b",
  ink: "#f4f6fc",
  inkMuted: "#a3aec2",
  danger: "#ff6573",
} as const;

export const RANK_COLORS = ["var(--vx-gold)", "var(--vx-silver)", "var(--vx-bronze)"] as const;

export function rankColor(place: number): string {
  return RANK_COLORS[place - 1] ?? "var(--vx-ink-3)";
}

export const DIFFICULTY_COLORS: Record<string, string> = {
  EASY: "var(--vx-ok)",
  MEDIUM: "var(--vx-warn)",
  HARD: "var(--vx-bad)",
};
