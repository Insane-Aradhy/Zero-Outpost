import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, FileJson } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { evaluateMission } from "@/sim/engine";
import { downloadText, fmt } from "@/lib/format";
import { useMissionStore } from "@/state/mission";
import { useUIStore, type AnalyticsTab } from "@/state/ui";
import { EmptyState, SectionLabel, Stat } from "../primitives";
import { OverlayShell } from "./OverlayShell";
import { cn } from "@/lib/utils";

const TABS: { id: AnalyticsTab; label: string }[] = [
  { id: "power", label: "Power" },
  { id: "water", label: "Water" },
  { id: "environment", label: "Environment" },
  { id: "agriculture", label: "Agriculture" },
];

const RANGES = [
  { id: "all", label: "Full mission", sols: 99999 },
  { id: "20", label: "Last 20 sols", sols: 20 },
  { id: "50", label: "Last 50 sols", sols: 50 },
];

const axis = { stroke: "#7f8fa0", fontSize: 9, tickLine: false, axisLine: false };
const grid = { stroke: "rgba(226,238,250,0.06)", strokeDasharray: "3 6" };
const tooltipStyle = {
  background: "#0b121a",
  border: "1px solid rgba(226,238,250,0.12)",
  borderRadius: 10,
  fontSize: 10,
  color: "#e8eef4",
  boxShadow: "0 20px 40px -20px rgba(0,0,0,0.9)",
};

