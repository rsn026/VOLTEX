import { useEffect, useRef, useState } from "react";
import { MAPS, type MapConfig } from "@/lib/maps";
import { loadEconomy } from "@/lib/economy";
import { getCarById } from "@/lib/carDefs";
import { audioManager } from "@/lib/audioManager";

interface MenuPageProps {
  selectedMapId: string;
  onSelectMap: (map: MapConfig) => void;
  onStart: (map: MapConfig) => void;
  onLeaderboard: () => void;
  onMultiplayer: () => void;
  onGarage: () => void;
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

const TRACK_SVGS = [CityCircuitSVG, DesertHighwaySVG, MountainRallySVG];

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
        fontFamily: "monospace",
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
export default function MenuPage({ selectedMapId, onSelectMap, onStart, onLeaderboard, onMultiplayer, onGarage, balance }: MenuPageProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const driveRef = useRef<HTMLSpanElement>(null);
  const [view, setView] = useState<"main" | "selection">("main");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string | null>(null);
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
    <div className="relative w-full h-full overflow-hidden select-none" style={{ background: C.bg, fontFamily: "monospace" }}>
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

        @keyframes menuHlPulse{0%,100%{opacity:.55}50%{opacity:1}}
        .menu-hl{animation:menuHlPulse 1.4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
        @keyframes menuLanePulse{0%,100%{opacity:.08}40%{opacity:.55}}
        .menu-lane{animation:menuLanePulse 1.1s linear infinite}
        @keyframes menuWinFlicker{0%,100%{opacity:.55}38%{opacity:.06}55%{opacity:.92}78%{opacity:.18}}
        .menu-win{animation:menuWinFlicker 3.6s ease-in-out infinite}
        @keyframes menuDriveGlow{
          0%,100%{text-shadow:0 2px 8px rgba(0,0,0,.9), 0 0 18px rgba(212,34,20,.45)}
          50%   {text-shadow:0 2px 8px rgba(0,0,0,.9), 0 0 44px rgba(255,80,40,.95), 0 0 80px rgba(212,34,20,.55)}
        }
        .menu-drive{animation:menuDriveGlow 2.6s ease-in-out infinite}
        @keyframes menuHyperShimmer{
          0%,100%{filter:brightness(1) drop-shadow(0 0 6px rgba(255,255,255,.25))}
          50%   {filter:brightness(1.18) drop-shadow(0 0 16px rgba(255,255,255,.55))}
        }
        .menu-hyper{animation:menuHyperShimmer 3.4s ease-in-out infinite}

        .menu-particles{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:5}
        .menu-particles span{position:absolute;display:block;height:2px;border-radius:2px;
          background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.95),rgba(255,255,255,0));
          box-shadow:0 0 6px rgba(255,255,255,.6);will-change:transform,opacity;
          animation:menuStreak linear infinite;left:100%}
        .menu-particles span.cy{background:linear-gradient(90deg,rgba(0,229,255,0),rgba(0,229,255,.95),rgba(0,229,255,0));box-shadow:0 0 8px rgba(0,229,255,.7)}
        .menu-particles span.pk{background:linear-gradient(90deg,rgba(255,45,120,0),rgba(255,45,120,.95),rgba(255,45,120,0));box-shadow:0 0 8px rgba(255,45,120,.7)}
        @keyframes menuStreak{
          0%  {transform:translate3d(20vw,0,0);opacity:0}
          8%  {opacity:1}
          92% {opacity:1}
          100%{transform:translate3d(-120vw,0,0);opacity:0}
        }
        @media (prefers-reduced-motion: reduce){
          .menu-hl,.menu-lane,.menu-win,.menu-drive,.menu-hyper,.menu-particles span{animation:none !important}
          .menu-particles{display:none}
        }
      `}</style>

      {/* ── SPEED PARTICLES OVERLAY ──────────────────────────────── */}
      <div className="menu-particles" aria-hidden>
        {[
          {top:"12%",dur:2.2,delay:-0.3,w:90,cls:""},
          {top:"22%",dur:3.4,delay:-1.1,w:60,cls:"cy"},
          {top:"31%",dur:2.8,delay:-2.0,w:120,cls:""},
          {top:"42%",dur:1.9,delay:-0.6,w:70,cls:"pk"},
          {top:"49%",dur:3.0,delay:-2.4,w:100,cls:"cy"},
          {top:"57%",dur:2.4,delay:-1.5,w:80,cls:""},
          {top:"63%",dur:1.7,delay:-0.9,w:140,cls:""},
          {top:"68%",dur:2.6,delay:-2.1,w:55,cls:"pk"},
          {top:"73%",dur:2.0,delay:-0.4,w:110,cls:"cy"},
          {top:"78%",dur:1.6,delay:-1.3,w:90,cls:""},
          {top:"83%",dur:2.3,delay:-1.8,w:130,cls:""},
          {top:"88%",dur:1.5,delay:-0.2,w:70,cls:"pk"},
          {top:"93%",dur:2.1,delay:-1.0,w:100,cls:""},
        ].map((p,i)=>(
          <span key={i} className={p.cls}
            style={{top:p.top,width:p.w,animationDuration:`${p.dur}s`,animationDelay:`${p.delay}s`}}/>
        ))}
      </div>

      {/* ── ANIME NIGHT TRACK BACKGROUND ─────────────────────────── */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        viewBox="0 0 1280 720"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* ── Gradients ── */}
          <linearGradient id="anSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#020010"/>
            <stop offset="38%"  stopColor="#0a0222"/>
            <stop offset="68%"  stopColor="#1c0438"/>
            <stop offset="100%" stopColor="#2c0845"/>
          </linearGradient>
          <linearGradient id="anRoad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#090720"/>
            <stop offset="100%" stopColor="#160c30"/>
          </linearGradient>
          <radialGradient id="anMoonHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%"   stopColor="#cc88ff" stopOpacity="0.55"/>
            <stop offset="60%"  stopColor="#8833cc" stopOpacity="0.18"/>
            <stop offset="100%" stopColor="#550099" stopOpacity="0"/>
          </radialGradient>
          <radialGradient id="anHorizonGlow" cx="50%" cy="100%" r="55%">
            <stop offset="0%"   stopColor="#ff2d78" stopOpacity="0.55"/>
            <stop offset="100%" stopColor="#ff2d78" stopOpacity="0"/>
          </radialGradient>
          <radialGradient id="anVig" cx="50%" cy="50%" r="70%">
            <stop offset="22%"  stopColor="#000008" stopOpacity="0"/>
            <stop offset="100%" stopColor="#000008" stopOpacity="0.90"/>
          </radialGradient>
          <linearGradient id="anTopFade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#000012" stopOpacity="0.85"/>
            <stop offset="38%"  stopColor="#000012" stopOpacity="0"/>
          </linearGradient>
          <linearGradient id="anBotFade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#000012" stopOpacity="0"/>
            <stop offset="100%" stopColor="#000012" stopOpacity="0.70"/>
          </linearGradient>
          <radialGradient id="anCar1Glow" cx="50%" cy="80%" r="50%">
            <stop offset="0%"   stopColor="#ff1a6e" stopOpacity="0.50"/>
            <stop offset="100%" stopColor="#ff1a6e" stopOpacity="0"/>
          </radialGradient>
          <radialGradient id="anCar2Glow" cx="50%" cy="80%" r="50%">
            <stop offset="0%"   stopColor="#00e5ff" stopOpacity="0.38"/>
            <stop offset="100%" stopColor="#00e5ff" stopOpacity="0"/>
          </radialGradient>
          {/* ── Filters ── */}
          <filter id="anGlowWide"  x="-120%" y="-120%" width="340%" height="340%"><feGaussianBlur stdDeviation="20"/></filter>
          <filter id="anGlowMid"   x="-60%"  y="-60%"  width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
          <filter id="anGlowTight" x="-25%"  y="-25%"  width="150%" height="150%"><feGaussianBlur stdDeviation="3.5"/></filter>
          <filter id="anGlowSharp" x="-35%"  y="-35%"  width="170%" height="170%">
            <feGaussianBlur stdDeviation="5" result="b"/>
            <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          <filter id="anMotionBlur" x="-25%" y="-15%" width="150%" height="130%">
            <feGaussianBlur stdDeviation="7 1.5"/>
          </filter>
        </defs>

        {/* ════ SKY ════ */}
        <rect width="1280" height="720" fill="url(#anSky)"/>

        {/* Stars */}
        {[
          [55,20,1.4,0.80],[112,8,1.0,0.65],[168,30,1.6,0.72],[225,12,0.9,0.58],[278,24,1.3,0.78],
          [340,6,1.1,0.62],[392,18,1.5,0.70],[450,32,0.8,0.55],[502,10,1.2,0.68],[560,28,1.0,0.60],
          [614,5,1.4,0.74],[655,22,0.9,0.58],[692,14,1.6,0.80],[730,36,1.0,0.62],[768,8,1.2,0.70],
          [805,26,1.5,0.76],[860,14,0.9,0.60],[896,38,1.1,0.66],[936,22,1.4,0.78],[976,8,1.0,0.62],
          [1006,32,1.5,0.72],[1042,18,0.9,0.58],[1076,6,1.3,0.80],[1110,28,1.0,0.65],[1140,16,1.5,0.74],
          [1170,35,0.8,0.55],[1202,10,1.2,0.70],[1232,24,1.1,0.68],[1262,16,1.4,0.78],
          [72,48,1.0,0.55],[180,55,1.3,0.65],[290,42,0.9,0.50],[410,58,1.2,0.60],[520,45,1.4,0.68],
          [620,52,0.8,0.52],[720,48,1.1,0.60],[840,58,1.3,0.65],[960,44,0.9,0.55],[1080,55,1.2,0.62],
          [1190,48,1.0,0.58],[140,68,0.8,0.48],[350,72,1.1,0.55],[550,65,0.9,0.50],[750,70,1.0,0.55],
          [950,68,1.2,0.60],[1150,72,0.8,0.50],[320,85,1.0,0.45],[580,80,0.9,0.48],[820,84,1.1,0.52],
        ].map(([x,y,r,op],i)=>(
          <circle key={i} cx={x} cy={y} r={r} fill="white" opacity={op}/>
        ))}

        {/* Moon with purple halo */}
        <circle cx="1085" cy="92" r="85" fill="url(#anMoonHalo)" filter="url(#anGlowWide)"/>
        <circle cx="1085" cy="92" r="47" fill="#f5eeff"/>
        <circle cx="1098" cy="78" r="39" fill="#0a0222"/>
        <circle cx="1085" cy="92" r="47" fill="none" stroke="#ffffff" strokeWidth="1" opacity="0.35"/>

        {/* Horizon pink neon glow */}
        <rect x="0" y="258" width="1280" height="132" fill="url(#anHorizonGlow)" opacity="0.85"/>
        <rect x="0" y="377" width="1280" height="5" fill="#ff2d78" opacity="0.38" filter="url(#anGlowTight)"/>

        {/* ════ CITY SKYLINE ════ */}
        {/* Left cluster */}
        {[
          {x:0,  w:48,  h:222,col:"#0a0820"},
          {x:50, w:30,  h:158,col:"#080618"},
          {x:82, w:68,  h:264,col:"#0c0a22"},
          {x:152,w:28,  h:186,col:"#09071c"},
          {x:182,w:44,  h:130,col:"#0a0820"},
          {x:228,w:58,  h:218,col:"#080618"},
          {x:288,w:36,  h:158,col:"#0c0a22"},
          {x:326,w:30,  h:180,col:"#09071c"},
          {x:358,w:20,  h:238,col:"#0a0820"},
        ].map((b,bi)=>(
          <g key={bi}>
            <rect x={b.x} y={380-b.h} width={b.w} height={b.h} fill={b.col}/>
            {Array.from({length:Math.floor(b.h/24)},(_,row)=>
              Array.from({length:Math.floor(b.w/13)},(_,col)=>{
                if((bi*7+row*5+col*11)%5===0) return null;
                const colors=["#00e5ff","#ff2d78","#ffcc00","#bb44ff","#00ff88","#ff8c00"];
                const clr=colors[(bi*3+row*2+col*4)%colors.length];
                const flick=(bi*3+row*2+col)%4===0;
                return <rect key={row+"-"+col} className={flick?"menu-win":undefined} style={flick?{animationDelay:`${((bi*0.7+row*0.4+col*0.3)%4).toFixed(2)}s`}:undefined} x={b.x+4+col*13} y={380-b.h+8+row*24} width={8} height={6} fill={clr} opacity={(0.45+(col%4)*0.12)}/>;
              })
            )}
          </g>
        ))}

        {/* Right cluster */}
        {[
          {x:912, w:20,  h:238,col:"#0a0820"},
          {x:934, w:30,  h:180,col:"#080618"},
          {x:966, w:38,  h:158,col:"#0c0a22"},
          {x:1006,w:60,  h:218,col:"#09071c"},
          {x:1068,w:46,  h:130,col:"#0a0820"},
          {x:1116,w:28,  h:186,col:"#080618"},
          {x:1146,w:70,  h:264,col:"#0c0a22"},
          {x:1218,w:30,  h:158,col:"#09071c"},
          {x:1250,w:30,  h:222,col:"#0a0820"},
        ].map((b,bi)=>(
          <g key={bi}>
            <rect x={b.x} y={380-b.h} width={b.w} height={b.h} fill={b.col}/>
            {Array.from({length:Math.floor(b.h/24)},(_,row)=>
              Array.from({length:Math.floor(b.w/13)},(_,col)=>{
                if((bi*11+row*7+col*3)%5===0) return null;
                const colors=["#00e5ff","#ff2d78","#ffcc00","#bb44ff","#ff8c00","#00ff88"];
                const clr=colors[(bi*5+row*3+col*2)%colors.length];
                const flick=(bi*5+row+col*2)%4===0;
                return <rect key={row+"-"+col} className={flick?"menu-win":undefined} style={flick?{animationDelay:`${((bi*0.5+row*0.3+col*0.6)%4).toFixed(2)}s`}:undefined} x={b.x+4+col*13} y={380-b.h+8+row*24} width={8} height={6} fill={clr} opacity={(0.45+(row%4)*0.12)}/>;
              })
            )}
          </g>
        ))}

        {/* Center horizon buildings (small silhouettes at vanishing line) */}
        {[
          {x:378,w:34,h:86},{x:422,w:26,h:112},{x:458,w:44,h:74},{x:512,w:22,h:98},
          {x:550,w:50,h:80},{x:618,w:28,h:108},{x:678,w:38,h:76},{x:728,w:24,h:100},
          {x:770,w:52,h:82},{x:836,w:26,h:94},{x:874,w:32,h:74},
        ].map((b,i)=>(
          <rect key={i} x={b.x} y={380-b.h} width={b.w} height={b.h} fill="#05031a" opacity={0.92}/>
        ))}

        {/* Neon antenna / rooftop strips */}
        <rect x="90"   y="145" width="62"  height="3" fill="#00e5ff" opacity="0.8" filter="url(#anGlowTight)"/>
        <rect x="230"  y="168" width="52"  height="3" fill="#ff2d78" opacity="0.8" filter="url(#anGlowTight)"/>
        <rect x="1008" y="165" width="58"  height="3" fill="#ffcc00" opacity="0.8" filter="url(#anGlowTight)"/>
        <rect x="1148" y="118" width="68"  height="3" fill="#00e5ff" opacity="0.8" filter="url(#anGlowTight)"/>
        <rect x="940"  y="202" width="36"  height="3" fill="#ff2d78" opacity="0.7" filter="url(#anGlowTight)"/>
        <circle cx="116"  cy="116" r="3"   fill="#ff2d78" opacity="0.95" filter="url(#anGlowTight)"/>
        <circle cx="262"  cy="162" r="2.5" fill="#00e5ff" opacity="0.95" filter="url(#anGlowTight)"/>
        <circle cx="1082" cy="115" r="3"   fill="#ff2d78" opacity="0.95" filter="url(#anGlowTight)"/>
        <circle cx="1182" cy="112" r="2.5" fill="#00e5ff" opacity="0.95" filter="url(#anGlowTight)"/>

        {/* ════ RACE TRACK ════ */}
        {/* Vanishing point ≈ (640, 382) */}
        <polygon points="82,720 1198,720 882,382 398,382" fill="url(#anRoad)"/>
        {/* Faint cyan tint on road surface */}
        <polygon points="82,720 1198,720 882,382 398,382" fill="#00e5ff" opacity="0.025"/>

        {/* Track perspective grid (horizontal neon lines) */}
        {[
          {y:428, x1:328, x2:952},
          {y:468, x1:270, x2:1010},
          {y:508, x1:212, x2:1068},
          {y:548, x1:166, x2:1114},
          {y:588, x1:128, x2:1152},
          {y:628, x1: 98, x2:1182},
          {y:668, x1: 84, x2:1196},
        ].map((l,i)=>(
          <line key={i} x1={l.x1} y1={l.y} x2={l.x2} y2={l.y} stroke="#00e5ff" strokeWidth={0.5+i*0.12} opacity={0.07+i*0.014}/>
        ))}

        {/* Center lane dashes */}
        {[
          {y1:394,y2:418},{y1:428,y2:458},{y1:468,y2:506},{y1:518,y2:562},{y1:572,y2:622},{y1:634,y2:690},
        ].map((d,i)=>(
          <line key={i} className="menu-lane" style={{animationDelay:`${-i*0.16}s`}} x1={640} y1={d.y1} x2={640} y2={d.y2} stroke="white" strokeWidth={1.2+i*0.3} opacity={0.18}/>
        ))}

        {/* Track left neon edge — CYAN */}
        <line x1="82"  y1="720" x2="398" y2="382" stroke="#00e5ff" strokeWidth="10" opacity="0.12" filter="url(#anGlowMid)"/>
        <line x1="82"  y1="720" x2="398" y2="382" stroke="#00e5ff" strokeWidth="2.5" opacity="0.90"/>
        <line x1="82"  y1="720" x2="398" y2="382" stroke="#ffffff" strokeWidth="0.8" opacity="0.60"/>

        {/* Track right neon edge — PINK */}
        <line x1="1198" y1="720" x2="882" y2="382" stroke="#ff2d78" strokeWidth="10" opacity="0.12" filter="url(#anGlowMid)"/>
        <line x1="1198" y1="720" x2="882" y2="382" stroke="#ff2d78" strokeWidth="2.5" opacity="0.90"/>
        <line x1="1198" y1="720" x2="882" y2="382" stroke="#ffffff" strokeWidth="0.8" opacity="0.60"/>

        {/* Track horizon glow line */}
        <line x1="398" y1="382" x2="882" y2="382" stroke="#aa44ff" strokeWidth="2.5" opacity="0.65" filter="url(#anGlowTight)"/>

        {/* ════ ANIME SPEED LINES ════ */}
        {/* White streaks fanning from left */}
        {[
          [60,638,1280,335,0.5,0.11],[60,638,1280,375,0.6,0.13],[60,638,1280,420,0.7,0.15],
          [60,638,1280,470,0.9,0.17],[60,638,1280,530,1.1,0.20],[60,638,1280,572,1.2,0.23],
          [60,638,1280,608,1.4,0.26],[60,638,1280,635,1.5,0.28],[60,638,1280,654,1.3,0.24],
          [60,638,1280,672,1.1,0.20],[60,638,1280,692,0.9,0.16],[60,638,1280,710,0.7,0.13],
          [60,638,1280,720,0.5,0.10],
        ].map(([x1,y1,x2,y2,sw,op],i)=>(
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="white" strokeWidth={sw} opacity={op}/>
        ))}
        {/* Cyan accent speed lines */}
        {[
          [60,638,1280,595,0.5,0.11],[60,638,1280,628,0.7,0.14],[60,638,1280,648,0.5,0.12],
        ].map(([x1,y1,x2,y2,sw,op],i)=>(
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#00e5ff" strokeWidth={sw} opacity={op}/>
        ))}

        {/* ════ CAR 3 — YELLOW — DISTANT (far right) ════ */}
        <g>
          <animateTransform attributeName="transform" attributeType="XML" type="translate"
            values="900,0; -1100,0" dur="22s" begin="-3s" repeatCount="indefinite"/>
        <ellipse cx="910" cy="514" rx="90" ry="12" fill="#ffcc00" opacity="0.10" filter="url(#anGlowMid)"/>
        {/* Body */}
        <polygon points="975,511 865,511 852,496 860,481 876,472 904,468 932,469 952,477 968,491 975,511"
          fill="#ffcc00" stroke="#080410" strokeWidth="1.8" strokeLinejoin="round"/>
        {/* Shadow lower */}
        <polygon points="975,511 865,511 858,503 880,500 922,498 958,501 975,511"
          fill="#cc9900" opacity="0.60"/>
        {/* Cockpit dome */}
        <ellipse cx="912" cy="470" rx="38" ry="14" fill="#ffdd22" stroke="#080410" strokeWidth="1.8"/>
        <ellipse cx="912" cy="469" rx="31" ry="9"  fill="#99ccff" opacity="0.72"/>
        <ellipse cx="908" cy="467" rx="18" ry="5"  fill="white"   opacity="0.28"/>
        {/* Rear spoiler */}
        <rect x="858" y="462" width="5"  height="13" rx="1" fill="#bb8800" stroke="#080410" strokeWidth="1.2"/>
        <rect x="845" y="458" width="28" height="7"  rx="1" fill="#ffee44" stroke="#080410" strokeWidth="1.2"/>
        {/* Front wheel */}
        <circle cx="950" cy="512" r="17" fill="#0c0a18" stroke="#080410" strokeWidth="1.5"/>
        <circle cx="950" cy="512" r="11" fill="#252240"/>
        <circle cx="950" cy="512" r="6"  fill="#777"/>
        {/* Rear wheel */}
        <circle cx="878" cy="512" r="17" fill="#0c0a18" stroke="#080410" strokeWidth="1.5"/>
        <circle cx="878" cy="512" r="11" fill="#252240"/>
        <circle cx="878" cy="512" r="6"  fill="#777"/>
        {/* Headlight */}
        <ellipse className="menu-hl" cx="966" cy="494" rx="7" ry="4" fill="white"   opacity="0.95" filter="url(#anGlowTight)"/>
        {/* Taillight */}
        <rect x="853" y="488" width="6" height="12" rx="1" fill="#ff4400" opacity="0.90" filter="url(#anGlowTight)"/>
        {/* Number */}
        <text x="908" y="505" textAnchor="middle" fill="white" fontSize="9" fontWeight="bold" fontFamily="monospace" opacity="0.80">03</text>
        </g>

        {/* ════ CAR 2 — CYAN — MID DISTANCE (center-right) ════ */}
        <g>
          <animateTransform attributeName="transform" attributeType="XML" type="translate"
            values="1000,0; -1300,0" dur="15s" begin="-9s" repeatCount="indefinite"/>
        <ellipse cx="695" cy="596" rx="128" ry="16" fill="url(#anCar2Glow)" filter="url(#anGlowMid)"/>
        {/* Motion blur trail */}
        <polygon points="558,591 558,574 622,570 646,576 646,591" fill="#00e5ff" opacity="0.07" filter="url(#anMotionBlur)"/>
        {/* Body */}
        <polygon points="796,592 582,592 566,572 580,554 598,544 636,538 680,536 720,538 754,548 776,562 792,578 796,592"
          fill="#00e5ff" stroke="#080410" strokeWidth="2" strokeLinejoin="round"/>
        {/* Shadow lower */}
        <polygon points="796,592 582,592 570,583 616,578 680,576 742,578 782,583 796,592"
          fill="#009abb" opacity="0.62"/>
        {/* Cockpit dome */}
        <ellipse cx="682" cy="538" rx="66" ry="21" fill="#00e5ff" stroke="#080410" strokeWidth="2"/>
        <ellipse cx="682" cy="537" rx="57" ry="15" fill="#aaeeff" opacity="0.72"/>
        <ellipse cx="674" cy="533" rx="32" ry="7"  fill="white"   opacity="0.26"/>
        {/* Rear spoiler */}
        <rect x="590" y="527" width="7"  height="18" rx="1" fill="#009abb" stroke="#080410" strokeWidth="1.5"/>
        <rect x="574" y="523" width="38" height="9"  rx="1" fill="#00eeff" stroke="#080410" strokeWidth="1.5"/>
        {/* Racing stripe */}
        <rect x="590" y="562" width="198" height="7" rx="1" fill="white" opacity="0.22"/>
        {/* Front wheel */}
        <circle cx="756" cy="593" r="27" fill="#0c0a18" stroke="#080410" strokeWidth="2"/>
        <circle cx="756" cy="593" r="19" fill="#1e1c30"/>
        <circle cx="756" cy="593" r="9"  fill="#555"/>
        <line x1="756" y1="574" x2="756" y2="612" stroke="#3a3a3a" strokeWidth="2"/>
        <line x1="737" y1="593" x2="775" y2="593" stroke="#3a3a3a" strokeWidth="2"/>
        {/* Rear wheel */}
        <circle cx="618" cy="593" r="27" fill="#0c0a18" stroke="#080410" strokeWidth="2"/>
        <circle cx="618" cy="593" r="19" fill="#1e1c30"/>
        <circle cx="618" cy="593" r="9"  fill="#555"/>
        <line x1="618" y1="574" x2="618" y2="612" stroke="#3a3a3a" strokeWidth="2"/>
        <line x1="599" y1="593" x2="637" y2="593" stroke="#3a3a3a" strokeWidth="2"/>
        {/* Headlight */}
        <ellipse className="menu-hl" cx="786" cy="571" rx="12" ry="7"  fill="white"   opacity="0.95" filter="url(#anGlowSharp)"/>
        <ellipse className="menu-hl" cx="786" cy="571" rx="8"  ry="5"  fill="#aaeeff"/>
        {/* Taillight */}
        <rect x="569" y="562" width="9"  height="18" rx="1" fill="#ff1a00" opacity="0.90" filter="url(#anGlowSharp)"/>
        {/* Number */}
        <text x="684" y="578" textAnchor="middle" fill="white" fontSize="13" fontWeight="bold" fontFamily="monospace" opacity="0.85">07</text>
        </g>

        {/* ════ CAR 1 — HOT PINK — FOREGROUND (hero car, largest) ════ */}
        <g>
          <animateTransform attributeName="transform" attributeType="XML" type="translate"
            values="1500,0; -1600,0" dur="11s" begin="-2s" repeatCount="indefinite"/>
        {/* Ground glow */}
        <ellipse cx="380" cy="672" rx="200" ry="22" fill="url(#anCar1Glow)" filter="url(#anGlowMid)"/>
        {/* Motion blur trail (behind car) */}
        <polygon points="55,670 55,636 210,628 238,638 238,670" fill="#ff1a6e" opacity="0.07" filter="url(#anMotionBlur)"/>
        <polygon points="75,670 75,644 188,638 208,646 208,670" fill="#ff1a6e" opacity="0.05" filter="url(#anGlowMid)"/>

        {/* ── Main body ── */}
        <polygon
          points="548,670 576,648 570,624 550,608 526,598 468,594 408,595 370,604 330,618 298,632 244,648 198,660 182,670"
          fill="#ff1a6e" stroke="#080410" strokeWidth="2.5" strokeLinejoin="round"/>
        {/* Shadow — lower darker section */}
        <polygon
          points="548,670 182,670 198,658 246,650 312,638 384,628 462,622 528,626 548,642 548,670"
          fill="#cc0055" opacity="0.62"/>
        {/* Body top highlight strip */}
        <polygon
          points="526,598 468,594 408,595 374,604 378,596 412,589 470,588 528,593"
          fill="white" opacity="0.17"/>

        {/* ── Cockpit / greenhouse ── */}
        <ellipse cx="464" cy="594" rx="100" ry="27" fill="#ff1a6e" stroke="#080410" strokeWidth="2.5"/>
        {/* Windshield (front glass) */}
        <polygon
          points="550,608 526,598 468,594 408,595 414,604 524,606"
          fill="#88aaff" opacity="0.70" stroke="#080410" strokeWidth="1.5"/>
        {/* Rear window */}
        <polygon
          points="408,595 370,604 376,597 412,590"
          fill="#88aaff" opacity="0.52" stroke="#080410" strokeWidth="1"/>
        {/* Main glass */}
        <ellipse cx="464" cy="593" rx="88" ry="20" fill="#9bbcff" opacity="0.62"/>
        {/* Glass highlight */}
        <ellipse cx="452" cy="588" rx="54" ry="10" fill="white" opacity="0.20"/>

        {/* ── Rear spoiler ── */}
        <rect x="194" y="581" width="9"  height="24" rx="1" fill="#cc0055" stroke="#080410" strokeWidth="2"/>
        <rect x="174" y="575" width="50" height="11" rx="2" fill="#ff3380" stroke="#080410" strokeWidth="2"/>
        <rect x="174" y="573" width="5"  height="16" rx="1" fill="#dd1160"/>
        <rect x="219" y="573" width="5"  height="16" rx="1" fill="#dd1160"/>

        {/* ── Front bumper / splitter ── */}
        <polygon points="548,670 576,648 578,670" fill="#dd0055" stroke="#080410" strokeWidth="2"/>
        <rect x="552" y="660" width="30"  height="6" rx="1" fill="#cc0044"/>

        {/* ── Racing stripe ── */}
        <rect x="200" y="635" width="340" height="8" rx="1" fill="white" opacity="0.20"/>

        {/* ── Side vents ── */}
        <rect x="494" y="616" width="18" height="5" rx="1" fill="#080410" opacity="0.80"/>
        <rect x="494" y="624" width="18" height="5" rx="1" fill="#080410" opacity="0.80"/>
        <rect x="312" y="626" width="15" height="5" rx="1" fill="#080410" opacity="0.72"/>

        {/* ── Front wheel ── */}
        <ellipse cx="498" cy="658" rx="54" ry="18" fill="#ff1a6e" stroke="#080410" strokeWidth="2.2"/>
        <circle cx="498" cy="670" r="46" fill="#0c0a18" stroke="#080410" strokeWidth="2.5"/>
        <circle cx="498" cy="670" r="37" fill="#1a1830"/>
        <circle cx="498" cy="670" r="27" fill="#3c3a58"/>
        <line x1="498" y1="644" x2="498" y2="696" stroke="#555" strokeWidth="5"/>
        <line x1="473" y1="649" x2="523" y2="691" stroke="#555" strokeWidth="5"/>
        <line x1="473" y1="691" x2="523" y2="649" stroke="#555" strokeWidth="5"/>
        <line x1="474" y1="670" x2="522" y2="670" stroke="#555" strokeWidth="5"/>
        <circle cx="498" cy="670" r="11" fill="#888"/>
        <circle cx="498" cy="670" r="5"  fill="#444"/>

        {/* ── Rear wheel ── */}
        <ellipse cx="258" cy="648" rx="54" ry="18" fill="#ff1a6e" stroke="#080410" strokeWidth="2.2"/>
        <circle cx="258" cy="670" r="46" fill="#0c0a18" stroke="#080410" strokeWidth="2.5"/>
        <circle cx="258" cy="670" r="37" fill="#1a1830"/>
        <circle cx="258" cy="670" r="27" fill="#3c3a58"/>
        <line x1="258" y1="644" x2="258" y2="696" stroke="#555" strokeWidth="5"/>
        <line x1="233" y1="649" x2="283" y2="691" stroke="#555" strokeWidth="5"/>
        <line x1="233" y1="691" x2="283" y2="649" stroke="#555" strokeWidth="5"/>
        <line x1="234" y1="670" x2="282" y2="670" stroke="#555" strokeWidth="5"/>
        <circle cx="258" cy="670" r="11" fill="#888"/>
        <circle cx="258" cy="670" r="5"  fill="#444"/>

        {/* ── Headlight (front) ── */}
        <ellipse className="menu-hl" cx="564" cy="640" rx="15" ry="9" fill="white"   opacity="0.95" filter="url(#anGlowSharp)"/>
        <ellipse className="menu-hl" cx="564" cy="640" rx="11" ry="6" fill="#cce0ff"/>
        {/* Headlight beam */}
        <polygon points="578,635 578,646 680,682 680,670" fill="white" opacity="0.04"/>

        {/* ── Taillight (rear) ── */}
        <rect x="182" y="632" width="11" height="24" rx="2" fill="#ff1a00" opacity="0.95" filter="url(#anGlowSharp)"/>
        <rect x="184" y="634" width="7"  height="20" rx="1" fill="#ff6644"/>

        {/* ── Car number ── */}
        <text x="400" y="650" textAnchor="middle" fill="white" fontSize="17" fontWeight="bold" fontFamily="monospace" opacity="0.88" letterSpacing="3">01</text>

        {/* Neon undercar glow */}
        <ellipse cx="378" cy="716" rx="175" ry="9" fill="#ff1a6e" opacity="0.22" filter="url(#anGlowMid)"/>
        </g>

        {/* ════ OVERLAYS (for UI readability) ════ */}
        <rect width="1280" height="720" fill="url(#anVig)"/>
        <rect width="1280" height="720" fill="url(#anTopFade)"/>
        <rect x="0" y="500" width="1280" height="220" fill="url(#anBotFade)"/>
      </svg>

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
              fontSize:"clamp(52px,7.5vw,84px)",fontWeight:900,fontFamily:"monospace",letterSpacing:"0.06em",
              color:i===0?"#06070a":i===1?"#0f1218":"#181e26",
              userSelect:"none",margin:0,lineHeight:1,
            }}>HYPER DRIVE</h1>
          ))}
          <h1 ref={titleRef} style={{
            position:"relative",
            fontSize:"clamp(52px,7.5vw,84px)",fontWeight:900,fontFamily:"monospace",letterSpacing:"0.06em",
            userSelect:"none",lineHeight:1,margin:0,
          }}>
            <span className="menu-hyper" style={{color:C.chromeBrt,display:"inline",textShadow:"0 2px 8px rgba(0,0,0,.9)"}}>HYPER{" "}</span>
            <span ref={driveRef} className="menu-drive" style={{color:C.redHot,display:"inline"}}>DRIVE</span>
          </h1>
          <div style={{height:3,background:C.red,boxShadow:`0 0 12px ${C.red}`,marginTop:2}}/>
          <div style={{height:1,background:`linear-gradient(90deg,transparent,${C.redHot}88,transparent)`,marginTop:2}}/>
        </div>

        {view === "main" ? (
          /* ══════════════════ MAIN VIEW ══════════════════ */
          <>
            {/* PLAY button */}
            <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:10,width:"100%",maxWidth:420,marginTop:"clamp(40px, 18vh, 220px)"}}>
              <button
                className="start-btn relative w-full"
                onClick={()=>setView("selection")}
                style={{
                  background:`linear-gradient(180deg,${C.redHot} 0%,${C.red} 45%,#a01808 100%)`,
                  border:`1px solid ${C.red}`,
                  padding:"16px 28px",
                  color:"#fff",
                  fontFamily:"monospace",
                  fontWeight:900,
                  fontSize:20,
                  letterSpacing:"0.38em",
                  cursor:"pointer",
                  clipPath:"polygon(16px 0%,100% 0%,calc(100% - 16px) 100%,0% 100%)",
                  animation:"ignPulse 2.5s ease-in-out infinite",
                  textShadow:"0 1px 4px rgba(0,0,0,.6)",
                  position:"relative",
                }}
              >
                <div style={{position:"absolute",top:0,left:"16px",right:"16px",height:2,background:"rgba(255,255,255,.3)",pointerEvents:"none"}}/>
                <div style={{position:"absolute",bottom:0,left:"16px",right:"16px",height:3,background:"rgba(0,0,0,.45)",pointerEvents:"none"}}/>
                ▶ PLAY
              </button>

              {/* Secondary buttons */}
              <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,width:"100%"}}>
                {[
                  {label:"GARAGE",     color:C.orange, icon:"⬡", fn:onGarage},
                  {label:"MULTIPLAYER",color:C.blue,   icon:"⊕", fn:onMultiplayer},
                  {label:"RECORDS",    color:C.silver, icon:"◈", fn:onLeaderboard},
                ].map(({label,color,icon,fn})=>(
                  <button key={label} className="dash-btn" onClick={fn} style={{
                    background:BRUSHED(),
                    border:`1px solid ${C.borderLit}`,
                    padding:"10px 8px",
                    color,
                    fontFamily:"monospace",
                    fontWeight:700,
                    fontSize:10,
                    letterSpacing:"0.22em",
                    cursor:"pointer",
                    boxShadow:`0 0 10px rgba(0,0,0,.6),0 4px 14px #00000088,inset 0 1px 0 rgba(255,255,255,.1),inset 0 -2px 0 rgba(0,0,0,.5)`,
                    clipPath:"polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%)",
                    position:"relative",
                  }}>
                    <div style={{position:"absolute",top:0,left:"8px",right:"8px",height:1,background:"rgba(255,255,255,.12)"}}/>
                    <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
                      <span style={{fontSize:13,opacity:.8}}>{icon}</span>
                      <span>{label}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

          </>
        ) : (
          /* ══════════════════ SELECTION VIEW ══════════════════ */
          <div style={{width:"100%",maxWidth:760,display:"flex",flexDirection:"column",gap:18,paddingBottom:24}}>

            {/* ← BACK */}
            <div style={{display:"flex",alignItems:"center",gap:16,marginTop:4}}>
              <button
                className="dash-btn"
                onClick={()=>{setView("main");setSelectedDifficulty(null);}}
                style={{
                  background:BRUSHED(),
                  border:`1px solid ${C.borderLit}`,
                  padding:"7px 18px",
                  color:C.silver,
                  fontFamily:"monospace",
                  fontWeight:700,
                  fontSize:10,
                  letterSpacing:"0.22em",
                  cursor:"pointer",
                  clipPath:"polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%)",
                }}
              >← BACK</button>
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
                            <span style={{color:theme.accent,fontSize:8,letterSpacing:"0.22em",background:"rgba(0,0,0,.75)",padding:"1px 7px",fontFamily:"monospace"}}>{theme.label}</span>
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
                        fontFamily:"monospace",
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
                  className={ready?"start-btn":""}
                  disabled={!ready}
                  onClick={()=>{ if(ready) { audioManager.unlock(); onStart(selectedMap); } }}
                  style={{
                    background: ready
                      ? `linear-gradient(180deg,${C.redHot} 0%,${C.red} 45%,#a01808 100%)`
                      : `linear-gradient(180deg,#2a1010 0%,#1a0c0c 100%)`,
                    border:`1px solid ${ready ? C.red : "#2a1818"}`,
                    padding:"14px 28px",
                    color: ready ? "#fff" : C.textDim,
                    fontFamily:"monospace",
                    fontWeight:900,
                    fontSize:16,
                    letterSpacing:"0.28em",
                    cursor: ready ? "pointer" : "not-allowed",
                    clipPath:"polygon(14px 0%,100% 0%,calc(100% - 14px) 100%,0% 100%)",
                    animation: ready ? "ignPulse 2.5s ease-in-out infinite" : "none",
                    textShadow: ready ? "0 1px 4px rgba(0,0,0,.6)" : "none",
                    position:"relative",
                    width:"100%",
                    transition:"background .2s,border-color .2s,color .2s",
                  }}
                >
                  {ready && <div style={{position:"absolute",top:0,left:"14px",right:"14px",height:2,background:"rgba(255,255,255,.3)",pointerEvents:"none"}}/>}
                  {ready && <div style={{position:"absolute",bottom:0,left:"14px",right:"14px",height:3,background:"rgba(0,0,0,.45)",pointerEvents:"none"}}/>}
                  {ready ? <><span style={{marginRight:10,fontSize:16,verticalAlign:"middle"}}>🏁</span>START RACE</> : "SELECT CIRCUIT + DIFFICULTY"}
                </button>
              );
            })()}

          </div>
        )}

      </div>
    </div>
  );
}
