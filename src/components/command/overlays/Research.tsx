import { useMemo } from "react";
import { Check, FlaskConical, Lock, Target } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { researchEffects, TECHS } from "@/sim/research";
import { fmt } from "@/lib/format";
import { useMissionStore } from "@/state/mission";
import { Meter, SectionLabel, StatusDot } from "../primitives";
import { Callout, OverlayShell } from "./OverlayShell";
import { cn } from "@/lib/utils";

export function Research() {
  const mission = useMissionStore((s) => s.mission);
  const unlockTech = useMissionStore((s) => s.unlockTech);
  const setResearchFocus = useMissionStore((s) => s.setResearchFocus);

  const effects = useMemo(
    () => researchEffects(mission?.research.unlocked ?? []),
    [mission?.research.unlocked],
  );

  if (!mission) return null;
  const focus = mission.research.active;
  const focusTech = TECHS.find((tech) => tech.id === focus);

  const handleUnlock = (id: string) => {
    const result = unlockTech(id);
    if (result.ok) toast.success("Technology deployed across the outpost");
    else toast.error("Cannot deploy technology", { description: result.reason });
  };

  return (
    <OverlayShell
      eyebrow="Research & development"
      title="Engineering the next capability"
      description="Research points are produced by laboratories, geology stations, communications and environmental monitoring. Spending them retrofits real parameters in the simulation."
      wide
    >
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="stat-tile">
          <p className="eyebrow text-[8.5px]">Research points</p>
          <p className="data mt-1 text-lg">{fmt(mission.research.points, 1)}</p>
        </div>
        <div className="stat-tile">
          <p className="eyebrow text-[8.5px]">Accrual rate</p>
          <p className="data mt-1 text-lg">{fmt(mission.flows.researchPerDay, 2)}</p>
          <p className="mt-0.5 text-[8.5px] text-muted-foreground">points per sol</p>
        </div>
        <div className="stat-tile">
          <p className="eyebrow text-[8.5px]">Technologies</p>
          <p className="data mt-1 text-lg">{mission.research.unlocked.length}</p>
          <p className="mt-0.5 text-[8.5px] text-muted-foreground">of {TECHS.length} available</p>
        </div>
        <div className="stat-tile">
          <p className="eyebrow text-[8.5px]">Active programme</p>
          <p className="mt-1 truncate text-[11px] text-foreground/85">
            {focusTech?.name ?? "None selected"}
          </p>
          <Meter
            value={(mission.research.progress ?? 0) * 100}
            tone="accent"
            className="mt-1.5"
            height="h-1"
          />
        </div>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_240px]">
        <div className="grid gap-2 sm:grid-cols-2">
          {TECHS.map((tech) => {
            const unlocked = mission.research.unlocked.includes(tech.id);
            const prereqMet = tech.requires.every((req) =>
              mission.research.unlocked.includes(req),
            );
            const affordable =
              mission.research.points >= tech.cost && prereqMet && !unlocked;
            return (
              <div
                key={tech.id}
                className={cn(
                  "rounded-xl border p-3",
                  unlocked
                    ? "border-[#74c9a4]/20 bg-[#74c9a4]/[0.035]"
                    : "border-white/[0.07] bg-white/[0.015]",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground">
                      {tech.area}
                    </p>
                    <h3 className="display mt-1 text-[12.5px] text-foreground">{tech.name}</h3>
                  </div>
                  {unlocked ? (
                    <span className="flex items-center gap-1 text-[9px] text-[#74c9a4]">
                      <Check className="size-3" /> deployed
                    </span>
                  ) : (
                    <span className="data text-[10px] text-muted-foreground">{tech.cost} RP</span>
                  )}
                </div>
                <p className="mt-1.5 text-[10px] leading-4 text-muted-foreground">{tech.summary}</p>
                <p className="mt-1.5 rounded-md bg-[#6fd9e4]/[0.06] px-2 py-1 text-[9.5px] text-[#9fe7ef]">
                  {tech.benefit}
                </p>
                <p className="mt-1.5 line-clamp-2 text-[9px] leading-4 text-muted-foreground/75">
                  {tech.science}
                </p>

                {tech.requires.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {tech.requires.map((req) => (
                      <span
                        key={req}
                        className={cn(
                          "chip border-white/[0.07] bg-white/[0.02] text-[8px]",
                          mission.research.unlocked.includes(req)
                            ? "text-[#74c9a4]"
                            : "text-muted-foreground",
                        )}
                      >
                        {mission.research.unlocked.includes(req) ? (
                          <Check className="size-2.5" />
                        ) : (
                          <Lock className="size-2.5" />
                        )}
                        {TECHS.find((t) => t.id === req)?.name ?? req}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-2.5 flex items-center gap-1.5">
                  {!unlocked && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className={cn(
                        "h-7 gap-1 px-2 text-[9px]",
                        focus === tech.id && "text-[#9fe7ef]",
                      )}
                      onClick={() => setResearchFocus(focus === tech.id ? null : tech.id)}
                    >
                      <Target className="size-3" />
                      {focus === tech.id ? "Focused" : "Focus"}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    className="ml-auto h-7 gap-1 px-2.5 text-[9px]"
                    disabled={!affordable}
                    onClick={() => handleUnlock(tech.id)}
                  >
                    {unlocked ? (
                      <>
                        <Check className="size-3" /> Complete
                      </>
                    ) : (
                      <>
                        <FlaskConical className="size-3" /> Deploy
                      </>
                    )}
                  </Button>
                </div>
                {!unlocked && !prereqMet && (
                  <p className="mt-1 text-[8.5px] text-[#e7b45b]">Prerequisites incomplete</p>
                )}
                {!unlocked && prereqMet && mission.research.points < tech.cost && (
                  <p className="mt-1 text-[8.5px] text-muted-foreground">
                    {fmt(tech.cost - mission.research.points, 1)} RP short
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <aside className="space-y-2.5">
          <Callout tone="accent" title="What research changes">
            Solar efficiency {Math.round((effects.solar - 1) * 100)}% · battery capacity{" "}
            {Math.round((effects.battery - 1) * 100)}% · recycler +{Math.round(effects.recycler * 100)} pts ·
            crop yield {Math.round((effects.food - 1) * 100)}% · heating{" "}
            {Math.round((effects.heating - 1) * 100)}% · wear {Math.round((1 - effects.wear) * 100)}% lower.
          </Callout>
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
            <SectionLabel>Why points accrue slowly</SectionLabel>
            <p className="mt-2 text-[10px] leading-4 text-muted-foreground">
              Research is limited by laboratory throughput, crew time and power. A brownout
              curtails research before it curtails life support, so a struggling base cannot
              research its way out of a power deficit.
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
            <SectionLabel>Deployed capabilities</SectionLabel>
            {mission.research.unlocked.length === 0 ? (
              <p className="mt-2 text-[10px] leading-4 text-muted-foreground">
                None yet. Focus a programme from the list, then deploy it once enough points have
                accumulated.
              </p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {mission.research.unlocked.map((id) => (
                  <li key={id} className="flex items-start gap-1.5 text-[10px] leading-4 text-foreground/80">
                    <StatusDot tone="ok" className="mt-1.5" />
                    {TECHS.find((t) => t.id === id)?.name ?? id}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </OverlayShell>
  );
}
