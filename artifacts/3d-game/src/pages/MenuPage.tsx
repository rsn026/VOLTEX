import { useEffect, useRef, useState } from "react";
import { MAPS, type MapConfig } from "@/lib/maps";
import { loadEconomy } from "@/lib/economy";
import { getCarById } from "@/lib/carDefs";
import { audioManager } from "@/lib/audioManager";
import { AnimatedNeonBackground } from "@/components/AnimatedNeonBackground";
import { IconTrophy, IconFlag, IconWrench, IconNetwork, IconMedal, IconArrowLeft, IconShop, IconGear } from "@/lib/icons";
import {
  loadChampionship,
  getChampionshipLevels,
  isLevelUnlocked,
  isLevelCompleted,
  CHAMPIONSHIP_TOTAL,
} from "@/lib/championship";

interface MenuPageProps {
  selectedMapId: string;
  onSelectMap: (map: MapConfig) => void;
  onStart: (map: MapConfig, championshipLevel?: number, difficulty?: "EASY" | "MEDIUM" | "HARD") => void;
  onLeaderboard: () => void;
  onMultiplayer: () => void;
  onGarage: () => void;
  onShop: () => void;
  onSettings: () => void;
  balance: number;
}

/* ─── colour tokens ─────────────────────────────────────────────────────── */
const C = {
  bg:        "#08090b",
  panel:     "#101215",
  panelMid:  "#141619",
  border:    "#22252d",
  borderLit: "#30353f",
  red:       "#d42214",
  redHot:    "#ff3318",
  blue:      "#1556e0",
  blueHot:   "#2a72ff",
  orange:    "#e06018",
  silver:    "#8898a8",
  chrome:    "#c0ccd8",
  chromeBrt: "#dce8f4",
  text:      "#c8d4dc",
  textDim:   "#485058",
  textMid:   "#707e8a",
  carbon:    "#0d0f12",
};

const DIFF_COLORS: Record<string, { fg: string; track: string }> = {
  Easy:   { fg: "#22cc44", track: "#22cc44" },
  Medium: { fg: "#e08818", track: "#e08818" },
  Hard:   { fg: "#d42214", track: "#d42214" },
};

/* ─── card themes (per map index) ──────────────────────────────────────── */
const CARD_THEMES = [
  { label: "CITY CIRCUIT",   accent: C.blue,   glow: "#1556e044" },
  { label: "DESERT HIGHWAY", accent: C.orange,  glow: "#e0601844" },
  { label: "MOUNTAIN RALLY", accent: "#22bb44", glow: "#22bb4444" },
  { label: "GLACIER RUN",    accent: "#88ccff", glow: "#88ccff44" },
];

/* ─── CSS helpers ───────────────────────────────────────────────────────── */
const CF = `
  repeating-linear-gradient(45deg,rgba(255,255,255,.018) 0,rgba(255,255,255,.018) 1px,transparent 1px,transparent 7px),
  repeating-linear-gradient(-45deg,rgba(255,255,255,.018) 0,rgba(255,255,255,.018) 1px,transparent 1px,transparent 7px),
  ${C.carbon}`;

const BRUSHED = (angle = 180) =>
  `linear-gradient(${angle}deg,#1c2028 0%,#252930 20%,#1a1e24 45%,#20242c 70%,#1c2028 100%)`;

const CHROME_TEXT =
  `linear-gradient(180deg, ${C.chromeBrt} 0%, ${C.chrome} 30%, #8898a8 55%, ${C.chromeBrt} 80%, #6070808 100%)`;

/* ─── Track SVGs — isometric diorama style ──────────────────────────────── */

