import { useState } from "react";
import { AnimatedNeonBackground } from "@/components/AnimatedNeonBackground";
import { IconArrowLeft } from "@/lib/icons";
import { CARS, getCarById, getEffectiveStats } from "@/lib/carDefs";
import {
  loadEconomy,
  purchaseCar,
  selectCar,
  upgradeStat,
  getUpgradeCost,
  MAX_UPGRADE_LEVEL,
  type EconomyState,
  type CarUpgrades,
} from "@/lib/economy";

interface GaragePageProps {
  onBack: () => void;
}

const STAT_MAX = { speed: 58, acceleration: 37, handling: 3.0 };

function StatBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = Math.min(1, value / max);
  return (
    <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "hsl(230 25% 18%)" }}>
      <div
        className="h-full rounded-full transition-all duration-300"
        style={{ width: `${pct * 100}%`, background: color, boxShadow: `0 0 6px ${color}` }}
      />
    </div>
  );
}

function UpgradeDots({ level, max, color }: { level: number; max: number; color: string }) {
  return (
    <div className="flex gap-1">
      {Array.from({ length: max }).map((_, i) => (
        <div
          key={i}
          className="w-3 h-3 rounded-sm"
          style={{
            background: i < level ? color : "hsl(230 25% 18%)",
            boxShadow: i < level ? `0 0 4px ${color}` : "none",
            border: `1px solid ${i < level ? color : "hsl(230 25% 25%)"}`,
          }}
        />
      ))}
    </div>
  );
}

