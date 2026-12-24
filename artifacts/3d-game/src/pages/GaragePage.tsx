import { useEffect, useRef, useState } from "react";
import { refreshWallet, useWallet } from "@/lib/wallet";
import { CarArt } from "@/components/CarArt";
import { Button, Panel, SectionHead, Segments, StatBar, Tag } from "@/components/vx/ui";
import { IconCredits } from "@/lib/icons";
import { toast } from "@/lib/toast";
import { CARS, getCarById, getEffectiveStats, type CarDef } from "@/lib/carDefs";
import {
  loadEconomy,
  purchaseCar,
  selectCar,
  upgradeStat,
  getUpgradeCost,
  MAX_UPGRADE_LEVEL,
  type EconomyState,
  type CarUpgrades,
  type PurchaseResult,
} from "@/lib/economy";

interface GaragePageProps {
  /** Keeps the status bar in step with what is spent here. */
  onBalanceChange: (balance: number) => void;
}

const STAT_MAX = { speed: 110, acceleration: 47, handling: 3.0 };
const NO_UPGRADES: CarUpgrades = { speed: 0, acceleration: 0, handling: 0 };

const STATS: {
  stat: keyof CarUpgrades;
  label: string;
  unit: string;
  read: (car: CarDef, up: CarUpgrades) => number;
  format: (v: number) => string;
}[] = [
  {
    stat: "speed",
    label: "Top speed",
    unit: "km/h",
    read: (car, up) => getEffectiveStats(car, up).maxSpeed,
    format: (v) => String(Math.round(v * 3.6)),
  },
  {
    stat: "acceleration",
    label: "Acceleration",
    unit: "m/s²",
    read: (car, up) => getEffectiveStats(car, up).acceleration,
    format: (v) => v.toFixed(1),
  },
  {
    stat: "handling",
    label: "Handling",
    unit: "rad/s",
    read: (car, up) => getEffectiveStats(car, up).turnSpeed,
    format: (v) => v.toFixed(2),
  },
];

