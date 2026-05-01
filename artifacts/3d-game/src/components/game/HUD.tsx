import { formatTime, TOTAL_LAPS } from "@/lib/trackData";
import type { HudState } from "./Car";

interface HUDProps {
  state: HudState;
}

export default function HUD({ state }: HUDProps) {
  const speedKmh = Math.round(state.speed);
  const boostPercent = state.boostActive
    ? Math.round((state.boostTimer / 3.5) * 100)
    : 0;

  return (
    <div className="absolute inset-0 pointer-events-none z-10">
      {/* Speed display - bottom center */}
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
        <span
          className="font-mono text-xs tracking-widest"
          style={{ color: "hsl(185 90% 55% / 0.6)" }}
        >
          KM/H
        </span>
      </div>

      {/* Lap counter - top center */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1">
        <span
          className="font-mono text-xs tracking-[0.3em] uppercase"
          style={{ color: "hsl(220 15% 50%)" }}
        >
          LAP
        </span>
        <span
          className="font-mono font-black text-3xl tabular-nums"
          style={{
            color: "hsl(210 20% 90%)",
            textShadow: "0 0 15px hsl(210 20% 90% / 0.4)",
          }}
        >
          {Math.min(state.lap, TOTAL_LAPS)}{" "}
          <span style={{ color: "hsl(220 15% 40%)" }}>/</span>{" "}
          <span style={{ color: "hsl(220 15% 40%)", fontSize: "1.5rem" }}>
            {TOTAL_LAPS}
          </span>
        </span>
      </div>

      {/* Timer - top right */}
      <div
        className="absolute top-6 right-6 flex flex-col items-end gap-0.5"
        style={{
          padding: "10px 16px",
          background: "hsl(234 25% 7% / 0.8)",
          border: "1px solid hsl(185 90% 55% / 0.2)",
          backdropFilter: "blur(8px)",
        }}
      >
        <span
          className="font-mono text-xs tracking-widest"
          style={{ color: "hsl(220 15% 45%)" }}
        >
          TIME
        </span>
        <span
          className="font-mono font-bold text-xl tabular-nums"
          style={{ color: "hsl(185 90% 55%)" }}
        >
          {formatTime(state.time)}
        </span>
      </div>

      {/* Boost indicator - bottom right */}
      <div
        className="absolute bottom-8 right-6 flex flex-col items-end gap-2"
        style={{
          padding: "12px 16px",
          background: "hsl(234 25% 7% / 0.8)",
          border: `1px solid ${state.boostActive ? "hsl(40 100% 55% / 0.8)" : "hsl(230 25% 20%)"}`,
          backdropFilter: "blur(8px)",
          transition: "border-color 0.2s",
        }}
      >
        <span
          className="font-mono text-xs tracking-widest uppercase"
          style={{ color: state.boostActive ? "hsl(40 100% 55%)" : "hsl(220 15% 40%)" }}
        >
          BOOST
        </span>

        {state.boostActive ? (
          <span
            className="font-mono font-black text-xl boost-active"
            style={{
              color: "hsl(40 100% 55%)",
              textShadow: "0 0 15px hsl(40 100% 55%)",
            }}
          >
            ACTIVE!
          </span>
        ) : (
          <span
            className="font-mono text-sm"
            style={{ color: "hsl(220 15% 55%)" }}
          >
            COLLECT PAD
          </span>
        )}

        {/* Boost bar */}
        {state.boostActive && (
          <div
            className="w-24 h-2 rounded-sm overflow-hidden"
            style={{ background: "hsl(230 25% 15%)" }}
          >
            <div
              className="h-full transition-all"
              style={{
                width: `${boostPercent}%`,
                background: "linear-gradient(90deg, hsl(25 100% 55%), hsl(45 100% 55%))",
                boxShadow: "0 0 8px hsl(40 100% 55%)",
              }}
            />
          </div>
        )}
      </div>

      {/* Off-track warning */}
      <OffTrackWarning />

      {/* Controls hint - bottom left */}
      <div
        className="absolute bottom-8 left-6 font-mono text-xs space-y-0.5"
        style={{ color: "hsl(220 15% 30%)" }}
      >
        <p>W/↑ ACCELERATE</p>
        <p>S/↓ BRAKE</p>
        <p>A/← D/→ STEER</p>
      </div>

      {/* Speed bar - thin strip at bottom */}
      <div
        className="absolute bottom-0 left-0 right-0 h-1"
        style={{ background: "hsl(234 25% 10%)" }}
      >
        <div
          className="h-full transition-all duration-100"
          style={{
            width: `${Math.min(100, (speedKmh / 120) * 100)}%`,
            background: state.boostActive
              ? "linear-gradient(90deg, hsl(25 100% 55%), hsl(45 100% 55%))"
              : "linear-gradient(90deg, hsl(185 90% 35%), hsl(185 90% 55%))",
            boxShadow: state.boostActive
              ? "0 0 8px hsl(40 100% 55%)"
              : "0 0 8px hsl(185 90% 55%)",
          }}
        />
      </div>

      {/* Scan line effect */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.02]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.5) 2px, rgba(0,0,0,0.5) 4px)",
        }}
      />
    </div>
  );
}

function OffTrackWarning() {
  return null;
}
