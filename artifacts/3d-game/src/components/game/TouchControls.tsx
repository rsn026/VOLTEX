import { useEffect, useRef } from "react";
import { setTouchInput, type TouchControlKey } from "@/lib/touchInput";

interface TouchControlsProps {
  visible: boolean;
  boostReady?: boolean;
  boostCooldown?: number;
}

interface BtnProps {
  label: string;
  controlKey: TouchControlKey;
  color: string;
  glow: string;
  size: number;
  ariaLabel: string;
  disabled?: boolean;
  pulse?: boolean;
  badge?: string | null;
}

function ControlBtn({ label, controlKey, color, glow, size, ariaLabel, disabled, pulse, badge }: BtnProps) {
  const heldRef = useRef(false);

  const press = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;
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

  const dimColor = "rgba(120, 120, 140, 0.55)";
  const effectiveColor = disabled ? dimColor : color;
  const effectiveGlow = disabled ? "rgba(40,40,60,0.25)" : glow;

  return (
    <div style={{ position: "relative", width: size, height: size }}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-disabled={disabled || undefined}
        onPointerDown={press}
        onPointerUp={release}
        onPointerCancel={release}
        onPointerLeave={release}
        onContextMenu={(e) => e.preventDefault()}
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          background: disabled ? "rgba(8, 4, 24, 0.28)" : "rgba(8, 4, 24, 0.42)",
          border: `2px solid ${effectiveColor}`,
          color: effectiveColor,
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
          boxShadow: disabled
            ? `0 0 4px ${effectiveGlow}, inset 0 0 18px rgba(0,0,0,0.55)`
            : `0 0 14px ${effectiveGlow}, inset 0 0 18px rgba(0,0,0,0.45)`,
          backdropFilter: "blur(4px)",
          transition: "transform 0.08s ease, background 0.08s ease, box-shadow 0.2s ease, border-color 0.2s ease, color 0.2s ease",
          cursor: disabled ? "not-allowed" : "pointer",
          opacity: disabled ? 0.55 : 1,
          animation: pulse && !disabled ? "tcBoostPulse 0.9s ease-in-out infinite" : undefined,
        }}
      >
        {label}
      </button>
      {badge && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
            color: "#ffffff",
            fontFamily: "Courier New, monospace",
            fontWeight: 900,
            fontSize: Math.round(size * 0.26),
            textShadow: "0 0 6px rgba(0,0,0,0.9)",
          }}
        >
          {badge}
        </div>
      )}
      <style>{`
        @keyframes tcBoostPulse {
          0%, 100% { box-shadow: 0 0 14px ${glow}, inset 0 0 18px rgba(0,0,0,0.45); transform: scale(1); }
          50% { box-shadow: 0 0 26px ${glow}, 0 0 40px ${glow}, inset 0 0 18px rgba(0,0,0,0.45); transform: scale(1.05); }
        }
      `}</style>
    </div>
  );
}

export function TouchControls({ visible, boostReady = true, boostCooldown = 0 }: TouchControlsProps) {
  if (!visible) return null;
  const boostDisabled = !boostReady;
  const boostBadge = boostCooldown > 0 ? `${boostCooldown.toFixed(1)}s` : null;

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
        <ControlBtn
          label={boostBadge ? "" : "⚡"}
          controlKey="boost"
          color="#ffcc00"
          glow="rgba(255,204,0,0.65)"
          size={70}
          ariaLabel="Boost"
          disabled={boostDisabled}
          pulse={boostReady}
          badge={boostBadge}
        />
        <ControlBtn label="▲" controlKey="forward" color="#ff2d78" glow="rgba(255,45,120,0.65)" size={104} ariaLabel="Accelerate" />
      </div>
    </div>
  );
}