export default function GaragePage({ onBalanceChange }: GaragePageProps) {
  const [eco, setEco] = useState<EconomyState>(loadEconomy);
  const wallet = useWallet();
  const buying = useRef(false);

  // Pick up credits bought or spent on another device.
  useEffect(() => {
    void refreshWallet();
  }, []);
  useEffect(() => {
    setEco(loadEconomy());
  }, [wallet]);

  const car = getCarById(eco.selectedCarId);
  const upgrades = eco.upgrades[eco.selectedCarId] ?? NO_UPGRADES;

  const purchase = async (run: () => Promise<PurchaseResult>, title: string, detail: string, price: number) => {
    if (buying.current) return;
    buying.current = true;
    const result = await run();
    buying.current = false;
    setEco(result.state);
    onBalanceChange(result.state.balance);
    if (result.success) {
      toast.success(title, detail);
      return;
    }
    const short = price - result.state.balance;
    if (short > 0) {
      toast.error("Not enough credits", `You need ${short.toLocaleString()} CR more.`);
    } else {
      toast.error("Purchase failed", result.error);
    }
  };

  const handleCar = (target: CarDef) => {
    if (eco.ownedCarIds.includes(target.id)) {
      setEco(selectCar(target.id));
    } else {
      void purchase(() => purchaseCar(target.id, target.price), `${target.name} is yours`, "It is now your active car.", target.price);
    }
  };

  const handleUpgrade = (stat: keyof CarUpgrades, label: string) => {
    if (upgrades[stat] >= MAX_UPGRADE_LEVEL) {
      toast.warning("Already at max level");
      return;
    }
    const level = upgrades[stat];
    void purchase(
      () => upgradeStat(eco.selectedCarId, stat),
      `${label} upgraded`,
      `${car.name} is now at level ${level + 1} of ${MAX_UPGRADE_LEVEL}.`,
      getUpgradeCost(stat, level),
    );
  };

  return (
    <div className="vx-page mx-auto grid max-w-[1320px] content-stretch gap-5 lg:grid-cols-[minmax(0,1fr)_350px] xl:grid-cols-[minmax(0,1fr)_410px]">
      {/* Stage and roster */}
      <div className="flex min-w-0 flex-col gap-5">
        <div className="relative flex min-h-[240px] flex-1 flex-col">
          <div>
            <h2 className="vx-heading text-[clamp(22px,2.6vw,36px)] !font-extrabold" data-testid="text-active-car">{car.name}</h2>
            <p className="mt-1 text-[17px] text-ink-2">{car.tagline}</p>
          </div>
          <div key={car.id} className="relative flex min-h-0 flex-1 items-end justify-center pt-4">
            <CarArt car={car} className="vx-car-in max-h-[44vh] w-full max-w-[640px]" />
            <span
              aria-hidden
              className="vx-car-sweep absolute bottom-[5%] left-[8%] right-[8%] h-[3px] origin-left"
              style={{ background: `linear-gradient(90deg, transparent, ${car.glowColor}, transparent)` }}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {CARS.map((c) => {
            const owned = eco.ownedCarIds.includes(c.id);
            const active = c.id === eco.selectedCarId;
            const up = eco.upgrades[c.id] ?? NO_UPGRADES;
            const total = up.speed + up.acceleration + up.handling;
            const affordable = eco.balance >= c.price;
            return (
              <button
                key={c.id}
                type="button"
                className="vx-panel flex min-w-0 flex-col gap-2.5 px-3 py-3"
                data-selected={active}
                aria-pressed={active}
                aria-label={owned ? `Select ${c.name}` : `Buy ${c.name} for ${c.price.toLocaleString()} credits`}
                data-testid={`button-car-${c.id}`}
                onClick={() => handleCar(c)}
              >
                <span className="flex w-full items-center gap-2">
                  <span aria-hidden className="h-4 w-1 -skew-x-12" style={{ background: c.accentColor }} />
                  <span className="truncate text-[15px] font-bold xl:text-[17px]">{c.name}</span>
                </span>
                <span className="w-full">
                  <StatBar value={getEffectiveStats(c, up).maxSpeed} max={STAT_MAX.speed} color={active ? "var(--vx-cyan)" : "var(--vx-ink-3)"} />
                </span>
                <span className="flex w-full flex-wrap items-center gap-1.5">
                  {active ? (
                    <Tag color="var(--vx-cyan)">Active</Tag>
                  ) : owned ? (
                    <Tag>Owned</Tag>
                  ) : (
                    <Tag color={affordable ? "var(--vx-gold)" : undefined}>Buy {c.price.toLocaleString()} CR</Tag>
                  )}
                  {owned && total > 0 && <span className="vx-label">+{total} upgrades</span>}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Upgrades */}
      <div className="flex min-w-0 flex-col gap-3">
        <SectionHead title="Upgrades" />
        {STATS.map(({ stat, label, unit, read, format }) => {
          const level = upgrades[stat];
          const isMax = level >= MAX_UPGRADE_LEVEL;
          const cost = isMax ? 0 : getUpgradeCost(stat, level);
          const canAfford = eco.balance >= cost;
          const value = read(car, upgrades);
          const next = isMax ? value : read(car, { ...upgrades, [stat]: level + 1 });
          return (
            <Panel key={stat} className="flex flex-col gap-3 p-4" data-testid={`panel-upgrade-${stat}`}>
              <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2.5">
                <div className="min-w-0">
                  <p className="vx-label">{label}</p>
                  <p className="mt-1.5 whitespace-nowrap">
                    <span className="vx-num text-[26px]">{format(value)}</span>
                    <span className="ml-1.5 text-ink-2">{unit}</span>
                    {!isMax && <span className="ml-2.5 text-[15px] font-bold text-cy">to {format(next)}</span>}
                  </p>
                </div>
                {isMax ? (
                  <Tag color="var(--vx-gold)" className="mb-1.5">Max level</Tag>
                ) : (
                  <Button
                    size="sm"
                    variant={canAfford ? "primary" : "secondary"}
                    disabled={!canAfford}
                    title={canAfford ? undefined : "Not enough credits"}
                    aria-label={`Upgrade ${label} for ${cost.toLocaleString()} credits`}
                    data-testid={`button-upgrade-${stat}`}
                    onClick={() => handleUpgrade(stat, label)}
                  >
                    Upgrade
                    <span className="tabular-nums">{cost.toLocaleString()} CR</span>
                  </Button>
                )}
              </div>
              <StatBar value={value} max={STAT_MAX[stat]} color="var(--vx-cyan)" />
              <div className="flex items-center gap-3">
                <Segments on={level} total={MAX_UPGRADE_LEVEL} className="flex-1" />
                <span className="vx-label">Level {level} of {MAX_UPGRADE_LEVEL}</span>
              </div>
            </Panel>
          );
        })}

        <div className="flex items-start gap-3 px-1 pt-1">
          <IconCredits size={22} color="var(--vx-gold)" style={{ marginTop: 1 }} />
          <p className="text-[15px] leading-snug text-ink-2">
            <span className="font-bold text-ink">Earn credits by racing.</span> 1st place 600 CR, 2nd 400, 3rd 250, finish 100.
          </p>
        </div>
      </div>
    </div>
  );
}
