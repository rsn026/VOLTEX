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

/* ─── Track SVGs ─────────────────────────────────────────────────────────── */
function CityCircuitSVG() {
  return (
    <svg viewBox="0 0 220 100" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="c_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#06080f"/>
          <stop offset="100%" stopColor="#0d1020"/>
        </linearGradient>
        <linearGradient id="c_road" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#141820"/>
          <stop offset="100%" stopColor="#0a0c12"/>
        </linearGradient>
        <linearGradient id="c_roadglow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1556e0" stopOpacity="0.5"/>
          <stop offset="100%" stopColor="#1556e0" stopOpacity="0"/>
        </linearGradient>
        <filter id="cf_blur"><feGaussianBlur stdDeviation="1.2"/></filter>
        <filter id="cf_glow"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      {/* Sky */}
      <rect width="220" height="100" fill="url(#c_sky)"/>
      {/* Building silhouettes */}
      {[[0,42,16,58],[17,28,20,72],[38,18,28,82],[67,30,14,70],[82,12,22,88],[105,22,16,78],[122,34,12,66],[135,8,26,92],[162,25,18,75],[181,38,12,62],[194,20,26,80]].map(([x,y,w,h],i)=>(
        <rect key={i} x={x} y={y} width={w} height={h} fill={i%3===0?"#0e1018":i%3===1?"#0a0d14":"#0c0f18"}/>
      ))}
      {/* Window lights */}
      {[[84,16,3,3],[88,16,3,3],[84,22,3,3],[88,22,3,3],[92,16,3,3],[137,12,3,3],[141,12,3,3],[137,18,3,3],[141,18,3,3],[137,24,3,3],[40,22,3,3],[44,22,3,3],[40,28,3,3],[44,28,3,3]].map(([x,y,w,h],i)=>(
        <rect key={i} x={x} y={y} width={w} height={h} fill={i%4===0?"#ffe090":i%4===1?"#90b8ff":"#ffe090"} opacity="0.85"/>
      ))}
      {/* Neon building edges */}
      <rect x="135" y="8" width="1.5" height="92" fill="#1556e0" opacity="0.6"/>
      <rect x="82" y="12" width="1.5" height="88" fill="#e06018" opacity="0.4"/>
      {/* Road */}
      <rect x="0" y="66" width="220" height="34" fill="url(#c_road)"/>
      <rect x="0" y="66" width="220" height="1" fill="#1556e0" opacity="0.4"/>
      {/* Track lane markings */}
      <rect x="0" y="74" width="220" height="1" fill="#ffffff" opacity="0.08"/>
      <rect x="0" y="84" width="220" height="1" fill="#ffffff" opacity="0.06"/>
      {[0,28,56,84,112,140,168,196].map((x,i)=>(
        <rect key={i} x={x} y={78} width={18} height={1.5} fill="#ffffff" opacity="0.3"/>
      ))}
      {/* Road wet reflection */}
      <rect x="0" y="67" width="220" height="33" fill="url(#c_roadglow)" opacity="0.3"/>
      {/* Street lights */}
      {[30,90,150,195].map((x,i)=>(
        <g key={i}>
          <rect x={x} y={56} width="2" height="12" fill="#4a5060"/>
          <rect x={x-5} y={54} width="12" height="2.5" rx="1" fill="#4a5060"/>
          <ellipse cx={x+1} cy={56} rx="5" ry="3" fill="#ffe090" opacity="0.6" filter="url(#cf_blur)"/>
        </g>
      ))}
      {/* Racing car with headlights */}
      <rect x="94" y="70" width="22" height="8" rx="2" fill="#1c2030"/>
      <rect x="94" y="70" width="22" height="3" rx="1" fill="#252c40"/>
      <rect x="112" y="71" width="5" height="2" rx="0.5" fill="#ffe8a0" opacity="0.95"/>
      <rect x="112" y="73" width="5" height="1.5" rx="0.5" fill="#ff4020" opacity="0.8"/>
      <circle cx="97" cy="79" r="2.5" fill="#222" stroke="#444" strokeWidth="1"/>
      <circle cx="113" cy="79" r="2.5" fill="#222" stroke="#444" strokeWidth="1"/>
      {/* Headlight beams */}
      <path d="M117,72 L160,68 L160,70 L117,73 Z" fill="#ffe8a0" opacity="0.1"/>
      <path d="M117,72.5 L155,69 L155,70.5 L117,73 Z" fill="#ffe8a0" opacity="0.08"/>
      {/* Track barrier lines */}
      <rect x="0" y="66" width="220" height="2" fill={C.blue} opacity="0.25" filter="url(#cf_glow)"/>
    </svg>
  );
}

