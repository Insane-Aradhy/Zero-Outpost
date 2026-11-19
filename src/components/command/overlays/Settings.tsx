import { useRef } from "react";
import { useNavigate } from "react-router";
import { Download, HardDrive, LogOut, RotateCcw, Trash2, Upload, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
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
import { downloadText } from "@/lib/format";
import { useAuth } from "@/hooks/use-auth";
import { useMissionStore } from "@/state/mission";
import { useUIStore, type GraphicsQuality, type LearningMode } from "@/state/ui";
import { Callout, OverlayShell } from "./OverlayShell";
import { SectionLabel, StatusDot } from "../primitives";
import { cn } from "@/lib/utils";

const GRAPHICS: { id: GraphicsQuality; label: string; hint: string }[] = [
  { id: "low", label: "Low", hint: "1× pixel ratio, 700 stars, no shadows" },
  { id: "medium", label: "Medium", hint: "Up to 1.4×, 1,500 stars" },
  { id: "high", label: "High", hint: "Up to 1.8×, full particle field" },
];

const MODES: { id: LearningMode; label: string }[] = [
  { id: "beginner", label: "Beginner" },
  { id: "intermediate", label: "Intermediate" },
  { id: "advanced", label: "Advanced" },
];

export function Settings() {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const mission = useMissionStore((s) => s.mission);
  const saveNow = useMissionStore((s) => s.saveNow);
  const exportSave = useMissionStore((s) => s.exportSave);
  const importSave = useMissionStore((s) => s.importSave);
  const abandonMission = useMissionStore((s) => s.abandonMission);
  const restartMission = useMissionStore((s) => s.restartMission);
  const lastSavedAt = useMissionStore((s) => s.lastSavedAt);
  const graphics = useUIStore((s) => s.graphics);
  const setGraphics = useUIStore((s) => s.setGraphics);
  const reducedMotion = useUIStore((s) => s.reducedMotion);
  const setReducedMotion = useUIStore((s) => s.setReducedMotion);
  const learningMode = useUIStore((s) => s.learningMode);
  const setLearningMode = useUIStore((s) => s.setLearningMode);
  const startTutorial = useUIStore((s) => s.startTutorial);
  const closeView = useUIStore((s) => s.closeView);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    const data = exportSave();
    if (!data) return;
    downloadText(`${mission?.id ?? "outpost-zero"}.json`, data);
    toast.success("Mission exported", { description: "Documented JSON save format." });
  };

  return (
    <OverlayShell
      eyebrow="Settings & local data"
      title="Operator preferences"
      description="All mission data is stored on this device. No account data, telemetry or simulation state leaves the browser."
      wide
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-3">
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3.5">
            <SectionLabel>Graphics quality</SectionLabel>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {GRAPHICS.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setGraphics(entry.id)}
                  className={cn(
                    "rounded-lg border px-2 py-2 text-left transition-colors",
                    graphics === entry.id
                      ? "border-[#6fd9e4]/30 bg-[#6fd9e4]/10"
                      : "border-white/[0.07] hover:border-white/15",
                  )}
                >
                  <span className="block text-[10px] text-foreground/85">{entry.label}</span>
                  <span className="mt-0.5 block text-[8px] leading-3.5 text-muted-foreground">
                    {entry.hint}
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-[9px] leading-4 text-muted-foreground">
              Rendering is procedural; no remote assets are downloaded. Reduce quality on integrated
              graphics or older mobile devices.
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3.5">
            <SectionLabel>Accessibility & learning</SectionLabel>
            <div className="mt-2.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10.5px] text-foreground/85">Reduce motion</p>
                <p className="mt-0.5 text-[9px] text-muted-foreground">
                  Disables ambient camera drift, star movement and interface pulses.
                </p>
              </div>
              <Switch checked={reducedMotion} onCheckedChange={setReducedMotion} aria-label="Reduce motion" />
            </div>
            <div className="mt-3">
              <p className="text-[10.5px] text-foreground/85">Learning mode</p>
              <div className="mt-1.5 flex items-center rounded-lg border border-white/[0.08] bg-white/[0.02] p-0.5">
                {MODES.map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setLearningMode(mode.id)}
                    className={cn(
                      "flex-1 rounded-md px-2 py-1 text-[9px] transition-colors",
                      learningMode === mode.id
                        ? "bg-[#6fd9e4]/12 text-[#9fe7ef]"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10.5px] text-foreground/85">Guided tutorial</p>
                <p className="mt-0.5 text-[9px] text-muted-foreground">
                  Replay the six-step interface introduction.
                </p>
              </div>
              <Button variant="outline" size="sm" className="h-7 gap-1.5 text-[9px]" onClick={startTutorial}>
                Restart
              </Button>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-2.5">
              <div>
                <p className="text-[10.5px] text-muted-foreground">Audio</p>
                <p className="mt-0.5 text-[9px] text-muted-foreground/70">
                  Sound design is not enabled in this build. All alerts are visual and textual.
                </p>
              </div>
              <Volume2 className="size-3.5 text-muted-foreground/50" />
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3.5">
            <SectionLabel>Local save</SectionLabel>
            <p className="mt-2 flex items-center gap-1.5 text-[9.5px] text-muted-foreground">
              <StatusDot tone={mission ? "ok" : "muted"} />
              {mission
                ? `Active: ${mission.id} · Sol ${mission.sol}`
                : "No active mission"}
              {lastSavedAt ? ` · saved ${new Date(lastSavedAt).toLocaleTimeString()}` : ""}
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              <Button
                size="sm"
                variant="outline"
                className="h-8 gap-1.5 text-[9.5px]"
                onClick={() => {
                  if (saveNow()) toast.success("Mission saved");
                  else toast.error("No active mission to save");
                }}
              >
                <HardDrive className="size-3" /> Save now
              </Button>
              <Button size="sm" variant="outline" className="h-8 gap-1.5 text-[9.5px]" onClick={handleExport}>
                <Download className="size-3" /> Export JSON
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-8 gap-1.5 text-[9.5px]"
                onClick={() => fileRef.current?.click()}
              >
                <Upload className="size-3" /> Import JSON
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 gap-1.5 text-[9.5px]"
                onClick={() => closeView()}
              >
                Close
              </Button>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (file) {
                  const result = importSave(await file.text());
                  if (result.ok) {
                    toast.success("Mission imported");
                    closeView();
                  } else {
                    toast.error("Import failed", { description: result.reason });
                  }
                }
                event.target.value = "";
              }}
            />
            <p className="mt-2 text-[8.5px] leading-4 text-muted-foreground/70">
              Save format: outpost-zero/save, version 3. Includes modules, resources, research,
              alerts, events and logged history.
            </p>
          </div>

          <Callout tone="warn" title="Mission controls">
            Restarting resets the current run to its baseline configuration. Abandoning removes the
            live mission; archived results are kept.
            <div className="mt-2.5 flex gap-1.5">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="sm" className="h-7 gap-1 text-[9px]">
                    <RotateCcw className="size-3" /> Restart mission
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Restart from baseline?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Your current outpost layout, research and telemetry will be replaced by a
                      fresh run with the same crew, duration and difficulty.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => {
                        restartMission();
                        closeView();
                        toast.success("Mission restarted");
                      }}
                    >
                      Restart
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 text-[9px] text-[#e29593] hover:text-[#f0726f]"
                  >
                    <Trash2 className="size-3" /> Abandon mission
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Abandon this mission?</AlertDialogTitle>
                    <AlertDialogDescription>
                      The live save will be deleted and you will return to mission selection.
                      Completed and failed missions already in the archive are kept.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep mission</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => {
                        abandonMission();
                        closeView();
                        toast.success("Live mission cleared");
                      }}
                    >
                      Abandon
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </Callout>

          <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3.5">
            <SectionLabel>Account</SectionLabel>
            <p className="mt-2 text-[9px] leading-4 text-muted-foreground">
              Signing out ends this session. Mission saves are tied to this browser profile, not to
              the account, so export a mission file if you need to move it.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2 h-8 gap-1.5 text-[9.5px]"
              onClick={async () => {
                await signOut();
                navigate("/");
              }}
            >
              <LogOut className="size-3" /> Sign out
            </Button>
          </div>
        </div>
      </div>
    </OverlayShell>
  );
}