export function Analytics() {
  const mission = useMissionStore((s) => s.mission);
  const tab = useUIStore((s) => s.analyticsTab);
  const setTab = useUIStore((s) => s.setAnalyticsTab);
  const [range, setRange] = useState("all");

  const samples = useMemo(() => {
    if (!mission) return [];
    const limit = RANGES.find((r) => r.id === range)?.sols ?? 99999;
    return mission.history.filter((sample) => sample.sol >= mission.sol - limit);
  }, [mission, range]);

  if (!mission) return null;

  const avg = (values: number[]) =>
    values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
  const minBattery = samples.length ? Math.min(...samples.map((s) => s.batteryPct)) : 0;
  const powerCoverage = samples.length
    ? (samples.filter((s) => s.powerGenKw + 2 >= s.powerDemandKw).length / samples.length) * 100
    : 0;
  const waterDelta =
    samples.length > 1 ? samples[samples.length - 1].waterL - samples[0].waterL : 0;
  const foodRatio = (() => {
    const produced = samples.reduce((a, s) => a + s.foodProduced, 0);
    const consumed = samples.reduce((a, s) => a + s.foodConsumed, 0);
    return consumed > 0 ? (produced / consumed) * 100 : 0;
  })();
  const tempRange = samples.length
    ? `${Math.min(...samples.map((s) => s.tempC)).toFixed(0)}–${Math.max(...samples.map((s) => s.tempC)).toFixed(0)} °C`
    : "—";

  const exportHistory = () => {
    const header = "sol,battery_pct,water_l,water_pct,oxygen_kg,food_kg,crew_health,radiation_msv,power_gen_kw,power_demand_kw,food_produced_kg_sol,food_consumed_kg_sol,temp_c,co2_ppm";
    const rows = mission.history.map((s) =>
      [
        s.sol,
        s.batteryPct,
        s.waterL,
        s.waterPct,
        s.oxygenKg,
        s.foodKg,
        s.crewHealth,
        s.radiation,
        s.powerGenKw,
        s.powerDemandKw,
        s.foodProduced,
        s.foodConsumed,
        s.tempC,
        s.co2Ppm,
      ].join(","),
    );
    downloadText(
      `${mission.id}-history.csv`,
      [header, ...rows].join("\n"),
      "text/csv",
    );
    toast.success("History exported", { description: `${mission.history.length} samples` });
  };

  const exportReport = () => {
    const evaluation = evaluateMission(mission);
    const report = {
      format: "outpost-zero/report",
      generatedAt: new Date().toISOString(),
      mission: {
        id: mission.id,
        scenario: mission.scenarioName,
        planet: mission.planet,
        site: mission.site,
        sol: mission.sol,
        durationSols: mission.durationSols,
        crew: mission.crewCount,
        status: mission.status,
        outcome: mission.outcome,
      },
      evaluation,
      objectives: mission.objectives,
      resources: mission.resources,
      flows: mission.flows,
      modules: mission.modules.map((m) => ({
        kind: m.kind,
        health: m.health,
        enabled: m.enabled,
        position: [m.x, m.z],
      })),
      research: mission.research,
      events: mission.events,
      alerts: mission.alerts,
      history: mission.history,
    };
    downloadText(`${mission.id}-report.json`, JSON.stringify(report, null, 2));
    toast.success("Mission report exported");
  };

  return (
    <OverlayShell
      eyebrow="Performance analytics"
      title="Measured, not decorative"
      description="Every point below is logged from the simulation every six simulated hours. Charts are silent until the mission has run."
      wide
      extraWide
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center rounded-lg border border-white/[0.08] bg-white/[0.02] p-0.5">
          {TABS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => setTab(entry.id)}
              className={cn(
                "rounded-md px-2.5 py-1.5 text-[10px] transition-colors",
                tab === entry.id
                  ? "bg-[#6fd9e4]/12 text-[#9fe7ef]"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {entry.label}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1">
          {RANGES.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => setRange(entry.id)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[9px] transition-colors",
                range === entry.id
                  ? "border-[#6fd9e4]/30 bg-[#6fd9e4]/10 text-[#9fe7ef]"
                  : "border-white/[0.08] text-muted-foreground hover:text-foreground",
              )}
            >
              {entry.label}
            </button>
          ))}
          <Button variant="outline" size="sm" className="ml-1 h-7 gap-1 px-2 text-[9px]" onClick={exportHistory}>
            <Download className="size-3" /> CSV
          </Button>
          <Button variant="outline" size="sm" className="h-7 gap-1 px-2 text-[9px]" onClick={exportReport}>
            <FileJson className="size-3" /> Report
          </Button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Battery minimum" value={`${Math.round(minBattery)}%`} hint="Lowest state of charge" />
        <Stat label="Power coverage" value={`${Math.round(powerCoverage)}%`} hint="Samples with generation meeting demand" />
        <Stat
          label="Water change"
          value={`${waterDelta >= 0 ? "+" : ""}${fmt(waterDelta)} L`}
          hint="Across the selected window"
        />
        <Stat label="Food self-sufficiency" value={`${Math.round(foodRatio)}%`} hint="Produced vs consumed" />
      </div>

      {samples.length < 2 ? (
        <div className="mt-4">
          <EmptyState
            title="No logged samples yet"
            description="The engine records a sample every six simulated hours. Advance the mission clock and this workspace will fill with real measurements."
          />
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
            <SectionLabel>{TABS.find((t) => t.id === tab)?.label} history</SectionLabel>
            <div className="mt-3 h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {tab === "power" ? (
                  <ComposedChart data={samples} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="genFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#6fd9e4" stopOpacity={0.32} />
                        <stop offset="100%" stopColor="#6fd9e4" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid {...grid} />
                    <XAxis dataKey="sol" {...axis} />
                    <YAxis {...axis} unit=" kW" width={52} />
                    <ChartTooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: 9, color: "#94a3b4" }} />
                    <Area type="monotone" dataKey="powerGenKw" name="Generation kW" stroke="#6fd9e4" fill="url(#genFill)" strokeWidth={1.4} />
                    <Line type="monotone" dataKey="powerDemandKw" name="Demand kW" stroke="#e7b45b" strokeWidth={1.4} dot={false} />
                    <Line type="monotone" dataKey="batteryPct" name="Battery %" stroke="#8ba6d9" strokeWidth={1.2} dot={false} yAxisId={1} />
                    <YAxis yAxisId={1} orientation="right" {...axis} unit="%" width={38} domain={[0, 100]} />
                  </ComposedChart>
                ) : tab === "water" ? (
                  <AreaChart data={samples} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="waterFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#8ba6d9" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#8ba6d9" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid {...grid} />
                    <XAxis dataKey="sol" {...axis} />
                    <YAxis {...axis} unit=" L" width={56} />
                    <ChartTooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: 9, color: "#94a3b4" }} />
                    <Area type="monotone" dataKey="waterL" name="Stored water L" stroke="#8ba6d9" fill="url(#waterFill)" strokeWidth={1.4} />
                    <Line type="monotone" dataKey="waterPct" name="Stored %" stroke="#6fd9e4" strokeWidth={1.2} dot={false} yAxisId={1} />
                    <YAxis yAxisId={1} orientation="right" {...axis} unit="%" width={38} domain={[0, 100]} />
                  </AreaChart>
                ) : tab === "environment" ? (
                  <ComposedChart data={samples} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                    <CartesianGrid {...grid} />
                    <XAxis dataKey="sol" {...axis} />
                    <YAxis {...axis} unit=" °C" width={48} />
                    <ChartTooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: 9, color: "#94a3b4" }} />
                    <Line type="monotone" dataKey="tempC" name="Habitat °C" stroke="#e7b45b" strokeWidth={1.4} dot={false} />
                    <Line type="monotone" dataKey="co2Ppm" name="CO₂ ppm" stroke="#f0726f" strokeWidth={1.3} dot={false} yAxisId={1} />
                    <YAxis yAxisId={1} orientation="right" {...axis} width={46} />
                    <Line type="monotone" dataKey="radiation" name="Dose mSv" stroke="#8ba6d9" strokeWidth={1.1} dot={false} yAxisId={2} />
                    <YAxis yAxisId={2} orientation="right" {...axis} width={40} />
                  </ComposedChart>
                ) : (
                  <ComposedChart data={samples} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                    <CartesianGrid {...grid} />
                    <XAxis dataKey="sol" {...axis} />
                    <YAxis {...axis} unit=" kg" width={50} />
                    <ChartTooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: 9, color: "#94a3b4" }} />
                    <Area type="monotone" dataKey="foodKg" name="Stored food kg" stroke="#74c9a4" fill="#74c9a41f" strokeWidth={1.4} />
                    <Line type="monotone" dataKey="foodProduced" name="Produced kg/sol" stroke="#6fd9e4" strokeWidth={1.2} dot={false} />
                    <Line type="monotone" dataKey="foodConsumed" name="Consumed kg/sol" stroke="#f0726f" strokeWidth={1.2} dot={false} />
                  </ComposedChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
              <SectionLabel>Crew health &amp; dose</SectionLabel>
              <div className="mt-3 h-36">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={samples} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
                    <defs>
                      <linearGradient id="healthFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#74c9a4" stopOpacity={0.3} />
                        <stop offset="100%" stopColor="#74c9a4" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid {...grid} />
                    <XAxis dataKey="sol" {...axis} />
                    <YAxis {...axis} domain={[0, 100]} width={34} />
                    <ChartTooltip contentStyle={tooltipStyle} />
                    <Area type="monotone" dataKey="crewHealth" name="Health %" stroke="#74c9a4" fill="url(#healthFill)" strokeWidth={1.4} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
              <SectionLabel>Thermal &amp; CO₂ envelope</SectionLabel>
              <div className="mt-3 h-36">
                <LineChart data={samples} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
                  <CartesianGrid {...grid} />
                  <XAxis dataKey="sol" {...axis} />
                  <YAxis {...axis} width={34} />
                  <ChartTooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="tempC" name="Habitat °C" stroke="#e7b45b" strokeWidth={1.3} dot={false} />
                  <Line type="monotone" dataKey="co2Ppm" name="CO₂ ppm" stroke="#6fd9e4" strokeWidth={1.1} dot={false} />
                </LineChart>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-white/[0.06] pt-2 text-[9px] text-muted-foreground">
            <span>{samples.length} samples</span>
            <span>Window: Sol {samples[0].sol}–{samples[samples.length - 1].sol}</span>
            <span>Habitat temperature range {tempRange}</span>
            <span>Average battery {Math.round(avg(samples.map((s) => s.batteryPct)))}%</span>
            <span className="ml-auto">Sample interval 6 h · units documented in Knowledge centre</span>
          </div>
        </div>
      )}
    </OverlayShell>
  );
}
