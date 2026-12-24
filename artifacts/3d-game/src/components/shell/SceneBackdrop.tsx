import { useEffect, useRef } from "react";
import { AnimatedNeonBackground } from "@/components/AnimatedNeonBackground";
import AnimeBackground from "@/components/AnimeBackground";

export type SceneMood = "cinematic" | "garage" | "calm";

/** The existing VOLTEX artwork, graded per screen: vivid on the menu, quiet behind lists and forms. */
export function SceneBackdrop({ art, mood, className }: { art: "neon" | "anime"; mood: SceneMood; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  // The driving cars use SVG animation, which CSS cannot pause.
  useEffect(() => {
    const svg = ref.current?.querySelector<SVGSVGElement>(":scope > svg");
    if (!svg) return;
    const still = mood === "calm" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) svg.pauseAnimations();
    else svg.unpauseAnimations();
  }, [art, mood]);

  return (
    <div ref={ref} className={`vx-scene ${className ?? ""}`} data-mood={mood} aria-hidden>
      {art === "neon" ? <AnimatedNeonBackground /> : <AnimeBackground />}
    </div>
  );
}
