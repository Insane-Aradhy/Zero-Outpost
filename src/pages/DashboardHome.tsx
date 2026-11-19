import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useMutation, useQuery } from "convex/react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleDot,
  Gauge,
  Globe2,
  History,
  Moon,
  Plus,
  Rocket,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import { WorkspaceHeader } from "@/components/workspace/WorkspaceHeader";
import {
  MissionGlyph,
  PLANET_META,
  PlanetPill,
} from "@/components/workspace/mission-ui";
import type { MissionPlanet, MissionSummary } from "@/components/workspace/types";
import { useAuth } from "@/hooks/use-auth";
import { useMissionStore } from "@/state/mission";
import { cn } from "@/lib/utils";

type Filter = "all" | MissionPlanet;

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All missions" },
  { id: "lunar", label: "Lunar" },
  { id: "mars", label: "Martian" },
];

function useMissionCatalogue() {
  const seed = useMutation(api.missions.seedIfEmpty);
  const seeded = useRef(false);
  const missions = useQuery(api.missions.listPublished);

  useEffect(() => {
    if (seeded.current) return;
    seeded.current = true;
    void seed({}).catch(() => {
      seeded.current = false;
    });
  }, [seed]);

  return missions;
}

function StatCard({
  label,
  value,
  detail,
  accent,
}: {
  label: string;
  value: string;
  detail: string;
  accent?: string;
}) {
  return (
    <div className="panel px-4 py-3.5">
      <p className="text-[9px] uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
      <p
        className="data mt-1.5 text-[22px] leading-none text-foreground"
        style={accent ? { color: accent } : undefined}
      >
        {value}
      </p>
      <p className="mt-1 text-[9px] leading-4 text-muted-foreground/75">{detail}</p>
    </div>
  );
}

