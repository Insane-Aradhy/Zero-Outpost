import {
  ArrowUpRight,
  BookOpen,
  Crosshair,
  Droplets,
  Gauge,
  Hammer,
  Link2,
  Power,
  Sparkles,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { CATEGORY_LABELS, specOf } from "@/sim/catalog";
import { cleanCostOf, repairCostOf, scavengeValueOf } from "@/sim/engine";
import { durationLabel, fmt, moduleStatusTone } from "@/lib/format";
import { useMissionStore } from "@/state/mission";
import { useUIStore } from "@/state/ui";
import { EmptyState, Meter, SectionLabel, StatusDot, type Tone } from "./primitives";
import { cn } from "@/lib/utils";

function rateSummary(kind: Parameters<typeof specOf>[0]): string[] {
  const rates = specOf(kind).rates ?? {};
  const out: string[] = [];
  if (rates.oxygenKgPerDay) out.push(`+${rates.oxygenKgPerDay} kg O₂ / sol`);
  if (rates.waterLPerDay) out.push(`+${rates.waterLPerDay} L water / sol`);
  if (rates.waterUseLPerDay) out.push(`${rates.waterUseLPerDay} L / sol water use`);
  if (rates.foodKgPerDay) out.push(`+${rates.foodKgPerDay} kg food / sol`);
  if (rates.scrubKgPerDay) out.push(`${rates.scrubKgPerDay} kg CO₂ scrubbed / sol`);
  if (rates.recycleEfficiency) out.push(`${Math.round(rates.recycleEfficiency * 100)}% recovery`);
  if (rates.recycleThroughputLPerDay) out.push(`${rates.recycleThroughputLPerDay} L / sol throughput`);
  if (rates.regolithKgPerDay) out.push(`+${rates.regolithKgPerDay} kg regolith / sol`);
  if (rates.researchPerDay) out.push(`+${rates.researchPerDay} research / sol`);
  if (rates.shielding) out.push(`${Math.round(rates.shielding * 100)}% radiation attenuation`);
  if (rates.crewCapacity) out.push(`${rates.crewCapacity} crew capacity`);
  if (rates.healPerSol) out.push(`+${rates.healPerSol} crew health / sol`);
  return out;
}

export function ModuleInspector({ embedded = false }: { embedded?: boolean }) {
  const mission = useMissionStore((s) => s.mission);
  const selectedUid = useUIStore((s) => s.selectedUid);
  const selectModule = useUIStore((s) => s.selectModule);
  const focusModule = useUIStore((s) => s.focusModule);
  const openKnowledge = useUIStore((s) => s.openKnowledge);
  const openView = useUIStore((s) => s.openView);
  const toggleModule = useMissionStore((s) => s.toggleModule);
  const repairModule = useMissionStore((s) => s.repairModule);
  const removeModule = useMissionStore((s) => s.removeModule);
  const cleanArray = useMissionStore((s) => s.cleanArray);

  if (!mission) return null;
  const module = mission.modules.find((m) => m.uid === selectedUid);

  if (!module) {
    const met = mission.objectives.filter((o) => o.met).length;
    return (
      <aside
        data-tour="module-panel"
        className={cn(
          "panel flex flex-col overflow-hidden",
          embedded ? "h-full" : "max-h-[calc(100%-1.5rem)] w-[306px]",
        )}
      >
        <div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-2.5">
          <SectionLabel>Outpost overview</SectionLabel>
          <span className="data text-[9px] text-muted-foreground">
            {mission.modules.filter((m) => m.buildProgress >= 1).length} structures
          </span>
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
          <div>
            <p className="text-sm font-medium text-foreground">{mission.scenarioName}</p>
            <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
              {mission.site} · {mission.planet === "lunar" ? "Lunar surface" : "Martian surface"} ·{" "}
              {mission.crewCount} crew · {mission.durationSols} sol mission
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="stat-tile">
              <p className="eyebrow text-[8.5px]">Budget left</p>
              <p className="data mt-1 text-[13px]">{fmt(mission.resources.credits)} MCr</p>
            </div>
            <div className="stat-tile">
              <p className="eyebrow text-[8.5px]">Mass headroom</p>
              <p className="data mt-1 text-[13px]">
                {fmt(mission.resources.massBudgetKg - mission.massUsedKg)} kg
              </p>
            </div>
            <div className="stat-tile">
              <p className="eyebrow text-[8.5px]">Research</p>
              <p className="data mt-1 text-[13px]">{fmt(mission.research.points, 1)} RP</p>
            </div>
            <div className="stat-tile">
              <p className="eyebrow text-[8.5px]">Repairs</p>
              <p className="data mt-1 text-[13px]">{mission.repairs}</p>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <p className="eyebrow text-[8.5px]">Objectives</p>
              <span className="data text-[9px] text-muted-foreground">
                {met}/{mission.objectives.length}
              </span>
            </div>
            <div className="mt-2 space-y-2">
              {mission.objectives.map((objective) => (
                <div key={objective.id}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[10.5px] text-foreground/85">{objective.label}</p>
                    <StatusDot tone={objective.met ? "ok" : "muted"} />
                  </div>
                  <Meter
                    value={objective.progress * 100}
                    tone={objective.met ? "ok" : "accent"}
                    className="mt-1"
                    height="h-0.5"
                  />
                </div>
              ))}
            </div>
          </div>

          <EmptyState
            icon={<Crosshair className="size-5" />}
            title="Select a structure"
            description="Click any module in the outpost to inspect its integrity, output, connections and engineering controls. Hover first to identify it."
            action={
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => openView("workshop")}>
                  <Hammer className="size-3.5" /> Build
                </Button>
                <Button size="sm" variant="ghost" onClick={() => openView("briefing")}>
                  <BookOpen className="size-3.5" /> Briefing
                </Button>
              </div>
            }
          />
        </div>
      </aside>
    );
  }

  const spec = specOf(module.kind);
  const tone = moduleStatusTone(module);
  const statusText =
    module.buildProgress < 1
      ? "Under construction"
      : !module.enabled
        ? "Isolated"
        : module.health < 45
          ? "Degraded"
          : "Operating";
  const statusTone: Tone =
    tone === "ok" ? "ok" : tone === "warn" ? "warn" : tone === "bad" ? "bad" : "accent";
  const connections = mission.modules.filter(
    (other) =>
      other.uid !== module.uid &&
      Math.hypot(other.x - module.x, other.z - module.z) <= 20 &&
      other.buildProgress >= 1,
  );
  const rates = rateSummary(module.kind);
  const repairCost = repairCostOf(module);
  const refund = scavengeValueOf(module);

  const handleRepair = () => {
    const result = repairModule(module.uid);
    if (result.ok) toast.success(`${spec.name} repaired`);
    else toast.error("Repair unavailable", { description: result.reason });
  };

  const handleClean = () => {
    const result = cleanArray(module.uid);
    if (result.ok) toast.success("Array cleaned", { description: "Dust soiling reset to 0%." });
    else toast.error("Cannot clean array", { description: result.reason });
  };

  return (
    <aside
      data-tour="module-panel"
      className={cn(
        "panel flex flex-col overflow-hidden",
        embedded ? "h-full" : "max-h-[calc(100%-1.5rem)] w-[306px]",
      )}
    >
      <div className="border-b border-white/[0.06] px-3 pb-2.5 pt-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="eyebrow text-[8.5px]">{CATEGORY_LABELS[spec.category]}</p>
            <h2 className="display mt-0.5 truncate text-[15px] text-foreground">{spec.name}</h2>
          </div>
          <button
            type="button"
            onClick={() => selectModule(null)}
            className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-white/[0.05] hover:text-foreground"
            aria-label="Close module panel"
          >
            <X className="size-3.5" />
          </button>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <span className="chip border-white/10 bg-white/[0.03] text-[9px] text-muted-foreground">
            <StatusDot tone={statusTone} pulse={statusTone === "bad"} />
            {statusText}
          </span>
          <span className="data text-[9px] text-muted-foreground">
            {fmt(module.health, 0)}% integrity
          </span>
          <span className="ml-auto data text-[9px] text-muted-foreground">
            {module.uid.split("-").slice(-1)[0]}
          </span>
        </div>
        <Meter
          value={module.health}
          tone={module.health < 35 ? "bad" : module.health < 65 ? "warn" : "ok"}
          className="mt-2.5"
        />
        {module.buildProgress < 1 && (
          <div className="mt-2">
            <div className="flex items-center justify-between text-[9px] text-muted-foreground">
              <span>Construction</span>
              <span className="data">
                {Math.round(module.buildProgress * 100)}% ·{" "}
                {durationLabel((1 - module.buildProgress) * spec.buildHours)}
              </span>
            </div>
            <Meter value={module.buildProgress * 100} tone="accent" className="mt-1" height="h-0.5" />
          </div>
        )}
      </div>

      <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto p-3">
        <div className="grid grid-cols-2 gap-2">
          <div className="stat-tile">
            <p className="eyebrow flex items-center gap-1 text-[8.5px]">
              <Power className="size-2.5" /> Power
            </p>
            <p className="data mt-1 text-[12px]">
              {spec.powerGenKw > 0 || spec.baseloadKw
                ? `+${fmt(spec.baseloadKw ?? spec.powerGenKw, 1)} kW`
                : `−${fmt(spec.powerKw, 1)} kW`}
            </p>
            <p className="mt-0.5 text-[8.5px] text-muted-foreground">
              {Math.round(module.powered * 100)}% delivered
            </p>
          </div>
          <div className="stat-tile">
            <p className="eyebrow flex items-center gap-1 text-[8.5px]">
              <Gauge className="size-2.5" /> Mass
            </p>
            <p className="data mt-1 text-[12px]">{fmt(spec.massKg)} kg</p>
            <p className="mt-0.5 text-[8.5px] text-muted-foreground">{spec.cost} MCr build</p>
          </div>
          <div className="stat-tile">
            <p className="eyebrow flex items-center gap-1 text-[8.5px]">
              <Link2 className="size-2.5" /> Links
            </p>
            <p className="data mt-1 text-[12px]">{connections.length}</p>
            <p className="mt-0.5 truncate text-[8.5px] text-muted-foreground">
              {connections.length > 0 ? connections[0] ? specOf(connections[0].kind).name : "" : "No bus connection"}
            </p>
          </div>
          <div className="stat-tile">
            <p className="eyebrow flex items-center gap-1 text-[8.5px]">
              <Wrench className="size-2.5" /> Wear
            </p>
            <p className="data mt-1 text-[12px]">{fmt(module.health, 1)}%</p>
            <p className="mt-0.5 text-[8.5px] text-muted-foreground">
              last service Sol {module.lastMaintenanceSol}
            </p>
          </div>
        </div>

        {module.kind === "solar" && (
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.018] p-2.5">
            <div className="flex items-center justify-between">
              <p className="eyebrow text-[8.5px]">Dust soiling</p>
              <span className="data text-[9px]">{Math.round(module.dust * 100)}%</span>
            </div>
            <Meter
              value={module.dust * 100}
              tone={module.dust > 0.55 ? "bad" : module.dust > 0.25 ? "warn" : "ok"}
              className="mt-1.5"
            />
            <Button
              size="sm"
              variant="outline"
              className="mt-2 h-7 w-full text-[10px]"
              onClick={handleClean}
              disabled={mission.resources.credits < cleanCostOf()}
            >
              <Sparkles className="size-3" /> Clean array · {cleanCostOf()} MCr
            </Button>
          </div>
        )}

        <div>
          <p className="eyebrow text-[8.5px]">Engineering output</p>
          <ul className="mt-1.5 space-y-1">
            {rates.length === 0 ? (
              <li className="text-[10.5px] leading-4 text-muted-foreground">
                Infrastructure module — no direct resource flow. It supports connected systems.
              </li>
            ) : (
              rates.map((rate) => (
                <li key={rate} className="flex items-start gap-1.5 text-[10.5px] leading-4 text-foreground/85">
                  <span className="mt-1.5 size-1 shrink-0 rounded-full bg-[#6fd9e4]/70" />
                  {rate}
                </li>
              ))
            )}
          </ul>
        </div>

        <div className="rounded-xl border border-white/[0.06] bg-white/[0.018] p-2.5">
          <p className="eyebrow flex items-center gap-1 text-[8.5px]">
            <BookOpen className="size-2.5" /> What this system does
          </p>
          <p className="mt-1.5 text-[10.5px] leading-4 text-muted-foreground">{spec.education.what}</p>
          <p className="mt-2 text-[10px] leading-4 text-[#e2b3b0]">
            If it fails: {spec.education.failure}
          </p>
          <button
            type="button"
            onClick={() => openKnowledge(module.kind)}
            className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium text-[#6fd9e4] transition-opacity hover:opacity-80"
          >
            Read the full engineering brief <ArrowUpRight className="size-3" />
          </button>
        </div>

        <div className="rounded-xl border border-white/[0.06] bg-white/[0.018] p-2.5">
          <div className="flex items-center justify-between">
            <p className="eyebrow text-[8.5px]">Interdependencies</p>
            <Droplets className="size-2.5 text-muted-foreground" />
          </div>
          <p className="mt-1.5 text-[10px] leading-4 text-muted-foreground">
            {spec.education.dependencies}
          </p>
        </div>
      </div>

      <div className="space-y-2 border-t border-white/[0.06] p-2.5">
        <div className="grid grid-cols-2 gap-1.5">
          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 text-[10px]"
            onClick={() => toggleModule(module.uid)}
            disabled={module.buildProgress < 1 || module.health <= 0}
          >
            <Power className="size-3" />
            {module.enabled ? "Isolate" : "Restore"}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 text-[10px]"
            onClick={handleRepair}
            disabled={module.buildProgress < 1 || (module.health >= 99.5 && module.enabled)}
          >
            <Wrench className="size-3" /> Repair · {repairCost}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-8 gap-1.5 text-[10px]"
            onClick={() => focusModule(module.uid)}
          >
            <Crosshair className="size-3" /> Focus camera
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 gap-1.5 text-[10px] text-[#e29593] hover:text-[#f0726f]"
              >
                <Trash2 className="size-3" /> Decommission
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Decommission {spec.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  The module will be removed and {refund} MCr recovered from salvage. Any crew,
                  power, water, food or research contribution stops immediately. This action can be
                  undone from the construction history.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep module</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    const result = removeModule(module.uid);
                    if (result.ok) {
                      toast.success(`${spec.name} decommissioned`);
                      selectModule(null);
                    } else toast.error(result.reason ?? "Unable to remove module");
                  }}
                >
                  Decommission
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
        <p className="text-center text-[8.5px] text-muted-foreground/70">
          Double-click any module in the scene to focus it.
        </p>
      </div>
    </aside>
  );
}
