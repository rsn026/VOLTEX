import { useMemo } from "react";
import { formatTime, TOTAL_LAPS, BOOST_ENERGY_MAX, BOOST_RECHARGE_TIME } from "@/lib/trackData";
import { loadSettings, prettyKeyLabel } from "@/lib/settings";
import { IconBoost } from "@/lib/icons";
import { Segments } from "@/components/vx/ui";
import type { HudState } from "./Car";

interface HUDProps {
  state: HudState;
  /** Touch layout: a smaller dial, clear of the on-screen buttons. */
  touch?: boolean;
}

const LINE_COUNT = 20;
const LINE_COLORS = ["var(--vx-cyan)", "var(--vx-gold)", "var(--vx-ink)"];

// Speedometer: 260° sweep opening downward, max visual speed 220 km/h
const DIAL_MAX = 220;
const DIAL_START = 230;
const DIAL_SWEEP = 260;
const RED_ZONE = 180;
const CX = 100;
const CY = 100;
const R = 86;

function polarToXY(r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: CX + r * Math.cos(rad), y: CY + r * Math.sin(rad) };
}

function arcPath(r: number, startDeg: number, endDeg: number) {
  const s = polarToXY(r, startDeg);
  const e = polarToXY(r, endDeg);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${s.x} ${s.y} A ${r} ${r} 0 ${large} 1 ${e.x} ${e.y}`;
}

const speedToDeg = (kmh: number) => DIAL_START + (kmh / DIAL_MAX) * DIAL_SWEEP;

const TICKS = Array.from({ length: 23 }, (_, i) => {
  const deg = DIAL_START + (i / 22) * DIAL_SWEEP;
  const major = i % 2 === 0;
  return {
    major,
    inner: polarToXY(major ? 71 : 75, deg),
    outer: polarToXY(79, deg),
    label: major && (i * 10) % 40 === 0 ? { ...polarToXY(61, deg), text: i * 10 } : null,
  };
});

export default function HUD({ state, touch = false }: HUDProps) {
  const speedKmh = Math.round(state.speed);
  const boostEnergy = state.boostEnergy ?? BOOST_ENERGY_MAX;
  const energyPercent = Math.round((boostEnergy / BOOST_ENERGY_MAX) * 100);
  const isReady = (state.boostReady ?? energyPercent >= 100) && !state.boostActive;
  const isActive = state.boostActive;
  const isEmpty = energyPercent === 0;
  const cooldownRemaining = isActive
    ? 0
    : Math.max(0, (1 - boostEnergy / BOOST_ENERGY_MAX) * BOOST_RECHARGE_TIME);

  const boostColor = isActive
    ? "var(--vx-gold)"
    : isEmpty
      ? "var(--vx-bad)"
      : isReady
        ? "var(--vx-cyan)"
        : "color-mix(in srgb, var(--vx-cyan) 60%, var(--vx-ink-3))";
  const boostLabel = isActive
    ? "Boosting"
    : isReady
      ? "Boost ready"
      : cooldownRemaining > 0
        ? `Boost in ${cooldownRemaining.toFixed(1)}s`
        : `Boost ${energyPercent}%`;

  const dialPct = Math.min(1, speedKmh / DIAL_MAX);
  const headDeg = DIAL_START + dialPct * DIAL_SWEEP;
  const speedColor = isActive || dialPct > 0.65
    ? dialPct > 0.85 ? "var(--vx-bad)" : "var(--vx-gold)"
    : "var(--vx-cyan)";
  const headInner = polarToXY(69, headDeg);
  const headOuter = polarToXY(94, headDeg);

  const boostKey = useMemo(() => prettyKeyLabel(loadSettings().keys.boost), []);

  // Speed lines for boost FX
  const speedLines = useMemo(
    () =>
      Array.from({ length: LINE_COUNT }, (_, i) => {
        const angle = (i / LINE_COUNT) * Math.PI * 2;
        const inner = 28 + (i % 3) * 4;
        const outer = 52 + (i % 5) * 6;
        return {
          x1: 50 + Math.cos(angle) * inner,
          y1: 50 + Math.sin(angle) * inner,
          x2: 50 + Math.cos(angle) * outer,
          y2: 50 + Math.sin(angle) * outer,
          delay: (i / LINE_COUNT) * 0.18,
        };
      }),
    [],
  );

  return (
    <div className="pointer-events-none absolute inset-0 z-10 select-none">
      <style>{`
        @keyframes speedLine {
          0%, 100% { opacity: 0; }
          25% { opacity: 1; }
          75% { opacity: .5; }
        }
      `}</style>

      {/* Boost screen-space FX */}
      {isActive && (
        <>
          <svg className="absolute inset-0 h-full w-full opacity-45" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
            {speedLines.map((ln, i) => (
              <line
                key={i}
                x1={ln.x1} y1={ln.y1} x2={ln.x2} y2={ln.y2}
                style={{ stroke: LINE_COLORS[i % 3], animation: `speedLine 0.32s ${ln.delay}s ease-in-out infinite` }}
                strokeWidth="0.22"
                strokeLinecap="round"
              />
            ))}
          </svg>
          <div
            className="absolute inset-0"
            style={{ background: "radial-gradient(ellipse at center, transparent 48%, color-mix(in srgb, var(--vx-cyan) 20%, transparent) 100%)" }}
          />
        </>
      )}

      {/* Lap */}
      <div className="race-lap race-chip flex items-baseline gap-2 px-4 py-2" data-testid="hud-lap">
        <span className="vx-label">Lap</span>
        <span className="vx-num text-2xl">
          {Math.min(state.lap, TOTAL_LAPS)}
          <span className="text-base text-ink-2">/{TOTAL_LAPS}</span>
        </span>
      </div>

      {/* Timer */}
      <div className="race-timer race-chip flex items-baseline gap-2.5 px-4 py-2" data-testid="hud-time">
        <span className="vx-label max-sm:hidden">Time</span>
        <span className="font-mono text-2xl leading-none text-ink">{formatTime(state.time)}</span>
      </div>

      {/* Speed and boost */}
      <div className="race-dial" data-touch={touch}>
        <svg viewBox="0 0 200 172" className="block w-full overflow-visible" data-testid="hud-speed">
          <circle cx={CX} cy={CY} r="97" style={{ fill: "var(--vx-hud-fill)" }} />
          <path d={arcPath(R, DIAL_START, DIAL_START + DIAL_SWEEP)} fill="none" style={{ stroke: "var(--vx-line)" }} strokeWidth="7" />
          <path
            d={arcPath(R, speedToDeg(RED_ZONE), DIAL_START + DIAL_SWEEP)}
            fill="none"
            style={{ stroke: "color-mix(in srgb, var(--vx-bad) 50%, transparent)" }}
            strokeWidth="7"
          />
          {dialPct > 0 && (
            <path d={arcPath(R, DIAL_START, headDeg)} fill="none" style={{ stroke: speedColor, transition: "stroke .3s" }} strokeWidth="7" />
          )}
          {TICKS.map((t, i) => (
            <g key={i}>
              <line
                x1={t.inner.x} y1={t.inner.y} x2={t.outer.x} y2={t.outer.y}
                style={{ stroke: t.major ? "var(--vx-ink-2)" : "var(--vx-ink-3)" }}
                strokeWidth={t.major ? 1.6 : 0.8}
              />
              {t.label && !touch && (
                <text
                  x={t.label.x} y={t.label.y}
                  textAnchor="middle" dominantBaseline="middle"
                  fontSize="10.5" style={{ fill: "var(--vx-ink-2)", fontFamily: "var(--app-font-mono)" }}
                >
                  {t.label.text}
                </text>
              )}
            </g>
          ))}
          <line
            x1={headInner.x} y1={headInner.y} x2={headOuter.x} y2={headOuter.y}
            style={{ stroke: "var(--vx-ink)" }}
            strokeWidth="3.5"
          />
          <text
            x={CX} y={CY + 14}
            textAnchor="middle" fontSize={touch ? 52 : 42} fontWeight="800"
            style={{ fill: "var(--vx-ink)", fontFamily: "var(--app-font-display)" }}
          >
            {speedKmh}
          </text>
          <text
            x={CX} y={CY + 34}
            textAnchor="middle" fontSize={touch ? 17 : 14} fontWeight="600"
            style={{ fill: "var(--vx-ink-2)", fontFamily: "var(--app-font-sans)" }}
          >
            km/h
          </text>
        </svg>

        {/* The touch layout shows boost on its own button instead. */}
        {!touch && (
          <div className="race-chip px-3 pb-2.5 pt-2" data-testid="hud-boost">
            <div className="mb-1.5 flex items-center gap-1.5">
              <IconBoost size={15} color={boostColor} />
              <span className="flex-1 whitespace-nowrap text-[14px] font-bold leading-none" style={{ color: isReady || isActive ? boostColor : "var(--vx-ink-2)" }}>
                {boostLabel}
              </span>
              <kbd className="rounded-sm border border-line bg-surface px-1.5 py-0.5 font-sans text-[12px] font-bold leading-none text-ink-2">{boostKey}</kbd>
            </div>
            <div style={isReady ? { animation: "vxPulse 1.2s ease-in-out infinite" } : undefined}>
              <Segments on={Math.floor(energyPercent / 10)} total={10} color={boostColor} />
            </div>
          </div>
        )}
      </div>

      {/* Speed bar */}
      <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-void/60">
        <div className="h-full origin-left" style={{ background: speedColor, transform: `scaleX(${dialPct})`, transition: "transform .1s linear" }} />
      </div>
    </div>
  );
}
