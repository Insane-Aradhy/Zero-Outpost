import {
  Battery,
  BatteryCharging,
  Droplets,
  Leaf,
  Radiation,
  Sun,
  Thermometer,
  Wind,
  Zap,
} from "lucide-react";
import { useMissionStore } from "@/state/mission";
import { useUIStore } from "@/state/ui";
import { clockLabel, fmt } from "@/lib/format";
import { Meter, SectionLabel, SeverityIcon, StatusDot, toneForPercent, type Tone } from "./primitives";

function Row({
  icon,
  label,
  value,
  hint,
  percent,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint: string;
  percent: number;
  tone: Tone;
}) {
  return (
    <div className="rounded-xl border border-white/[0.055] bg-white/[0.018] px-2.5 py-2 transition-colors hover:bg-white/[0.03]">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.13em] text-muted-foreground">
          {icon}
          {label}
        </span>
        <span className="data text-[11px] text-foreground">{value}</span>
      </div>
      <Meter value={percent} tone={tone} className="mt-2" height="h-1" />
      <p className="mt-1.5 truncate text-[9.5px] leading-4 text-muted-foreground/90">{hint}</p>
    </div>
  );
}

export function ResourceRail() {
  const mission = useMissionStore((s) => s.mission);
  const openView = useUIStore((s) => s.openView);
  if (!mission) return null;

  const r = mission.resources;
  const f = mission.flows;
  const batteryPct = (r.batteryKWh / Math.max(1, r.batteryCapKWh)) * 100;
  const waterPct = (r.waterL / Math.max(1, r.waterCapL)) * 100;
  const oxygenPct = (r.oxygenKg / Math.max(1, r.oxygenCapKg)) * 100;
  const foodPct = (r.foodKg / Math.max(1, r.foodCapKg)) * 100;

  const powerTone: Tone =
    f.deficitKw > 0.5 ? "bad" : f.powerGenKw < f.powerDemandKw ? "warn" : "ok";
  const co2Tone: Tone = f.co2Ppm > 8000 ? "bad" : f.co2Ppm > 4000 ? "warn" : "ok";
  const crewTone: Tone = mission.crewHealth < 40 ? "bad" : mission.crewHealth < 65 ? "warn" : "ok";
  const recentAlerts = [...mission.alerts]
    .filter((a) => a.severity !== "info")
    .slice(-3)
    .reverse();

  const stormActive = mission.env.stormHours > 0;
  const spActive = mission.env.spHours > 0;

  return (
    <aside
      data-tour="resources"
      className="panel pointer-events-auto flex max-h-[calc(100%-1.5rem)] w-[246px] flex-col overflow-hidden"
      aria-label="Outpost resource telemetry"
    >
      <div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-2.5">
        <SectionLabel>Telemetry</SectionLabel>
        <span className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
          <StatusDot
            tone={mission.status === "active" ? "accent" : mission.status === "failed" ? "bad" : "ok"}
            pulse={mission.status === "active"}
          />
          live
        </span>
      </div>

      <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-2 py-2">
        <Row
          icon={<Zap className="size-3" />}
          label="Power"
          value={`${fmt(f.powerGenKw, 1)} kW`}
          hint={
            f.deficitKw > 0.4
              ? `${fmt(f.deficitKw, 1)} kW unserved · load shedding`
              : `Demand ${fmt(f.powerDemandKw, 1)} kW · ${f.powerGenKw >= f.powerDemandKw ? "surplus" : "battery assist"}`
          }
          percent={(f.powerGenKw / Math.max(1, f.powerDemandKw)) * 100}
          tone={powerTone}
        />
        <Row
          icon={<BatteryCharging className="size-3" />}
          label="Battery"
          value={`${Math.round(batteryPct)}%`}
          hint={`${fmt(r.batteryKWh)} / ${fmt(r.batteryCapKWh)} kWh · ${
            f.batteryDeltaKw >= 0
              ? `+${fmt(f.batteryDeltaKw, 1)} kW charge`
              : `${fmt(f.batteryDeltaKw, 1)} kW discharge`
          }`}
          percent={batteryPct}
          tone={toneForPercent(batteryPct, 35, 18)}
        />
        <Row
          icon={<Droplets className="size-3" />}
          label="Water"
          value={`${Math.round(waterPct)}%`}
          hint={`${fmt(r.waterL)} L of ${fmt(r.waterCapL)} · ${f.waterMarginPct >= 0 ? "+" : ""}${fmt(f.waterMarginPct)}% daily`}
          percent={waterPct}
          tone={toneForPercent(waterPct, 40, 20)}
        />
        <Row
          icon={<Wind className="size-3" />}
          label="Oxygen"
          value={`${fmt(r.oxygenKg, 1)} kg`}
          hint={`CO₂ ${fmt(f.co2Ppm)} ppm · ${fmt(f.oxygenProducedKgPerDay, 1)} kg/sol produced`}
          percent={oxygenPct}
          tone={oxygenPct < 20 ? "bad" : co2Tone}
        />
        <Row
          icon={<Leaf className="size-3" />}
          label="Food"
          value={`${fmt(r.foodKg, 0)} kg`}
          hint={`${fmt(f.foodProducedKgPerDay, 1)} produced · ${fmt(f.foodConsumedKgPerDay, 1)} consumed kg/sol`}
          percent={foodPct}
          tone={toneForPercent(foodPct, 30, 15)}
        />
        <Row
          icon={<Battery className="size-3" />}
          label="Crew"
          value={`${Math.round(mission.crewHealth)}%`}
          hint={`${mission.crewCount} crew · ${fmt(mission.radiationDose, 0)} mSv dose · ${fmt(mission.env.habitatTempC, 1)}°C`}
          percent={mission.crewHealth}
          tone={crewTone}
        />

        <div className="grid grid-cols-2 gap-1.5 pt-0.5">
          <div className="rounded-lg border border-white/[0.055] bg-white/[0.018] px-2 py-1.5">
            <p className="flex items-center gap-1 text-[8.5px] uppercase tracking-[0.12em] text-muted-foreground">
              <Sun className="size-2.5" /> Surface
            </p>
            <p className="data mt-1 text-[11px] text-foreground">
              {fmt(mission.env.outsideTempC, 0)}°C
            </p>
            <p className="mt-0.5 text-[8.5px] text-muted-foreground">
              {mission.env.sun > 0.05 ? "Daylight" : "Night"} · {clockLabel(mission.hour)}
            </p>
          </div>
          <div className="rounded-lg border border-white/[0.055] bg-white/[0.018] px-2 py-1.5">
            <p className="flex items-center gap-1 text-[8.5px] uppercase tracking-[0.12em] text-muted-foreground">
              <Radiation className="size-2.5" /> Shielding
            </p>
            <p className="data mt-1 text-[11px] text-foreground">
              {fmt(f.shieldFactor * 100, 0)}%
            </p>
            <p className="mt-0.5 text-[8.5px] text-muted-foreground">
              {spActive ? "Particle event" : "Ambient"}
            </p>
          </div>
        </div>

        {(stormActive || spActive || mission.env.dust > 0.25) && (
          <div className="rounded-lg border border-[#e7b45b]/20 bg-[#e7b45b]/[0.06] px-2.5 py-2">
            <p className="flex items-center gap-1.5 text-[9px] font-medium uppercase tracking-[0.13em] text-[#e7b45b]">
              <Thermometer className="size-3" /> Environmental warning
            </p>
            <p className="mt-1 text-[9.5px] leading-4 text-[#d7c4a1]">
              {spActive
                ? `Solar particle event · ${Math.round(mission.env.spHours)} h remaining. Crew dose rising.`
                : stormActive
                  ? `Dust storm · array attenuation ${Math.round(mission.env.stormIntensity * 100)}% · ${Math.round(mission.env.stormHours)} h remaining.`
                  : `Array soiling at ${Math.round(mission.env.dust * 100)}% — cleaning restores generation.`}
            </p>
          </div>
        )}
      </div>

      <div className="border-t border-white/[0.06] px-2 py-2">
        <button
          type="button"
          onClick={() => openView("autopsy")}
          className="flex w-full items-center justify-between rounded-lg px-1.5 py-1 text-left transition-colors hover:bg-white/[0.03]"
        >
          <span className="text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
            Alert centre
          </span>
          <span className="data text-[9px] text-muted-foreground">
            {recentAlerts.length > 0 ? `${recentAlerts.length} recent` : "clear"}
          </span>
        </button>
        <div className="mt-1 space-y-1">
          {recentAlerts.length === 0 ? (
            <p className="px-1.5 pb-1 text-[9.5px] leading-4 text-muted-foreground/70">
              No active warnings. All logged systems inside expected bands.
            </p>
          ) : (
            recentAlerts.map((alert) => (
              <button
                key={alert.id}
                type="button"
                onClick={() => openView("autopsy")}
                className="flex w-full items-start gap-2 rounded-lg px-1.5 py-1.5 text-left transition-colors hover:bg-white/[0.03]"
              >
                <span className="mt-1">
                  <SeverityIcon severity={alert.severity} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[10px] text-foreground/90">{alert.title}</span>
                  <span className="data block text-[8.5px] text-muted-foreground">
                    Sol {alert.sol} · {alert.system}
                  </span>
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </aside>
  );
}
