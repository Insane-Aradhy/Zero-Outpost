import { Archive as ArchiveIcon, FolderOpen, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import { useMissionStore } from "@/state/mission";
import { useUIStore } from "@/state/ui";
import { EmptyState, StatusDot } from "../primitives";
import { OverlayShell } from "./OverlayShell";
import { cn } from "@/lib/utils";

export function Archive() {
  const archives = useMissionStore((s) => s.archives);
  const loadArchive = useMissionStore((s) => s.loadArchive);
  const deleteArchive = useMissionStore((s) => s.deleteArchive);
  const closeView = useUIStore((s) => s.closeView);

  return (
    <OverlayShell
      eyebrow="Mission archive"
      title="Engineering record"
      description="Completed and failed missions are archived locally with their full state and evaluation. Load one to inspect the design, or delete it to free storage."
    >
      {archives.length === 0 ? (
        <EmptyState
          icon={<ArchiveIcon className="size-6" />}
          title="No archived missions"
          description="When a mission completes or fails, its full state and evaluation are added here automatically. You can revisit the layout, telemetry and engineering findings."
        />
      ) : (
        <div className="space-y-2">
          {archives.map((record) => (
            <div
              key={record.id}
              className="rounded-xl border border-white/[0.07] bg-white/[0.015] p-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <StatusDot tone={record.status === "complete" ? "ok" : "bad"} />
                    <p className="text-[12px] font-medium text-foreground">{record.scenarioName}</p>
                    <span className="data text-[9px] text-muted-foreground">{record.id}</span>
                  </div>
                  <p className="mt-1 text-[9.5px] text-muted-foreground">
                    {record.planet === "lunar" ? "Lunar" : "Martian"} · Sol {record.sols} ·{" "}
                    {record.status} · {new Date(record.savedAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <p
                      className={cn(
                        "data text-lg leading-none",
                        record.evaluation.overall >= 70
                          ? "text-[#74c9a4]"
                          : record.evaluation.overall >= 50
                            ? "text-[#e7b45b]"
                            : "text-[#f0726f]",
                      )}
                    >
                      {record.evaluation.overall}
                    </p>
                    <p className="text-[8.5px] text-muted-foreground">{record.evaluation.grade}</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1 text-[9.5px]"
                    onClick={() => {
                      loadArchive(record.id);
                      closeView();
                      toast.success("Archived mission loaded", {
                        description: "Simulation is paused. Resume when ready.",
                      });
                    }}
                  >
                    <FolderOpen className="size-3" /> Open
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <button
                        type="button"
                        className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-[#f0726f]/10 hover:text-[#f0726f]"
                        aria-label={`Delete archived mission ${record.id}`}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete this archived mission?</AlertDialogTitle>
                        <AlertDialogDescription>
                          {record.scenarioName} ({record.id}) will be permanently removed from local
                          storage. Export it first if you want to keep the record.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Keep</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => {
                            deleteArchive(record.id);
                            toast.success("Archived mission deleted");
                          }}
                        >
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
              <div className="mt-2 grid gap-1 border-t border-white/[0.05] pt-2 text-[9px] text-muted-foreground sm:grid-cols-4">
                <span>Health {Math.round(record.evaluation.crewHealth)}%</span>
                <span>Dose {Math.round(record.evaluation.dose)} mSv</span>
                <span>Objectives {record.evaluation.scores.find((s) => s.id === "objectives")?.value ?? 0}%</span>
                <span className="truncate">{record.evaluation.highlights[0]}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </OverlayShell>
  );
}
