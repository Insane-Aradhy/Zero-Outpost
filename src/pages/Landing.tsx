import { useMemo, useRef } from "react";
import { useNavigate } from "react-router";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Boxes,
  BrainCircuit,
  CheckCircle2,
  Compass,
  GitBranch,
  Globe2,
  LayoutDashboard,
  Layers,
  Moon,
  Orbit,
  Radiation,
  Rocket,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { LandingScene } from "@/world/LandingScene";
import { BrandLockup } from "@/components/BrandMark";
import { Button } from "@/components/ui/button";
import { SCENARIOS } from "@/sim/scenarios";
import { loadMission } from "@/lib/persistence";
import { cn } from "@/lib/utils";

const AUTH_HREF = "/auth?returnTo=%2Fdashboard";

const NAV = [
  { label: "Simulator", href: "#simulator" },
  { label: "Team workspace", href: "#workspace" },
  { label: "Missions", href: "#missions" },
  { label: "Engineering", href: "#engineering" },
  { label: "How it works", href: "#how" },
];

const FEATURES = [
  {
    icon: Layers,
    title: "Live 3D digital twin",
    body: "Every habitat, array, tank and crop bay is bound to the simulation. Dust on a panel reduces real generation; a tripped scrubber raises real CO₂.",
    span: true,
  },
  {
    icon: GitBranch,
    title: "Dependency graph",
    body: "Trace how a power deficit reaches life support, agriculture and crew health — not as a list of symptoms, but as a connected system.",
  },
  {
    icon: Sparkles,
    title: "What-if laboratory",
    body: "Clone the mission, change crew, generation, recycling or crop capacity, and simulate a second future without touching the live outpost.",
  },
  {
    icon: Boxes,
    title: "Construction with constraints",
    body: "Mass, budget, build time, clear ground and a 20 m infrastructure link. Placement is an engineering decision, not a drag-and-drop decoration.",
  },
  {
    icon: BarChart3,
    title: "Failure autopsy",
    body: "Each alert records the measured condition and its cause. After a failure, follow the chain and replay with a different design.",
  },
];

const SYSTEMS = [
  ["Electrical power", "kW generation, storage, priority load shedding"],
  ["Oxygen & CO₂", "Electrolysis, scrubbing, cabin ppm"],
  ["Water loop", "Recycling, extraction, tank balance"],
  ["Food & agriculture", "Crop output, water stress, storage"],
  ["Thermal control", "Heating demand and habitat drift"],
  ["Radiation", "Shielding attenuation and dose"],
  ["Equipment reliability", "Wear, failures, maintenance"],
  ["Resource extraction", "Ice and regolith utilisation"],
  ["Communications", "Earth relay and telemetry"],
  ["Research", "Points from labs and instruments"],
  ["Mission objectives", "Evaluated from measured history"],
  ["Environmental events", "Storms, dust, particle events"],
];

const HOW = [
  {
    step: "01",
    title: "Design the outpost",
    body: "Choose a site and a mission profile, study the starting manifest, then place modules against budget, mass and infrastructure constraints.",
  },
  {
    step: "02",
    title: "Operate it",
    body: "Run the fixed-timestep simulation through night cycles. Watch batteries discharge, crops respond to power cuts and dust settle on arrays.",
  },
  {
    step: "03",
    title: "Investigate",
    body: "When a warning appears, follow the cause through the dependency graph. Compare what the telemetry says with what the design assumed.",
  },
  {
    step: "04",
    title: "Prove the redesign",
    body: "Test the fix in the digital twin, then run the scenario again. Success is measured across eight dimensions, not just survival time.",
  },
];

