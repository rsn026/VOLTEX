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
  Easy: "#39ff14",
  Medium: "#ffb300",
  Hard: "#ff3c3c",
};

const DIFFICULTY_GLOW: Record<string, string> = {
  Easy: "#39ff1466",
  Medium: "#ffb30066",
  Hard: "#ff3c3c66",
};

function CityTrackSVG() {
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="citysky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#03030f" />
          <stop offset="100%" stopColor="#0a0a2a" />
        </linearGradient>
        <linearGradient id="cityfloor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#05051a" />
          <stop offset="100%" stopColor="#010108" />
        </linearGradient>
        <filter id="glow1">
          <feGaussianBlur stdDeviation="1.5" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <rect width="200" height="120" fill="url(#citysky)" />
      {/* Buildings */}
      <rect x="0" y="55" width="18" height="65" fill="#0d0d20" />
      <rect x="3" y="58" width="2" height="3" fill="#00ffff" opacity="0.9" />
      <rect x="7" y="62" width="2" height="2" fill="#00ffff" opacity="0.6" />
      <rect x="3" y="66" width="2" height="2" fill="#00ffff" opacity="0.7" />
      <rect x="10" y="60" width="2" height="2" fill="#ff00aa" opacity="0.8" />
      <rect x="10" y="64" width="2" height="2" fill="#ff00aa" opacity="0.6" />

      <rect x="20" y="35" width="24" height="85" fill="#080818" />
      <rect x="21" y="38" width="3" height="4" fill="#00ffff" opacity="0.8" />
      <rect x="25" y="38" width="3" height="4" fill="#00ffff" opacity="0.6" />
      <rect x="29" y="38" width="3" height="4" fill="#00ffff" opacity="0.8" />
      <rect x="21" y="45" width="3" height="4" fill="#ff00aa" opacity="0.7" />
      <rect x="25" y="45" width="3" height="4" fill="#ff00aa" opacity="0.5" />
      <rect x="29" y="45" width="3" height="4" fill="#ff00aa" opacity="0.7" />
      <rect x="21" y="52" width="3" height="4" fill="#00ffff" opacity="0.5" />
      <rect x="29" y="52" width="3" height="4" fill="#00ffff" opacity="0.5" />
      <rect x="20" y="36" width="24" height="1" fill="#00ffff" opacity="0.6" />

      <rect x="50" y="20" width="30" height="100" fill="#05051a" />
      <rect x="52" y="23" width="4" height="5" fill="#00ffff" opacity="0.9" />
      <rect x="57" y="23" width="4" height="5" fill="#00ffff" opacity="0.7" />
      <rect x="62" y="23" width="4" height="5" fill="#ff00aa" opacity="0.8" />
      <rect x="67" y="23" width="4" height="5" fill="#00ffff" opacity="0.6" />
      <rect x="52" y="31" width="4" height="5" fill="#00ffff" opacity="0.6" />
      <rect x="57" y="31" width="4" height="5" fill="#ff00aa" opacity="0.8" />
      <rect x="62" y="31" width="4" height="5" fill="#00ffff" opacity="0.7" />
      <rect x="67" y="31" width="4" height="5" fill="#00ffff" opacity="0.5" />
      <rect x="52" y="39" width="4" height="5" fill="#ff00aa" opacity="0.5" />
      <rect x="57" y="39" width="4" height="5" fill="#00ffff" opacity="0.4" />
      <rect x="50" y="21" width="30" height="1.5" fill="#00ffff" opacity="0.8" />
      <rect x="50" y="21" width="1.5" height="100" fill="#00ffff" opacity="0.3" />

      <rect x="90" y="40" width="22" height="80" fill="#07071e" />
      <rect x="92" y="43" width="3" height="4" fill="#ff00aa" opacity="0.9" />
      <rect x="96" y="43" width="3" height="4" fill="#ff00aa" opacity="0.7" />
      <rect x="100" y="43" width="3" height="4" fill="#00ffff" opacity="0.8" />
      <rect x="92" y="50" width="3" height="4" fill="#00ffff" opacity="0.6" />
      <rect x="100" y="50" width="3" height="4" fill="#ff00aa" opacity="0.6" />

      <rect x="118" y="30" width="28" height="90" fill="#08081c" />
      <rect x="120" y="33" width="4" height="5" fill="#00ffff" opacity="0.9" />
      <rect x="125" y="33" width="4" height="5" fill="#00ffff" opacity="0.6" />
      <rect x="130" y="33" width="4" height="5" fill="#ff00aa" opacity="0.8" />
      <rect x="120" y="41" width="4" height="5" fill="#ff00aa" opacity="0.7" />
      <rect x="125" y="41" width="4" height="5" fill="#00ffff" opacity="0.8" />
      <rect x="130" y="41" width="4" height="5" fill="#00ffff" opacity="0.5" />
      <rect x="118" y="31" width="28" height="1.5" fill="#ff00aa" opacity="0.7" />

      <rect x="152" y="50" width="20" height="70" fill="#06061a" />
      <rect x="154" y="53" width="3" height="4" fill="#00ffff" opacity="0.8" />
      <rect x="158" y="53" width="3" height="4" fill="#00ffff" opacity="0.6" />
      <rect x="154" y="60" width="3" height="4" fill="#ff00aa" opacity="0.7" />
      <rect x="158" y="60" width="3" height="4" fill="#00ffff" opacity="0.5" />

      <rect x="178" y="45" width="22" height="75" fill="#070718" />
      <rect x="180" y="48" width="3" height="4" fill="#ff00aa" opacity="0.9" />
      <rect x="184" y="48" width="3" height="4" fill="#00ffff" opacity="0.7" />
      <rect x="180" y="55" width="3" height="4" fill="#00ffff" opacity="0.6" />

      {/* Ground / road reflection */}
      <rect x="0" y="88" width="200" height="32" fill="url(#cityfloor)" />
      <rect x="0" y="88" width="200" height="1" fill="#00ffff" opacity="0.15" />

      {/* Track oval outline */}
      <ellipse cx="100" cy="75" rx="80" ry="18" fill="none" stroke="#00ffff" strokeWidth="1.5" opacity="0.7" filter="url(#glow1)" />
      <ellipse cx="100" cy="75" rx="72" ry="12" fill="none" stroke="#00ffff" strokeWidth="0.5" opacity="0.3" />

      {/* Track glow pools */}
      <ellipse cx="20" cy="75" rx="8" ry="4" fill="#00ffff" opacity="0.08" />
      <ellipse cx="180" cy="75" rx="8" ry="4" fill="#ff00aa" opacity="0.08" />

      {/* Car tiny dot on track */}
      <rect x="96" y="57.5" width="8" height="4" rx="1" fill="#00ffff" opacity="0.9" filter="url(#glow1)" />

      {/* Neon reflections on ground */}
      <rect x="0" y="89" width="200" height="31" fill="url(#cityfloor)" opacity="0.5" />
      <rect x="21" y="90" width="1.5" height="18" fill="#00ffff" opacity="0.07" />
      <rect x="51" y="90" width="1.5" height="22" fill="#00ffff" opacity="0.1" />
      <rect x="119" y="90" width="1.5" height="18" fill="#ff00aa" opacity="0.08" />
    </svg>
  );
}

