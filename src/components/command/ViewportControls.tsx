import { Eye, Map, Orbit, Redo2, RotateCcw, RotateCw, Undo2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { specOf } from "@/sim/catalog";
import { useMissionStore } from "@/state/mission";
import { useUIStore, type CameraMode } from "@/state/ui";
import { cn } from "@/lib/utils";

const MODES: { id: CameraMode; label: string; icon: typeof Orbit }[] = [
  { id: "orbit", label: "Orbit", icon: Orbit },
  { id: "top", label: "Plan", icon: Map },
  { id: "surface", label: "Surface", icon: Eye },
];

export function ViewportControls() {
  const mode = useUIStore((s) => s.cameraMode);
  const setCameraMode = useUIStore((s) => s.setCameraMode);
  const requestCameraReset = useUIStore((s) => s.requestCameraReset);
  const placement = useUIStore((s) => s.placement);
  const rotatePlacement = useUIStore((s) => s.rotatePlacement);
  const cancelPlacement = useUIStore((s) => s.cancelPlacement);
  const undoStack = useMissionStore((s) => s.undoStack);
  const redoStack = useMissionStore((s) => s.redoStack);
  const undo = useMissionStore((s) => s.undo);
  const redo = useMissionStore((s) => s.redo);

  return (
    <>
      <div className="pointer-events-auto absolute bottom-3 left-3 z-20 hidden items-center gap-0.5 rounded-xl border border-white/[0.08] bg-[#0a0f16]/85 p-1 shadow-2xl backdrop-blur-xl md:flex">
        {MODES.map((entry) => (
          <button
            key={entry.id}
            type="button"
            onClick={() => setCameraMode(entry.id)}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[10px] transition-colors",
              mode === entry.id
                ? "bg-[#6fd9e4]/12 text-[#9fe7ef]"
                : "text-muted-foreground hover:bg-white/[0.05] hover:text-foreground",
            )}
            aria-pressed={mode === entry.id}
          >
            <entry.icon className="size-3.5" />
            {entry.label}
          </button>
        ))}
        <div className="mx-0.5 h-4 w-px bg-white/10" />
        <button
          type="button"
          onClick={requestCameraReset}
          className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-white/[0.05] hover:text-foreground"
          aria-label="Reset camera"
        >
          <RotateCcw className="size-3.5" />
        </button>
        <div className="mx-0.5 h-4 w-px bg-white/10" />
        <button
          type="button"
          onClick={undo}
          disabled={undoStack.length === 0}
          className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-white/[0.05] hover:text-foreground disabled:opacity-30"
          aria-label="Undo construction"
        >
          <Undo2 className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={redoStack.length === 0}
          className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-white/[0.05] hover:text-foreground disabled:opacity-30"
          aria-label="Redo construction"
        >
          <Redo2 className="size-3.5" />
        </button>
      </div>

      {placement && (
        <div className="pointer-events-auto absolute bottom-3 left-1/2 z-20 w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 rounded-xl border border-[#6fd9e4]/25 bg-[#081017]/95 p-2.5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <span className="size-1.5 animate-oz-pulse rounded-full bg-[#6fd9e4]" />
            <p className="min-w-0 flex-1 truncate text-[11px] text-foreground">
              Placing <span className="font-medium">{specOf(placement.kind).name}</span>
              <span className="ml-1.5 text-muted-foreground">
                {specOf(placement.kind).footprint[0]}×{specOf(placement.kind).footprint[1]} m
              </span>
            </p>
            <span className="data hidden text-[9px] text-muted-foreground sm:inline">
              click terrain to build
            </span>
            <Button size="sm" variant="outline" className="h-7 gap-1 px-2 text-[10px]" onClick={rotatePlacement}>
              <RotateCw className="size-3" /> R
            </Button>
            <button
              type="button"
              onClick={cancelPlacement}
              className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-white/[0.06] hover:text-foreground"
              aria-label="Cancel placement"
            >
              <X className="size-3.5" />
            </button>
          </div>
          <p className="mt-1.5 text-[9px] leading-4 text-muted-foreground">
            Green preview means the site is clear and within 20 m of infrastructure. Esc cancels.
          </p>
        </div>
      )}
    </>
  );
}
