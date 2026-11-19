import { cn } from "@/lib/utils";
import type { MissionStatus, MissionPlanet } from "./types";

export type { MissionStatus, MissionPlanet };

export const PLANET_META: Record<
  MissionPlanet,
  { label: string; short: string; accent: string; soft: string; border: string; gradient: string }
> = {
  lunar: {
    label: "Lunar",
    short: "Moon",
    accent: "#8fe2ea",
    soft: "rgba(111,217,228,0.10)",
    border: "rgba(111,217,228,0.24)",
    gradient:
      "radial-gradient(ellipse at 30% 20%, #3d4a52 0%, #1a222a 48%, #080d13 100%)",
  },
  mars: {
    label: "Martian",
    short: "Mars",
    accent: "#f0b184",
    soft: "rgba(231,169,75,0.10)",
    border: "rgba(231,169,75,0.24)",
    gradient:
      "radial-gradient(ellipse at 65% 15%, #8d5638 0%, #4a2a20 46%, #130c0a 100%)",
  },
};

export const STATUS_META: Record<
  MissionStatus,
  { label: string; dot: string; className: string }
> = {
  active: {
    label: "Published",
    dot: "#74c9a4",
    className: "border-[#74c9a4]/25 bg-[#74c9a4]/[0.08] text-[#a7e3c8]",
  },
  draft: {
    label: "Draft",
    dot: "#e7b45b",
    className: "border-[#e7b45b]/25 bg-[#e7b45b]/[0.08] text-[#f1cf94]",
  },
  archived: {
    label: "Archived",
    dot: "#8493a4",
    className: "border-white/12 bg-white/[0.04] text-muted-foreground",
  },
};

export function StatusPill({
  status,
  className,
}: {
  status: MissionStatus;
  className?: string;
}) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.13em]",
        meta.className,
        className,
      )}
    >
      <span
        className="size-1.5 rounded-full"
        style={{ background: meta.dot }}
        aria-hidden
      />
      {meta.label}
    </span>
  );
}

export function PlanetPill({ planet }: { planet: MissionPlanet }) {
  const meta = PLANET_META[planet];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.13em]"
      style={{
        borderColor: meta.border,
        background: meta.soft,
        color: meta.accent,
      }}
    >
      <span
        className="size-1.5 rounded-full"
        style={{ background: meta.accent }}
        aria-hidden
      />
      {meta.label}
    </span>
  );
}

export function MissionGlyph({
  planet,
  className,
}: {
  planet: MissionPlanet;
  className?: string;
}) {
  const meta = PLANET_META[planet];
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border",
        className,
      )}
      style={{ borderColor: meta.border, background: meta.gradient }}
      aria-hidden
    >
      <div className="absolute inset-0 grid-lines opacity-20" />
      <div
        className="absolute -right-6 -top-8 size-24 rounded-full border"
        style={{ borderColor: meta.border }}
      />
      <div
        className="absolute right-2 top-3 size-9 rounded-full opacity-80 blur-[1px]"
        style={{
          background: `radial-gradient(circle at 35% 30%, ${meta.accent}55, ${meta.accent}11 60%, transparent 70%)`,
          boxShadow: `inset -6px -5px 12px rgba(0,0,0,0.45)`,
        }}
      />
      <div
        className="absolute -bottom-7 -left-4 size-16 rounded-full border"
        style={{ borderColor: "rgba(255,255,255,0.08)" }}
      />
      <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/35 to-transparent" />
    </div>
  );
}