function DesertTrackSVG() {
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="desertsky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1a0500" />
          <stop offset="40%" stopColor="#3d1200" />
          <stop offset="100%" stopColor="#7a3000" />
        </linearGradient>
        <linearGradient id="desertground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5c2800" />
          <stop offset="100%" stopColor="#2a1000" />
        </linearGradient>
        <radialGradient id="sun" cx="50%" cy="38%" r="18%">
          <stop offset="0%" stopColor="#ffcc00" stopOpacity="0.95" />
          <stop offset="40%" stopColor="#ff7700" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#ff4400" stopOpacity="0" />
        </radialGradient>
        <filter id="glow2">
          <feGaussianBlur stdDeviation="1.5" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <rect width="200" height="120" fill="url(#desertsky)" />
      {/* Sun halo */}
      <circle cx="100" cy="46" r="34" fill="url(#sun)" />
      <circle cx="100" cy="46" r="11" fill="#ffdd55" opacity="0.85" />
      {/* Heat shimmer lines */}
      <line x1="30" y1="68" x2="70" y2="67" stroke="#ff8800" strokeWidth="0.5" opacity="0.3" />
      <line x1="110" y1="67" x2="160" y2="68" stroke="#ff8800" strokeWidth="0.5" opacity="0.3" />
      {/* Dune layers */}
      <path d="M0,78 C30,65 50,80 80,70 C110,60 130,78 160,68 C180,62 195,72 200,70 L200,120 L0,120 Z" fill="#3d1a00" />
      <path d="M0,88 C25,80 55,92 90,84 C120,77 150,90 200,82 L200,120 L0,120 Z" fill="#2a1200" />
      <path d="M0,98 C40,92 80,100 120,94 C155,89 180,98 200,95 L200,120 L0,120 Z" fill="url(#desertground)" />
      {/* Distant mesas */}
      <rect x="10" y="60" width="20" height="18" fill="#2a0e00" opacity="0.7" />
      <rect x="168" y="55" width="22" height="22" fill="#2a0e00" opacity="0.6" />
      <rect x="145" y="60" width="15" height="17" fill="#220c00" opacity="0.5" />
      {/* Road through desert */}
      <path d="M5,92 Q50,78 100,76 Q150,74 195,85" stroke="#c87000" strokeWidth="6" fill="none" opacity="0.7" />
      <path d="M5,92 Q50,78 100,76 Q150,74 195,85" stroke="#ffb300" strokeWidth="2.5" fill="none" opacity="0.5" filter="url(#glow2)" />
      {/* Road dashes */}
      <path d="M30,86 Q35,83 40,82" stroke="#fff8" strokeWidth="1" fill="none" strokeDasharray="4,8" />
      <path d="M70,80 Q80,78 90,77" stroke="#fff8" strokeWidth="1" fill="none" strokeDasharray="4,8" />
      <path d="M120,76 Q135,75 145,76" stroke="#fff8" strokeWidth="1" fill="none" strokeDasharray="4,8" />
      {/* Dust particles */}
      <circle cx="40" cy="74" r="1.5" fill="#ff8800" opacity="0.3" />
      <circle cx="70" cy="70" r="1" fill="#ff8800" opacity="0.2" />
      <circle cx="140" cy="72" r="1.5" fill="#ffaa00" opacity="0.25" />
      <circle cx="170" cy="69" r="1" fill="#ffaa00" opacity="0.2" />
      {/* Racing car silhouette */}
      <rect x="92" y="73" width="16" height="5" rx="1.5" fill="#ffb300" opacity="0.9" filter="url(#glow2)" />
      {/* Speed lines */}
      <line x1="50" y1="75" x2="88" y2="75" stroke="#ffb300" strokeWidth="0.5" opacity="0.5" strokeDasharray="3,5" />
    </svg>
  );
}

