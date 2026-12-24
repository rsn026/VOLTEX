import { getLeaderboard, formatTime, type LeaderboardEntry } from "@/lib/trackData";
import { MAPS } from "@/lib/maps";
import { rankColor } from "@/lib/theme";
import { Button, EmptyState, Panel, SectionHead } from "@/components/vx/ui";
import { IconFlag, IconMedal, IconPodium, IconTrophy } from "@/lib/icons";

function trackName(entry: LeaderboardEntry): string | undefined {
  return MAPS.find((m) => m.id === entry.mapId)?.name;
}

export default function LeaderboardPage({ onRace }: { onRace: () => void }) {
  const [best, ...rest] = getLeaderboard();

  if (!best) {
    return (
      <div className="vx-page mx-auto flex max-w-[760px] flex-col justify-center">
        <EmptyState
          icon={<IconPodium size={44} />}
          title="No times on the board"
          text="Finish a solo race and save your name to set the first record."
          action={
            <Button variant="primary" onClick={onRace} data-testid="button-start-first-race">
              <IconFlag size={17} />
              Choose a race
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="vx-page mx-auto flex max-w-[860px] flex-col gap-4">
      <SectionHead title="Fastest times" note="Top 10 on this device" />

      <Panel
        className="flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-5"
        style={{
          "--edge": "color-mix(in srgb, var(--vx-gold) 65%, transparent)",
          "--fill": "color-mix(in srgb, var(--vx-gold) 7%, var(--vx-deck))",
        } as React.CSSProperties}
        data-testid="row-record-1"
      >
        <IconTrophy size={40} color="var(--vx-gold)" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-2xl font-bold leading-tight">{best.name}</p>
          <p className="text-ink-2">{[trackName(best), best.date].filter(Boolean).join(", ")}</p>
        </div>
        <p className="font-mono text-[34px] leading-none text-gold sm:text-[42px]">{formatTime(best.time)}</p>
      </Panel>

      {rest.length > 0 && (
        <Panel>
          <ol>
            {rest.map((entry, i) => {
              const place = i + 2;
              return (
                <li
                  key={i}
                  data-testid={`row-record-${place}`}
                  className="grid grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-x-3 border-line/60 px-5 py-3 [&+&]:border-t md:grid-cols-[36px_minmax(0,1fr)_170px_110px_120px]"
                >
                  <span className="vx-num grid place-items-center text-[15px]" style={{ color: rankColor(place) }}>
                    {place <= 3 ? <IconMedal size={24} color={rankColor(place)} /> : place}
                    {place <= 3 && <span className="sr-only">{place}</span>}
                  </span>
                  <span className="truncate text-[17px] font-semibold">{entry.name}</span>
                  <span className="truncate text-ink-2 max-md:hidden">{trackName(entry) ?? ""}</span>
                  <span className="text-ink-2 max-md:hidden">{entry.date}</span>
                  <span className="text-right font-mono text-xl text-cy">{formatTime(entry.time)}</span>
                </li>
              );
            })}
          </ol>
        </Panel>
      )}
    </div>
  );
}
