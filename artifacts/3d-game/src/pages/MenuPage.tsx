import { useEffect, useRef, useState } from "react";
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
      `}</style>

      {/* ── PIT LANE — SUNSET OUTDOOR BACKGROUND ─────────────────── */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        viewBox="0 0 1280 720"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <filter id="bgBlurCar"  x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.5"/></filter>
          <filter id="bgBlurTire" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4"/></filter>
          <filter id="bgGlow"     x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>
          <filter id="bgGlowSoft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="8"/></filter>
          <filter id="bgBlurLine" x="-5%"  y="-5%"  width="110%" height="110%"><feGaussianBlur stdDeviation="1.2"/></filter>
          <filter id="bgGlowTiny" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2.5"/></filter>
          <filter id="bgBlurFar"  x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>

          {/* Sky gradient */}
          <linearGradient id="bgSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#09061a"/>
            <stop offset="28%"  stopColor="#18102e"/>
            <stop offset="58%"  stopColor="#2e1410"/>
            <stop offset="78%"  stopColor="#6a2808"/>
            <stop offset="100%" stopColor="#a84010"/>
          </linearGradient>
          {/* Horizon warm haze */}
          <radialGradient id="bgHorizon" cx="50%" cy="100%" r="65%">
            <stop offset="0%"   stopColor="#e05818" stopOpacity="0.65"/>
            <stop offset="45%"  stopColor="#882810" stopOpacity="0.25"/>
            <stop offset="100%" stopColor="#882810" stopOpacity="0"/>
          </radialGradient>
          {/* Sunset vertical shaft through clouds */}
          <radialGradient id="bgSunShaft" cx="62%" cy="55%" r="30%">
            <stop offset="0%"   stopColor="#ffaa40" stopOpacity="0.18"/>
            <stop offset="100%" stopColor="#ffaa40" stopOpacity="0"/>
          </radialGradient>
          {/* Floor gradient */}
          <linearGradient id="bgFloor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#16141a"/>
            <stop offset="55%"  stopColor="#0e0c10"/>
            <stop offset="100%" stopColor="#080608"/>
          </linearGradient>
          {/* Wet floor warm reflection */}
          <linearGradient id="bgFloorRefl" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#cc4810" stopOpacity="0.14"/>
            <stop offset="100%" stopColor="#cc4810" stopOpacity="0"/>
          </linearGradient>
          {/* Cool car headlight reflection */}
          <radialGradient id="bgHeadRefl" cx="18%" cy="0%" r="55%">
            <stop offset="0%"   stopColor="#88aade" stopOpacity="0.10"/>
            <stop offset="100%" stopColor="#88aade" stopOpacity="0"/>
          </radialGradient>
          {/* Vignette */}
          <radialGradient id="bgVig" cx="50%" cy="50%" r="72%">
            <stop offset="28%"  stopColor="#04030a" stopOpacity="0"/>
            <stop offset="100%" stopColor="#04030a" stopOpacity="0.9"/>
          </radialGradient>
          {/* Garage bay warm glow */}
          <radialGradient id="bgBayGlow" cx="50%" cy="100%" r="65%">
            <stop offset="0%"   stopColor="#e09028" stopOpacity="0.85"/>
            <stop offset="55%"  stopColor="#882010" stopOpacity="0.35"/>
            <stop offset="100%" stopColor="#882010" stopOpacity="0"/>
          </radialGradient>
        </defs>

        {/* ── BASE ── */}
        <rect width="1280" height="720" fill="#08060e"/>

        {/* ── SKY (y 0–430) ── */}
        <rect x="0" y="0" width="1280" height="430" fill="url(#bgSky)"/>
        <rect x="0" y="0" width="1280" height="430" fill="url(#bgHorizon)"/>
        <rect x="0" y="0" width="1280" height="430" fill="url(#bgSunShaft)"/>

        {/* ── VOLUMETRIC CLOUD MASSES ── */}
        {/* Upper-right big dark bank */}
        <path d="M580,0 C660,0 760,18 840,38 C910,55 980,45 1050,22 C1110,4 1190,0 1280,0 L1280,160 C1200,145 1100,125 1010,138 C920,150 855,168 775,155 C700,143 655,108 595,95 Z" fill="#1a1030"/>
        <path d="M595,95 C655,108 700,143 775,155 C855,168 920,150 1010,138 L1010,143 C920,155 855,173 775,160 C700,148 656,113 596,100 Z" fill="#c85020" opacity="0.38"/>

        {/* Upper-left dark mass */}
        <path d="M0,0 L540,0 C510,24 472,36 430,26 C390,16 352,36 310,58 C270,78 228,68 188,46 C148,24 72,4 0,0 Z" fill="#160e24"/>
        <path d="M0,0 C72,4 148,24 188,46 C228,68 270,78 310,58 L310,63 C270,83 228,73 188,51 C148,29 72,9 0,5 Z" fill="#c85020" opacity="0.28"/>

        {/* Large dramatic mid-sky cloud bank */}
        <path d="M0,105 C90,85 175,75 255,92 C335,108 400,98 462,82 C522,66 585,88 625,112 L625,175 C585,162 522,152 462,168 C400,184 335,174 255,168 C175,162 90,152 0,148 Z" fill="#1e1435"/>
        <path d="M0,148 C90,152 175,162 255,168 C335,174 400,184 462,168 C522,152 585,162 625,175 L625,180 C585,167 522,157 462,173 C400,189 335,179 255,173 C175,167 90,157 0,153 Z" fill="#b83e12" opacity="0.30"/>

        {/* Central upper hero cloud (dramatic wide bank) */}
        <path d="M310,38 C365,14 475,0 565,24 C625,40 665,68 710,58 C755,48 800,22 868,34 C928,46 952,90 908,112 C885,123 845,118 802,130 C760,142 718,158 674,147 C630,136 588,112 545,124 C502,136 458,156 412,145 C368,134 328,100 310,68 Z" fill="#241840"/>
        <path d="M310,68 C328,100 368,134 412,145 C458,156 502,136 545,124 C588,112 630,136 674,147 C718,158 760,142 802,130 L802,135 C760,147 718,163 674,152 C630,141 588,117 545,129 C502,141 458,161 412,150 C368,139 329,105 311,73 Z" fill="#e05820" opacity="0.48"/>

        {/* Wispy lower cloud strata */}
        <path d="M0,235 C100,218 220,212 330,225 C440,238 520,228 610,215 C700,202 790,220 880,235 C970,250 1080,240 1180,228 C1240,220 1265,222 1280,225 L1280,260 C1200,252 1090,262 990,268 C890,274 800,260 700,248 C600,236 510,248 420,258 C330,268 220,262 110,258 C60,256 20,260 0,265 Z" fill="#1e1530" opacity="0.75"/>
        {/* Cloud glow underside */}
        <path d="M0,262 C60,258 120,262 220,264 C330,266 440,256 550,250 C660,244 770,256 880,265 C990,274 1100,268 1200,255 L1280,250 L1280,255 C1200,260 1090,273 985,278 C875,283 760,270 650,261 C540,252 430,264 320,271 C210,278 100,272 0,270 Z" fill="#c84818" opacity="0.22"/>

        {/* Faint light shafts from sunset */}
        {([360,540,700,870,1020] as number[]).map((x,i)=>(
          <polygon key={i} points={`${x},430 ${x-55},0 ${x+55},0`} fill="#d85818" opacity={0.025+i*0.006}/>
        ))}

        {/* ── BACKGROUND TRACK / CIRCUIT (horizon center) ── */}
        {/* Pit wall base */}
        <rect x="310" y="330" width="660" height="108" fill="#0d0d10" opacity="0.92"/>
        <rect x="310" y="330" width="660" height="3"   fill="#1c1c20" opacity="0.9"/>

        {/* Sponsor boards on pit wall */}
        {([
          [318,338,130,40,"#1a0808","#aa1010"],
          [460,338,160,40,"#081208","#0a3010"],
          [634,338,110,40,"#0a0a14","#181030"],
          [758,338,140,40,"#100808","#180a08"],
          [912,338,48,40, "#0a0a0a","#181818"],
        ] as number[][]).map(([x,y,w,h,bg,acc],i)=>(
          <g key={i}>
            <rect x={x} y={y} width={w} height={h} fill={bg} rx="1"/>
            <rect x={x+2} y={y+2} width={w-4} height={h-4} fill={acc} rx="0.5" opacity="0.4"/>
          </g>
        ))}
        {/* FUEL label area */}
        <rect x="323" y="344" width="44" height="22" fill="#bb1010" opacity="0.55"/>
        <rect x="372" y="348" width="68" height="14" fill="#161010" opacity="0.7"/>
        {/* PERFORMANCE */}
        <rect x="465" y="344" width="100" height="10" fill="#1a3010" opacity="0.6"/>
        <rect x="465" y="358" width="148" height="10" fill="#122010" opacity="0.5"/>
        {/* ESTEO */}
        <rect x="640" y="344" width="55" height="22" fill="#1c1848" opacity="0.6"/>
        <rect x="700" y="348" width="40" height="14" fill="#141028" opacity="0.5"/>

        {/* Red / white pit lane barriers along wall base */}
        {([310,352,394,436,478,520,562,604,646,688,730,772,814,856,898] as number[]).map((x,i)=>(
          <rect key={i} x={x} y="434" width="42" height="26" rx="1" fill={i%2===0?"#cc1010":"#dde0e8"} opacity="0.82"/>
        ))}

        {/* ── PIT GARAGE — LEFT ── */}
        {/* Main building mass */}
        <rect x="0" y="148" width="500" height="290" fill="#0c0b0e"/>
        <rect x="0" y="148" width="500" height="4"   fill="#1a1820" opacity="0.9"/>
        {/* Horizontal panel joints */}
        {([195,235,275,315,355,395,430] as number[]).map((y,i)=>(
          <rect key={i} x="0" y={y} width="500" height={i%2===0?2:1} fill={i%2===0?"#1a1820":"#131218"} opacity="0.7"/>
        ))}
        {/* Vertical panel joints */}
        {([120,240,360,480] as number[]).map((x,i)=>(
          <rect key={i} x={x} y="148" width="1.5" height="290" fill="#161420" opacity="0.5"/>
        ))}

        {/* PIT 01 SIGN */}
        <rect x="28" y="162" width="280" height="62" fill="#12121a" rx="2"/>
        <rect x="30" y="164" width="276" height="58" fill="#0c0c14" rx="1.5"/>
        {/* "P" */}
        <rect x="42"  y="172" width="9"  height="38" fill="#d8dce8" opacity="0.88"/>
        <rect x="42"  y="172" width="24" height="9"  fill="#d8dce8" opacity="0.88"/>
        <rect x="42"  y="191" width="24" height="8"  fill="#d8dce8" opacity="0.88"/>
        <rect x="66"  y="172" width="8"  height="27" fill="#d8dce8" opacity="0.88"/>
        {/* "I" */}
        <rect x="88"  y="172" width="9"  height="38" fill="#d8dce8" opacity="0.88"/>
        {/* "T" */}
        <rect x="107" y="172" width="28" height="9"  fill="#d8dce8" opacity="0.88"/>
        <rect x="117" y="181" width="9"  height="29" fill="#d8dce8" opacity="0.88"/>
        {/* " " space */}
        {/* "0" (red) */}
        <rect x="152" y="172" width="28" height="9"  fill="#d42214" opacity="0.92"/>
        <rect x="152" y="172" width="9"  height="38" fill="#d42214" opacity="0.92"/>
        <rect x="152" y="201" width="28" height="9"  fill="#d42214" opacity="0.92"/>
        <rect x="171" y="172" width="9"  height="38" fill="#d42214" opacity="0.92"/>
        {/* "1" (red) */}
        <rect x="194" y="172" width="9"  height="38" fill="#d42214" opacity="0.92"/>
        <rect x="187" y="172" width="16" height="9"  fill="#d42214" opacity="0.92"/>
        {/* Underline accent */}
        <rect x="28"  y="223" width="280" height="2.5" fill="#cc1010" opacity="0.75"/>
        {/* PIT 01 glow */}
        <rect x="28"  y="162" width="280" height="62" fill="#aa2010" opacity="0.06" filter="url(#bgGlowSoft)"/>

        {/* Bay door openings — warm light spills from inside */}
        {([20,162,302] as number[]).map((bx,bi)=>(
          <g key={bi}>
            {/* Bay interior warm fill */}
            <rect x={bx} y="300" width="130" height="138" fill="#110a04"/>
            <rect x={bx} y="300" width="130" height="138" fill="url(#bgBayGlow)" opacity={0.85-bi*0.15}/>
            {/* Bay door frame */}
            <rect x={bx-2}   y="298" width="5"   height="142" fill="#181620"/>
            <rect x={bx+127} y="298" width="5"   height="142" fill="#181620"/>
            <rect x={bx-2}   y="297" width="136" height="4"   fill="#181620"/>
            {/* Interior details — floor line, equipment */}
            <rect x={bx+5}   y="410" width="120" height="3"   fill="#201808" opacity="0.6"/>
            <rect x={bx+50}  y="340" width="22"  height="55"  fill="#1a1208" opacity="0.5"/>
            <rect x={bx+18}  y="370" width="16"  height="38"  fill="#221608" opacity="0.4"/>
          </g>
        ))}

        {/* Crates / jack stand in front of garage */}
        <rect x="28"  y="436" width="55" height="28" rx="2" fill="#1a1812"/>
        <rect x="30"  y="437" width="51" height="26" rx="1.5" fill="#141208" opacity="0.8"/>
        {/* Red fuel canister */}
        <rect x="116" y="440" width="22" height="26" rx="3" fill="#8a2010"/>
        <rect x="118" y="440" width="18" height="7"  rx="2" fill="#aa2c10"/>

        {/* ── GRANDSTAND — RIGHT ── */}
        <rect x="750" y="195" width="530" height="243" fill="#0a0b0e" opacity="0.88"/>
        {/* Vertical steel columns */}
        {([760,810,860,910,960,1010,1060,1110,1160,1210,1260,1280] as number[]).map((x,i)=>(
          <rect key={i} x={x} y="195" width="4" height="243" fill="#14161e" opacity={0.8-i*0.015}/>
        ))}
        {/* Horizontal structural beams */}
        {([230,260,290,320,350,380,410] as number[]).map((y,i)=>(
          <rect key={i} x="750" y={y} width="530" height={i%2===0?5:3} fill="#181c28" opacity={0.65-i*0.04}/>
        ))}
        {/* Grandstand seating rows */}
        {([242,255,268,281,294,307,320,333,346,359,372,385,398,411] as number[]).map((y,i)=>(
          <rect key={i} x="758" y={y} width="520" height="7" fill={i%3===0?"#1e2232":"#181a28"} opacity="0.55"/>
        ))}
        {/* Diagonal ramp structure */}
        <line x1="760" y1="195" x2="1280" y2="435" stroke="#1a2030" strokeWidth="3" opacity="0.45"/>
        <line x1="760" y1="240" x2="1280" y2="460" stroke="#141c28" strokeWidth="2" opacity="0.35"/>

        {/* Grandstand floodlight poles */}
        {([820,930,1040,1150,1260] as number[]).map((x,i)=>(
          <g key={i}>
            <rect x={x-2}  y="182" width="5"  height="28" fill="#1e2430"/>
            <rect x={x-12} y="178" width="26" height="10" rx="2" fill="#242a38"/>
            <rect x={x-10} y="179" width="22" height="7"  rx="1.5" fill="#c8d4ee" opacity="0.7"/>
            <ellipse cx={x} cy="188" rx="13" ry="5" fill="#c8d4ee" opacity="0.14" filter="url(#bgGlowTiny)"/>
          </g>
        ))}

        {/* Right-side red/white barriers */}
        {([752,794,836,878,920,962,1004,1046,1088,1130,1172,1214,1256] as number[]).map((x,i)=>(
          <rect key={i} x={x} y="434" width="42" height="26" rx="1" fill={i%2===0?"#cc1010":"#dde0e8"} opacity="0.78"/>
        ))}

        {/* Racing flags on poles */}
        {([1090,1190,1270] as number[]).map((x,i)=>(
          <g key={i}>
            <rect x={x-1} y="380" width="3.5" height="65" fill="#28303e"/>
            {([0,1,2,3,4,5] as number[]).map(j=>(
              <rect key={j} x={x+2} y={380+j*8} width="30" height="8" fill={j%2===0?"#e0e2e8":"#1a1c22"} opacity="0.72"/>
            ))}
          </g>
        ))}

        {/* Track surface vanishing to horizon */}
        <polygon points="420,382 860,382 1120,434 145,434" fill="#0e0e12" opacity="0.6"/>
        {/* Track center stripe */}
        <polygon points="610,382 660,382 760,434 710,434" fill="#1a1c22" opacity="0.45"/>
        {/* Lane lines perspective */}
        {([0,1,2] as number[]).map(i=>(
          <line key={i} x1={460+i*130} y1="382" x2={210+i*290} y2="434" stroke="#24262e" strokeWidth="2" opacity="0.55"/>
        ))}

        {/* ── PHANTOM X1 — GT SPORTS CAR (left foreground) ── */}
        <g filter="url(#bgBlurCar)" opacity="0.82">
          {/* Car shadow on floor */}
          <ellipse cx="295" cy="580" rx="238" ry="20" fill="#000" opacity="0.52"/>

          {/* Rear wing assembly */}
          <rect x="375" y="402" width="136" height="12" rx="2.5" fill="#131418"/>
          <rect x="396" y="414" width="9"   height="30" fill="#101216"/>
          <rect x="487" y="414" width="9"   height="30" fill="#101216"/>
          <rect x="375" y="400" width="136" height="5"  rx="1.5" fill="#161820" opacity="0.7"/>

          {/* Main body */}
          <path d="M 65,538 L 78,490 C 90,462 115,448 158,440 L 278,433 C 345,430 418,434 444,440 L 466,447 C 496,454 508,470 498,494 L 486,538 Z" fill="#131518"/>
          {/* Body top highlight */}
          <path d="M 78,490 C 90,462 115,448 158,440 L 330,433 C 360,432 395,434 425,438 L 425,441 L 278,435 C 205,432 148,440 116,452 L 82,490 Z" fill="#1e2028" opacity="0.48"/>

          {/* Roof / greenhouse */}
          <path d="M 184,440 C 205,413 244,400 292,398 C 340,396 385,407 413,420 C 432,430 444,438 444,440 L 278,433 Z" fill="#0e1012"/>
          {/* Windshield */}
          <path d="M 212,440 C 224,420 252,408 288,406 C 324,404 360,414 386,428 L 380,440 Z" fill="#1c1e2c" opacity="0.72"/>
          <path d="M 218,438 C 229,420 255,410 288,408 C 320,406 354,415 378,428 L 374,435 Z" fill="#242636" opacity="0.38"/>

          {/* Door line seams */}
          <line x1="194" y1="440" x2="260" y2="537" stroke="#0a0c0e" strokeWidth="1.5" opacity="0.75"/>
          <line x1="318" y1="440" x2="362" y2="537" stroke="#0a0c0e" strokeWidth="1.5" opacity="0.75"/>

          {/* Side skirt */}
          <rect x="100" y="522" width="368" height="16" rx="2" fill="#0c0d0f"/>
          <rect x="102" y="522" width="364" height="8"  rx="1.5" fill="#10121a" opacity="0.55"/>

          {/* Front bumper / splitter */}
          <path d="M 62,528 L 82,506 L 124,498 L 168,498 L 173,508 L 155,528 Z" fill="#111316"/>
          <rect x="58"  y="528" width="108" height="7"  rx="1" fill="#0a0c0e"/>
          <rect x="56"  y="532" width="112" height="3"  rx="1" fill="#0e1012"/>

          {/* Hood / bonnet */}
          <path d="M 155,498 L 167,440 L 254,436 L 284,436 L 278,498 Z" fill="#131518"/>
          <path d="M 160,496 L 172,442 L 248,438 L 274,438 L 268,496 Z" fill="#1a1c20" opacity="0.45"/>

          {/* Door mirror */}
          <rect x="193" y="438" width="24" height="11" rx="2" fill="#0e1014"/>
          <rect x="194" y="439" width="22" height="9"  rx="1.5" fill="#141618"/>

          {/* Racing livery stripe */}
          <path d="M 195,440 L 318,440 L 362,537 L 260,537 Z" fill="#181a20" opacity="0.3"/>

          {/* Front wheel arch */}
          <path d="M 75,537 C 75,516 84,505 108,505 C 132,505 146,516 146,537 Z" fill="#0e0e10"/>
          {/* Front wheel */}
          <circle cx="108" cy="552" r="52" fill="#0a0a0c" stroke="#1a1c22" strokeWidth="3"/>
          <circle cx="108" cy="552" r="40" fill="#060608"/>
          <circle cx="108" cy="552" r="24" fill="#121418" stroke="#1e2030" strokeWidth="3"/>
          {([0,1,2,3,4] as number[]).map(i=>{const a=i*72*Math.PI/180; return <line key={i} x1={108+10*Math.cos(a)} y1={552+10*Math.sin(a)} x2={108+36*Math.cos(a)} y2={552+36*Math.sin(a)} stroke="#1c2030" strokeWidth="7" strokeLinecap="round"/>;})}
          {/* Front brake caliper */}
          <rect x="105" y="532" width="14" height="9" rx="1.5" fill="#8a2010" opacity="0.72"/>

          {/* Rear wheel arch */}
          <path d="M 362,537 C 362,516 372,505 402,505 C 432,505 448,516 448,537 Z" fill="#0e0e10"/>
          {/* Rear wheel */}
          <circle cx="402" cy="552" r="56" fill="#0a0a0c" stroke="#1a1c22" strokeWidth="3"/>
          <circle cx="402" cy="552" r="43" fill="#060608"/>
          <circle cx="402" cy="552" r="26" fill="#121418" stroke="#1e2030" strokeWidth="3"/>
          {([0,1,2,3,4] as number[]).map(i=>{const a=i*72*Math.PI/180; return <line key={i} x1={402+11*Math.cos(a)} y1={552+11*Math.sin(a)} x2={402+38*Math.cos(a)} y2={552+38*Math.sin(a)} stroke="#1c2030" strokeWidth="8" strokeLinecap="round"/>;})}
          {/* Rear brake caliper */}
          <rect x="400" y="530" width="16" height="10" rx="2" fill="#8a2010" opacity="0.72"/>

          {/* LED headlight strip */}
          <path d="M 66,508 L 120,498 L 158,500 L 152,510 L 116,504 L 68,516 Z" fill="#181c28"/>
          <rect x="70"  y="508" width="58" height="4.5" rx="1.5" fill="#8aacee" opacity="0.88"/>
          <rect x="72"  y="509" width="54" height="2.5" rx="1"   fill="#aaccff" opacity="0.95"/>
          <rect x="70"  y="514" width="56" height="2"   rx="1"   fill="#4488dd" opacity="0.6"/>

          {/* Tail lights (red strip) */}
          <rect x="376" y="518" width="58" height="5"   rx="2" fill="#cc1010" opacity="0.82"/>
          <rect x="378" y="519" width="54" height="3"   rx="1" fill="#ff2020" opacity="0.92"/>
          <rect x="376" y="510" width="65" height="6.5" rx="2" fill="#880808" opacity="0.65"/>

          {/* Underbody diffuser */}
          <rect x="180" y="490" width="296" height="14" rx="3" fill="#0c0e10"/>
        </g>
        {/* Headlight glow pools */}
        <ellipse cx="90"  cy="516" rx="75"  ry="28" fill="#88aadd" opacity="0.15" filter="url(#bgGlow)"/>
        <ellipse cx="70"  cy="545" rx="195" ry="70" fill="#4488bb" opacity="0.06" filter="url(#bgGlow)"/>
        {/* Tail light glow */}
        <ellipse cx="415" cy="520" rx="52"  ry="20" fill="#cc2010" opacity="0.22" filter="url(#bgGlowSoft)"/>

        {/* ── TIRE STACKS — left foreground ── */}
        <g filter="url(#bgBlurTire)" opacity="0.72">
          {/* Stack A — tall */}
          {([0,1,2,3,4,5,6,7] as number[]).map(i=>(
            <g key={i}>
              <ellipse cx="528" cy={574-i*22} rx="38" ry="13" fill="#0a0b0e" stroke="#181c20" strokeWidth="2"/>
              <ellipse cx="528" cy={574-i*22} rx="24" ry="8"  fill="#06070e"/>
              <ellipse cx="528" cy={574-i*22} rx="12" ry="4"  fill="#080910"/>
            </g>
          ))}
          {/* Stack B — medium */}
          {([0,1,2,3,4,5] as number[]).map(i=>(
            <g key={i}>
              <ellipse cx="588" cy={580-i*22} rx="34" ry="11" fill="#090a0d" stroke="#141820" strokeWidth="1.5"/>
              <ellipse cx="588" cy={580-i*22} rx="21" ry="7"  fill="#05060c"/>
            </g>
          ))}
          {/* Stack C — short, front */}
          {([0,1,2,3] as number[]).map(i=>(
            <g key={i}>
              <ellipse cx="458" cy={585-i*22} rx="32" ry="10" fill="#080a0c" stroke="#12181e" strokeWidth="1.5"/>
              <ellipse cx="458" cy={585-i*22} rx="20" ry="6"  fill="#060708"/>
            </g>
          ))}
        </g>

        {/* ── PIT LANE FLOOR (y 460–720) ── */}
        <rect x="0" y="460" width="1280" height="260" fill="url(#bgFloor)"/>
        {/* Horizon seam */}
        <rect x="0" y="458" width="1280" height="5" fill="#181818" opacity="0.9"/>
        <rect x="0" y="460" width="1280" height="3" fill="#0e0e0e" opacity="0.8"/>

        {/* Warm sunset reflection on wet floor */}
        <rect x="0" y="460" width="1280" height="260" fill="url(#bgFloorRefl)"/>
        {/* Cool headlight spill on floor */}
        <rect x="0" y="460" width="1280" height="260" fill="url(#bgHeadRefl)"/>

        {/* Pit lane boundary lines */}
        <rect x="0" y="512" width="1280" height="4" fill="#2a2a30" opacity="0.55"/>
        <rect x="0" y="518" width="1280" height="2" fill="#1e1e24" opacity="0.45"/>
        {/* Yellow pit speed limit line */}
        <rect x="0" y="530" width="1280" height="4" fill="#c8a820" opacity="0.38"/>
        <rect x="0" y="536" width="1280" height="2" fill="#b09010" opacity="0.28"/>

        {/* Pit box dividers */}
        {([320,490,650,810,970,1130] as number[]).map((x,i)=>(
          <line key={i} x1={x} y1="460" x2={x} y2="720" stroke="#1a1a20" strokeWidth="2" opacity="0.45"/>
        ))}

        {/* Tire marks / rubber on floor */}
        <path d="M 140,475 C 200,472 290,476 370,472" stroke="#060608" strokeWidth="11" fill="none" opacity="0.52" strokeLinecap="round"/>
        <path d="M 160,475 C 220,472 310,476 390,472" stroke="#060608" strokeWidth="7"  fill="none" opacity="0.35" strokeLinecap="round"/>
        <path d="M 700,485 C 780,482 870,486 950,480" stroke="#050507" strokeWidth="9"  fill="none" opacity="0.42" strokeLinecap="round"/>

        {/* Floor reflections — car, garage lights */}
        <ellipse cx="290" cy="590" rx="280" ry="50" fill="#7aaaee" opacity="0.04" filter="url(#bgGlowSoft)"/>
        <ellipse cx="160" cy="540" rx="200" ry="80" fill="#cc7020" opacity="0.06" filter="url(#bgGlowSoft)"/>
        <ellipse cx="640" cy="570" rx="420" ry="90" fill="#cc4810" opacity="0.04" filter="url(#bgGlowSoft)"/>

        {/* ── AMBIENT / ATMOSPHERE ── */}
        {/* Sunset warm flood from horizon */}
        <rect x="0" y="380" width="1280" height="340" fill="url(#bgHorizon)" opacity="0.28"/>

        {/* ── VIGNETTE ── */}
        <rect width="1280" height="720" fill="url(#bgVig)"/>
        <rect x="0" y="620" width="1280" height="100" fill="#030208" opacity="0.55"/>
        <rect x="0" y="0"   width="1280" height="45"  fill="#020106" opacity="0.65"/>

        {/* ── RED BOTTOM ACCENT ── */}
        <rect x="160" y="717" width="960" height="3"   rx="1" fill={C.red}    opacity="0.55" filter="url(#bgBlurLine)"/>
        <rect x="200" y="718" width="880" height="1.5" rx="1" fill={C.redHot} opacity="0.70"/>
      </svg>

      {/* ── TELEMETRY HUD — top right ─────────────────────────────── */}
      <div className="absolute z-30" style={{ top:16,right:18,minWidth:210 }}>
        <div style={{background:BRUSHED(),border:`1px solid ${C.borderLit}`,boxShadow:`0 4px 20px #00000088,inset 0 1px 0 rgba(255,255,255,.08)`}}>
          {/* Header strip */}
          <div style={{background:C.panelMid,borderBottom:`1px solid ${C.border}`,padding:"5px 12px",display:"flex",alignItems:"center",gap:8}}>
            <div style={{width:5,height:5,borderRadius:"50%",background:"#22cc44",boxShadow:"0 0 7px #22cc44",animation:"ledOn 2s ease-in-out infinite"}}/>
            <span style={{color:C.textDim,fontSize:8,letterSpacing:"0.3em"}}>DRIVER TELEMETRY</span>
          </div>
          <div style={{padding:"8px 12px"}}>
            {/* Car name */}
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
              <div style={{width:10,height:10,borderRadius:1,background:activeCar.accentColor,boxShadow:`0 0 8px ${activeCar.accentColor}`}}/>
              <button onClick={onGarage} style={{color:C.chromeBrt,fontWeight:700,fontSize:12,letterSpacing:"0.18em",background:"none",border:"none",cursor:"pointer",fontFamily:"monospace",padding:0}} className="hover:brightness-125 transition-all">
                {activeCar.name}
              </button>
            </div>
            {/* Stats row */}
            <div style={{display:"flex",gap:8,marginBottom:6}}>
              {[["SPD","A+"],["ACC","B+"],["HDL","A"]].map(([k,v])=>(
                <div key={k} style={{flex:1,background:C.panelMid,border:`1px solid ${C.border}`,padding:"3px 5px",textAlign:"center"}}>
                  <div style={{color:C.textDim,fontSize:7,letterSpacing:"0.2em"}}>{k}</div>
                  <div style={{color:C.chrome,fontSize:10,fontWeight:700}}>{v}</div>
                </div>
              ))}
            </div>
            {/* Credits */}
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",borderTop:`1px solid ${C.border}`,paddingTop:6}}>
              <span style={{color:C.textDim,fontSize:8,letterSpacing:"0.2em"}}>CREDITS</span>
              <div style={{display:"flex",alignItems:"center",gap:4}}>
                <span style={{color:C.orange,fontSize:8}}>CR</span>
                <span style={{color:C.orange,fontSize:14,fontWeight:700,fontFamily:"monospace"}}>{balance.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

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
            <span style={{color:C.chromeBrt,display:"inline",textShadow:"0 2px 8px rgba(0,0,0,.9)"}}>HYPER{" "}</span>
            <span ref={driveRef} style={{color:C.redHot,display:"inline",textShadow:`0 2px 8px rgba(0,0,0,.9), 0 0 32px rgba(212,34,20,.65)`}}>DRIVE</span>
          </h1>
          <div style={{height:3,background:C.red,boxShadow:`0 0 12px ${C.red}`,marginTop:2}}/>
          <div style={{height:1,background:`linear-gradient(90deg,transparent,${C.redHot}88,transparent)`,marginTop:2}}/>
        </div>

        {view === "main" ? (
          /* ══════════════════ MAIN VIEW ══════════════════ */
          <>
            {/* PLAY button */}
            <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:10,width:"100%",maxWidth:420,marginTop:8}}>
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

            {/* Controls */}
            <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:6,marginBottom:20}}>
              <span style={{color:C.textDim,fontSize:8,letterSpacing:"0.35em"}}>CONTROLS</span>
              <div style={{
                padding:"10px 16px 12px",
                backgroundImage:CF,
                border:`1px solid ${C.border}`,
                boxShadow:`0 -2px 12px rgba(0,0,0,.6),inset 0 -3px 0 rgba(0,0,0,.6)`,
                position:"relative",
              }}>
                <div style={{position:"absolute",bottom:0,left:"15%",right:"15%",height:1,background:`linear-gradient(90deg,transparent,${C.red}55,transparent)`}}/>
                <div style={{display:"flex",justifyContent:"center",marginBottom:6}}><KeyCap label="W"/></div>
                <div style={{display:"flex",gap:6}}><KeyCap label="A"/><KeyCap label="S"/><KeyCap label="D"/></div>
                <div style={{display:"flex",justifyContent:"center",marginTop:6}}>
                  <span style={{color:C.textDim,fontSize:7,letterSpacing:"0.22em"}}>SHIFT = BOOST</span>
                </div>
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
                  onClick={()=>{ if(ready) onStart(selectedMap); }}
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
