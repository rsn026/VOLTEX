import { useEffect, useRef } from "react";
import { setTouchInput, type TouchControlKey } from "@/lib/touchInput";

interface TouchControlsProps {
  visible: boolean;
}

interface BtnProps {
  label: string;
  controlKey: TouchControlKey;
  color: string;
  glow: string;
  size: number;
  ariaLabel: string;
}

function ControlBtn({ label, controlKey, color, glow, size, ariaLabel }: BtnProps) {
  const heldRef = useRef(false);

  const press = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    heldRef.current = true;
    setTouchInput(controlKey, true);
    e.currentTarget.style.transform = "scale(0.92)";
    e.currentTarget.style.background = "rgba(20, 8, 50, 0.65)";
  };

  const release = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.style.transform = "scale(1)";
    e.currentTarget.style.background = "rgba(8, 4, 24, 0.42)";
    if (!heldRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    try { e.currentTarget.releasePointerCapture?.(e.pointerId); } catch {}
    heldRef.current = false;
    setTouchInput(controlKey, false);
  };

  useEffect(() => {
    return () => {
      if (heldRef.current) setTouchInput(controlKey, false);
    };
  }, [controlKey]);

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onPointerDown={press}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={release}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: "rgba(8, 4, 24, 0.42)",
        border: `2px solid ${color}`,
        color,
        fontFamily: "Courier New, monospace",
        fontWeight: 900,
        fontSize: Math.round(size * 0.42),
        lineHeight: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        userSelect: "none",
        WebkitUserSelect: "none",
        WebkitTapHighlightColor: "transparent",
        touchAction: "none",
        boxShadow: `0 0 14px ${glow}, inset 0 0 18px rgba(0,0,0,0.45)`,
        backdropFilter: "blur(4px)",
        transition: "transform 0.08s ease, background 0.08s ease",
        cursor: "pointer",
      }}
    >
      {label}
    </button>
  );
}

export function TouchControls({ visible }: TouchControlsProps) {
  if (!visible) return null;

  return (
    <div
      aria-hidden={false}
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 30,
        pointerEvents: "none",
        userSelect: "none",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: "max(16px, env(safe-area-inset-left))",
          bottom: "max(20px, env(safe-area-inset-bottom))",
          display: "flex",
          gap: 14,
          pointerEvents: "auto",
        }}
      >
        <ControlBtn label="◀" controlKey="left"  color="#00e5ff" glow="rgba(0,229,255,0.55)" size={86} ariaLabel="Steer left" />
        <ControlBtn label="▶" controlKey="right" color="#00e5ff" glow="rgba(0,229,255,0.55)" size={86} ariaLabel="Steer right" />
      </div>

      <div
        style={{
          position: "absolute",
          right: "max(16px, env(safe-area-inset-right))",
          bottom: "max(20px, env(safe-area-inset-bottom))",
          display: "flex",
          flexDirection: "column",
          gap: 12,
          alignItems: "flex-end",
          pointerEvents: "auto",
        }}
      >
        <ControlBtn label="⚡" controlKey="boost"   color="#ffcc00" glow="rgba(255,204,0,0.65)"  size={70} ariaLabel="Boost" />
        <ControlBtn label="▲" controlKey="forward" color="#ff2d78" glow="rgba(255,45,120,0.65)" size={104} ariaLabel="Accelerate" />
      </div>
    </div>
  );
}
