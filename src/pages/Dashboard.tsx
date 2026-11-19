import { useEffect, useRef } from "react";
import { ChartColumn, Database, Eye, Hammer, Sparkles } from "lucide-react";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { OutpostScene } from "@/world/OutpostScene";
import { TopBar } from "@/components/command/TopBar";
import { ResourceRail } from "@/components/command/ResourceRail";
import { ModuleInspector } from "@/components/command/ModuleInspector";
import { Timeline } from "@/components/command/Timeline";
import { ViewportControls } from "@/components/command/ViewportControls";
import { TutorialOverlay } from "@/components/command/TutorialOverlay";
import { OverlayHost } from "@/components/command/OverlayHost";
import { MissionSetup } from "@/components/command/MissionSetup";
import { StatusDot } from "@/components/command/primitives";
import { scenarioById } from "@/sim/scenarios";
import { useMissionStore } from "@/state/mission";
import { useUIStore } from "@/state/ui";
import { fmt, solLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

function useSimClock() {
  useEffect(() => {
    const interval = window.setInterval(() => {
      const { mission, paused, speed, tick } = useMissionStore.getState();
      if (!mission || paused || mission.status !== "active") return;
      tick(speed * 0.1);
    }, 300);
    return () => window.clearInterval(interval);
  }, []);
}

function useShortcuts() {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      const ui = useUIStore.getState();
      const missionStore = useMissionStore.getState();
      if (event.code === "Space") {
        event.preventDefault();
        missionStore.togglePaused();
      } else if (event.key === "1") {
        missionStore.setSpeed(1);
      } else if (event.key === "2") {
        missionStore.setSpeed(4);
      } else if (event.key === "3") {
        missionStore.setSpeed(16);
      } else if (event.key.toLowerCase() === "b" && !ui.view) {
        ui.openView("workshop");
      } else if (event.key.toLowerCase() === "a" && !ui.view) {
        ui.openView("analytics");
      } else if (event.key.toLowerCase() === "k" && !ui.view) {
        ui.openView("knowledge");
      } else if (event.key.toLowerCase() === "w" && !ui.view) {
        ui.openView("whatif");
      } else if (event.key.toLowerCase() === "r" && ui.placement) {
        ui.rotatePlacement();
      } else if (event.key === "Escape") {
        if (ui.placement) ui.cancelPlacement();
        else if (ui.mobileSheet) ui.setMobileSheet(null);
        else if (ui.view) ui.closeView();
        else ui.selectModule(null);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
}

function MobileBar() {
  const mission = useMissionStore((s) => s.mission);
  const selectedUid = useUIStore((s) => s.selectedUid);
  const setMobileSheet = useUIStore((s) => s.setMobileSheet);
  const openView = useUIStore((s) => s.openView);
  if (!mission) return null;

  const items = [
    {
      label: "Status",
      icon: Database,
      onClick: () => setMobileSheet("resources"),
      active: false,
    },
    {
      label: "Build",
      icon: Hammer,
      onClick: () => openView("workshop"),
      active: false,
    },
    {
      label: "Module",
      icon: Eye,
      onClick: () => setMobileSheet("module"),
      active: Boolean(selectedUid),
    },
    {
      label: "Data",
      icon: ChartColumn,
      onClick: () => openView("analytics"),
      active: false,
    },
    {
      label: "What-If",
      icon: Sparkles,
      onClick: () => openView("whatif"),
      active: false,
    },
  ];

  return (
    <div className="flex shrink-0 items-stretch border-t border-white/[0.07] bg-[#070b11]/98 md:hidden">
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          onClick={item.onClick}
          className={cn(
            "flex flex-1 flex-col items-center gap-0.5 py-1.5 text-[8px] transition-colors",
            item.active ? "text-[#9fe7ef]" : "text-muted-foreground",
          )}
        >
          <item.icon className="size-4" />
          {item.label}
        </button>
      ))}
    </div>
  );
}

