import type { ButtonHTMLAttributes, CSSProperties, HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

/* VOLTEX building blocks. The look lives in index.css (`vx-*`). */

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "listening";
  size?: "sm" | "md" | "lg";
}

export function Button({ variant = "secondary", size = "md", className, type = "button", ...props }: ButtonProps) {
  return <button type={type} data-variant={variant} data-size={size} className={cn("vx-btn", className)} {...props} />;
}

export function Panel({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("vx-panel", className)} {...props} />;
}

export function SectionHead({ title, note, action }: { title: string; note?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex min-h-8 items-center justify-between gap-4">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h2 className="vx-heading text-[17px]">{title}</h2>
        {note && <span className="vx-label">{note}</span>}
      </div>
      {action}
    </div>
  );
}

export function Tag({ color, children, className }: { color?: string; children: ReactNode; className?: string }) {
  return (
    <span className={cn("vx-tag", className)} style={color ? ({ "--tag": color } as CSSProperties) : undefined}>
      {children}
    </span>
  );
}

/** Slanted tick meter: upgrade levels, nitro, championship progress. */
export function Segments({ on, total, color, className }: { on: number; total: number; color?: string; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("flex h-2 gap-[3px]", className)}
      style={color ? ({ "--seg": color } as CSSProperties) : undefined}
    >
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="vx-seg" data-on={i < on} />
      ))}
    </div>
  );
}

export function StatBar({ value, max, color }: { value: number; max: number; color: string }) {
  return (
    <div className="vx-bar" aria-hidden>
      <i style={{ background: color, transform: `scaleX(${Math.min(1, value / max)})` }} />
    </div>
  );
}

export function Dot({ color }: { color: string }) {
  return <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color }} />;
}

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return (
    <Panel className="flex flex-col items-center gap-3 px-6 py-14 text-center">
      <span className="text-cy">{icon}</span>
      <h2 className="vx-heading text-xl">{title}</h2>
      <p className="max-w-sm text-ink-2">{text}</p>
      {action && <div className="mt-2">{action}</div>}
    </Panel>
  );
}
