/**
 * OUTPOST ZERO — shared simulation types.
 *
 * Units (kept consistent everywhere in the engine):
 *   power         kW
 *   energy        kWh
 *   stored water  L        water flow   L/day
 *   oxygen/food   kg       flow         kg/day
 *   mass          kg
 *   temperature   °C
 *   radiation     mSv (cumulative dose)
 *   time          hours, sols (1 sol = 24 h — see SIM_ASSUMPTIONS)
 */

export type Planet = "lunar" | "mars";
export type Difficulty = "cadet" | "engineer" | "commander";

export type ModuleCategory =
  | "power"
  | "habitation"
  | "life-support"
  | "agriculture"
  | "water"
  | "research"
  | "resource";

export type ModuleKind =
  | "solar"
  | "battery"
  | "fission"
  | "distribution"
  | "habitat"
  | "airlock"
  | "medical"
  | "shelter"
  | "oxygen"
  | "scrubber"
  | "recycler"
  | "atmo"
  | "greenhouse"
  | "hydroponics"
  | "foodstore"
  | "watertank"
  | "drill"
  | "lab"
  | "comms"
  | "geology"
  | "regolith"
  | "workshop";

export interface EducationCard {
  what: string;
  why: string;
  how: string;
  science: string;
  dependencies: string;
  failure: string;
  tradeoffs: string;
}

export interface ModuleSpec {
  kind: ModuleKind;
  name: string;
  blurb: string;
  category: ModuleCategory;
  cost: number;
  massKg: number;
  footprint: [number, number];
  buildHours: number;
  /** Continuous electrical demand while operating (kW). */
  powerKw: number;
  /** Peak electrical generation (kW), 0 for consumers. */
  powerGenKw: number;
  /** Constant generation (kW) for radioisotope/fission sources. */
  baseloadKw?: number;
  storage?: {
    energyKWh?: number;
    waterL?: number;
    oxygenKg?: number;
    foodKg?: number;
  };
  rates?: {
    oxygenKgPerDay?: number;
    waterLPerDay?: number;
    waterUseLPerDay?: number;
    foodKgPerDay?: number;
    scrubKgPerDay?: number;
    recycleEfficiency?: number;
    recycleThroughputLPerDay?: number;
    regolithKgPerDay?: number;
    researchPerDay?: number;
    shielding?: number;
    crewCapacity?: number;
    healPerSol?: number;
    comms?: number;
  };
  /** Relative hourly wear against health points. */
  wearPerHour: number;
  /** Base chance of an unplanned failure per operating hour. */
  failureRate: number;
  /** Load priority used when generation cannot meet demand. */
  priority: 1 | 2 | 3 | 4 | 5 | 6;
  buildTimeFactor?: number;
  color: string;
  education: EducationCard;
}

export interface OutpostModule {
  uid: string;
  kind: ModuleKind;
  /** Terrain coordinates in metres. */
  x: number;
  z: number;
  rotation: number;
  /** 0–100 structural integrity. */
  health: number;
  enabled: boolean;
  /** 0–1 construction progress. */
  buildProgress: number;
  /** 0–1 dust soiling (solar surfaces). */
  dust: number;
  lastMaintenanceSol: number;
  /** 0–1 power actually delivered last tick. */
  powered: number;
  /** False when no infrastructure link exists. */
  connected: boolean;
  buildCost: number;
  buildMassKg: number;
}

export interface Resources {
  batteryKWh: number;
  batteryCapKWh: number;
  waterL: number;
  waterCapL: number;
  oxygenKg: number;
  oxygenCapKg: number;
  foodKg: number;
  foodCapKg: number;
  co2Kg: number;
  regolithKg: number;
  credits: number;
  massBudgetKg: number;
}

export interface Environment {
  /** 0–1 illumination at the array plane. */
  sun: number;
  outsideTempC: number;
  habitatTempC: number;
  /** 0–1 accumulated array soiling. */
  dust: number;
  /** 0–1 dust-storm atmospheric attenuation. */
  stormIntensity: number;
  /** 0–1 solar particle event intensity. */
  spIntensity: number;
  /** Hours remaining in the active dust storm / particle event. */
  stormHours: number;
  spHours: number;
  iceAccess: number;
}

