import { useEffect, useMemo, useState } from "react";
import { BookOpen, GraduationCap, Hammer, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  MODULE_LIST,
  specOf,
} from "@/sim/catalog";
import type { ModuleCategory, ModuleKind } from "@/sim/types";
import { SIM_ASSUMPTIONS } from "@/sim/engine";
import { useMissionStore } from "@/state/mission";
import { useUIStore } from "@/state/ui";
import { OverlayShell } from "./OverlayShell";
import { cn } from "@/lib/utils";

const MODES = [
  { id: "beginner", label: "Beginner" },
  { id: "intermediate", label: "Intermediate" },
  { id: "advanced", label: "Advanced" },
] as const;

const SECTION_TITLES = {
  what: "What is it?",
  why: "Why does a mission need it?",
  how: "How does it work?",
  science: "The science",
  dependencies: "Dependencies",
  failure: "If it fails",
  tradeoffs: "Engineering trade-offs",
} as const;

export function Knowledge() {
  const mission = useMissionStore((s) => s.mission);
  const knowledgeKind = useUIStore((s) => s.knowledgeKind);
  const learningMode = useUIStore((s) => s.learningMode);
  const setLearningMode = useUIStore((s) => s.setLearningMode);
  const beginPlacement = useUIStore((s) => s.beginPlacement);
  const [selected, setSelected] = useState<ModuleKind>(knowledgeKind ?? "solar");
  const [category, setCategory] = useState<ModuleCategory | "all">("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (knowledgeKind) setSelected(knowledgeKind);
  }, [knowledgeKind]);

  const modules = useMemo(
    () =>
      MODULE_LIST.filter((spec) => {
        const matchesCategory = category === "all" || spec.category === category;
        const matchesQuery =
          query.trim().length === 0 ||
          `${spec.name} ${spec.blurb}`.toLowerCase().includes(query.toLowerCase());
        return matchesCategory && matchesQuery;
      }),
    [category, query],
  );

  const spec = specOf(selected);
  const education = spec.education;
  const showIntermediate = learningMode !== "beginner";
  const showAdvanced = learningMode === "advanced";

  const sections: { key: keyof typeof SECTION_TITLES; text: string }[] = [
    { key: "what", text: education.what },
    { key: "why", text: education.why },
    { key: "how", text: education.how },
    ...(showIntermediate
      ? ([
          { key: "science", text: education.science },
          { key: "dependencies", text: education.dependencies },
        ] as const)
      : []),
    ...(showAdvanced
      ? ([
          { key: "failure", text: education.failure },
          { key: "tradeoffs", text: education.tradeoffs },
        ] as const)
      : []),
  ];

  return (
    <OverlayShell
      eyebrow="Knowledge centre"
      title="Understand the machine before you decide"
      description="Every module carries its engineering explanation: what it is, why it exists, how it works and what happens when it fails."
      wide
      extraWide
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search systems and technologies"
            className="h-8 rounded-lg border-white/[0.08] bg-white/[0.02] pl-8 text-[11px]"
          />
        </div>
        <div className="flex items-center rounded-lg border border-white/[0.08] bg-white/[0.02] p-0.5">
          {MODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setLearningMode(mode.id)}
              className={cn(
                "rounded-md px-2 py-1 text-[9px] transition-colors",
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

      <div className="mt-3 flex flex-wrap gap-1">
        <button
          type="button"
          onClick={() => setCategory("all")}
          className={cn(
            "rounded-full border px-2.5 py-1 text-[9px]",
            category === "all"
              ? "border-[#6fd9e4]/30 bg-[#6fd9e4]/10 text-[#9fe7ef]"
              : "border-white/[0.08] text-muted-foreground",
          )}
        >
          All systems
        </button>
        {CATEGORY_ORDER.map((entry) => (
          <button
            key={entry}
            type="button"
            onClick={() => setCategory(entry)}
            className={cn(
              "rounded-full border px-2.5 py-1 text-[9px]",
              category === entry
                ? "border-[#6fd9e4]/30 bg-[#6fd9e4]/10 text-[#9fe7ef]"
                : "border-white/[0.08] text-muted-foreground",
            )}
          >
            {CATEGORY_LABELS[entry]}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[230px_1fr]">
        <div className="max-h-[420px] space-y-0.5 overflow-y-auto rounded-xl border border-white/[0.06] bg-white/[0.012] p-1.5">
          {modules.map((module) => (
            <button
              key={module.kind}
              type="button"
              onClick={() => setSelected(module.kind)}
              className={cn(
                "flex w-full items-start gap-2 rounded-lg px-2 py-2 text-left transition-colors",
                selected === module.kind ? "bg-[#6fd9e4]/10" : "hover:bg-white/[0.03]",
              )}
            >
              <span
                className="mt-1.5 size-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: module.color }}
              />
              <span className="min-w-0">
                <span
                  className={cn(
                    "block truncate text-[11px]",
                    selected === module.kind ? "text-[#c9f3f7]" : "text-foreground/85",
                  )}
                >
                  {module.name}
                </span>
                <span className="block text-[8.5px] uppercase tracking-[0.1em] text-muted-foreground">
                  {CATEGORY_LABELS[module.category]}
                </span>
              </span>
            </button>
          ))}
          {modules.length === 0 && (
            <p className="px-2 py-6 text-center text-[10px] text-muted-foreground">
              No systems match this search.
            </p>
          )}
        </div>

        <article className="min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="eyebrow text-[8.5px]">{CATEGORY_LABELS[spec.category]}</p>
              <h2 className="display mt-1 text-xl">{spec.name}</h2>
              <p className="mt-1 max-w-xl text-[11px] leading-5 text-muted-foreground">{spec.blurb}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="chip border-white/[0.08] bg-white/[0.02] text-[9px] text-muted-foreground">
                <GraduationCap className="size-3" /> {learningMode}
              </span>
              {mission?.status === "active" && (
                <Button
                  size="sm"
                  className="h-7 gap-1 px-2.5 text-[9px]"
                  onClick={() => beginPlacement(spec.kind)}
                >
                  <Hammer className="size-3" /> Place module
                </Button>
              )}
            </div>
          </div>

          {learningMode === "beginner" && (
            <div className="mt-3 rounded-xl border border-[#6fd9e4]/20 bg-[#6fd9e4]/[0.05] px-3 py-2.5">
              <p className="text-[9px] uppercase tracking-[0.14em] text-[#9fe7ef]">In one sentence</p>
              <p className="mt-1 text-[11px] leading-5 text-foreground/85">{education.what}</p>
            </div>
          )}

          {learningMode !== "beginner" && (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {[
                { label: "Build cost", value: `${spec.cost} MCr` },
                { label: "Launch mass", value: `${spec.massKg.toLocaleString()} kg` },
                { label: "Footprint", value: `${spec.footprint[0]} × ${spec.footprint[1]} m` },
                {
                  label: "Power",
                  value:
                    spec.powerGenKw || spec.baseloadKw
                      ? `+${spec.baseloadKw ?? spec.powerGenKw} kW`
                      : `−${spec.powerKw} kW`,
                },
                { label: "Build time", value: `${spec.buildHours} h` },
                {
                  label: "Unplanned failure",
                  value: `${(spec.failureRate * 100000).toFixed(1)} / 100k h`,
                },
              ].map((entry) => (
                <div key={entry.label} className="rounded-lg border border-white/[0.06] bg-white/[0.015] px-2.5 py-2">
                  <p className="text-[8px] uppercase tracking-[0.12em] text-muted-foreground">
                    {entry.label}
                  </p>
                  <p className="data mt-0.5 text-[11px] text-foreground">{entry.value}</p>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4 space-y-2.5">
            {sections.map((section, index) => (
              <section
                key={section.key}
                className="rounded-xl border border-white/[0.06] bg-white/[0.015] px-3 py-2.5"
              >
                <div className="flex items-center gap-2">
                  <span className="data flex size-4 items-center justify-center rounded bg-white/[0.05] text-[8px] text-muted-foreground">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                    {SECTION_TITLES[section.key]}
                  </h3>
                </div>
                <p className="mt-1.5 text-[11px] leading-5 text-foreground/80">{section.text}</p>
              </section>
            ))}
          </div>

          {learningMode === "beginner" && (
            <p className="mt-3 flex items-center gap-1.5 text-[9px] text-muted-foreground">
              <BookOpen className="size-3" /> Switch to Intermediate or Advanced for the underlying
              science, dependencies and numeric parameters.
            </p>
          )}
        </article>
      </div>

      <details className="mt-5 rounded-xl border border-white/[0.06] bg-white/[0.012] px-3 py-2.5">
        <summary className="cursor-pointer text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          Simulation assumptions &amp; limits
        </summary>
        <ul className="mt-2.5 space-y-2">
          {SIM_ASSUMPTIONS.map((assumption) => (
            <li key={assumption} className="flex items-start gap-2 text-[10px] leading-4 text-muted-foreground">
              <span className="mt-1.5 size-1 shrink-0 rounded-full bg-[#e7b45b]/70" />
              {assumption}
            </li>
          ))}
        </ul>
        <p className="mt-2.5 border-t border-white/[0.06] pt-2 text-[9px] text-muted-foreground/70">
          All in-game resources use documented, simplified equations. This is an educational model,
          not a flight-certified engineering prediction.
        </p>
      </details>
    </OverlayShell>
  );
}