function MountainTrackSVG() {
  return (
    <svg viewBox="0 0 200 120" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="mountainsky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#020d04" />
          <stop offset="100%" stopColor="#031a08" />
        </linearGradient>
        <linearGradient id="mountainground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0a1e0c" />
          <stop offset="100%" stopColor="#020a03" />
        </linearGradient>
        <filter id="glow3">
          <feGaussianBlur stdDeviation="1.5" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <rect width="200" height="120" fill="url(#mountainsky)" />
      {/* Stars */}
      <circle cx="15" cy="8" r="0.8" fill="white" opacity="0.8" />
      <circle cx="35" cy="5" r="0.6" fill="white" opacity="0.7" />
      <circle cx="55" cy="12" r="0.9" fill="white" opacity="0.6" />
      <circle cx="75" cy="6" r="0.7" fill="white" opacity="0.8" />
      <circle cx="95" cy="9" r="0.8" fill="white" opacity="0.7" />
      <circle cx="120" cy="4" r="0.6" fill="white" opacity="0.8" />
      <circle cx="145" cy="10" r="0.9" fill="white" opacity="0.6" />
      <circle cx="165" cy="6" r="0.7" fill="white" opacity="0.7" />
      <circle cx="185" cy="11" r="0.8" fill="white" opacity="0.8" />
      <circle cx="25" cy="18" r="0.5" fill="white" opacity="0.5" />
      <circle cx="110" cy="15" r="0.6" fill="white" opacity="0.5" />
      <circle cx="175" cy="20" r="0.5" fill="white" opacity="0.6" />
      {/* Moon */}
      <circle cx="170" cy="18" r="8" fill="#c8e8d0" opacity="0.75" />
      <circle cx="173" cy="15" r="7" fill="#020d04" opacity="0.5" />
      {/* Distant mountains */}
      <polygon points="0,70 30,35 60,70" fill="#061408" />
      <polygon points="25,70 65,25 100,70" fill="#081808" />
      <polygon points="70,70 105,20 140,70" fill="#071606" />
      <polygon points="110,70 145,30 180,70" fill="#062008" />
      <polygon points="155,70 185,38 200,58 200,70" fill="#051204" />
      {/* Snow caps */}
      <polygon points="30,35 38,43 22,43" fill="white" opacity="0.5" />
      <polygon points="65,25 74,38 56,38" fill="white" opacity="0.6" />
      <polygon points="105,20 115,34 95,34" fill="white" opacity="0.55" />
      <polygon points="145,30 153,42 137,42" fill="white" opacity="0.5" />
      {/* Tree line */}
      <path d="M0,72 L5,65 L10,72 L15,63 L20,72 L26,64 L32,72 L37,62 L43,72 L48,64 L54,72 L60,63 L66,72 L70,65 L75,72 L80,62 L86,72 L92,64 L97,72 L103,63 L109,72 L114,65 L119,72 L125,63 L131,72 L137,64 L143,72 L148,63 L154,72 L160,65 L166,72 L171,64 L177,72 L183,63 L189,72 L195,65 L200,72 L200,75 L0,75 Z" fill="#0d2410" />
      {/* Ground */}
      <rect x="0" y="75" width="200" height="45" fill="url(#mountainground)" />
      {/* Winding track */}
      <path d="M10,95 C30,88 50,84 70,82 C90,80 100,78 120,80 C140,82 160,88 190,92" stroke="#1a4a1a" strokeWidth="7" fill="none" />
      <path d="M10,95 C30,88 50,84 70,82 C90,80 100,78 120,80 C140,82 160,88 190,92" stroke="#44ff44" strokeWidth="2" fill="none" opacity="0.5" filter="url(#glow3)" strokeDasharray="8,4" />
      {/* Track barriers */}
      <path d="M10,92 C30,85 50,81 70,79" stroke="#ffffff" strokeWidth="0.8" fill="none" opacity="0.25" />
      {/* Car */}
      <rect x="88" y="77.5" width="14" height="5" rx="1.5" fill="#44ff44" opacity="0.9" filter="url(#glow3)" />
      {/* Pine trees foreground */}
      <polygon points="5,75 9,65 13,75" fill="#0a1e0c" />
      <polygon points="18,75 22,62 26,75" fill="#0e2412" />
      <polygon points="175,75 179,63 183,75" fill="#0a1e0c" />
      <polygon points="190,75 194,66 198,75" fill="#0e2412" />
    </svg>
  );
}

const MAP_SVG_COMPONENTS = [CityTrackSVG, DesertTrackSVG, MountainTrackSVG];

const MAP_THEMES = [
  { label: "NEON CITY CIRCUIT", accent: "#00ffff", glow: "#00ffff55", border: "#00ffff44" },
  { label: "DESERT HIGHWAY", accent: "#ffb300", glow: "#ffb30055", border: "#ffb30044" },
  { label: "MOUNTAIN RALLY", accent: "#44ff88", glow: "#44ff8855", border: "#44ff8844" },
];