export interface Flows {
  powerGenKw: number;
  powerDemandKw: number;
  powerDeliveredKw: number;
  deficitKw: number;
  solarGenKw: number;
  batteryDeltaKw: number;
  waterProducedLPerDay: number;
  waterConsumedLPerDay: number;
  waterRecycledLPerDay: number;
  oxygenProducedKgPerDay: number;
  oxygenConsumedKgPerDay: number;
  foodProducedKgPerDay: number;
  foodConsumedKgPerDay: number;
  co2ProducedKgPerDay: number;
  co2ScrubbedKgPerDay: number;
  co2Ppm: number;
  heatingKw: number;
  shieldFactor: number;
  researchPerDay: number;
  massRateKgPerDay: number;
  powerMarginPct: number;
  waterMarginPct: number;
  foodMarginPct: number;
}

export type Severity = "info" | "warning" | "critical";

export interface MissionAlert {
  id: string;
  sol: number;
  hour: number;
  severity: Severity;
  title: string;
  detail: string;
  cause: string;
  system: string;
}

export interface MissionEvent {
  id: string;
  sol: number;
  hour: number;
  title: string;
  detail: string;
  kind: "environment" | "construction" | "system" | "research" | "milestone" | "decision";
}

export interface HistorySample {
  sol: number;
  batteryPct: number;
  waterPct: number;
  oxygenKg: number;
  foodKg: number;
  crewHealth: number;
  radiation: number;
  powerGenKw: number;
  powerDemandKw: number;
  foodProduced: number;
  foodConsumed: number;
  tempC: number;
  co2Ppm: number;
  waterL: number;
  solarKw: number;
}

export interface ResearchState {
  points: number;
  unlocked: string[];
  active: string | null;
  progress: number;
}

export interface MissionObjective {
  id: string;
  label: string;
  detail: string;
  /** 0–1 */
  progress: number;
  met: boolean;
}

export interface MissionState {
  version: number;
  id: string;
  scenarioId: string;
  scenarioName: string;
  briefSlug?: string;
  planet: Planet;
  site: string;
  difficulty: Difficulty;
  durationSols: number;
  sol: number;
  hour: number;
  elapsedHours: number;
  crewCount: number;
  crewHealth: number;
  radiationDose: number;
  resources: Resources;
  modules: OutpostModule[];
  env: Environment;
  flows: Flows;
  alerts: MissionAlert[];
  events: MissionEvent[];
  history: HistorySample[];
  research: ResearchState;
  objectives: MissionObjective[];
  status: "active" | "failed" | "complete";
  outcome: string | null;
  rng: number;
  alertCooldowns: Record<string, number>;
  budgetSpent: number;
  massUsedKg: number;
  builtModules: number;
  repairs: number;
  lastSampleHour: number;
  seed: number;
  tutorialDone: boolean;
  /** Experimental overrides, only ever set on a what-if clone. */
  tuning?: {
    solarMultiplier?: number;
    recycleBonus?: number;
    stormBoost?: number;
  };
}

export interface Scenario {
  id: string;
  name: string;
  codename: string;
  planet: Planet;
  site: string;
  tagline: string;
  briefing: string;
  difficulty: Difficulty;
  durationSols: number;
  crew: number;
  budget: number;
  massBudgetKg: number;
  objectives: { id: string; label: string; detail: string }[];
  initial: {
    batteryPct: number;
    waterPct: number;
    oxygenPct: number;
    foodPct: number;
    regolithKg: number;
    modules: ModuleKind[];
  };
  env: {
    iceAccess: number;
    stormRisk: number;
    spRisk: number;
  };
  schedule: { sol: number; type: "storm" | "sp" | "dust" | "supply" | "milestone"; title: string; detail: string }[];
  challenges: string[];
}