function CityCircuitSVG() {
  /* Track centerline: S-shaped street circuit */
  const tp = "M 36,96 L 36,60 C 36,42 48,32 64,32 L 90,32 C 102,32 107,40 107,50 C 107,60 114,67 128,67 C 142,67 149,60 149,50 C 149,40 154,32 166,32 L 192,32 C 208,32 216,44 216,62 L 216,96";
  const bot = "M 36,94 L 216,94";
  return (
    <svg viewBox="0 0 220 100" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="c1g" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <filter id="c1s" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="0.8"/></filter>
        <radialGradient id="c1amb" cx="50%" cy="50%" r="60%"><stop offset="0%" stopColor="#0a0f28" stopOpacity="0.9"/><stop offset="100%" stopColor="#04050e" stopOpacity="1"/></radialGradient>
      </defs>

      {/* ── BASE ── */}
      <rect width="220" height="100" fill="#04050e"/>

      {/* ── CITY BLOCK FABRIC ── */}
      {/* Far background city glow */}
      <rect width="220" height="100" fill="url(#c1amb)"/>

      {/* Left column — 3 stacked blocks with isometric top-edge highlight */}
      <rect x="0" y="0"  width="33" height="29" fill="#07091c"/><rect x="0" y="0"  width="33" height="1.5" fill="#141c3a"/>
      <rect x="0" y="31" width="33" height="27" fill="#060818"/><rect x="0" y="31" width="33" height="1.5" fill="#101830"/>
      <rect x="0" y="60" width="33" height="40" fill="#080a1e"/><rect x="0" y="60" width="33" height="1.5" fill="#121a32"/>
      {/* Left inner tall block (adds depth) */}
      <rect x="0" y="0" width="19" height="29" fill="#0a0e26"/><rect x="0" y="0" width="19" height="2" fill="#18224a"/>
      <rect x="19" y="0" width="1.5" height="29" fill="#020306" opacity="0.7"/>
      <rect x="0" y="31" width="21" height="27" fill="#090c22"/><rect x="21" y="31" width="1.5" height="27" fill="#020306" opacity="0.6"/>
      <rect x="0" y="60" width="17" height="40" fill="#0b0e28"/><rect x="17" y="60" width="1.5" height="40" fill="#020306" opacity="0.6"/>

      {/* Right column */}
      <rect x="219" y="0"  width="1"  height="29" fill="#141c3a"/>
      <rect x="205" y="0"  width="15" height="29" fill="#07091c"/><rect x="205" y="0"  width="15" height="1.5" fill="#141c3a"/>
      <rect x="210" y="31" width="10" height="27" fill="#060818"/><rect x="210" y="31" width="10" height="1.5" fill="#101830"/>
      <rect x="204" y="60" width="16" height="40" fill="#080a1e"/><rect x="204" y="60" width="16" height="1.5" fill="#121a32"/>

      {/* Top-center left island (outside left S-curve) */}
      <rect x="36"  y="0" width="56" height="29" fill="#080a1e"/><rect x="36" y="0" width="56" height="2" fill="#141c38"/>
      <rect x="36"  y="0" width="30" height="29" fill="#09102a"/><rect x="66" y="0" width="1.5" height="29" fill="#020306" opacity="0.5"/>

      {/* Top-center middle gap island (between S-curves top) */}
      <rect x="108" y="0" width="40" height="29" fill="#080920"/><rect x="108" y="0" width="40" height="2" fill="#13183a"/>
      <rect x="109" y="0" width="22" height="29" fill="#090b26"/><rect x="131" y="0" width="1.5" height="29" fill="#020306" opacity="0.5"/>

      {/* Top-center right island (outside right S-curve) */}
      <rect x="150" y="0" width="53" height="29" fill="#080a1e"/><rect x="150" y="0" width="53" height="2" fill="#141c38"/>
      <rect x="163" y="0" width="30" height="29" fill="#090c24"/><rect x="163" y="0" width="1.5" height="29" fill="#020306" opacity="0.5"/>

      {/* Bottom-center left island */}
      <rect x="36"  y="68" width="56" height="32" fill="#07091a"/><rect x="36" y="68" width="56" height="1.5" fill="#111930"/>
      <rect x="40"  y="68" width="26" height="32" fill="#090b22"/><rect x="66" y="68" width="1.5" height="32" fill="#020306" opacity="0.5"/>

      {/* Bottom-center right island */}
      <rect x="150" y="68" width="53" height="32" fill="#070919"/><rect x="150" y="68" width="53" height="1.5" fill="#111930"/>
      <rect x="160" y="68" width="28" height="32" fill="#090b22"/><rect x="188" y="68" width="1.5" height="32" fill="#020306" opacity="0.5"/>

      {/* ── ISOMETRIC EXTRUSION CUES (shadows on right/bottom face) ── */}
      <rect x="31" y="0" width="3" height="29" fill="#030408" opacity="0.8"/>
      <rect x="31" y="31" width="3" height="27" fill="#030408" opacity="0.7"/>
      <rect x="31" y="60" width="3" height="40" fill="#030408" opacity="0.7"/>
      <rect x="90" y="0" width="3" height="29" fill="#030408" opacity="0.6"/>
      <rect x="146" y="0" width="3" height="29" fill="#030408" opacity="0.6"/>
      <rect x="203" y="0" width="3" height="29" fill="#030408" opacity="0.7"/>
      <rect x="91" y="68" width="3" height="32" fill="#030408" opacity="0.6"/>
      <rect x="148" y="68" width="3" height="32" fill="#030408" opacity="0.6"/>

      {/* ── NEON BILLBOARD SIGNS ── */}
      <rect x="2"   y="5"  width="10" height="3"   rx="0.5" fill="#ff00cc" opacity="0.9" filter="url(#c1g)"/>
      <rect x="14"  y="9"  width="14" height="2.5" rx="0.5" fill="#00ffff" opacity="0.85" filter="url(#c1g)"/>
      <rect x="2"   y="18" width="8"  height="2.5" rx="0.5" fill="#ffcc00" opacity="0.8"/>
      <rect x="12"  y="22" width="12" height="2"   rx="0.5" fill="#ff4488" opacity="0.75"/>
      <rect x="2"   y="34" width="12" height="3"   rx="0.5" fill="#00ffff" opacity="0.8" filter="url(#c1g)"/>
      <rect x="16"  y="38" width="9"  height="2.5" rx="0.5" fill="#ff00cc" opacity="0.7"/>
      <rect x="2"   y="62" width="14" height="3"   rx="0.5" fill="#44aaff" opacity="0.8" filter="url(#c1g)"/>
      <rect x="18"  y="66" width="7"  height="2"   rx="0.5" fill="#ffcc00" opacity="0.7"/>
      <rect x="2"   y="78" width="10" height="2.5" rx="0.5" fill="#ff00cc" opacity="0.7"/>
      <rect x="40"  y="5"  width="16" height="3"   rx="0.5" fill="#ff00cc" opacity="0.8" filter="url(#c1g)"/>
      <rect x="58"  y="12" width="22" height="2.5" rx="0.5" fill="#00ffff" opacity="0.7" filter="url(#c1g)"/>
      <rect x="40"  y="20" width="12" height="2"   rx="0.5" fill="#44aaff" opacity="0.75"/>
      <rect x="55"  y="24" width="10" height="2"   rx="0.5" fill="#ffcc00" opacity="0.7"/>
      <rect x="112" y="6"  width="14" height="2.5" rx="0.5" fill="#00ffff" opacity="0.8" filter="url(#c1g)"/>
      <rect x="128" y="13" width="8"  height="2"   rx="0.5" fill="#ff00cc" opacity="0.7"/>
      <rect x="112" y="20" width="18" height="2.5" rx="0.5" fill="#ffcc00" opacity="0.7"/>
      <rect x="153" y="6"  width="18" height="3"   rx="0.5" fill="#ff00cc" opacity="0.8" filter="url(#c1g)"/>
      <rect x="175" y="4"  width="16" height="3"   rx="0.5" fill="#00ffff" opacity="0.8" filter="url(#c1g)"/>
      <rect x="155" y="16" width="26" height="2.5" rx="0.5" fill="#44aaff" opacity="0.7" filter="url(#c1g)"/>
      <rect x="155" y="24" width="12" height="2"   rx="0.5" fill="#ff4488" opacity="0.7"/>
      <rect x="40"  y="72" width="14" height="2.5" rx="0.5" fill="#44aaff" opacity="0.75"/>
      <rect x="56"  y="78" width="18" height="2"   rx="0.5" fill="#ff00cc" opacity="0.65"/>
      <rect x="40"  y="86" width="10" height="2"   rx="0.5" fill="#ffcc00" opacity="0.65"/>
      <rect x="154" y="72" width="12" height="2.5" rx="0.5" fill="#00ffff" opacity="0.75"/>
      <rect x="168" y="78" width="16" height="2"   rx="0.5" fill="#ffcc00" opacity="0.65"/>
      <rect x="152" y="86" width="14" height="2"   rx="0.5" fill="#ff00cc" opacity="0.6"/>

      {/* ── BUILDING WINDOWS (tiny bright dots) ── */}
      {([[2,13],[6,13],[10,13],[2,19],[6,19],[14,14],[14,20],[2,25],[8,25],[14,26],
         [2,36],[6,36],[10,36],[2,42],[7,42],[2,48],[8,48],[14,42],[14,50],
         [2,64],[7,64],[14,64],[2,70],[8,70],[2,76],[8,76],[14,68],[18,72],
         [40,10],[46,10],[52,10],[58,14],[40,16],[48,16],[56,18],[40,22],[50,22],
         [112,10],[118,10],[124,14],[112,16],[120,18],[128,18],[112,22],[118,24],
         [155,10],[161,10],[168,14],[176,14],[155,18],[163,18],[170,20],[155,24],[164,24],[172,24],
         [40,74],[46,74],[52,76],[40,80],[48,80],[56,80],[40,88],[50,86],
         [155,74],[161,76],[168,74],[154,80],[162,80],[170,82],[155,88],[163,86]] as number[][]).map(([x,y],i)=>(
        <rect key={i} x={x} y={y} width="2.5" height="1.8" rx="0.3"
          fill={i%4===0?"#ffe090":i%4===1?"#88bbff":i%4===2?"#ffaacc":"#aaffee"} opacity="0.7"/>
      ))}

      {/* ── STREET AMBIENCE — overhead lamp posts along track ── */}
      {([[36,56,1],[128,28,1],[216,56,1],[128,68,0]] as number[][]).map(([x,y,dir],i)=>(
        <g key={i}>
          <circle cx={x} cy={y} r="4" fill="#00ffff" opacity="0.07" filter="url(#c1s)"/>
          <circle cx={x} cy={y} r="1.5" fill="#88eeff" opacity="0.5"/>
        </g>
      ))}

      {/* ── ROAD SURFACE ── */}
      {/* Outer glow (barrier halo) */}
      <path d={tp}  stroke="#00ffff" strokeWidth="19" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.08" filter="url(#c1s)"/>
      <path d={bot} stroke="#00ffff" strokeWidth="19" fill="none" strokeLinecap="round" opacity="0.08" filter="url(#c1s)"/>
      {/* Asphalt */}
      <path d={tp}  stroke="#10121e" strokeWidth="15" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <path d={bot} stroke="#10121e" strokeWidth="15" fill="none" strokeLinecap="round"/>
      {/* Wet road sheen */}
      <path d={tp}  stroke="#1a1e30" strokeWidth="8"  fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.35"/>
      <path d={bot} stroke="#1a1e30" strokeWidth="8"  fill="none" strokeLinecap="round" opacity="0.35"/>
      {/* Center line dashes */}
      <path d={tp}  stroke="white"   strokeWidth="0.7" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="6,9" opacity="0.25"/>
      <path d={bot} stroke="white"   strokeWidth="0.7" fill="none" strokeLinecap="round" strokeDasharray="6,9" opacity="0.25"/>
      {/* Cyan barrier glow edge */}
      <path d={tp}  stroke="#00ffff" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" filter="url(#c1g)"/>
      <path d={bot} stroke="#00ffff" strokeWidth="1.5" fill="none" strokeLinecap="round" opacity="0.7" filter="url(#c1g)"/>
      {/* Magenta inner markers at S-curves */}
      <circle cx="107" cy="50" r="3" fill="#ff00cc" opacity="0.5" filter="url(#c1g)"/>
      <circle cx="149" cy="50" r="3" fill="#ff00cc" opacity="0.5" filter="url(#c1g)"/>

      {/* ── START / FINISH ── */}
      <rect x="119" y="87" width="18" height="7" fill="#10121e"/>
      {[119,121,123,125,127,129,131,133].map((x,i)=>(
        <rect key={i} x={x} y={i%2===0?87:90.5} width="2" height="3" fill={i%2===0?"white":"#10121e"} opacity="0.9"/>
      ))}
      <rect x="119" y="86" width="18" height="1.5" fill="#00ffff" opacity="0.8" filter="url(#c1g)"/>

      {/* ── TINY CARS ON TRACK ── */}
      <rect x="120" y="89" width="8"  height="4" rx="0.8" fill="#1e2848"/>
      <rect x="126" y="89.5" width="2.5" height="1.5" fill="#aaddff" opacity="0.9"/>

      {/* ── HOLOGRAPHIC SCAN OVERLAY ── */}
      {([0,16,32,48,64,80,96] as number[]).map((y,i)=>(
        <rect key={i} x="0" y={y} width="220" height="0.6" fill="#00ffff" opacity="0.025"/>
      ))}
    </svg>
  );
}

function DesertHighwaySVG() {
  /* Track centerline: S-curve winding around central mesa */
  const tp = "M 14,96 C 14,80 8,65 14,50 C 20,35 36,24 55,20 L 80,20 C 93,20 99,30 99,40 C 99,54 108,60 122,60 C 136,60 145,54 145,40 C 145,30 151,20 164,20 L 188,20 C 207,24 216,38 216,55 C 216,72 208,86 200,96";
  const bot = "M 14,94 L 200,94";
  return (
    <svg viewBox="0 0 220 100" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="d1g" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <filter id="d1s" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.2"/></filter>
        <filter id="d1xs" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="0.6"/></filter>
        <linearGradient id="d1sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1c0d04"/><stop offset="100%" stopColor="#7a3c12"/>
        </linearGradient>
        <linearGradient id="d1gnd" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#c8955a"/><stop offset="100%" stopColor="#a06e3a"/>
        </linearGradient>
        <radialGradient id="d1sun" cx="50%" cy="15%" r="30%">
          <stop offset="0%" stopColor="#ffe090" stopOpacity="0.9"/>
          <stop offset="40%" stopColor="#ff9930" stopOpacity="0.5"/>
          <stop offset="100%" stopColor="#ff5500" stopOpacity="0"/>
        </radialGradient>
      </defs>

      {/* ── BASE ── */}
      {/* Sky */}
      <rect width="220" height="42" fill="url(#d1sky)"/>
      {/* Atmospheric sun haze */}
      <rect width="220" height="42" fill="url(#d1sun)"/>
      {/* Ground */}
      <rect x="0" y="38" width="220" height="62" fill="url(#d1gnd)"/>
      {/* Ground depth bands */}
      <rect x="0" y="38" width="220" height="2" fill="#b87c40" opacity="0.6"/>
      {/* Sand texture patches */}
      {([[10,45,30,8],[60,42,20,6],[100,44,35,7],[155,43,25,6],[190,46,28,8],
         [5,60,45,10],[80,58,30,8],[145,62,40,9],[5,80,60,12],[100,78,35,10],[170,76,45,12]] as number[][]).map(([x,y,w,h],i)=>(
        <ellipse key={i} cx={x+w/2} cy={y+h/2} rx={w/2} ry={h/2}
          fill={i%2===0?"#d4a060":"#b87040"} opacity="0.35"/>
      ))}

      {/* ── ROCK FORMATIONS / CANYON WALLS ── */}
      {/* Far left wall */}
      <polygon points="0,38 0,70 8,62 18,50 28,38" fill="#6e3818"/>
      <polygon points="0,38 18,50 12,38" fill="#7a4020" opacity="0.7"/>
      {/* Far right wall */}
      <polygon points="220,38 220,68 212,60 202,48 192,38" fill="#6e3818"/>
      <polygon points="220,38 202,48 208,38" fill="#7a4020" opacity="0.7"/>

      {/* ── CENTRAL MESA FORMATION (iconic landmark) ── */}
      {/* Mesa base shadow */}
      <ellipse cx="110" cy="52" rx="22" ry="8" fill="#5a2c08" opacity="0.4" filter="url(#d1s)"/>
      {/* Mesa body */}
      <polygon points="92,52 90,28 100,18 120,18 130,28 128,52" fill="#8B4513"/>
      {/* Mesa top cap (flat) */}
      <ellipse cx="110" cy="18" rx="11" ry="4" fill="#a05020"/>
      <ellipse cx="110" cy="18" rx="11" ry="4" fill="#c06828" opacity="0.6"/>
      {/* Mesa lit face */}
      <polygon points="100,18 90,28 92,52 110,52 110,18" fill="#9a4818" opacity="0.8"/>
      {/* Mesa shadow face */}
      <polygon points="120,18 130,28 128,52 110,52 110,18" fill="#6a2e0c" opacity="0.9"/>
      {/* Mesa top highlight */}
      <ellipse cx="108" cy="17" rx="7" ry="2.5" fill="#d08040" opacity="0.6"/>
      {/* Crack detail on mesa */}
      <line x1="110" y1="18" x2="112" y2="42" stroke="#5a2808" strokeWidth="0.8" opacity="0.7"/>
      <line x1="98"  y1="32" x2="102" y2="45" stroke="#5a2808" strokeWidth="0.6" opacity="0.5"/>

      {/* Secondary rock spires */}
      <polygon points="54,50 52,30 60,20 68,30 66,50" fill="#7e3a10"/>
      <ellipse cx="60" cy="20" rx="6" ry="2.5" fill="#9a4a20"/>
      <polygon points="55,30 52,30 54,50" fill="#5e2a08" opacity="0.8"/>

      <polygon points="158,52 156,34 164,24 172,34 170,52" fill="#7e3a10"/>
      <ellipse cx="164" cy="24" rx="6" ry="2.5" fill="#9a4a20"/>
      <polygon points="159,34 156,34 158,52" fill="#5e2a08" opacity="0.8"/>

      {/* Smaller rock clusters */}
      {([[20,60,12,16],[38,65,10,14],[176,62,14,18],[196,68,10,14]] as number[][]).map(([x,y,w,h],i)=>(
        <g key={i}>
          <polygon points={`${x},${y+h} ${x+w/2-2},${y} ${x+w},${y+h}`} fill="#7a3810" opacity="0.8"/>
          <polygon points={`${x},${y+h} ${x+w/2-2},${y} ${x+w/2},${y}`} fill="#9a4820" opacity="0.6"/>
        </g>
      ))}

      {/* ── CACTI ── */}
      {([[30,55],[42,68],[78,42],[148,42],[180,58],[196,72]] as number[][]).map(([x,y],i)=>(
        <g key={i}>
          <rect x={x-1} y={y-12} width="2.5" height="14" rx="1.2" fill="#2a5c14"/>
          <rect x={x-5}  y={y-8}  width="5"   height="2"  rx="1"   fill="#2a5c14"/>
          <rect x={x+1}  y={y-6}  width="4.5" height="2"  rx="1"   fill="#2a5c14"/>
        </g>
      ))}

      {/* ── TRACK SURFACE ── */}
      {/* Warm amber barrier glow */}
      <path d={tp}  stroke="#e06818" strokeWidth="19" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.12" filter="url(#d1xs)"/>
      <path d={bot} stroke="#e06818" strokeWidth="19" fill="none" strokeLinecap="round" opacity="0.12" filter="url(#d1xs)"/>
      {/* Dusty road surface */}
      <path d={tp}  stroke="#c89050" strokeWidth="15" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <path d={bot} stroke="#c89050" strokeWidth="15" fill="none" strokeLinecap="round"/>
      {/* Road depth shading */}
      <path d={tp}  stroke="#b07838" strokeWidth="10" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.4"/>
      <path d={bot} stroke="#b07838" strokeWidth="10" fill="none" strokeLinecap="round" opacity="0.4"/>
      {/* Center line dashes */}
      <path d={tp}  stroke="#e0c060" strokeWidth="0.8" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="6,8" opacity="0.6"/>
      <path d={bot} stroke="#e0c060" strokeWidth="0.8" fill="none" strokeLinecap="round" strokeDasharray="6,8" opacity="0.6"/>
      {/* Road edge lines (orange) */}
      <path d={tp}  stroke="#e06818" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" filter="url(#d1g)"/>
      <path d={bot} stroke="#e06818" strokeWidth="1.5" fill="none" strokeLinecap="round" opacity="0.7" filter="url(#d1g)"/>

      {/* ── TIRE TRACKS (dust marks) ── */}
      <path d={tp}  stroke="#9a6828" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.3" strokeDasharray="3,14"/>
      <path d={bot} stroke="#9a6828" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.3" strokeDasharray="3,14"/>

      {/* ── START/FINISH GANTRY ── */}
      <rect x="106" y="88" width="24" height="6" fill="#c08840"/>
      {[106,108,110,112,114,116,118,120,122,124,126,128].map((x,i)=>(
        <rect key={i} x={x} y={i%2===0?88:91} width="2" height="3" fill={i%2===0?"#f0e0a0":"#886030"} opacity="0.9"/>
      ))}
      <rect x="104" y="87" width="28" height="1.5" fill="#e06818" opacity="0.8" filter="url(#d1g)"/>
      <rect x="104" y="86" width="2"  height="8"  fill="#c08840"/>
      <rect x="130" y="86" width="2"  height="8"  fill="#c08840"/>

      {/* ── MINI RACING CAR (top-down) ── */}
      <rect x="112" y="90" width="12" height="5" rx="1" fill="#3a2010"/>
      <rect x="121" y="90.5" width="3" height="1.8" fill="#ffe090" opacity="0.9"/>
      <rect x="112" y="91"   width="3" height="1.5" fill="#ff3300" opacity="0.8"/>

      {/* Dust trail */}
      {([0,1,2,3] as number[]).map(i=>(
        <ellipse key={i} cx={108-i*8} cy={93+i} rx={2+i*1.5} ry={1.2+i*0.8} fill="#c89050" opacity={0.18-i*0.04}/>
      ))}

      {/* ── HOLOGRAPHIC SCAN LINES ── */}
      {([0,14,28,42,56,70,86] as number[]).map((y,i)=>(
        <rect key={i} x="0" y={y} width="220" height="0.6" fill="#e06818" opacity="0.018"/>
      ))}
    </svg>
  );
}

function MountainRallySVG() {
  /* Track centerline: hairpin switchbacks up mountain */
  const tp = "M 22,96 C 22,80 28,68 44,60 C 60,52 80,50 100,50 C 120,50 136,44 140,32 C 144,20 138,8 124,6 L 96,6 C 82,6 74,14 78,26 C 82,38 96,44 112,44 C 128,44 140,50 148,60 C 156,70 158,82 158,96";
  const bot = "M 22,94 L 158,94";
  return (
    <svg viewBox="0 0 220 100" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="m1g" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <filter id="m1s" x="-15%" y="-15%" width="130%" height="130%"><feGaussianBlur stdDeviation="1.5"/></filter>
        <filter id="m1xs" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="0.8"/></filter>
        <linearGradient id="m1sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#09101a"/><stop offset="100%" stopColor="#0d1a14"/>
        </linearGradient>
        <linearGradient id="m1ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#182818"/><stop offset="100%" stopColor="#0e1c0e"/>
        </linearGradient>
        <radialGradient id="m1mist" cx="50%" cy="60%" r="50%">
          <stop offset="0%" stopColor="#a0b8c0" stopOpacity="0.18"/>
          <stop offset="100%" stopColor="#a0b8c0" stopOpacity="0"/>
        </radialGradient>
      </defs>

      {/* ── BASE ── */}
      <rect width="220" height="100" fill="url(#m1sky)"/>

      {/* ── BACKGROUND MOUNTAINS ── */}
      <polygon points="0,55  0,40  14,22  28,38  42,24  58,42  70,55"   fill="#0c1416"/>
      <polygon points="50,55 58,42 72,26 88,42  96,32 112,48 120,55"  fill="#0e1618"/>
      <polygon points="105,55 112,48 126,28 142,46 150,36 165,52 170,55" fill="#0c1416"/>
      <polygon points="158,55 165,52 178,32 192,50 200,40 215,55 220,55" fill="#0e1618"/>
      {/* Snow caps */}
      <polygon points="14,22  22,34  6,34"   fill="#d8e8f0" opacity="0.65"/>
      <polygon points="72,26  80,38  64,38"  fill="#d8e8f0" opacity="0.6"/>
      <polygon points="126,28 134,40 118,40" fill="#d8e8f0" opacity="0.65"/>
      <polygon points="178,32 186,44 170,44" fill="#d8e8f0" opacity="0.55"/>
      {/* Mountain edge highlight */}
      <polyline points="0,40 14,22 28,38 42,24 58,42 70,55" fill="none" stroke="#182830" strokeWidth="0.8" opacity="0.5"/>
      <polyline points="58,42 72,26 88,42 96,32 112,48 120,55" fill="none" stroke="#182830" strokeWidth="0.8" opacity="0.5"/>

      {/* ── GROUND BASE ── */}
      <rect x="0" y="52" width="220" height="48" fill="url(#m1ground)"/>
      {/* Rock cliff faces left side */}
      <polygon points="0,52 0,100 12,100 16,78 8,60" fill="#141e14"/>
      <polygon points="0,52 8,60 4,52" fill="#1c2a1c" opacity="0.7"/>
      {/* Rock cliff faces right side */}
      <polygon points="220,52 220,100 168,100 164,78 172,60" fill="#141e14"/>
      <polygon points="220,52 172,60 174,52" fill="#1c2a1c" opacity="0.7"/>
      {/* Extra right-side cliffs outside the track */}
      <polygon points="162,52 160,100 220,100 220,70 190,58" fill="#101a10" opacity="0.7"/>
      <polygon points="162,52 190,58 175,52" fill="#182418" opacity="0.6"/>

      {/* ── DENSE PINE TREE CLUSTERS ── */}
      {/* Left forest block */}
      {([[0,78,8],[4,72,7],[8,80,8],[14,70,8],[20,78,7],[26,72,8],[0,90,9],[6,84,8],[12,88,8],[18,82,8],[24,90,7]] as number[][]).map(([x,y,h],i)=>(
        <polygon key={`lf${i}`} points={`${x},${y} ${x+5},${y-h} ${x+10},${y}`} fill={i%3===0?"#1a3018":i%3===1?"#223820":"#1e3416"}/>
      ))}
      {/* Right forest block (outside track loop) */}
      {([[162,78,8],[166,72,7],[172,80,8],[178,70,8],[184,78,7],[190,72,8],[196,80,8],[162,90,9],[168,84,8],[176,88,8],[184,84,7],[192,90,8],[200,78,7],[206,84,8]] as number[][]).map(([x,y,h],i)=>(
        <polygon key={`rf${i}`} points={`${x},${y} ${x+5},${y-h} ${x+10},${y}`} fill={i%3===0?"#1a3018":i%3===1?"#223820":"#1e3416"}/>
      ))}
      {/* Top background forest (outside top hairpin) */}
      {([[60,54,7],[66,50,8],[72,54,7],[78,52,8],[84,56,7],[90,52,7],[96,54,8],[102,52,7],[108,56,7],[114,50,8],[120,54,7],[126,52,8],[132,56,7],[138,52,8],[144,56,7],[150,52,8],[156,54,7],[162,52,8],[168,56,7],[174,52,8],[180,54,7],[186,58,8],[192,54,7],[198,56,8],[204,52,7],[210,56,8]] as number[][]).map(([x,y,h],i)=>(
        <polygon key={`tf${i}`} points={`${x},${y} ${x+5},${y-h} ${x+10},${y}`} fill={i%2===0?"#182c14":"#1e3418"} opacity="0.9"/>
      ))}
      {/* Inner loop forest (inside the hairpin) */}
      {([[36,64,7],[40,60,6],[46,64,7],[52,62,6],[58,66,7],[64,60,6],[70,64,7],[76,62,6],[82,66,7],[88,60,6],[94,64,7],[100,62,6],[106,66,7],[112,60,6],[118,64,7],[124,62,6],[130,66,7],[136,62,6]] as number[][]).map(([x,y,h],i)=>(
        <polygon key={`if${i}`} points={`${x},${y} ${x+5},${y-h} ${x+10},${y}`} fill={i%2===0?"#162812":"#1c3016"} opacity="0.85"/>
      ))}

      {/* ── GROUND MIST POCKETS ── */}
      <ellipse cx="50"  cy="70" rx="28" ry="8"  fill="#a0b8c0" opacity="0.10" filter="url(#m1s)"/>
      <ellipse cx="140" cy="72" rx="24" ry="7"  fill="#a0b8c0" opacity="0.10" filter="url(#m1s)"/>
      <ellipse cx="90"  cy="88" rx="30" ry="8"  fill="#c0ccd4" opacity="0.08" filter="url(#m1s)"/>
      <ellipse cx="110" cy="6"  rx="36" ry="10" fill="#a0b8d0" opacity="0.12" filter="url(#m1s)"/>

      {/* ── ROCKY CLIFFS DETAIL alongside track ── */}
      {([[22,75,12,15],[30,68,10,14],[155,76,10,14],[162,68,12,15]] as number[][]).map(([x,y,w,h],i)=>(
        <polygon key={i} points={`${x},${y+h} ${x+w/2},${y} ${x+w},${y+h}`}
          fill={i%2===0?"#1c2a1a":"#182418"} opacity="0.75"/>
      ))}

      {/* ── TRACK SURFACE ── */}
      {/* Outer green barrier glow */}
      <path d={tp}  stroke="#22bb44" strokeWidth="19" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.09" filter="url(#m1xs)"/>
      <path d={bot} stroke="#22bb44" strokeWidth="19" fill="none" strokeLinecap="round" opacity="0.09" filter="url(#m1xs)"/>
      {/* Asphalt */}
      <path d={tp}  stroke="#282c2a" strokeWidth="14" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <path d={bot} stroke="#282c2a" strokeWidth="14" fill="none" strokeLinecap="round"/>
      {/* Road surface sheen */}
      <path d={tp}  stroke="#323836" strokeWidth="8"  fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.4"/>
      <path d={bot} stroke="#323836" strokeWidth="8"  fill="none" strokeLinecap="round" opacity="0.4"/>
      {/* Center line dashes */}
      <path d={tp}  stroke="white"   strokeWidth="0.7" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="5,9" opacity="0.3"/>
      <path d={bot} stroke="white"   strokeWidth="0.7" fill="none" strokeLinecap="round" strokeDasharray="5,9" opacity="0.3"/>
      {/* Green barrier glow edge */}
      <path d={tp}  stroke="#22bb44" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.65" filter="url(#m1g)"/>
      <path d={bot} stroke="#22bb44" strokeWidth="1.5" fill="none" strokeLinecap="round" opacity="0.65" filter="url(#m1g)"/>
      {/* Gravel trap marks at hairpins */}
      <circle cx="110" cy="28" r="8"  fill="#303830" opacity="0.3"/>
      <circle cx="90"  cy="50" r="6"  fill="#282e28" opacity="0.25"/>
      <circle cx="140" cy="50" r="6"  fill="#282e28" opacity="0.25"/>

      {/* ── TIMING STAGE MARKERS ── */}
      <rect x="34"  y="57" width="2.5" height="9" fill="#e0e8f0"/><rect x="34"  y="57" width="2.5" height="3.5" fill="#e03020"/>
      <rect x="146" y="57" width="2.5" height="9" fill="#e0e8f0"/><rect x="146" y="57" width="2.5" height="3.5" fill="#22bb44"/>

      {/* ── START/FINISH ── */}
      <rect x="82" y="88" width="18" height="7" fill="#282c2a"/>
      {[82,84,86,88,90,92,94,96,98].map((x,i)=>(
        <rect key={i} x={x} y={i%2===0?88:91} width="2" height="3" fill={i%2===0?"#e0e8e0":"#282c2a"} opacity="0.8"/>
      ))}
      <rect x="80" y="87" width="22" height="1.5" fill="#22bb44" opacity="0.8" filter="url(#m1g)"/>
      <rect x="80" y="87" width="2"  height="8"   fill="#c0c8c0"/>
      <rect x="100" y="87" width="2" height="8"   fill="#c0c8c0"/>

      {/* ── MINI RALLY CAR (top-down) ── */}
      <rect x="86" y="90" width="11" height="5" rx="1" fill="#1a3060"/>
      <rect x="95" y="90.5" width="2.5" height="1.8" fill="#d8f0e0" opacity="0.9"/>
      <rect x="86" y="91"   width="2.5" height="1.5" fill="#ff3300" opacity="0.8"/>
      {/* Mud spray */}
      {([0,1,2] as number[]).map(i=>(
        <ellipse key={i} cx={82-i*6} cy={93+i} rx={1.5+i} ry={0.8+i*0.6} fill="#485040" opacity={0.2-i*0.05}/>
      ))}

      {/* ── HOLOGRAPHIC SCAN LINES ── */}
      {([0,14,28,42,56,70,86] as number[]).map((y,i)=>(
        <rect key={i} x="0" y={y} width="220" height="0.6" fill="#22bb44" opacity="0.02"/>
      ))}
    </svg>
  );
}

function GlacierRunSVG() {
  // Closed loop hugging a frozen lake, with a hairpin on the left (ice tunnel)
  const tp = "M 110,90 L 178,90 C 198,90 210,80 210,62 C 210,44 196,32 174,32 L 78,32 C 56,32 30,40 22,54 C 14,68 22,80 36,80 C 50,80 60,72 60,60 C 60,48 70,40 84,40 L 110,40 L 110,90 Z";
  return (
    <svg viewBox="0 0 220 100" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="g1g" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <filter id="g1xs" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.5"/></filter>
        <radialGradient id="g1amb" cx="50%" cy="40%" r="70%"><stop offset="0%" stopColor="#0c1a3a" stopOpacity="0.95"/><stop offset="100%" stopColor="#04081a" stopOpacity="1"/></radialGradient>
        <linearGradient id="g1aur" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#22ff99" stopOpacity="0"/>
          <stop offset="35%" stopColor="#22ff99" stopOpacity="0.55"/>
          <stop offset="65%" stopColor="#aa44ff" stopOpacity="0.55"/>
          <stop offset="100%" stopColor="#aa44ff" stopOpacity="0"/>
        </linearGradient>
        <linearGradient id="g1lake" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#9fd0f0"/>
          <stop offset="100%" stopColor="#5a8ec4"/>
        </linearGradient>
      </defs>

      {/* Sky background */}
      <rect width="220" height="100" fill="#04081a"/>
      <rect width="220" height="100" fill="url(#g1amb)"/>

      {/* Aurora bands */}
      <path d="M 0,18 Q 60,8 110,18 T 220,18 L 220,30 Q 160,22 110,30 T 0,30 Z" fill="url(#g1aur)" opacity="0.7" filter="url(#g1xs)"/>
      <path d="M 0,8  Q 70,2 130,10 T 220,8  L 220,16 Q 150,12 110,18 T 0,16 Z" fill="url(#g1aur)" opacity="0.45" filter="url(#g1xs)"/>

      {/* Stars */}
      {([[10,4],[28,3],[55,5],[80,2],[120,4],[150,3],[180,5],[200,2],[40,9],[100,7],[170,9]] as number[][]).map(([x,y],i)=>(
        <circle key={i} cx={x} cy={y} r={0.7} fill="#ffffff" opacity={0.85}/>
      ))}

      {/* Distant mountain peaks */}
      <polygon points="0,52 22,30 38,46 50,28 70,52" fill="#0e1a36"/>
      <polygon points="22,30 30,38 38,30" fill="#1a2a4a" opacity="0.7"/>
      <polygon points="50,28 58,38 66,30" fill="#1a2a4a" opacity="0.7"/>
      <polygon points="60,52 84,26 100,44 116,30 132,48 150,28 168,52" fill="#0a1430"/>
      <polygon points="84,26 92,36 100,26" fill="#cfe0f5" opacity="0.85"/>
      <polygon points="116,30 124,40 132,30" fill="#cfe0f5" opacity="0.8"/>
      <polygon points="150,28 158,40 166,28" fill="#cfe0f5" opacity="0.85"/>
      <polygon points="148,52 168,32 184,46 200,30 220,52" fill="#0e1a36"/>
      <polygon points="168,32 176,40 184,32" fill="#1a2a4a" opacity="0.7"/>

      {/* Snow ground */}
      <rect x="0" y="50" width="220" height="50" fill="#dfeaf6"/>
      <rect x="0" y="50" width="220" height="2" fill="#a8c0dc" opacity="0.6"/>

      {/* Snow drifts */}
      <ellipse cx="20" cy="92" rx="22" ry="5" fill="#ffffff"/>
      <ellipse cx="200" cy="94" rx="26" ry="5" fill="#ffffff"/>
      <ellipse cx="110" cy="98" rx="40" ry="4" fill="#ffffff" opacity="0.85"/>

      {/* Frozen lake (inside the loop, near the top) */}
      <ellipse cx="135" cy="60" rx="40" ry="11" fill="url(#g1lake)" opacity="0.92"/>
      <ellipse cx="135" cy="58" rx="36" ry="6" fill="#cfeaff" opacity="0.55"/>
      {/* Cracks */}
      <path d="M 110,60 L 130,58 L 150,62 M 135,52 L 138,58 L 132,66" stroke="#7fa8c8" strokeWidth="0.4" fill="none" opacity="0.7"/>

      {/* Ice tunnel arch over the left hairpin */}
      <path d="M 22,54 Q 22,38 38,38 Q 54,38 54,54" stroke="#bfe6ff" strokeWidth="2.6" fill="none" opacity="0.85" filter="url(#g1g)"/>
      <path d="M 26,54 Q 26,42 38,42 Q 50,42 50,54" stroke="#aa44ff" strokeWidth="0.9" fill="none" opacity="0.8" filter="url(#g1g)"/>

      {/* Track surface */}
      {/* Outer cyan glow */}
      <path d={tp} stroke="#88ccff" strokeWidth="19" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.10" filter="url(#g1xs)"/>
      {/* Ice road */}
      <path d={tp} stroke="#cfe8ff" strokeWidth="13" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      {/* Glare ice sheen */}
      <path d={tp} stroke="#ffffff" strokeWidth="7"  fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.45"/>
      {/* Center dashes */}
      <path d={tp} stroke="#ffffff" strokeWidth="0.7" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="5,9" opacity="0.55"/>
      {/* Edge glow */}
      <path d={tp} stroke="#88ccff" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" filter="url(#g1g)"/>

      {/* Orange hazard beacons along the track */}
      {([[30,72],[42,82],[58,76],[88,36],[120,36],[156,36],[184,40],[202,52],[200,72]] as number[][]).map(([x,y],i)=>(
        <g key={i}>
          <circle cx={x} cy={y} r="1.4" fill="#ff8800" filter="url(#g1g)"/>
          <circle cx={x} cy={y} r="0.7" fill="#ffe0b0"/>
        </g>
      ))}

      {/* Start/finish */}
      <rect x="100" y="86" width="14" height="6" fill="#1c2a3a"/>
      {[100,102,104,106,108,110,112].map((x,i)=>(
        <rect key={i} x={x} y={i%2===0?86:89} width="2" height="3" fill={i%2===0?"#ffffff":"#1c2a3a"}/>
      ))}
      <rect x="98"  y="85" width="2" height="8" fill="#cfe8ff"/>
      <rect x="114" y="85" width="2" height="8" fill="#cfe8ff"/>

      {/* Mini car on the start straight */}
      <rect x="108" y="78" width="6" height="9" rx="1.2" fill="#3a8edc"/>
      <rect x="109" y="79" width="4" height="2" fill="#cfeaff" opacity="0.9"/>
      <rect x="110" y="84" width="2" height="1.5" fill="#ff5500"/>

      {/* Snow flurries */}
      {([[10,20],[40,14],[70,24],[100,16],[140,22],[170,18],[195,26],[60,40],[150,48]] as number[][]).map(([x,y],i)=>(
        <circle key={i} cx={x} cy={y} r="0.6" fill="#ffffff" opacity="0.85"/>
      ))}
    </svg>
  );
}

const TRACK_SVGS = [CityCircuitSVG, DesertHighwaySVG, MountainRallySVG, GlacierRunSVG];

/* ─── Key cap component ─────────────────────────────────────────────────── */
function KeyCap({ label }: { label: string }) {
  return (
    <div
      className="key-cap flex items-center justify-center select-none"
      style={{
        width: 38, height: 38,
        background: BRUSHED(160),
        border: `1px solid ${C.borderLit}`,
        borderBottom: `3px solid #06080a`,
        borderRight: `1px solid ${C.border}`,
        boxShadow: `0 3px 8px #00000088, inset 0 1px 0 rgba(255,255,255,0.1)`,
        color: C.textMid,
        fontFamily: "var(--app-font-display)",
        fontWeight: 700,
        fontSize: 13,
        cursor: "default",
        position: "relative",
      }}
    >
      <div style={{ position: "absolute", top: 3, left: 4, right: 4, height: 1, background: "rgba(255,255,255,0.09)" }}/>
      {label}
    </div>
  );
}

/* ─── Main component ────────────────────────────────────────────────────── */
export default function MenuPage({ selectedMapId, onSelectMap, onStart, onLeaderboard, onMultiplayer, onGarage, onShop, onSettings, balance }: MenuPageProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const driveRef = useRef<HTMLSpanElement>(null);
  const [view, setView] = useState<"main" | "championship" | "freeRace">("main");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string | null>(null);
  const [champState, setChampState] = useState(() => loadChampionship());
  useEffect(() => {
    if (view === "championship") setChampState(loadChampionship());
  }, [view]);
  const selectedMap  = MAPS.find(m => m.id === selectedMapId) ?? MAPS[0];
  const selectedIdx  = MAPS.findIndex(m => m.id === selectedMapId);
  const selectedTheme = CARD_THEMES[selectedIdx] ?? CARD_THEMES[0];

  const eco       = loadEconomy();
  const activeCar = getCarById(eco.selectedCarId);

  /* title scramble — only scrambles the DRIVE span, preserving the chrome HYPER span */
  useEffect(() => {
    const el = driveRef.current;
    if (!el) return;
    const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    const WORD  = "DRIVE";
    let it = 0;
    const iv = setInterval(() => {
      el.textContent = WORD.split("").map((ch, i) => {
        if (i < it) return WORD[i];
        return CHARS[Math.floor(Math.random() * CHARS.length)];
      }).join("");
      if (it >= WORD.length) clearInterval(iv);
      it += 0.35;
    }, 40);
    return () => clearInterval(iv);
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden select-none" style={{ background: C.bg, fontFamily: "var(--app-font-sans)" }}>
      <style>{`
        @keyframes spotSweep {
          0%,100%{opacity:.7} 50%{opacity:.9}
        }
        @keyframes revNeedle {
          0%,100%{transform:rotate(-120deg)} 50%{transform:rotate(-30deg)}
        }
        @keyframes speedPulse {
          0%,100%{opacity:.55} 50%{opacity:.85}
        }
        @keyframes titleShine {
          0%{background-position:200% center}
          100%{background-position:-200% center}
        }
        @keyframes ignPulse {
          0%,100%{box-shadow:0 0 18px ${C.red}99,0 6px 28px #00000099,inset 0 1px 0 rgba(255,255,255,.22),inset 0 -2px 0 rgba(0,0,0,.5)}
          50%{box-shadow:0 0 32px ${C.redHot}cc,0 8px 36px #000000bb,inset 0 1px 0 rgba(255,255,255,.28),inset 0 -2px 0 rgba(0,0,0,.5)}
        }
        @keyframes ledOn {
          0%,45%,55%,100%{opacity:1} 50%{opacity:.2}
        }
        @keyframes tireMark {
          0%{opacity:0;transform:scaleX(0)} 100%{opacity:1;transform:scaleX(1)}
        }
        @keyframes scanBar {
          0%{transform:translateY(-100%);opacity:0}
          5%{opacity:.04}
          95%{opacity:.04}
          100%{transform:translateY(100vh);opacity:0}
        }
        .map-card:hover .card-inner{transform:translateY(-3px);filter:brightness(1.1)}
        .card-inner{transition:transform .22s ease,filter .22s ease}
        .start-btn:hover{filter:brightness(1.18);transform:translateY(-1px)}
        .start-btn:active{transform:translateY(1px) scale(.98);filter:brightness(.88)}
        .dash-btn:hover{filter:brightness(1.22);transform:translateX(2px)}
        .dash-btn:active{transform:scale(.97)}
        .key-cap:hover{transform:translateY(-1px);filter:brightness(1.25)}
        .key-cap:active{transform:translateY(2px)}
        .key-cap{transition:transform .08s,filter .12s}
        .start-btn,.dash-btn{transition:transform .12s,filter .12s}
      `}</style>

      <AnimatedNeonBackground/>

      {/* ── CENTRE CONTENT ────────────────────────────────────────── */}
      <div className="relative z-10 flex flex-col items-center gap-4" style={{marginLeft:0,marginRight:0}}>

        {/* Series badge */}
        <div style={{marginTop:18,display:"flex",alignItems:"center",gap:12}}>
          <div style={{height:1,width:55,background:`linear-gradient(90deg,transparent,${C.textDim})`}}/>
          <span style={{color:C.textDim,fontSize:8,letterSpacing:"0.45em"}}>FUTURISTIC RACING CHAMPIONSHIP</span>
          <div style={{height:1,width:55,background:`linear-gradient(90deg,${C.textDim},transparent)`}}/>
        </div>

        {/* ── TITLE ─────────────────────────────────────────────── */}
        <div style={{position:"relative",textAlign:"center",paddingBottom:4}}>
          {[8,5,2].map((offset,i)=>(
            <h1 key={i} style={{
              position:"absolute",top:offset,left:0,
              width:"100%",textAlign:"center",
              fontSize:"clamp(44px,6.4vw,76px)",fontWeight:900,fontFamily:"var(--app-font-display)",letterSpacing:"0.05em",
              color:i===0?"#06070a":i===1?"#0f1218":"#181e26",
              userSelect:"none",margin:0,lineHeight:1,
            }}>HYPER DRIVE</h1>
          ))}
          <h1 ref={titleRef} style={{
            position:"relative",
            fontSize:"clamp(44px,6.4vw,76px)",fontWeight:900,fontFamily:"var(--app-font-display)",letterSpacing:"0.05em",
            userSelect:"none",lineHeight:1,margin:0,
          }}>
            <span className="menu-hyper" style={{color:C.chromeBrt,display:"inline",textShadow:`0 2px 8px rgba(0,0,0,.9), 0 0 24px ${C.chromeBrt}33`}}>HYPER{" "}</span>
            <span ref={driveRef} className="menu-drive" style={{color:C.redHot,display:"inline",textShadow:`0 0 18px ${C.redHot}99, 0 0 36px ${C.red}55`}}>DRIVE</span>
          </h1>
          <div style={{height:3,background:C.red,boxShadow:`0 0 12px ${C.red}`,marginTop:2}}/>
          <div style={{height:1,background:`linear-gradient(90deg,transparent,${C.redHot}88,transparent)`,marginTop:2}}/>
        </div>

        {view === "main" ? (
          /* ══════════════════ MAIN VIEW ══════════════════ */
          <>
            {/* CHAMPIONSHIP + FREE RACE — side-by-side */}
            <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:10,width:"100%",maxWidth:560,marginTop:"clamp(40px, 18vh, 220px)"}}>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,width:"100%"}}>
                {([
                  { label:"CHAMPIONSHIP", Icon:IconTrophy, iconGlow:"#ffd24a", primary:C.red,  hot:C.redHot, deep:"#a01808", target:"championship" as const },
                  { label:"FREE RACE",    Icon:IconFlag,   iconGlow:"#7fd9ff", primary:C.blue, hot:"#3da2ff", deep:"#0a3a78", target:"freeRace" as const },
                ]).map(({label,Icon,iconGlow,primary,hot,deep,target})=>(
                  <button
                    key={label}
                    className="start-btn btn-glow relative w-full font-display"
                    onClick={()=>setView(target)}
                    style={{
                      background:`linear-gradient(180deg,${hot} 0%,${primary} 45%,${deep} 100%)`,
                      border:`1px solid ${primary}`,
                      padding:"16px 18px",
                      color:"#fff",
                      fontWeight:800,
                      fontSize:16,
                      letterSpacing:"0.22em",
                      cursor:"pointer",
                      clipPath:"polygon(16px 0%,100% 0%,calc(100% - 16px) 100%,0% 100%)",
                      animation:"ignPulse 2.5s ease-in-out infinite",
                      textShadow:"0 1px 4px rgba(0,0,0,.6)",
                      boxShadow:`0 0 18px ${primary}99,0 6px 28px #00000099,inset 0 1px 0 rgba(255,255,255,.22),inset 0 -2px 0 rgba(0,0,0,.5)`,
                      position:"relative",
                      whiteSpace:"nowrap",
                      display:"flex",alignItems:"center",justifyContent:"center",gap:10,
                    }}
                  >
                    <div style={{position:"absolute",top:0,left:"16px",right:"16px",height:2,background:"rgba(255,255,255,.3)",pointerEvents:"none"}}/>
                    <div style={{position:"absolute",bottom:0,left:"16px",right:"16px",height:3,background:"rgba(0,0,0,.45)",pointerEvents:"none"}}/>
                    <Icon size={20} color="#fff" glow={iconGlow} className="icon-shine" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              {/* Secondary buttons */}
              <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:10,width:"100%"}}>
                {([
                  {label:"GARAGE",     color:C.orange, Icon:IconWrench,  glow:"#ffae5a", fn:onGarage},
                  {label:"SHOP",       color:"#00e6ff",Icon:IconShop,    glow:"#00e6ff", fn:onShop},
                  {label:"MULTIPLAYER",color:C.blue,   Icon:IconNetwork, glow:"#7fd9ff", fn:onMultiplayer},
                  {label:"RECORDS",    color:C.silver, Icon:IconMedal,   glow:"#dce8f4", fn:onLeaderboard},
                  {label:"SETTINGS",   color:"#b48cff",Icon:IconGear,    glow:"#b48cff", fn:onSettings},
                ] as const).map(({label,color,Icon,glow,fn})=>(
                  <button key={label} className="dash-btn btn-glow font-display" onClick={fn} style={{
                    background:BRUSHED(),
                    border:`1px solid ${C.borderLit}`,
                    padding:"10px 8px",
                    color,
                    fontWeight:700,
                    fontSize:10,
                    letterSpacing:"0.22em",
                    cursor:"pointer",
                    boxShadow:`0 0 10px rgba(0,0,0,.6),0 4px 14px #00000088,inset 0 1px 0 rgba(255,255,255,.1),inset 0 -2px 0 rgba(0,0,0,.5)`,
                    clipPath:"polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%)",
                    position:"relative",
                  }}>
                    <div style={{position:"absolute",top:0,left:"8px",right:"8px",height:1,background:"rgba(255,255,255,.12)"}}/>
                    <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:5}}>
                      <Icon size={18} color={color} glow={glow} className="icon-shine" />
                      <span>{label}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

          </>
        ) : view === "championship" ? (
          /* ══════════════════ CHAMPIONSHIP VIEW ══════════════════ */
          <div style={{width:"100%",maxWidth:760,display:"flex",flexDirection:"column",gap:16,paddingBottom:24,marginTop:14}}>
            {/* ← BACK + header */}
            <div style={{display:"flex",alignItems:"center",gap:16}}>
              <button
                className="dash-btn btn-glow font-display"
                onClick={()=>setView("main")}
                style={{
                  background:BRUSHED(),
                  border:`1px solid ${C.borderLit}`,
                  padding:"7px 16px",
                  color:C.silver,
                  fontWeight:700,
                  fontSize:10,
                  letterSpacing:"0.22em",
                  cursor:"pointer",
                  clipPath:"polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%)",
                  display:"flex",alignItems:"center",gap:8,
                }}
              ><IconArrowLeft size={12} color={C.silver} glow="#dce8f433" className="icon-shine"/>BACK</button>
              <div style={{display:"flex",alignItems:"center",gap:10,flex:1}}>
                <div style={{width:3,height:14,background:C.red}}/>
                <span style={{color:C.textMid,fontSize:8,letterSpacing:"0.38em"}}>CHAMPIONSHIP · 20 LEVELS</span>
                <div style={{height:1,flex:1,background:`linear-gradient(90deg,${C.borderLit},transparent)`}}/>
                <span style={{color:C.textDim,fontSize:9,letterSpacing:"0.2em"}}>
                  {champState.completed.length}/{CHAMPIONSHIP_TOTAL}
                </span>
              </div>
            </div>

            {/* Level grid 5×4 */}
            <div style={{display:"grid",gridTemplateColumns:"repeat(5, minmax(0,1fr))",gap:10}}>
              {getChampionshipLevels().map((lvl)=>{
                const unlocked  = isLevelUnlocked(lvl.level, champState);
                const completed = isLevelCompleted(lvl.level, champState);
                const next      = unlocked && !completed && lvl.level === champState.unlockedThrough;
                const diff      = DIFF_COLORS[lvl.difficulty] ?? DIFF_COLORS.Easy;
                const accent    = !unlocked ? "#2a2f38" : completed ? "#22cc44" : next ? C.red : diff.track;
                const glow      = !unlocked ? "transparent" : completed ? "#22cc4455" : next ? `${C.red}66` : `${diff.track}55`;
                return (
                  <button
                    key={lvl.level}
                    disabled={!unlocked}
                    onClick={()=>{
                      if (!unlocked) return;
                      const map = MAPS.find(m=>m.id===lvl.mapId) ?? MAPS[0];
                      onSelectMap(map);
                      audioManager.unlock();
                      onStart(map, lvl.level, lvl.difficulty.toUpperCase() as "EASY" | "MEDIUM" | "HARD");
                    }}
                    style={{
                      position:"relative",
                      aspectRatio:"1 / 1",
                      background: unlocked ? "linear-gradient(180deg,#0f1218 0%,#070a10 100%)" : "linear-gradient(180deg,#0a0c11 0%,#06070a 100%)",
                      border:`1px solid ${accent}`,
                      boxShadow: unlocked ? `0 0 14px ${glow},0 4px 14px #00000088,inset 0 1px 0 rgba(255,255,255,.06)` : "0 2px 6px #00000088",
                      cursor: unlocked ? "pointer" : "not-allowed",
                      padding:"6px 4px",
                      fontFamily:"var(--app-font-display)",
                      display:"flex",
                      flexDirection:"column",
                      alignItems:"center",
                      justifyContent:"space-between",
                      transition:"transform .12s, filter .12s",
                      opacity: unlocked ? 1 : 0.55,
                      overflow:"hidden",
                    }}
                    onMouseEnter={(e)=>{ if(unlocked){ (e.currentTarget as HTMLButtonElement).style.transform="translateY(-2px)"; (e.currentTarget as HTMLButtonElement).style.filter="brightness(1.15)"; }}}
                    onMouseLeave={(e)=>{ (e.currentTarget as HTMLButtonElement).style.transform="translateY(0)"; (e.currentTarget as HTMLButtonElement).style.filter="brightness(1)"; }}
                  >
                    {next && <div style={{position:"absolute",top:0,left:0,right:0,height:2,background:C.red,boxShadow:`0 0 8px ${C.red}`}}/>}
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",width:"100%"}}>
                      <span style={{color:C.textDim,fontSize:7,letterSpacing:"0.2em"}}>LV</span>
                      {completed && <span style={{color:"#22cc44",fontSize:11,lineHeight:1,textShadow:"0 0 6px #22cc4488"}}>✓</span>}
                      {!unlocked && (
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#5a6070" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="5" y="11" width="14" height="9" rx="1" />
                          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                        </svg>
                      )}
                    </div>
                    <span style={{
                      color: !unlocked ? "#3e4452" : completed ? "#22cc44" : next ? C.redHot : C.chrome,
                      fontSize:22,fontWeight:900,lineHeight:1,
                      textShadow: unlocked ? `0 0 10px ${glow}` : "none",
                    }}>{String(lvl.level).padStart(2,"0")}</span>
                    <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:2,width:"100%"}}>
                      <span style={{
                        color: !unlocked ? "#3a3f4a" : diff.fg,
                        fontSize:7,letterSpacing:"0.2em",fontWeight:700,
                      }}>{lvl.difficulty.toUpperCase()}</span>
                      <span style={{
                        color: !unlocked ? "#2e333d" : C.textDim,
                        fontSize:6,letterSpacing:"0.12em",textAlign:"center",
                        whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",maxWidth:"100%",
                      }}>{lvl.mapName}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Divider + FREE RACE */}
            <div style={{display:"flex",alignItems:"center",gap:10,marginTop:6}}>
              <div style={{height:1,flex:1,background:`linear-gradient(90deg,transparent,${C.borderLit},transparent)`}}/>
              <span style={{color:C.textDim,fontSize:8,letterSpacing:"0.4em"}}>OR</span>
              <div style={{height:1,flex:1,background:`linear-gradient(90deg,transparent,${C.borderLit},transparent)`}}/>
            </div>

            <button
              className="start-btn btn-glow font-display"
              onClick={()=>setView("freeRace")}
              style={{
                background:`linear-gradient(180deg,#1a2436 0%,#0d1422 45%,#070b14 100%)`,
                border:`1px solid ${C.blue}`,
                padding:"14px 28px",
                color:C.blue,
                fontWeight:800,
                fontSize:14,
                letterSpacing:"0.30em",
                cursor:"pointer",
                clipPath:"polygon(14px 0%,100% 0%,calc(100% - 14px) 100%,0% 100%)",
                boxShadow:`0 0 16px ${C.blue}55,0 4px 16px #000000aa,inset 0 1px 0 rgba(255,255,255,.08)`,
                textShadow:`0 0 10px ${C.blue}77`,
                position:"relative",
                width:"100%",
                display:"flex",alignItems:"center",justifyContent:"center",gap:12,
              }}
            >
              <div style={{position:"absolute",top:0,left:"14px",right:"14px",height:2,background:"rgba(255,255,255,.18)",pointerEvents:"none"}}/>
              <div style={{position:"absolute",bottom:0,left:"14px",right:"14px",height:3,background:"rgba(0,0,0,.4)",pointerEvents:"none"}}/>
              <IconFlag size={18} color={C.blue} glow="#7fd9ff" className="icon-shine" />
              <span>FREE RACE — CUSTOM</span>
            </button>
          </div>
        ) : (
          /* ══════════════════ FREE RACE VIEW ══════════════════ */
          <div style={{width:"100%",maxWidth:760,display:"flex",flexDirection:"column",gap:18,paddingBottom:24}}>

            {/* ← BACK */}
            <div style={{display:"flex",alignItems:"center",gap:16,marginTop:4}}>
              <button
                className="dash-btn btn-glow font-display"
                onClick={()=>{setView("main");setSelectedDifficulty(null);}}
                style={{
                  background:BRUSHED(),
                  border:`1px solid ${C.borderLit}`,
                  padding:"7px 16px",
                  color:C.silver,
                  fontWeight:700,
                  fontSize:10,
                  letterSpacing:"0.22em",
                  cursor:"pointer",
                  clipPath:"polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%)",
                  display:"flex",alignItems:"center",gap:8,
                }}
              ><IconArrowLeft size={12} color={C.silver} glow="#dce8f433" className="icon-shine"/>BACK</button>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <div style={{height:1,flex:1,width:60,background:`linear-gradient(90deg,${C.borderLit},transparent)`}}/>
                <span style={{color:C.textMid,fontSize:8,letterSpacing:"0.38em"}}>SELECT YOUR RACE</span>
              </div>
            </div>

            {/* ── SECTION 1: SELECT CIRCUIT ── */}
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <div style={{width:3,height:14,background:C.blue}}/>
                <span style={{color:C.textMid,fontSize:8,letterSpacing:"0.38em"}}>SELECT CIRCUIT</span>
                <div style={{height:1,flex:1,background:`linear-gradient(90deg,${C.borderLit},transparent)`}}/>
              </div>

              <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:14,width:"100%"}}>
                {MAPS.map((map,i)=>{
                  const isSelected = map.id === selectedMapId;
                  const theme = CARD_THEMES[i] ?? CARD_THEMES[0];
                  const Svg   = TRACK_SVGS[i]  ?? TRACK_SVGS[0];
                  const diff  = DIFF_COLORS[map.difficulty] ?? DIFF_COLORS.Easy;
                  return (
                    <button key={map.id} className="map-card text-left focus:outline-none" onClick={()=>onSelectMap(map)} style={{padding:0,background:"none",border:"none",cursor:"pointer"}}>
                      <div className="card-inner" style={{
                        background:BRUSHED(),
                        border:`1px solid ${isSelected ? theme.accent : C.borderLit}`,
                        boxShadow:isSelected ? `0 0 22px ${theme.glow},0 8px 28px #00000099,inset 0 1px 0 rgba(255,255,255,.1)` : `0 4px 18px #00000077,inset 0 1px 0 rgba(255,255,255,.06)`,
                        overflow:"hidden",
                      }}>
                        {isSelected && <div style={{height:2,background:theme.accent,boxShadow:`0 0 10px ${theme.accent}`}}/>}
                        <div style={{height:88,background:"#05060a",overflow:"hidden",position:"relative"}}>
                          <Svg/>
                          <div style={{position:"absolute",inset:0,background:"linear-gradient(180deg,transparent 55%,#1a1e24 100%)"}}/>
                          {[[4,4,"top","left"],[4,4,"top","right"],[4,4,"bottom","left"],[4,4,"bottom","right"]].map(([t,l,vy,hx],bi)=>(
                            <div key={bi} style={{
                              position:"absolute",[vy]:t,[hx]:l,width:9,height:9,
                              borderTop:vy==="top"?`1.5px solid ${theme.accent}`:"none",
                              borderBottom:vy==="bottom"?`1.5px solid ${theme.accent}`:"none",
                              borderLeft:hx==="left"?`1.5px solid ${theme.accent}`:"none",
                              borderRight:hx==="right"?`1.5px solid ${theme.accent}`:"none",
                              opacity:.7,
                            }}/>
                          ))}
                          <div style={{position:"absolute",bottom:5,left:0,right:0,display:"flex",justifyContent:"center"}}>
                            <span style={{color:theme.accent,fontSize:8,letterSpacing:"0.22em",background:"rgba(0,0,0,.75)",padding:"1px 7px",fontFamily:"var(--app-font-display)"}}>{theme.label}</span>
                          </div>
                        </div>
                        <div style={{padding:"8px 10px",background:"linear-gradient(180deg,#0f1214 0%,#0a0c0f 100%)"}}>
                          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:3}}>
                            <span style={{color:isSelected?theme.accent:C.text,fontSize:11,fontWeight:700,letterSpacing:"0.14em"}}>{map.name}</span>
                            {isSelected && <div style={{width:5,height:5,background:theme.accent,boxShadow:`0 0 5px ${theme.accent}`,transform:"rotate(45deg)"}}/>}
                          </div>
                          <p style={{color:C.textMid,fontSize:9,lineHeight:1.45,marginBottom:7}}>{map.description}</p>
                          <div style={{display:"flex",alignItems:"center",gap:8}}>
                            <div style={{flex:1,height:3,background:C.panelMid,position:"relative",overflow:"hidden"}}>
                              <div style={{
                                position:"absolute",left:0,top:0,bottom:0,
                                width:map.difficulty==="Easy"?"33%":map.difficulty==="Medium"?"66%":"100%",
                                background:diff.track,boxShadow:`0 0 5px ${diff.track}88`,
                              }}/>
                            </div>
                            <span style={{color:diff.fg,fontSize:9,fontWeight:700,letterSpacing:"0.18em"}}>{map.difficulty.toUpperCase()}</span>
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ── SECTION 2: SELECT DIFFICULTY ── */}
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <div style={{width:3,height:14,background:C.orange}}/>
                <span style={{color:C.textMid,fontSize:8,letterSpacing:"0.38em"}}>SELECT DIFFICULTY</span>
                <div style={{height:1,flex:1,background:`linear-gradient(90deg,${C.borderLit},transparent)`}}/>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12}}>
                {([
                  {label:"EASY",   color:"#22cc44", glow:"#22cc4444", desc:"Relaxed pace · Forgiving handling"},
                  {label:"MEDIUM", color:C.orange,  glow:"#e0601844", desc:"Balanced challenge · Standard grip"},
                  {label:"HARD",   color:C.red,     glow:"#d4221444", desc:"Maximum aggression · Razor grip"},
                ] as {label:string;color:string;glow:string;desc:string}[]).map(({label,color,glow,desc})=>{
                  const active = selectedDifficulty === label;
                  return (
                    <button
                      key={label}
                      onClick={()=>setSelectedDifficulty(label)}
                      style={{
                        background: active ? BRUSHED() : C.panel,
                        border:`1px solid ${active ? color : C.borderLit}`,
                        boxShadow: active ? `0 0 18px ${glow},0 4px 16px #00000088,inset 0 1px 0 rgba(255,255,255,.1)` : `0 2px 8px #00000066`,
                        padding:"14px 10px",
                        cursor:"pointer",
                        fontFamily:"var(--app-font-display)",
                        display:"flex",
                        flexDirection:"column",
                        alignItems:"center",
                        gap:6,
                        transition:"border-color .15s,box-shadow .15s",
                        position:"relative",
                        overflow:"hidden",
                      }}
                    >
                      {active && <div style={{position:"absolute",top:0,left:0,right:0,height:2,background:color,boxShadow:`0 0 8px ${color}`}}/>}
                      <span style={{color: active ? color : C.chrome,fontSize:13,fontWeight:900,letterSpacing:"0.28em",textShadow: active ? `0 0 14px ${color}99` : "none"}}>{label}</span>
                      <span style={{color:C.textDim,fontSize:8,letterSpacing:"0.1em",textAlign:"center",lineHeight:1.4}}>{desc}</span>
                      {active && (
                        <div style={{position:"absolute",bottom:6,right:8,width:5,height:5,background:color,transform:"rotate(45deg)",boxShadow:`0 0 6px ${color}`}}/>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ── START RACE — disabled until both selected ── */}
            {(()=>{
              const ready = !!selectedDifficulty;
              return (
                <button
                  className={`font-display ${ready?"start-btn btn-glow":""}`}
                  disabled={!ready}
                  onClick={()=>{ if(ready) { audioManager.unlock(); onStart(selectedMap, undefined, selectedDifficulty as "EASY" | "MEDIUM" | "HARD"); } }}
                  style={{
                    background: ready
                      ? `linear-gradient(180deg,${C.redHot} 0%,${C.red} 45%,#a01808 100%)`
                      : `linear-gradient(180deg,#2a1010 0%,#1a0c0c 100%)`,
                    border:`1px solid ${ready ? C.red : "#2a1818"}`,
                    padding:"14px 28px",
                    color: ready ? "#fff" : C.textDim,
                    fontWeight:800,
                    fontSize:16,
                    letterSpacing:"0.24em",
                    cursor: ready ? "pointer" : "not-allowed",
                    clipPath:"polygon(14px 0%,100% 0%,calc(100% - 14px) 100%,0% 100%)",
                    animation: ready ? "ignPulse 2.5s ease-in-out infinite" : "none",
                    textShadow: ready ? "0 1px 4px rgba(0,0,0,.6)" : "none",
                    position:"relative",
                    width:"100%",
                    display:"flex",alignItems:"center",justifyContent:"center",gap:12,
                  }}
                >
                  {ready && <div style={{position:"absolute",top:0,left:"14px",right:"14px",height:2,background:"rgba(255,255,255,.3)",pointerEvents:"none"}}/>}
                  {ready && <div style={{position:"absolute",bottom:0,left:"14px",right:"14px",height:3,background:"rgba(0,0,0,.45)",pointerEvents:"none"}}/>}
                  {ready ? <><IconFlag size={18} color="#fff" glow="#ffd24a" className="icon-shine"/><span>START RACE</span></> : <span>SELECT CIRCUIT + DIFFICULTY</span>}
                </button>
              );
            })()}

          </div>
        )}

      </div>
    </div>
  );
}
