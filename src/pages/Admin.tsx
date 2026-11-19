import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useMutation, useQuery } from "convex/react";
import {
  Archive,
  ArrowUpRight,
  Check,
  CircleAlert,
  FilePenLine,
  Loader2,
  LockKeyhole,
  MoreHorizontal,
  Pencil,
  Plus,
  Rocket,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { WorkspaceHeader } from "@/components/workspace/WorkspaceHeader";
import { MissionGlyph, PlanetPill, StatusPill } from "@/components/workspace/mission-ui";
import type { MissionPlanet, MissionStatus, MissionSummary } from "@/components/workspace/types";
import { useAuth } from "@/hooks/use-auth";
import { SCENARIOS, scenarioById } from "@/sim/scenarios";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface MissionForm {
  title: string;
  codename: string;
  planet: MissionPlanet;
  site: string;
  summary: string;
  briefing: string;
  focus: string;
  difficulty: string;
  status: MissionStatus;
  scenarioId: string;
  durationSols: string;
  crew: string;
  objectives: string;
}

const STATUS_FILTERS: { id: "all" | MissionStatus; label: string }[] = [
  { id: "all", label: "All" },
  { id: "active", label: "Published" },
  { id: "draft", label: "Drafts" },
  { id: "archived", label: "Archived" },
];

const DIFFICULTIES = ["cadet", "engineer", "commander"];

function newForm(): MissionForm {
  const scenario = SCENARIOS[0];
  return {
    title: "",
    codename: "",
    planet: scenario.planet,
    site: scenario.site,
    summary: "",
    briefing: scenario.briefing,
    focus: "",
    difficulty: scenario.difficulty,
    status: "draft",
    scenarioId: scenario.id,
    durationSols: String(scenario.durationSols),
    crew: String(scenario.crew),
    objectives: scenario.objectives
      .map((objective) => `${objective.label} — ${objective.detail}`)
      .join("\n"),
  };
}

function formFromRecord(record: MissionSummary): MissionForm {
  return {
    title: record.title,
    codename: record.codename,
    planet: record.planet,
    site: record.site,
    summary: record.summary,
    briefing: record.briefing || scenarioById(record.scenarioId).briefing,
    focus: record.focus,
    difficulty: record.difficulty,
    status: record.status,
    scenarioId: record.scenarioId,
    durationSols: String(record.durationSols),
    crew: String(record.crew),
    objectives: record.objectives.join("\n"),
  };
}

function toPayload(form: MissionForm) {
  return {
    title: form.title.trim(),
    codename: form.codename.trim().toUpperCase(),
    planet: form.planet,
    site: form.site.trim(),
    summary: form.summary.trim(),
    briefing: form.briefing.trim(),
    focus: form.focus.trim(),
    difficulty: form.difficulty,
    status: form.status,
    scenarioId: form.scenarioId,
    durationSols: Math.max(10, Math.min(1000, Number(form.durationSols) || 120)),
    crew: Math.max(1, Math.min(12, Number(form.crew) || 4)),
    objectives: form.objectives
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
  };
}

function FieldLabel({
  children,
  hint,
}: {
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="mb-1.5 flex items-center justify-between gap-2">
      <span className="eyebrow text-[8.5px]">{children}</span>
      {hint && <span className="text-[8px] text-muted-foreground/60">{hint}</span>}
    </div>
  );
}

const inputClass =
  "h-9 w-full rounded-lg border border-white/[0.09] bg-white/[0.02] px-2.5 text-[11px] text-foreground placeholder:text-muted-foreground/60 focus:border-[#6fd9e4]/40 focus:outline-none";

export default function Admin() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const records = useQuery(api.missions.list);
  const seed = useMutation(api.missions.seedIfEmpty);
  const createMission = useMutation(api.missions.create);
  const updateMission = useMutation(api.missions.update);
  const setMissionStatus = useMutation(api.missions.setStatus);
  const removeMission = useMutation(api.missions.remove);

  const seeded = useRef(false);
  const openedFromLink = useRef(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | MissionStatus>("all");
  const [editingId, setEditingId] = useState<Id<"missions"> | null>(null);
  const [form, setForm] = useState<MissionForm>(newForm);
  const [editorOpen, setEditorOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MissionSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (seeded.current) return;
    seeded.current = true;
    void seed({}).catch(() => {
      seeded.current = false;
    });
  }, [seed]);

  const allRecords = (records ?? []) as MissionSummary[];

  const filtered = useMemo(() => {
    const text = search.trim().toLowerCase();
    return allRecords.filter((record) => {
      if (filter !== "all" && record.status !== filter) return false;
      if (!text) return true;
      return `${record.title} ${record.codename} ${record.site} ${record.focus}`
        .toLowerCase()
        .includes(text);
    });
  }, [allRecords, filter, search]);

  const stats = useMemo(
    () => ({
      total: allRecords.length,
      active: allRecords.filter((record) => record.status === "active").length,
      draft: allRecords.filter((record) => record.status === "draft").length,
      archived: allRecords.filter((record) => record.status === "archived").length,
    }),
    [allRecords],
  );

  const openEditor = (record?: MissionSummary) => {
    if (record) {
      setEditingId(record._id);
      setForm(formFromRecord(record));
    } else {
      setEditingId(null);
      setForm(newForm());
    }
    setError(null);
    setEditorOpen(true);
  };

  useEffect(() => {
    if (openedFromLink.current || allRecords.length === 0) return;
    const requested = searchParams.get("mission");
    if (!requested) return;
    const record = allRecords.find((entry) => entry.slug === requested);
    if (!record) return;
    openedFromLink.current = true;
    openEditor(record);
    setSearchParams({}, { replace: true });
    // openEditor is intentionally triggered once from the deep link.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allRecords, searchParams, setSearchParams]);

  const handleSave = async () => {
    setError(null);
    if (!form.title.trim() || !form.codename.trim() || !form.summary.trim()) {
      setError("A title, codename and summary are required.");
      return;
    }
    setSaving(true);
    try {
      const payload = toPayload(form);
      if (editingId) {
        await updateMission({ id: editingId, ...payload });
        toast.success("Mission brief updated", {
          description: "The shared catalogue now reflects your changes.",
        });
      } else {
        const created = await createMission(payload);
        toast.success("Mission created", {
          description: `Its detail page is at /missions/${created.slug}.`,
        });
      }
      setEditorOpen(false);
      setEditingId(null);
    } catch (saveError) {
      const message =
        saveError instanceof Error ? saveError.message : "Could not save this mission.";
      setError(message);
      toast.error("Save failed", { description: message });
    } finally {
      setSaving(false);
    }
  };

  const handleStatus = async (record: MissionSummary, status: MissionStatus) => {
    try {
      await setMissionStatus({ id: record._id, status });
      toast.success(
        status === "active"
          ? "Mission published"
          : status === "draft"
            ? "Moved back to drafts"
            : "Mission archived",
        { description: record.title },
      );
    } catch (statusError) {
      toast.error("Could not update the status", {
        description: statusError instanceof Error ? statusError.message : undefined,
      });
    }
  };

  const handleRemove = async () => {
    if (!deleteTarget) return;
    try {
      await removeMission({ id: deleteTarget._id });
      toast.success("Mission removed", { description: deleteTarget.title });
      setDeleteTarget(null);
      if (editingId === deleteTarget._id) {
        setEditorOpen(false);
        setEditingId(null);
      }
    } catch (removeError) {
      toast.error("Could not remove the mission", {
        description: removeError instanceof Error ? removeError.message : undefined,
      });
    }
  };

  if (user?.isAnonymous) {
    return (
      <div className="min-h-screen bg-[#05080d]">
        <WorkspaceHeader active="admin" />
        <main className="mx-auto w-full max-w-[720px] px-4 py-16 sm:px-6">
          <div className="rounded-2xl border border-[#e7b45b]/20 bg-[#12100b] p-7">
            <div className="flex size-10 items-center justify-center rounded-xl border border-[#e7b45b]/25 bg-[#e7b45b]/[0.08]">
              <LockKeyhole className="size-4 text-[#f1cf94]" />
            </div>
            <p className="eyebrow mt-5 text-[#f1cf94]/80">Admin access</p>
            <h1 className="display mt-2 text-2xl">Use an email account for the shared catalogue.</h1>
            <p className="mt-2 max-w-lg text-[11px] leading-6 text-muted-foreground">
              You are currently exploring as a guest, so your changes could not be
              attributed to a teammate. Sign out and continue with an email code to
              create or manage missions.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button
                className="h-9 gap-2 text-[11px]"
                onClick={async () => {
                  await signOut();
                  navigate("/auth?returnTo=%2Fadmin");
                }}
              >
                <ShieldCheck className="size-3.5" />
                Sign in with email
              </Button>
              <Button
                variant="outline"
                className="h-9 border-white/12 text-[11px]"
                onClick={() => navigate("/dashboard")}
              >
                Back to overview
              </Button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#05080d] text-foreground">
      <WorkspaceHeader active="admin" />
      <main className="mx-auto w-full max-w-[1360px] px-4 pb-16 pt-8 sm:px-6 lg:pt-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-3.5 text-[#6fd9e4]" />
              <p className="eyebrow text-[#9fe7ef]/80">Admin workspace</p>
            </div>
            <h1 className="display mt-2 text-[clamp(2rem,4vw,3rem)] leading-[1.03]">
              Keep the mission catalogue sharp.
            </h1>
            <p className="mt-2 max-w-xl text-[11.5px] leading-6 text-muted-foreground">
              Create learning briefs, edit the copy your team sees and decide what
              is published. The simulation engine stays untouched; this area owns
              the catalogue and its presentation.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/dashboard"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/12 px-3.5 text-[10.5px] text-foreground/80 transition-colors hover:border-white/20"
            >
              Back to overview
              <ArrowUpRight className="size-3" />
            </Link>
            <button
              type="button"
              onClick={() => openEditor()}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#6fd9e4] px-3.5 text-[11px] font-medium text-[#04151a] transition-colors hover:bg-[#8ae6ee]"
            >
              <Plus className="size-3.5" />
              New mission
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Total briefs", stats.total, "In the shared catalogue", "#e7eef5"],
            ["Published", stats.active, "Visible on every dashboard", "#a7e3c8"],
            ["Drafts", stats.draft, "Work in progress", "#f1cf94"],
            ["Archived", stats.archived, "Retained but not launchable", "#9aa9ba"],
          ].map(([label, value, detail, color]) => (
            <div key={String(label)} className="panel px-4 py-3.5">
              <p className="text-[8.5px] uppercase tracking-[0.15em] text-muted-foreground">{label}</p>
              <p className="data mt-1.5 text-[22px] leading-none" style={{ color: String(color) }}>
                {String(value).padStart(2, "0")}
              </p>
              <p className="mt-1 text-[8.5px] leading-4 text-muted-foreground/70">{detail}</p>
            </div>
          ))}
        </div>

        <section className="mt-3 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0a1018]">
          <div className="flex flex-col gap-2.5 border-b border-white/[0.07] px-4 py-3.5 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-1.5">
              {STATUS_FILTERS.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setFilter(entry.id)}
                  className={cn(
                    "rounded-full border px-2.5 py-1.5 text-[9.5px] transition-colors",
                    filter === entry.id
                      ? "border-[#6fd9e4]/30 bg-[#6fd9e4]/10 text-[#9fe7ef]"
                      : "border-white/[0.07] text-muted-foreground hover:border-white/15 hover:text-foreground",
                  )}
                >
                  {entry.label}
                </button>
              ))}
            </div>
            <label className="relative sm:ml-auto sm:w-64">
              <Search className="absolute left-2.5 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search briefs"
                aria-label="Search mission briefs"
                className="h-8 w-full rounded-lg border border-white/[0.08] bg-white/[0.02] pl-8 pr-3 text-[10px] text-foreground placeholder:text-muted-foreground/70 focus:border-[#6fd9e4]/35 focus:outline-none"
              />
            </label>
          </div>

          <div className="hidden grid-cols-[minmax(0,1.7fr)_0.7fr_0.75fr_0.75fr_90px] gap-3 border-b border-white/[0.06] px-4 py-2 text-[8px] uppercase tracking-[0.14em] text-muted-foreground md:grid">
            <span>Mission</span>
            <span>Planet</span>
            <span>Template</span>
            <span>Status</span>
            <span className="text-right">Actions</span>
          </div>

          {records === undefined ? (
            <div className="flex items-center justify-center gap-2 px-4 py-16 text-[10.5px] text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              Loading the catalogue…
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-4 py-14 text-center">
              <p className="text-[12px] text-foreground">No briefs match this view.</p>
              <p className="mt-1 text-[10px] text-muted-foreground">
                Try another status or create a new mission.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.055]">
              {filtered.map((record) => (
                <div
                  key={record._id}
                  className="group grid gap-3 px-4 py-3 transition-colors hover:bg-white/[0.018] md:grid-cols-[minmax(0,1.7fr)_0.7fr_0.75fr_0.75fr_90px] md:items-center"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <MissionGlyph planet={record.planet} className="size-9 shrink-0" />
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => openEditor(record)}
                        className="block max-w-full truncate text-left text-[11.5px] font-medium text-foreground transition-colors hover:text-[#9fe7ef]"
                      >
                        {record.title}
                      </button>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[8.5px] text-muted-foreground">
                        <span className="data">{record.codename}</span>
                        <span className="text-white/20">·</span>
                        <span className="truncate">{record.site}</span>
                      </p>
                    </div>
                  </div>

                  <div className="hidden md:block">
                    <PlanetPill planet={record.planet} />
                  </div>

                  <div className="hidden min-w-0 md:block">
                    <p className="data truncate text-[9px] text-foreground/70">
                      {scenarioById(record.scenarioId).codename}
                    </p>
                    <p className="mt-0.5 text-[8px] text-muted-foreground">
                      {record.durationSols} sols · {record.crew} crew
                    </p>
                  </div>

                  <div className="hidden md:block">
                    <StatusPill status={record.status} />
                  </div>

                  <div className="flex items-center gap-1 md:justify-end">
                    <span className="mr-auto md:hidden">
                      <StatusPill status={record.status} />
                    </span>
                    <Link
                      to={`/missions/${record.slug}`}
                      aria-label={`Open ${record.title}`}
                      className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-white/[0.05] hover:text-foreground"
                    >
                      <ArrowUpRight className="size-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEditor(record)}
                      aria-label={`Edit ${record.title}`}
                      className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-white/[0.05] hover:text-foreground"
                    >
                      <Pencil className="size-3.5" />
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          aria-label={`More actions for ${record.title}`}
                          className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-white/[0.05] hover:text-foreground"
                        >
                          <MoreHorizontal className="size-3.5" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuLabel className="text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                          Manage mission
                        </DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => openEditor(record)}>
                          <FilePenLine className="size-3.5" /> Edit brief
                        </DropdownMenuItem>
                        {record.status !== "active" && (
                          <DropdownMenuItem onClick={() => void handleStatus(record, "active")}>
                            <Send className="size-3.5" /> Publish
                          </DropdownMenuItem>
                        )}
                        {record.status !== "draft" && (
                          <DropdownMenuItem onClick={() => void handleStatus(record, "draft")}>
                            <FilePenLine className="size-3.5" /> Move to drafts
                          </DropdownMenuItem>
                        )}
                        {record.status !== "archived" && (
                          <DropdownMenuItem onClick={() => void handleStatus(record, "archived")}>
                            <Archive className="size-3.5" /> Archive
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => setDeleteTarget(record)}
                          className="text-[#f5a09e] focus:text-[#f5a09e]"
                        >
                          <Trash2 className="size-3.5" /> Delete permanently
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="mt-3 grid gap-3 lg:grid-cols-3">
          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.015] p-4">
            <div className="flex items-center gap-2">
              <Users className="size-3.5 text-[#8fe2ea]" />
              <p className="eyebrow text-[8px]">Who can edit</p>
            </div>
            <p className="mt-1.5 text-[9.5px] leading-4 text-muted-foreground">
              Every signed-in teammate with an email account can manage the
              catalogue. Guest sessions can explore missions but cannot change
              shared content.
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.015] p-4">
            <div className="flex items-center gap-2">
              <CircleAlert className="size-3.5 text-[#f1cf94]" />
              <p className="eyebrow text-[8px]">Publishing model</p>
            </div>
            <p className="mt-1.5 text-[9.5px] leading-4 text-muted-foreground">
              Drafts are only visible here. Published missions appear on every
              team overview; archived missions stay in the record but cannot be
              launched.
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.015] p-4">
            <div className="flex items-center gap-2">
              <Rocket className="size-3.5 text-[#74c9a4]" />
              <p className="eyebrow text-[8px]">Simulation link</p>
            </div>
            <p className="mt-1.5 text-[9.5px] leading-4 text-muted-foreground">
              Each brief points at a scenario template. Editing the title, copy or
              crew count changes the assignment, not the engineering model.
            </p>
          </div>
        </div>
      </main>

      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto border-white/10 bg-[#0a1119] p-0">
          <DialogHeader className="border-b border-white/[0.07] px-5 py-4">
            <DialogTitle className="text-[15px]">
              {editingId ? "Edit mission brief" : "Create a mission brief"}
            </DialogTitle>
            <DialogDescription className="text-[10px] leading-4 text-muted-foreground">
              This copy appears on the team overview and the mission detail page.
              Keep it specific enough for another teammate to run the assignment.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void handleSave();
            }}
            className="space-y-4 px-5 py-4"
          >
            <div className="grid gap-3 sm:grid-cols-[1fr_150px]">
              <div>
                <FieldLabel>Mission title</FieldLabel>
                <Input
                  value={form.title}
                  onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                  placeholder="e.g. South Pole Power Watch"
                  aria-label="Mission title"
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <FieldLabel hint="shown in data">Codename</FieldLabel>
                <Input
                  value={form.codename}
                  onChange={(event) => setForm((current) => ({ ...current, codename: event.target.value }))}
                  placeholder="LUNA-22"
                  aria-label="Mission codename"
                  className={cn(inputClass, "data uppercase")}
                  required
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <FieldLabel>Planet</FieldLabel>
                <select
                  value={form.planet}
                  aria-label="Planet"
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      planet: event.target.value as MissionPlanet,
                    }))
                  }
                  className={inputClass}
                >
                  <option value="lunar">Lunar</option>
                  <option value="mars">Martian</option>
                </select>
              </div>
              <div>
                <FieldLabel>Difficulty</FieldLabel>
                <select
                  value={form.difficulty}
                  aria-label="Difficulty"
                  onChange={(event) =>
                    setForm((current) => ({ ...current, difficulty: event.target.value }))
                  }
                  className={inputClass}
                >
                  {DIFFICULTIES.map((difficulty) => (
                    <option key={difficulty} value={difficulty}>
                      {difficulty[0].toUpperCase() + difficulty.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <FieldLabel>Status</FieldLabel>
                <select
                  value={form.status}
                  aria-label="Publication status"
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      status: event.target.value as MissionStatus,
                    }))
                  }
                  className={inputClass}
                >
                  <option value="draft">Draft</option>
                  <option value="active">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-[1fr_90px_90px]">
              <div>
                <FieldLabel hint="sets the site label">Landing site</FieldLabel>
                <Input
                  value={form.site}
                  onChange={(event) => setForm((current) => ({ ...current, site: event.target.value }))}
                  aria-label="Landing site"
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <FieldLabel>Crew</FieldLabel>
                <Input
                  type="number"
                  min={1}
                  max={12}
                  value={form.crew}
                  aria-label="Crew size"
                  onChange={(event) => setForm((current) => ({ ...current, crew: event.target.value }))}
                  className={cn(inputClass, "data")}
                />
              </div>
              <div>
                <FieldLabel>Sols</FieldLabel>
                <Input
                  type="number"
                  min={10}
                  max={1000}
                  step={10}
                  value={form.durationSols}
                  aria-label="Mission duration in sols"
                  onChange={(event) =>
                    setForm((current) => ({ ...current, durationSols: event.target.value }))
                  }
                  className={cn(inputClass, "data")}
                />
              </div>
            </div>

            <div>
              <FieldLabel hint="one sentence for cards">Summary</FieldLabel>
              <Textarea
                value={form.summary}
                onChange={(event) => setForm((current) => ({ ...current, summary: event.target.value }))}
                rows={2}
                aria-label="Mission summary"
                placeholder="What is the team practising, and what pressure will they feel?"
                className="min-h-16 border-white/[0.09] bg-white/[0.02] text-[10.5px] leading-5"
                required
              />
            </div>

            <div>
              <FieldLabel hint="the full detail-page narrative">Briefing</FieldLabel>
              <Textarea
                value={form.briefing}
                onChange={(event) => setForm((current) => ({ ...current, briefing: event.target.value }))}
                rows={4}
                aria-label="Mission briefing"
                placeholder="Set the scene, the pressure and what the team needs to prove."
                className="min-h-24 border-white/[0.09] bg-white/[0.02] text-[10.5px] leading-5"
              />
            </div>

            <div>
              <FieldLabel hint="the learning angle">Focus</FieldLabel>
              <Textarea
                value={form.focus}
                onChange={(event) => setForm((current) => ({ ...current, focus: event.target.value }))}
                rows={2}
                aria-label="Learning focus"
                placeholder="e.g. Storage sizing · seasonal heating load"
                className="min-h-16 border-white/[0.09] bg-white/[0.02] text-[10.5px] leading-5"
              />
            </div>

            <div>
              <FieldLabel hint="one objective per line">Objectives</FieldLabel>
              <Textarea
                value={form.objectives}
                onChange={(event) => setForm((current) => ({ ...current, objectives: event.target.value }))}
                rows={4}
                aria-label="Mission objectives, one per line"
                placeholder={"Reach Sol 120 with the crew alive.\nKeep the water loop non-negative."}
                className="min-h-24 border-white/[0.09] bg-white/[0.02] font-mono text-[10px] leading-5"
              />
            </div>

            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[9.5px] text-foreground/85">Engineering template</p>
                  <p className="mt-0.5 text-[8.5px] leading-4 text-muted-foreground">
                    The simulation configuration this brief will launch.
                  </p>
                </div>
                <select
                  value={form.scenarioId}
                  aria-label="Engineering template"
                  onChange={(event) =>
                    setForm((current) => ({ ...current, scenarioId: event.target.value }))
                  }
                  className="h-8 max-w-56 rounded-lg border border-white/[0.09] bg-[#0b121b] px-2 text-[9.5px] text-foreground focus:border-[#6fd9e4]/40 focus:outline-none"
                >
                  {SCENARIOS.map((scenario) => (
                    <option key={scenario.id} value={scenario.id}>
                      {scenario.name} · {scenario.codename}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-[#f0726f]/20 bg-[#f0726f]/[0.07] px-3 py-2 text-[10px] leading-4 text-[#f8a3a1]"
              >
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-4">
              <div className="flex items-center gap-2 text-[8.5px] text-muted-foreground">
                {editingId ? (
                  <>
                    <Check className="size-3 text-[#74c9a4]" />
                    Changes are shared immediately.
                  </>
                ) : (
                  <>
                    <Plus className="size-3 text-[#6fd9e4]" />
                    A unique link is generated from the title.
                  </>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  className="h-8 text-[10px]"
                  onClick={() => setEditorOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </Button>
                <Button type="submit" className="h-8 gap-1.5 px-3 text-[10.5px]" disabled={saving}>
                  {saving ? <Loader2 className="size-3 animate-spin" /> : <Check className="size-3" />}
                  {editingId ? "Save brief" : "Create brief"}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent className="border-white/10 bg-[#0a1119]">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this mission brief?</AlertDialogTitle>
            <AlertDialogDescription className="text-[11px] leading-5 text-muted-foreground">
              {deleteTarget?.title} will disappear from the shared catalogue and
              its detail link will stop working. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-8 text-[10px]">Keep mission</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleRemove()}
              className="h-8 bg-[#f0726f] text-[10px] text-[#1b0808] hover:bg-[#f58b88]"
            >
              Delete permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
