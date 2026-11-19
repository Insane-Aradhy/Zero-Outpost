import { CalendarClock, CircleHelp, Compass, Hammer, Snowflake, Wind } from "lucide-react";
import { Button } from "@/components/ui/button";
import { scenarioById } from "@/sim/scenarios";
import { fmt } from "@/lib/format";
import { useMissionStore } from "@/state/mission";
import { useUIStore } from "@/state/ui";
import { Meter, SectionLabel, StatusDot } from "../primitives";
import { Callout, OverlayShell } from "./OverlayShell";

export function Briefing() {
  const mission = useMissionStore((s) => s.mission);
  const openView = useUIStore((s) => s.openView);
  const startTutorial = useUIStore((s) => s.startTutorial);
  if (!mission) return null;

  const scenario = scenarioById(mission.scenarioId);
  const met = mission.objectives.filter((o) => o.met).length;
  const manifest = scenario.initial.modules.reduce<Record<string, number>>((acc, kind) => {
    acc[kind] = (acc[kind] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <OverlayShell
      eyebrow={`${scenario.codename} · mission briefing`}
      title={scenario.name}
      description={scenario.tagline}
      wide
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_310px]">
        <div className="space-y-3">
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3.5">
            <SectionLabel>Commander's briefing</SectionLabel>
            <p className="mt-2 text-[11.5px] leading-6 text-foreground/80">{scenario.briefing}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div>
                <p className="eyebrow text-[8px]">Site</p>
                <p className="mt-0.5 text-[10px] text-foreground/85">{scenario.site}</p>
              </div>
              <div>
                <p className="eyebrow text-[8px]">Crew</p>
                <p className="data mt-0.5 text-[10px] text-foreground/85">{mission.crewCount}</p>
              </div>
              <div>
                <p className="eyebrow text-[8px]">Duration</p>
                <p className="data mt-0.5 text-[10px] text-foreground/85">{mission.durationSols} sols</p>
              </div>
              <div>
                <p className="eyebrow text-[8px]">Difficulty</p>
                <p className="mt-0.5 text-[10px] capitalize text-foreground/85">{mission.difficulty}</p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3.5">
            <div className="flex items-center justify-between">
              <SectionLabel>Objectives</SectionLabel>
              <span className="data text-[9px] text-muted-foreground">
                {met}/{mission.objectives.length}
              </span>
            </div>
            <div className="mt-2.5 space-y-2.5">
              {mission.objectives.map((objective) => (
                <div key={objective.id}>
                  <div className="flex items-center gap-1.5">
                    <StatusDot tone={objective.met ? "ok" : "muted"} />
                    <p className="text-[10.5px] text-foreground/85">{objective.label}</p>
                    <span className="data ml-auto text-[9px] text-muted-foreground">
                      {Math.round(objective.progress * 100)}%
                    </span>
                  </div>
                  <p className="ml-3.5 mt-0.5 text-[9.5px] leading-4 text-muted-foreground">
                    {objective.detail}
                  </p>
                  <Meter
                    value={objective.progress * 100}
                    tone={objective.met ? "ok" : "accent"}
                    className="ml-3.5 mt-1"
                    height="h-0.5"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3.5">
            <SectionLabel>Forecast environmental events</SectionLabel>
            <div className="mt-2.5 space-y-2">
              {scenario.schedule.map((event) => {
                const past = event.sol <= mission.sol;
                return (
                  <div key={`${event.sol}-${event.title}`} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex items-center gap-1 rounded-md border border-white/[0.07] px-1.5 py-0.5">
                      <CalendarClock className="size-2.5 text-muted-foreground" />
                      <span className="data text-[8.5px] text-muted-foreground">S{event.sol}</span>
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] text-foreground/85">
                        {event.title}
                        {past && <span className="ml-1.5 text-[8px] text-muted-foreground">logged</span>}
                      </p>
                      <p className="mt-0.5 text-[9px] leading-4 text-muted-foreground">{event.detail}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3.5">
            <SectionLabel>Initial manifest</SectionLabel>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {Object.entries(manifest).map(([kind, count]) => (
                <span
                  key={kind}
                  className="chip border-white/[0.07] bg-white/[0.02] text-[9px] capitalize text-muted-foreground"
                >
                  <span className="data text-foreground/85">{count}×</span> {kind}
                </span>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-[9.5px]">
              <div>
                <p className="text-muted-foreground">Budget</p>
                <p className="data mt-0.5 text-foreground">{fmt(scenario.budget)} MCr</p>
              </div>
              <div>
                <p className="text-muted-foreground">Launch mass</p>
                <p className="data mt-0.5 text-foreground">{fmt(scenario.massBudgetKg)} kg</p>
              </div>
              <div>
                <p className="text-muted-foreground">Structures</p>
                <p className="data mt-0.5 text-foreground">{scenario.initial.modules.length}</p>
              </div>
            </div>
          </div>
        </div>

        <aside className="space-y-3">
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3.5">
            <SectionLabel>Environment</SectionLabel>
            <div className="mt-2 space-y-2.5">
              <div>
                <div className="flex items-center justify-between text-[9.5px]">
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Snowflake className="size-3" /> Ice accessibility
                  </span>
                  <span className="data text-foreground">{Math.round(scenario.env.iceAccess * 100)}%</span>
                </div>
                <Meter value={scenario.env.iceAccess * 100} tone="accent" className="mt-1" height="h-1" />
              </div>
              <div>
                <div className="flex items-center justify-between text-[9.5px]">
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Wind className="size-3" /> Storm risk
                  </span>
                  <span className="data text-foreground">{Math.round(scenario.env.stormRisk * 100)}%</span>
                </div>
                <Meter value={scenario.env.stormRisk * 100} tone="warn" className="mt-1" height="h-1" />
              </div>
              <div>
                <div className="flex items-center justify-between text-[9.5px]">
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Compass className="size-3" /> Particle event risk
                  </span>
                  <span className="data text-foreground">{Math.round(scenario.env.spRisk * 100)}%</span>
                </div>
                <Meter value={scenario.env.spRisk * 100} tone="bad" className="mt-1" height="h-1" />
              </div>
            </div>
            <p className="mt-2.5 text-[9px] leading-4 text-muted-foreground">
              {mission.planet === "lunar"
                ? "Airless surface. No atmospheric protection from radiation or micrometeoroids; day and night dominate the thermal cycle."
                : "Thin CO₂ atmosphere. Dust storms attenuate sunlight for days and complicate thermal control and solar generation."}
            </p>
          </div>

          <Callout tone="accent" title="Guided introduction">
            A six-step tour points at the actual command interface: telemetry, 3D selection,
            workshop, timeline and analytics.
            <div className="mt-2">
              <Button size="sm" className="h-7 gap-1.5 text-[9.5px]" onClick={startTutorial}>
                <CircleHelp className="size-3" /> Start tutorial
              </Button>
            </div>
          </Callout>

          <div className="space-y-1.5">
            <Button
              className="h-9 w-full gap-1.5 text-[10px]"
              onClick={() => openView("workshop")}
            >
              <Hammer className="size-3.5" /> Open construction workshop
            </Button>
            <Button
              variant="outline"
              className="h-9 w-full gap-1.5 text-[10px]"
              onClick={() => openView("knowledge")}
            >
              <CircleHelp className="size-3.5" /> Engineering knowledge centre
            </Button>
            <Button
              variant="ghost"
              className="h-8 w-full text-[9.5px] text-muted-foreground"
              onClick={() => openView("mission-setup")}
            >
              Start a different mission profile
            </Button>
          </div>
        </aside>
      </div>
    </OverlayShell>
  );
}