function CommandShell() {
  const mission = useMissionStore((s) => s.mission);
  const selectedUid = useUIStore((s) => s.selectedUid);
  const mobileSheet = useUIStore((s) => s.mobileSheet);
  const setMobileSheet = useUIStore((s) => s.setMobileSheet);
  const openView = useUIStore((s) => s.openView);
  const tutorialSeen = useUIStore((s) => s.tutorialSeen);
  const startTutorial = useUIStore((s) => s.startTutorial);
  const tutorialStarted = useRef(false);

  useSimClock();
  useShortcuts();

  useEffect(() => {
    if (!mission || tutorialSeen || tutorialStarted.current) return;
    tutorialStarted.current = true;
    const timeout = window.setTimeout(() => startTutorial(), 900);
    return () => window.clearTimeout(timeout);
  }, [mission, tutorialSeen, startTutorial]);

  if (!mission) return null;
  const scenario = scenarioById(mission.scenarioId);

  return (
    <main className="flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-[#05080d]">
      <TopBar />
      <div className="relative min-h-0 flex-1">
        <div className="absolute inset-0" data-tour="viewport">
          <OutpostScene />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(4,7,11,0.55)_100%)]" />

        <div className="pointer-events-auto absolute left-3 top-3 z-20 hidden lg:block">
          <ResourceRail />
        </div>

        <div className="pointer-events-auto absolute right-3 top-3 z-20 hidden xl:block">
          <ModuleInspector />
        </div>

        <div className="pointer-events-none absolute left-2 right-2 top-2 z-20 grid grid-cols-4 gap-1.5 lg:hidden">
          {[
            { label: "Power", value: `${fmt(mission.flows.powerGenKw, 0)} kW` },
            { label: "Water", value: `${Math.round((mission.resources.waterL / Math.max(1, mission.resources.waterCapL)) * 100)}%` },
            { label: "Food", value: `${Math.round((mission.resources.foodKg / Math.max(1, mission.resources.foodCapKg)) * 100)}%` },
            { label: "Crew", value: `${Math.round(mission.crewHealth)}%` },
          ].map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => setMobileSheet("resources")}
              className="pointer-events-auto rounded-lg border border-white/[0.1] bg-[#070c12]/85 px-2 py-1.5 text-left backdrop-blur"
            >
              <span className="block text-[7.5px] uppercase tracking-[0.12em] text-muted-foreground">
                {chip.label}
              </span>
              <span className="data mt-0.5 block text-[10px] text-foreground">{chip.value}</span>
            </button>
          ))}
        </div>

        <div className="pointer-events-auto absolute right-2 top-14 z-20 flex flex-col items-end gap-1.5 xl:hidden">
          {[
            { id: "workshop" as const, label: "Build", icon: Hammer },
            { id: "analytics" as const, label: "Data", icon: ChartColumn },
            { id: "research" as const, label: "R&D", icon: Sparkles },
          ].map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => openView(entry.id)}
              className="flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#0a1017]/90 px-2.5 py-1.5 text-[9px] text-foreground/80 shadow-lg backdrop-blur transition-colors hover:bg-[#101a24]"
            >
              <entry.icon className="size-3 text-[#6fd9e4]" />
              {entry.label}
            </button>
          ))}
          {selectedUid && (
            <button
              type="button"
              onClick={() => setMobileSheet("module")}
              className="flex items-center gap-1.5 rounded-full border border-[#6fd9e4]/25 bg-[#0a1017]/90 px-2.5 py-1.5 text-[9px] text-[#9fe7ef] shadow-lg backdrop-blur"
            >
              <Eye className="size-3" /> Module
            </button>
          )}
        </div>

        <ViewportControls />

        {mission.status !== "active" && (
          <div className="pointer-events-auto absolute left-1/2 top-3 z-30 -translate-x-1/2">
            <button
              type="button"
              onClick={() => openView("evaluation")}
              className={cn(
                "flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] shadow-2xl backdrop-blur-xl",
                mission.status === "failed"
                  ? "border-[#f0726f]/30 bg-[#1a0f12]/90 text-[#f5a09e]"
                  : "border-[#74c9a4]/30 bg-[#0b1714]/90 text-[#9fdec2]",
              )}
            >
              <StatusDot tone={mission.status === "failed" ? "bad" : "ok"} pulse />
              {mission.status === "failed" ? "Mission failed" : "Mission complete"} · view evaluation
            </button>
          </div>
        )}

        <div className="pointer-events-none absolute bottom-3 right-3 z-20 hidden text-right lg:block">
          <p className="data text-[9px] uppercase tracking-[0.18em] text-white/35">
            {scenario.codename} · {solLabel(mission.sol)}
          </p>
          <p className="mt-0.5 text-[8px] uppercase tracking-[0.14em] text-white/25">
            {mission.planet === "lunar" ? "Lunar surface" : "Martian surface"} · digital twin
          </p>
        </div>
      </div>

      <Timeline />
      <MobileBar />

      <Dialog open={mobileSheet === "resources"} onOpenChange={(open) => !open && setMobileSheet(null)}>
        <DialogContent showCloseButton className="max-w-[300px] border-white/10 bg-transparent p-0 shadow-none">
          <DialogTitle className="sr-only">Outpost telemetry</DialogTitle>
          <DialogDescription className="sr-only">
            Live resource state for the outpost.
          </DialogDescription>
          <div className="max-h-[80vh] overflow-y-auto rounded-2xl">
            <ResourceRail />
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={mobileSheet === "module"} onOpenChange={(open) => !open && setMobileSheet(null)}>
        <DialogContent showCloseButton className="max-w-[340px] border-white/10 bg-transparent p-0 shadow-none">
          <DialogTitle className="sr-only">Selected module</DialogTitle>
          <DialogDescription className="sr-only">
            Engineering details and controls for the selected module.
          </DialogDescription>
          <div className="max-h-[80vh] overflow-hidden rounded-2xl">
            <ModuleInspector embedded />
          </div>
        </DialogContent>
      </Dialog>

      <TutorialOverlay />
    </main>
  );
}

export default function Dashboard() {
  const mission = useMissionStore((s) => s.mission);

  return (
    <TooltipProvider delayDuration={180}>
      {mission ? <CommandShell /> : <MissionSetup />}
      <OverlayHost />
    </TooltipProvider>
  );
}
