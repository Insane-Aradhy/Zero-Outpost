import { useMemo } from "react";
import { Download, GitBranch, RotateCcw, TriangleAlert } from "lucide-react";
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
import {
  buildCausalChain,
  buildDependencyGraph,
  evaluateMission,
  type DependencyNode,
} from "@/sim/engine";
import { downloadText } from "@/lib/format";
import { useMissionStore } from "@/state/mission";
import { useUIStore } from "@/state/ui";
import { EmptyState, SeverityIcon, SectionLabel, StatusDot } from "../primitives";
import { Callout, OverlayShell } from "./OverlayShell";
import { cn } from "@/lib/utils";

const POSITIONS: Record<string, { x: number; y: number }> = {
  power: { x: 58, y: 48 },
  water: { x: 58, y: 132 },
  radiation: { x: 58, y: 214 },
  oxygen: { x: 198, y: 38 },
  co2: { x: 198, y: 86 },
  thermal: { x: 198, y: 134 },
  food: { x: 198, y: 182 },
  crew: { x: 336, y: 110 },
};

const STATUS_COLOR: Record<DependencyNode["status"], string> = {
  nominal: "#74c9a4",
  strained: "#e7b45b",
  critical: "#f0726f",
};

export function Autopsy() {
  const mission = useMissionStore((s) => s.mission);
  const restartMission = useMissionStore((s) => s.restartMission);
  const openView = useUIStore((s) => s.openView);
  const closeView = useUIStore((s) => s.closeView);

  const chain = useMemo(() => (mission ? buildCausalChain(mission) : []), [mission]);
  const graph = useMemo(() => (mission ? buildDependencyGraph(mission) : null), [mission]);

  if (!mission || !graph) return null;

  const firstAbnormal = chain.find((step) => step.severity !== "info");
  const lastCritical = [...chain].reverse().find((step) => step.severity === "critical");
  const atRisk = graph.nodes.filter((node) => node.status !== "nominal");

  const exportAutopsy = () => {
    downloadText(
      `${mission.id}-autopsy.json`,
      JSON.stringify(
        {
          format: "outpost-zero/autopsy",
          generatedAt: new Date().toISOString(),
          mission: {
            id: mission.id,
            scenario: mission.scenarioName,
            sol: mission.sol,
            status: mission.status,
            outcome: mission.outcome,
          },
          evaluation: evaluateMission(mission),
          causalChain: chain,
          dependencyGraph: graph,
          alerts: mission.alerts,
        },
        null,
        2,
      ),
    );
    toast.success("Investigation exported");
  };

  return (
    <OverlayShell
      eyebrow="Failure investigation"
      title="Follow the causal chain"
      description="Warnings are linked to the systems that produced them. Use the dependency graph to see how a deficit in one subsystem propagated into the crew environment."
      wide
      extraWide
    >
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
          <p className="eyebrow text-[8px]">First abnormal condition</p>
          <p className="mt-1.5 text-[10.5px] text-foreground/85">
            {firstAbnormal ? firstAbnormal.title : "None logged"}
          </p>
          <p className="data mt-1 text-[8.5px] text-muted-foreground">
            {firstAbnormal ? `Sol ${firstAbnormal.sol} · ${firstAbnormal.system}` : "All bands nominal"}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
          <p className="eyebrow text-[8px]">Escalation</p>
          <p className="mt-1.5 text-[10.5px] text-foreground/85">
            {lastCritical ? lastCritical.title : "No critical escalation"}
          </p>
          <p className="data mt-1 text-[8.5px] text-muted-foreground">
            {lastCritical ? `Sol ${lastCritical.sol} · ${lastCritical.system}` : "No critical alerts recorded"}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
          <p className="eyebrow text-[8px]">Mission outcome</p>
          <p className="mt-1.5 text-[10.5px] text-foreground/85">
            {mission.status === "failed" ? "Crew lost" : mission.status === "complete" ? "Completed" : "In progress"}
          </p>
          <p className="mt-1 text-[8.5px] leading-4 text-muted-foreground">
            {mission.outcome ?? `Sol ${mission.sol} of ${mission.durationSols} · crew ${Math.round(mission.crewHealth)}%`}
          </p>
        </div>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_360px]">
        <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
          <div className="flex items-center justify-between">
            <SectionLabel>System dependency graph</SectionLabel>
            <span className="flex items-center gap-2 text-[8px] text-muted-foreground">
              {(["nominal", "strained", "critical"] as const).map((status) => (
                <span key={status} className="flex items-center gap-1 capitalize">
                  <StatusDot
                    tone={status === "nominal" ? "ok" : status === "strained" ? "warn" : "bad"}
                  />
                  {status}
                </span>
              ))}
            </span>
          </div>
          <svg viewBox="0 0 400 246" className="mt-2 w-full" role="img" aria-label="Outpost system dependency graph">
            <defs>
              <marker id="dep-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M0,0 L6,3 L0,6 z" fill="#44535e" />
              </marker>
            </defs>
            {graph.edges.map(([from, to], index) => {
              const a = POSITIONS[from];
              const b = POSITIONS[to];
              if (!a || !b) return null;
              const source = graph.nodes.find((node) => node.id === from);
              const color = source ? STATUS_COLOR[source.status] : "#44535e";
              return (
                <line
                  key={`${from}-${to}-${index}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={color}
                  strokeOpacity={0.28}
                  strokeWidth={1.1}
                  markerEnd="url(#dep-arrow)"
                />
              );
            })}
            {graph.nodes.map((node) => {
              const position = POSITIONS[node.id];
              if (!position) return null;
              const color = STATUS_COLOR[node.status];
              const isCrew = node.id === "crew";
              return (
                <g key={node.id}>
                  <title>{`${node.label}: ${node.detail}`}</title>
                  <rect
                    x={position.x - 50}
                    y={position.y - 15}
                    width={100}
                    height={30}
                    rx={8}
                    fill={isCrew ? "#101d26" : "#0d141d"}
                    stroke={color}
                    strokeOpacity={isCrew ? 0.9 : 0.5}
                  />
                  <circle cx={position.x - 39} cy={position.y} r={2.6} fill={color} />
                  <text
                    x={position.x - 31}
                    y={position.y + 3}
                    fontSize={isCrew ? 9 : 8.4}
                    fill={isCrew ? "#e8f4f7" : "#c8d2db"}
                    fontFamily="var(--font-sans)"
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </svg>
          {atRisk.length > 0 ? (
            <div className="mt-1 grid gap-1 sm:grid-cols-2">
              {atRisk.map((node) => (
                <div key={node.id} className="flex items-start gap-1.5 text-[9px] leading-4">
                  <StatusDot tone={node.status === "critical" ? "bad" : "warn"} className="mt-1.5" />
                  <span className="text-muted-foreground">
                    <span className="text-foreground/80">{node.label}:</span> {node.detail}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-[9px] text-muted-foreground">
              All dependency nodes are currently inside nominal bands.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
          <SectionLabel>Event chain</SectionLabel>
          {chain.length === 0 ? (
            <div className="mt-2">
              <EmptyState
                icon={<GitBranch className="size-5" />}
                title="No anomalies to investigate"
                description="As the mission runs, causes and escalations are recorded here. Environmental events are kept separate from equipment failures."
              />
            </div>
          ) : (
            <ol className="mt-2 max-h-[330px] space-y-0 overflow-y-auto pr-1">
              {chain.map((step, index) => (
                <li key={`${step.sol}-${step.title}-${index}`} className="relative flex gap-2 pb-2.5">
                  {index < chain.length - 1 && (
                    <span className="absolute left-[5px] top-3 h-full w-px bg-white/10" />
                  )}
                  <span className="relative z-10 mt-0.5">
                    <SeverityIcon severity={step.severity} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-[10px] text-foreground/85">{step.title}</p>
                      <span className="data shrink-0 text-[8px] text-muted-foreground">
                        S{step.sol}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[8.5px] leading-4 text-muted-foreground">{step.detail}</p>
                    <span className="mt-0.5 inline-block text-[8px] uppercase tracking-[0.1em] text-muted-foreground/70">
                      {step.system}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Callout tone={mission.status === "failed" ? "bad" : "accent"} title={mission.status === "failed" ? "Root cause" : "Investigating a live mission"}>
          {mission.status === "failed"
            ? `${firstAbnormal ? firstAbnormal.title : "An unlogged condition"} initiated the failure sequence. The immediate cause is recorded with each alert; the terminal outcome is crew health reaching zero on Sol ${mission.sol}.`
            : "The graph is live. A brownout, water deficit or scrubber failure will propagate through connected systems and appear in this timeline before the crew is affected."}
        </Callout>
        <Callout tone="warn" title="How to read this">
          Each arrow is a dependency, not a proof of causation. Alerts record the measured condition
          and its cause; use both together. Replaying with a changed design is the strongest
          evidence a teammate can gather.
        </Callout>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm" className="h-8 gap-1.5 text-[10px]">
              <RotateCcw className="size-3" /> Replay mission
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Replay from the beginning?</AlertDialogTitle>
              <AlertDialogDescription>
                Restart this scenario with the same crew, duration and difficulty. The current run
                is already archived if it has ended.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep investigating</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  restartMission();
                  closeView();
                  toast.success("Replay started");
                }}
              >
                Replay
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <Button variant="outline" size="sm" className="h-8 gap-1.5 text-[10px]" onClick={exportAutopsy}>
          <Download className="size-3" /> Export investigation
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 gap-1.5 text-[10px]"
          onClick={() => openView("evaluation")}
        >
          <TriangleAlert className="size-3" /> Engineer's assessment
        </Button>
        <span className="ml-auto text-[9px] text-muted-foreground">
          {mission.alerts.length} alerts · {mission.events.length} events logged
        </span>
      </div>
    </OverlayShell>
  );
}