export default function GaragePage({ onBack }: GaragePageProps) {
  const [eco, setEco] = useState<EconomyState>(loadEconomy);
  const [flash, setFlash] = useState<{ msg: string; ok: boolean } | null>(null);

  const selectedCar = getCarById(eco.selectedCarId);
  const selectedUpgrades: CarUpgrades = eco.upgrades[eco.selectedCarId] ?? {
    speed: 0,
    acceleration: 0,
    handling: 0,
  };
  const effectiveStats = getEffectiveStats(selectedCar, selectedUpgrades);

  const showFlash = (msg: string, ok = true) => {
    setFlash({ msg, ok });
    setTimeout(() => setFlash(null), 2000);
  };

  const handleBuy = (carId: string, price: number) => {
    const result = purchaseCar(carId, price);
    if (result.success) {
      setEco(result.state);
      showFlash("Car purchased!");
    } else {
      showFlash("Not enough credits!", false);
    }
  };

  const handleSelect = (carId: string) => {
    setEco(selectCar(carId));
  };

  const handleUpgrade = (stat: keyof CarUpgrades) => {
    const level = selectedUpgrades[stat];
    if (level >= MAX_UPGRADE_LEVEL) {
      showFlash("Already at max level!", false);
      return;
    }
    const result = upgradeStat(eco.selectedCarId, stat);
    if (result.success) {
      setEco(result.state);
      showFlash("Upgrade applied!");
    } else {
      showFlash("Not enough credits!", false);
    }
  };

  const upgrades: { stat: keyof CarUpgrades; label: string; value: number; max: number }[] = [
    { stat: "speed", label: "MAX SPEED", value: effectiveStats.maxSpeed, max: STAT_MAX.speed },
    { stat: "acceleration", label: "ACCEL", value: effectiveStats.acceleration, max: STAT_MAX.acceleration },
    { stat: "handling", label: "HANDLING", value: effectiveStats.turnSpeed, max: STAT_MAX.handling },
  ];

  return (
    <div className="relative w-full h-full flex flex-col overflow-hidden">
      {/* Animated neon background (cars, buildings, road, particles) */}
      <AnimatedNeonBackground />
      {/* Dark overlay to preserve UI readability over the busy animation */}
      <div className="absolute inset-0 pointer-events-none" style={{ background: "linear-gradient(135deg, rgba(5,3,20,0.62) 0%, rgba(10,4,28,0.45) 50%, rgba(5,3,20,0.62) 100%)", zIndex: 6 }} />
      {/* Subtle scanline / grid overlay */}
      <div
        className="absolute inset-0 opacity-[0.06] pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(rgba(185,100,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(185,100,255,0.5) 1px, transparent 1px)",
          backgroundSize: "50px 50px",
        }}
      />

      <div className="relative z-10 flex flex-col h-full">
        {/* Header */}
        <div
          className="flex items-center justify-between px-8 py-4"
          style={{ borderBottom: "1px solid rgba(185,100,255,0.25)", background: "rgba(5,3,20,0.55)", backdropFilter: "blur(8px)" }}
        >
          <button
            onClick={onBack}
            className="btn-glow font-display text-sm tracking-widest uppercase px-4 py-2 flex items-center gap-2"
            style={{
              background: "rgba(0,220,255,0.08)",
              color: "hsl(185 90% 65%)",
              border: "1px solid hsl(185 90% 55% / 0.5)",
              clipPath: "polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)",
              textShadow: "0 0 10px hsl(185 90% 55% / 0.6)",
              fontWeight: 700,
              letterSpacing: "0.22em",
            }}
          >
            <IconArrowLeft size={14} color="hsl(185 90% 65%)" glow="hsl(185 90% 55% / 0.6)" className="icon-shine" />
            BACK
          </button>

          <div className="flex items-center gap-2">
            <span className="font-mono text-xs tracking-widest uppercase" style={{ color: "rgba(200,160,255,0.7)", letterSpacing: "0.4em" }}>
              GARAGE
            </span>
          </div>

          <div
            className="flex items-center gap-2 px-4 py-2"
            style={{ background: "rgba(5,3,20,0.7)", border: "1px solid hsl(45 100% 55% / 0.5)", backdropFilter: "blur(4px)" }}
          >
            <span className="font-mono text-xs tracking-widest" style={{ color: "rgba(255,200,80,0.6)" }}>
              CR
            </span>
            <span
              className="font-mono font-black text-lg tabular-nums"
              style={{ color: "hsl(45 100% 60%)", textShadow: "0 0 12px hsl(45 100% 55% / 0.8)" }}
            >
              {eco.balance.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Left: Car roster */}
          <div
            className="w-80 flex-shrink-0 flex flex-col gap-0 overflow-y-auto"
            style={{ borderRight: "1px solid rgba(185,100,255,0.2)", background: "rgba(5,3,20,0.6)", backdropFilter: "blur(12px)" }}
          >
            <p
              className="font-mono text-xs tracking-[0.3em] uppercase px-6 pt-5 pb-3"
              style={{ color: "rgba(185,100,255,0.6)" }}
            >
              SELECT CAR
            </p>
            {CARS.map((car) => {
              const isOwned = eco.ownedCarIds.includes(car.id);
              const isSelected = eco.selectedCarId === car.id;
              const carUpgrades: CarUpgrades = eco.upgrades[car.id] ?? {
                speed: 0,
                acceleration: 0,
                handling: 0,
              };
              const stats = getEffectiveStats(car, carUpgrades);
              const totalUpgrades = carUpgrades.speed + carUpgrades.acceleration + carUpgrades.handling;

              return (
                <button
                  key={car.id}
                  onClick={() => (isOwned ? handleSelect(car.id) : handleBuy(car.id, car.price))}
                  className="flex flex-col gap-2 px-5 py-4 text-left transition-all duration-150 hover:brightness-110"
                  style={{
                    background: isSelected
                      ? `rgba(185,100,255,0.12)`
                      : "transparent",
                    borderBottom: "1px solid rgba(185,100,255,0.12)",
                    borderLeft: isSelected ? `3px solid ${car.accentColor}` : "3px solid transparent",
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="font-mono font-bold text-sm tracking-wider"
                      style={{ color: isSelected ? car.accentColor : "hsl(210 20% 75%)", textShadow: isSelected ? `0 0 8px ${car.accentColor}88` : "none" }}
                    >
                      {car.name}
                    </span>
                    {isOwned ? (
                      <span
                        className="font-mono text-xs px-2 py-0.5"
                        style={{
                          background: isSelected ? car.accentColor + "22" : "rgba(185,100,255,0.1)",
                          color: isSelected ? car.accentColor : "hsl(120 60% 60%)",
                          border: `1px solid ${isSelected ? car.accentColor + "55" : "hsl(120 60% 55% / 0.4)"}`,
                        }}
                      >
                        {isSelected ? "ACTIVE" : "OWNED"}
                      </span>
                    ) : (
                      <span
                        className="font-mono text-xs font-bold px-2 py-0.5"
                        style={{
                          color: eco.balance >= car.price ? "hsl(45 100% 60%)" : "rgba(150,120,180,0.5)",
                          border: `1px solid ${eco.balance >= car.price ? "hsl(45 100% 55% / 0.5)" : "rgba(150,120,180,0.2)"}`,
                        }}
                      >
                        {car.price.toLocaleString()} CR
                      </span>
                    )}
                  </div>

                  <p className="font-mono text-xs leading-tight" style={{ color: "rgba(185,100,255,0.5)", fontSize: "0.6rem" }}>
                    {car.tagline}
                  </p>

                  <div className="flex items-center gap-2">
                    <StatBar value={stats.maxSpeed} max={STAT_MAX.speed} color={car.accentColor} />
                    {isOwned && totalUpgrades > 0 && (
                      <span className="font-mono text-xs" style={{ color: car.accentColor, fontSize: "0.55rem" }}>
                        +{totalUpgrades}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Upgrade panel for selected car */}
          <div className="flex-1 flex flex-col overflow-y-auto px-8 py-6 gap-6" style={{ background: "rgba(5,3,20,0.45)", backdropFilter: "blur(6px)" }}>
            {/* Car header */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-3">
                <div
                  className="w-3 h-3 rounded-sm"
                  style={{ background: selectedCar.accentColor, boxShadow: `0 0 12px ${selectedCar.accentColor}, 0 0 24px ${selectedCar.accentColor}55` }}
                />
                <h2
                  className="font-mono font-black text-2xl tracking-wider"
                  style={{ color: selectedCar.accentColor, textShadow: `0 0 24px ${selectedCar.accentColor}88, 0 0 4px ${selectedCar.accentColor}` }}
                >
                  {selectedCar.name}
                </h2>
              </div>
              <p className="font-mono text-xs" style={{ color: "rgba(185,100,255,0.55)" }}>
                {selectedCar.tagline}
              </p>
            </div>

            {/* Stats overview */}
            <div
              className="grid grid-cols-3 gap-3 p-4"
              style={{ background: "rgba(5,3,20,0.65)", border: "1px solid rgba(185,100,255,0.25)", backdropFilter: "blur(8px)" }}
            >
              <div className="flex flex-col gap-1">
                <span className="font-mono text-xs tracking-widest" style={{ color: "rgba(185,100,255,0.55)" }}>
                  TOP SPEED
                </span>
                <span
                  className="font-mono font-bold text-xl tabular-nums"
                  style={{ color: selectedCar.accentColor, textShadow: `0 0 10px ${selectedCar.accentColor}88` }}
                >
                  {Math.round(effectiveStats.maxSpeed * 3.6)}
                  <span className="text-xs ml-1" style={{ color: "rgba(185,100,255,0.4)" }}>km/h</span>
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-mono text-xs tracking-widest" style={{ color: "rgba(185,100,255,0.55)" }}>
                  ACCEL
                </span>
                <span
                  className="font-mono font-bold text-xl tabular-nums"
                  style={{ color: selectedCar.accentColor, textShadow: `0 0 10px ${selectedCar.accentColor}88` }}
                >
                  {effectiveStats.acceleration.toFixed(1)}
                  <span className="text-xs ml-1" style={{ color: "rgba(185,100,255,0.4)" }}>m/s²</span>
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-mono text-xs tracking-widest" style={{ color: "rgba(185,100,255,0.55)" }}>
                  HANDLING
                </span>
                <span
                  className="font-mono font-bold text-xl tabular-nums"
                  style={{ color: selectedCar.accentColor, textShadow: `0 0 10px ${selectedCar.accentColor}88` }}
                >
                  {effectiveStats.turnSpeed.toFixed(2)}
                  <span className="text-xs ml-1" style={{ color: "rgba(185,100,255,0.4)" }}>rad/s</span>
                </span>
              </div>
            </div>

            {/* Upgrade cards */}
            <div>
              <p
                className="font-mono text-xs tracking-[0.3em] uppercase mb-3"
                style={{ color: "rgba(185,100,255,0.55)" }}
              >
                UPGRADES
              </p>
              <div className="flex flex-col gap-3">
                {upgrades.map(({ stat, label, value, max }) => {
                  const level = selectedUpgrades[stat];
                  const isMax = level >= MAX_UPGRADE_LEVEL;
                  const cost = isMax ? 0 : getUpgradeCost(stat, level);
                  const canAfford = eco.balance >= cost;

                  return (
                    <div
                      key={stat}
                      className="flex items-center gap-4 p-4"
                      style={{
                        background: "rgba(5,3,20,0.60)",
                        border: `1px solid ${isMax ? selectedCar.accentColor + "55" : "rgba(185,100,255,0.2)"}`,
                        backdropFilter: "blur(8px)",
                        boxShadow: isMax ? `0 0 12px ${selectedCar.accentColor}22` : "none",
                      }}
                    >
                      <div className="flex flex-col gap-2 flex-1 min-w-0">
                        <div className="flex items-center gap-3">
                          <span
                            className="font-mono font-bold text-xs tracking-widest"
                            style={{ color: "hsl(210 20% 75%)" }}
                          >
                            {label}
                          </span>
                          <UpgradeDots level={level} max={MAX_UPGRADE_LEVEL} color={selectedCar.accentColor} />
                          {isMax && (
                            <span
                              className="font-mono text-xs px-1.5 py-0.5"
                              style={{
                                color: selectedCar.accentColor,
                                border: `1px solid ${selectedCar.accentColor}55`,
                                textShadow: `0 0 6px ${selectedCar.accentColor}`,
                                fontSize: "0.55rem",
                              }}
                            >
                              MAX
                            </span>
                          )}
                        </div>
                        <StatBar value={value} max={max} color={selectedCar.accentColor} />
                      </div>

                      <div className="flex flex-col items-end gap-1.5">
                        {!isMax && (
                          <span
                            className="font-mono text-xs tabular-nums"
                            style={{ color: canAfford ? "hsl(45 100% 60%)" : "rgba(150,120,180,0.5)" }}
                          >
                            {cost.toLocaleString()} CR
                          </span>
                        )}
                        <button
                          onClick={() => handleUpgrade(stat)}
                          disabled={isMax || !canAfford}
                          className="font-mono font-bold text-xs tracking-widest uppercase px-4 py-2 transition-all duration-150 hover:scale-105 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:scale-100"
                          style={{
                            background: isMax || !canAfford ? "rgba(185,100,255,0.08)" : selectedCar.accentColor,
                            color: isMax || !canAfford ? "rgba(185,100,255,0.4)" : "hsl(234 25% 7%)",
                            clipPath: "polygon(6px 0%, 100% 0%, calc(100% - 6px) 100%, 0% 100%)",
                            boxShadow: !isMax && canAfford ? `0 0 16px ${selectedCar.accentColor}88` : "none",
                          }}
                        >
                          {isMax ? "MAXED" : "UPGRADE"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Earn credits hint */}
            <div
              className="px-4 py-3 font-mono text-xs"
              style={{
                background: "rgba(5,3,20,0.65)",
                border: "1px solid rgba(185,100,255,0.18)",
                color: "rgba(185,100,255,0.5)",
                backdropFilter: "blur(8px)",
              }}
            >
              <span style={{ color: "hsl(45 100% 60%)", textShadow: "0 0 8px hsl(45 100% 55% / 0.5)" }}>EARN CREDITS</span> by racing — 1st place: 600 CR · 2nd: 400 CR · 3rd: 250 CR · Finish: 100 CR
            </div>
          </div>
        </div>
      </div>

      {/* Flash message */}
      {flash && (
        <div
          className="absolute bottom-8 left-1/2 -translate-x-1/2 px-6 py-3 font-mono font-bold text-sm tracking-widest pointer-events-none z-50"
          style={{
            background: flash.ok ? "hsl(120 60% 10%)" : "hsl(0 60% 10%)",
            border: `1px solid ${flash.ok ? "hsl(120 60% 45%)" : "hsl(0 60% 45%)"}`,
            color: flash.ok ? "hsl(120 60% 65%)" : "hsl(0 60% 65%)",
            boxShadow: `0 0 20px ${flash.ok ? "hsl(120 60% 45% / 0.3)" : "hsl(0 60% 45% / 0.3)"}`,
          }}
        >
          {flash.msg}
        </div>
      )}
    </div>
  );
}
