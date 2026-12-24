import type { ReactNode } from "react";
import { TOTAL_LAPS } from "@/lib/trackData";
import { rankColor } from "@/lib/theme";
import { Button, Dot, Panel } from "@/components/vx/ui";
import { IconBoost, IconHome, IconPlay, IconRestart } from "@/lib/icons";

export interface StandingRow {
  id: string;
  name: string;
  color: string;
  lap: number;
  isPlayer: boolean;
  boosting?: boolean;
}

/** Live order in the top-left corner. Same panel for solo and multiplayer. */
export function LiveStandings({ rows }: { rows: StandingRow[] }) {
  return (
    <ol className="race-standings race-chip pointer-events-none z-[11] w-[176px] select-none py-1" data-testid="hud-standings">
      {rows.map((row, i) => (
        <li
          key={row.id}
          className={`flex h-7 items-center gap-2 px-2.5 text-[15px] leading-none ${row.isPlayer ? "bg-cy/15 font-bold text-cy" : "font-semibold text-ink"}`}
        >
          <span className="vx-num w-4 text-center text-[13px]" style={{ color: rankColor(i + 1) }}>{i + 1}</span>
          <Dot color={row.isPlayer ? "var(--vx-cyan)" : row.color} />
          <span className="min-w-0 flex-1 truncate">{row.name}</span>
          {row.boosting && <IconBoost size={14} color="var(--vx-gold)" />}
          <span className="text-[14px] font-semibold text-ink-2">L{row.lap}</span>
        </li>
      ))}
    </ol>
  );
}

/** Start gantry: one lamp per second, then all of them switch to go. */
export function Countdown({ count, title, detail }: { count: number; title: string; detail?: ReactNode }) {
  const go = count === 0;
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-5 pb-[12vh] [@media(max-height:480px)]:gap-3 [@media(max-height:480px)]:pb-0 [@media(max-height:480px)]:pt-14" role="status">
      <div className="race-chip px-5 py-2.5 text-center">
        <p className="vx-heading text-lg">{title}</p>
        {detail && <p className="text-[15px] text-ink-2">{detail}</p>}
      </div>
      <div className="race-chip flex gap-3 px-4 py-3" aria-hidden>
        {[3, 2, 1].map((n) => {
          const lit = go || count <= n;
          const color = go ? "var(--vx-cyan)" : "var(--vx-bad)";
          return (
            <span
              key={n}
              className="h-9 w-9 rounded-full border-2 border-line"
              style={{
                background: lit ? color : "var(--vx-void)",
                borderColor: lit ? color : undefined,
                filter: lit ? `drop-shadow(0 0 8px ${color})` : undefined,
              }}
            />
          );
        })}
      </div>
      <p
        key={count}
        className="font-display text-[clamp(88px,20vh,150px)] font-black leading-none"
        style={{
          color: go ? "var(--vx-cyan)" : "var(--vx-ink)",
          textShadow: go
            ? "0 0 34px color-mix(in srgb, var(--vx-cyan) 60%, transparent), 0 4px 18px rgb(4 6 14 / .8)"
            : "0 4px 18px rgb(4 6 14 / .85)",
          animation: "vxCount .5s ease-out both",
        }}
        data-testid="text-countdown"
      >
        {go ? "GO" : count}
      </p>
    </div>
  );
}

export function PauseMenu({ onResume, onRestart, onMenu }: { onResume: () => void; onRestart: () => void; onMenu: () => void }) {
  return (
    <div className="race-overlay absolute inset-0 z-40 flex items-center justify-center p-4">
      <Panel className="flex w-full max-w-[360px] flex-col gap-3 p-6" style={{ "--cut": "16px" } as React.CSSProperties}>
        <h2 className="vx-heading mb-2 text-center text-3xl !font-extrabold">Paused</h2>
        <Button variant="primary" size="lg" onClick={onResume} data-testid="button-resume">
          <IconPlay size={18} />
          Resume
        </Button>
        <Button onClick={onRestart} className="!min-h-12" data-testid="button-restart">
          <IconRestart size={18} />
          Restart
        </Button>
        <Button variant="ghost" onClick={onMenu} className="!min-h-12" data-testid="button-main-menu">
          <IconHome size={18} />
          Main menu
        </Button>
        <p className="mt-1 text-center text-[15px] text-ink-2">Press P or Esc to resume</p>
      </Panel>
    </div>
  );
}

/** One line of a finishing order. */
export function ResultRow({ place, name, color, isPlayer, value }: { place: number; name: string; color: string; isPlayer: boolean; value: string }) {
  return (
    <li className={`flex items-center gap-3 border-line/60 px-4 py-2.5 [&+&]:border-t ${isPlayer ? "bg-cy/10" : ""}`}>
      <span className="vx-num w-6 text-center text-[17px]" style={{ color: rankColor(place) }}>{place}</span>
      <Dot color={color} />
      <span className={`min-w-0 flex-1 truncate text-[17px] ${isPlayer ? "font-bold text-cy" : "font-semibold"}`}>{name}</span>
      <span className="font-mono text-[17px] text-ink-2">{value}</span>
    </li>
  );
}

export const lapsLabel = (lap: number) => `L${lap}/${TOTAL_LAPS}`;
