import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Boxes,
  Check,
  Hammer,
  Search,
  Undo2,
  Redo2,
  Weight,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  MODULE_LIST,
  specOf,
} from "@/sim/catalog";
import type { ModuleCategory, ModuleKind } from "@/sim/types";
import { useMissionStore } from "@/state/mission";
import { useUIStore } from "@/state/ui";
import { fmt } from "@/lib/format";
import { Meter, StatusDot } from "../primitives";
import { OverlayShell } from "./OverlayShell";
import { cn } from "@/lib/utils";

function outputLine(kind: ModuleKind): string {
  const spec = specOf(kind);
  const rates = spec.rates ?? {};
  if (spec.powerGenKw > 0) return `Up to ${spec.powerGenKw} kW`;
  if (spec.baseloadKw) return `${spec.baseloadKw} kW baseload`;
  if (rates.foodKgPerDay) return `${rates.foodKgPerDay} kg food/sol`;
  if (rates.oxygenKgPerDay) return `${rates.oxygenKgPerDay} kg O₂/sol`;
  if (rates.waterLPerDay) return `${rates.waterLPerDay} L water/sol`;
  if (rates.scrubKgPerDay) return `${rates.scrubKgPerDay} kg CO₂/sol`;
  if (rates.regolithKgPerDay) return `${rates.regolithKgPerDay} kg/sol`;
  if (spec.storage?.energyKWh) return `${spec.storage.energyKWh} kWh storage`;
  if (spec.storage?.waterL) return `${fmt(spec.storage.waterL)} L storage`;
  if (rates.recycleEfficiency) return `${Math.round(rates.recycleEfficiency * 100)}% recovery`;
  if (rates.shielding) return `${Math.round(rates.shielding * 100)}% shielding`;
  if (rates.researchPerDay) return `${rates.researchPerDay} RP/sol`;
  return "Infrastructure";
}

