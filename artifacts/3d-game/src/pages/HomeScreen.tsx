import { useEffect, useRef } from "react";
import type { NavTarget } from "@/components/shell/nav";
import { IconRight } from "@/lib/icons";
import { useMenuKeys } from "@/lib/useMenuKeys";

const ITEMS: { id: NavTarget; label: string }[] = [
  { id: "play", label: "Play" },
  { id: "garage", label: "Garage" },
  { id: "shop", label: "Shop" },
  { id: "leaderboard", label: "Records" },
];

export default function HomeScreen({ onNavigate }: { onNavigate: (target: NavTarget) => void }) {
  const texRef = useRef<HTMLSpanElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  useMenuKeys(menuRef);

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

  return (
    <div className="vx-home">
      <div className="vx-home-menu">
        <h1 aria-label="VOLTEX" className="vx-logo">
          <span aria-hidden>VOL</span>
          <span aria-hidden ref={texRef} className="text-cy">TEX</span>
        </h1>
        <nav ref={menuRef} aria-label="Main menu" className="flex flex-col gap-2.5">
          {ITEMS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className="vx-btn vx-menu-item"
              data-variant={id === "play" ? "primary" : undefined}
              data-testid={`menu-${id}`}
              onClick={() => onNavigate(id)}
            >
              {label}
              <IconRight size={id === "play" ? 30 : 22} strokeWidth={2.2} className="vx-menu-arrow" />
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
