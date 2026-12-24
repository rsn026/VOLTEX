import { useId, type CSSProperties } from "react";
import type { CarDef } from "@/lib/carDefs";

const INK = "#080410";

function Wheel({ cx, glow }: { cx: number; glow: string }) {
  return (
    <g>
      <circle cx={cx} cy="670" r="46" fill="#0b0c16" stroke={INK} strokeWidth="2.5" />
      <circle cx={cx} cy="670" r="36" fill="#1a1d2e" stroke={glow} strokeWidth="2" strokeOpacity="0.8" />
      {[0, 60, 120].map((a) => (
        <line key={a} x1={cx} y1="642" x2={cx} y2="698" stroke="#525b75" strokeWidth="5" transform={`rotate(${a} ${cx} 670)`} />
      ))}
      <circle cx={cx} cy="670" r="10" fill="#8d97ad" />
      <circle cx={cx} cy="670" r="4" fill="#30364a" />
    </g>
  );
}

/**
 * The foreground car from the menu backdrop, repainted in a garage car's own
 * livery: dark bodywork with lit edges, matching how it looks on track.
 */
export function CarArt({ car, className, style }: { car: CarDef; className?: string; style?: CSSProperties }) {
  const groundId = useId();
  const glow = car.glowColor;
  const mix = (pct: number) => `color-mix(in srgb, ${glow} ${pct}%, ${car.bodyColor})`;
  const edge = { stroke: glow, strokeWidth: 2.5, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="150 545 460 185" className={className} style={style} role="img" aria-label={car.name}>
      <defs>
        <radialGradient id={groundId}>
          <stop offset="0%" stopColor={glow} stopOpacity="0.5" />
          <stop offset="100%" stopColor={glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="378" cy="712" rx="222" ry="17" fill={`url(#${groundId})`} />

      {/* Spoiler */}
      <rect x="194" y="584" width="9" height="62" style={{ fill: mix(20) }} />
      <rect x="172" y="574" width="56" height="11" rx="2" style={{ fill: mix(38) }} {...edge} strokeWidth="2" />

      {/* Greenhouse and glass */}
      <ellipse cx="464" cy="594" rx="100" ry="27" style={{ fill: mix(26) }} {...edge} />
      <ellipse cx="464" cy="593" rx="86" ry="19" fill="#93b4e8" opacity="0.5" />
      <ellipse cx="450" cy="587" rx="52" ry="8" fill="#f4f6fc" opacity="0.28" />

      {/* Body */}
      <polygon
        points="548,670 576,648 570,624 550,608 526,598 468,594 408,595 370,604 330,618 298,632 244,648 198,660 182,670"
        style={{ fill: mix(24) }}
        {...edge}
      />
      <polygon points="548,670 182,670 198,658 246,650 312,638 384,628 462,622 528,626 548,642" fill={INK} opacity="0.42" />
      <polygon points="526,598 468,594 408,595 374,604 412,601 470,600 530,604" fill="#f4f6fc" opacity="0.32" />
      <path d="M262 645 L384 624 L462 618 L546 622" fill="none" stroke={glow} strokeWidth="3" strokeLinecap="round" />
      <polygon points="548,670 576,648 582,670" style={{ fill: mix(45) }} />
      <rect x="548" y="661" width="38" height="6" rx="1" fill={glow} />
      {[616, 624].map((y) => (
        <rect key={y} x="488" y={y + 8} width="22" height="4" rx="1" fill={INK} />
      ))}

      <Wheel cx={498} glow={glow} />
      <Wheel cx={258} glow={glow} />

      {/* Lights */}
      <ellipse cx="562" cy="638" rx="13" ry="7" fill="#f4f6fc" />
      <rect x="182" y="640" width="10" height="20" rx="2" fill="#ff4438" />
    </svg>
  );
}
