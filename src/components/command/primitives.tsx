import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Tone = "ok" | "warn" | "bad" | "accent" | "muted";

const DOT_TONES: Record<Tone, string> = {
  ok: "bg-[#74c9a4]",
  warn: "bg-[#e7b45b]",
  bad: "bg-[#f0726f]",
  accent: "bg-[#6fd9e4]",
  muted: "bg-white/25",
};

const BAR_TONES: Record<Tone, string> = {
  ok: "bg-[#74c9a4]",
  warn: "bg-[#e7b45b]",
  bad: "bg-[#f0726f]",
  accent: "bg-[#6fd9e4]",
  muted: "bg-white/25",
};

export function StatusDot({
  tone = "ok",
  pulse = false,
  className,
}: {
  tone?: Tone;
  pulse?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("relative inline-flex size-1.5", className)}>
      <span className={cn("size-1.5 rounded-full", DOT_TONES[tone])} />
      {pulse && (
        <span
          className={cn(
            "absolute inset-0 rounded-full opacity-60 animate-oz-pulse",
            DOT_TONES[tone],
          )}
        />
      )}
    </span>
  );
}

export function Meter({
  value,
  tone = "accent",
  className,
  height = "h-1.5",
}: {
  value: number;
  tone?: Tone;
  className?: string;
  height?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn("w-full overflow-hidden rounded-full bg-white/[0.07]", height, className)}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-500 ease-out", BAR_TONES[tone])}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
  tone,
  mono = true,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: Tone;
  mono?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <p className="eyebrow text-[9px] tracking-[0.16em]">{label}</p>
      <p
        className={cn(
          "mt-1 truncate text-[13px] text-foreground",
          mono && "data",
          tone === "bad" && "text-[#f0726f]",
          tone === "warn" && "text-[#e7b45b]",
          tone === "ok" && "text-[#74c9a4]",
        )}
      >
        {value}
      </p>
      {hint ? (
        <p className="mt-0.5 truncate text-[10px] leading-4 text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function PanelHeading({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <div className="min-w-0">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h2 className="display mt-1 text-lg text-foreground">{title}</h2>
        {description ? (
          <p className="mt-1 max-w-2xl text-xs leading-5 text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("eyebrow flex items-center gap-2", className)}>
      <span className="h-px w-4 bg-white/20" />
      {children}
    </p>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[0.015] px-6 py-10 text-center">
      {icon ? <div className="mb-3 text-muted-foreground">{icon}</div> : null}
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="mt-1.5 max-w-sm text-xs leading-5 text-muted-foreground">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function SeverityIcon({ severity }: { severity: "info" | "warning" | "critical" }) {
  const tone: Tone = severity === "critical" ? "bad" : severity === "warning" ? "warn" : "accent";
  return <StatusDot tone={tone} pulse={severity === "critical"} />;
}

export function toneForPercent(value: number, warn = 35, bad = 15): Tone {
  if (value <= bad) return "bad";
  if (value <= warn) return "warn";
  return "ok";
}
