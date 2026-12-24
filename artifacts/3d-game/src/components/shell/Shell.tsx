import { useState, type ReactNode } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useIsMobile } from "@/hooks/use-mobile";
import { SceneBackdrop, type SceneMood } from "./SceneBackdrop";
import { Sidebar } from "./Sidebar";
import { StatusBar } from "./StatusBar";
import type { NavTarget } from "./nav";

const STORAGE_KEY = "voltex_sidebar_collapsed";

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

const SCENES: Partial<Record<NavTarget, { art: "neon" | "anime"; mood: SceneMood }>> = {
  home: { art: "neon", mood: "cinematic" },
  garage: { art: "neon", mood: "garage" },
  multiplayer: { art: "anime", mood: "calm" },
  leaderboard: { art: "anime", mood: "calm" },
};

interface ShellProps {
  active: NavTarget;
  balance: number;
  onBack: () => void;
  onNavigate: (target: NavTarget) => void;
  children: ReactNode;
}

/** Sidebar, status bar and backdrop around every screen except the race itself. */
export default function Shell({ active, balance, onBack, onNavigate, children }: ShellProps) {
  const [preferCollapsed, setPreferCollapsed] = useState(readCollapsed);
  const isNarrow = useIsMobile();
  const collapsed = preferCollapsed || isNarrow;
  const scene = SCENES[active] ?? { art: "neon", mood: "calm" };

  const toggle = () => {
    const next = !preferCollapsed;
    setPreferCollapsed(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {
      /* ignore quota / privacy errors */
    }
  };

  return (
    <TooltipProvider delayDuration={250}>
      <div className="vx-shell select-none" data-collapsed={collapsed}>
        <SceneBackdrop art={scene.art} mood={scene.mood} />
        <Sidebar active={active} collapsed={collapsed} canExpand={!isNarrow} onToggle={toggle} onNavigate={onNavigate} />
        <div className="vx-main">
          <StatusBar active={active} balance={balance} onBack={onBack} onNavigate={onNavigate} />
          <main key={active} className="vx-content">
            {children}
          </main>
        </div>
      </div>
    </TooltipProvider>
  );
}
