import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useMutation, useQuery } from "convex/react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Gauge,
  Globe2,
  Layers3,
  Moon,
  PencilLine,
  Rocket,
  ShieldCheck,
  Users,
  Weight,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { WorkspaceHeader } from "@/components/workspace/WorkspaceHeader";
import {
  PLANET_META,
  PlanetPill,
  StatusPill,
} from "@/components/workspace/mission-ui";
import { useMissionStore } from "@/state/mission";
import { useUIStore } from "@/state/ui";
import { scenarioById } from "@/sim/scenarios";
import { cn } from "@/lib/utils";

function Fact({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Users;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-[8px] uppercase tracking-[0.13em] text-muted-foreground">
        <Icon className="size-2.5" />
        {label}
      </div>
      <p className="data mt-1.5 text-[11.5px] text-foreground">{value}</p>
    </div>
  );
}

export default function MissionDetail() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const record = useQuery(api.missions.getBySlug, { slug: slug ?? "" });
  const seed = useMutation(api.missions.seedIfEmpty);
  const startMission = useMissionStore((s) => s.startMission);
  const startTutorial = useUIStore((s) => s.startTutorial);
  const tutorialSeen = useUIStore((s) => s.tutorialSeen);
  const seeded = useRef(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (seeded.current) return;
    seeded.current = true;
    void seed({})
      .then(() => setReady(true))
      .catch(() => setReady(true));
  }, [seed]);

  if (!ready && !record) {
    return (
      <div className="min-h-screen bg-[#05080d]">
        <WorkspaceHeader active="mission" />
        <div className="mx-auto flex min-h-[50vh] max-w-[1360px] items-center justify-center px-4">
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <span className="size-1.5 animate-pulse rounded-full bg-[#6fd9e4]" />
            Loading the mission brief…
          </div>
        </div>
      </div>
    );
  }

  if (!record) {
    return (
      <div className="min-h-screen bg-[#05080d]">
        <WorkspaceHeader active="mission" />
        <main className="mx-auto w-full max-w-[900px] px-4 py-16 sm:px-6">
          <div className="rounded-2xl border border-white/[0.08] bg-[#0a1018] p-8 text-center">
            <p className="eyebrow">Mission not found</p>
            <h1 className="display mt-2 text-2xl">This brief is no longer in the catalogue.</h1>
            <p className="mx-auto mt-2 max-w-md text-[11px] leading-5 text-muted-foreground">
              It may have been deleted or its link may be out of date. Head back to
              the team overview to choose another mission.
            </p>
            <Link
              to="/dashboard"
              className="mt-5 inline-flex h-9 items-center gap-2 rounded-lg bg-[#6fd9e4] px-4 text-[11px] font-medium text-[#04151a]"
            >
              <ArrowLeft className="size-3.5" />
              Back to the overview
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const planet = PLANET_META[record.planet];
  const scenario = scenarioById(record.scenarioId);
  const isPublished = record.status === "active";

  const handleLaunch = () => {
    if (!isPublished) return;
    startMission(record.scenarioId, {
      crew: record.crew,
      durationSols: record.durationSols,
      name: record.title,
      site: record.site,
      briefSlug: record.slug,
    });
    if (!tutorialSeen) startTutorial();
    toast.success(`${record.codename} launched`, {
      description: `${record.site} · ${record.crew} crew · ${record.durationSols} sols`,
    });
    navigate("/command");
  };

  return (
    <div className="min-h-screen bg-[#05080d] text-foreground">
      <WorkspaceHeader active="mission" />

      <main className="mx-auto w-full max-w-[1360px] px-4 pb-16 pt-5 sm:px-6">
        <nav className="flex flex-wrap items-center gap-1.5 text-[9.5px] text-muted-foreground">
          <Link to="/dashboard" className="transition-colors hover:text-foreground">
            Team overview
          </Link>
          <span className="text-white/20">/</span>
          <Link to="/dashboard#catalogue" className="transition-colors hover:text-foreground">
            Catalogue
          </Link>
          <span className="text-white/20">/</span>
          <span className="data text-foreground/75">{record.codename}</span>
        </nav>

        <section className="relative mt-4 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0a1018]">
          <div
            className="pointer-events-none absolute inset-y-0 right-0 w-[55%] opacity-70"
            style={{ background: planet.gradient }}
          />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-[55%] bg-[linear-gradient(90deg,#0a1018_0%,rgba(10,16,24,0.7)_35%,rgba(10,16,24,0.15)_100%)]" />
          <div className="pointer-events-none absolute inset-0 grid-lines opacity-10" />

          <div className="relative grid gap-6 p-5 sm:p-7 lg:grid-cols-[1fr_260px] lg:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <PlanetPill planet={record.planet} />
                <StatusPill status={record.status} />
                <span className="data text-[9px] uppercase tracking-[0.14em] text-white/40">
                  {record.codename}
                </span>
              </div>
              <h1 className="display mt-4 max-w-2xl text-[clamp(2rem,4.8vw,3.5rem)] leading-[1.03]">
                {record.title}
              </h1>
              <p className="mt-3 max-w-xl text-[12px] leading-6 text-muted-foreground">
                {record.summary}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[9.5px] text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  {record.planet === "lunar" ? <Moon className="size-3" /> : <Globe2 className="size-3" />}
                  {record.site}
                </span>
                <span className="flex items-center gap-1.5">
                  <Users className="size-3" />
                  {record.crew} crew
                </span>
                <span className="flex items-center gap-1.5">
                  <CalendarDays className="size-3" />
                  {record.durationSols} sols
                </span>
                <span className="flex items-center gap-1.5 capitalize">
                  <Gauge className="size-3" />
                  {record.difficulty}
                </span>
              </div>
            </div>

            <div className="relative hidden justify-self-end lg:block">
              <div className="relative size-48">
                <div className="absolute inset-0 rounded-full border border-white/10" />
                <div className="absolute inset-5 rounded-full border border-white/[0.08]" />
                <div
                  className="absolute inset-9 rounded-full border"
                  style={{ borderColor: planet.border }}
                />
                <div
                  className="absolute inset-0 rounded-full opacity-60 blur-2xl"
                  style={{ background: planet.soft }}
                />
                <div className="absolute left-1/2 top-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border"
                  style={{ borderColor: planet.border, background: planet.gradient }}
                >
                  <span className="data text-[9px] uppercase tracking-[0.16em]" style={{ color: planet.accent }}>
                    {record.planet === "lunar" ? "LUN" : "MRS"}
                  </span>
                </div>
                <div className="absolute right-7 top-5 size-1.5 rounded-full" style={{ background: planet.accent }} />
                <div className="absolute bottom-8 left-5 size-1 rounded-full" style={{ background: planet.accent, opacity: 0.6 }} />
              </div>
            </div>
          </div>
        </section>

        <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_340px]">
          <div className="space-y-3">
            <section className="panel p-5">
              <div className="flex items-center gap-2">
                <BookOpen className="size-3.5 text-[#6fd9e4]" />
                <p className="eyebrow">Mission brief</p>
              </div>
              <p className="mt-3 text-[11.5px] leading-6 text-foreground/85">
                {record.briefing || scenario.briefing}
              </p>
              <div className="mt-4 rounded-xl border border-[#6fd9e4]/15 bg-[#6fd9e4]/[0.045] px-3.5 py-3">
                <p className="eyebrow text-[8px] text-[#9fe7ef]/75">Learning focus</p>
                <p className="mt-1.5 text-[10.5px] leading-5 text-foreground/85">
                  {record.focus || "Systems thinking, resource accounting and engineering trade-offs."}
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {scenario.challenges.map((challenge) => (
                  <span
                    key={challenge}
                    className="chip border-white/[0.08] bg-white/[0.02] text-[8.5px] text-muted-foreground"
                  >
                    <span className="size-1 rounded-full bg-[#e7b45b]/80" />
                    {challenge}
                  </span>
                ))}
              </div>
            </section>

            <section className="panel p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="size-3.5 text-[#74c9a4]" />
                  <p className="eyebrow">Objectives</p>
                </div>
                <span className="data text-[8.5px] text-muted-foreground">
                  {record.objectives.length} tracked
                </span>
              </div>
              <ul className="mt-3 space-y-2">
                {record.objectives.map((objective, index) => (
                  <li
                    key={`${objective}-${index}`}
                    className="flex items-start gap-2.5 border-b border-white/[0.045] pb-2 text-[10.5px] leading-5 last:border-0 last:pb-0"
                  >
                    <span className="data mt-0.5 w-4 shrink-0 text-[8px] text-white/25">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="text-muted-foreground">{objective}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="panel p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock3 className="size-3.5 text-[#e7b45b]" />
                  <p className="eyebrow">Scheduled events</p>
                </div>
                <span className="data text-[8.5px] text-muted-foreground">scenario timeline</span>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {scenario.schedule.map((event) => (
                  <div
                    key={`${event.sol}-${event.title}`}
                    className="rounded-xl border border-white/[0.06] bg-white/[0.018] px-3 py-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="data text-[8.5px] text-[#f1cf94]">Sol {event.sol}</span>
                      <span className="text-[7.5px] uppercase tracking-[0.12em] text-muted-foreground">
                        {event.type}
                      </span>
                    </div>
                    <p className="mt-1 text-[10px] font-medium text-foreground/90">{event.title}</p>
                    <p className="mt-0.5 text-[9px] leading-4 text-muted-foreground">{event.detail}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">
            <div className="rounded-2xl border border-white/[0.09] bg-[#0b121b] p-5">
              <div className="flex items-center justify-between">
                <p className="eyebrow">Launch control</p>
                <span className={cn("size-1.5 rounded-full", isPublished ? "bg-[#74c9a4]" : "bg-[#e7b45b]")} />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Fact icon={Users} label="Crew" value={`${record.crew} people`} />
                <Fact icon={CalendarDays} label="Duration" value={`${record.durationSols} sols`} />
                <Fact icon={Weight} label="Mass budget" value={`${Math.round(scenario.massBudgetKg / 1000)} t`} />
                <Fact icon={Layers3} label="Build budget" value={`${scenario.budget.toLocaleString()} MCr`} />
              </div>

              <div className="mt-4 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[8.5px] uppercase tracking-[0.12em] text-muted-foreground">
                    Engineering template
                  </span>
                  <span className="data text-[8.5px] text-foreground/80">{scenario.codename}</span>
                </div>
                <p className="mt-1 text-[9px] leading-4 text-muted-foreground">
                  This brief launches the shared simulation with its own crew and
                  duration. Your current live save will be replaced.
                </p>
              </div>

              <button
                type="button"
                onClick={handleLaunch}
                disabled={!isPublished}
                className={cn(
                  "mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg text-[11px] font-medium transition-colors",
                  isPublished
                    ? "bg-[#6fd9e4] text-[#04151a] hover:bg-[#8ae6ee]"
                    : "cursor-not-allowed border border-white/10 bg-white/[0.03] text-muted-foreground",
                )}
              >
                <Rocket className="size-3.5" />
                {isPublished ? "Begin mission" : "Not published"}
              </button>
              {!isPublished && (
                <p className="mt-2 flex items-start gap-1.5 text-[8.5px] leading-4 text-[#f1cf94]/80">
                  <CircleAlert className="mt-0.5 size-3 shrink-0" />
                  This mission is {record.status}. An admin needs to publish it before
                  the team can launch it.
                </p>
              )}

              <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3">
                <Link
                  to={`/admin?mission=${record.slug}`}
                  className="flex items-center gap-1.5 text-[9.5px] text-muted-foreground transition-colors hover:text-foreground"
                >
                  <PencilLine className="size-3" />
                  Edit this brief
                </Link>
                <Link
                  to="/dashboard"
                  className="flex items-center gap-1.5 text-[9.5px] text-muted-foreground transition-colors hover:text-foreground"
                >
                  <ArrowLeft className="size-3" />
                  Back
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.015] p-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-3.5 text-[#72c9a4]" />
                <p className="eyebrow text-[8px]">Admin note</p>
              </div>
              <p className="mt-1.5 text-[9.5px] leading-4 text-muted-foreground">
                Changes to the brief are shared with the team. Simulation math stays
                in the engineering engine, so editing copy here cannot silently
                change the physics.
              </p>
              <Link
                to="/admin"
                className="mt-2.5 inline-flex items-center gap-1 text-[9.5px] text-[#9fe7ef] hover:text-white"
              >
                Open the admin workspace
                <ArrowRight className="size-3" />
              </Link>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
