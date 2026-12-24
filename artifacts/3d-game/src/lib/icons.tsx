import type { CSSProperties } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  Info,
  Keyboard,
  Lock,
  LogIn,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Smartphone,
  TriangleAlert,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";

export interface IconProps {
  size?: number;
  color?: string;
  glow?: string;
  strokeWidth?: number;
  style?: CSSProperties;
  className?: string;
}

function base(size: number, color: string, glow: string | undefined, sw: number, style: CSSProperties | undefined, className: string | undefined) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: color,
    strokeWidth: sw,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    style: {
      filter: glow ? `drop-shadow(0 0 4px ${glow})` : undefined,
      flexShrink: 0,
      ...style,
    },
    className,
    "aria-hidden": true,
  };
}

export function IconTrophy({ size = 18, color = "currentColor", glow, strokeWidth = 1.7, style, className }: IconProps) {
  return (
    <svg {...base(size, color, glow, strokeWidth, style, className)}>
      <path d="M7 4h10v4a5 5 0 0 1-10 0V4z" />
      <path d="M7 6H4v2a3 3 0 0 0 3 3" />
      <path d="M17 6h3v2a3 3 0 0 1-3 3" />
      <path d="M10 14h4v3h-4z" />
      <path d="M8 21h8" />
      <path d="M12 17v4" />
    </svg>
  );
}

export function IconFlag({ size = 18, color = "currentColor", glow, strokeWidth = 1.7, style, className }: IconProps) {
  return (
    <svg {...base(size, color, glow, strokeWidth, style, className)}>
      <path d="M5 21V3" />
      <path d="M5 4h13l-2 4 2 4H5" />
      <path d="M7 6h2v2H7zM11 8h2v2h-2zM15 6h1.5" opacity="0.7" />
    </svg>
  );
}

export function IconWrench({ size = 18, color = "currentColor", glow, strokeWidth = 1.7, style, className }: IconProps) {
  return (
    <svg {...base(size, color, glow, strokeWidth, style, className)}>
      <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4l-6 6 2 2 6-6a4 4 0 0 0 5.4-5.4l-2.3 2.3-2-2 2.3-2.3z" />
    </svg>
  );
}

export function IconShop({ size = 18, color = "currentColor", glow, strokeWidth = 1.7, style, className }: IconProps) {
  return (
    <svg {...base(size, color, glow, strokeWidth, style, className)}>
      <path d="M3 7h18l-1.5 4H4.5L3 7z" />
      <path d="M5 11v9h14v-9" />
      <path d="M9 15h6" />
      <path d="M3 7l2-3h14l2 3" />
    </svg>
  );
}

export function IconNetwork({ size = 18, color = "currentColor", glow, strokeWidth = 1.7, style, className }: IconProps) {
  return (
    <svg {...base(size, color, glow, strokeWidth, style, className)}>
      <circle cx="12" cy="5" r="2" />
      <circle cx="5" cy="18" r="2" />
      <circle cx="19" cy="18" r="2" />
      <path d="M12 7v4M12 11l-5.5 5.2M12 11l5.5 5.2" />
    </svg>
  );
}

export function IconMedal({ size = 18, color = "currentColor", glow, strokeWidth = 1.7, style, className }: IconProps) {
  return (
    <svg {...base(size, color, glow, strokeWidth, style, className)}>
      <path d="M8 3l2 5M16 3l-2 5" />
      <circle cx="12" cy="14" r="6" />
      <path d="M12 11l1.2 2.5 2.8.4-2 1.9.5 2.7-2.5-1.3-2.5 1.3.5-2.7-2-1.9 2.8-.4z" />
    </svg>
  );
}

export function IconArrowLeft({ size = 14, color = "currentColor", glow, strokeWidth = 2, style, className }: IconProps) {
  return (
    <svg {...base(size, color, glow, strokeWidth, style, className)}>
      <path d="M15 5l-7 7 7 7" />
      <path d="M8 12h12" />
    </svg>
  );
}

export function IconPlay({ size = 14, color = "currentColor", glow, strokeWidth = 1.7, style, className }: IconProps) {
  return (
    <svg {...base(size, color, glow, strokeWidth, style, className)}>
      <path d="M7 4l13 8-13 8z" fill={color} fillOpacity="0.15" />
    </svg>
  );
}