export default function MenuPage({ selectedMapId, onSelectMap, onStart, onLeaderboard, onMultiplayer, onGarage, balance }: MenuPageProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const selectedMap = MAPS.find((m) => m.id === selectedMapId) ?? MAPS[0];
  const selectedIndex = MAPS.findIndex((m) => m.id === selectedMapId);

  const eco = loadEconomy();
  const activeCar = getCarById(eco.selectedCarId);

  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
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
      iteration += 0.35;
    }, 40);
    return () => clearInterval(interval);
  }, []);

  const cfBg = `
    repeating-linear-gradient(
      45deg,
      rgba(255,255,255,0.025) 0px,
      rgba(255,255,255,0.025) 1px,
      transparent 1px,
      transparent 6px
    ),
    repeating-linear-gradient(
      -45deg,
      rgba(255,255,255,0.025) 0px,
      rgba(255,255,255,0.025) 1px,
      transparent 1px,
      transparent 6px
    ),
    #080c10
  `;

  const metalBg = `linear-gradient(180deg,
    #1e2228 0%, #2a2f38 15%, #1a1e25 30%,
    #222730 50%, #1e2228 70%, #2a2f38 85%, #1a1e25 100%
  )`;

  const selectedTheme = MAP_THEMES[selectedIndex] ?? MAP_THEMES[0];

  return (
    <div
      className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden select-none"
      style={{ background: "#050810", fontFamily: "monospace" }}
    >
      <style>{`
        @keyframes scanPulse {
          0%, 100% { opacity: 0.04; transform: translateY(-100%); }
          50% { opacity: 0.08; }
          100% { transform: translateY(100vh); }
        }
        @keyframes neonFlicker {
          0%, 95%, 100% { opacity: 1; }
          96% { opacity: 0.6; }
          97% { opacity: 1; }
          98% { opacity: 0.5; }
          99% { opacity: 1; }
        }
        @keyframes neonPulse {
          0%, 100% { opacity: 0.7; }
          50% { opacity: 1; }
        }
        @keyframes ambientFloat {
          0%, 100% { transform: translateY(0px) scale(1); opacity: 0.06; }
          50% { transform: translateY(-18px) scale(1.05); opacity: 0.1; }
        }
        @keyframes titlePulse {
          0%, 100% { text-shadow: 0 0 20px #00ffff, 0 0 50px #00ffff88, 0 0 90px #00ffff33, 2px 2px 0 #003344, 4px 4px 0 #001a22; }
          50% { text-shadow: 0 0 30px #00ffff, 0 0 70px #00ffffaa, 0 0 120px #00ffff55, 2px 2px 0 #003344, 4px 4px 0 #001a22; }
        }
        @keyframes cardHover {
          from { transform: translateY(0); }
          to { transform: translateY(-4px); }
        }
        @keyframes igniteGlow {
          0%, 100% { box-shadow: 0 0 20px #00ffff88, 0 6px 24px #00000088, inset 0 1px 0 #00ffff55, inset 0 -1px 0 #00000088; }
          50% { box-shadow: 0 0 35px #00ffffbb, 0 6px 30px #00000099, inset 0 1px 0 #00ffff77, inset 0 -1px 0 #00000088; }
        }
        @keyframes ledBlink {
          0%, 45%, 55%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
        @keyframes particleDrift {
          0% { transform: translateY(0) translateX(0); opacity: 0; }
          10% { opacity: 0.6; }
          90% { opacity: 0.3; }
          100% { transform: translateY(-60px) translateX(15px); opacity: 0; }
        }
        @keyframes exhaustSmoke {
          0% { opacity: 0; transform: translateY(0) scale(0.5); }
          30% { opacity: 0.4; }
          100% { opacity: 0; transform: translateY(-30px) scale(1.8); }
        }
        .map-card-btn:hover .map-card-inner { transform: translateY(-3px) scale(1.01); }
        .map-card-inner { transition: transform 0.25s ease, box-shadow 0.25s ease; }
        .start-btn:hover { filter: brightness(1.15); transform: scale(1.03); }
        .start-btn:active { transform: scale(0.97); filter: brightness(0.9); }
        .dash-btn:hover { filter: brightness(1.2); transform: translateX(3px); }
        .dash-btn:active { transform: translateX(1px) scaleX(0.98); }
        .key-cap:hover { transform: translateY(-2px); filter: brightness(1.3); }
        .key-cap:active { transform: translateY(1px); }
        .key-cap { transition: transform 0.1s ease, filter 0.15s ease; }
      `}</style>

      {/* ── DEEP SPACE BACKGROUND ── */}
      <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at 50% 60%, #0a1020 0%, #040608 70%, #020305 100%)" }} />

      {/* Ambient orbs */}
      <div className="absolute" style={{ top: "10%", left: "15%", width: 400, height: 400, borderRadius: "50%", background: "#00ffff", filter: "blur(120px)", animation: "ambientFloat 8s ease-in-out infinite", opacity: 0.05 }} />
      <div className="absolute" style={{ top: "40%", right: "10%", width: 300, height: 300, borderRadius: "50%", background: "#ff00aa", filter: "blur(100px)", animation: "ambientFloat 11s ease-in-out infinite reverse", opacity: 0.04 }} />
      <div className="absolute" style={{ bottom: "15%", left: "35%", width: 350, height: 200, borderRadius: "50%", background: "#3300ff", filter: "blur(90px)", animation: "ambientFloat 14s ease-in-out infinite", opacity: 0.04 }} />

      {/* ── GARAGE WALL PANELS (left + right) ── */}
      <div className="absolute left-0 top-0 bottom-0 w-28 flex flex-col gap-0.5 overflow-hidden" style={{ background: "linear-gradient(90deg, #03040a 0%, #060a12 100%)", borderRight: "1px solid #00ffff18" }}>
        {/* Neon strip top */}
        <div style={{ height: 3, background: "linear-gradient(90deg, transparent, #00ffff, transparent)", animation: "neonFlicker 5s ease-in-out infinite", boxShadow: "0 0 12px #00ffff, 0 0 24px #00ffff55" }} />
        {/* Panel lines */}
        {Array.from({ length: 18 }).map((_, i) => (
          <div key={i} style={{ height: i % 4 === 0 ? 3 : 1, background: i % 4 === 0 ? "#0d1520" : "#0a0f18", marginTop: i % 4 === 0 ? 2 : 0 }} />
        ))}
        {/* Bolt details */}
        <div className="absolute top-8 left-3 w-2 h-2 rounded-full" style={{ background: "#1a2030", border: "1px solid #ffffff12", boxShadow: "inset 0 1px 0 #ffffff08" }} />
        <div className="absolute top-8 right-3 w-2 h-2 rounded-full" style={{ background: "#1a2030", border: "1px solid #ffffff12", boxShadow: "inset 0 1px 0 #ffffff08" }} />
        <div className="absolute bottom-12 left-3 w-2 h-2 rounded-full" style={{ background: "#1a2030", border: "1px solid #ffffff12" }} />
        <div className="absolute bottom-12 right-3 w-2 h-2 rounded-full" style={{ background: "#1a2030", border: "1px solid #ffffff12" }} />
        {/* Tech circuit lines */}
        <svg className="absolute" style={{ left: 8, top: 80, opacity: 0.12 }} width="100" height="300" viewBox="0 0 100 300">
          <line x1="20" y1="0" x2="20" y2="60" stroke="#00ffff" strokeWidth="1" />
          <line x1="20" y1="60" x2="60" y2="60" stroke="#00ffff" strokeWidth="1" />
          <line x1="60" y1="60" x2="60" y2="100" stroke="#00ffff" strokeWidth="1" />
          <circle cx="60" cy="60" r="3" fill="#00ffff" />
          <line x1="60" y1="130" x2="60" y2="160" stroke="#00ffff" strokeWidth="1" />
          <line x1="60" y1="160" x2="30" y2="160" stroke="#00ffff" strokeWidth="1" />
          <circle cx="60" cy="130" r="3" fill="#00ffff" />
          <line x1="30" y1="200" x2="30" y2="240" stroke="#00ffff" strokeWidth="1" />
          <line x1="30" y1="240" x2="70" y2="240" stroke="#00ffff" strokeWidth="1" />
          <circle cx="30" cy="200" r="3" fill="#00ffff" />
          <circle cx="70" cy="240" r="3" fill="#00ffff" />
        </svg>
        {/* Status LEDs */}
        <div className="absolute" style={{ bottom: 60, left: 0, right: 0, display: "flex", flexDirection: "column", gap: 8, alignItems: "center" }}>
          {["#00ff44", "#ffb300", "#00ffff"].map((c, i) => (
            <div key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: c, boxShadow: `0 0 8px ${c}`, animation: `ledBlink ${2 + i * 0.7}s ease-in-out infinite` }} />
          ))}
        </div>
        {/* Neon strip bottom */}
        <div className="absolute bottom-0 left-0 right-0" style={{ height: 3, background: "linear-gradient(90deg, transparent, #00ffff, transparent)", animation: "neonFlicker 7s ease-in-out infinite reverse", boxShadow: "0 0 12px #00ffff" }} />
      </div>

      <div className="absolute right-0 top-0 bottom-0 w-28 flex flex-col gap-0.5 overflow-hidden" style={{ background: "linear-gradient(270deg, #03040a 0%, #060a12 100%)", borderLeft: "1px solid #ff00aa18" }}>
        <div style={{ height: 3, background: "linear-gradient(90deg, transparent, #ff00aa, transparent)", animation: "neonFlicker 6s ease-in-out infinite", boxShadow: "0 0 12px #ff00aa, 0 0 24px #ff00aa55" }} />
        {Array.from({ length: 18 }).map((_, i) => (
          <div key={i} style={{ height: i % 4 === 0 ? 3 : 1, background: i % 4 === 0 ? "#150810" : "#100710" }} />
        ))}
        <div className="absolute top-8 left-3 w-2 h-2 rounded-full" style={{ background: "#201428", border: "1px solid #ffffff12" }} />
        <div className="absolute top-8 right-3 w-2 h-2 rounded-full" style={{ background: "#201428", border: "1px solid #ffffff12" }} />
        <div className="absolute bottom-12 left-3 w-2 h-2 rounded-full" style={{ background: "#201428", border: "1px solid #ffffff12" }} />
        <div className="absolute bottom-12 right-3 w-2 h-2 rounded-full" style={{ background: "#201428", border: "1px solid #ffffff12" }} />
        <svg className="absolute" style={{ right: 8, top: 80, opacity: 0.12 }} width="100" height="300" viewBox="0 0 100 300">
          <line x1="70" y1="0" x2="70" y2="60" stroke="#ff00aa" strokeWidth="1" />
          <line x1="70" y1="60" x2="30" y2="60" stroke="#ff00aa" strokeWidth="1" />
          <line x1="30" y1="60" x2="30" y2="110" stroke="#ff00aa" strokeWidth="1" />
          <circle cx="30" cy="60" r="3" fill="#ff00aa" />
          <line x1="30" y1="140" x2="30" y2="170" stroke="#ff00aa" strokeWidth="1" />
          <line x1="30" y1="170" x2="65" y2="170" stroke="#ff00aa" strokeWidth="1" />
          <circle cx="30" cy="140" r="3" fill="#ff00aa" />
          <circle cx="65" cy="170" r="3" fill="#ff00aa" />
          <line x1="50" y1="210" x2="50" y2="260" stroke="#ff00aa" strokeWidth="1" />
          <circle cx="50" cy="210" r="3" fill="#ff00aa" />
          <circle cx="50" cy="260" r="3" fill="#ff00aa" />
        </svg>
        <div className="absolute" style={{ bottom: 60, left: 0, right: 0, display: "flex", flexDirection: "column", gap: 8, alignItems: "center" }}>
          {["#ff3c3c", "#ff00aa", "#ffb300"].map((c, i) => (
            <div key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: c, boxShadow: `0 0 8px ${c}`, animation: `ledBlink ${2.3 + i * 0.5}s ease-in-out infinite` }} />
          ))}
        </div>
        <div className="absolute bottom-0 left-0 right-0" style={{ height: 3, background: "linear-gradient(90deg, transparent, #ff00aa, transparent)", animation: "neonFlicker 8s ease-in-out infinite", boxShadow: "0 0 12px #ff00aa" }} />
      </div>

      {/* ── CEILING NEON STRIPS ── */}
      <div className="absolute top-0 left-28 right-28 flex flex-col" style={{ pointerEvents: "none" }}>
        <div style={{ height: 4, background: "linear-gradient(90deg, transparent 0%, #00ffff 20%, #00ffff 80%, transparent 100%)", boxShadow: "0 0 18px #00ffff, 0 0 40px #00ffff88", animation: "neonFlicker 4s ease-in-out infinite" }} />
        <div style={{ height: 1, background: "linear-gradient(90deg, transparent 0%, #00ffff44 30%, #00ffff44 70%, transparent 100%)", marginTop: 3 }} />
        {/* Hanging light fixtures */}
        {[15, 35, 55, 75].map((pct) => (
          <div key={pct} className="absolute" style={{ left: `${pct}%`, top: 4, width: 2, height: 14, background: "linear-gradient(180deg, #aabbcc 0%, #667788 100%)", boxShadow: "0 0 4px #00ffff44" }} />
        ))}
        {[15, 35, 55, 75].map((pct) => (
          <div key={pct} className="absolute" style={{ left: `calc(${pct}% - 8px)`, top: 18, width: 18, height: 5, borderRadius: 2, background: "#00ffff", boxShadow: "0 0 12px #00ffff, 0 2px 20px #00ffff66" }} />
        ))}
      </div>

      {/* ── PERSPECTIVE FLOOR GRID ── */}
      <div
        className="absolute bottom-0 left-28 right-28"
        style={{
          height: "45%",
          backgroundImage: "linear-gradient(#00ffff18 1px, transparent 1px), linear-gradient(90deg, #00ffff18 1px, transparent 1px)",
          backgroundSize: "50px 50px",
          transform: "perspective(300px) rotateX(65deg) translateY(10%)",
          transformOrigin: "bottom center",
          opacity: 0.45,
        }}
      />
      {/* Floor reflection sheen */}
      <div className="absolute bottom-0 left-28 right-28" style={{ height: "25%", background: "linear-gradient(0deg, #00ffff08 0%, transparent 100%)" }} />

      {/* ── SCAN LINE ── */}
      <div
        className="absolute left-0 right-0"
        style={{ height: 120, background: "linear-gradient(180deg, transparent, #00ffff08, transparent)", animation: "scanPulse 6s linear infinite", pointerEvents: "none" }}
      />

      {/* ── TOP-RIGHT TELEMETRY HUD ── */}
      <div
        className="absolute top-5 right-36 z-30"
        style={{
          background: cfBg,
          border: "1px solid #00ffff22",
          padding: "8px 14px",
          minWidth: 220,
          boxShadow: "0 0 20px #00000066, inset 0 1px 0 #ffffff08",
        }}
      >
        {/* Header */}
        <div className="flex items-center gap-2 mb-2" style={{ borderBottom: "1px solid #00ffff18", paddingBottom: 6 }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#00ff44", boxShadow: "0 0 8px #00ff44", animation: "ledBlink 2s ease-in-out infinite" }} />
          <span style={{ color: "#00ffff88", fontSize: 9, letterSpacing: "0.25em" }}>DRIVER TELEMETRY</span>
        </div>
        {/* Car info */}
        <div className="flex items-center gap-2 mb-1">
          <div style={{ width: 8, height: 8, borderRadius: 1, background: activeCar.accentColor, boxShadow: `0 0 6px ${activeCar.accentColor}` }} />
          <button
            onClick={onGarage}
            style={{ color: activeCar.accentColor, fontSize: 11, letterSpacing: "0.2em", fontWeight: 700, fontFamily: "monospace", background: "none", border: "none", cursor: "pointer", padding: 0 }}
            className="hover:brightness-125 transition-all"
          >
            {activeCar.name}
          </button>
        </div>
        {/* Balance */}
        <div className="flex items-center justify-between mt-1">
          <span style={{ color: "#ffffff44", fontSize: 9, letterSpacing: "0.15em" }}>CREDITS</span>
          <div className="flex items-center gap-1">
            <span style={{ color: "#ffb30088", fontSize: 9 }}>CR</span>
            <span style={{ color: "#ffb300", fontSize: 14, fontWeight: 700, fontFamily: "monospace" }}>{balance.toLocaleString()}</span>
          </div>
        </div>
        {/* Decorative bar */}
        <div className="mt-2" style={{ height: 2, background: `linear-gradient(90deg, ${activeCar.accentColor}, transparent)`, opacity: 0.5 }} />
      </div>

      {/* ── MAIN CONTENT ── */}
      <div className="relative z-10 flex flex-col items-center gap-5" style={{ marginLeft: 16, marginRight: 16 }}>

        {/* Championship badge */}
        <div className="flex items-center gap-3">
          <div style={{ height: 1, width: 60, background: "linear-gradient(90deg, transparent, #00ffff66)" }} />
          <span style={{ color: "#00ffff99", fontSize: 9, letterSpacing: "0.45em", fontFamily: "monospace" }}>FUTURISTIC RACING CHAMPIONSHIP</span>
          <div style={{ height: 1, width: 60, background: "linear-gradient(90deg, #00ffff66, transparent)" }} />
        </div>

        {/* ── MAIN TITLE ── */}
        <div className="relative flex flex-col items-center">
          {/* Shadow layers for 3D depth */}
          <h1
            className="absolute select-none"
            style={{
              fontSize: "clamp(56px, 8vw, 88px)",
              fontWeight: 900,
              fontFamily: "monospace",
              letterSpacing: "0.06em",
              color: "transparent",
              WebkitTextStroke: "1px #001a22",
              transform: "translate(6px, 6px)",
              userSelect: "none",
              opacity: 0.5,
            }}
          >
            HYPER DRIVE
          </h1>
          <h1
            className="absolute select-none"
            style={{
              fontSize: "clamp(56px, 8vw, 88px)",
              fontWeight: 900,
              fontFamily: "monospace",
              letterSpacing: "0.06em",
              color: "transparent",
              WebkitTextStroke: "1px #003344",
              transform: "translate(3px, 3px)",
              userSelect: "none",
              opacity: 0.7,
            }}
          >
            HYPER DRIVE
          </h1>
          <h1
            ref={titleRef}
            style={{
              fontSize: "clamp(56px, 8vw, 88px)",
              fontWeight: 900,
              fontFamily: "monospace",
              letterSpacing: "0.06em",
              color: "#00ffff",
              position: "relative",
              animation: "titlePulse 3s ease-in-out infinite",
              userSelect: "none",
            }}
          >
            HYPER DRIVE
          </h1>
          {/* Chrome underline */}
          <div style={{ height: 3, width: "80%", background: metalBg, marginTop: 4, boxShadow: "0 0 8px #00ffff44" }} />
          <div style={{ height: 1, width: "60%", background: "linear-gradient(90deg, transparent, #00ffff88, transparent)", marginTop: 2 }} />
        </div>

        {/* Diamond divider */}
        <div className="flex items-center gap-4" style={{ width: 280 }}>
          <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg, transparent, #00ffff44)" }} />
          <div style={{ width: 8, height: 8, transform: "rotate(45deg)", background: "#00ffff", boxShadow: "0 0 10px #00ffff" }} />
          <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg, #00ffff44, transparent)" }} />
        </div>

        {/* ── MAP SELECTION ── */}
        <div className="flex flex-col items-center gap-3 w-full" style={{ maxWidth: 680 }}>
          <div className="flex items-center gap-3">
            <div style={{ height: 1, width: 40, background: "#ffffff18" }} />
            <span style={{ color: "#ffffff44", fontSize: 9, letterSpacing: "0.4em", fontFamily: "monospace" }}>SELECT CIRCUIT</span>
            <div style={{ height: 1, width: 40, background: "#ffffff18" }} />
          </div>

          <div className="grid grid-cols-3 gap-4 w-full px-2">
            {MAPS.map((map, i) => {
              const isSelected = map.id === selectedMapId;
              const theme = MAP_THEMES[i] ?? MAP_THEMES[0];
              const SvgComp = MAP_SVG_COMPONENTS[i] ?? MAP_SVG_COMPONENTS[0];

              return (
                <button
                  key={map.id}
                  onClick={() => onSelectMap(map)}
                  className="map-card-btn relative text-left focus:outline-none"
                  style={{ padding: 0, background: "none", border: "none", cursor: "pointer" }}
                >
                  <div
                    className="map-card-inner relative overflow-hidden"
                    style={{
                      background: cfBg,
                      border: isSelected ? `1.5px solid ${theme.accent}` : "1.5px solid #ffffff14",
                      boxShadow: isSelected
                        ? `0 0 20px ${theme.glow}, 0 8px 32px #00000088, inset 0 1px 0 ${theme.accent}33`
                        : "0 4px 20px #00000066, inset 0 1px 0 #ffffff08",
                    }}
                  >
                    {/* Selected indicator strip */}
                    {isSelected && (
                      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: `linear-gradient(90deg, transparent, ${theme.accent}, transparent)`, boxShadow: `0 0 10px ${theme.accent}` }} />
                    )}

                    {/* Environment preview */}
                    <div className="relative overflow-hidden" style={{ height: 90, background: "#020408" }}>
                      <SvgComp />
                      {/* Holographic overlay */}
                      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, transparent 60%, ${cfBg.split(",")[2] ?? "#080c10"} 100%)`, pointerEvents: "none" }} />
                      {/* Corner HUD brackets */}
                      <div style={{ position: "absolute", top: 4, left: 4, width: 10, height: 10, borderTop: `1px solid ${theme.accent}`, borderLeft: `1px solid ${theme.accent}`, opacity: 0.7 }} />
                      <div style={{ position: "absolute", top: 4, right: 4, width: 10, height: 10, borderTop: `1px solid ${theme.accent}`, borderRight: `1px solid ${theme.accent}`, opacity: 0.7 }} />
                      <div style={{ position: "absolute", bottom: 4, left: 4, width: 10, height: 10, borderBottom: `1px solid ${theme.accent}`, borderLeft: `1px solid ${theme.accent}`, opacity: 0.7 }} />
                      <div style={{ position: "absolute", bottom: 4, right: 4, width: 10, height: 10, borderBottom: `1px solid ${theme.accent}`, borderRight: `1px solid ${theme.accent}`, opacity: 0.7 }} />
                      {/* Track label overlay */}
                      <div style={{ position: "absolute", bottom: 5, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
                        <span style={{ color: theme.accent, fontSize: 8, letterSpacing: "0.25em", background: "#00000088", padding: "1px 6px", fontFamily: "monospace" }}>
                          {theme.label}
                        </span>
                      </div>
                    </div>

                    {/* Card info panel */}
                    <div style={{ padding: "8px 10px", background: "linear-gradient(180deg, #0a0e14 0%, #060810 100%)" }}>
                      <div className="flex items-center justify-between mb-1">
                        <span style={{ color: isSelected ? theme.accent : "#aabbcc", fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", fontFamily: "monospace" }}>
                          {map.name}
                        </span>
                        {/* Selected dot */}
                        {isSelected && <div style={{ width: 5, height: 5, borderRadius: "50%", background: theme.accent, boxShadow: `0 0 6px ${theme.accent}` }} />}
                      </div>
                      <p style={{ color: "#ffffff44", fontSize: 9, lineHeight: 1.4, marginBottom: 6, letterSpacing: "0.05em" }}>{map.description}</p>
                      {/* Difficulty indicator */}
                      <div className="flex items-center gap-2">
                        <div style={{ flex: 1, height: 3, background: "#ffffff0a", position: "relative", overflow: "hidden" }}>
                          <div style={{
                            position: "absolute", left: 0, top: 0, bottom: 0,
                            width: map.difficulty === "Easy" ? "33%" : map.difficulty === "Medium" ? "66%" : "100%",
                            background: DIFFICULTY_COLOR[map.difficulty] ?? "#ffffff",
                            boxShadow: `0 0 6px ${DIFFICULTY_GLOW[map.difficulty] ?? "#ffffff44"}`,
                          }} />
                        </div>
                        <span style={{ color: DIFFICULTY_COLOR[map.difficulty], fontSize: 9, fontWeight: 700, letterSpacing: "0.15em", fontFamily: "monospace" }}>
                          {map.difficulty.toUpperCase()}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── BUTTONS ── */}
        <div className="flex flex-col items-center gap-2.5 w-full" style={{ maxWidth: 400 }}>

          {/* START RACE — ignition button */}
          <button
            className="start-btn relative w-full transition-all duration-150"
            onClick={() => onStart(selectedMap)}
            style={{
              background: `linear-gradient(180deg, ${selectedTheme.accent}cc 0%, ${selectedTheme.accent}88 40%, ${selectedTheme.accent}aa 100%)`,
              border: `1px solid ${selectedTheme.accent}`,
              padding: "14px 32px",
              color: "#050810",
              fontFamily: "monospace",
              fontWeight: 900,
              fontSize: 17,
              letterSpacing: "0.25em",
              cursor: "pointer",
              clipPath: "polygon(14px 0%, 100% 0%, calc(100% - 14px) 100%, 0% 100%)",
              animation: "igniteGlow 2.5s ease-in-out infinite",
              textShadow: `0 1px 0 ${selectedTheme.accent}88`,
              position: "relative",
            }}
          >
            {/* Inner highlight */}
            <div style={{ position: "absolute", top: 0, left: "14px", right: "14px", height: 2, background: "rgba(255,255,255,0.4)", pointerEvents: "none" }} />
            {/* Ignition icon */}
            <span style={{ marginRight: 10, fontSize: 14 }}>▶</span>
            START RACE
            {/* Press depth shadow */}
            <div style={{ position: "absolute", bottom: 0, left: "14px", right: "14px", height: 3, background: "rgba(0,0,0,0.5)", pointerEvents: "none" }} />
          </button>

          {/* Secondary buttons row */}
          <div className="grid grid-cols-3 gap-2 w-full">
            {[
              { label: "GARAGE", color: "#ffb300", glow: "#ffb30044", fn: onGarage, icon: "⬡" },
              { label: "MULTI", color: "#aa55ff", glow: "#aa55ff44", fn: onMultiplayer, icon: "⊕" },
              { label: "RECORDS", color: "#00ffff", glow: "#00ffff33", fn: onLeaderboard, icon: "◈" },
            ].map(({ label, color, glow, fn, icon }) => (
              <button
                key={label}
                onClick={fn}
                className="dash-btn relative transition-all duration-150 focus:outline-none"
                style={{
                  background: metalBg,
                  border: `1px solid ${color}44`,
                  padding: "9px 8px",
                  color,
                  fontFamily: "monospace",
                  fontWeight: 700,
                  fontSize: 10,
                  letterSpacing: "0.2em",
                  cursor: "pointer",
                  boxShadow: `0 0 12px ${glow}, 0 4px 12px #00000088, inset 0 1px 0 #ffffff14, inset 0 -2px 0 #00000066`,
                  clipPath: "polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)",
                }}
              >
                {/* Top shine */}
                <div style={{ position: "absolute", top: 0, left: "8px", right: "8px", height: 1, background: "rgba(255,255,255,0.15)" }} />
                <div className="flex flex-col items-center gap-0.5">
                  <span style={{ fontSize: 14, opacity: 0.8 }}>{icon}</span>
                  <span>{label}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* ── WASD CONTROLS ── */}
        <div className="flex flex-col items-center gap-1">
          <span style={{ color: "#ffffff28", fontSize: 8, letterSpacing: "0.3em", marginBottom: 2 }}>CONTROLS</span>
          {/* Carbon fiber platform */}
          <div
            style={{
              padding: "8px 14px 10px",
              backgroundImage: cfBg,
              border: "1px solid #ffffff0a",
              boxShadow: "0 0 20px #00ffff0a, inset 0 -3px 0 #00000066",
            }}
          >
            {/* Neon underglow line */}
            <div style={{ position: "absolute", bottom: 0, left: "10%", right: "10%", height: 1, background: "linear-gradient(90deg, transparent, #00ffff44, transparent)" }} />
            <div className="flex justify-center mb-1.5">
              <Key label="W" accent="#00ffff" />
            </div>
            <div className="flex gap-1.5">
              <Key label="A" accent="#00ffff" />
              <Key label="S" accent="#00ffff" />
              <Key label="D" accent="#00ffff" />
            </div>
            <div className="flex justify-center mt-1.5">
              <span style={{ color: "#ffffff22", fontSize: 8, letterSpacing: "0.2em" }}>SHIFT = BOOST</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

function Key({ label, accent }: { label: string; accent: string }) {
  const metalBg = `linear-gradient(180deg, #2a2f38 0%, #1e2228 30%, #252a32 70%, #2a2f38 100%)`;
  return (
    <div
      className="key-cap flex items-center justify-center cursor-default"
      style={{
        width: 36,
        height: 36,
        background: metalBg,
        border: `1px solid #ffffff18`,
        borderBottom: `3px solid #000000aa`,
        borderRight: `1px solid #ffffff0a`,
        fontFamily: "monospace",
        fontWeight: 700,
        fontSize: 13,
        color: accent,
        letterSpacing: 0,
        boxShadow: `0 0 8px ${accent}22, 0 3px 8px #00000088, inset 0 1px 0 #ffffff18`,
        position: "relative",
        userSelect: "none",
      }}
    >
      <div style={{ position: "absolute", top: 2, left: 3, right: 3, height: 1, background: "rgba(255,255,255,0.12)" }} />
      {label}
    </div>
  );
}
