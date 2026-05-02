import { useEffect, useRef } from "react";
import { MAPS, type MapConfig } from "@/lib/maps";
import { loadEconomy } from "@/lib/economy";
import { getCarById } from "@/lib/carDefs";

interface MenuPageProps {
  selectedMapId: string;
  onSelectMap: (map: MapConfig) => void;
  onStart: (map: MapConfig) => void;
  onLeaderboard: () => void;
  onMultiplayer: () => void;
  onGarage: () => void;
  balance: number;
}

const DIFFICULTY_COLOR: Record<string, string> = {
  Easy: "hsl(120 60% 55%)",
  Medium: "hsl(45 100% 55%)",
  Hard: "hsl(0 80% 60%)",
};

export default function MenuPage({ selectedMapId, onSelectMap, onStart, onLeaderboard, onMultiplayer, onGarage, balance }: MenuPageProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const selectedMap = MAPS.find((m) => m.id === selectedMapId) ?? MAPS[0];

  const eco = loadEconomy();
  const activeCar = getCarById(eco.selectedCarId);

  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%";
    const original = "HYPER DRIVE";
    let iteration = 0;

    const interval = setInterval(() => {
      el.textContent = original
        .split("")
        .map((letter, index) => {
          if (index < iteration) return original[index];
          if (letter === " ") return " ";
          return chars[Math.floor(Math.random() * chars.length)];
        })
        .join("");
      if (iteration >= original.length) clearInterval(interval);
      iteration += 0.4;
    }, 40);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden bg-background">
      {/* Animated grid background */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(hsl(185 90% 55% / 0.3) 1px, transparent 1px), linear-gradient(90deg, hsl(185 90% 55% / 0.3) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
          transform: "perspective(400px) rotateX(60deg) translateY(-30%)",
          transformOrigin: "center bottom",
        }}
      />

      {/* Glow orb */}
      <div
        className="absolute w-96 h-96 rounded-full opacity-10 blur-3xl"
        style={{ background: "hsl(185 90% 55%)" }}
      />

      {/* Balance / active car badge — top right */}
      <div className="absolute top-5 right-6 flex items-center gap-3">
        <button
          onClick={onGarage}
          className="flex items-center gap-2 px-3 py-2 font-mono text-xs tracking-widest uppercase transition-all hover:scale-105 active:scale-95"
          style={{
            background: "hsl(234 25% 11%)",
            border: `1px solid ${activeCar.accentColor}44`,
            color: activeCar.accentColor,
          }}
        >
          <div
            className="w-2 h-2 rounded-sm"
            style={{ background: activeCar.accentColor, boxShadow: `0 0 5px ${activeCar.accentColor}` }}
          />
          {activeCar.name}
        </button>
        <div
          className="flex items-center gap-1.5 px-3 py-2"
          style={{ background: "hsl(234 25% 11%)", border: "1px solid hsl(45 100% 55% / 0.35)" }}
        >
          <span className="font-mono text-xs tracking-widest" style={{ color: "hsl(220 15% 45%)" }}>CR</span>
          <span
            className="font-mono font-bold text-sm tabular-nums"
            style={{ color: "hsl(45 100% 55%)" }}
          >
            {balance.toLocaleString()}
          </span>
        </div>
      </div>

      <div className="relative z-10 flex flex-col items-center gap-6">
        {/* Subtitle */}
        <p className="text-sm font-mono tracking-[0.4em] uppercase" style={{ color: "hsl(185 90% 55%)" }}>
          Futuristic Racing Championship
        </p>

        {/* Title */}
        <h1
          ref={titleRef}
          className="text-7xl font-black tracking-tight select-none"
          style={{
            color: "hsl(185 90% 55%)",
            textShadow: "0 0 20px hsl(185 90% 55%), 0 0 60px hsl(185 90% 55% / 0.5)",
            fontFamily: "monospace",
            letterSpacing: "0.05em",
          }}
        >
          HYPER DRIVE
        </h1>

        {/* Decorative line */}
        <div className="flex items-center gap-4 w-80">
          <div className="flex-1 h-px" style={{ background: "hsl(185 90% 55% / 0.4)" }} />
          <div className="w-2 h-2 rotate-45" style={{ background: "hsl(185 90% 55%)" }} />
          <div className="flex-1 h-px" style={{ background: "hsl(185 90% 55% / 0.4)" }} />
        </div>

        {/* Map selection */}
        <div className="flex flex-col items-center gap-3 w-full max-w-xl">
          <p className="font-mono text-xs tracking-[0.3em] uppercase" style={{ color: "hsl(220 15% 45%)" }}>
            Select Map
          </p>
          <div className="grid grid-cols-3 gap-3 w-full px-4">
            {MAPS.map((map) => {
              const isSelected = map.id === selectedMapId;
              return (
                <button
                  key={map.id}
                  onClick={() => onSelectMap(map)}
                  className="flex flex-col items-center gap-2 p-3 transition-all duration-200 hover:scale-105 active:scale-95 text-left"
                  style={{
                    background: isSelected ? `hsl(234 25% 14%)` : "hsl(234 25% 9%)",
                    border: isSelected ? `1.5px solid ${map.accentColor}` : "1.5px solid hsl(230 25% 20%)",
                    boxShadow: isSelected ? `0 0 16px ${map.accentColor}55` : "none",
                  }}
                >
                  <div className="w-full h-8 rounded-sm flex items-center justify-center gap-2 overflow-hidden" style={{ background: map.trackColor }}>
                    <div className="h-full w-3" style={{ background: map.edgeColorLeft, opacity: 0.9 }} />
                    <div className="flex-1" />
                    <div className="h-full w-3" style={{ background: map.edgeColorRight, opacity: 0.9 }} />
                  </div>
                  <span
                    className="font-mono font-bold text-xs tracking-widest w-full"
                    style={{ color: isSelected ? map.accentColor : "hsl(210 20% 70%)" }}
                  >
                    {map.name}
                  </span>
                  <span
                    className="font-mono text-xs w-full leading-tight"
                    style={{ color: "hsl(220 15% 40%)", fontSize: "0.6rem" }}
                  >
                    {map.description}
                  </span>
                  <span
                    className="font-mono font-bold text-xs"
                    style={{ color: DIFFICULTY_COLOR[map.difficulty] }}
                  >
                    {map.difficulty}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Buttons */}
        <div className="flex flex-col gap-3 mt-1">
          <button
            onClick={() => onStart(selectedMap)}
            className="px-12 py-4 font-mono font-bold text-lg tracking-widest uppercase transition-all duration-200 hover:scale-105 active:scale-95"
            style={{
              background: selectedMap.accentColor,
              color: "hsl(234 25% 7%)",
              clipPath: "polygon(12px 0%, 100% 0%, calc(100% - 12px) 100%, 0% 100%)",
              boxShadow: `0 0 30px ${selectedMap.accentColor}99`,
            }}
          >
            START RACE
          </button>

          <button
            onClick={onGarage}
            className="px-12 py-3 font-mono font-bold text-base tracking-widest uppercase transition-all duration-200 hover:scale-105 active:scale-95"
            style={{
              background: "transparent",
              color: "hsl(45 100% 60%)",
              border: "1px solid hsl(45 100% 55% / 0.55)",
              clipPath: "polygon(12px 0%, 100% 0%, calc(100% - 12px) 100%, 0% 100%)",
              boxShadow: "0 0 10px hsl(45 100% 55% / 0.15)",
            }}
          >
            GARAGE
          </button>

          <button
            onClick={onMultiplayer}
            className="px-12 py-3 font-mono font-bold text-base tracking-widest uppercase transition-all duration-200 hover:scale-105 active:scale-95"
            style={{
              background: "transparent",
              color: "hsl(270 80% 75%)",
              border: "1px solid hsl(270 80% 60% / 0.6)",
              clipPath: "polygon(12px 0%, 100% 0%, calc(100% - 12px) 100%, 0% 100%)",
              boxShadow: "0 0 10px hsl(270 80% 60% / 0.2)",
            }}
          >
            MULTIPLAYER
          </button>

          <button
            onClick={onLeaderboard}
            className="px-12 py-3 font-mono font-bold text-base tracking-widest uppercase transition-all duration-200 hover:scale-105 active:scale-95"
            style={{
              background: "transparent",
              color: "hsl(185 90% 55%)",
              border: "1px solid hsl(185 90% 55% / 0.5)",
              clipPath: "polygon(12px 0%, 100% 0%, calc(100% - 12px) 100%, 0% 100%)",
            }}
          >
            LEADERBOARD
          </button>
        </div>

        {/* Controls hint */}
        <div className="grid grid-cols-3 gap-1 font-mono text-xs" style={{ color: "hsl(220 15% 40%)" }}>
          <div />
          <div
            className="flex items-center justify-center w-10 h-10 mx-auto border"
            style={{ borderColor: "hsl(230 25% 25%)", background: "hsl(234 25% 12%)" }}
          >
            W
          </div>
          <div />
          <div
            className="flex items-center justify-center w-10 h-10 border"
            style={{ borderColor: "hsl(230 25% 25%)", background: "hsl(234 25% 12%)" }}
          >
            A
          </div>
          <div
            className="flex items-center justify-center w-10 h-10 border"
            style={{ borderColor: "hsl(230 25% 25%)", background: "hsl(234 25% 12%)" }}
          >
            S
          </div>
          <div
            className="flex items-center justify-center w-10 h-10 border"
            style={{ borderColor: "hsl(230 25% 25%)", background: "hsl(234 25% 12%)" }}
          >
            D
          </div>
        </div>
      </div>
    </div>
  );
}
