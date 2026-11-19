import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  CloudDownload,
  Globe2,
  Moon,
  Rocket,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { BrandLockup } from "@/components/BrandMark";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { SCENARIOS, scenarioById } from "@/sim/scenarios";
import { createMission } from "@/sim/engine";
import type { Difficulty, Planet } from "@/sim/types";
import { useMissionStore } from "@/state/mission";
import { useUIStore } from "@/state/ui";
import { useAuth } from "@/hooks/use-auth";
import { fmt } from "@/lib/format";
import { Meter, SectionLabel, StatusDot } from "./primitives";
import { cn } from "@/lib/utils";

const FILTERS: { id: "all" | Planet; label: string }[] = [
  { id: "all", label: "All profiles" },
  { id: "lunar", label: "Lunar" },
  { id: "mars", label: "Martian" },
];

const DIFFICULTIES: { id: Difficulty; label: string; hint: string }[] = [
  { id: "cadet", label: "Cadet", hint: "Forgiving wear and failure rates" },
  { id: "engineer", label: "Engineer", hint: "Documented baseline assumptions" },
  { id: "commander", label: "Commander", hint: "Accelerated wear, harsher outcomes" },
];

export function MissionSetup({ embedded = false }: { embedded?: boolean }) {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const currentMission = useMissionStore((s) => s.mission);
  const startMission = useMissionStore((s) => s.startMission);
  const importSave = useMissionStore((s) => s.importSave);
  const closeView = useUIStore((s) => s.closeView);
  const startTutorial = useUIStore((s) => s.startTutorial);
  const tutorialSeen = useUIStore((s) => s.tutorialSeen);

  const [filter, setFilter] = useState<"all" | Planet>("all");
  const [scenarioId, setScenarioId] = useState(
    currentMission?.scenarioId ?? SCENARIOS[0].id,
  );
  const scenario = scenarioById(scenarioId);
  const [crew, setCrew] = useState(scenario.crew);
  const [duration, setDuration] = useState(scenario.durationSols);
  const [difficulty, setDifficulty] = useState<Difficulty>(scenario.difficulty);
  const fileRef = useRef<HTMLInputElement>(null);

  const selectScenario = (id: string) => {
    const next = scenarioById(id);
    setScenarioId(id);
    setCrew(next.crew);
    setDuration(next.durationSols);
    setDifficulty(next.difficulty);
  };

  const preview = useMemo(
    () => createMission(scenario, { crew, durationSols: duration, difficulty }),
    [scenario, crew, duration, difficulty],
  );

  const filtered = SCENARIOS.filter((s) => filter === "all" || s.planet === filter);
  const batteryHours =
    preview.resources.batteryKWh / Math.max(1, preview.flows.powerDemandKw);
  const foodDays = preview.resources.foodKg / Math.max(0.1, crew * 1.8);
  const waterNet = preview.flows.waterProducedLPerDay - preview.flows.waterConsumedLPerDay;

  const handleStart = () => {
    startMission(scenario.id, { crew, durationSols: duration, difficulty });
    if (embedded) closeView();
    if (!tutorialSeen) startTutorial();
    toast.success(`${scenario.codename} initiated`, {
      description: `${scenario.site} · ${crew} crew · ${duration} sols`,
    });
  };

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const result = importSave(text);
    if (result.ok) {
      toast.success("Mission imported", { description: file.name });
      if (embedded) closeView();
    } else {
      toast.error("Import failed", { description: result.reason });
    }
  };

  return (
    <div
      className={cn(
        "bg-background",
        embedded ? "max-h-[88vh] overflow-y-auto" : "min-h-screen overflow-y-auto",
      )}
    >
      <div className="mx-auto w-full max-w-[1280px] px-4 pb-12 pt-4 sm:px-6 lg:pt-6">
        <header className="flex items-center justify-between gap-4">
          {embedded ? (
            <div>
              <p className="eyebrow">Learning catalogue</p>
              <h1 className="display mt-1 text-lg">Choose a mission</h1>
            </div>
          ) : (
            <BrandLockup />
          )}
          <div className="flex items-center gap-2">
            {!embedded && user?.name && (
              <span className="hidden text-[11px] text-muted-foreground sm:inline">
                Signed in as {user.name}
              </span>
            )}
            {!embedded && (
              <Button
                variant="ghost"
                size="sm"
                className="text-[11px]"
                onClick={() => navigate("/dashboard")}
              >
                <ChevronLeft className="size-3.5" /> Workspace
              </Button>
            )}
            {!embedded && (
              <Button
                variant="outline"
                size="sm"
                className="text-[11px]"
                onClick={async () => {
                  await signOut();
                  navigate("/");
                }}
              >
                Sign out
              </Button>
            )}
            {embedded && (
              <button
                type="button"
                onClick={closeView}
                aria-label="Close mission selection"
                className="rounded-md p-1.5 text-muted-foreground hover:bg-white/[0.05] hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </header>

        <div className="mt-7 grid gap-5 lg:grid-cols-[1fr_380px] lg:items-start">
          <div>
            <div className="max-w-2xl">
              <SectionLabel>Mission selection</SectionLabel>
              <h2 className="display mt-3 text-3xl leading-[1.08] tracking-tight sm:text-4xl">
                Choose a learning mission.
              </h2>
              <p className="mt-3 max-w-xl text-[13px] leading-6 text-muted-foreground">
                Eight briefs, one engineering engine. Each mission changes the environment,
                starting infrastructure, objectives and the pressure your team will face.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-1.5">
              {FILTERS.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setFilter(entry.id)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-[10px] transition-colors",
                    filter === entry.id
                      ? "border-[#6fd9e4]/30 bg-[#6fd9e4]/10 text-[#9fe7ef]"
                      : "border-white/[0.08] text-muted-foreground hover:border-white/15 hover:text-foreground",
                  )}
                >
                  {entry.label}
                </button>
              ))}
              <span className="data ml-auto text-[9px] text-muted-foreground">
                {filtered.length} profiles
              </span>
            </div>

            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {filtered.map((entry) => {
                const selected = entry.id === scenarioId;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => selectScenario(entry.id)}
                    className={cn(
                      "group relative overflow-hidden rounded-xl border p-3.5 text-left transition-all",
                      selected
                        ? "border-[#6fd9e4]/35 bg-[#101d26]/80 shadow-[0_0_0_1px_rgba(111,217,228,0.08),0_18px_40px_-24px_rgba(0,0,0,0.9)]"
                        : "border-white/[0.07] bg-[#0c121a]/60 hover:border-white/15 hover:bg-[#0e1620]/80",
                    )}
                    aria-pressed={selected}
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
                        {entry.planet === "lunar" ? <Moon className="size-3" /> : <Globe2 className="size-3" />}
                        {entry.planet === "lunar" ? "Lunar" : "Martian"}
                      </span>
                      <span className="data text-[9px] text-muted-foreground">{entry.codename}</span>
                    </div>
                    <h3 className="display mt-2 text-[15px] text-foreground">{entry.name}</h3>
                    <p className="mt-1.5 line-clamp-2 min-h-[32px] text-[10.5px] leading-4 text-muted-foreground">
                      {entry.tagline}
                    </p>
                    <div className="mt-3 flex items-center gap-2.5 border-t border-white/[0.06] pt-2.5 text-[9px] text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <CalendarDays className="size-2.5" /> {entry.durationSols} sols
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="size-2.5" /> {entry.crew}
                      </span>
                      <span className="capitalize">{entry.difficulty}</span>
                      {selected && (
                        <span className="ml-auto flex items-center gap-1 text-[#9fe7ef]">
                          <Check className="size-3" /> selected
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {scenario.challenges.map((challenge) => (
                <span
                  key={challenge}
                  className="chip border-white/[0.08] bg-white/[0.02] text-[9px] text-muted-foreground"
                >
                  <StatusDot tone="warn" /> {challenge}
                </span>
              ))}
            </div>
          </div>

          <aside className="rounded-2xl border border-white/[0.08] bg-[#0b1119]/85 p-4 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)] lg:sticky lg:top-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow text-[8.5px]">{scenario.codename}</p>
                <h3 className="display mt-1 text-base">{scenario.name}</h3>
                <p className="mt-0.5 text-[10px] text-muted-foreground">
                  {scenario.site} · {scenario.planet === "lunar" ? "Moon" : "Mars"}
                </p>
              </div>
              <Rocket className="size-4 text-[#6fd9e4]" />
            </div>

            <p className="mt-3 text-[10.5px] leading-[1.6] text-muted-foreground">
              {scenario.briefing}
            </p>

            <div className="mt-4 space-y-3.5">
              <div>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-foreground/85">Crew size</span>
                  <span className="data text-muted-foreground">{crew} crew</span>
                </div>
                <Slider
                  className="mt-2"
                  min={2}
                  max={8}
                  step={1}
                  value={[crew]}
                  onValueChange={([value]) => setCrew(value)}
                  aria-label="Crew size"
                />
              </div>
              <div>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-foreground/85">Mission duration</span>
                  <span className="data text-muted-foreground">{duration} sols</span>
                </div>
                <Slider
                  className="mt-2"
                  min={40}
                  max={500}
                  step={10}
                  value={[duration]}
                  onValueChange={([value]) => setDuration(value)}
                  aria-label="Mission duration in sols"
                />
              </div>
              <div>
                <p className="text-[10px] text-foreground/85">Difficulty</p>
                <div className="mt-1.5 grid grid-cols-3 gap-1">
                  {DIFFICULTIES.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => setDifficulty(entry.id)}
                      title={entry.hint}
                      className={cn(
                        "rounded-lg border px-1 py-1.5 text-[9.5px] transition-colors",
                        difficulty === entry.id
                          ? "border-[#6fd9e4]/30 bg-[#6fd9e4]/10 text-[#9fe7ef]"
                          : "border-white/[0.08] text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {entry.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-white/[0.06] bg-white/[0.018] p-3">
              <div className="flex items-center justify-between">
                <p className="eyebrow text-[8.5px]">Engineering load preview</p>
                <span className="data text-[8.5px] text-muted-foreground">initial state</span>
              </div>
              <div className="mt-2.5 space-y-2">
                <div>
                  <div className="flex items-center justify-between text-[9.5px]">
                    <span className="text-muted-foreground">Generation vs demand</span>
                    <span className="data text-foreground">
                      {fmt(preview.flows.powerGenKw, 1)} / {fmt(preview.flows.powerDemandKw, 1)} kW
                    </span>
                  </div>
                  <Meter
                    value={(preview.flows.powerGenKw / Math.max(1, preview.flows.powerDemandKw)) * 100}
                    tone={preview.flows.powerGenKw >= preview.flows.powerDemandKw ? "ok" : "warn"}
                    className="mt-1"
                    height="h-1"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 text-[9.5px]">
                  <div className="rounded-lg bg-white/[0.025] px-2 py-1.5">
                    <p className="text-muted-foreground">Battery autonomy</p>
                    <p className="data mt-0.5 text-foreground">{batteryHours.toFixed(1)} h</p>
                  </div>
                  <div className="rounded-lg bg-white/[0.025] px-2 py-1.5">
                    <p className="text-muted-foreground">Stored food</p>
                    <p className="data mt-0.5 text-foreground">{foodDays.toFixed(1)} sols</p>
                  </div>
                  <div className="rounded-lg bg-white/[0.025] px-2 py-1.5">
                    <p className="text-muted-foreground">Water balance</p>
                    <p
                      className={cn(
                        "data mt-0.5",
                        waterNet >= 0 ? "text-[#74c9a4]" : "text-[#e7b45b]",
                      )}
                    >
                      {waterNet >= 0 ? "+" : ""}
                      {waterNet.toFixed(0)} L/sol
                    </p>
                  </div>
                  <div className="rounded-lg bg-white/[0.025] px-2 py-1.5">
                    <p className="text-muted-foreground">Budget / mass</p>
                    <p className="data mt-0.5 text-foreground">
                      {fmt(scenario.budget)} MCr · {fmt(scenario.massBudgetKg / 1000, 0)} t
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-3">
              <p className="eyebrow text-[8.5px]">Mission objectives</p>
              <ul className="mt-1.5 space-y-1">
                {scenario.objectives.map((objective) => (
                  <li key={objective.id} className="flex items-start gap-1.5 text-[9.5px] leading-4">
                    <span className="mt-1.5 size-1 shrink-0 rounded-full bg-[#6fd9e4]/70" />
                    <span className="text-muted-foreground">
                      <span className="text-foreground/85">{objective.label}</span> — {objective.detail}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <Button className="mt-4 h-10 w-full gap-2 text-[11px]" onClick={handleStart}>
              Launch mission <ArrowRight className="size-3.5" />
            </Button>
            <p className="mt-2 text-center text-[8.5px] leading-4 text-muted-foreground">
              Starting a new mission replaces the live save. Completed runs stay in the archive.
            </p>
            <div className="mt-3 flex items-center justify-center gap-2 border-t border-white/[0.06] pt-3">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex items-center gap-1.5 text-[9px] text-muted-foreground transition-colors hover:text-foreground"
              >
                <CloudDownload className="size-3" /> Import a saved mission file
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(event) => {
                  void handleImport(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
