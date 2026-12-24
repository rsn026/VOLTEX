import type { CSSProperties } from "react";
import { dismissToast, holdToast, releaseToast, useToasts, type ToastKind } from "@/lib/toast";
import { IconClose, IconError, IconInfo, IconSuccess, IconWarning } from "@/lib/icons";

const KINDS: Record<ToastKind, { Icon: typeof IconInfo; tone: string }> = {
  success: { Icon: IconSuccess, tone: "var(--vx-ok)" },
  error: { Icon: IconError, tone: "var(--vx-bad)" },
  warning: { Icon: IconWarning, tone: "var(--vx-warn)" },
  info: { Icon: IconInfo, tone: "var(--vx-cyan)" },
};

/**
 * The race placements sit in the free part of the HUD and never take pointer
 * input; `menu` can be hovered to hold and closed by hand.
 */
export default function ToastViewport({ place }: { place: "menu" | "race" | "race-touch" | "race-end" }) {
  const toasts = useToasts();
  return (
    <div className="vx-toasts" data-place={place} aria-live="polite">
      {toasts.map((t) => {
        const { Icon, tone } = KINDS[t.kind];
        return (
          <div
            key={t.id}
            role={t.kind === "error" ? "alert" : "status"}
            data-testid={`toast-${t.kind}`}
            data-leaving={t.leaving}
            className="vx-panel vx-toast flex items-start gap-3 py-3 pl-4 pr-2"
            style={{ "--tone": tone } as CSSProperties}
            onMouseEnter={() => holdToast(t.id)}
            onMouseLeave={() => releaseToast(t.id)}
          >
            <span key={t.repeats} className="mt-px" style={t.repeats > 0 ? { animation: "vxBump .3s ease" } : undefined}>
              <Icon size={20} color={tone} />
            </span>
            <div className="min-w-0 flex-1 pr-2">
              <p className="text-[17px] font-bold leading-snug text-ink">{t.title}</p>
              {t.detail && <p className="text-[15px] leading-snug text-ink-2">{t.detail}</p>}
            </div>
            {place === "menu" && (
              <button
                type="button"
                aria-label="Dismiss"
                onClick={() => dismissToast(t.id)}
                className="grid h-7 w-7 shrink-0 place-items-center text-ink-3 transition-colors hover:text-ink"
              >
                <IconClose size={16} />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
