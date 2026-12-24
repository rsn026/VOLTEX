import { useRef, type CSSProperties, type ReactNode } from "react";
import { CarArt } from "@/components/CarArt";
import { TRACK_SVGS } from "@/components/TrackArt";
import type { NavTarget } from "@/components/shell/nav";
import { Segments } from "@/components/vx/ui";
import { CARS } from "@/lib/carDefs";
import {
  CHAMPIONSHIP_TOTAL,
  getChampionshipLevels,
  isLevelCompleted,
  isLevelUnlocked,
  loadChampionship,
} from "@/lib/championship";
import { IconFlag, IconNetwork, IconTrophy } from "@/lib/icons";
import { MAPS } from "@/lib/maps";
import { titleCase } from "@/lib/utils";
import { useMenuKeys } from "@/lib/useMenuKeys";

/** Track artwork filling its box, cropped from the centre. */
function TrackFill({ index }: { index: number }) {
  const Svg = TRACK_SVGS[index] ?? TRACK_SVGS[0];
  return (
    <span className="absolute left-1/2 top-1/2 block aspect-[220/100] h-full -translate-x-1/2 -translate-y-1/2">
      <Svg />
    </span>
  );
}

interface ModeCardProps {
  id: NavTarget;
  tone: string;
  title: string;
  Icon: typeof IconFlag;
  art: ReactNode;
  children: ReactNode;
  onNavigate: (target: NavTarget) => void;
}

function ModeCard({ id, tone, title, Icon, art, children, onNavigate }: ModeCardProps) {
  return (
    <button
      type="button"
      className="vx-panel vx-mode"
      style={{ "--tone": tone } as CSSProperties}
      data-testid={`mode-${id}`}
      onClick={() => onNavigate(id)}
    >
      <span className="vx-mode-art vx-clip" aria-hidden>
        {art}
      </span>
      <span className="vx-mode-body">
        <span className="flex items-center gap-3">
          <Icon size={26} color="var(--tone)" />
          <span className="vx-heading text-[clamp(17px,1.7vw,25px)] !font-extrabold">{title}</span>
        </span>
        {children}
      </span>
    </button>
  );
}

export default function PlayScreen({ onNavigate }: { onNavigate: (target: NavTarget) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useMenuKeys(ref);

  const champ = loadChampionship();
  const next = getChampionshipLevels().find(
    (l) => isLevelUnlocked(l.level, champ) && !isLevelCompleted(l.level, champ),
  );
  const nextTrack = next ? MAPS.findIndex((m) => m.id === next.mapId) : 0;

  return (
    <div ref={ref} className="vx-page vx-modes">
      <ModeCard
        id="championship"
        tone="var(--vx-gold)"
        title="Championship"
        Icon={IconTrophy}
        onNavigate={onNavigate}
        art={
          <>
            <TrackFill index={nextTrack} />
            <span className="vx-mode-shade" />
            {next && (
              <span className="vx-num absolute bottom-2 left-5 text-[clamp(64px,8vw,120px)] !font-black text-gold" style={{ textShadow: "0 4px 20px rgb(4 6 14 / .9)" }}>
                {String(next.level).padStart(2, "0")}
              </span>
            )}
          </>
        }
      >
        <span className="text-[17px] text-ink-2">
          {next ? `Next: level ${next.level}, ${titleCase(next.mapName)}, ${next.difficulty.toLowerCase()}` : "Every level complete"}
        </span>
        <span className="flex items-center gap-3">
          <Segments on={champ.completed.length} total={CHAMPIONSHIP_TOTAL} color="var(--vx-gold)" className="min-w-0 flex-1 !gap-[2px]" />
          <span className="vx-label whitespace-nowrap">
            {champ.completed.length} of {CHAMPIONSHIP_TOTAL}
          </span>
        </span>
      </ModeCard>

      <ModeCard
        id="freeRace"
        tone="var(--vx-cyan)"
        title="Free race"
        Icon={IconFlag}
        onNavigate={onNavigate}
        art={
          <>
            <span className="absolute inset-y-0 -inset-x-[14%] flex -skew-x-12 gap-1">
              {MAPS.map((m, i) => (
                <span key={m.id} className="relative h-full flex-1 overflow-hidden">
                  <span className="absolute inset-y-0 -inset-x-10 skew-x-12">
                    <TrackFill index={i} />
                  </span>
                </span>
              ))}
            </span>
            <span className="vx-mode-shade" />
          </>
        }
      >
        <span className="text-[17px] text-ink-2">Pick any track and set the difficulty.</span>
      </ModeCard>

      <ModeCard
        id="multiplayer"
        tone="var(--vx-magenta)"
        title="Multiplayer"
        Icon={IconNetwork}
        onNavigate={onNavigate}
        art={
          <>
            <span className="vx-grid-floor" />
            {[...CARS].reverse().map((car, i) => (
              <CarArt key={car.id} car={car} className="absolute w-[62%]" style={{ left: `${3 + i * 16}%`, top: `${8 + i * 23}%` }} />
            ))}
          </>
        }
      >
        <span className="text-[17px] text-ink-2">Create a room, or join friends with a code.</span>
      </ModeCard>
    </div>
  );
}
