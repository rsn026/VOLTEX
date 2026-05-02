import { useMemo } from "react";
import { formatTime, TOTAL_LAPS, BOOST_ENERGY_MAX } from "@/lib/trackData";
import type { HudState } from "./Car";

interface HUDProps {
  state: HudState;
}

const LINE_COUNT = 20;

export default function HUD({ state }: HUDProps) {
  const speedKmh = Math.round(state.speed);
  const boostEnergy = state.boostEnergy ?? BOOST_ENERGY_MAX;
  const energyPercent = Math.round((boostEnergy / BOOST_ENERGY_MAX) * 100);
  const isReady = energyPercent >= 100;
  const isActive = state.boostActive;
  const isEmpty = energyPercent === 0;

  const energyColor = isActive
    ? "hsl(40 100% 55%)"
    : isReady
    ? "hsl(130 80% 50%)"
    : isEmpty
    ? "hsl(0 80% 50%)"
    : "hsl(185 90% 55%)";

  const energyBarGradient = isActive
    ? "linear-gradient(90deg, hsl(25 100% 55%), hsl(45 100% 55%))"
    : isReady
    ? "linear-gradient(90deg, hsl(120 80% 35%), hsl(130 80% 55%))"
    : isEmpty
    ? "linear-gradient(90deg, hsl(0 80% 35%), hsl(0 80% 50%))"
    : "linear-gradient(90deg, hsl(185 90% 35%), hsl(185 90% 55%))";

  // Pre-compute speed lines (stable across renders, no random)
  const speedLines = useMemo(() => {
    return Array.from({ length: LINE_COUNT }, (_, i) => {
      const angle = (i / LINE_COUNT) * Math.PI * 2;
      const innerPct = 28 + (i % 3) * 4; // 28-36%
      const outerPct = 52 + (i % 5) * 6; // 52-76%
      const cx = 50, cy = 50;
      const x1 = cx + Math.cos(angle) * innerPct;
      const y1 = cy + Math.sin(angle) * innerPct;
      const x2 = cx + Math.cos(angle) * outerPct;
      const y2 = cy + Math.sin(angle) * outerPct;
      const delay = (i / LINE_COUNT) * 0.18;
      return { x1, y1, x2, y2, delay };
    });
  }, []);

  return (
    <div className="absolute inset-0 pointer-events-none z-10">

      {/* ── Boost screen-space FX ────────────────────────────── */}
      {isActive && (
        <>
          {/* Speed lines — radial SVG burst from center */}
          <svg
            className="absolute inset-0 w-full h-full"
            viewBox="0 0 100 100"
            preserveAspectRatio="xMidYMid slice"
            style={{ opacity: 0.55 }}
          >
            <defs>
              <style>{`
                @keyframes speedLine {
                  0%   { opacity: 0; stroke-width: 0.15; }
                  25%  { opacity: 1; stroke-width: 0.35; }
                  75%  { opacity: 0.6; stroke-width: 0.2; }
                  100% { opacity: 0; stroke-width: 0.1; }
                }
              `}</style>
            </defs>
            {speedLines.map((ln, i) => (
              <line
                key={i}
                x1={ln.x1} y1={ln.y1} x2={ln.x2} y2={ln.y2}
                stroke={i % 3 === 0 ? "#00eeff" : i % 3 === 1 ? "#ff8800" : "#ffffff"}
                strokeWidth="0.25"
                strokeLinecap="round"
                style={{
                  animation: `speedLine 0.32s ${ln.delay}s ease-in-out infinite`,
                  transformOrigin: "50% 50%",
                }}
              />
            ))}
          </svg>

          {/* Vignette — orange/blue radial tint on edges */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse at center, transparent 40%, hsl(30 100% 40% / 0.28) 100%)",
              mixBlendMode: "screen",
            }}
          />

          {/* Chromatic aberration — red left edge, blue right edge */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, hsl(0 100% 55% / 0.12) 0%, transparent 18%, transparent 82%, hsl(210 100% 60% / 0.12) 100%)",
            }}
          />

          {/* Top/bottom cyan fringe */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, hsl(185 90% 55% / 0.08) 0%, transparent 14%, transparent 86%, hsl(185 90% 55% / 0.08) 100%)",
            }}
          />

          {/* Subtle motion blur — dark leading edge smear */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(0deg, transparent 0%, hsl(234 25% 4% / 0.12) 100%)",
            }}
          />

          {/* Boost centre glow pulse */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 60% 40% at 50% 50%, hsl(40 100% 55% / 0.06) 0%, transparent 70%)",
              animation: "pulse 0.35s ease-in-out infinite alternate",
            }}
          />
        </>
      )}

      {/* ── Speed display — bottom centre ───────────────────── */}
      <div
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center"
        style={{ filter: "drop-shadow(0 0 10px hsl(185 90% 55%))" }}
      >
        <span
          className="font-mono font-black tabular-nums leading-none"
          style={{
            fontSize: "4rem",
            color: "hsl(185 90% 55%)",
            textShadow: "0 0 20px hsl(185 90% 55%)",
          }}
        >
          {speedKmh}
        </span>
        <span className="font-mono text-xs tracking-widest" style={{ color: "hsl(185 90% 55% / 0.6)" }}>
          KM/H
        </span>
      </div>

      {/* ── Lap counter — top centre ────────────────────────── */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1">
        <span className="font-mono text-xs tracking-[0.3em] uppercase" style={{ color: "hsl(220 15% 50%)" }}>
          LAP
        </span>
        <span
          className="font-mono font-black text-3xl tabular-nums"
          style={{ color: "hsl(210 20% 90%)", textShadow: "0 0 15px hsl(210 20% 90% / 0.4)" }}
        >
          {Math.min(state.lap, TOTAL_LAPS)}{" "}
          <span style={{ color: "hsl(220 15% 40%)" }}>/</span>{" "}
          <span style={{ color: "hsl(220 15% 40%)", fontSize: "1.5rem" }}>{TOTAL_LAPS}</span>
        </span>
      </div>

      {/* ── Timer — top right ───────────────────────────────── */}
      <div
        className="absolute top-6 right-6 flex flex-col items-end gap-0.5"
        style={{
          padding: "10px 16px",
          background: "hsl(234 25% 7% / 0.8)",
          border: "1px solid hsl(185 90% 55% / 0.2)",
          backdropFilter: "blur(8px)",
        }}
      >
        <span className="font-mono text-xs tracking-widest" style={{ color: "hsl(220 15% 45%)" }}>
          TIME
        </span>
        <span className="font-mono font-bold text-xl tabular-nums" style={{ color: "hsl(185 90% 55%)" }}>
          {formatTime(state.time)}
        </span>
      </div>

      {/* ── Boost panel — bottom right ──────────────────────── */}
      <div
        className="absolute bottom-8 right-6 flex flex-col items-end gap-2"
        style={{
          padding: "12px 16px",
          background: "hsl(234 25% 7% / 0.85)",
          border: `1px solid ${isActive ? "hsl(40 100% 55% / 0.8)" : isReady ? "hsl(130 80% 50% / 0.5)" : "hsl(230 25% 20%)"}`,
          backdropFilter: "blur(8px)",
          transition: "border-color 0.2s",
          minWidth: "9rem",
        }}
      >
        <div className="flex items-center gap-2 justify-between w-full">
          <span className="font-mono text-xs tracking-widest uppercase" style={{ color: energyColor, transition: "color 0.2s" }}>
            BOOST
          </span>
          <span className="font-mono text-xs font-bold tabular-nums" style={{ color: energyColor }}>
            {energyPercent}%
          </span>
        </div>

        <div className="w-full h-2.5 rounded-sm overflow-hidden" style={{ background: "hsl(230 25% 12%)", width: "8rem" }}>
          <div
            className="h-full rounded-sm"
            style={{
              width: `${energyPercent}%`,
              background: energyBarGradient,
              boxShadow: isActive ? "0 0 8px hsl(40 100% 55%)" : isReady ? "0 0 6px hsl(130 80% 50%)" : "none",
              transition: "width 0.08s linear, background 0.3s",
            }}
          />
        </div>

        <span
          className="font-mono text-xs"
          style={{
            color: isActive ? "hsl(40 100% 55%)" : isReady ? "hsl(130 80% 55%)" : isEmpty ? "hsl(0 80% 55%)" : "hsl(220 15% 45%)",
            textShadow: isActive ? "0 0 10px hsl(40 100% 55%)" : "none",
            transition: "color 0.2s",
          }}
        >
          {isActive ? "⚡ BOOSTING!" : isReady ? "READY" : isEmpty ? "RECHARGING..." : "HOLD SHIFT"}
        </span>

        <div className="flex items-center gap-1 mt-0.5">
          <span
            className="font-mono px-1.5 py-0.5 rounded"
            style={{ background: "hsl(230 25% 15%)", border: "1px solid hsl(230 25% 25%)", color: "hsl(220 15% 45%)", fontSize: "0.6rem" }}
          >
            SHIFT
          </span>
          <span style={{ color: "hsl(220 15% 30%)", fontSize: "0.6rem", fontFamily: "monospace" }}>or SPACE</span>
        </div>
      </div>

      {/* ── Controls hint — bottom left ──────────────────────── */}
      <div className="absolute bottom-8 left-6 font-mono text-xs space-y-0.5" style={{ color: "hsl(220 15% 30%)" }}>
        <p>W/↑ ACCELERATE</p>
        <p>S/↓ BRAKE</p>
        <p>A/← D/→ STEER</p>
        <p style={{ color: "hsl(40 80% 35%)" }}>SHIFT/SPACE BOOST</p>
      </div>

      {/* ── Speed bar — bottom strip ─────────────────────────── */}
      <div className="absolute bottom-0 left-0 right-0 h-1" style={{ background: "hsl(234 25% 10%)" }}>
        <div
          className="h-full transition-all duration-100"
          style={{
            width: `${Math.min(100, (speedKmh / 120) * 100)}%`,
            background: isActive
              ? "linear-gradient(90deg, hsl(25 100% 55%), hsl(45 100% 55%))"
              : "linear-gradient(90deg, hsl(185 90% 35%), hsl(185 90% 55%))",
            boxShadow: isActive ? "0 0 8px hsl(40 100% 55%)" : "0 0 8px hsl(185 90% 55%)",
          }}
        />
      </div>

      {/* ── Scan lines ───────────────────────────────────────── */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.02]"
        style={{
          backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.5) 2px, rgba(0,0,0,0.5) 4px)",
        }}
      />
    </div>
  );
}
