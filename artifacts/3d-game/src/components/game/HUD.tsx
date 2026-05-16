import { useMemo } from "react";
import { formatTime, TOTAL_LAPS, BOOST_ENERGY_MAX, BOOST_RECHARGE_TIME } from "@/lib/trackData";
import type { HudState } from "./Car";

interface HUDProps {
  state: HudState;
  muted?: boolean;
  onToggleMute?: () => void;
}

const LINE_COUNT = 20;

// Circular arc helpers
function polarToXY(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const s = polarToXY(cx, cy, r, startDeg);
  const e = polarToXY(cx, cy, r, endDeg);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${s.x} ${s.y} A ${r} ${r} 0 ${large} 1 ${e.x} ${e.y}`;
}

export default function HUD({ state, muted = false, onToggleMute }: HUDProps) {
  const speedKmh = Math.round(state.speed);
  const boostEnergy = state.boostEnergy ?? BOOST_ENERGY_MAX;
  const energyPercent = Math.round((boostEnergy / BOOST_ENERGY_MAX) * 100);
  const isReady = (state.boostReady ?? energyPercent >= 100) && !state.boostActive;
  const isActive = state.boostActive;
  const isEmpty = energyPercent === 0;
  const cooldownRemaining = isActive
    ? 0
    : Math.max(0, (1 - boostEnergy / BOOST_ENERGY_MAX) * BOOST_RECHARGE_TIME);
  const cooldownLabel = cooldownRemaining > 0 ? `${cooldownRemaining.toFixed(1)}s` : null;

  const energyColor = isActive
    ? "hsl(40 100% 55%)"
    : isReady
    ? "hsl(130 80% 50%)"
    : isEmpty
    ? "hsl(0 80% 50%)"
    : "hsl(185 90% 55%)";

  // Speedometer arc: 140° to 400° (260° sweep), max visual speed 220 km/h
  const DIAL_MAX = 220;
  const DIAL_START = 140;
  const DIAL_SWEEP = 260;
  const dialPct = Math.min(1, speedKmh / DIAL_MAX);
  const needleDeg = DIAL_START + dialPct * DIAL_SWEEP;

  // Boost arc
  const boostPct = energyPercent / 100;
  const BOOST_START = 225;
  const BOOST_SWEEP = 90;

  // Speed lines for boost FX
  const speedLines = useMemo(() => {
    return Array.from({ length: LINE_COUNT }, (_, i) => {
      const angle = (i / LINE_COUNT) * Math.PI * 2;
      const innerPct = 28 + (i % 3) * 4;
      const outerPct = 52 + (i % 5) * 6;
      const cx = 50, cy = 50;
      const x1 = cx + Math.cos(angle) * innerPct;
      const y1 = cy + Math.sin(angle) * innerPct;
      const x2 = cx + Math.cos(angle) * outerPct;
      const y2 = cy + Math.sin(angle) * outerPct;
      const delay = (i / LINE_COUNT) * 0.18;
      return { x1, y1, x2, y2, delay };
    });
  }, []);

  // Needle tip
  const cx = 100, cy = 100, r = 72;
  const needle = polarToXY(cx, cy, r * 0.88, needleDeg);
  const needleBase1 = polarToXY(cx, cy, 10, needleDeg + 90);
  const needleBase2 = polarToXY(cx, cy, 10, needleDeg - 90);

  // Tick marks
  const ticks = useMemo(() => {
    return Array.from({ length: 23 }, (_, i) => {
      const deg = DIAL_START + (i / 22) * DIAL_SWEEP;
      const isMajor = i % 2 === 0;
      const inner = polarToXY(cx, cy, isMajor ? 56 : 62, deg);
      const outer = polarToXY(cx, cy, 70, deg);
      const speedVal = Math.round((i / 22) * DIAL_MAX);
      return { inner, outer, deg, isMajor, speedVal };
    });
  }, []);

  return (
    <div className="absolute inset-0 pointer-events-none z-10">

      {/* ── Boost screen-space FX ─────────────────────────── */}
      {isActive && (
        <>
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
                style={{ animation: `speedLine 0.32s ${ln.delay}s ease-in-out infinite` }}
              />
            ))}
          </svg>
          <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at center, transparent 40%, hsl(30 100% 40% / 0.28) 100%)", mixBlendMode: "screen" }} />
          <div className="absolute inset-0" style={{ background: "linear-gradient(90deg, hsl(0 100% 55% / 0.12) 0%, transparent 18%, transparent 82%, hsl(210 100% 60% / 0.12) 100%)" }} />
          <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, hsl(185 90% 55% / 0.08) 0%, transparent 14%, transparent 86%, hsl(185 90% 55% / 0.08) 100%)" }} />
          <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 60% 40% at 50% 50%, hsl(40 100% 55% / 0.06) 0%, transparent 70%)", animation: "pulse 0.35s ease-in-out infinite alternate" }} />
        </>
      )}

      {/* ── Circular Speedometer — bottom right ─────────────── */}
      <div className="absolute bottom-6 right-6" style={{ width: 200, height: 200 }}>
        <svg viewBox="0 0 200 200" width="200" height="200" style={{ overflow: "visible" }}>
          <defs>
            <radialGradient id="dialBg" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="hsl(234 25% 10%)" stopOpacity="0.95" />
              <stop offset="100%" stopColor="hsl(234 25% 6%)" stopOpacity="0.98" />
            </radialGradient>
            {/* Carbon fiber pattern */}
            <pattern id="carbon" x="0" y="0" width="8" height="8" patternUnits="userSpaceOnUse">
              <rect width="8" height="8" fill="hsl(234 15% 9%)" />
              <rect x="0" y="0" width="4" height="4" fill="hsl(234 15% 12%)" opacity="0.7" />
              <rect x="4" y="4" width="4" height="4" fill="hsl(234 15% 12%)" opacity="0.7" />
              <rect x="0" y="0" width="8" height="1" fill="hsl(234 15% 15%)" opacity="0.3" />
              <rect x="0" y="4" width="8" height="1" fill="hsl(234 15% 15%)" opacity="0.3" />
            </pattern>
            <filter id="glow">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
            <filter id="softGlow">
              <feGaussianBlur stdDeviation="1.2" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          {/* Dial background */}
          <circle cx={cx} cy={cy} r="96" fill="url(#carbon)" />
          <circle cx={cx} cy={cy} r="96" fill="none" stroke="hsl(185 90% 55% / 0.15)" strokeWidth="1" />

          {/* Track arc (gray) */}
          <path
            d={arcPath(cx, cy, r, DIAL_START, DIAL_START + DIAL_SWEEP)}
            fill="none"
            stroke="hsl(230 25% 18%)"
            strokeWidth="6"
            strokeLinecap="round"
          />

          {/* Active arc (color based on speed zone) */}
          {dialPct > 0 && (
            <path
              d={arcPath(cx, cy, r, DIAL_START, needleDeg)}
              fill="none"
              stroke={
                dialPct > 0.85
                  ? "hsl(0 90% 55%)"
                  : dialPct > 0.65
                  ? "hsl(45 100% 55%)"
                  : "hsl(185 90% 55%)"
              }
              strokeWidth="6"
              strokeLinecap="round"
              filter="url(#softGlow)"
              style={{ transition: "stroke 0.3s" }}
            />
          )}

          {/* Tick marks */}
          {ticks.map((t, i) => (
            <g key={i}>
              <line
                x1={t.inner.x} y1={t.inner.y}
                x2={t.outer.x} y2={t.outer.y}
                stroke={t.isMajor ? "hsl(210 20% 55%)" : "hsl(230 25% 30%)"}
                strokeWidth={t.isMajor ? 1.5 : 0.8}
              />
              {t.isMajor && t.speedVal % 40 === 0 && (
                <text
                  x={polarToXY(cx, cy, 48, t.deg).x}
                  y={polarToXY(cx, cy, 48, t.deg).y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="9"
                  fill="hsl(210 20% 50%)"
                  fontFamily="'Share Tech Mono', monospace"
                >
                  {t.speedVal}
                </text>
              )}
            </g>
          ))}

          {/* Red zone arc (> 180 km/h) */}
          <path
            d={arcPath(cx, cy, r, DIAL_START + (180 / DIAL_MAX) * DIAL_SWEEP, DIAL_START + DIAL_SWEEP)}
            fill="none"
            stroke="hsl(0 80% 40% / 0.45)"
            strokeWidth="6"
            strokeLinecap="round"
          />

          {/* Needle */}
          <polygon
            points={`${needle.x},${needle.y} ${needleBase1.x},${needleBase1.y} ${needleBase2.x},${needleBase2.y}`}
            fill={isActive ? "hsl(40 100% 55%)" : "hsl(185 90% 65%)"}
            filter="url(#softGlow)"
            style={{ transition: "fill 0.15s" }}
          />
          {/* Needle center hub */}
          <circle cx={cx} cy={cy} r="8" fill="hsl(234 25% 18%)" stroke="hsl(185 90% 55% / 0.5)" strokeWidth="1.5" />
          <circle cx={cx} cy={cy} r="3" fill={isActive ? "hsl(40 100% 65%)" : "hsl(185 90% 65%)"} />

          {/* Speed number */}
          <text
            x={cx} y={cy + 22}
            textAnchor="middle"
            fontSize="28"
            fontWeight="900"
            fontFamily="'Share Tech Mono', monospace"
            fill={isActive ? "hsl(40 100% 60%)" : "hsl(185 90% 60%)"}
            filter="url(#softGlow)"
          >
            {speedKmh}
          </text>
          <text
            x={cx} y={cy + 34}
            textAnchor="middle"
            fontSize="7"
            fontFamily="'Share Tech Mono', monospace"
            fill="hsl(185 90% 40%)"
            letterSpacing="2"
          >
            KM/H
          </text>

          {/* Boost arc — small arc bottom-left of dial */}
          <path
            d={arcPath(cx, cy, 84, BOOST_START, BOOST_START + BOOST_SWEEP)}
            fill="none"
            stroke="hsl(230 25% 18%)"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {boostPct > 0 && (
            <path
              d={arcPath(cx, cy, 84, BOOST_START, BOOST_START + boostPct * BOOST_SWEEP)}
              fill="none"
              stroke={energyColor}
              strokeWidth={isReady ? 5 : 4}
              strokeLinecap="round"
              filter={isReady || isActive ? "url(#softGlow)" : "none"}
              style={isReady ? { animation: "boostReadyPulse 0.9s ease-in-out infinite" } : undefined}
            />
          )}
          {isReady && (
            <circle
              cx={cx} cy={cy} r="92"
              fill="none"
              stroke="hsl(130 80% 55%)"
              strokeWidth="1.5"
              opacity="0.55"
              style={{ animation: "boostReadyRing 1.1s ease-out infinite" }}
            />
          )}
          <text x={cx - 28} y={cy + 56} textAnchor="middle" fontSize="6.5" fontFamily="'Share Tech Mono', monospace" fill={energyColor} letterSpacing="1"
            style={isReady ? { animation: "boostReadyPulse 0.9s ease-in-out infinite" } : undefined}
          >
            {isActive ? "BOOST" : isReady ? "READY" : cooldownLabel ?? `${energyPercent}%`}
          </text>
          <style>{`
            @keyframes boostReadyPulse {
              0%, 100% { opacity: 0.7; }
              50% { opacity: 1; }
            }
            @keyframes boostReadyRing {
              0% { r: 88; opacity: 0.6; }
              100% { r: 100; opacity: 0; }
            }
          `}</style>
        </svg>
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
          background: "hsl(234 25% 7% / 0.85)",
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

      {/* ── Boost key hint — bottom right above dial ─────────── */}
      <div
        className="absolute pointer-events-none font-mono text-xs flex items-center gap-1"
        style={{ bottom: "214px", right: "82px", color: "hsl(220 15% 30%)" }}
      >
        <span style={{ background: "hsl(230 25% 15%)", border: "1px solid hsl(230 25% 25%)", padding: "1px 5px", fontSize: "0.55rem" }}>
          SHIFT
        </span>
        <span style={{ fontSize: "0.55rem" }}>BOOST</span>
      </div>

      {/* ── Controls hint — bottom left ────────────────────── */}
      <div className="absolute bottom-8 left-6 font-mono text-xs space-y-0.5" style={{ color: "hsl(220 15% 28%)" }}>
        <p>W/↑ ACCELERATE</p>
        <p>S/↓ BRAKE</p>
        <p>A/← D/→ STEER</p>
        <p style={{ color: "hsl(40 80% 32%)" }}>SHIFT/SPACE BOOST</p>
      </div>

      {/* ── Mute button — bottom left above hints ────────────── */}
      {onToggleMute && (
        <button
          onClick={onToggleMute}
          className="absolute pointer-events-auto font-mono text-xs px-2 py-1 transition-all hover:scale-105 active:scale-95"
          style={{
            bottom: "110px",
            left: "24px",
            background: "hsl(234 25% 8% / 0.85)",
            border: `1px solid ${muted ? "hsl(0 60% 45% / 0.5)" : "hsl(185 90% 55% / 0.3)"}`,
            color: muted ? "hsl(0 60% 55%)" : "hsl(185 90% 55%)",
            backdropFilter: "blur(6px)",
          }}
        >
          {muted ? "🔇 MUTED" : "🔊 SOUND"}
        </button>
      )}

      {/* ── Speed bar — bottom strip ─────────────────────────── */}
      <div className="absolute bottom-0 left-0 right-0 h-1" style={{ background: "hsl(234 25% 10%)" }}>
        <div
          className="h-full transition-all duration-100"
          style={{
            width: `${Math.min(100, (speedKmh / 220) * 100)}%`,
            background: isActive
              ? "linear-gradient(90deg, hsl(25 100% 55%), hsl(45 100% 55%))"
              : "linear-gradient(90deg, hsl(185 90% 35%), hsl(185 90% 55%))",
            boxShadow: isActive ? "0 0 8px hsl(40 100% 55%)" : "0 0 8px hsl(185 90% 55%)",
          }}
        />
      </div>

      {/* ── Scan lines ─────────────────────────────────────── */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.02]"
        style={{ backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.5) 2px, rgba(0,0,0,0.5) 4px)" }}
      />
    </div>
  );
}
