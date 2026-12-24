import { useEffect, useRef, useState } from "react";
import { MAPS, type MapConfig } from "@/lib/maps";
import { loadEconomy } from "@/lib/economy";
import { getCarById } from "@/lib/carDefs";
import { audioManager } from "@/lib/audioManager";
import { loadSettings } from "@/lib/settings";
import { formatTime, getLeaderboard } from "@/lib/trackData";
import { DIFFICULTY_COLORS } from "@/lib/theme";
import { TRACK_SVGS } from "@/components/TrackArt";
import { getNavItem, type NavTarget } from "@/components/shell/nav";
import { Button, SectionHead, Tag } from "@/components/vx/ui";
import { IconCheck, IconFlag, IconLock, IconTrophy } from "@/lib/icons";
import {
  loadChampionship,
  getChampionshipLevels,
  isLevelUnlocked,
  isLevelCompleted,
  CHAMPIONSHIP_TOTAL,
  type LevelDifficulty,
} from "@/lib/championship";

type Difficulty = "EASY" | "MEDIUM" | "HARD";

interface MenuPageProps {
  view: "main" | "championship" | "freeRace";
  selectedMapId: string;
  onSelectMap: (map: MapConfig) => void;
  onStart: (map: MapConfig, championshipLevel?: number, difficulty?: Difficulty) => void;
  onNavigate: (target: NavTarget) => void;
}

const TRACK_LABELS = ["CITY CIRCUIT", "DESERT HIGHWAY", "MOUNTAIN RALLY", "GLACIER RUN"];

const DIFFICULTIES: { id: Difficulty; label: string; desc: string }[] = [
  { id: "EASY", label: "Easy", desc: "Relaxed pace, forgiving handling" },
  { id: "MEDIUM", label: "Medium", desc: "Balanced challenge, standard grip" },
  { id: "HARD", label: "Hard", desc: "Maximum aggression, razor grip" },
];

export default function MenuPage({ view, ...props }: MenuPageProps) {
  if (view === "championship") return <ChampionshipView {...props} />;
  if (view === "freeRace") return <FreeRaceView {...props} />;
  return <HomeView onNavigate={props.onNavigate} />;
}

type ViewProps = Omit<MenuPageProps, "view">;

/* ─── Main menu ─────────────────────────────────────────────────────────── */

