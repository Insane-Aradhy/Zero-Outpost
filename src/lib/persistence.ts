import { SIM_VERSION } from "@/sim/engine";
import type { Evaluation } from "@/sim/engine";
import type { MissionState } from "@/sim/types";

const ACTIVE_KEY = "outpost-zero:active:v3";
const ARCHIVE_KEY = "outpost-zero:archives:v3";
const PREFS_KEY = "outpost-zero:prefs:v1";

export const SAVE_FORMAT = "outpost-zero/save";

export interface ArchiveRecord {
  id: string;
  scenarioId: string;
  scenarioName: string;
  planet: string;
  sols: number;
  status: MissionState["status"];
  evaluation: Evaluation;
  savedAt: number;
  state: MissionState;
}

export interface Preferences {
  learningMode: "beginner" | "intermediate" | "advanced";
  graphics: "low" | "medium" | "high";
  reducedMotion: boolean;
  tutorialSeen: boolean;
  crewPanelCollapsed: boolean;
}

export const DEFAULT_PREFS: Preferences = {
  learningMode: "beginner",
  graphics: "high",
  reducedMotion: false,
  tutorialSeen: false,
  crewPanelCollapsed: false,
};

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function isMissionState(value: unknown): value is MissionState {
  if (!value || typeof value !== "object") return false;
  const candidate = value as MissionState;
  return (
    candidate.version === SIM_VERSION &&
    typeof candidate.id === "string" &&
    typeof candidate.scenarioId === "string" &&
    typeof candidate.sol === "number" &&
    typeof candidate.hour === "number" &&
    Array.isArray(candidate.modules) &&
    Array.isArray(candidate.history) &&
    Array.isArray(candidate.alerts) &&
    !!candidate.resources &&
    typeof candidate.resources.waterL === "number" &&
    typeof candidate.resources.credits === "number" &&
    !!candidate.flows &&
    Array.isArray(candidate.objectives)
  );
}

export function loadMission(): MissionState | null {
  const parsed = safeParse<MissionState>(localStorage.getItem(ACTIVE_KEY));
  return isMissionState(parsed) ? parsed : null;
}

export function persistMission(state: MissionState | null) {
  try {
    if (!state) localStorage.removeItem(ACTIVE_KEY);
    else localStorage.setItem(ACTIVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function loadArchives(): ArchiveRecord[] {
  const parsed = safeParse<ArchiveRecord[]>(localStorage.getItem(ARCHIVE_KEY));
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((record) => record && isMissionState(record.state));
}

export function persistArchives(records: ArchiveRecord[]) {
  try {
    localStorage.setItem(ARCHIVE_KEY, JSON.stringify(records.slice(0, 10)));
  } catch {
    // Storage pressure: keep the mission running even if the archive cannot grow.
  }
}

export function loadPreferences(): Preferences {
  const parsed = safeParse<Partial<Preferences>>(localStorage.getItem(PREFS_KEY));
  return { ...DEFAULT_PREFS, ...(parsed ?? {}) };
}

export function persistPreferences(prefs: Preferences) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Preferences are non-critical.
  }
}

export function serializeSave(state: MissionState): string {
  return JSON.stringify(
    {
      format: SAVE_FORMAT,
      version: SIM_VERSION,
      exportedAt: new Date().toISOString(),
      mission: state,
    },
    null,
    2,
  );
}

export function parseSave(text: string): MissionState {
  const parsed = safeParse<{ format?: string; mission?: unknown }>(text);
  if (!parsed || parsed.format !== SAVE_FORMAT) {
    throw new Error("This file is not an Outpost Zero mission export.");
  }
  if (!isMissionState(parsed.mission)) {
    throw new Error("The mission data is incomplete or was written by an incompatible version.");
  }
  return parsed.mission;
}
