export type TouchControlKey = "forward" | "back" | "left" | "right" | "boost";

export const touchInput: Record<TouchControlKey, boolean> = {
  forward: false,
  back: false,
  left: false,
  right: false,
  boost: false,
};

export function setTouchInput(key: TouchControlKey, pressed: boolean): void {
  touchInput[key] = pressed;
}

export function resetTouchInput(): void {
  touchInput.forward = false;
  touchInput.back = false;
  touchInput.left = false;
  touchInput.right = false;
  touchInput.boost = false;
}

export function isTouchDevice(): boolean {
  if (typeof window === "undefined") return false;
  return (
    "ontouchstart" in window ||
    (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0)
  );
}
