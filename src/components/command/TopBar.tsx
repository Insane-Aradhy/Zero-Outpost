import { useNavigate } from "react-router";
import {
  BookOpen,
  ChartColumn,
  Download,
  FlaskConical,
  Gauge,
  Hammer,
  LayoutDashboard,
  LogOut,
  Menu,
  Microscope,
  Play,
  Pause,
  Rocket,
  Save,
  Settings,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { BrandLockup } from "@/components/BrandMark";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { scenarioById } from "@/sim/scenarios";
import { useMissionStore } from "@/state/mission";
import { useUIStore } from "@/state/ui";
import { useAuth } from "@/hooks/use-auth";
import { StatusDot, type Tone } from "./primitives";
import { cn } from "@/lib/utils";

function IconTip({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

const NAV = [
  { id: "workshop", label: "Build", icon: Hammer, tour: "workshop" },
  { id: "analytics", label: "Data", icon: ChartColumn, tour: "tools" },
  { id: "research", label: "R&D", icon: FlaskConical, tour: undefined },
  { id: "whatif", label: "What-If", icon: Sparkles, tour: undefined },
] as const;

export function TopBar() {
  const navigate = useNavigate();
  const mission = useMissionStore((s) => s.mission);
  const paused = useMissionStore((s) => s.paused);
  const togglePaused = useMissionStore((s) => s.togglePaused);
  const saveNow = useMissionStore((s) => s.saveNow);
  const openView = useUIStore((s) => s.openView);
  const startTutorial = useUIStore((s) => s.startTutorial);
  const { signOut } = useAuth();

  if (!mission) return null;

  const scenario = scenarioById(mission.scenarioId);
  const met = mission.objectives.filter((o) => o.met).length;
  const status: { label: string; tone: Tone } =
    mission.status === "complete"
      ? { label: "Complete", tone: "ok" }
      : mission.status === "failed"
        ? { label: "Failed", tone: "bad" }
        : { label: "Mission active", tone: "accent" };
  const criticalAlerts = mission.alerts.filter((a) => a.severity === "critical").length;

  const handleSave = () => {
    if (saveNow()) toast.success("Mission saved locally");
    else toast.error("Could not write the local save");
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center gap-2 border-b border-white/[0.07] bg-[#070b11]/92 px-2.5 backdrop-blur-xl sm:px-3.5">
      <button
        type="button"
        onClick={() => navigate("/dashboard")}
        className="flex items-center rounded-lg p-1 transition-colors hover:bg-white/[0.04]"
        aria-label="Outpost Zero team dashboard"
      >
        <BrandLockup />
      </button>

      <div className="mx-1 hidden h-7 w-px bg-white/10 lg:block" />

      <div className="hidden min-w-0 items-center gap-2.5 lg:flex">
        <span className="data rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-[11px] text-foreground">
          {scenario.codename}
        </span>
        <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Rocket className="size-3" />
          {mission.planet === "lunar" ? "Lunar" : "Martian"} · {mission.site}
        </span>
      </div>

      <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
        <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.02] px-2.5 py-1 text-[10px] text-muted-foreground sm:flex">
          <StatusDot tone={status.tone} pulse={mission.status === "active"} />
          <span className="text-foreground/80">{status.label}</span>
          <span className="text-white/20">·</span>
          <span className="data">
            {met}/{mission.objectives.length} objectives
          </span>
        </span>

        {criticalAlerts > 0 && (
          <button
            type="button"
            onClick={() => openView("autopsy")}
            className="flex items-center gap-1.5 rounded-full border border-[#f0726f]/25 bg-[#f0726f]/10 px-2.5 py-1 text-[10px] font-medium text-[#f5a09e] transition-colors hover:bg-[#f0726f]/15"
          >
            <TriangleAlert className="size-3" />
            {criticalAlerts}
          </button>
        )}

        <nav className="hidden items-center gap-0.5 md:flex">
          {NAV.map((item) => (
            <Button
              key={item.id}
              variant="ghost"
              size="sm"
              data-tour={item.tour}
              onClick={() => openView(item.id)}
              className="h-8 gap-1.5 px-2.5 text-[11px] text-muted-foreground hover:text-foreground"
            >
              <item.icon className="size-3.5" />
              <span className="hidden xl:inline">{item.label}</span>
            </Button>
          ))}
        </nav>

        <div className="mx-1 hidden h-6 w-px bg-white/10 sm:block" />

        <IconTip label={paused ? "Resume simulation" : "Pause simulation"}>
          <Button
            variant="ghost"
            size="icon"
            onClick={togglePaused}
            className="size-8"
            aria-label={paused ? "Resume simulation" : "Pause simulation"}
          >
            {paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
          </Button>
        </IconTip>

        <IconTip label="Save mission locally">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleSave}
            className="hidden size-8 sm:flex"
            aria-label="Save mission"
          >
            <Save className="size-3.5" />
          </Button>
        </IconTip>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="size-8" aria-label="Mission menu">
              <Menu className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Team workspace
            </DropdownMenuLabel>
            <DropdownMenuItem onClick={() => navigate("/dashboard")}>
              <LayoutDashboard className="size-3.5" /> Team overview
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate("/admin")}>
              <ShieldCheck className="size-3.5" /> Admin workspace
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Mission control
            </DropdownMenuLabel>
            <DropdownMenuItem onClick={() => openView("briefing")}>
              <BookOpen className="size-3.5" /> Briefing &amp; objectives
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => openView("analytics")}>
              <ChartColumn className="size-3.5" /> Performance analytics
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => openView("research")}>
              <Microscope className="size-3.5" /> Research laboratory
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => openView("knowledge")}>
              <BookOpen className="size-3.5" /> Knowledge centre
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => openView("whatif")}>
              <Sparkles className="size-3.5" /> Digital twin / What-If
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => openView("evaluation")}>
              <Gauge className="size-3.5" /> Mission evaluation
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => openView("autopsy")}>
              <TriangleAlert className="size-3.5" /> Failure investigation
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => openView("archive")}>
              <Download className="size-3.5" /> Mission archive
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={startTutorial}>
              <Sparkles className="size-3.5" /> Restart tutorial
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => openView("settings")}>
              <Settings className="size-3.5" /> Settings &amp; data
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => openView("mission-setup")}>
              <Hammer className="size-3.5" /> New mission
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleSignOut} className={cn("text-muted-foreground")}>
              <LogOut className="size-3.5" /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
