import { useEffect, useRef } from "react";

interface MenuPageProps {
  onStart: () => void;
  onMultiplayer: () => void;
  onLeaderboard: () => void;
}

export default function MenuPage({ onStart, onMultiplayer, onLeaderboard }: MenuPageProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    let frame = 0;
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
      frame++;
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

      <div className="relative z-10 flex flex-col items-center gap-8">
        {/* Subtitle */}
        <p
          className="text-sm font-mono tracking-[0.4em] uppercase"
          style={{ color: "hsl(185 90% 55%)" }}
        >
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

        {/* Race info */}
        <div
          className="font-mono text-sm text-center space-y-1"
          style={{ color: "hsl(220 15% 55%)" }}
        >
          <p>3 LAPS &bull; SPEED BOOSTS &bull; LEADERBOARD</p>
          <p>WASD OR ARROW KEYS TO DRIVE</p>
        </div>

        {/* Buttons */}
        <div className="flex flex-col gap-4 mt-4">
          <button
            onClick={onStart}
            className="px-12 py-4 font-mono font-bold text-lg tracking-widest uppercase transition-all duration-200 hover:scale-105 active:scale-95"
            style={{
              background: "hsl(185 90% 55%)",
              color: "hsl(234 25% 7%)",
              clipPath: "polygon(12px 0%, 100% 0%, calc(100% - 12px) 100%, 0% 100%)",
              boxShadow: "0 0 30px hsl(185 90% 55% / 0.6)",
            }}
          >
            START RACE
          </button>

          <button
            onClick={onMultiplayer}
            className="px-12 py-3 font-mono font-bold text-base tracking-widest uppercase transition-all duration-200 hover:scale-105 active:scale-95"
            style={{
              background: "transparent",
              color: "#ff00ff",
              border: "1px solid #ff00ff88",
              clipPath: "polygon(12px 0%, 100% 0%, calc(100% - 12px) 100%, 0% 100%)",
              boxShadow: "0 0 16px #ff00ff44",
            }}
          >
            2 PLAYER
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
        <div
          className="mt-8 grid grid-cols-3 gap-1 font-mono text-xs"
          style={{ color: "hsl(220 15% 40%)" }}
        >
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
