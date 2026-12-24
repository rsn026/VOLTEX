import { useEffect, useRef } from "react";

const DIALOG = '[role="dialog"], [aria-modal="true"], .cl-modalBackdrop';

/**
 * Esc goes back one screen. It yields to anything that already used the key
 * (key rebinding, an inner step), to text fields, and to open dialogs.
 */
export function useEscapeBack(enabled: boolean, onBack: () => void): void {
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  useEffect(() => {
    if (!enabled) return;
    let dialogOpen = false;
    // Checked before the dialog handles the key itself and disappears.
    const before = (e: KeyboardEvent) => {
      if (e.key === "Escape") dialogOpen = !!document.querySelector(DIALOG);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || e.repeat || dialogOpen) return;
      if (e.target instanceof HTMLElement && e.target.matches("input, textarea, select, [contenteditable='true']")) return;
      e.preventDefault();
      onBackRef.current();
    };
    window.addEventListener("keydown", before, true);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", before, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [enabled]);
}
