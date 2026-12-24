import { useEffect, useRef, type ReactNode } from "react";
import { IconBoost, IconLeft, IconRight, IconUp } from "@/lib/icons";
import { setTouchInput, type TouchControlKey } from "@/lib/touchInput";

interface TouchControlsProps {
  visible: boolean;
  boostReady?: boolean;
  boostCooldown?: number;
}

interface BtnProps {
  label: ReactNode;
  controlKey: TouchControlKey;
  color: string;
  size: number;
  ariaLabel: string;
  disabled?: boolean;
  pulse?: boolean;
  badge?: string | null;
}

const IDLE_ON = "color-mix(in srgb, var(--vx-void) 58%, transparent)";
const IDLE_OFF = "color-mix(in srgb, var(--vx-void) 40%, transparent)";

function ControlBtn({ label, controlKey, color, size, ariaLabel, disabled, pulse, badge }: BtnProps) {
  const heldRef = useRef(false);

  const press = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    heldRef.current = true;
    setTouchInput(controlKey, true);
    e.currentTarget.style.transform = "scale(0.92)";
    e.currentTarget.style.background = `color-mix(in srgb, ${color} 34%, var(--vx-void))`;
  };

  const release = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.style.transform = "scale(1)";
    e.currentTarget.style.background = disabled ? IDLE_OFF : IDLE_ON;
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

  const effectiveColor = disabled ? "var(--vx-ink-3)" : color;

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
          background: disabled ? IDLE_OFF : IDLE_ON,
          border: `2px solid ${effectiveColor}`,
          color: effectiveColor,
          lineHeight: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          userSelect: "none",
          WebkitUserSelect: "none",
          WebkitTapHighlightColor: "transparent",
          touchAction: "none",
          transition: "transform 0.08s ease, background 0.08s ease, border-color 0.2s ease, color 0.2s ease",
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
            color: "var(--vx-ink)",
            fontFamily: "var(--app-font-mono)",
            fontSize: Math.round(size * 0.26),
            textShadow: "0 0 6px rgba(0,0,0,0.9)",
          }}
        >
          {badge}
        </div>
      )}
      <style>{`
        @keyframes tcBoostPulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.05); }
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
      data-silent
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
        <ControlBtn label={<IconLeft size={44} strokeWidth={2} />} controlKey="left" color="var(--vx-cyan)" size={86} ariaLabel="Steer left" />
        <ControlBtn label={<IconRight size={44} strokeWidth={2} />} controlKey="right" color="var(--vx-cyan)" size={86} ariaLabel="Steer right" />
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
          label={boostBadge ? null : <IconBoost size={32} />}
          controlKey="boost"
          color="var(--vx-gold)"
          size={70}
          ariaLabel="Boost"
          disabled={boostDisabled}
          pulse={boostReady}
          badge={boostBadge}
        />
        <ControlBtn label={<IconUp size={56} strokeWidth={2} />} controlKey="forward" color="var(--vx-magenta)" size={104} ariaLabel="Accelerate" />
      </div>
    </div>
  );
}
