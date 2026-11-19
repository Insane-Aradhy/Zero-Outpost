import { useState } from "react";
import { Bell, CircleHelp, Moon, Pause, Play, Sun, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { scenarioById } from "@/sim/scenarios";
import { clockLabel, fmt, solLabel } from "@/lib/format";
import { useMissionStore } from "@/state/mission";
import { useUIStore } from "@/state/ui";
import { SeverityIcon, StatusDot } from "./primitives";
import { cn } from "@/lib/utils";

const SPEEDS: { value: 1 | 4 | 16; label: string }[] = [
  { value: 1, label: "1×" },
  { value: 4, label: "4×" },
  { value: 16, label: "16×" },
];

export function Timeline() {
  const mission = useMissionStore((s) => s.mission);
  const paused = useMissionStore((s) => s.paused);
  const speed = useMissionStore((s) => s.speed);
  const setSpeed = useMissionStore((s) => s.setSpeed);
  const togglePaused = useMissionStore((s) => s.togglePaused);
  const lastSavedAt = useMissionStore((s) => s.lastSavedAt);
  const startTutorial = useUIStore((s) => s.startTutorial);
  const [alertsOpen, setAlertsOpen] = useState(false);

  if (!mission) return null;

  const scenario = scenarioById(mission.scenarioId);
  const upcoming = scenario.schedule.filter((event) => event.sol > mission.sol).slice(0, 3);
  const recent = [...mission.events].reverse().slice(0, 1)[0];
  const alertCount = mission.alerts.length;
  const criticalCount = mission.alerts.filter((a) => a.severity === "critical").length;
  const daylight = mission.env.sun > 0.03;

  return (
    <footer
      data-tour="timeline"
      className="relative z-30 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-white/[0.07] bg-[#070b11]/95 px-2.5 py-2 backdrop-blur-xl sm:px-3.5"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex items-center gap-1.5">
          {daylight ? <Sun className="size-3.5 text-[#e7b45b]" /> : <Moon className="size-3.5 text-[#8ba6d9]" />}
          <span className="data text-[12px] font-medium text-foreground">{solLabel(mission.sol)}</span>
          <span className="data text-[10px] text-muted-foreground">{clockLabel(mission.hour)}</span>
        </div>
        <div className="relative hidden h-1.5 w-32 overflow-hidden rounded-full bg-white/[0.08] sm:block">
          <div className="absolute inset-y-0 left-1/4 right-1/4 bg-[#6fd9e4]/15" />
          <div
            className="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#6fd9e4] shadow-[0_0_8px_rgba(111,217,228,0.7)] transition-[left] duration-500"
            style={{ left: `${Math.min(100, (mission.hour / 24) * 100)}%` }}
          />
        </div>
        <span className="hidden text-[9px] text-muted-foreground sm:inline">
          / {mission.durationSols} sol mission
        </span>
      </div>

      <div className="hidden h-5 w-px bg-white/10 md:block" />

      <div className="hidden min-w-0 flex-1 items-center gap-2 md:flex">
        <Zap className="size-3 shrink-0 text-muted-foreground" />
        {recent ? (
          <p className="min-w-0 truncate text-[10px] text-muted-foreground">
            <span className="text-foreground/80">{recent.title}</span>
            <span className="mx-1.5 text-white/20">·</span>
            Sol {recent.sol}
            <span className="mx-1.5 text-white/20">·</span>
            {recent.detail}
          </p>
        ) : (
          <p className="truncate text-[10px] text-muted-foreground">Awaiting first logged event</p>
        )}
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        {upcoming.length > 0 && (
          <span className="hidden max-w-[190px] items-center gap-1.5 truncate rounded-full border border-white/[0.08] px-2 py-1 text-[9px] text-muted-foreground lg:flex">
            <span className="size-1 rounded-full bg-[#e7b45b]" />
            Next: {upcoming[0].title} · Sol {upcoming[0].sol}
          </span>
        )}

        <Dialog open={alertsOpen} onOpenChange={setAlertsOpen}>
          <DialogTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 gap-1.5 px-2 text-[10px] text-muted-foreground hover:text-foreground"
              aria-label="Open alert centre"
            >
              <Bell className="size-3.5" />
              <span className="hidden sm:inline">Alerts</span>
              {alertCount > 0 && (
                <span
                  className={cn(
                    "data rounded-full px-1.5 py-0.5 text-[9px]",
                    criticalCount > 0
                      ? "bg-[#f0726f]/15 text-[#f5a09e]"
                      : "bg-white/[0.06] text-muted-foreground",
                  )}
                >
                  {alertCount}
                </span>
              )}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[80vh] overflow-hidden sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Bell className="size-4 text-[#6fd9e4]" /> Mission alert centre
              </DialogTitle>
              <DialogDescription>
                Every alert records its cause and the subsystem it affects. Environmental events
                are listed separately from operational failures.
              </DialogDescription>
            </DialogHeader>
            <div className="max-h-[46vh] space-y-1.5 overflow-y-auto pr-1">
              {mission.alerts.length === 0 && (
                <p className="rounded-lg border border-dashed border-white/10 px-3 py-6 text-center text-xs text-muted-foreground">
                  No alerts logged. Systems are within expected bands.
                </p>
              )}
              {[...mission.alerts].reverse().map((alert) => (
                <div
                  key={alert.id}
                  className="rounded-xl border border-white/[0.06] bg-white/[0.018] px-3 py-2.5"
                >
                  <div className="flex items-start gap-2">
                    <span className="mt-1.5">
                      <SeverityIcon severity={alert.severity} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-[11px] font-medium text-foreground">{alert.title}</p>
                        <span className="data shrink-0 text-[8.5px] text-muted-foreground">
                          Sol {alert.sol} · {alert.system}
                        </span>
                      </div>
                      <p className="mt-1 text-[10px] leading-4 text-muted-foreground">{alert.detail}</p>
                      <p className="mt-1 text-[9px] leading-4 text-muted-foreground/70">
                        Cause: {alert.cause}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {upcoming.length > 0 && (
              <div className="border-t border-white/[0.07] pt-3">
                <p className="eyebrow mb-2">Forecast</p>
                <div className="space-y-1">
                  {upcoming.map((event) => (
                    <div key={`${event.sol}-${event.title}`} className="flex items-start gap-2 text-[10px]">
                      <span className="data w-12 shrink-0 text-[#e7b45b]">S{event.sol}</span>
                      <span className="text-muted-foreground">
                        <span className="text-foreground/80">{event.title}</span> — {event.detail}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        <div className="flex items-center rounded-lg border border-white/[0.08] bg-white/[0.02] p-0.5">
          <button
            type="button"
            onClick={togglePaused}
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-white/[0.06] hover:text-foreground"
            aria-label={paused ? "Resume simulation" : "Pause simulation"}
          >
            {paused ? <Play className="size-3" /> : <Pause className="size-3" />}
          </button>
          {SPEEDS.map((entry) => (
            <button
              key={entry.value}
              type="button"
              onClick={() => setSpeed(entry.value)}
              className={cn(
                "data rounded-md px-1.5 py-1 text-[9px] transition-colors",
                speed === entry.value && !paused
                  ? "bg-[#6fd9e4]/15 text-[#9fe7ef]"
                  : "text-muted-foreground hover:bg-white/[0.05] hover:text-foreground",
              )}
              aria-label={`Simulation speed ${entry.label}`}
              aria-pressed={speed === entry.value && !paused}
            >
              {entry.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={startTutorial}
          className="hidden rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-white/[0.05] hover:text-foreground sm:block"
          aria-label="Start guided tutorial"
        >
          <CircleHelp className="size-3.5" />
        </button>

        <span className="hidden items-center gap-1.5 text-[9px] text-muted-foreground xl:flex">
          <StatusDot tone={lastSavedAt ? "ok" : "muted"} />
          {lastSavedAt
            ? `Saved ${new Date(lastSavedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
            : "Autosave armed"}
        </span>

        <span className="data hidden text-[9px] text-muted-foreground 2xl:inline">
          {fmt(mission.resources.credits)} MCr
        </span>
      </div>
    </footer>
  );
}
