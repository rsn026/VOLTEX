export function AnimatedNeonBackground() {
  return (
    <>
      <style>{`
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
    </>
  );
}
