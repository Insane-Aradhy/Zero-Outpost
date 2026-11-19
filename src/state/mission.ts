import { create } from "zustand";
import {
  advance,
  canPlace,
  cleanCostOf,
  createMission,
  evaluateMission,
  recomputeConnections,
  repairCostOf,
  runWhatIf,
  scavengeValueOf,
  type Evaluation,
  type WhatIfModifiers,
  type WhatIfResult,
} from "@/sim/engine";
import { specOf } from "@/sim/catalog";
import { scenarioById } from "@/sim/scenarios";
import { TECHS } from "@/sim/research";
import type { Difficulty, MissionState, ModuleKind, OutpostModule } from "@/sim/types";
import {
  loadArchives,
  loadMission,
  parseSave,
  persistArchives,
  persistMission,
  serializeSave,
  type ArchiveRecord,
} from "@/lib/persistence";

interface Snapshot {
  modules: OutpostModule[];
  credits: number;
  massUsedKg: number;
  builtModules: number;
  budgetSpent: number;
}

interface StartOverrides {
  crew?: number;
  durationSols?: number;
  difficulty?: Difficulty;
  name?: string;
  site?: string;
  briefSlug?: string;
}

export interface ActionResult {
  ok: boolean;
  reason?: string;
  uid?: string;
}

interface MissionStore {
  mission: MissionState | null;
  revision: number;
  speed: 1 | 4 | 16;
  paused: boolean;
  lastSavedAt: number | null;
  lastPersistHour: number;
  archives: ArchiveRecord[];
  whatIf: WhatIfResult | null;
  undoStack: Snapshot[];
  redoStack: Snapshot[];
  startMission: (scenarioId: string, overrides?: StartOverrides) => void;
  restartMission: () => void;
  abandonMission: () => void;
  tick: (hours: number) => void;
  setSpeed: (speed: 1 | 4 | 16) => void;
  setPaused: (paused: boolean) => void;
  togglePaused: () => void;
  construct: (kind: ModuleKind, x: number, z: number, rotation: number) => ActionResult;
  removeModule: (uid: string) => ActionResult;
  toggleModule: (uid: string) => void;
  repairModule: (uid: string) => ActionResult;
  cleanArray: (uid: string) => ActionResult;
  undo: () => void;
  redo: () => void;
  unlockTech: (id: string) => ActionResult;
  setResearchFocus: (id: string | null) => void;
  saveNow: () => boolean;
  exportSave: () => string | null;
  importSave: (text: string) => ActionResult;
  computeWhatIf: (modifiers: WhatIfModifiers) => void;
  clearWhatIf: () => void;
  loadArchive: (id: string) => void;
  deleteArchive: (id: string) => void;
  getEvaluation: () => Evaluation | null;
}

function snapshotOf(mission: MissionState): Snapshot {
  return {
    modules: mission.modules.map((m) => ({ ...m })),
    credits: mission.resources.credits,
    massUsedKg: mission.massUsedKg,
    builtModules: mission.builtModules,
    budgetSpent: mission.budgetSpent,
  };
}

