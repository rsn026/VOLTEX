import type { ReactNode } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SceneBackdrop, type SceneMood } from "./SceneBackdrop";
import { StatusBar } from "./StatusBar";
import type { NavTarget } from "./nav";

const SCENES: Partial<Record<NavTarget, { art: "neon" | "anime"; mood: SceneMood }>> = {
  home: { art: "neon", mood: "cinematic" },
  play: { art: "neon", mood: "garage" },
  garage: { art: "neon", mood: "garage" },
  multiplayer: { art: "anime", mood: "calm" },
  leaderboard: { art: "anime", mood: "calm" },
};

interface ShellProps {
  active: NavTarget;
  backTo: NavTarget;
  balance: number;
  onNavigate: (target: NavTarget) => void;
  children: ReactNode;
}

/** Backdrop and HUD around every screen except the race itself. */
export default function Shell({ active, backTo, balance, onNavigate, children }: ShellProps) {
  const scene = SCENES[active] ?? { art: "neon", mood: "calm" };
  return (
    <TooltipProvider delayDuration={250}>
      <div className="vx-shell select-none" data-screen={active}>
        <SceneBackdrop art={scene.art} mood={scene.mood} />
        <StatusBar active={active} backTo={backTo} balance={balance} onNavigate={onNavigate} />
        <main key={active} className="vx-content">
          {children}
        </main>
      </div>
    </TooltipProvider>
  );
}