export function IconRestart({ size = 14, color = "currentColor", glow, strokeWidth = 1.8, style, className }: IconProps) {
  return (
    <svg {...base(size, color, glow, strokeWidth, style, className)}>
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v5h5" />
    </svg>
  );
}

export function IconHome({ size = 14, color = "currentColor", glow, strokeWidth = 1.7, style, className }: IconProps) {
  return (
    <svg {...base(size, color, glow, strokeWidth, style, className)}>
      <path d="M3 11l9-8 9 8" />
      <path d="M5 10v10h14V10" />
      <path d="M10 20v-6h4v6" />
    </svg>
  );
}

export function IconPause({ size = 18, color = "currentColor", glow, strokeWidth = 2, style, className }: IconProps) {
  return (
    <svg {...base(size, color, glow, strokeWidth, style, className)}>
      <path d="M8 5v14M16 5v14" />
    </svg>
  );
}

/* Racing icons drawn for VOLTEX, on the same 24px grid and stroke as Lucide. */

export function IconGarage({ size = 18, color = "currentColor", glow, strokeWidth = 1.7, style, className }: IconProps) {
  return (
    <svg {...base(size, color, glow, strokeWidth, style, className)}>
      <path d="M3 20V9.5L12 4l9 5.5V20" />
      <path d="M7 20v-4.5l1.6-3.7h6.8l1.6 3.7V20" />
      <path d="M7 15.5h10" />
      <path d="M9.5 18h.01M14.5 18h.01" />
    </svg>
  );
}

export function IconPodium({ size = 18, color = "currentColor", glow, strokeWidth = 1.7, style, className }: IconProps) {
  return (
    <svg {...base(size, color, glow, strokeWidth, style, className)}>
      <path d="M9 20V10h6v10" />
      <path d="M3 20v-6h6M15 20v-4h6v4" />
      <path d="M2 20h20" />
      <path d="M10.8 4.4L12 3.5V7" />
    </svg>
  );
}

export function IconCredits({ size = 18, color = "currentColor", glow, strokeWidth = 1.7, style, className }: IconProps) {
  return (
    <svg {...base(size, color, glow, strokeWidth, style, className)}>
      <path d="M12 2.5l8 4.7v9.6l-8 4.7-8-4.7V7.2z" />
      <path d="M13.2 7.5l-4 5h3l-1.4 4 4-5h-3z" />
    </svg>
  );
}

/* Interface icons come from Lucide, wrapped to share the props above. */
function fromLucide(Icon: LucideIcon) {
  return function VoltexIcon({ size = 18, color = "currentColor", glow, strokeWidth = 1.7, style, className }: IconProps) {
    return (
      <Icon
        aria-hidden
        size={size}
        color={color}
        strokeWidth={strokeWidth}
        className={className}
        style={{ filter: glow ? `drop-shadow(0 0 4px ${glow})` : undefined, flexShrink: 0, ...style }}
      />
    );
  };
}

export const IconGear = fromLucide(Settings);
export const IconCheck = fromLucide(Check);
export const IconLock = fromLucide(Lock);
export const IconClose = fromLucide(X);
export const IconSuccess = fromLucide(CircleCheck);
export const IconError = fromLucide(CircleAlert);
export const IconWarning = fromLucide(TriangleAlert);
export const IconInfo = fromLucide(Info);
export const IconBoost = fromLucide(Zap);
export const IconSoundOn = fromLucide(Volume2);
export const IconSoundOff = fromLucide(VolumeX);
export const IconKeyboard = fromLucide(Keyboard);
export const IconPhone = fromLucide(Smartphone);
export const IconUsers = fromLucide(Users);
export const IconSignIn = fromLucide(LogIn);
export const IconSignOut = fromLucide(LogOut);
export const IconCollapse = fromLucide(PanelLeftClose);
export const IconExpand = fromLucide(PanelLeftOpen);
export const IconLeft = fromLucide(ChevronLeft);
export const IconRight = fromLucide(ChevronRight);
export const IconUp = fromLucide(ChevronUp);
