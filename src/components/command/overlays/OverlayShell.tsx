import type { ReactNode } from "react";
import { X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { useUIStore } from "@/state/ui";
import { cn } from "@/lib/utils";

export function OverlayShell({
  eyebrow,
  title,
  description,
  children,
  wide = false,
  extraWide = false,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  children: ReactNode;
  wide?: boolean;
  extraWide?: boolean;
}) {
  const closeView = useUIStore((s) => s.closeView);
  return (
    <Dialog open onOpenChange={(open) => !open && closeView()}>
      <DialogContent
        showCloseButton={false}
        className={cn(
          "max-h-[90vh] gap-0 overflow-hidden border-white/[0.08] bg-[#090e15]/98 p-0 shadow-[0_60px_140px_-40px_rgba(0,0,0,0.95)] backdrop-blur-xl",
          extraWide ? "sm:max-w-6xl" : wide ? "sm:max-w-5xl" : "sm:max-w-3xl",
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.07] px-5 py-4">
          <div className="min-w-0">
            <p className="eyebrow text-[9px]">{eyebrow}</p>
            <DialogTitle className="display mt-1 text-[17px] leading-tight text-foreground">
              {title}
            </DialogTitle>
            {description ? (
              <DialogDescription className="mt-1 max-w-2xl text-[11px] leading-5">
                {description}
              </DialogDescription>
            ) : (
              <DialogDescription className="sr-only">{title}</DialogDescription>
            )}
          </div>
          <button
            type="button"
            onClick={closeView}
            aria-label="Close panel"
            className="mt-1 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-white/[0.05] hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto p-4 sm:p-5">{children}</div>
      </DialogContent>
    </Dialog>
  );
}

export function Callout({
  tone = "accent",
  title,
  children,
}: {
  tone?: "accent" | "warn" | "bad" | "ok";
  title: string;
  children: ReactNode;
}) {
  const styles = {
    accent: "border-[#6fd9e4]/20 bg-[#6fd9e4]/[0.055] text-[#9fe7ef]",
    warn: "border-[#e7b45b]/20 bg-[#e7b45b]/[0.055] text-[#e7b45b]",
    bad: "border-[#f0726f]/20 bg-[#f0726f]/[0.055] text-[#f5a09e]",
    ok: "border-[#74c9a4]/20 bg-[#74c9a4]/[0.055] text-[#9fdec2]",
  } as const;
  return (
    <div className={cn("rounded-xl border px-3 py-2.5", styles[tone])}>
      <p className="text-[10px] font-medium uppercase tracking-[0.12em]">{title}</p>
      <div className="mt-1 text-[10.5px] leading-5 text-muted-foreground">{children}</div>
    </div>
  );
}