function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? undefined : { opacity: 0, y: 18 }}
      whileInView={reduced ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function Diagram() {
  const nodes = [
    { x: 34, y: 60, label: "Power bus" },
    { x: 160, y: 30, label: "Oxygen" },
    { x: 160, y: 78, label: "Thermal" },
    { x: 160, y: 126, label: "Agriculture" },
    { x: 290, y: 78, label: "Crew" },
    { x: 34, y: 150, label: "Water loop" },
  ];
  const edges = [
    [0, 1],
    [0, 2],
    [0, 3],
    [1, 4],
    [2, 4],
    [3, 4],
    [5, 1],
    [5, 3],
    [5, 4],
  ] as const;
  return (
    <svg viewBox="0 0 340 190" className="w-full" aria-label="Example subsystem dependency diagram">
      {edges.map(([from, to], index) => (
        <line
          key={index}
          x1={nodes[from].x}
          y1={nodes[from].y}
          x2={nodes[to].x}
          y2={nodes[to].y}
          stroke="rgba(111,217,228,0.22)"
          strokeWidth={1}
        />
      ))}
      {nodes.map((node) => (
        <g key={node.label}>
          <rect
            x={node.x - 42}
            y={node.y - 13}
            width={84}
            height={26}
            rx={7}
            fill="#0d151e"
            stroke="rgba(226,238,250,0.12)"
          />
          <circle cx={node.x - 32} cy={node.y} r={2.2} fill="#6fd9e4" opacity={0.8} />
          <text x={node.x - 25} y={node.y + 3} fontSize={8} fill="#c4d0da" fontFamily="var(--font-sans)">
            {node.label}
          </text>
        </g>
      ))}
      <text x={290} y={104} fontSize={6.5} fill="#7f8fa0" textAnchor="middle" fontFamily="var(--font-sans)">
        health · dose
      </text>
    </svg>
  );
}

export default function Landing() {
  const navigate = useNavigate();
  const saved = useMemo(() => loadMission(), []);
  const simulatorRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen bg-[#05080d] text-foreground">
      <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-[#05080d]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-[1320px] items-center gap-4 px-4 sm:px-6">
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            <BrandLockup />
          </button>
          <nav className="ml-6 hidden items-center gap-5 lg:flex">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-[11px] text-muted-foreground transition-colors hover:text-foreground"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-[11px] text-muted-foreground hover:text-foreground"
              onClick={() => navigate(AUTH_HREF)}
            >
              Sign in
            </Button>
            <Button size="sm" className="h-8 gap-1.5 px-3 text-[11px]" onClick={() => navigate(AUTH_HREF)}>
              Open workspace <ArrowRight className="size-3" />
            </Button>
          </div>
        </div>
      </header>

      <section className="relative min-h-[min(900px,94vh)] overflow-hidden">
        <div className="absolute inset-0">
          <LandingScene />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(5,8,13,0.97)_0%,rgba(5,8,13,0.82)_36%,rgba(5,8,13,0.25)_66%,rgba(5,8,13,0.55)_100%)]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-[#05080d] via-[#05080d]/55 to-transparent" />

        <div className="relative z-10 mx-auto flex min-h-[min(900px,94vh)] w-full max-w-[1320px] flex-col justify-center px-4 pb-24 pt-16 sm:px-6">
          <motion.div
            initial={reduced ? undefined : { opacity: 0, y: 14 }}
            animate={reduced ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-[680px]"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 backdrop-blur">
              <span className="size-1.5 animate-oz-pulse rounded-full bg-[#6fd9e4]" />
              <span className="text-[9.5px] uppercase tracking-[0.22em] text-muted-foreground">
                Internal aerospace learning platform
              </span>
            </div>

            <h1 className="display mt-6 text-[clamp(3.2rem,8vw,6.4rem)] leading-[0.88] tracking-[-0.045em]">
              OUTPOST
              <br />
              <span className="text-[#6fd9e4]">ZERO</span>
            </h1>

            <p className="mt-5 text-[11px] uppercase tracking-[0.32em] text-foreground/60">
              Beyond Earth. Beyond Survival.
            </p>

            <p className="mt-5 max-w-[480px] text-[13.5px] leading-7 text-muted-foreground">
              Humanity&apos;s next frontier is not waiting to be explored. It is waiting to be
              engineered. This is the team&apos;s shared place to learn mission design by
              running lunar and Martian outposts where every kilowatt, litre and kilogram has
              a consequence.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              <Button
                size="lg"
                className="h-11 gap-2 px-5 text-[12px]"
                onClick={() => navigate(AUTH_HREF)}
              >
                <Rocket className="size-4" /> Open your workspace
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="h-11 gap-2 border-white/15 px-5 text-[12px] text-foreground/85"
                onClick={() => scrollTo("simulator")}
              >
                <Compass className="size-4" /> Explore the simulator
              </Button>
            </div>

            {saved && (
              <button
                type="button"
                onClick={() => navigate(AUTH_HREF)}
                className="mt-4 flex items-center gap-2 text-[10.5px] text-muted-foreground transition-colors hover:text-[#9fe7ef]"
              >
                <span className="size-1 rounded-full bg-[#74c9a4]" />
Continue {saved.scenarioName} · Sol {saved.sol} · {saved.site}
                <ArrowRight className="size-3" />
              </button>
            )}

            <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-2 text-[9px] uppercase tracking-[0.14em] text-muted-foreground/80">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="size-3 text-[#74c9a4]" /> 8 mission profiles
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="size-3 text-[#74c9a4]" /> 14 interdependent systems
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="size-3 text-[#74c9a4]" /> Local saves &amp; shared briefs
              </span>
            </div>
          </motion.div>
        </div>

        <div className="pointer-events-none absolute bottom-6 right-6 z-10 hidden text-right md:block">
          <p className="data text-[9px] uppercase tracking-[0.2em] text-white/35">Lunar south pole · 89.9°S</p>
          <p className="mt-1 text-[8px] uppercase tracking-[0.18em] text-white/25">
            Procedural terrain · real-time telemetry
          </p>
        </div>
      </section>

      <div className="border-y border-white/[0.06] bg-[#070b11]">
        <div className="mx-auto grid w-full max-w-[1320px] grid-cols-2 divide-x divide-white/[0.06] px-4 sm:px-6 lg:grid-cols-4">
          {[
            ["8", "mission profiles", "from first lunar outpost to a 500-sol campaign"],
            ["22", "engineered modules", "power, life support, agriculture, ISRU and research"],
            ["14", "simulated systems", "coupled, not independent resource meters"],
            ["1", "shared catalogue", "team briefs are managed together; runs stay local"],
          ].map(([value, label, detail]) => (
            <div key={label} className="px-4 py-6 first:pl-0 sm:px-6">
              <p className="display text-3xl text-foreground">{value}</p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-foreground/60">{label}</p>
              <p className="mt-1.5 hidden text-[9.5px] leading-4 text-muted-foreground sm:block">{detail}</p>
            </div>
          ))}
        </div>
      </div>

      <section id="simulator" ref={simulatorRef} className="mx-auto w-full max-w-[1320px] px-4 py-20 sm:px-6 lg:py-24">
        <Reveal className="max-w-2xl">
          <p className="eyebrow">The command environment</p>
          <h2 className="display mt-3 text-[clamp(1.9rem,4vw,3.1rem)] leading-[1.05]">
            An interface that behaves like an operations centre.
          </h2>
          <p className="mt-4 max-w-xl text-[13px] leading-6 text-muted-foreground">
            The 3D outpost is the primary interface, not a background. Telemetry, engineering
            panels, construction and analytics coexist around a live digital twin.
          </p>
        </Reveal>

        <div className="mt-10 grid gap-3 lg:grid-cols-12">
          <Reveal className="lg:col-span-7">
            <div className="panel relative h-full overflow-hidden p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="size-1.5 rounded-full bg-[#74c9a4]" />
                  <span className="text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
                    System dependency · example
                  </span>
                </div>
                <span className="data text-[9px] text-muted-foreground">ARES-07 · digital twin</span>
              </div>
              <div className="mt-5 grid gap-5 sm:grid-cols-[1fr_190px]">
                <div className="rounded-xl border border-white/[0.06] bg-[#081018] p-3">
                  <Diagram />
                </div>
                <div className="space-y-3">
                  <div>
                    <p className="eyebrow text-[8px]">Measured, not scripted</p>
                    <p className="mt-1.5 text-[10.5px] leading-5 text-muted-foreground">
                      Power is allocated by priority. Life support is served before agriculture, and
                      agriculture before research. A shortfall propagates.
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-2.5">
                    <p className="text-[8.5px] uppercase tracking-[0.12em] text-muted-foreground">
                      Consistent units
                    </p>
                    <div className="mt-1.5 grid grid-cols-2 gap-1 text-[9px] text-foreground/70">
                      <span>Power · kW</span>
                      <span>Energy · kWh</span>
                      <span>Water · L</span>
                      <span>Oxygen · kg</span>
                      <span>Mass · kg</span>
                      <span>Dose · mSv</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-[9px] text-[#74c9a4]">
                    <ShieldCheck className="size-3" /> Resource conservation enforced
                  </div>
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.08} className="lg:col-span-5">
            <div className="flex h-full flex-col gap-3">
              {[
                {
                  icon: Orbit,
                  title: "Four camera modes",
                  body: "Orbit for the whole base, plan view for layout, surface view for scale, and one-click focus on any structure.",
                },
                {
                  icon: Wrench,
                  title: "Real engineering controls",
                  body: "Isolate a module, clean an array, repair an oxygen plant, or decommission part of the base and watch the consequences.",
                },
                {
                  icon: BrainCircuit,
                  title: "Education in the loop",
                  body: "Every module carries what, why, how, science, dependencies, failure modes and trade-offs at three learning depths.",
                },
              ].map((item) => (
                <div key={item.title} className="panel flex items-start gap-3 p-4">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[#6fd9e4]/15 bg-[#6fd9e4]/[0.06] text-[#6fd9e4]">
                    <item.icon className="size-4" />
                  </div>
                  <div>
                    <h3 className="text-[12px] font-medium text-foreground">{item.title}</h3>
                    <p className="mt-1 text-[10.5px] leading-5 text-muted-foreground">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>

        <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <Reveal
              key={feature.title}
              delay={index * 0.04}
              className={cn(feature.span && "md:col-span-2")}
            >
              <div className="panel h-full p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <feature.icon className="size-4 text-[#6fd9e4]" />
                  <span className="data text-[9px] text-white/25">{String(index + 1).padStart(2, "0")}</span>
                </div>
                <h3 className="mt-3 text-[13px] font-medium text-foreground">{feature.title}</h3>
                <p className="mt-1.5 max-w-lg text-[10.5px] leading-5 text-muted-foreground">
                  {feature.body}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="workspace" className="border-y border-white/[0.06] bg-[#070b11] py-20 lg:py-24">
        <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-6">
          <Reveal className="max-w-2xl">
            <p className="eyebrow">Built for the team</p>
            <h2 className="display mt-3 text-[clamp(1.9rem,4vw,3.1rem)] leading-[1.05]">
              One place to brief, run and improve every mission.
            </h2>
            <p className="mt-4 max-w-xl text-[13px] leading-6 text-muted-foreground">
              Everyone signs in to their own dashboard. The catalogue is shared, so
              the team learns from the same briefs and the same engineering record
              instead of scattered notes.
            </p>
          </Reveal>

          <div className="mt-9 grid gap-3 lg:grid-cols-3">
            {[
              {
                icon: LayoutDashboard,
                accent: "#6fd9e4",
                eyebrow: "Personal home",
                title: "Your dashboard",
                body: "Pick up a live simulation, revisit an archived outcome and see what the team is working on. Every teammate gets their own starting point.",
                note: "Assignments · recent outcomes · saved runs",
              },
              {
                icon: BookOpen,
                accent: "#e7b45b",
                eyebrow: "One item, one page",
                title: "A real mission brief",
                body: "Open a mission to see its objectives, learning focus, scheduled events, crew and launch controls. No hunting through a dashboard for the details.",
                note: "Objectives · timeline · launch control",
              },
              {
                icon: ShieldCheck,
                accent: "#74c9a4",
                eyebrow: "Shared operations",
                title: "An admin workspace",
                body: "Draft new learning missions, edit the copy, publish when ready and archive what the team has outgrown. The catalogue stays owned and current.",
                note: "Create · edit · publish · archive",
              },
            ].map((item, index) => (
              <Reveal key={item.title} delay={index * 0.06}>
                <div className="relative h-full overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.015] p-5">
                  <div
                    className="absolute inset-x-0 top-0 h-px"
                    style={{ background: `linear-gradient(90deg, transparent, ${item.accent}, transparent)` }}
                  />
                  <div
                    className="flex size-8 items-center justify-center rounded-lg border"
                    style={{ borderColor: `${item.accent}33`, background: `${item.accent}12`, color: item.accent }}
                  >
                    <item.icon className="size-4" />
                  </div>
                  <p className="eyebrow mt-4" style={{ color: `${item.accent}cc` }}>{item.eyebrow}</p>
                  <h3 className="display mt-1.5 text-[17px]">{item.title}</h3>
                  <p className="mt-2 text-[10.5px] leading-5 text-muted-foreground">{item.body}</p>
                  <p className="data mt-4 border-t border-white/[0.06] pt-3 text-[8px] uppercase tracking-[0.14em] text-muted-foreground/70">
                    {item.note}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <Button className="h-9 gap-2 px-4 text-[11px]" onClick={() => navigate(AUTH_HREF)}>
              Sign in or create an account
              <ArrowRight className="size-3.5" />
            </Button>
            <p className="text-[9.5px] text-muted-foreground">
              One-time email code · no password required · guest access available
            </p>
          </div>
        </div>
      </section>

      <section id="missions" className="border-b border-white/[0.06] bg-[#070b11] py-20 lg:py-24">
        <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-6">
          <Reveal>
            <p className="eyebrow">Choose your frontier</p>
            <h2 className="display mt-3 max-w-2xl text-[clamp(1.9rem,4vw,3.1rem)] leading-[1.05]">
              Two worlds. Eight ways to test a design.
            </h2>
          </Reveal>

          <div className="mt-9 grid gap-3 lg:grid-cols-2">
            <Reveal>
              <div className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0a0f16]">
                <div className="relative h-40 overflow-hidden bg-[radial-gradient(ellipse_at_30%_10%,#3a3d42_0%,#171a1e_55%,#080b0f_100%)]">
                  <div className="absolute inset-0 grid-lines opacity-25" />
                  <div className="absolute -bottom-16 -right-8 size-56 rounded-full border border-white/10 bg-[#1a1d21]" />
                  <div className="absolute bottom-10 right-16 size-24 rounded-full border border-white/10" />
                  <div className="absolute left-5 top-5 flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-2.5 py-1 backdrop-blur">
                    <Moon className="size-3 text-[#c9d2d9]" />
                    <span className="text-[9px] uppercase tracking-[0.18em] text-white/70">Lunar</span>
                  </div>
                  <div className="absolute bottom-5 left-5">
                    <p className="display text-2xl text-white">Airless, abrasive, extreme.</p>
                    <p className="mt-1 text-[10px] text-white/50">Shackleton Rim · Cabeus · Malapert</p>
                  </div>
                </div>
                <div className="p-4">
                  <div className="grid grid-cols-2 gap-2 text-[9.5px]">
                    <div className="rounded-lg border border-white/[0.06] bg-white/[0.015] px-2.5 py-2">
                      <p className="text-muted-foreground">Surface dose</p>
                      <p className="data mt-0.5 text-foreground">0.6 mSv / sol</p>
                    </div>
                    <div className="rounded-lg border border-white/[0.06] bg-white/[0.015] px-2.5 py-2">
                      <p className="text-muted-foreground">Illumination</p>
                      <p className="data mt-0.5 text-foreground">12 h modelled day</p>
                    </div>
                    <div className="rounded-lg border border-white/[0.06] bg-white/[0.015] px-2.5 py-2">
                      <p className="text-muted-foreground">Hazard</p>
                      <p className="data mt-0.5 text-foreground">Regolith + particle events</p>
                    </div>
                    <div className="rounded-lg border border-white/[0.06] bg-white/[0.015] px-2.5 py-2">
                      <p className="text-muted-foreground">Opportunity</p>
                      <p className="data mt-0.5 text-foreground">Polar ice deposits</p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    className="mt-3 h-9 w-full gap-2 border-white/12 text-[10.5px]"
                    onClick={() => navigate(AUTH_HREF)}
                  >
                    Open lunar missions <ArrowRight className="size-3.5" />
                  </Button>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0a0f16]">
                <div className="relative h-40 overflow-hidden bg-[radial-gradient(ellipse_at_60%_0%,#8a5a3d_0%,#4a2b20_45%,#150d0b_100%)]">
                  <div className="absolute inset-0 grid-lines opacity-20" />
                  <div className="absolute inset-x-0 bottom-0 h-24 bg-[radial-gradient(ellipse_at_50%_120%,#9a6444_0%,transparent_70%)]" />
                  <div className="absolute right-6 top-4 size-16 rounded-full bg-[#f0c9a5]/15 blur-2xl" />
                  <div className="absolute left-5 top-5 flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-2.5 py-1 backdrop-blur">
                    <Globe2 className="size-3 text-[#e0b18e]" />
                    <span className="text-[9px] uppercase tracking-[0.18em] text-white/70">Martian</span>
                  </div>
                  <div className="absolute bottom-5 left-5">
                    <p className="display text-2xl text-white">Thin air, planet-wide dust.</p>
                    <p className="mt-1 text-[10px] text-white/50">Jezero · Gale · Hellas · Utopia</p>
                  </div>
                </div>
                <div className="p-4">
                  <div className="grid grid-cols-2 gap-2 text-[9.5px]">
                    <div className="rounded-lg border border-white/[0.06] bg-white/[0.015] px-2.5 py-2">
                      <p className="text-muted-foreground">Surface dose</p>
                      <p className="data mt-0.5 text-foreground">0.25 mSv / sol</p>
                    </div>
                    <div className="rounded-lg border border-white/[0.06] bg-white/[0.015] px-2.5 py-2">
                      <p className="text-muted-foreground">Atmosphere</p>
                      <p className="data mt-0.5 text-foreground">Thin CO₂ · ~0.6% Earth</p>
                    </div>
                    <div className="rounded-lg border border-white/[0.06] bg-white/[0.015] px-2.5 py-2">
                      <p className="text-muted-foreground">Hazard</p>
                      <p className="data mt-0.5 text-foreground">Dust storms attenuate solar</p>
                    </div>
                    <div className="rounded-lg border border-white/[0.06] bg-white/[0.015] px-2.5 py-2">
                      <p className="text-muted-foreground">Opportunity</p>
                      <p className="data mt-0.5 text-foreground">Accessible subsurface ice</p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    className="mt-3 h-9 w-full gap-2 border-white/12 text-[10.5px]"
                    onClick={() => navigate(AUTH_HREF)}
                  >
                    Open Martian missions <ArrowRight className="size-3.5" />
                  </Button>
                </div>
              </div>
            </Reveal>
          </div>

          <Reveal className="mt-8">
            <div className="rounded-2xl border border-white/[0.07] bg-[#0a0f16]/70 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[12px] font-medium text-foreground">Mission profiles</h3>
                <span className="text-[9px] text-muted-foreground">
                  Each configures the same engine differently
                </span>
              </div>
              <div className="mt-3 grid gap-x-6 gap-y-0 sm:grid-cols-2">
                {SCENARIOS.map((scenario, index) => (
                  <button
                    key={scenario.id}
                    type="button"
                    onClick={() => navigate(`/missions/${scenario.id}`)}
                    className="group flex items-center gap-3 border-t border-white/[0.05] py-2.5 text-left first:border-t-0 sm:first:border-t [&:nth-child(2)]:sm:border-t-0"
                  >
                    <span className="data w-4 text-[9px] text-white/25">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[10.5px] text-foreground/85 transition-colors group-hover:text-[#9fe7ef]">
                        {scenario.name}
                      </span>
                      <span className="mt-0.5 block text-[8.5px] uppercase tracking-[0.12em] text-muted-foreground">
                        {scenario.codename} · {scenario.planet} · {scenario.durationSols} sols ·{" "}
                        {scenario.crew} crew
                      </span>
                    </span>
                    <ArrowUpRight className="size-3 shrink-0 text-white/20 transition-colors group-hover:text-[#6fd9e4]" />
                  </button>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section id="how" className="mx-auto w-full max-w-[1320px] px-4 py-20 sm:px-6 lg:py-24">
        <Reveal className="max-w-2xl">
          <p className="eyebrow">How it works</p>
          <h2 className="display mt-3 text-[clamp(1.9rem,4vw,3.1rem)] leading-[1.05]">
            Design. Operate. Investigate. Prove.
          </h2>
          <p className="mt-4 text-[13px] leading-6 text-muted-foreground">
            A session is an engineering loop, not a sequence of levels. The same simulation runs
            underneath every decision.
          </p>
        </Reveal>
        <div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {HOW.map((step, index) => (
            <Reveal key={step.step} delay={index * 0.05}>
              <div className="relative h-full rounded-2xl border border-white/[0.07] bg-white/[0.015] p-4">
                <span className="data text-[10px] text-[#6fd9e4]/70">{step.step}</span>
                <h3 className="mt-3 text-[12.5px] font-medium text-foreground">{step.title}</h3>
                <p className="mt-1.5 text-[10.5px] leading-5 text-muted-foreground">{step.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="engineering" className="border-y border-white/[0.06] bg-[#070b11] py-20 lg:py-24">
        <div className="mx-auto grid w-full max-w-[1320px] gap-8 px-4 sm:px-6 lg:grid-cols-[0.85fr_1.15fr]">
          <Reveal>
            <p className="eyebrow">Engineering authenticity</p>
            <h2 className="display mt-3 text-[clamp(1.8rem,3.6vw,2.8rem)] leading-[1.08]">
              Simplified physics, honest accounting.
            </h2>
            <p className="mt-4 max-w-md text-[12.5px] leading-6 text-muted-foreground">
              The simulator uses documented assumptions so the team can run a full mission in minutes.
              It does not pretend to be a flight dynamics tool — and it says so, in the interface.
            </p>
            <div className="mt-5 space-y-2">
              {[
                { icon: Radiation, text: "Radiation dose is tracked cumulatively in mSv with shielding attenuation." },
                { icon: Rocket, text: "Water electrolysis, recycling efficiency and crop water demand are coupled." },
                { icon: BookOpen, text: "Every module includes failure modes and trade-offs written for the team." },
              ].map((item) => (
                <div key={item.text} className="flex items-start gap-2.5">
                  <item.icon className="mt-0.5 size-3.5 shrink-0 text-[#6fd9e4]/80" />
                  <p className="text-[10.5px] leading-5 text-muted-foreground">{item.text}</p>
                </div>
              ))}
            </div>
            <Button
              variant="outline"
              className="mt-5 h-9 gap-2 border-white/12 text-[10.5px]"
              onClick={() => navigate(AUTH_HREF)}
            >
              Read the assumptions <ArrowUpRight className="size-3.5" />
            </Button>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="grid gap-x-6 gap-y-0 sm:grid-cols-2">
              {SYSTEMS.map(([name, detail], index) => (
                <div key={name} className="flex items-start gap-2.5 border-b border-white/[0.05] py-2.5">
                  <span className="data mt-0.5 w-4 shrink-0 text-[8px] text-white/20">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <p className="text-[10.5px] text-foreground/85">{name}</p>
                    <p className="mt-0.5 text-[9px] leading-4 text-muted-foreground">{detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1320px] px-4 py-20 sm:px-6 lg:py-24">
        <div className="grid gap-4 lg:grid-cols-3">
          {[
            {
              icon: BrainCircuit,
              title: "Systems thinking",
              body: "Your team sees that life support is not a meter to top up. It is a chain of power, water, chemistry and maintenance decisions.",
            },
            {
              icon: GitBranch,
              title: "Root-cause analysis",
              body: "Failures produce a causal record. The investigation workspace asks teammates to connect cause, propagation and outcome.",
            },
            {
              icon: Sparkles,
              title: "Evidence over intuition",
              body: "The what-if lab and analytics workspace let the team prove a redesign with data instead of arguing about it.",
            },
          ].map((item) => (
            <Reveal key={item.title}>
              <div className="h-full rounded-2xl border border-white/[0.07] bg-white/[0.015] p-5">
                <item.icon className="size-4 text-[#6fd9e4]" />
                <h3 className="mt-3 text-[13px] font-medium text-foreground">{item.title}</h3>
                <p className="mt-2 text-[11px] leading-5 text-muted-foreground">{item.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="border-t border-white/[0.06] bg-[linear-gradient(180deg,#08131a_0%,#060a0f_100%)]">
        <div className="mx-auto flex w-full max-w-[1320px] flex-col items-start gap-6 px-4 py-16 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:py-20">
          <div>
            <p className="eyebrow text-[#6fd9e4]/80">Internal mission control</p>
            <h2 className="display mt-3 max-w-xl text-[clamp(1.9rem,5vw,3.6rem)] leading-[1.02]">
              The frontier is waiting to be engineered.
            </h2>
            <p className="mt-3 max-w-md text-[12px] leading-6 text-muted-foreground">
              Your first outpost is a habitat, a few solar arrays and a very thin margin. The rest
              is up to your design.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button size="lg" className="h-11 gap-2 px-5 text-[12px]" onClick={() => navigate(AUTH_HREF)}>
              <Rocket className="size-4" /> Open the workspace
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="h-11 gap-2 border-white/15 px-5 text-[12px]"
              onClick={() => scrollTo("how")}
            >
              How it works
            </Button>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/[0.06] bg-[#05080d]">
        <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <BrandLockup />
            <p className="mt-3 max-w-sm text-[9.5px] leading-5 text-muted-foreground/80">
              An educational aerospace engineering simulator. Not flight-certified. All
              calculations use documented, simplified assumptions.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[9.5px] text-muted-foreground">
            <button type="button" onClick={() => scrollTo("simulator")} className="hover:text-foreground">
              Simulator
            </button>
            <button type="button" onClick={() => scrollTo("missions")} className="hover:text-foreground">
              Missions
            </button>
            <button type="button" onClick={() => scrollTo("engineering")} className="hover:text-foreground">
              Engineering
            </button>
            <button type="button" onClick={() => navigate(AUTH_HREF)} className="hover:text-foreground">
              Launch console
            </button>
            <span className="text-white/15">|</span>
            <span className="text-muted-foreground/60">Local save · WebGL · Team-ready</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