export default function DashboardHome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const mission = useMissionStore((s) => s.mission);
  const archives = useMissionStore((s) => s.archives);
  const loadArchive = useMissionStore((s) => s.loadArchive);
  const missions = useMissionCatalogue();

  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const displayName = user?.name || user?.email?.split("@")[0] || "Crew";
  const firstName = displayName.split(" ")[0];

  const filtered = useMemo(() => {
    const records = (missions ?? []) as MissionSummary[];
    const text = query.trim().toLowerCase();
    return records.filter((record) => {
      if (filter !== "all" && record.planet !== filter) return false;
      if (!text) return true;
      return `${record.title} ${record.codename} ${record.site} ${record.focus}`
        .toLowerCase()
        .includes(text);
    });
  }, [missions, filter, query]);

  const liveMission = mission;
  const objectiveDone = liveMission
    ? liveMission.objectives.filter((objective) => objective.met).length
    : 0;

  return (
    <div className="min-h-screen bg-[#05080d] text-foreground">
      <WorkspaceHeader />
      <main className="mx-auto w-full max-w-[1360px] px-4 pb-16 pt-8 sm:px-6 lg:pt-10">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-[#6fd9e4]" />
              <p className="eyebrow text-[#9fe7ef]/80">Team workspace · flight operations</p>
            </div>
            <h1 className="display mt-3 text-[clamp(2rem,4.6vw,3.6rem)] leading-[1.02]">
              Welcome back, {firstName}.
            </h1>
            <p className="mt-3 max-w-xl text-[12px] leading-6 text-muted-foreground">
              This is your home base for mission briefs, live simulations and the
              team catalogue. Pick a learning mission, launch the 3D console or
              keep the shared catalogue current.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" })}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/12 px-3.5 text-[11px] text-foreground/85 transition-colors hover:border-white/20 hover:bg-white/[0.03]"
            >
              Browse missions
              <ArrowRight className="size-3.5" />
            </button>
            <Link
              to="/admin"
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#6fd9e4] px-3.5 text-[11px] font-medium text-[#04151a] transition-colors hover:bg-[#8ae6ee]"
            >
              <ShieldCheck className="size-3.5" />
              Admin workspace
            </Link>
          </div>
        </div>

        <div className="mt-7 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Live simulation"
            value={liveMission ? `Sol ${liveMission.sol}` : "—"}
            detail={liveMission ? `${liveMission.scenarioName} · ${liveMission.status}` : "No mission is running"}
            accent={liveMission ? "#8fe2ea" : undefined}
          />
          <StatCard
            label="Mission catalogue"
            value={missions ? String(missions.length).padStart(2, "0") : "··"}
            detail="Published learning missions"
          />
          <StatCard
            label="Saved outcomes"
            value={String(archives.length).padStart(2, "0")}
            detail="Archived runs on this device"
            accent="#a7e3c8"
          />
          <StatCard
            label="Team access"
            value={user?.isAnonymous ? "Guest" : "Active"}
            detail={user?.email ?? "Local guest session"}
            accent="#f1cf94"
          />
        </div>

        <div className="mt-3 grid gap-3 xl:grid-cols-[1.35fr_0.65fr]">
          <section className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0a1119] p-5 sm:p-6">
            <div className="pointer-events-none absolute -right-16 -top-24 size-64 rounded-full bg-[#6fd9e4]/[0.06] blur-3xl" />
            <div className="relative flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Current assignment</p>
                <h2 className="display mt-2 text-xl">
                  {liveMission ? liveMission.scenarioName : "Your next mission starts here"}
                </h2>
                <p className="mt-1.5 max-w-lg text-[10.5px] leading-5 text-muted-foreground">
                  {liveMission
                    ? `${liveMission.site} · ${liveMission.crewCount} crew · Sol ${liveMission.sol} of ${liveMission.durationSols}. ${
                        liveMission.status === "active"
                          ? "The simulation is waiting for your next decision."
                          : "The run has ended. Review the outcome or open the archived state."
                      }`
                    : "Choose a brief from the shared catalogue. Each mission uses the same physics engine with a different environment, manifest and pressure profile."}
                </p>
              </div>
              {liveMission && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.13em]",
                    liveMission.status === "active"
                      ? "border-[#74c9a4]/25 bg-[#74c9a4]/[0.08] text-[#a7e3c8]"
                      : liveMission.status === "failed"
                        ? "border-[#f0726f]/25 bg-[#f0726f]/[0.08] text-[#f5a09e]"
                        : "border-[#6fd9e4]/25 bg-[#6fd9e4]/[0.08] text-[#9fe7ef]",
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      liveMission.status === "active"
                        ? "bg-[#74c9a4]"
                        : liveMission.status === "failed"
                          ? "bg-[#f0726f]"
                          : "bg-[#6fd9e4]",
                    )}
                  />
                  {liveMission.status === "active"
                    ? "Live"
                    : liveMission.status === "complete"
                      ? "Complete"
                      : "Failed"}
                </span>
              )}
            </div>

            {liveMission ? (
              <>
                <div className="relative mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    ["Crew health", `${Math.round(liveMission.crewHealth)}%`],
                    [
                      "Net power",
                      `${liveMission.flows.powerGenKw - liveMission.flows.powerDemandKw >= 0 ? "+" : ""}${Math.round(
                        liveMission.flows.powerGenKw - liveMission.flows.powerDemandKw,
                      )} kW`,
                    ],
                    ["Objectives", `${objectiveDone}/${liveMission.objectives.length}`],
                    ["Alerts", String(liveMission.alerts.filter((a) => a.severity === "critical").length)],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
                      <p className="text-[8px] uppercase tracking-[0.13em] text-muted-foreground">{label}</p>
                      <p className="data mt-1 text-[13px] text-foreground">{value}</p>
                    </div>
                  ))}
                </div>
                <div className="relative mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate("/command")}
                    className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#6fd9e4] px-3.5 text-[11px] font-medium text-[#04151a] transition-colors hover:bg-[#8ae6ee]"
                  >
                    <Rocket className="size-3.5" />
                    {liveMission.status === "active" ? "Resume command" : "Open outcome"}
                  </button>
                  <Link
                    to={`/missions/${liveMission.briefSlug ?? liveMission.scenarioId}`}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/12 px-3.5 text-[11px] text-foreground/80 transition-colors hover:border-white/20"
                  >
                    <BookOpen className="size-3.5" />
                    Review the brief
                  </Link>
                  <span className="data ml-auto text-[9px] text-muted-foreground">
                    {liveMission.scenarioId}
                  </span>
                </div>
              </>
            ) : (
              <div className="relative mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" })}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#6fd9e4] px-3.5 text-[11px] font-medium text-[#04151a] transition-colors hover:bg-[#8ae6ee]"
                >
                  <Plus className="size-3.5" />
                  Choose a learning mission
                </button>
                <Link
                  to="/command"
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/12 px-3.5 text-[11px] text-foreground/80 transition-colors hover:border-white/20"
                >
                  <Rocket className="size-3.5" />
                  Open mission console
                </Link>
              </div>
            )}
          </section>

          <aside className="panel flex flex-col p-5">
            <div className="flex items-center justify-between">
              <p className="eyebrow">Workspace guide</p>
              <CircleDot className="size-3.5 text-[#6fd9e4]" />
            </div>
            <div className="mt-4 space-y-3.5">
              {[
                {
                  icon: BookOpen,
                  title: "Read the brief",
                  body: "Each mission has one dedicated page with objectives, timing and constraints.",
                },
                {
                  icon: Rocket,
                  title: "Run the simulation",
                  body: "Launch into the 3D console. Your current save stays in this browser.",
                },
                {
                  icon: ShieldCheck,
                  title: "Keep the catalogue current",
                  body: "Admins can draft, publish, edit and archive missions for the whole team.",
                },
              ].map((item) => (
                <div key={item.title} className="flex gap-2.5">
                  <div className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/[0.025]">
                    <item.icon className="size-3 text-[#8fe2ea]" />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-foreground">{item.title}</p>
                    <p className="mt-0.5 text-[9.5px] leading-4 text-muted-foreground">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link
              to="/admin"
              className="mt-auto flex items-center justify-between border-t border-white/[0.06] pt-3 text-[10px] text-[#9fe7ef] transition-colors hover:text-white"
            >
              Open the admin workspace
              <ArrowUpRight className="size-3" />
            </Link>
          </aside>
        </div>

        <section id="catalogue" className="mt-10 scroll-mt-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <p className="eyebrow">Shared catalogue</p>
                <span className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[8px] uppercase tracking-[0.12em] text-muted-foreground">
                  {missions?.length ?? 0} published
                </span>
              </div>
              <h2 className="display mt-2 text-[clamp(1.5rem,3vw,2.2rem)]">
                Learning missions, built on one engine.
              </h2>
              <p className="mt-2 max-w-xl text-[11px] leading-5 text-muted-foreground">
                Every brief is a real configuration of the same simulation. Open one
                to see its objectives and learning focus before you commit the crew.
              </p>
            </div>
            <Link
              to="/admin"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 px-3 text-[10px] text-muted-foreground transition-colors hover:border-white/20 hover:text-foreground"
            >
              <Plus className="size-3" />
              New mission
            </Link>
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex items-center gap-1.5">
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
            </div>
            <label className="relative sm:ml-auto sm:w-64">
              <Search className="absolute left-2.5 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by name, site or focus"
                aria-label="Search the mission catalogue"
                className="h-8 w-full rounded-lg border border-white/[0.08] bg-white/[0.02] pl-8 pr-3 text-[10px] text-foreground placeholder:text-muted-foreground/70 focus:border-[#6fd9e4]/35 focus:outline-none"
              />
            </label>
          </div>

          {missions === undefined ? (
            <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <div key={index} className="h-52 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.02]" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-white/12 px-6 py-12 text-center">
              <p className="text-[12px] text-foreground">No missions match that filter.</p>
              <p className="mt-1 text-[10px] text-muted-foreground">
                Clear the search or ask an admin to publish a new brief.
              </p>
            </div>
          ) : (
            <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filtered.map((record, index) => {
                const planet = PLANET_META[record.planet];
                return (
                  <Link
                    key={record._id}
                    to={`/missions/${record.slug}`}
                    className="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0a1018]/80 p-4 transition-all hover:-translate-y-0.5 hover:border-white/[0.14] hover:bg-[#0c141e]"
                  >
                    <div
                      className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-70"
                      style={{ background: `linear-gradient(90deg, transparent, ${planet.accent}, transparent)` }}
                    />
                    <div className="flex items-start gap-3">
                      <MissionGlyph planet={record.planet} className="size-11 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="data text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                            {record.codename}
                          </span>
                          <span className="data text-[8px] text-white/25">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                        </div>
                        <h3 className="display mt-0.5 truncate text-[14px] text-foreground transition-colors group-hover:text-white">
                          {record.title}
                        </h3>
                        <p className="mt-0.5 flex items-center gap-1 text-[9px] text-muted-foreground">
                          {record.planet === "lunar" ? <Moon className="size-2.5" /> : <Globe2 className="size-2.5" />}
                          {record.site}
                        </p>
                      </div>
                    </div>

                    <p className="mt-3 line-clamp-2 min-h-[32px] text-[10px] leading-4 text-muted-foreground">
                      {record.summary}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <PlanetPill planet={record.planet} />
                      <span className="chip border-white/[0.08] bg-white/[0.015] text-[8.5px] text-muted-foreground">
                        {record.difficulty}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-3 border-t border-white/[0.055] pt-2.5 text-[8.5px] text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Users className="size-2.5" /> {record.crew}
                      </span>
                      <span className="flex items-center gap-1">
                        <CalendarDays className="size-2.5" /> {record.durationSols} sols
                      </span>
                      <span className="ml-auto flex items-center gap-1 text-[#8fe2ea] opacity-0 transition-opacity group-hover:opacity-100">
                        Open brief <ChevronRight className="size-2.5" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="mt-3 grid gap-3 lg:grid-cols-[1fr_1fr]">
          <div className="panel p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="eyebrow">Recent outcomes</p>
                <h2 className="display mt-1.5 text-base">Archived runs</h2>
              </div>
              <History className="size-4 text-muted-foreground" />
            </div>
            {archives.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-white/[0.09] px-4 py-7 text-center">
                <p className="text-[11px] text-foreground/85">No completed runs yet.</p>
                <p className="mt-1 text-[9.5px] leading-4 text-muted-foreground">
                  Missions you finish or fail are archived here for comparison.
                </p>
              </div>
            ) : (
              <div className="mt-3 divide-y divide-white/[0.055]">
                {archives.slice(0, 4).map((archive) => (
                  <div key={archive.id} className="flex items-center gap-3 py-2.5">
                    <span
                      className={cn(
                        "size-1.5 shrink-0 rounded-full",
                        archive.status === "complete" ? "bg-[#74c9a4]" : "bg-[#f0726f]",
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[10.5px] text-foreground/90">{archive.scenarioName}</p>
                      <p className="mt-0.5 text-[8.5px] uppercase tracking-[0.1em] text-muted-foreground">
                        Sol {archive.sols} · {archive.status} ·{" "}
                        {new Date(archive.savedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        loadArchive(archive.id);
                        navigate("/command");
                      }}
                      className="rounded-md border border-white/10 px-2 py-1 text-[8.5px] text-muted-foreground transition-colors hover:text-foreground"
                    >
                      Reopen
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[linear-gradient(135deg,#0a151b_0%,#0a1018_55%,#130f0c_100%)] p-5">
            <div className="pointer-events-none absolute -right-8 -top-12 size-40 rounded-full bg-[#e7b45b]/[0.08] blur-2xl" />
            <div className="flex items-center gap-2">
              <Sparkles className="size-3.5 text-[#f1cf94]" />
              <p className="eyebrow text-[#f1cf94]/80">Team practice</p>
            </div>
            <h2 className="display mt-2 max-w-sm text-xl leading-tight">
              Break the design before the mission breaks it.
            </h2>
            <p className="mt-2 max-w-md text-[10.5px] leading-5 text-muted-foreground">
              Use the what-if laboratory to clone a run, change the crew or generation,
              and compare the outcome. The digital twin never overwrites the live save.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                to="/command"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/12 px-3 text-[10px] text-foreground/85 transition-colors hover:border-white/20"
              >
                <Gauge className="size-3" />
                Open the console
              </Link>
              <Link
                to="/admin"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#e7b45b]/25 bg-[#e7b45b]/[0.06] px-3 text-[10px] text-[#f1cf94] transition-colors hover:bg-[#e7b45b]/[0.1]"
              >
                <CheckCircle2 className="size-3" />
                Manage the catalogue
              </Link>
            </div>
          </div>
        </section>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-5 text-[9px] text-muted-foreground/70">
          <p>OUTPOST ZERO · internal aerospace learning workspace</p>
          <div className="flex items-center gap-4">
            <Link to="/" className="transition-colors hover:text-foreground">Public briefing</Link>
            <Link to="/admin" className="transition-colors hover:text-foreground">Admin</Link>
            <span className="text-white/15">|</span>
            <span>Local saves · shared catalogue</span>
          </div>
        </footer>
      </main>
    </div>
  );
}