export function Workshop() {
  const mission = useMissionStore((s) => s.mission);
  const undo = useMissionStore((s) => s.undo);
  const redo = useMissionStore((s) => s.redo);
  const undoStack = useMissionStore((s) => s.undoStack);
  const redoStack = useMissionStore((s) => s.redoStack);
  const beginPlacement = useUIStore((s) => s.beginPlacement);
  const openKnowledge = useUIStore((s) => s.openKnowledge);
  const [category, setCategory] = useState<ModuleCategory | "all">("all");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<ModuleKind | null>(null);

  const modules = useMemo(
    () =>
      MODULE_LIST.filter((spec) => {
        const matchesCategory = category === "all" || spec.category === category;
        const matchesQuery =
          query.trim().length === 0 ||
          `${spec.name} ${spec.blurb} ${CATEGORY_LABELS[spec.category]}`
            .toLowerCase()
            .includes(query.toLowerCase());
        return matchesCategory && matchesQuery;
      }),
    [category, query],
  );

  if (!mission) return null;

  const underConstruction = mission.modules.filter((m) => m.buildProgress < 1);
  const headroom = mission.resources.massBudgetKg - mission.massUsedKg;
  const workshopOnline = mission.modules.some(
    (m) => m.kind === "workshop" && m.enabled && m.health > 0 && m.buildProgress >= 1,
  );

  return (
    <OverlayShell
      eyebrow="Construction workshop"
      title="Extend the outpost"
      description="Every module has a cost, a launch mass, a build time and a real effect on the engineering model. Placement must be clear and within 20 m of existing infrastructure."
      wide
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="stat-tile">
          <p className="eyebrow text-[8.5px]">Available budget</p>
          <p className="data mt-1 text-lg">{fmt(mission.resources.credits)} MCr</p>
          <p className="mt-0.5 text-[9px] text-muted-foreground">
            {fmt(mission.budgetSpent)} MCr committed
          </p>
        </div>
        <div className="stat-tile">
          <p className="eyebrow text-[8.5px]">Mass headroom</p>
          <p className="data mt-1 text-lg">{fmt(headroom)} kg</p>
          <Meter
            value={(mission.massUsedKg / Math.max(1, mission.resources.massBudgetKg)) * 100}
            tone={headroom < 8000 ? "warn" : "accent"}
            className="mt-1.5"
            height="h-1"
          />
        </div>
        <div className="stat-tile">
          <p className="eyebrow text-[8.5px]">Construction rate</p>
          <p className="data mt-1 text-lg">{workshopOnline ? "+35%" : "Baseline"}</p>
          <p className="mt-0.5 text-[9px] text-muted-foreground">
            {underConstruction.length} structures in progress
          </p>
        </div>
      </div>

      {underConstruction.length > 0 && (
        <div className="mt-3 rounded-xl border border-white/[0.06] bg-white/[0.018] p-3">
          <p className="eyebrow text-[8.5px]">Construction queue</p>
          <div className="mt-2 space-y-2">
            {underConstruction.map((module) => (
              <div key={module.uid}>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-foreground/85">{specOf(module.kind).name}</span>
                  <span className="data text-muted-foreground">
                    {Math.round(module.buildProgress * 100)}%
                  </span>
                </div>
                <Meter value={module.buildProgress * 100} tone="accent" className="mt-1" height="h-0.5" />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[180px] flex-1">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search modules"
            className="h-8 rounded-lg border-white/[0.08] bg-white/[0.02] pl-8 text-[11px]"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={cn(
              "rounded-full border px-2.5 py-1 text-[9px] transition-colors",
              category === "all"
                ? "border-[#6fd9e4]/30 bg-[#6fd9e4]/10 text-[#9fe7ef]"
                : "border-white/[0.08] text-muted-foreground hover:text-foreground",
            )}
          >
            All
          </button>
          {CATEGORY_ORDER.map((entry) => (
            <button
              key={entry}
              type="button"
              onClick={() => setCategory(entry)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[9px] transition-colors",
                category === entry
                  ? "border-[#6fd9e4]/30 bg-[#6fd9e4]/10 text-[#9fe7ef]"
                  : "border-white/[0.08] text-muted-foreground hover:text-foreground",
              )}
            >
              {CATEGORY_LABELS[entry]}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {modules.map((spec) => {
          const affordable =
            spec.cost <= mission.resources.credits && spec.massKg <= headroom;
          const isExpanded = expanded === spec.kind;
          return (
            <div
              key={spec.kind}
              className={cn(
                "rounded-xl border p-3 transition-colors",
                affordable
                  ? "border-white/[0.07] bg-[#0c121a]/70 hover:border-white/[0.13]"
                  : "border-white/[0.04] bg-white/[0.01] opacity-60",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="size-1.5 rounded-full"
                      style={{ backgroundColor: spec.color }}
                    />
                    <span className="text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground">
                      {CATEGORY_LABELS[spec.category]}
                    </span>
                  </div>
                  <h3 className="display mt-1 text-[13px] text-foreground">{spec.name}</h3>
                  <p className="mt-1 line-clamp-2 text-[10px] leading-4 text-muted-foreground">
                    {spec.blurb}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="data text-[12px] text-foreground">{spec.cost}</p>
                  <p className="text-[8px] uppercase tracking-[0.12em] text-muted-foreground">MCr</p>
                </div>
              </div>

              <div className="mt-2 grid grid-cols-3 gap-1.5 border-t border-white/[0.05] pt-2 text-[9px]">
                <span className="flex items-center gap-1 text-muted-foreground">
                  <Weight className="size-2.5" /> {fmt(spec.massKg)} kg
                </span>
                <span className="flex items-center gap-1 text-muted-foreground">
                  <Zap className="size-2.5" />
                  {spec.powerGenKw || spec.baseloadKw
                    ? `+${spec.baseloadKw ?? spec.powerGenKw} kW`
                    : `${spec.powerKw} kW`}
                </span>
                <span className="flex items-center gap-1 text-muted-foreground">
                  <Boxes className="size-2.5" /> {spec.footprint[0]}×{spec.footprint[1]} m
                </span>
              </div>

              <div className="mt-2 flex items-center gap-1.5">
                <span className="chip border-white/[0.07] bg-white/[0.02] text-[8.5px] text-muted-foreground">
                  {outputLine(spec.kind)}
                </span>
                <span className="chip border-white/[0.07] bg-white/[0.02] text-[8.5px] text-muted-foreground">
                  {spec.buildHours} h build
                </span>
                <span className="ml-auto flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setExpanded(isExpanded ? null : spec.kind)}
                    className="rounded-md px-1.5 py-1 text-[9px] text-muted-foreground transition-colors hover:bg-white/[0.05] hover:text-foreground"
                  >
                    {isExpanded ? "Hide" : "Details"}
                  </button>
                  <Button
                    size="sm"
                    className="h-7 gap-1 px-2 text-[9.5px]"
                    disabled={!affordable}
                    onClick={() => beginPlacement(spec.kind)}
                  >
                    <Hammer className="size-3" /> Place
                  </Button>
                </span>
              </div>

              {isExpanded && (
                <div className="mt-2 space-y-1.5 rounded-lg border border-white/[0.06] bg-white/[0.02] p-2.5">
                  <p className="text-[9.5px] leading-4 text-muted-foreground">
                    <span className="text-foreground/80">Why it matters: </span>
                    {spec.education.why}
                  </p>
                  <div className="grid grid-cols-2 gap-1 text-[9px]">
                    <span className="text-muted-foreground">
                      Reliability base: {(spec.failureRate * 100000).toFixed(1)} / 100k h
                    </span>
                    <span className="text-muted-foreground">Priority load: {spec.priority}/6</span>
                    <span className="text-muted-foreground">
                      Mass margin after build: {fmt(headroom - spec.massKg)} kg
                    </span>
                    <span className="text-muted-foreground">Requires link: 20 m</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openKnowledge(spec.kind)}
                    className="flex items-center gap-1 text-[9.5px] font-medium text-[#6fd9e4]"
                  >
                    Engineering brief <ArrowUpRight className="size-3" />
                  </button>
                </div>
              )}

              {!affordable && (
                <p className="mt-1.5 flex items-center gap-1 text-[9px] text-[#e7b45b]">
                  <StatusDot tone="warn" />
                  {spec.cost > mission.resources.credits
                    ? `Needs ${spec.cost - mission.resources.credits} more MCr`
                    : `Needs ${fmt(spec.massKg - headroom)} kg more mass budget`}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3">
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 text-[10px]"
          onClick={undo}
          disabled={undoStack.length === 0}
        >
          <Undo2 className="size-3" /> Undo
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 text-[10px]"
          onClick={redo}
          disabled={redoStack.length === 0}
        >
          <Redo2 className="size-3" /> Redo
        </Button>
        <p className="text-[9px] text-muted-foreground">
          Placement opens a ground preview. Press <kbd className="data rounded border border-white/10 px-1">R</kbd> to rotate
          and <kbd className="data rounded border border-white/10 px-1">Esc</kbd> to cancel.
        </p>
        <span className="ml-auto flex items-center gap-1 text-[9px] text-muted-foreground">
          <Check className="size-3" /> Numbers update the simulation immediately
        </span>
      </div>
    </OverlayShell>
  );
}
