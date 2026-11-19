import { useState } from "react";
import { FlaskConical, Play, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { useMissionStore } from "@/state/mission";
import type { WhatIfMetrics } from "@/sim/engine";
import { Callout, OverlayShell } from "./OverlayShell";
import { StatusDot } from "../primitives";
import { cn } from "@/lib/utils";

const ROWS: {
  key: keyof WhatIfMetrics;
  label: string;
  unit: string;
  digits?: number;
  better?: "higher" | "lower";
}[] = [
  { key: "finalHealth", label: "Crew health", unit: "%", digits: 0, better: "higher" },
  { key: "minBatteryPct", label: "Minimum battery", unit: "%", digits: 0, better: "higher" },
  { key: "avgPowerMarginPct", label: "Average power margin", unit: "%", digits: 0, better: "higher" },
  { key: "finalWaterPct", label: "Final water reserve", unit: "%", digits: 0, better: "higher" },
  { key: "finalFoodPct", label: "Final food reserve", unit: "%", digits: 0, better: "higher" },
  { key: "foodMarginPct", label: "Food margin", unit: "%", digits: 0, better: "higher" },
  { key: "waterMarginPct", label: "Water margin", unit: "%", digits: 0, better: "higher" },
  { key: "dose", label: "Cumulative dose", unit: " mSv", digits: 0, better: "lower" },
  { key: "sols", label: "Sols simulated", unit: "", digits: 0, better: "higher" },
];

export function WhatIf() {
  const mission = useMissionStore((s) => s.mission);
  const result = useMissionStore((s) => s.whatIf);
  const compute = useMissionStore((s) => s.computeWhatIf);
  const clear = useMissionStore((s) => s.clearWhatIf);
  const [crewDelta, setCrewDelta] = useState(0);
  const [solar, setSolar] = useState(1);
  const [recycle, setRecycle] = useState(0);
  const [greenhouses, setGreenhouses] = useState(0);
  const [horizon, setHorizon] = useState(30);

  if (!mission) return null;

  const reset = () => {
    setCrewDelta(0);
    setSolar(1);
    setRecycle(0);
    setGreenhouses(0);
    setHorizon(30);
    clear();
  };

  return (
    <OverlayShell
      eyebrow="Digital twin · what-if laboratory"
      title="Run a second future"
      description="This clones the current mission state and simulates it forward. Nothing is written back to the live outpost unless you explicitly start a new mission."
      wide
      extraWide
    >
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <div className="space-y-3">
          <Callout tone="accent" title="Sandbox">
            Clone of {mission.id} at Sol {mission.sol}. Experimental runs cannot overwrite the live
            mission, its alerts or its history.
          </Callout>

          <div className="rounded-xl border border-white/[0.07] bg-white/[0.015] p-3">
            <div className="flex items-center justify-between">
              <p className="text-[10px] text-foreground/85">Crew size change</p>
              <span className="data text-[10px] text-muted-foreground">
                {crewDelta >= 0 ? "+" : ""}
                {crewDelta}
              </span>
            </div>
            <Slider
              className="mt-2"
              min={-3}
              max={6}
              step={1}
              value={[crewDelta]}
              onValueChange={([value]) => setCrewDelta(value)}
              aria-label="Crew size change"
            />
            <p className="mt-1 text-[9px] text-muted-foreground">
              Crew {mission.crewCount} → {Math.max(1, mission.crewCount + crewDelta)}. Food demand{" "}
              {(Math.max(1, mission.crewCount + crewDelta) * 1.8).toFixed(1)} kg/sol.
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-white/[0.015] p-3">
            <div className="flex items-center justify-between">
              <p className="text-[10px] text-foreground/85">Solar generation</p>
              <span className="data text-[10px] text-muted-foreground">{Math.round(solar * 100)}%</span>
            </div>
            <Slider
              className="mt-2"
              min={0.4}
              max={1.3}
              step={0.05}
              value={[solar]}
              onValueChange={([value]) => setSolar(value)}
              aria-label="Solar generation multiplier"
            />
            <p className="mt-1 text-[9px] text-muted-foreground">
              Models a degraded array field or an efficiency upgrade.
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-white/[0.015] p-3">
            <div className="flex items-center justify-between">
              <p className="text-[10px] text-foreground/85">Water recovery bonus</p>
              <span className="data text-[10px] text-muted-foreground">
                +{Math.round(recycle * 100)} pts
              </span>
            </div>
            <Slider
              className="mt-2"
              min={0}
              max={0.06}
              step={0.01}
              value={[recycle]}
              onValueChange={([value]) => setRecycle(value)}
              aria-label="Water recovery bonus"
            />
            <p className="mt-1 text-[9px] text-muted-foreground">Added to the recycler's recovery efficiency.</p>
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-white/[0.015] p-3">
            <div className="flex items-center justify-between">
              <p className="text-[10px] text-foreground/85">Extra greenhouses</p>
              <span className="data text-[10px] text-muted-foreground">+{greenhouses}</span>
            </div>
            <Slider
              className="mt-2"
              min={0}
              max={3}
              step={1}
              value={[greenhouses]}
              onValueChange={([value]) => setGreenhouses(value)}
              aria-label="Extra greenhouses"
            />
            <p className="mt-1 text-[9px] text-muted-foreground">
              Adds fully commissioned modules to the clone, with their real power and water demand.
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-white/[0.015] p-3">
            <div className="flex items-center justify-between">
              <p className="text-[10px] text-foreground/85">Additional sols to simulate</p>
              <span className="data text-[10px] text-muted-foreground">+{horizon} sols</span>
            </div>
            <Slider
              className="mt-2"
              min={10}
              max={120}
              step={10}
              value={[horizon]}
              onValueChange={([value]) => setHorizon(value)}
              aria-label="Simulation horizon"
            />
          </div>

          <div className="flex gap-2">
            <Button
              className="h-9 flex-1 gap-1.5 text-[10px]"
              onClick={() => compute({ crewDelta, solarMultiplier: solar, recyclingBonus: recycle, extraGreenhouse: greenhouses, horizonSols: horizon })}
            >
              <Play className="size-3.5" /> Run simulation
            </Button>
            <Button variant="outline" className="h-9 gap-1.5 text-[10px]" onClick={reset}>
              <RotateCcw className="size-3.5" /> Reset
            </Button>
          </div>
        </div>

        <div>
          {!result ? (
            <div className="flex h-full min-h-[320px] flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[0.012] p-8 text-center">
              <Sparkles className="size-6 text-[#6fd9e4]/70" />
              <p className="mt-3 text-sm font-medium text-foreground">Design an experiment</p>
              <p className="mt-1.5 max-w-sm text-[11px] leading-5 text-muted-foreground">
                Change crew, generation, recycling or agricultural capacity, then run a simulated
                future. Results show system-level consequences, not just the variable you changed.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid gap-2 sm:grid-cols-2">
                {(
                  [
                    { label: "Baseline design", metrics: result.baseline },
                    { label: "Modified design", metrics: result.modified },
                  ] as const
                ).map((entry) => (
                  <div
                    key={entry.label}
                    className="rounded-xl border border-white/[0.07] bg-white/[0.015] p-3"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                        {entry.label}
                      </p>
                      <span
                        className={cn(
                          "chip border-white/10 text-[8.5px]",
                          entry.metrics.outcome === "stable" && "text-[#74c9a4]",
                          entry.metrics.outcome === "marginal" && "text-[#e7b45b]",
                          entry.metrics.outcome === "failure" && "text-[#f0726f]",
                        )}
                      >
                        <StatusDot
                          tone={
                            entry.metrics.outcome === "stable"
                              ? "ok"
                              : entry.metrics.outcome === "marginal"
                                ? "warn"
                                : "bad"
                          }
                        />
                        {entry.metrics.outcome}
                      </span>
                    </div>
                    <p className="data mt-2 text-2xl text-foreground">
                      {Math.round(entry.metrics.finalHealth)}%
                    </p>
                    <p className="text-[9px] text-muted-foreground">final crew health</p>
                    <div className="mt-2 grid grid-cols-2 gap-1.5 text-[9px]">
                      <span className="text-muted-foreground">
                        Battery min{" "}
                        <span className="data text-foreground">
                          {Math.round(entry.metrics.minBatteryPct)}%
                        </span>
                      </span>
                      <span className="text-muted-foreground">
                        Water{" "}
                        <span className="data text-foreground">
                          {Math.round(entry.metrics.finalWaterPct)}%
                        </span>
                      </span>
                      <span className="text-muted-foreground">
                        Food{" "}
                        <span className="data text-foreground">
                          {Math.round(entry.metrics.finalFoodPct)}%
                        </span>
                      </span>
                      <span className="text-muted-foreground">
                        Dose{" "}
                        <span className="data text-foreground">
                          {Math.round(entry.metrics.dose)} mSv
                        </span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="overflow-hidden rounded-xl border border-white/[0.07]">
                <table className="w-full text-left text-[10px]">
                  <thead className="bg-white/[0.025] text-[8.5px] uppercase tracking-[0.12em] text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 font-medium">Metric</th>
                      <th className="px-3 py-2 font-medium">Baseline</th>
                      <th className="px-3 py-2 font-medium">Modified</th>
                      <th className="px-3 py-2 text-right font-medium">Δ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ROWS.map((row) => {
                      const base = result.baseline[row.key] as number;
                      const mod = result.modified[row.key] as number;
                      const delta = mod - base;
                      const positive =
                        row.better === "lower" ? delta < 0 : delta > 0;
                      const neutral = Math.abs(delta) < 0.05;
                      return (
                        <tr key={row.key} className="border-t border-white/[0.05]">
                          <td className="px-3 py-1.5 text-muted-foreground">{row.label}</td>
                          <td className="data px-3 py-1.5 text-foreground/80">
                            {base.toFixed(row.digits ?? 0)}
                            {row.unit}
                          </td>
                          <td className="data px-3 py-1.5 text-foreground">
                            {mod.toFixed(row.digits ?? 0)}
                            {row.unit}
                          </td>
                          <td
                            className={cn(
                              "data px-3 py-1.5 text-right",
                              neutral
                                ? "text-muted-foreground"
                                : positive
                                  ? "text-[#74c9a4]"
                                  : "text-[#f0726f]",
                            )}
                          >
                            {delta >= 0 ? "+" : ""}
                            {delta.toFixed(row.digits ?? 0)}
                            {row.unit}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl border border-white/[0.07] bg-white/[0.015] p-3">
                <div className="flex items-center gap-1.5">
                  <FlaskConical className="size-3.5 text-[#6fd9e4]" />
                  <p className="eyebrow text-[8.5px]">Simulation findings</p>
                </div>
                <ul className="mt-2 space-y-1.5">
                  {result.narrative.map((line) => (
                    <li key={line} className="flex items-start gap-1.5 text-[10px] leading-4 text-muted-foreground">
                      <span className="mt-1.5 size-1 shrink-0 rounded-full bg-[#6fd9e4]/70" />
                      {line}
                    </li>
                  ))}
                </ul>
              </div>

              <p className="text-[9px] leading-4 text-muted-foreground/80">
                Horizon: {result.horizonSols} sols beyond Sol {mission.sol}. The clone retains
                current wear, dust and research state, then advances with the same fixed-timestep
                engine.
              </p>
            </div>
          )}
        </div>
      </div>
    </OverlayShell>
  );
}
