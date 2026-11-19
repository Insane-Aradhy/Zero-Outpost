import { useMemo } from "react";
import { Archive, Download, RotateCcw, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { evaluateMission } from "@/sim/engine";
import { downloadText, fmt } from "@/lib/format";
import { useMissionStore } from "@/state/mission";
import { useUIStore } from "@/state/ui";
import { Meter, SectionLabel, StatusDot } from "../primitives";
import { Callout, OverlayShell } from "./OverlayShell";
import { cn } from "@/lib/utils";

export function Evaluation() {
  const mission = useMissionStore((s) => s.mission);
  const restartMission = useMissionStore((s) => s.restartMission);
  const openView = useUIStore((s) => s.openView);
  const closeView = useUIStore((s) => s.closeView);

  const evaluation = useMemo(() => (mission ? evaluateMission(mission) : null), [mission]);
  if (!mission || !evaluation) return null;

  const active = mission.status === "active";
  const gradeTone =
    evaluation.overall >= 70 ? "text-[#74c9a4]" : evaluation.overall >= 50 ? "text-[#e7b45b]" : "text-[#f0726f]";

  const exportReport = () => {
    const report = {
      format: "outpost-zero/evaluation",
      generatedAt: new Date().toISOString(),
      mission: {
        id: mission.id,
        scenario: mission.scenarioName,
        planet: mission.planet,
        site: mission.site,
        sol: mission.sol,
        durationSols: mission.durationSols,
        status: mission.status,
        outcome: mission.outcome,
      },
      evaluation,
      objectives: mission.objectives,
      history: mission.history,
      alerts: mission.alerts,
    };
    downloadText(`${mission.id}-evaluation.json`, JSON.stringify(report, null, 2));
    toast.success("Evaluation report exported");
  };

  return (
    <OverlayShell
      eyebrow="Mission evaluation"
      title={active ? "Live performance projection" : "Mission outcome"}
      description={
        active
          ? "This is a projection from the mission so far. It updates as the simulation runs and becomes the final report when the mission ends."
          : mission.outcome ?? "Final assessment."
      }
      wide
    >
      <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
        <div className="rounded-2xl border border-white/[0.07] bg-gradient-to-b from-white/[0.035] to-transparent p-4">
          <p className="eyebrow text-[8.5px]">{active ? "Projected score" : "Final score"}</p>
          <p className={cn("display mt-2 text-5xl leading-none", gradeTone)}>{evaluation.overall}</p>
          <p className="mt-1 text-[11px] text-foreground/80">{evaluation.grade}</p>
          <Meter
            value={evaluation.overall}
            tone={evaluation.overall >= 70 ? "ok" : evaluation.overall >= 50 ? "warn" : "bad"}
            className="mt-3"
          />
          <dl className="mt-4 space-y-2 text-[10px]">
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">Sols</dt>
              <dd className="data">{mission.sol} / {mission.durationSols}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">Crew health</dt>
              <dd className="data">{Math.round(mission.crewHealth)}%</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">Dose</dt>
              <dd className="data">{Math.round(mission.radiationDose)} mSv</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">Modules</dt>
              <dd className="data">{mission.modules.length}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">Budget used</dt>
              <dd className="data">{fmt(mission.budgetSpent)} MCr</dd>
            </div>
          </dl>
          <div className="mt-4 space-y-1.5">
            <Button className="h-8 w-full gap-1.5 text-[10px]" onClick={exportReport}>
              <Download className="size-3" /> Export report
            </Button>
            <Button
              variant="outline"
              className="h-8 w-full gap-1.5 text-[10px]"
              onClick={() => openView("archive")}
            >
              <Archive className="size-3" /> Mission archive
            </Button>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <SectionLabel>Assessed dimensions</SectionLabel>
            <div className="mt-2 space-y-2">
              {evaluation.scores.map((score) => (
                <div key={score.id} className="rounded-lg border border-white/[0.055] bg-white/[0.015] px-2.5 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10.5px] text-foreground/85">{score.label}</p>
                    <span className="data text-[10px] text-foreground">{score.value}</span>
                  </div>
                  <Meter
                    value={score.value}
                    tone={score.value >= 70 ? "ok" : score.value >= 45 ? "warn" : "bad"}
                    className="mt-1.5"
                    height="h-1"
                  />
                  <p className="mt-1 text-[9px] leading-4 text-muted-foreground">{score.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
              <SectionLabel>What went well</SectionLabel>
              <ul className="mt-2 space-y-1.5">
                {evaluation.highlights.map((highlight) => (
                  <li key={highlight} className="flex items-start gap-1.5 text-[10px] leading-4 text-muted-foreground">
                    <span className="mt-1.5 size-1 shrink-0 rounded-full bg-[#74c9a4]" />
                    {highlight}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
              <SectionLabel>Recommended next</SectionLabel>
              {evaluation.recommendations.length === 0 ? (
                <p className="mt-2 text-[10px] leading-4 text-muted-foreground">
                  All major dimensions are healthy. Try a harder difficulty or a longer scenario.
                </p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {evaluation.recommendations.map((recommendation) => (
                    <li key={recommendation} className="flex items-start gap-1.5 text-[10px] leading-4 text-muted-foreground">
                      <span className="mt-1.5 size-1 shrink-0 rounded-full bg-[#e7b45b]" />
                      {recommendation}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
            <SectionLabel>Objectives</SectionLabel>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {mission.objectives.map((objective) => (
                <div key={objective.id} className="rounded-lg border border-white/[0.05] px-2.5 py-2">
                  <div className="flex items-center gap-1.5">
                    <StatusDot tone={objective.met ? "ok" : "muted"} />
                    <p className="text-[10px] text-foreground/85">{objective.label}</p>
                    <span className="data ml-auto text-[8.5px] text-muted-foreground">
                      {Math.round(objective.progress * 100)}%
                    </span>
                  </div>
                  <p className="mt-1 text-[9px] leading-4 text-muted-foreground">{objective.detail}</p>
                </div>
              ))}
            </div>
          </div>

          {mission.status === "failed" && (
            <Callout tone="bad" title="Failure investigation available">
              This mission ended with a failure. Open the investigation to follow the causal chain
              across connected systems, then replay with a different design.
            </Callout>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 gap-1.5 text-[10px]">
                  <RotateCcw className="size-3" /> Replay this scenario
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Restart the mission?</AlertDialogTitle>
                  <AlertDialogDescription>
                    A fresh mission begins with the same scenario, crew, duration and difficulty.
                    The current run keeps its place in the local archive and the live save is
                    replaced.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      restartMission();
                      closeView();
                      toast.success("Mission restarted", {
                        description: "Baseline configuration restored.",
                      });
                    }}
                  >
                    Restart
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 gap-1.5 text-[10px]"
              onClick={() => openView("autopsy")}
            >
              <TriangleAlert className="size-3" /> Failure investigation
            </Button>
            <p className="text-[9px] text-muted-foreground">
              Evaluation combines eight weighted dimensions — survival time alone is not scored.
            </p>
          </div>
        </div>
      </div>
    </OverlayShell>
  );
}