function pushEvent(
  mission: MissionState,
  title: string,
  detail: string,
  kind: "construction" | "research" | "decision" | "system",
) {
  mission.events.push({
    id: `ev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    sol: mission.sol,
    hour: mission.hour,
    title,
    detail,
    kind,
  });
  if (mission.events.length > 220) mission.events.splice(0, mission.events.length - 220);
}

function makeUid(kind: ModuleKind) {
  return `${kind}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
}

export const useMissionStore = create<MissionStore>()((set, get) => ({
  mission: loadMission(),
  revision: 0,
  speed: 4,
  paused: false,
  lastSavedAt: null,
  lastPersistHour: 0,
  archives: loadArchives(),
  whatIf: null,
  undoStack: [],
  redoStack: [],

  startMission: (scenarioId, overrides) => {
    const scenario = scenarioById(scenarioId);
    const mission = createMission(scenario, overrides);
    persistMission(mission);
    set({
      mission,
      revision: get().revision + 1,
      lastSavedAt: Date.now(),
      lastPersistHour: mission.elapsedHours,
      paused: false,
      speed: 4,
      whatIf: null,
      undoStack: [],
      redoStack: [],
    });
  },

  restartMission: () => {
    const current = get().mission;
    if (!current) return;
    const scenario = scenarioById(current.scenarioId);
    const mission = createMission(scenario, {
      crew: current.crewCount,
      durationSols: current.durationSols,
      difficulty: current.difficulty,
      name: current.scenarioName,
      site: current.site,
      briefSlug: current.briefSlug,
    });
    persistMission(mission);
    set({
      mission,
      revision: get().revision + 1,
      lastSavedAt: Date.now(),
      lastPersistHour: mission.elapsedHours,
      whatIf: null,
      undoStack: [],
      redoStack: [],
      paused: false,
    });
  },

  abandonMission: () => {
    persistMission(null);
    set({ mission: null, whatIf: null, undoStack: [], redoStack: [], revision: get().revision + 1 });
  },

  tick: (hours) => {
    const { mission, paused, lastPersistHour, archives } = get();
    if (!mission || paused || mission.status !== "active") return;
    advance(mission, hours);
    const next: MissionState = { ...mission };
    let nextArchives = archives;
    if (next.status !== "active" && !archives.some((a) => a.id === next.id)) {
      const record: ArchiveRecord = {
        id: next.id,
        scenarioId: next.scenarioId,
        scenarioName: next.scenarioName,
        planet: next.planet,
        sols: next.sol,
        status: next.status,
        evaluation: evaluateMission(next),
        savedAt: Date.now(),
        state: structuredClone(next),
      };
      nextArchives = [record, ...archives].slice(0, 10);
      persistArchives(nextArchives);
    }
    set({
      mission: next,
      revision: get().revision + 1,
      archives: nextArchives,
    });
    if (next.elapsedHours - lastPersistHour >= 6 || next.status !== "active") {
      persistMission(next);
      set({ lastSavedAt: Date.now(), lastPersistHour: next.elapsedHours });
    }
  },

  setSpeed: (speed) => set({ speed, paused: false }),
  setPaused: (paused) => set({ paused }),
  togglePaused: () => set({ paused: !get().paused }),

  construct: (kind, x, z, rotation) => {
    const mission = get().mission;
    if (!mission || mission.status !== "active") {
      return { ok: false, reason: "No active mission" };
    }
    const spec = specOf(kind);
    if (spec.cost > mission.resources.credits) {
      return { ok: false, reason: `Insufficient budget — ${spec.cost} MCr required` };
    }
    if (mission.massUsedKg + spec.massKg > mission.resources.massBudgetKg) {
      return { ok: false, reason: "Construction mass budget exceeded" };
    }
    const placement = canPlace(mission, kind, x, z);
    if (!placement.valid) return { ok: false, reason: placement.reason };

    const snapshot = snapshotOf(mission);
    const uid = makeUid(kind);
    mission.modules.push({
      uid,
      kind,
      x,
      z,
      rotation,
      health: 100,
      enabled: true,
      buildProgress: 0,
      dust: 0,
      lastMaintenanceSol: mission.sol,
      powered: 0,
      connected: true,
      buildCost: spec.cost,
      buildMassKg: spec.massKg,
    });
    mission.resources.credits -= spec.cost;
    mission.massUsedKg += spec.massKg;
    mission.budgetSpent += spec.cost;
    mission.builtModules += 1;
    recomputeConnections(mission);
    pushEvent(
      mission,
      `Construction started: ${spec.name}`,
      `${spec.name} placed at ${x} m east, ${z} m north. Build time ${spec.buildHours} h, mass ${spec.massKg.toLocaleString()} kg.`,
      "construction",
    );
    set({
      mission: { ...mission },
      revision: get().revision + 1,
      undoStack: [...get().undoStack, snapshot].slice(-25),
      redoStack: [],
    });
    persistMission(mission);
    set({ lastSavedAt: Date.now() });
    return { ok: true, uid };
  },

  removeModule: (uid) => {
    const mission = get().mission;
    if (!mission) return { ok: false, reason: "No active mission" };
    const module = mission.modules.find((m) => m.uid === uid);
    if (!module) return { ok: false, reason: "Module not found" };
    const spec = specOf(module.kind);
    const snapshot = snapshotOf(mission);
    const refund = scavengeValueOf(module);
    mission.modules = mission.modules.filter((m) => m.uid !== uid);
    mission.resources.credits += refund;
    mission.massUsedKg = Math.max(0, mission.massUsedKg - module.buildMassKg);
    mission.builtModules = Math.max(0, mission.builtModules - 1);
    recomputeConnections(mission);
    pushEvent(
      mission,
      `Decommissioned: ${spec.name}`,
      `${spec.name} removed. ${refund} MCr recovered from salvage. Dependent systems will re-balance on the next tick.`,
      "decision",
    );
    set({
      mission: { ...mission },
      revision: get().revision + 1,
      undoStack: [...get().undoStack, snapshot].slice(-25),
      redoStack: [],
    });
    persistMission(mission);
    set({ lastSavedAt: Date.now() });
    return { ok: true };
  },

  toggleModule: (uid) => {
    const mission = get().mission;
    if (!mission) return;
    const module = mission.modules.find((m) => m.uid === uid);
    if (!module || module.buildProgress < 1) return;
    module.enabled = !module.enabled && module.health > 0;
    pushEvent(
      mission,
      `${specOf(module.kind).name} ${module.enabled ? "brought online" : "switched off"}`,
      module.enabled
        ? "Module reconnected to the outpost bus. Load and production will update on the next tick."
        : "Module isolated. Any crew, water, food or power contribution it made is now unavailable.",
      "decision",
    );
    set({ mission: { ...mission }, revision: get().revision + 1 });
    persistMission(mission);
  },

  repairModule: (uid) => {
    const mission = get().mission;
    if (!mission) return { ok: false, reason: "No active mission" };
    const module = mission.modules.find((m) => m.uid === uid);
    if (!module) return { ok: false, reason: "Module not found" };
    if (module.health >= 99.5 && module.enabled) {
      return { ok: false, reason: "Module is already at full integrity" };
    }
    const cost = repairCostOf(module);
    if (mission.resources.credits < cost) {
      return { ok: false, reason: `Repair needs ${cost} MCr` };
    }
    mission.resources.credits -= cost;
    module.health = 100;
    module.enabled = true;
    module.lastMaintenanceSol = mission.sol;
    mission.repairs += 1;
    pushEvent(
      mission,
      `Repair complete: ${specOf(module.kind).name}`,
      `${specOf(module.kind).name} restored to 100% integrity for ${cost} MCr.`,
      "construction",
    );
    set({ mission: { ...mission }, revision: get().revision + 1 });
    persistMission(mission);
    set({ lastSavedAt: Date.now() });
    return { ok: true };
  },

  cleanArray: (uid) => {
    const mission = get().mission;
    if (!mission) return { ok: false, reason: "No active mission" };
    const module = mission.modules.find((m) => m.uid === uid && m.kind === "solar");
    if (!module) return { ok: false, reason: "Solar array not found" };
    const cost = cleanCostOf();
    if (mission.resources.credits < cost) return { ok: false, reason: `Cleaning needs ${cost} MCr` };
    mission.resources.credits -= cost;
    module.dust = 0;
    pushEvent(
      mission,
      "Solar array cleaned",
      `Dust removed from the array. Output recovers immediately for ${cost} MCr of crew time.`,
      "construction",
    );
    set({ mission: { ...mission }, revision: get().revision + 1 });
    persistMission(mission);
    return { ok: true };
  },

  undo: () => {
    const mission = get().mission;
    const stack = get().undoStack;
    if (!mission || stack.length === 0) return;
    const snapshot = stack[stack.length - 1];
    const redo = snapshotOf(mission);
    mission.modules = snapshot.modules.map((m) => ({ ...m }));
    mission.resources.credits = snapshot.credits;
    mission.massUsedKg = snapshot.massUsedKg;
    mission.builtModules = snapshot.builtModules;
    mission.budgetSpent = snapshot.budgetSpent;
    recomputeConnections(mission);
    pushEvent(mission, "Construction undone", "The outpost layout was reverted to the previous design state.", "construction");
    set({
      mission: { ...mission },
      revision: get().revision + 1,
      undoStack: stack.slice(0, -1),
      redoStack: [...get().redoStack, redo].slice(-25),
    });
    persistMission(mission);
  },

  redo: () => {
    const mission = get().mission;
    const stack = get().redoStack;
    if (!mission || stack.length === 0) return;
    const snapshot = stack[stack.length - 1];
    const undo = snapshotOf(mission);
    mission.modules = snapshot.modules.map((m) => ({ ...m }));
    mission.resources.credits = snapshot.credits;
    mission.massUsedKg = snapshot.massUsedKg;
    mission.builtModules = snapshot.builtModules;
    mission.budgetSpent = snapshot.budgetSpent;
    recomputeConnections(mission);
    pushEvent(mission, "Construction redone", "The previous outpost layout was restored.", "construction");
    set({
      mission: { ...mission },
      revision: get().revision + 1,
      redoStack: stack.slice(0, -1),
      undoStack: [...get().undoStack, undo].slice(-25),
    });
    persistMission(mission);
  },

  unlockTech: (id) => {
    const mission = get().mission;
    if (!mission) return { ok: false, reason: "No active mission" };
    const tech = TECHS.find((t) => t.id === id);
    if (!tech) return { ok: false, reason: "Unknown technology" };
    if (mission.research.unlocked.includes(id)) return { ok: false, reason: "Already unlocked" };
    if (tech.requires.some((req) => !mission.research.unlocked.includes(req))) {
      return { ok: false, reason: "Prerequisite technologies are not complete" };
    }
    if (mission.research.points < tech.cost) {
      return { ok: false, reason: `${Math.ceil(tech.cost - mission.research.points)} more research points required` };
    }
    mission.research.points -= tech.cost;
    mission.research.unlocked.push(id);
    if (mission.research.active === id) {
      mission.research.active = null;
      mission.research.progress = 0;
    }
    pushEvent(
      mission,
      `Technology deployed: ${tech.name}`,
      `${tech.summary} ${tech.benefit}`,
      "research",
    );
    set({ mission: { ...mission }, revision: get().revision + 1 });
    persistMission(mission);
    return { ok: true };
  },

  setResearchFocus: (id) => {
    const mission = get().mission;
    if (!mission) return;
    mission.research.active = id;
    const tech = TECHS.find((t) => t.id === id);
    mission.research.progress = tech ? Math.min(1, mission.research.points / tech.cost) : 0;
    set({ mission: { ...mission }, revision: get().revision + 1 });
  },

  saveNow: () => {
    const mission = get().mission;
    if (!mission) return false;
    pushEvent(mission, "Mission saved", "Manual save written to local storage.", "system");
    const ok = persistMission(mission);
    if (ok) {
      set({ lastSavedAt: Date.now(), lastPersistHour: mission.elapsedHours, mission: { ...mission } });
    }
    return ok;
  },

  exportSave: () => {
    const mission = get().mission;
    return mission ? serializeSave(mission) : null;
  },

  importSave: (text) => {
    try {
      const mission = parseSave(text);
      recomputeConnections(mission);
      persistMission(mission);
      set({
        mission,
        revision: get().revision + 1,
        whatIf: null,
        undoStack: [],
        redoStack: [],
        lastSavedAt: Date.now(),
        lastPersistHour: mission.elapsedHours,
        paused: true,
      });
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        reason: error instanceof Error ? error.message : "Unable to read this mission file.",
      };
    }
  },

  computeWhatIf: (modifiers) => {
    const mission = get().mission;
    if (!mission) return;
    const result = runWhatIf(mission, modifiers);
    set({ whatIf: result });
  },

  clearWhatIf: () => set({ whatIf: null }),

  loadArchive: (id) => {
    const record = get().archives.find((a) => a.id === id);
    if (!record) return;
    const mission = structuredClone(record.state);
    persistMission(mission);
    set({
      mission,
      revision: get().revision + 1,
      paused: true,
      whatIf: null,
      undoStack: [],
      redoStack: [],
      lastSavedAt: Date.now(),
    });
  },

  deleteArchive: (id) => {
    const archives = get().archives.filter((a) => a.id !== id);
    persistArchives(archives);
    set({ archives });
  },

  getEvaluation: () => {
    const mission = get().mission;
    return mission ? evaluateMission(mission) : null;
  },
}));
