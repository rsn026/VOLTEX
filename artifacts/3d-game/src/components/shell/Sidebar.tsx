import { useState, type ReactElement } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { IconCollapse, IconExpand } from "@/lib/icons";
import { NAV_GROUPS, type NavTarget } from "./nav";

export function Hint({ label, show, side = "right", children }: { label: string; show: boolean; side?: "right" | "bottom"; children: ReactElement }) {
  // Always controlled, so toggling `show` never switches Tooltip modes.
  const [open, setOpen] = useState(false);
  return (
    <Tooltip open={show && open} onOpenChange={setOpen}>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent
        side={side}
        sideOffset={8}
        className="rounded-sm border border-cy/45 bg-surface text-[15px] font-semibold text-ink"
      >
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

interface SidebarProps {
  active: NavTarget;
  collapsed: boolean;
  canExpand: boolean;
  onToggle: () => void;
  onNavigate: (target: NavTarget) => void;
}

export function Sidebar({ active, collapsed, canExpand, onToggle, onNavigate }: SidebarProps) {
  return (
    <aside className="vx-sidebar">
      <div className="flex h-[var(--vx-topbar)] shrink-0 items-center gap-3 pl-[18px] max-md:pl-[11px]">
        <svg width="34" height="34" viewBox="0 0 34 34" className="shrink-0" aria-hidden>
          <path d="M3 5h8l6 15 6-15h8L20.5 29h-7z" fill="var(--vx-cyan)" />
        </svg>
        <span className="vx-fade font-display text-xl font-extrabold tracking-[0.06em] text-ink transition-opacity">VOLTEX</span>
      </div>

      <nav aria-label="Main" className="vx-scroll flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden pt-2">
        {NAV_GROUPS.map((group, i) => (
          <div key={i} className={i === NAV_GROUPS.length - 1 ? "mt-auto pb-2" : "border-b border-line/50 py-2 first:pt-0"}>
            {group.map(({ id, label, Icon }) => (
              <Hint key={id} label={label} show={collapsed}>
                <button
                  type="button"
                  className="vx-nav"
                  aria-current={active === id ? "page" : undefined}
                  aria-label={label}
                  data-testid={`nav-${id}`}
                  onClick={() => onNavigate(id)}
                >
                  <Icon size={20} />
                  <span className="vx-fade">{label}</span>
                </button>
              </Hint>
            ))}
          </div>
        ))}
      </nav>

      {canExpand && (
        <div className="border-t border-line/50">
          <Hint label="Expand menu" show={collapsed}>
            <button
              type="button"
              className="vx-nav"
              aria-expanded={!collapsed}
              aria-label={collapsed ? "Expand menu" : "Collapse menu"}
              data-testid="button-toggle-sidebar"
              onClick={onToggle}
            >
              {collapsed ? <IconExpand size={20} /> : <IconCollapse size={20} />}
              <span className="vx-fade">Collapse</span>
            </button>
          </Hint>
        </div>
      )}
    </aside>
  );
}