function HomeView({ onNavigate }: Pick<ViewProps, "onNavigate">) {
  const texRef = useRef<HTMLSpanElement>(null);

  /* Title scramble: only the TEX half, once on arrival. */
  useEffect(() => {
    const el = texRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    const WORD = "TEX";
    let it = 0;
    const iv = setInterval(() => {
      el.textContent = WORD.split("")
        .map((_, i) => (i < it ? WORD[i] : CHARS[Math.floor(Math.random() * CHARS.length)]))
        .join("");
      if (it >= WORD.length) clearInterval(iv);
      it += 0.35;
    }, 40);
    return () => clearInterval(iv);
  }, []);

  const champ = loadChampionship();
  const nextLevel = getChampionshipLevels().find(
    (l) => isLevelUnlocked(l.level, champ) && !isLevelCompleted(l.level, champ),
  );
  const car = getCarById(loadEconomy().selectedCarId);
  const best = getLeaderboard()[0];

  const dock: { id: NavTarget; detail: string }[] = [
    { id: "garage", detail: car.name },
    { id: "shop", detail: "Credit packs" },
    { id: "multiplayer", detail: "Create or join" },
    { id: "leaderboard", detail: best ? `Best ${formatTime(best.time)}` : "No times yet" },
    { id: "settings", detail: loadSettings().platform === "mobile" ? "Touch controls" : "Keyboard controls" },
  ];

  return (
    <div className="vx-page flex flex-col items-center !pb-5">
      <div className="mt-[clamp(0px,5vh,64px)] flex w-full max-w-[680px] flex-col items-center">
        <h1
          aria-label="VOLTEX"
          className="font-display font-black leading-none text-ink"
          style={{ fontSize: "clamp(40px, 9vw, 104px)", letterSpacing: "0.04em", textShadow: "0 3px 0 var(--vx-deck), 0 6px 22px rgb(4 6 14 / .9)" }}
        >
          <span aria-hidden>VOL</span>
          <span aria-hidden ref={texRef} className="text-cy">TEX</span>
        </h1>
        <div aria-hidden className="mt-3 h-[3px] w-full max-w-[520px] bg-gradient-to-r from-transparent via-cy to-transparent" />
        <p className="mt-3 text-center text-lg font-semibold text-ink-2">Futuristic racing championship</p>

        <div className="mt-[clamp(20px,5vh,52px)] grid w-full gap-4 sm:grid-cols-2">
          <Button
            variant="primary"
            size="lg"
            className="!justify-start !gap-4 !px-5 !py-4"
            onClick={() => onNavigate("championship")}
            data-testid="button-championship"
          >
            <IconTrophy size={30} />
            <span className="flex flex-col items-start gap-1.5">
              <span className="text-[17px]">Championship</span>
              <span className="font-sans text-[15px] font-bold normal-case tracking-normal opacity-80">
                {nextLevel ? `Next: level ${nextLevel.level}, ${titleCase(nextLevel.mapName)}` : "All levels complete"}
              </span>
            </span>
          </Button>
          <Button
            size="lg"
            className="!justify-start !gap-4 !px-5 !py-4"
            onClick={() => onNavigate("freeRace")}
            data-testid="button-free-race"
          >
            <IconFlag size={30} color="var(--vx-cyan)" />
            <span className="flex flex-col items-start gap-1.5">
              <span className="text-[17px]">Free race</span>
              <span className="font-sans text-[15px] font-semibold normal-case tracking-normal text-ink-2">
                Pick a track and difficulty
              </span>
            </span>
          </Button>
        </div>
      </div>

      <div className="min-h-8 flex-1" />

      {/* Dock: what each area holds for this player right now */}
      <div className="vx-panel grid w-full max-w-[1120px] grid-cols-2 sm:grid-cols-5">
        {dock.map(({ id, detail }) => {
          const { label, Icon } = getNavItem(id);
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              data-testid={`dock-${id}`}
              className="group flex min-w-0 items-center gap-3 border-line/60 px-4 py-3.5 text-left transition-colors hover:bg-cy/10 max-xl:flex-col max-xl:items-start max-xl:gap-1.5 max-sm:last:col-span-2 sm:[&+&]:border-l"
            >
              <Icon size={24} className="text-cy" />
              <span className="w-full min-w-0">
                <span className="block text-[17px] font-bold leading-tight">{label}</span>
                <span className="block truncate text-[15px] leading-tight text-ink-2">{detail}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function titleCase(s: string): string {
  return s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

/* ─── Championship ──────────────────────────────────────────────────────── */

const TIERS: LevelDifficulty[] = ["Easy", "Medium", "Hard"];

function ChampionshipView({ onSelectMap, onStart, onNavigate }: ViewProps) {
  const [champ] = useState(() => loadChampionship());
  const levels = getChampionshipLevels();

  return (
    <div className="vx-page mx-auto flex max-w-[1080px] flex-col gap-5">
      <SectionHead
        title={`${CHAMPIONSHIP_TOTAL} levels`}
        note="Finish a level to unlock the next one."
        action={
          <Button size="sm" onClick={() => onNavigate("freeRace")} data-testid="button-free-race">
            <IconFlag size={16} />
            Free race
          </Button>
        }
      />

      {TIERS.map((tier) => {
        const inTier = levels.filter((l) => l.difficulty === tier);
        const done = inTier.filter((l) => isLevelCompleted(l.level, champ)).length;
        const tone = DIFFICULTY_COLORS[tier.toUpperCase()];
        return (
          <section key={tier} className="grid gap-x-4 gap-y-2 md:grid-cols-[92px_1fr]">
            <div className="flex items-baseline gap-3 border-l-[3px] pl-3 md:flex-col md:justify-center md:gap-1" style={{ borderColor: tone }}>
              <h3 className="vx-heading text-[15px]" style={{ color: tone }}>{tier}</h3>
              <span className="vx-label">{done} of {inTier.length}</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 min-[420px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-7">
              {inTier.map((lvl) => {
                const unlocked = isLevelUnlocked(lvl.level, champ);
                const completed = isLevelCompleted(lvl.level, champ);
                const next = unlocked && !completed && lvl.level === champ.unlockedThrough;
                return (
                  <button
                    key={lvl.level}
                    type="button"
                    className="vx-panel flex min-h-[108px] flex-col justify-between p-3 disabled:cursor-not-allowed"
                    style={!unlocked ? ({ "--fill": "color-mix(in srgb, var(--vx-void) 78%, transparent)" } as React.CSSProperties) : undefined}
                    data-selected={next}
                    data-testid={`button-level-${lvl.level}`}
                    disabled={!unlocked}
                    aria-label={`Level ${lvl.level}, ${lvl.mapName}, ${tier}${completed ? ", complete" : unlocked ? "" : ", locked"}`}
                    onClick={() => {
                      const map = MAPS.find((m) => m.id === lvl.mapId) ?? MAPS[0];
                      onSelectMap(map);
                      audioManager.unlock();
                      onStart(map, lvl.level, lvl.difficulty.toUpperCase() as Difficulty);
                    }}
                  >
                    <span className="flex w-full items-start justify-between">
                      <span className={`vx-num text-[22px] xl:text-[26px] ${next ? "text-cy" : unlocked ? "text-ink" : "text-ink-3"}`}>
                        {String(lvl.level).padStart(2, "0")}
                      </span>
                      {completed && <IconCheck size={18} color="var(--vx-ok)" strokeWidth={2.4} />}
                      {!unlocked && <IconLock size={15} color="var(--vx-ink-3)" />}
                      {next && <span className="text-[14px] font-bold text-cy lg:max-xl:hidden">Next</span>}
                    </span>
                    <span className={`w-full text-[14px] font-semibold leading-tight ${unlocked ? "text-ink-2" : "text-ink-3"}`}>
                      {titleCase(lvl.mapName)}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/* ─── Free race ─────────────────────────────────────────────────────────── */

function FreeRaceView({ selectedMapId, onSelectMap, onStart }: ViewProps) {
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);
  const selectedMap = MAPS.find((m) => m.id === selectedMapId) ?? MAPS[0];

  return (
    <div className="vx-page mx-auto flex max-w-[1080px] flex-col gap-6">
      <section className="flex flex-col gap-3">
        <SectionHead title="Track" />
        <div className="grid grid-cols-1 gap-3.5 min-[480px]:grid-cols-2 lg:grid-cols-4">
          {MAPS.map((map, i) => {
            const selected = map.id === selectedMapId;
            const Svg = TRACK_SVGS[i] ?? TRACK_SVGS[0];
            return (
              <button
                key={map.id}
                type="button"
                className="vx-panel flex flex-col"
                data-selected={selected}
                aria-pressed={selected}
                data-testid={`button-track-${map.id}`}
                onClick={() => onSelectMap(map)}
              >
                <span className="vx-clip relative m-px block aspect-[220/100] self-stretch overflow-hidden bg-void">
                  <Svg />
                  <span className="absolute bottom-1.5 left-2 rounded-sm bg-void/85 px-1.5 text-[13px] font-bold text-ink">
                    {titleCase(TRACK_LABELS[i] ?? map.name)}
                  </span>
                </span>
                <span className="flex flex-1 flex-col gap-1 px-3.5 pb-3.5 pt-2.5">
                  <span className="flex items-center justify-between gap-2">
                    <span className={`vx-heading text-[14px] ${selected ? "!text-cy" : ""}`}>{map.name}</span>
                    {selected && <IconCheck size={17} color="var(--vx-cyan)" strokeWidth={2.4} />}
                  </span>
                  <span className="text-[15px] leading-snug text-ink-2">{map.description}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <SectionHead title="Difficulty" />
        <div className="grid gap-3.5 sm:grid-cols-3">
          {DIFFICULTIES.map(({ id, label, desc }) => {
            const selected = difficulty === id;
            return (
              <button
                key={id}
                type="button"
                className="vx-panel flex flex-col gap-1 px-4 py-3.5"
                data-selected={selected}
                aria-pressed={selected}
                data-testid={`button-difficulty-${id.toLowerCase()}`}
                onClick={() => setDifficulty(id)}
              >
                <span className="flex w-full items-center justify-between">
                  <span className="vx-heading text-[15px]" style={{ color: DIFFICULTY_COLORS[id] }}>{label}</span>
                  {selected && <IconCheck size={17} color="var(--vx-cyan)" strokeWidth={2.4} />}
                </span>
                <span className="text-[15px] leading-snug text-ink-2">{desc}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-x-5 gap-y-3">
        {difficulty && (
          <p className="flex items-center gap-2.5 font-semibold text-ink-2">
            {titleCase(selectedMap.name)}
            <Tag color={DIFFICULTY_COLORS[difficulty]}>{titleCase(difficulty)}</Tag>
          </p>
        )}
        <Button
          variant="primary"
          size="lg"
          className="min-w-[280px] max-sm:w-full"
          disabled={!difficulty}
          data-testid="button-start-race"
          onClick={() => {
            if (!difficulty) return;
            audioManager.unlock();
            onStart(selectedMap, undefined, difficulty);
          }}
        >
          {difficulty && <IconFlag size={19} />}
          {difficulty ? "Start race" : "Choose a difficulty"}
        </Button>
      </div>
    </div>
  );
}
