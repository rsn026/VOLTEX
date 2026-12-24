import { useEffect, type RefObject } from "react";

const STEP: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

/** Arrow keys move between the buttons in `ref`; Enter and Space stay native. */
export function useMenuKeys(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const step = STEP[e.key];
      const root = ref.current;
      if (!step || !root || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const focused = document.activeElement;
      // Leave the keys alone while the player is somewhere else, such as a dialog.
      if (focused && focused !== document.body && !root.contains(focused)) return;
      const buttons = Array.from(root.querySelectorAll("button"));
      const at = buttons.indexOf(focused as HTMLButtonElement);
      const next = at < 0 ? 0 : (at + step + buttons.length) % buttons.length;
      e.preventDefault();
      buttons[next]?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ref]);
}
