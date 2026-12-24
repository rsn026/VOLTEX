import { useState, type ReactElement } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

/** Tooltip for the HUD's icon controls. */
export function Hint({ label, children }: { label: string; children: ReactElement }) {
  const [open, setOpen] = useState(false);
  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent
        side="bottom"
        sideOffset={8}
        className="rounded-sm border border-cy/45 bg-surface text-[15px] font-semibold text-ink"
      >
        {label}
      </TooltipContent>
    </Tooltip>
  );
}