function DesertHighwaySVG() {
  return (
    <svg viewBox="0 0 220 100" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="d_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1a0c04"/>
          <stop offset="50%" stopColor="#3a1808"/>
          <stop offset="100%" stopColor="#5c2c10"/>
        </linearGradient>
        <linearGradient id="d_road" x1="0.5" y1="0" x2="0.5" y2="1">
          <stop offset="0%" stopColor="#1e1612"/>
          <stop offset="100%" stopColor="#120e0a"/>
        </linearGradient>
        <radialGradient id="d_sun" cx="50%" cy="42%" r="20%">
          <stop offset="0%" stopColor="#ffdd44" stopOpacity="0.95"/>
          <stop offset="35%" stopColor="#ff8820" stopOpacity="0.7"/>
          <stop offset="100%" stopColor="#ff4400" stopOpacity="0"/>
        </radialGradient>
        <radialGradient id="d_suncore" cx="50%" cy="40%" r="8%">
          <stop offset="0%" stopColor="#fff8cc"/>
          <stop offset="100%" stopColor="#ffcc44"/>
        </radialGradient>
        <filter id="df_glow"><feGaussianBlur stdDeviation="1.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <rect width="220" height="100" fill="url(#d_sky)"/>
      {/* Sun atmosphere */}
      <circle cx="110" cy="42" r="44" fill="url(#d_sun)"/>
      <circle cx="110" cy="42" r="12" fill="url(#d_suncore)"/>
      {/* Heat shimmer */}
      {[40,70,105,140,170].map((x,i)=>(
        <line key={i} x1={x} y1={58} x2={x+10} y2={56} stroke="#ff9933" strokeWidth="0.4" opacity="0.25"/>
      ))}
      {/* Mesa / rock formations */}
      <polygon points="0,70 0,55 22,38 42,55 42,70" fill="#2a1206"/>
      <polygon points="178,70 178,48 196,32 215,48 220,52 220,70" fill="#261004"/>
      <polygon points="40,70 40,60 58,46 74,58 74,70" fill="#30160a" opacity="0.8"/>
      <polygon points="155,70 155,55 168,44 183,56 183,70" fill="#2a1008" opacity="0.8"/>
      {/* Ground */}
      <rect x="0" y="68" width="220" height="32" fill="#1a0e06"/>
      <rect x="0" y="68" width="220" height="1.5" fill="#3a2010" opacity="0.8"/>
      {/* Road perspective */}
      <polygon points="70,68 150,68 180,100 40,100" fill="url(#d_road)"/>
      {/* Road edge lines */}
      <line x1="70" y1="68" x2="40" y2="100" stroke="#e06018" strokeWidth="1.5" opacity="0.6"/>
      <line x1="150" y1="68" x2="180" y2="100" stroke="#e06018" strokeWidth="1.5" opacity="0.6"/>
      {/* Road center dashes */}
      <line x1="108" y1="69" x2="104" y2="80" stroke="#e0c060" strokeWidth="1.2" opacity="0.6" strokeDasharray="5,5"/>
      <line x1="104" y1="82" x2="100" y2="94" stroke="#e0c060" strokeWidth="1.2" opacity="0.6" strokeDasharray="5,5"/>
      {/* Road surface lines */}
      <line x1="80" y1="75" x2="140" y2="75" stroke="#ffffff" strokeWidth="0.4" opacity="0.06"/>
      <line x1="65" y1="85" x2="155" y2="85" stroke="#ffffff" strokeWidth="0.4" opacity="0.06"/>
      {/* Racing car */}
      <rect x="98" y="64" width="24" height="9" rx="1.5" fill="#1a1008"/>
      <rect x="100" y="64.5" width="20" height="4" rx="1" fill="#241610"/>
      <rect x="118" y="65.5" width="5" height="2" fill="#ffe090" opacity="0.9" filter="url(#df_glow)"/>
      <rect x="98" y="65.5" width="4" height="2" fill="#ff2200" opacity="0.7"/>
      {/* Dust trail */}
      {[0,1,2,3].map(i=>(
        <ellipse key={i} cx={90-i*12} cy={71+i*1} rx={3+i*2} ry={1.5+i} fill="#c87840" opacity={0.15-i*0.03}/>
      ))}
      {/* Tire marks */}
      <line x1="103" y1="73" x2="80" y2="100" stroke="#1a0e06" strokeWidth="2" opacity="0.5"/>
      <line x1="117" y1="73" x2="140" y2="100" stroke="#1a0e06" strokeWidth="2" opacity="0.5"/>
      {/* Guardrails */}
      {[0,1,2,3,4,5].map(i=>(
        <rect key={i} x={42+i*14} y={66} width="2" height="4" fill="#604020" opacity="0.6"/>
      ))}
      {[0,1,2,3,4,5].map(i=>(
        <rect key={i} x={152+i*12} y={66} width="2" height="4" fill="#604020" opacity="0.6"/>
      ))}
    </svg>
  );
}

function MountainRallySVG() {
  return (
    <svg viewBox="0 0 220 100" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="m_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#080c10"/>
          <stop offset="60%" stopColor="#0c1420"/>
          <stop offset="100%" stopColor="#101c18"/>
        </linearGradient>
        <linearGradient id="m_ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0a1410"/>
          <stop offset="100%" stopColor="#060c08"/>
        </linearGradient>
        <filter id="mf_glow"><feGaussianBlur stdDeviation="1.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <filter id="mf_soft"><feGaussianBlur stdDeviation="0.8"/></filter>
      </defs>
      <rect width="220" height="100" fill="url(#m_sky)"/>
      {/* Stars */}
      {[[12,8],[28,5],[44,11],[62,4],[78,9],[98,6],[118,3],[138,8],[158,5],[174,11],[192,6],[208,9],[20,18],[55,15],[100,14],[160,17],[200,16]].map(([x,y],i)=>(
        <circle key={i} cx={x} cy={y} r={i%3===0?1:0.7} fill="white" opacity={0.5+Math.sin(i)*0.3}/>
      ))}
      {/* Moon */}
      <circle cx="185" cy="14" r="9" fill="#c8d8d0" opacity="0.7"/>
      <circle cx="188" cy="11" r="8" fill="#0c1420" opacity="0.55"/>
      {/* Far mountains */}
      <polygon points="0,65 0,55 18,32 38,55 55,65" fill="#0a0f14"/>
      <polygon points="30,65 30,48 55,22 80,48 80,65" fill="#0c1218"/>
      <polygon points="65,65 65,42 95,18 125,42 125,65" fill="#0a1016"/>
      <polygon points="100,65 100,45 128,25 158,45 158,65" fill="#0c1218"/>
      <polygon points="140,65 140,50 165,28 190,50 190,65" fill="#0a0f14"/>
      <polygon points="175,65 175,55 195,38 215,50 220,55 220,65" fill="#09100c"/>
      {/* Snow caps */}
      <polygon points="55,22 64,36 46,36" fill="#d0e0e8" opacity="0.55"/>
      <polygon points="95,18 105,33 85,33" fill="#d0e0e8" opacity="0.6"/>
      <polygon points="128,25 137,38 119,38" fill="#d0e0e8" opacity="0.5"/>
      {/* Tree line */}
      <path d="M0,65 L5,58 L10,65 L15,56 L20,65 L25,57 L30,65 L36,55 L42,65 L47,57 L53,65 L58,56 L64,65 L70,57 L76,65 L82,55 L88,65 L94,57 L100,65 L106,56 L112,65 L118,57 L124,65 L130,55 L136,65 L142,57 L148,65 L154,56 L160,65 L166,58 L172,65 L178,56 L184,65 L190,57 L196,65 L202,58 L208,65 L214,57 L220,65" fill="none" stroke="#1a2e20" strokeWidth="6"/>
      <path d="M0,65 L5,58 L10,65 L15,56 L20,65 L25,57 L30,65 L36,55 L42,65 L47,57 L53,65 L58,56 L64,65 L70,57 L76,65 L82,55 L88,65 L94,57 L100,65 L106,56 L112,65 L118,57 L124,65 L130,55 L136,65 L142,57 L148,65 L154,56 L160,65 L166,58 L172,65 L178,56 L184,65 L190,57 L196,65 L202,58 L208,65 L214,57 L220,65 L220,70 L0,70 Z" fill="#0f1e14"/>
      {/* Ground */}
      <rect x="0" y="68" width="220" height="32" fill="url(#m_ground)"/>
      {/* Rally road — winding */}
      <path d="M20,100 C30,90 40,82 60,78 C80,74 90,72 110,71 C130,70 150,72 170,76 C190,80 205,88 215,100" stroke="#182818" strokeWidth="12" fill="none"/>
      <path d="M20,100 C30,90 40,82 60,78 C80,74 90,72 110,71 C130,70 150,72 170,76 C190,80 205,88 215,100" stroke="#22bb44" strokeWidth="1.5" fill="none" opacity="0.5" strokeDasharray="8,5" filter="url(#mf_glow)"/>
      {/* Road edge markings */}
      <path d="M20,100 C30,90 40,82 60,78 C80,74 90,72 110,71 C130,70 150,72 170,76 C190,80 205,88 215,100" stroke="#ffffff" strokeWidth="0.5" fill="none" opacity="0.15" strokeDasharray="16,8"/>
      {/* Stage timing markers */}
      <rect x="42" y="68" width="3" height="8" fill="#e0e8f0"/>
      <rect x="42" y="68" width="3" height="3" fill="#e03020"/>
      <rect x="175" y="68" width="3" height="8" fill="#e0e8f0"/>
      <rect x="175" y="68" width="3" height="3" fill="#22bb44"/>
      {/* Rally car */}
      <rect x="103" y="67" width="18" height="7" rx="1.5" fill="#1a2818"/>
      <rect x="105" y="67.5" width="14" height="3.5" rx="1" fill="#243020"/>
      <rect x="118" y="68.5" width="3.5" height="2" fill="#d8f0e0" opacity="0.9" filter="url(#mf_glow)"/>
      <rect x="103" y="68.5" width="3" height="2" fill="#ff2200" opacity="0.7"/>
      <circle cx="107" cy="75" r="2.5" fill="#111" stroke="#334433" strokeWidth="1"/>
      <circle cx="117" cy="75" r="2.5" fill="#111" stroke="#334433" strokeWidth="1"/>
      {/* Mud spray */}
      {[0,1,2].map(i=>(
        <ellipse key={i} cx={98-i*8} cy={73+i} rx={2+i*1.5} ry={1+i} fill="#3a4a30" opacity={0.25-i*0.06}/>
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
  const selectedMap  = MAPS.find(m => m.id === selectedMapId) ?? MAPS[0];
  const selectedIdx  = MAPS.findIndex(m => m.id === selectedMapId);
  const selectedTheme = CARD_THEMES[selectedIdx] ?? CARD_THEMES[0];

  const eco       = loadEconomy();
  const activeCar = getCarById(eco.selectedCarId);

  /* title scramble */
  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    const WORD  = "HYPER DRIVE";
    let it = 0;
    const iv = setInterval(() => {
      el.textContent = WORD.split("").map((ch, i) => {
        if (ch === " ") return " ";
        if (i < it)    return WORD[i];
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

      {/* ── AUTOMOTIVE GARAGE BACKGROUND ──────────────────────────── */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        viewBox="0 0 1280 720"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <filter id="bgBlurCar" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.5"/></filter>
          <filter id="bgBlurTire" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4.5"/></filter>
          <filter id="bgGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>
          <filter id="bgGlowSoft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="8"/></filter>
          <filter id="bgBlurLine" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.2"/></filter>

          <pattern id="bgCF" x="0" y="0" width="12" height="12" patternUnits="userSpaceOnUse">
            <rect width="12" height="12" fill="#0c0e12"/>
            <path d="M0,6 L6,0 L12,6 L6,12 Z" fill="#111418" opacity="0.7"/>
            <path d="M-6,6 L0,0 L6,6 L0,12 Z" fill="#0a0d10" opacity="0.5"/>
            <path d="M6,6 L12,0 L18,6 L12,12 Z" fill="#0a0d10" opacity="0.5"/>
          </pattern>
          <pattern id="bgFloorTile" x="0" y="0" width="160" height="160" patternUnits="userSpaceOnUse">
            <rect width="160" height="160" fill="#0c0e14"/>
            <rect width="79" height="79" fill="#0e1018"/>
            <rect x="81" y="81" width="79" height="79" fill="#0e1018"/>
          </pattern>
          <linearGradient id="bgFloorGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#161a24" stopOpacity="1"/>
            <stop offset="50%" stopColor="#0c0e16" stopOpacity="1"/>
            <stop offset="100%" stopColor="#080a0e" stopOpacity="1"/>
          </linearGradient>
          <linearGradient id="bgCeilGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0a0c10"/>
            <stop offset="100%" stopColor="#080a0e"/>
          </linearGradient>
          <radialGradient id="bgHeadlight" cx="14%" cy="62%" r="30%">
            <stop offset="0%" stopColor="#7aaedd" stopOpacity="0.22"/>
            <stop offset="60%" stopColor="#4488bb" stopOpacity="0.08"/>
            <stop offset="100%" stopColor="#4488bb" stopOpacity="0"/>
          </radialGradient>
          <radialGradient id="bgLampWarm" cx="85%" cy="40%" r="25%">
            <stop offset="0%" stopColor="#ddaa44" stopOpacity="0.28"/>
            <stop offset="55%" stopColor="#bb7722" stopOpacity="0.10"/>
            <stop offset="100%" stopColor="#bb7722" stopOpacity="0"/>
          </radialGradient>
          <radialGradient id="bgCenterSpot" cx="50%" cy="0%" r="55%">
            <stop offset="0%" stopColor="#b0c0d0" stopOpacity="0.07"/>
            <stop offset="100%" stopColor="#b0c0d0" stopOpacity="0"/>
          </radialGradient>
          <radialGradient id="bgVignette" cx="50%" cy="50%" r="70%">
            <stop offset="35%" stopColor="#04050a" stopOpacity="0"/>
            <stop offset="100%" stopColor="#04050a" stopOpacity="0.88"/>
          </radialGradient>
          <radialGradient id="bgFloorRefl" cx="50%" cy="0%" r="80%">
            <stop offset="0%" stopColor="#1a2030" stopOpacity="0.5"/>
            <stop offset="100%" stopColor="#1a2030" stopOpacity="0"/>
          </radialGradient>
        </defs>

        {/* Base fill */}
        <rect width="1280" height="720" fill="#080a0e"/>

        {/* === BACK WALL — carbon fiber panels === */}
        <rect x="0" y="0" width="1280" height="520" fill="url(#bgCF)"/>

        {/* Ceiling structure — angled metal beams */}
        <rect x="0" y="0" width="1280" height="90" fill="url(#bgCeilGrad)" opacity="0.95"/>
        {/* Diagonal chevron cuts top-left */}
        <polygon points="0,0 380,0 0,220" fill="#0a0c10" opacity="0.85"/>
        <polygon points="0,0 340,0 0,190" fill="#0d0f14" opacity="0.6"/>
        <line x1="0" y1="0" x2="370" y2="0" stroke="#1e2530" strokeWidth="2"/>
        <line x1="0" y1="0" x2="0" y2="220" stroke="#1e2530" strokeWidth="2"/>
        <line x1="0" y1="220" x2="380" y2="0" stroke="#222a38" strokeWidth="2.5"/>
        <line x1="0" y1="190" x2="340" y2="0" stroke="#181e2a" strokeWidth="1.5"/>
        {/* Diagonal chevron cuts top-right */}
        <polygon points="1280,0 900,0 1280,220" fill="#0a0c10" opacity="0.85"/>
        <polygon points="1280,0 940,0 1280,190" fill="#0d0f14" opacity="0.6"/>
        <line x1="1280" y1="220" x2="900" y2="0" stroke="#222a38" strokeWidth="2.5"/>
        <line x1="1280" y1="190" x2="940" y2="0" stroke="#181e2a" strokeWidth="1.5"/>

        {/* Horizontal ceiling panel ribs */}
        {([22, 44, 60, 75] as number[]).map((y, i) => (
          <rect key={i} x="0" y={y} width="1280" height={i % 2 === 0 ? 16 : 10} fill={i % 2 === 0 ? "#0d1016" : "#0b0d12"} opacity="0.7"/>
        ))}

        {/* === OVERHEAD FLUORESCENT LIGHTS === */}
        {([160, 490, 790, 1120] as number[]).map((x, i) => (
          <g key={i}>
            <rect x={x - 35} y="5" width="70" height="14" rx="2" fill="#1e2530"/>
            <rect x={x - 28} y="7" width="56" height="9" rx="1.5" fill="#ccd8ee" opacity="0.85"/>
            <ellipse cx={x} cy="15" rx="28" ry="6" fill="#ccd8ee" opacity="0.4" filter="url(#bgBlurLine)"/>
            {/* Light cone */}
            <polygon
              points={`${x - 28},19 ${x - 220},560 ${x + 220},560 ${x + 28},19`}
              fill="#b0c0d4"
              opacity="0.025"
            />
          </g>
        ))}

        {/* === WALL — left section behind left panel === */}
        <rect x="0" y="88" width="220" height="440" fill="#0c0f14" opacity="0.85"/>
        {([110,160,210,260,300,340,380,420] as number[]).map((y,i)=>(
          <rect key={i} x="0" y={y} width="220" height={i%3===0?2:1} fill={i%3===0?"#1e2430":"#161c26"} opacity="0.7"/>
        ))}
        {/* Diagonal strut line left */}
        <line x1="20" y1="90" x2="215" y2="340" stroke="#1a2030" strokeWidth="2.5"/>
        <line x1="50" y1="90" x2="215" y2="290" stroke="#151c28" strokeWidth="1.5"/>

        {/* === WALL — right section behind right panel === */}
        <rect x="1060" y="88" width="220" height="440" fill="#0c0f14" opacity="0.85"/>
        {([110,160,210,260,300,340,380,420] as number[]).map((y,i)=>(
          <rect key={i} x="1060" y={y} width="220" height={i%3===0?2:1} fill={i%3===0?"#1e2430":"#161c26"} opacity="0.7"/>
        ))}
        <line x1="1260" y1="90" x2="1065" y2="340" stroke="#1a2030" strokeWidth="2.5"/>
        <line x1="1230" y1="90" x2="1065" y2="290" stroke="#151c28" strokeWidth="1.5"/>

        {/* === CEILING ACCENT LIGHT STRIPS (wall/ceiling junction) === */}
        {/* Teal left strip */}
        <rect x="0" y="86" width="460" height="5" fill="#00aabb" opacity="0.55" filter="url(#bgBlurLine)"/>
        <rect x="0" y="87" width="460" height="2.5" fill="#33ddee" opacity="0.8"/>
        <rect x="0" y="87" width="460" height="2.5" fill="#33ddee" opacity="0.3" filter="url(#bgGlowSoft)"/>
        {/* Red right strip */}
        <rect x="820" y="86" width="460" height="5" fill="#bb2010" opacity="0.55" filter="url(#bgBlurLine)"/>
        <rect x="820" y="87" width="460" height="2.5" fill="#ee3318" opacity="0.8"/>
        <rect x="820" y="87" width="460" height="2.5" fill="#ee3318" opacity="0.3" filter="url(#bgGlowSoft)"/>

        {/* === RACING CAR SILHOUETTE (left, blurred, depth) === */}
        <g filter="url(#bgBlurCar)" opacity="0.72">
          {/* Shadow under car */}
          <ellipse cx="370" cy="545" rx="260" ry="22" fill="#000000" opacity="0.5"/>
          {/* Rear wing */}
          <rect x="570" y="410" width="130" height="14" rx="3" fill="#141820"/>
          <rect x="590" y="424" width="9" height="28" fill="#121620"/>
          <rect x="675" y="424" width="9" height="28" fill="#121620"/>
          {/* Main body */}
          <path d="M100,510 L260,455 L430,445 L580,448 L680,455 L720,475 L700,510 Z" fill="#181c26"/>
          {/* Body top surface highlight */}
          <path d="M260,455 L430,445 L580,448 L600,452 L430,450 L265,460 Z" fill="#1e2434" opacity="0.6"/>
          {/* Cockpit */}
          <path d="M310,455 L360,420 L450,415 L520,425 L510,445 L420,448 Z" fill="#1a1e2c"/>
          <path d="M330,448 L362,422 L445,417 L508,426 L498,440 L420,444 Z" fill="#1c2236" opacity="0.55"/>
          {/* Nose cone */}
          <path d="M100,510 L160,490 L240,478 L260,455 L230,468 L150,495 Z" fill="#141820"/>
          {/* Front wing */}
          <rect x="75" y="500" width="195" height="9" rx="2" fill="#111620"/>
          <rect x="58" y="503" width="228" height="5" rx="1" fill="#0f1420"/>
          {/* Sidepods */}
          <path d="M460,445 L550,440 L590,460 L570,490 L480,492 Z" fill="#161c28"/>
          <path d="M540,440 L620,442 L650,465 L610,492 L565,490 Z" fill="#181e2c"/>
          {/* Bargeboard area */}
          <path d="M410,455 L465,446 L475,472 L418,475 Z" fill="#141820"/>
          {/* Underfloor */}
          <rect x="175" y="495" width="490" height="14" rx="3" fill="#0e1218"/>
          {/* Front wheel */}
          <circle cx="230" cy="520" r="52" fill="#0b0e16" stroke="#181e2c" strokeWidth="3"/>
          <circle cx="230" cy="520" r="40" fill="#09080e"/>
          <circle cx="230" cy="520" r="23" fill="#131820" stroke="#1e2638" strokeWidth="2.5"/>
          {([0,1,2,3,4] as number[]).map(i=>{const a=i*72*Math.PI/180; return <line key={i} x1={230+9*Math.cos(a)} y1={520+9*Math.sin(a)} x2={230+37*Math.cos(a)} y2={520+37*Math.sin(a)} stroke="#1c2438" strokeWidth="6" strokeLinecap="round"/>;})}
          {/* Rear wheel */}
          <circle cx="610" cy="515" r="58" fill="#0b0e16" stroke="#181e2c" strokeWidth="3"/>
          <circle cx="610" cy="515" r="44" fill="#09080e"/>
          <circle cx="610" cy="515" r="26" fill="#131820" stroke="#1e2638" strokeWidth="2.5"/>
          {([0,1,2,3,4] as number[]).map(i=>{const a=i*72*Math.PI/180; return <line key={i} x1={610+10*Math.cos(a)} y1={515+10*Math.sin(a)} x2={610+40*Math.cos(a)} y2={515+40*Math.sin(a)} stroke="#1c2438" strokeWidth="7" strokeLinecap="round"/>;})}
          {/* Suspension rods */}
          <line x1="230" y1="490" x2="275" y2="468" stroke="#1a2030" strokeWidth="4" strokeLinecap="round"/>
          <line x1="315" y1="464" x2="275" y2="458" stroke="#1a2030" strokeWidth="3" strokeLinecap="round"/>
          {/* Headlight LED strip */}
          <rect x="148" y="480" width="54" height="6" rx="2" fill="#99bbee" opacity="0.7"/>
          <rect x="152" y="481" width="46" height="3.5" rx="1.5" fill="#bbddff" opacity="0.95"/>
        </g>
        {/* Headlight glow pools */}
        <ellipse cx="150" cy="488" rx="90" ry="28" fill="#88aadd" opacity="0.14" filter="url(#bgGlow)"/>
        <ellipse cx="130" cy="510" rx="220" ry="90" fill="#5580aa" opacity="0.07" filter="url(#bgGlow)"/>

        {/* === TIRE / RIM STACKS (right, blurred) === */}
        <g filter="url(#bgBlurTire)" opacity="0.68">
          {/* Stack A — tall, furthest right */}
          {([0,1,2,3,4,5,6] as number[]).map(i=>(
            <g key={i}>
              <ellipse cx="1090" cy={575-i*30} rx="52" ry="18" fill="#0b0e14" stroke="#1a2028" strokeWidth="2.5"/>
              <ellipse cx="1090" cy={575-i*30} rx="34" ry="11" fill="#07090f"/>
              <ellipse cx="1090" cy={575-i*30} rx="18" ry="6" fill="#090c16"/>
            </g>
          ))}
          {/* Stack B — medium */}
          {([0,1,2,3,4] as number[]).map(i=>(
            <g key={i}>
              <ellipse cx="1170" cy={582-i*28} rx="46" ry="16" fill="#0a0d12" stroke="#161e26" strokeWidth="2"/>
              <ellipse cx="1170" cy={582-i*28} rx="30" ry="10" fill="#06080c"/>
              <ellipse cx="1170" cy={582-i*28} rx="16" ry="5.5" fill="#08090e"/>
            </g>
          ))}
          {/* Stack C — partial far right */}
          {([0,1,2] as number[]).map(i=>(
            <g key={i}>
              <ellipse cx="1238" cy={590-i*26} rx="42" ry="14" fill="#090c10" stroke="#141c22" strokeWidth="2"/>
              <ellipse cx="1238" cy={590-i*26} rx="27" ry="9" fill="#060809"/>
            </g>
          ))}
          {/* Trolley / floor stand */}
          <rect x="1048" y="578" width="170" height="14" rx="2" fill="#131820"/>
          <rect x="1064" y="592" width="9" height="32" fill="#0f1420"/>
          <rect x="1193" y="592" width="9" height="32" fill="#0f1420"/>
          <rect x="1048" y="618" width="170" height="7" rx="1" fill="#0b0e14"/>
          <rect x="1048" y="624" width="170" height="3" rx="1" fill="#080b10" opacity="0.7"/>
          {/* Workshop lamp post */}
          <rect x="1194" y="180" width="14" height="410" fill="#181e28"/>
          <rect x="1196" y="180" width="5" height="410" fill="#1e2434" opacity="0.4"/>
          {/* Lamp head */}
          <path d="M1178,175 L1222,175 L1228,195 L1172,195 Z" fill="#1c2230"/>
          <rect x="1182" y="178" width="36" height="13" rx="2" fill="#ddbb77" opacity="0.85"/>
          <ellipse cx="1200" cy="188" rx="18" ry="5" fill="#ffdd88" opacity="0.9"/>
          {/* Lamp arm */}
          <line x1="1200" y1="175" x2="1200" y2="165" stroke="#1c2230" strokeWidth="6" strokeLinecap="round"/>
          <line x1="1180" y1="165" x2="1218" y2="165" stroke="#1c2230" strokeWidth="5" strokeLinecap="round"/>
          <line x1="1180" y1="160" x2="1180" y2="175" stroke="#1c2230" strokeWidth="4"/>
        </g>
        {/* Warm lamp ambient glow */}
        <ellipse cx="1200" cy="250" rx="180" ry="200" fill="#cc9933" opacity="0.16" filter="url(#bgGlow)"/>
        <ellipse cx="1200" cy="195" rx="60" ry="40" fill="#ffdd77" opacity="0.12" filter="url(#bgGlowSoft)"/>

        {/* === AMBIENT LIGHT POOLS === */}
        {/* Headlight ambient (left, cool) */}
        <rect width="1280" height="720" fill="url(#bgHeadlight)"/>
        {/* Lamp ambient (right, warm) */}
        <rect width="1280" height="720" fill="url(#bgLampWarm)"/>
        {/* Overhead center spot */}
        <rect width="1280" height="720" fill="url(#bgCenterSpot)"/>

        {/* === FLOOR === */}
        <rect x="0" y="555" width="1280" height="165" fill="url(#bgFloorGrad)"/>
        {/* Tile checker */}
        <rect x="0" y="555" width="1280" height="165" fill="url(#bgFloorTile)" opacity="0.55"/>
        {/* Tile seam lines vertical */}
        {([0,160,320,480,640,800,960,1120,1280] as number[]).map((x,i)=>(
          <line key={i} x1={x} y1="555" x2={x} y2="720" stroke="#181c28" strokeWidth="1.5" opacity="0.7"/>
        ))}
        {/* Floor seam horizontal */}
        <line x1="0" y1="625" x2="1280" y2="625" stroke="#1a2030" strokeWidth="2" opacity="0.6"/>
        {/* Floor reflection from overhead lights */}
        <rect x="0" y="555" width="1280" height="80" fill="url(#bgFloorRefl)" opacity="0.4"/>
        {/* Headlight reflection pool on floor */}
        <ellipse cx="280" cy="590" rx="220" ry="35" fill="#6688aa" opacity="0.06" filter="url(#bgGlowSoft)"/>
        {/* Lamp reflection pool on floor */}
        <ellipse cx="1100" cy="590" rx="180" ry="28" fill="#aa8833" opacity="0.07" filter="url(#bgGlowSoft)"/>
        {/* Track lane dashes on floor */}
        {([80,240,400,560,720,880,1040,1200] as number[]).map((x,i)=>(
          <rect key={i} x={x} y="648" width="100" height="5" rx="1.5" fill="#20242e" opacity="0.65"/>
        ))}
        {/* Double yellow pit lane center lines */}
        <rect x="0" y="666" width="1280" height="3" fill="#2c2a14" opacity="0.5"/>
        <rect x="0" y="672" width="1280" height="3" fill="#2c2a14" opacity="0.5"/>
        {/* Tire marks (burned rubber) */}
        <path d="M240,580 C340,572 460,576 560,562" stroke="#070910" strokeWidth="14" fill="none" opacity="0.55" strokeLinecap="round"/>
        <path d="M258,580 C358,572 478,576 578,562" stroke="#070910" strokeWidth="9" fill="none" opacity="0.35" strokeLinecap="round"/>
        <path d="M680,590 C750,578 840,582 930,568" stroke="#060809" strokeWidth="10" fill="none" opacity="0.4" strokeLinecap="round"/>
        {/* Wall–floor baseboard */}
        <rect x="0" y="552" width="1280" height="4" fill="#22283a" opacity="0.8"/>
        <rect x="0" y="552" width="1280" height="1.5" fill="#2e3650" opacity="0.5"/>

        {/* === VIGNETTE / DEPTH OVERLAY === */}
        <rect width="1280" height="720" fill="url(#bgVignette)"/>
        {/* Extra corner darken */}
        <polygon points="0,0 320,0 0,260" fill="#03040808" opacity="0.3"/>
        <polygon points="1280,0 960,0 1280,260" fill="#03040808" opacity="0.3"/>

        {/* === RED BOTTOM ACCENT === */}
        <rect x="160" y="717" width="960" height="3" rx="1" fill={C.red} opacity="0.55" filter="url(#bgBlurLine)"/>
        <rect x="200" y="718" width="880" height="1.5" rx="1" fill={C.redHot} opacity="0.7"/>
      </svg>

      {/* ── LEFT PANEL — tachometer ───────────────────────────────── */}
      <div className="absolute left-0 top-0 bottom-0 overflow-hidden" style={{ width: 110, background: `linear-gradient(90deg,${C.bg} 0%,${C.panel} 100%)`, borderRight: `1px solid ${C.border}` }}>
        {/* Tachometer arc */}
        <svg className="absolute" style={{ top: 30, left: -10, opacity: .18 }} width="130" height="130" viewBox="0 0 130 130">
          <circle cx="65" cy="65" r="55" fill="none" stroke={C.silver} strokeWidth="2" strokeDasharray="250 100"/>
          <circle cx="65" cy="65" r="44" fill="none" stroke={C.red} strokeWidth="1" strokeDasharray="190 100"/>
          {[0,1,2,3,4,5,6,7,8].map(i=>{
            const a=-150+i*37.5, r=a*Math.PI/180;
            return <line key={i} x1={65+48*Math.cos(r)} y1={65+48*Math.sin(r)} x2={65+55*Math.cos(r)} y2={65+55*Math.sin(r)} stroke={i>=7?C.red:C.silver} strokeWidth={i%2===0?2:1}/>;
          })}
          <line x1="65" y1="65" x2={65+38*Math.cos(-110*Math.PI/180)} y2={65+38*Math.sin(-110*Math.PI/180)} stroke={C.red} strokeWidth="1.5" strokeLinecap="round" style={{animation:"revNeedle 4s ease-in-out infinite"}}/>
          <circle cx="65" cy="65" r="5" fill={C.panelMid} stroke={C.borderLit} strokeWidth="1"/>
        </svg>
        {/* RPM label */}
        <div className="absolute" style={{ top: 125, left: 0, right: 0, textAlign: "center", color: C.textDim, fontSize: 7, letterSpacing: "0.3em" }}>×1000 RPM</div>
        {/* Vertical panel seams */}
        {[0,1,2,3,4,5,6,7,8,9,10,11].map(i=>(
          <div key={i} className="absolute left-0 right-0" style={{ top: 170+i*38, height: i%3===0?2:1, background: i%3===0?C.panelMid:C.border }}/>
        ))}
        {/* Bolt */}
        {[[14,160],[90,160],[14,550],[90,550]].map(([x,y],i)=>(
          <div key={i} className="absolute" style={{ left: x, top: y, width: 7, height: 7, borderRadius: "50%", background: BRUSHED(), border: `1px solid ${C.borderLit}`, boxShadow:"inset 0 1px 0 rgba(255,255,255,.1)" }}/>
        ))}
        {/* Status LEDs */}
        <div className="absolute bottom-16 left-0 right-0 flex flex-col items-center gap-2.5">
          {[C.red, "#e06018", "#22cc44"].map((c,i)=>(
            <div key={i} style={{ width:6,height:6,borderRadius:"50%",background:c,boxShadow:`0 0 7px ${c}`,animation:`ledOn ${1.8+i*.6}s ease-in-out infinite`}}/>
          ))}
        </div>
        {/* Red accent stripe at top */}
        <div style={{ position:"absolute",top:0,left:0,right:0,height:3,background:`linear-gradient(90deg,transparent,${C.red},transparent)`,opacity:.6 }}/>
      </div>

      {/* ── RIGHT PANEL — timing board ───────────────────────────── */}
      <div className="absolute right-0 top-0 bottom-0 overflow-hidden" style={{ width: 110, background:`linear-gradient(270deg,${C.bg} 0%,${C.panel} 100%)`, borderLeft:`1px solid ${C.border}` }}>
        {/* Vertical seams */}
        {[0,1,2,3,4,5,6,7,8,9,10,11].map(i=>(
          <div key={i} className="absolute left-0 right-0" style={{ top:170+i*38,height:i%3===0?2:1,background:i%3===0?C.panelMid:C.border }}/>
        ))}
        {[[14,160],[90,160],[14,550],[90,550]].map(([x,y],i)=>(
          <div key={i} className="absolute" style={{ left:x,top:y,width:7,height:7,borderRadius:"50%",background:BRUSHED(),border:`1px solid ${C.borderLit}`,boxShadow:"inset 0 1px 0 rgba(255,255,255,.1)"}}/>
        ))}
        {/* Lap timing display mock */}
        <div className="absolute" style={{ top:30,left:8,right:8 }}>
          <div style={{background:C.panelMid,border:`1px solid ${C.border}`,padding:"8px 10px"}}>
            <div style={{color:C.textDim,fontSize:7,letterSpacing:"0.3em",marginBottom:4}}>LAP TIME</div>
            <div style={{color:C.chrome,fontSize:13,fontWeight:700,fontFamily:"monospace",letterSpacing:"0.1em",animation:"speedPulse 2.5s ease-in-out infinite"}}>1:24.338</div>
            <div style={{marginTop:4,height:1,background:`linear-gradient(90deg,${C.blue},transparent)`}}/>
            <div style={{color:C.textDim,fontSize:7,marginTop:4}}>BEST LAP</div>
            <div style={{color:"#22cc44",fontSize:11,fontWeight:700,fontFamily:"monospace"}}>1:22.105</div>
          </div>
        </div>
        {/* Speed gauge lines */}
        <svg className="absolute" style={{top:140,left:5,opacity:.14}} width="100" height="100" viewBox="0 0 100 100">
          {[0,1,2,3,4,5,6,7].map(i=>{
            const a=-140+i*40, r2=a*Math.PI/180;
            return <line key={i} x1={50+35*Math.cos(r2)} y1={50+35*Math.sin(r2)} x2={50+44*Math.cos(r2)} y2={50+44*Math.sin(r2)} stroke={i>=6?C.orange:C.silver} strokeWidth={i%2===0?2:1}/>;
          })}
          <circle cx="50" cy="50" r="40" fill="none" stroke={C.silver} strokeWidth="1.5" strokeDasharray="180 90"/>
        </svg>
        <div className="absolute" style={{top:225,left:0,right:0,textAlign:"center",color:C.textDim,fontSize:7,letterSpacing:"0.25em"}}>KM/H</div>
        {/* Status LEDs */}
        <div className="absolute bottom-16 left-0 right-0 flex flex-col items-center gap-2.5">
          {[C.blue,C.orange,C.chrome].map((c,i)=>(
            <div key={i} style={{width:6,height:6,borderRadius:"50%",background:c,boxShadow:`0 0 7px ${c}`,animation:`ledOn ${2.1+i*.5}s ease-in-out infinite`}}/>
          ))}
        </div>
        <div style={{position:"absolute",top:0,left:0,right:0,height:3,background:`linear-gradient(90deg,transparent,${C.blue},transparent)`,opacity:.5}}/>
      </div>

      {/* ── TELEMETRY HUD — top right ─────────────────────────────── */}
      <div className="absolute z-30" style={{ top:16,right:128,minWidth:210 }}>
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
      <div className="relative z-10 flex flex-col items-center gap-4" style={{marginLeft:110,marginRight:110}}>

        {/* Series badge */}
        <div style={{marginTop:18,display:"flex",alignItems:"center",gap:12}}>
          <div style={{height:1,width:55,background:`linear-gradient(90deg,transparent,${C.textDim})`}}/>
          <span style={{color:C.textDim,fontSize:8,letterSpacing:"0.45em"}}>FUTURISTIC RACING CHAMPIONSHIP</span>
          <div style={{height:1,width:55,background:`linear-gradient(90deg,${C.textDim},transparent)`}}/>
        </div>

        {/* ── TITLE ─────────────────────────────────────────────── */}
        <div style={{position:"relative",textAlign:"center",paddingBottom:4}}>
          {/* Depth shadow copies */}
          {[8,5,2].map((offset,i)=>(
            <h1 key={i} style={{
              position:"absolute",top:offset,left:offset,
              fontSize:"clamp(52px,7.5vw,84px)",fontWeight:900,fontFamily:"monospace",letterSpacing:"0.06em",
              color:i===0?"#06070a":i===1?"#0f1218":"#181e26",
              userSelect:"none",
            }}>HYPER DRIVE</h1>
          ))}
          {/* Chrome title */}
          <h1 ref={titleRef} style={{
            position:"relative",
            fontSize:"clamp(52px,7.5vw,84px)",fontWeight:900,fontFamily:"monospace",letterSpacing:"0.06em",
            background:`linear-gradient(180deg, ${C.chromeBrt} 0%, ${C.chrome} 28%, ${C.silver} 52%, ${C.chromeBrt} 76%, #889098 100%)`,
            WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",
            backgroundClip:"text",
            userSelect:"none",
            filter:"drop-shadow(0 2px 8px rgba(0,0,0,.8))",
          }}>HYPER DRIVE</h1>
          {/* Red racing stripe underline */}
          <div style={{height:3,background:C.red,boxShadow:`0 0 12px ${C.red}`,marginTop:2}}/>
          <div style={{height:1,background:`linear-gradient(90deg,transparent,${C.redHot}88,transparent)`,marginTop:2}}/>
        </div>

        {/* ── CIRCUIT SELECTOR ──────────────────────────────────── */}
        <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:10,width:"100%",maxWidth:680}}>
          {/* Label */}
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{height:1,width:32,background:C.borderLit}}/>
            <span style={{color:C.textMid,fontSize:8,letterSpacing:"0.38em"}}>SELECT CIRCUIT</span>
            <div style={{height:1,width:32,background:C.borderLit}}/>
          </div>

          {/* Cards */}
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:14,width:"100%",padding:"0 8px"}}>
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
                    boxShadow:isSelected ? `0 0 18px ${theme.glow},0 8px 28px #00000099,inset 0 1px 0 rgba(255,255,255,.1)` : `0 4px 18px #00000077,inset 0 1px 0 rgba(255,255,255,.06)`,
                    overflow:"hidden",
                  }}>
                    {/* Top selection indicator */}
                    {isSelected && <div style={{height:2,background:theme.accent,boxShadow:`0 0 8px ${theme.accent}`}}/>}

                    {/* Track environment preview */}
                    <div style={{height:88,background:"#05060a",overflow:"hidden",position:"relative"}}>
                      <Svg/>
                      {/* Vignette */}
                      <div style={{position:"absolute",inset:0,background:"linear-gradient(180deg,transparent 55%,#1a1e24 100%)"}}/>
                      {/* Corner brackets */}
                      {[[4,4,"top","left"],[4,4,"top","right"],[4,4,"bottom","left"],[4,4,"bottom","right"]].map(([t,l,vy,hx],bi)=>(
                        <div key={bi} style={{
                          position:"absolute",
                          [vy]:t, [hx]:l,
                          width:9,height:9,
                          borderTop:vy==="top"?`1.5px solid ${theme.accent}`:"none",
                          borderBottom:vy==="bottom"?`1.5px solid ${theme.accent}`:"none",
                          borderLeft:hx==="left"?`1.5px solid ${theme.accent}`:"none",
                          borderRight:hx==="right"?`1.5px solid ${theme.accent}`:"none",
                          opacity:.7,
                        }}/>
                      ))}
                      {/* Circuit label */}
                      <div style={{position:"absolute",bottom:5,left:0,right:0,display:"flex",justifyContent:"center"}}>
                        <span style={{color:theme.accent,fontSize:8,letterSpacing:"0.22em",background:"rgba(0,0,0,.75)",padding:"1px 7px",fontFamily:"monospace"}}>{theme.label}</span>
                      </div>
                    </div>

                    {/* Info */}
                    <div style={{padding:"8px 10px",background:"linear-gradient(180deg,#0f1214 0%,#0a0c0f 100%)"}}>
                      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:3}}>
                        <span style={{color:isSelected?theme.accent:C.text,fontSize:11,fontWeight:700,letterSpacing:"0.14em"}}>{map.name}</span>
                        {isSelected && <div style={{width:5,height:5,background:theme.accent,boxShadow:`0 0 5px ${theme.accent}`,transform:"rotate(45deg)"}}/>}
                      </div>
                      <p style={{color:C.textMid,fontSize:9,lineHeight:1.45,marginBottom:7}}>{map.description}</p>
                      {/* Difficulty */}
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        <div style={{flex:1,height:3,background:C.panelMid,position:"relative",overflow:"hidden"}}>
                          <div style={{
                            position:"absolute",left:0,top:0,bottom:0,
                            width:map.difficulty==="Easy"?"33%":map.difficulty==="Medium"?"66%":"100%",
                            background:diff.track,
                            boxShadow:`0 0 5px ${diff.track}88`,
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

        {/* ── BUTTONS ───────────────────────────────────────────── */}
        <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:10,width:"100%",maxWidth:420}}>

          {/* START RACE — ignition */}
          <button
            className="start-btn relative w-full"
            onClick={()=>onStart(selectedMap)}
            style={{
              background:`linear-gradient(180deg,${C.redHot} 0%,${C.red} 45%,#a01808 100%)`,
              border:`1px solid ${C.red}`,
              padding:"13px 28px",
              color:"#fff",
              fontFamily:"monospace",
              fontWeight:900,
              fontSize:16,
              letterSpacing:"0.28em",
              cursor:"pointer",
              clipPath:"polygon(14px 0%,100% 0%,calc(100% - 14px) 100%,0% 100%)",
              animation:"ignPulse 2.5s ease-in-out infinite",
              textShadow:"0 1px 4px rgba(0,0,0,.6)",
              position:"relative",
            }}
          >
            <div style={{position:"absolute",top:0,left:"14px",right:"14px",height:2,background:"rgba(255,255,255,.3)",pointerEvents:"none"}}/>
            <div style={{position:"absolute",bottom:0,left:"14px",right:"14px",height:3,background:"rgba(0,0,0,.45)",pointerEvents:"none"}}/>
            <span style={{marginRight:10,fontSize:12,verticalAlign:"middle"}}>▶</span>
            START RACE
          </button>

          {/* Secondary buttons */}
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,width:"100%"}}>
            {[
              {label:"GARAGE",    color:C.orange, icon:"⬡", fn:onGarage},
              {label:"MULTI",     color:C.blue,   icon:"⊕", fn:onMultiplayer},
              {label:"RECORDS",   color:C.silver, icon:"◈", fn:onLeaderboard},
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

        {/* ── CONTROLS ──────────────────────────────────────────── */}
        <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:6,marginBottom:20}}>
          <span style={{color:C.textDim,fontSize:8,letterSpacing:"0.35em"}}>CONTROLS</span>
          {/* Carbon platform */}
          <div style={{
            padding:"10px 16px 12px",
            backgroundImage:CF,
            border:`1px solid ${C.border}`,
            boxShadow:`0 -2px 12px rgba(0,0,0,.6),inset 0 -3px 0 rgba(0,0,0,.6)`,
            position:"relative",
          }}>
            {/* Red underglow */}
            <div style={{position:"absolute",bottom:0,left:"15%",right:"15%",height:1,background:`linear-gradient(90deg,transparent,${C.red}55,transparent)`}}/>
            <div style={{display:"flex",justifyContent:"center",marginBottom:6}}>
              <KeyCap label="W"/>
            </div>
            <div style={{display:"flex",gap:6}}>
              <KeyCap label="A"/><KeyCap label="S"/><KeyCap label="D"/>
            </div>
            <div style={{display:"flex",justifyContent:"center",marginTop:6}}>
              <span style={{color:C.textDim,fontSize:7,letterSpacing:"0.22em"}}>SHIFT = BOOST</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
