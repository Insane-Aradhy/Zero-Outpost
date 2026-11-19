import { MODULE_SPECS, specOf } from "./catalog";
import { researchEffects, TECHS, type ResearchEffects } from "./research";
import type {
  Difficulty,
  Environment,
  HistorySample,
  MissionEvent,
  MissionState,
  ModuleKind,
  OutpostModule,
  Scenario,
  Severity,
} from "./types";
import { scenarioById } from "./scenarios";

export const SIM_VERSION = 3;
export const HOURS_PER_SOL = 24;

export const SIM_ASSUMPTIONS = [
  "Each sol is modelled as 24 h. Lunar and Martian day lengths (29.5 Earth days and 24 h 39 m) are compressed so a single team session can experience night cycles.",
  "Surface solar irradiance is simplified to a clear-sky reference with a 12 h illuminated window. Array output scales with sun elevation, dust soiling and storm attenuation.",
  "Crew metabolism is 0.84 kg O₂, 1.0 kg CO₂, 3.5 L water and 1.8 kg food per person per sol.",
  "Water electrolysis consumes 1.2 L of water per kg of oxygen produced, including processing losses.",
  "Battery round-trip efficiency is 95%. Distribution losses are 6.5% without switchgear and 1.5% with a distribution station.",
  "Surface radiation is simplified to 0.6 mSv/sol on the Moon and 0.25 mSv/sol on Mars, before shielding. Solar particle events multiply the rate by up to 15.",
  "Equipment wear and failure are deterministic in trend and stochastic in timing, seeded per mission so a replay can be reproduced.",
  "Crop output is a lumped edible-biomass rate; species-level growth, lighting spectra and harvest scheduling are not simulated separately.",
  "This is an educational simulator. It is not a flight-certified engineering tool and must not be used for real mission design.",
];

const DIFFICULTY = {
  cadet: { wear: 0.8, failure: 0.65, health: 0.85, label: "Cadet" },
  engineer: { wear: 1, failure: 1, health: 1, label: "Engineer" },
  commander: { wear: 1.2, failure: 1.35, health: 1.15, label: "Commander" },
} as const;

const SCENARIO_LAYOUT: Record<ModuleKind, [number, number][]> = {
  habitat: [[0, 0]],
  airlock: [[-8, 0]],
  medical: [[-2, 20]],
  shelter: [[8, -6]],
  greenhouse: [[10, 1], [-4, -10]],
  hydroponics: [[28, 20]],
  foodstore: [[6, 18]],
  oxygen: [[-6, 9]],
  scrubber: [[4, 9]],
  recycler: [[16, 8]],
  atmo: [[-9, -6]],
  watertank: [[-12, 12], [-6, 17]],
  battery: [[-12, -7], [-20, -3]],
  solar: [
    [0, -16],
    [14, -14],
    [24, -2],
    [-2, -26],
    [-18, -20],
    [28, -16],
    [-30, -8],
    [-8, 30],
    [30, 16],
    [16, 30],
    [40, 2],
  ],
  fission: [[-26, -2]],
  distribution: [[-6, -9]],
  lab: [[24, 10]],
  comms: [[14, 20]],
  geology: [[32, 2]],
  regolith: [[-30, -16]],
  workshop: [[-16, 22]],
  drill: [[-18, 2]],
};

export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const round = (value: number, digits = 2) => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

function nextRandom(state: MissionState): number {
  state.rng += 0x6d2b79f5;
  let t = state.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function isOperational(module: OutpostModule): boolean {
  return (
    module.enabled &&
    module.buildProgress >= 1 &&
    module.health > 0 &&
    module.connected
  );
}

function makeModule(
  kind: ModuleKind,
  index: number,
  position: [number, number],
  scenarioId: string,
): OutpostModule {
  const spec = MODULE_SPECS[kind];
  const damaged =
    scenarioId === "solar-energy-crisis" && kind === "solar" && (index === 1 || index === 2)
      ? { health: index === 1 ? 54 : 36, dust: 0.38, enabled: index === 1 }
      : null;
  return {
    uid: `${kind}-${index}`,
    kind,
    x: position[0],
    z: position[1],
    rotation: 0,
    health: damaged ? damaged.health : 100,
    enabled: damaged ? damaged.enabled : true,
    buildProgress: 1,
    dust: damaged ? damaged.dust : 0,
    lastMaintenanceSol: 0,
    powered: 1,
    connected: true,
    buildCost: spec.cost,
    buildMassKg: spec.massKg,
  };
}

function capacityOf(state: MissionState, effects: ResearchEffects) {
  let batteryCapKWh = 0;
  let waterCapL = 300;
  let oxygenCapKg = 6;
  let foodCapKg = 160;
  for (const module of state.modules) {
    const spec = specOf(module.kind);
    if (module.buildProgress < 1) continue;
    batteryCapKWh += (spec.storage?.energyKWh ?? 0);
    waterCapL += spec.storage?.waterL ?? 0;
    oxygenCapKg += spec.storage?.oxygenKg ?? 0;
    foodCapKg += spec.storage?.foodKg ?? 0;
  }
  return {
    batteryCapKWh: Math.max(50, batteryCapKWh) * effects.battery,
    waterCapL,
    oxygenCapKg,
    foodCapKg,
  };
}

export function recomputeConnections(state: MissionState) {
  const built = state.modules.filter((m) => m.buildProgress >= 1);
  for (const module of state.modules) {
    const nearBase = Math.hypot(module.x, module.z) <= 20;
    module.connected =
      nearBase ||
      built.some(
        (other) =>
          other.uid !== module.uid &&
          Math.hypot(other.x - module.x, other.z - module.z) <= 20,
      );
  }
}

function emptyEnvironment(planet: "lunar" | "mars", iceAccess: number): Environment {
  return {
    sun: 0,
    outsideTempC: planet === "lunar" ? -85 : -80,
    habitatTempC: 21,
    dust: 0.05,
    stormIntensity: 0,
    spIntensity: 0,
    stormHours: 0,
    spHours: 0,
    iceAccess,
  };
}

export function createMission(
  scenario: Scenario,
  overrides: {
    crew?: number;
    durationSols?: number;
    difficulty?: Difficulty;
    name?: string;
    site?: string;
    briefSlug?: string;
  } = {},
): MissionState {
  const crew = overrides.crew ?? scenario.crew;
  const durationSols = overrides.durationSols ?? scenario.durationSols;
  const difficulty = overrides.difficulty ?? scenario.difficulty;
  const modules: OutpostModule[] = [];
  const counts: Partial<Record<ModuleKind, number>> = {};

  for (const kind of scenario.initial.modules) {
    const index = counts[kind] ?? 0;
    counts[kind] = index + 1;
    const slots = SCENARIO_LAYOUT[kind];
    let position: [number, number];
    if (slots[index]) position = slots[index];
    else {
      const angle = (index * 1.9 + 0.6) % (Math.PI * 2);
      const radius = 34 + index * 5;
      position = [
        Math.round(Math.cos(angle) * radius),
        Math.round(Math.sin(angle) * radius),
      ];
    }
    modules.push(makeModule(kind, index, position, scenario.id));
  }

  const preliminary: MissionState = {
    version: SIM_VERSION,
    id: `${scenario.codename}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    scenarioId: scenario.id,
    scenarioName: overrides.name ?? scenario.name,
    briefSlug: overrides.briefSlug,
    planet: scenario.planet,
    site: overrides.site ?? scenario.site,
    difficulty,
    durationSols,
    sol: 0,
    hour: 7.5,
    elapsedHours: 0,
    crewCount: crew,
    crewHealth: 100,
    radiationDose: 0,
    resources: {
      batteryKWh: 0,
      batteryCapKWh: 50,
      waterL: 0,
      waterCapL: 300,
      oxygenKg: 0,
      oxygenCapKg: 6,
      foodKg: 0,
      foodCapKg: 160,
      co2Kg: 0.4,
      regolithKg: scenario.initial.regolithKg,
      credits: scenario.budget,
      massBudgetKg: scenario.massBudgetKg,
    },
    modules,
    env: emptyEnvironment(scenario.planet, scenario.env.iceAccess),
    flows: {
      powerGenKw: 0,
      powerDemandKw: 0,
      powerDeliveredKw: 0,
      deficitKw: 0,
      solarGenKw: 0,
      batteryDeltaKw: 0,
      waterProducedLPerDay: 0,
      waterConsumedLPerDay: 0,
      waterRecycledLPerDay: 0,
      oxygenProducedKgPerDay: 0,
      oxygenConsumedKgPerDay: 0,
      foodProducedKgPerDay: 0,
      foodConsumedKgPerDay: 0,
      co2ProducedKgPerDay: 0,
      co2ScrubbedKgPerDay: 0,
      co2Ppm: 400,
      heatingKw: 0,
      shieldFactor: 0,
      researchPerDay: 0,
      massRateKgPerDay: 0,
      powerMarginPct: 0,
      waterMarginPct: 0,
      foodMarginPct: 0,
    },
    alerts: [],
    events: [],
    history: [],
    research: { points: 0, unlocked: [], active: null, progress: 0 },
    objectives: scenario.objectives.map((objective) => ({
      ...objective,
      detail:
        objective.id === "survive"
          ? `Reach Sol ${durationSols} with the outpost and crew intact.`
          : objective.detail,
      progress: 0,
      met: false,
    })),
    status: "active",
    outcome: null,
    rng: (scenario.id.length * 48271 + crew * 16807) >>> 0,
    alertCooldowns: {},
    budgetSpent: modules.reduce((sum, m) => sum + m.buildCost, 0),
    massUsedKg: modules.reduce((sum, m) => sum + m.buildMassKg, 0),
    builtModules: modules.length,
    repairs: 0,
    lastSampleHour: -12,
    seed: (scenario.id.length * 48271 + crew * 16807) >>> 0,
    tutorialDone: false,
  };

  const caps = capacityOf(preliminary, researchEffects([]));
  preliminary.resources.batteryCapKWh = caps.batteryCapKWh;
  preliminary.resources.waterCapL = caps.waterCapL;
  preliminary.resources.oxygenCapKg = caps.oxygenCapKg;
  preliminary.resources.foodCapKg = caps.foodCapKg;
  preliminary.resources.batteryKWh = caps.batteryCapKWh * scenario.initial.batteryPct / 100;
  preliminary.resources.waterL = caps.waterCapL * scenario.initial.waterPct / 100;
  preliminary.resources.oxygenKg = caps.oxygenCapKg * scenario.initial.oxygenPct / 100;
  preliminary.resources.foodKg = caps.foodCapKg * scenario.initial.foodPct / 100;

  recomputeConnections(preliminary);
  preliminary.events.push({
    id: "e-briefing",
    sol: 0,
    hour: 7,
    title: "Mission start",
    detail: `${scenario.codename} begins at ${scenario.site}. ${scenario.tagline}`,
    kind: "milestone",
  });

  advance(preliminary, 0.25);
  return preliminary;
}

function pushAlert(
  state: MissionState,
  key: string,
  severity: Severity,
  title: string,
  detail: string,
  cause: string,
  system: string,
  cooldownHours = 16,
) {
  const last = state.alertCooldowns[key];
  if (last !== undefined && state.elapsedHours - last < cooldownHours) return;
  state.alertCooldowns[key] = state.elapsedHours;
  state.alerts.push({
    id: `a-${state.elapsedHours.toFixed(2)}-${key}`,
    sol: state.sol,
    hour: state.hour,
    severity,
    title,
    detail,
    cause,
    system,
  });
  if (state.alerts.length > 60) state.alerts.splice(0, state.alerts.length - 60);
  state.events.push({
    id: `ev-${state.elapsedHours.toFixed(2)}-${key}`,
    sol: state.sol,
    hour: state.hour,
    title,
    detail,
    kind: "system",
  });
  if (state.events.length > 220) state.events.splice(0, state.events.length - 220);
}

function addEvent(
  state: MissionState,
  title: string,
  detail: string,
  kind: MissionEvent["kind"],
) {
  state.events.push({
    id: `ev-${state.elapsedHours.toFixed(2)}-${title.slice(0, 8)}`,
    sol: state.sol,
    hour: state.hour,
    title,
    detail,
    kind,
  });
  if (state.events.length > 220) state.events.splice(0, state.events.length - 220);
}

function onNewSol(state: MissionState) {
  const scenario = scenarioById(state.scenarioId);
  for (const scheduled of scenario.schedule) {
    if (scheduled.sol !== state.sol) continue;
    if (scheduled.type === "storm") {
      state.env.stormIntensity = clamp(0.65 + nextRandom(state) * 0.25, 0, 0.92);
      state.env.stormHours = 72;
      pushAlert(
        state,
        `storm-${state.sol}`,
        "warning",
        scheduled.title,
        `${scheduled.detail} Solar output is reduced by ${Math.round(state.env.stormIntensity * 72)}% and dust deposition accelerates.`,
        "Environmental event",
        "Environment",
        1,
      );
    } else if (scheduled.type === "sp") {
      state.env.spIntensity = clamp(0.7 + nextRandom(state) * 0.25, 0, 0.95);
      state.env.spHours = 18;
      pushAlert(
        state,
        `sp-${state.sol}`,
        "critical",
        scheduled.title,
        `${scheduled.detail} Crew radiation dose is rising. Shielding and shelter capacity now matter more than any other subsystem.`,
        "Solar particle event",
        "Radiation",
        1,
      );
    } else if (scheduled.type === "dust") {
      for (const module of state.modules) {
        if (module.kind === "solar") module.dust = clamp(module.dust + 0.1, 0, 0.9);
      }
      pushAlert(
        state,
        `dust-${state.sol}`,
        "warning",
        scheduled.title,
        `${scheduled.detail} Array soiling has increased; cleaning restores output.`,
        "Environmental event",
        "Power",
        1,
      );
    } else if (scheduled.type === "supply") {
      const caps = capacityOf(state, researchEffects(state.research.unlocked));
      state.resources.waterL = clamp(state.resources.waterL + 320, 0, caps.waterCapL);
      state.resources.foodKg = clamp(state.resources.foodKg + 140, 0, caps.foodCapKg);
      state.resources.oxygenKg = clamp(state.resources.oxygenKg + 22, 0, caps.oxygenCapKg);
      pushAlert(
        state,
        `supply-${state.sol}`,
        "info",
        scheduled.title,
        `${scheduled.detail} +320 L water, +140 kg food, +22 kg oxygen.`,
        "Logistics",
        "Resources",
        1,
      );
    }
    addEvent(state, scheduled.title, scheduled.detail, "environment");
  }

  if (state.sol > 0 && state.sol % 20 === 0 && state.sol < state.durationSols) {
    addEvent(
      state,
      `Sol ${state.sol} milestone`,
      `Outpost has operated for ${state.sol} sols. Crew health ${Math.round(state.crewHealth)}%, reserves holding at ${Math.round((state.resources.waterL / Math.max(1, state.resources.waterCapL)) * 100)}% water.`,
      "milestone",
    );
  }
}

function recordSample(state: MissionState) {
  const batteryPct =
    (state.resources.batteryKWh / Math.max(1, state.resources.batteryCapKWh)) * 100;
  const sample: HistorySample = {
    sol: state.sol,
    batteryPct: round(batteryPct, 1),
    waterPct: round((state.resources.waterL / Math.max(1, state.resources.waterCapL)) * 100, 1),
    oxygenKg: round(state.resources.oxygenKg, 2),
    foodKg: round(state.resources.foodKg, 2),
    crewHealth: round(state.crewHealth, 1),
    radiation: round(state.radiationDose, 1),
    powerGenKw: round(state.flows.powerGenKw, 2),
    powerDemandKw: round(state.flows.powerDemandKw, 2),
    foodProduced: round(state.flows.foodProducedKgPerDay, 2),
    foodConsumed: round(state.flows.foodConsumedKgPerDay, 2),
    tempC: round(state.env.habitatTempC, 1),
    co2Ppm: Math.round(state.flows.co2Ppm),
    waterL: round(state.resources.waterL, 0),
    solarKw: round(state.flows.solarGenKw, 2),
  };
  state.history.push(sample);
  state.lastSampleHour = state.elapsedHours;
  if (state.history.length > 1000) state.history.splice(0, state.history.length - 1000);
}

function evaluateObjectives(state: MissionState) {
  const samples = state.history;
  const windowSols = (sols: number) => samples.filter((s) => s.sol >= state.sol - sols);
  const mean = (values: number[]) =>
    values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;

  for (const objective of state.objectives) {
    switch (objective.id) {
      case "survive": {
        objective.progress = clamp(state.sol / Math.max(1, state.durationSols), 0, 1);
        objective.met = state.sol >= state.durationSols && state.crewHealth > 0;
        break;
      }
      case "food-independence": {
        const window = windowSols(10);
        const produced = mean(window.map((s) => s.foodProduced));
        const consumed = mean(window.map((s) => s.foodConsumed));
        const ratio = produced / Math.max(0.05, consumed);
        objective.progress = clamp(ratio, 0, 1);
        objective.met = window.length >= 18 && produced >= consumed && produced > 0.1;
        break;
      }
      case "power-margin": {
        const target =
          state.scenarioId === "solar-energy-crisis"
            ? 0.15
            : state.scenarioId === "martian-dust-storm"
              ? 0.05
              : 0.1;
        const window = windowSols(6);
        const margin = mean(
          window.map((s) => (s.powerGenKw - s.powerDemandKw) / Math.max(1, s.powerDemandKw)),
        );
        objective.progress = clamp((margin + 0.2) / (target + 0.2), 0, 1);
        objective.met = window.length >= 10 && margin >= target;
        break;
      }
      case "radiation-dose": {
        const limit = state.scenarioId === "radiation-emergency" ? 220 : 320;
        objective.progress = clamp(1 - state.radiationDose / limit, 0, 1);
        objective.met = state.radiationDose <= limit;
        break;
      }
      case "water-balance": {
        const window = windowSols(8);
        if (window.length >= 2) {
          const trend = window[window.length - 1].waterL - window[0].waterL;
          objective.progress = trend >= 0 ? 1 : clamp(1 + trend / 80, 0, 1);
          objective.met = window.length >= 14 && trend >= -1;
        }
        break;
      }
      case "research-3": {
        const count = state.research.unlocked.length;
        objective.progress = clamp(count / 3, 0, 1);
        objective.met = count >= 3;
        break;
      }
      case "build-drill":
      case "build-shelter": {
        const kind: ModuleKind = objective.id === "build-drill" ? "drill" : "shelter";
        const built = state.modules.some((m) => m.kind === kind && m.buildProgress >= 1);
        objective.progress = built ? 1 : 0;
        objective.met = built;
        break;
      }
      case "crew-health": {
        objective.progress = clamp(state.crewHealth / 70, 0, 1);
        objective.met = state.crewHealth >= 70 && state.status !== "failed";
        break;
      }
      default:
        break;
    }
  }
}

function tickOnce(state: MissionState, dt: number) {
  if (state.status !== "active") return;
  const difficulty = DIFFICULTY[state.difficulty];
  const effects = researchEffects(state.research.unlocked);
  const hoursPerDay = dt / 24;

  state.elapsedHours += dt;
  state.hour += dt;
  if (state.hour >= 24) {
    state.hour -= 24;
    state.sol += 1;
    onNewSol(state);
  }

  // ── Environment ────────────────────────────────────────────────────────────
  const daylight = Math.max(
    0,
    Math.sin(Math.PI * clamp((state.hour - 6) / 12, 0, 1)),
  );
  state.env.sun = daylight * (1 - 0.72 * state.env.stormIntensity);
  const baseTemp = state.planet === "lunar" ? -100 + 130 * daylight : -95 + 70 * daylight;
  state.env.outsideTempC += (baseTemp - state.env.outsideTempC) * 0.2 * dt;
  if (state.env.stormHours > 0) {
    state.env.stormHours = Math.max(0, state.env.stormHours - dt);
    state.env.stormIntensity = Math.max(0, state.env.stormIntensity - dt * 0.0025);
  } else {
    state.env.stormIntensity = Math.max(0, state.env.stormIntensity - dt * 0.02);
  }
  if (state.env.spHours > 0) {
    state.env.spHours = Math.max(0, state.env.spHours - dt);
    state.env.spIntensity = Math.max(0, state.env.spIntensity - dt * 0.012);
  } else {
    state.env.spIntensity = Math.max(0, state.env.spIntensity - dt * 0.01);
  }

  recomputeConnections(state);
  const operational = state.modules.filter(isOperational);
  const caps = capacityOf(state, effects);
  state.resources.batteryCapKWh = caps.batteryCapKWh;
  state.resources.waterCapL = caps.waterCapL;
  state.resources.oxygenCapKg = caps.oxygenCapKg;
  state.resources.foodCapKg = caps.foodCapKg;

  const habitats = operational.filter((m) => m.kind === "habitat");
  const solarModules = operational.filter((m) => m.kind === "solar");
  const batteryModules = operational.filter((m) => m.kind === "battery");

  // ── Power ──────────────────────────────────────────────────────────────────
  const heatingNeed =
    habitats.length *
    2.4 *
    (1 + clamp(-state.env.outsideTempC / 120, 0, 1.2)) *
    effects.heating;
  const heatingPerHabitat = habitats.length ? heatingNeed / habitats.length : 0;

  let solarGenKw = 0;
  for (const module of solarModules) {
    const spec = specOf(module.kind);
    const stormBoost = state.tuning?.stormBoost ?? 0;
    solarGenKw +=
      spec.powerGenKw *
      state.env.sun *
      (1 - 0.55 * module.dust) *
      (1 - clamp(state.env.stormIntensity * (0.85 + stormBoost), 0, 0.95)) *
      (module.health / 100) *
      effects.solar *
      (state.tuning?.solarMultiplier ?? 1);
  }
  let baseloadGenKw = 0;
  for (const module of operational) {
    const spec = specOf(module.kind);
    if (spec.baseloadKw) {
      baseloadGenKw += spec.baseloadKw * (module.health / 100);
    }
  }
  const genKw = solarGenKw + baseloadGenKw;

  const loads: { module: OutpostModule; need: number; priority: number }[] = [];
  for (const module of operational) {
    const spec = specOf(module.kind);
    if (spec.powerKw <= 0) {
      module.powered = 1;
      continue;
    }
    const need = spec.powerKw + (module.kind === "habitat" ? heatingPerHabitat : 0);
    loads.push({ module, need, priority: spec.priority });
  }
  const demandKw = loads.reduce((sum, load) => sum + load.need, 0);

  const hasDistribution = operational.some((m) => m.kind === "distribution");
  const deliveryEfficiency = Math.min(0.99, 0.935 + (hasDistribution ? 0.05 : 0));
  let batteryKWh = clamp(state.resources.batteryKWh, 0, caps.batteryCapKWh);
  let chargeKw = 0;
  let dischargeKw = 0;
  let deliveredKw = 0;
  const availableGenKw = genKw * deliveryEfficiency;
  const batteryPowerLimit = Math.max(20, batteryModules.length * 45);

  if (availableGenKw >= demandKw) {
    deliveredKw = demandKw;
    const surplusKw = availableGenKw - demandKw;
    const roomKw = ((caps.batteryCapKWh - batteryKWh) / Math.max(dt, 0.01)) / 0.95;
    chargeKw = clamp(Math.min(surplusKw, roomKw, batteryPowerLimit), 0, batteryPowerLimit);
    batteryKWh = Math.min(caps.batteryCapKWh, batteryKWh + chargeKw * dt * 0.95);
  } else {
    const missingKw = demandKw - availableGenKw;
    dischargeKw = clamp(
      Math.min(missingKw / deliveryEfficiency, batteryPowerLimit),
      0,
      (batteryKWh / Math.max(dt, 0.01)) * 0.95,
    );
    deliveredKw = availableGenKw + dischargeKw * deliveryEfficiency;
    batteryKWh = Math.max(0, batteryKWh - (dischargeKw * dt) / 0.95);
  }
  state.resources.batteryKWh = batteryKWh;

  loads.sort((a, b) => a.priority - b.priority);
  let pool = deliveredKw;
  for (const load of loads) {
    const allocated = Math.min(load.need, pool);
    pool -= allocated;
    load.module.powered = clamp(allocated / Math.max(0.001, load.need), 0, 1);
  }
  const habitatPower =
    habitats.length > 0
      ? habitats.reduce((sum, m) => sum + m.powered, 0) / habitats.length
      : 0;

  // ── Water allocation: crew first, then electrolysis, then agriculture ──────
  let water = state.resources.waterL;
  let waterUsed = 0;
  const crewWaterNeed = state.crewCount * 3.5 * hoursPerDay;
  const crewWaterUsed = Math.min(water, crewWaterNeed);
  water -= crewWaterUsed;
  waterUsed += crewWaterUsed;
  const crewWaterShortfall = crewWaterNeed - crewWaterUsed;

  let oxygenProduced = 0;
  for (const module of operational) {
    if (module.kind !== "oxygen") continue;
    const spec = specOf(module.kind);
    const capacity =
      (spec.rates?.oxygenKgPerDay ?? 0) *
      module.powered *
      (module.health / 100) *
      hoursPerDay;
    const waterNeed = capacity * 1.2;
    const available = Math.min(water, waterNeed);
    const factor = waterNeed > 0 ? available / waterNeed : 0;
    water -= available;
    waterUsed += available;
    oxygenProduced += capacity * factor;
  }

  let agriWaterNeed = 0;
  for (const module of operational) {
    const spec = specOf(module.kind);
    if (!spec.rates?.waterUseLPerDay) continue;
    agriWaterNeed +=
      spec.rates.waterUseLPerDay * module.powered * (module.health / 100) * hoursPerDay;
  }
  const agriWaterUsed = Math.min(water, agriWaterNeed);
  water -= agriWaterUsed;
  waterUsed += agriWaterUsed;
  const agriWaterFactor = agriWaterNeed > 0 ? agriWaterUsed / agriWaterNeed : 1;

  let recycled = 0;
  let recyclerThroughput = 0;
  let recyclerFactor = 0;
  let recyclerCount = 0;
  for (const module of operational) {
    if (module.kind !== "recycler") continue;
    const spec = specOf(module.kind);
    recyclerThroughput += spec.rates?.recycleThroughputLPerDay ?? 0;
    recyclerFactor += module.powered * (module.health / 100);
    recyclerCount += 1;
  }
  if (recyclerCount > 0) {
    const efficiency = clamp(0.92 + effects.recycler + (state.tuning?.recycleBonus ?? 0), 0, 0.99);
    // Only wastewater streams are recoverable: electrolysis water leaves as oxygen
    // and vented hydrogen, so it must not be counted as recyclable.
    const recyclableWater = crewWaterUsed + agriWaterUsed;
    recycled =
      Math.min(recyclerThroughput, recyclableWater) *
      efficiency *
      (recyclerFactor / recyclerCount);
  }

  let extracted = 0;
  for (const module of operational) {
    if (module.kind !== "drill") continue;
    const spec = specOf(module.kind);
    extracted +=
      (spec.rates?.waterLPerDay ?? 0) *
      module.powered *
      (module.health / 100) *
      state.env.iceAccess *
      effects.extraction *
      hoursPerDay;
  }
  state.resources.waterL = clamp(water + recycled + extracted, 0, caps.waterCapL);

  // ── Oxygen, CO₂, food ─────────────────────────────────────────────────────
  state.resources.oxygenKg = clamp(
    state.resources.oxygenKg + oxygenProduced,
    0,
    caps.oxygenCapKg,
  );
  const oxygenNeed = state.crewCount * 0.84 * hoursPerDay;
  const oxygenUsed = Math.min(oxygenNeed, state.resources.oxygenKg);
  state.resources.oxygenKg -= oxygenUsed;
  const oxygenShortfall = oxygenNeed - oxygenUsed;

  const co2Produced = state.crewCount * 1.0 * hoursPerDay;
  let co2Scrubbed = 0;
  for (const module of operational) {
    if (module.kind !== "scrubber") continue;
    const spec = specOf(module.kind);
    co2Scrubbed +=
      (spec.rates?.scrubKgPerDay ?? 0) *
      module.powered *
      (module.health / 100) *
      hoursPerDay;
  }
  state.resources.co2Kg = clamp(state.resources.co2Kg + co2Produced - co2Scrubbed, 0, 800);
  const habitatCount = Math.max(1, habitats.length);
  const co2Ppm = 400 + (state.resources.co2Kg * 700) / habitatCount;

  let foodProduced = 0;
  let researchPerDay = 0;
  let regolithRate = 0;
  for (const module of operational) {
    const spec = specOf(module.kind);
    const healthFactor = module.health / 100;
    if (spec.rates?.foodKgPerDay) {
      foodProduced +=
        spec.rates.foodKgPerDay *
        module.powered *
        healthFactor *
        agriWaterFactor *
        effects.food *
        hoursPerDay;
    }
    if (spec.rates?.researchPerDay) {
      researchPerDay +=
        spec.rates.researchPerDay * module.powered * healthFactor;
    }
    if (spec.rates?.regolithKgPerDay && module.kind === "regolith") {
      regolithRate +=
        spec.rates.regolithKgPerDay *
        module.powered *
        healthFactor *
        effects.regolith;
    }
  }
  state.resources.foodKg = clamp(
    state.resources.foodKg + foodProduced,
    0,
    caps.foodCapKg,
  );
  const foodNeed = state.crewCount * 1.8 * hoursPerDay;
  const foodUsed = Math.min(foodNeed, state.resources.foodKg);
  state.resources.foodKg -= foodUsed;
  const foodShortfall = foodNeed - foodUsed;
  state.resources.regolithKg += regolithRate * hoursPerDay;

  state.research.points += researchPerDay * hoursPerDay;
  if (state.research.active) {
    const tech = TECHS.find((t) => t.id === state.research.active);
    state.research.progress = tech
      ? clamp(state.research.points / tech.cost, 0, 1)
      : 0;
  }

  // ── Thermal ───────────────────────────────────────────────────────────────
  if (state.env.stormHours > 0) {
    state.env.outsideTempC -= 0.35 * dt * state.env.stormIntensity;
  }
  if (habitats.length === 0) {
    state.env.habitatTempC +=
      (state.env.outsideTempC - state.env.habitatTempC) * 0.15 * dt;
  } else if (habitatPower > 0.55) {
    state.env.habitatTempC += (21 - state.env.habitatTempC) * 0.3 * dt;
  } else {
    state.env.habitatTempC +=
      (state.env.outsideTempC - state.env.habitatTempC) *
      0.055 *
      dt *
      (1 - habitatPower);
  }
  state.env.habitatTempC = clamp(state.env.habitatTempC, -80, 60);

  // ── Radiation ─────────────────────────────────────────────────────────────
  let shieldSum = 0;
  for (const module of operational) {
    shieldSum += specOf(module.kind).rates?.shielding ?? 0;
  }
  shieldSum += clamp(state.resources.regolithKg / 5000, 0, 0.12);
  shieldSum += effects.shield;
  const shieldFactor = clamp(shieldSum, 0, 0.85);
  const baseDosePerSol = state.planet === "lunar" ? 0.6 : 0.25;
  const doseRate =
    baseDosePerSol *
    (1 + 320 * state.env.spIntensity) *
    (1 - shieldFactor) *
    hoursPerDay;
  state.radiationDose += doseRate;

  // ── Crew health ───────────────────────────────────────────────────────────
  let healthDelta = 0.8;
  const hasMedical = operational.some((m) => m.kind === "medical");
  if (hasMedical) healthDelta += 1.2;
  if (oxygenNeed > 0) healthDelta -= 11 * (oxygenShortfall / oxygenNeed);
  if (crewWaterNeed > 0) healthDelta -= 7 * (crewWaterShortfall / crewWaterNeed);
  if (foodNeed > 0) healthDelta -= 5 * (foodShortfall / foodNeed);
  if (co2Ppm > 6000) healthDelta -= co2Ppm > 12000 ? 10 : 5;
  if (state.env.habitatTempC < 10 || state.env.habitatTempC > 32) healthDelta -= 3;
  if (state.radiationDose > 250) healthDelta -= 2;
  if (state.radiationDose > 500) healthDelta -= 2;
  const crewCapacity = operational
    .filter((m) => m.kind === "habitat")
    .reduce((sum, m) => sum + (specOf(m.kind).rates?.crewCapacity ?? 0), 0);
  const overcrowding = Math.max(0, state.crewCount - crewCapacity);
  if (overcrowding > 0) healthDelta -= 1.5 * overcrowding;
  if (state.env.spIntensity > 0.5 && !operational.some((m) => m.kind === "shelter")) {
    healthDelta -= 3;
  }
  healthDelta *= hoursPerDay * difficulty.health;
  state.crewHealth = clamp(state.crewHealth + healthDelta, 0, 100);

  // ── Equipment wear, failures and construction ─────────────────────────────
  const workshopOnline = operational.some((m) => m.kind === "workshop");
  for (const module of state.modules) {
    const spec = specOf(module.kind);
    if (module.buildProgress < 1) {
      const rate = (dt / Math.max(1, spec.buildHours)) * (workshopOnline ? 1.35 : 1);
      module.buildProgress = clamp(module.buildProgress + rate, 0, 1);
      if (module.buildProgress >= 1) {
        addEvent(
          state,
          `${spec.name} commissioned`,
          `${spec.name} completed construction and is now on the outpost bus.`,
          "construction",
        );
      }
      continue;
    }
    if (!module.enabled || module.health <= 0) continue;
    const dustWear = module.kind === "solar" ? 1 + module.dust * 2.5 + state.env.stormIntensity * 2 : 1;
    module.health = Math.max(
      0,
      module.health -
        spec.wearPerHour *
          dt *
          3 *
          effects.wear *
          difficulty.wear *
          dustWear,
    );
    if (module.kind === "solar") {
      module.dust = clamp(
        module.dust + (0.0006 + 0.0035 * state.env.stormIntensity) * dt,
        0,
        1,
      );
    }
    if (module.health <= 0) {
      module.enabled = false;
      pushAlert(
        state,
        `fail-${module.uid}`,
        "critical",
        `${spec.name} offline`,
        `${spec.name} has reached zero structural integrity and shut down. Repair it before dependent systems collapse.`,
        "Cumulative wear exceeded maintenance interval",
        spec.category,
        4,
      );
      continue;
    }
    const risk =
      spec.failureRate *
      dt *
      difficulty.failure *
      effects.failure *
      (module.health < 40 ? 2.2 : 1) *
      (module.kind === "solar" ? 1 + state.env.stormIntensity : 1);
    if (nextRandom(state) < risk) {
      module.enabled = false;
      module.health = Math.max(0, module.health - 18);
      pushAlert(
        state,
        `break-${module.uid}`,
        "critical",
        `Unplanned failure: ${spec.name}`,
        `${spec.name} tripped offline at ${Math.round(module.health)}% integrity. ${spec.education.failure}`,
        `Component wear at ${Math.round(module.health)}% integrity`,
        spec.category,
        3,
      );
    }
  }

  const solarDust = state.modules.filter((m) => m.kind === "solar");
  state.env.dust = solarDust.length
    ? solarDust.reduce((sum, m) => sum + m.dust, 0) / solarDust.length
    : 0;

  // ── Flow snapshot ─────────────────────────────────────────────────────────
  const totalWaterProduced = recycled + extracted;
  state.flows = {
    powerGenKw: genKw,
    powerDemandKw: demandKw,
    powerDeliveredKw: deliveredKw,
    deficitKw: Math.max(0, demandKw - deliveredKw),
    solarGenKw,
    batteryDeltaKw: chargeKw - dischargeKw,
    waterProducedLPerDay: (totalWaterProduced / dt) * 24,
    waterConsumedLPerDay: (waterUsed / dt) * 24,
    waterRecycledLPerDay: (recycled / dt) * 24,
    oxygenProducedKgPerDay: (oxygenProduced / dt) * 24,
    oxygenConsumedKgPerDay: (oxygenUsed / dt) * 24,
    foodProducedKgPerDay: (foodProduced / dt) * 24,
    foodConsumedKgPerDay: (foodUsed / dt) * 24,
    co2ProducedKgPerDay: (co2Produced / dt) * 24,
    co2ScrubbedKgPerDay: (co2Scrubbed / dt) * 24,
    co2Ppm,
    heatingKw: heatingNeed * habitatPower,
    shieldFactor,
    researchPerDay,
    massRateKgPerDay: regolithRate,
    powerMarginPct:
      ((genKw - demandKw) / Math.max(1, demandKw)) * 100,
    waterMarginPct:
      ((totalWaterProduced - waterUsed) / Math.max(1, waterUsed)) * 100,
    foodMarginPct:
      ((foodProduced - foodUsed) / Math.max(0.1, foodUsed)) * 100,
  };

  // ── Alerts ────────────────────────────────────────────────────────────────
  const batteryPct = (state.resources.batteryKWh / Math.max(1, caps.batteryCapKWh)) * 100;
  const waterPct = (state.resources.waterL / Math.max(1, caps.waterCapL)) * 100;
  const foodPct = (state.resources.foodKg / Math.max(1, caps.foodCapKg)) * 100;
  const oxygenPct = (state.resources.oxygenKg / Math.max(1, caps.oxygenCapKg)) * 100;

  if (batteryPct < 15) {
    pushAlert(
      state,
      "low-battery",
      batteryPct < 5 ? "critical" : "warning",
      "Battery reserve low",
      `Storage is at ${Math.round(batteryPct)}%. Generation is ${Math.round(genKw)} kW against ${Math.round(demandKw)} kW demand.`,
      "Night-time demand outpaces generation and storage",
      "Power",
    );
  }
  if (state.flows.deficitKw > 0.4) {
    pushAlert(
      state,
      "load-shed",
      state.flows.deficitKw > 4 ? "critical" : "warning",
      "Load shedding active",
      `${state.flows.deficitKw.toFixed(1)} kW of demand is unserved. Lowest-priority systems are being curtailed first.`,
      "Power demand exceeds generation and stored energy",
      "Power",
      8,
    );
  }
  if (waterPct < 20) {
    pushAlert(
      state,
      "low-water",
      waterPct < 8 ? "critical" : "warning",
      "Water reserve low",
      `Water is at ${Math.round(waterPct)}% of capacity. Recycling recovers ${Math.round(recycled)} L/sol.`,
      waterUsed > totalWaterProduced
        ? "Consumption exceeds recycling and extraction"
        : "Storage has not recovered from an earlier deficit",
      "Water",
    );
  }
  if (foodPct < 15) {
    pushAlert(
      state,
      "low-food",
      foodPct < 5 ? "critical" : "warning",
      "Food reserve low",
      `Stored food is at ${Math.round(foodPct)}%. Production is ${state.flows.foodProducedKgPerDay.toFixed(1)} kg/sol against ${state.flows.foodConsumedKgPerDay.toFixed(1)} kg/sol consumed.`,
      "Crop output below crew consumption",
      "Agriculture",
    );
  }
  if (oxygenPct < 25) {
    pushAlert(
      state,
      "low-o2",
      oxygenPct < 10 ? "critical" : "warning",
      "Oxygen reserve low",
      `Oxygen is at ${Math.round(oxygenPct)}% of capacity. Electrolysis is producing ${state.flows.oxygenProducedKgPerDay.toFixed(1)} kg/sol.`,
      "Electrolysis capacity or water supply is insufficient",
      "Life support",
    );
  }
  if (co2Ppm > 5000) {
    pushAlert(
      state,
      "high-co2",
      co2Ppm > 12000 ? "critical" : "warning",
      "Cabin CO₂ elevated",
      `CO₂ is at ${Math.round(co2Ppm)} ppm. Scrubbing is removing ${state.flows.co2ScrubbedKgPerDay.toFixed(2)} kg/sol of ${state.flows.co2ProducedKgPerDay.toFixed(2)} kg/sol produced.`,
      "Scrubber capacity is below crew production or power is limited",
      "Life support",
    );
  }
  if (overcrowding > 0) {
    pushAlert(
      state,
      "hab-capacity",
      "warning",
      "Habitat capacity exceeded",
      `${state.crewCount} crew are assigned but only ${crewCapacity} pressurised berths are online. Crowding is degrading crew health and sleep quality.`,
      "Crew count exceeds operational habitat capacity",
      "Habitation",
      24,
    );
  }
  if (state.crewHealth < 60) {
    pushAlert(
      state,
      "crew-health",
      state.crewHealth < 30 ? "critical" : "warning",
      "Crew health declining",
      `Crew health is ${Math.round(state.crewHealth)}%. Review oxygen, water, food, temperature and radiation together.`,
      "Multiple environmental stressors are compounding",
      "Crew",
    );
  }
  const lowHealth = state.modules.find((m) => m.health < 30 && m.health > 0);
  if (lowHealth) {
    pushAlert(
      state,
      `maintenance-${lowHealth.uid}`,
      "warning",
      `Maintenance required: ${specOf(lowHealth.kind).name}`,
      `${specOf(lowHealth.kind).name} is at ${Math.round(lowHealth.health)}% integrity. Repair before it fails completely.`,
      "Wear beyond planned maintenance interval",
      "Maintenance",
      24,
    );
  }

  evaluateObjectives(state);

  if (state.elapsedHours - state.lastSampleHour >= 12) recordSample(state);

  if (state.crewHealth <= 0 && state.status === "active") {
    state.status = "failed";
    state.outcome = `Crew health reached zero on Sol ${state.sol}. ${state.flows.oxygenConsumedKgPerDay > 0 && state.resources.oxygenKg <= 0.05 ? "Oxygen exhaustion was the terminal factor." : "Sustained life-support deficits were the terminal factor."}`;
    addEvent(state, "Mission failed", state.outcome, "milestone");
    pushAlert(
      state,
      "mission-failed",
      "critical",
      "Mission failed",
      state.outcome,
      "Compounding life-support deficits",
      "Mission",
      1,
    );
  } else if (state.sol >= state.durationSols && state.status === "active") {
    state.status = "complete";
    state.outcome = `All ${state.durationSols} sols completed with crew health at ${Math.round(state.crewHealth)}%.`;
    addEvent(state, "Mission complete", state.outcome, "milestone");
    pushAlert(
      state,
      "mission-complete",
      "info",
      "Mission complete",
      state.outcome,
      "Planned mission duration reached",
      "Mission",
      1,
    );
  }
}

/** Advance the mission by a number of hours using fixed 1-hour integration steps. */
export function advance(state: MissionState, hours: number) {
  let remaining = Math.min(hours, 24 * 30);
  let guard = 0;
  while (remaining > 0.0001 && guard < 800) {
    const dt = Math.min(1, remaining);
    tickOnce(state, dt);
    remaining -= dt;
    guard += 1;
    if (state.status !== "active") break;
  }
  return state;
}

// ── Construction helpers ─────────────────────────────────────────────────────

export function canPlace(
  state: MissionState,
  kind: ModuleKind,
  x: number,
  z: number,
): { valid: boolean; reason: string } {
  const spec = specOf(kind);
  if (Math.hypot(x, z) > 72) {
    return { valid: false, reason: "Outside the surveyed construction zone" };
  }
  for (const module of state.modules) {
    const other = specOf(module.kind);
    const separation =
      (Math.max(spec.footprint[0], spec.footprint[1]) +
        Math.max(other.footprint[0], other.footprint[1])) /
        2 +
      0.5;
    if (Math.hypot(module.x - x, module.z - z) < separation) {
      return { valid: false, reason: `Too close to ${other.name}` };
    }
  }
  const nearBase = Math.hypot(x, z) <= 20;
  const linked = state.modules.some(
    (m) =>
      m.buildProgress >= 1 && Math.hypot(m.x - x, m.z - z) <= 20,
  );
  if (!nearBase && !linked) {
    return { valid: false, reason: "No infrastructure link within 20 m" };
  }
  return { valid: true, reason: "Placement valid" };
}

export function findPlacement(
  state: MissionState,
  kind: ModuleKind,
): { x: number; z: number } {
  for (let radius = 12; radius <= 70; radius += 3) {
    for (let step = 0; step < 24; step += 1) {
      const angle = (step / 24) * Math.PI * 2 + radius * 0.12;
      const x = Math.round(Math.cos(angle) * radius);
      const z = Math.round(Math.sin(angle) * radius);
      if (canPlace(state, kind, x, z).valid) return { x, z };
    }
  }
  return { x: 0, z: 62 };
}

export function repairCostOf(module: OutpostModule): number {
  return Math.round(35 + specOf(module.kind).cost * 0.12);
}

export function cleanCostOf(): number {
  return 12;
}

export function scavengeValueOf(module: OutpostModule): number {
  return Math.round(module.buildCost * 0.3);
}

// ── Causal investigation ─────────────────────────────────────────────────────

export interface CausalStep {
  sol: number;
  hour: number;
  severity: Severity;
  title: string;
  detail: string;
  system: string;
}

export function buildCausalChain(state: MissionState): CausalStep[] {
  const alerts = state.alerts
    .filter((a) => a.severity !== "info")
    .map((a) => ({
      sol: a.sol,
      hour: a.hour,
      severity: a.severity,
      title: a.title,
      detail: `${a.detail} Cause: ${a.cause}.`,
      system: a.system,
    }));
  const relevantEvents = state.events
    .filter((e) => e.kind === "environment")
    .map((e) => ({
      sol: e.sol,
      hour: e.hour,
      severity: "info" as Severity,
      title: e.title,
      detail: e.detail,
      system: "Environment",
    }));
  return [...alerts, ...relevantEvents]
    .sort((a, b) => a.sol * 24 + a.hour - (b.sol * 24 + b.hour))
    .slice(-24);
}

export interface DependencyNode {
  id: string;
  label: string;
  status: "nominal" | "strained" | "critical";
  detail: string;
}

export function buildDependencyGraph(state: MissionState): {
  nodes: DependencyNode[];
  edges: [string, string][];
} {
  const f = state.flows;
  const batteryPct = state.resources.batteryKWh / Math.max(1, state.resources.batteryCapKWh);
  const waterPct = state.resources.waterL / Math.max(1, state.resources.waterCapL);
  const foodPct = state.resources.foodKg / Math.max(1, state.resources.foodCapKg);
  const oxygenPct = state.resources.oxygenKg / Math.max(1, state.resources.oxygenCapKg);

  const node = (
    id: string,
    label: string,
    value: number,
    detail: string,
  ): DependencyNode => ({
    id,
    label,
    status: value > 0.45 ? "nominal" : value > 0.2 ? "strained" : "critical",
    detail,
  });

  return {
    nodes: [
      node("power", "Power bus", f.deficitKw > 0.4 ? 0.1 : clamp(0.5 + batteryPct / 2, 0, 1), `${f.powerGenKw.toFixed(1)} kW generated · ${f.deficitKw.toFixed(1)} kW unserved`),
      node("water", "Water loop", waterPct, `${Math.round(state.resources.waterL)} L stored · ${Math.round(f.waterMarginPct)}% daily margin`),
      node("oxygen", "Oxygen", oxygenPct, `${state.resources.oxygenKg.toFixed(1)} kg stored · ${f.oxygenProducedKgPerDay.toFixed(2)} kg/sol produced`),
      node("co2", "CO₂ removal", f.co2Ppm < 4000 ? 0.9 : f.co2Ppm < 8000 ? 0.4 : 0.1, `${Math.round(f.co2Ppm)} ppm in cabin air`),
      node("thermal", "Thermal", clamp(1 - Math.abs(state.env.habitatTempC - 21) / 30, 0, 1), `${state.env.habitatTempC.toFixed(1)} °C habitat temperature`),
      node("food", "Food", foodPct, `${f.foodProducedKgPerDay.toFixed(1)} kg/sol produced · ${f.foodConsumedKgPerDay.toFixed(1)} kg/sol consumed`),
      node("radiation", "Radiation", clamp(1 - state.radiationDose / 400, 0, 1), `${Math.round(state.radiationDose)} mSv cumulative · ${Math.round(f.shieldFactor * 100)}% attenuation`),
      node("crew", "Crew", state.crewHealth / 100, `${Math.round(state.crewHealth)}% health · ${state.crewCount} crew`),
    ],
    edges: [
      ["power", "oxygen"],
      ["power", "co2"],
      ["power", "thermal"],
      ["power", "food"],
      ["water", "oxygen"],
      ["water", "food"],
      ["water", "crew"],
      ["oxygen", "crew"],
      ["co2", "crew"],
      ["thermal", "crew"],
      ["food", "crew"],
      ["radiation", "crew"],
      ["crew", "power"],
      ["crew", "water"],
    ],
  };
}

// ── Mission evaluation ───────────────────────────────────────────────────────

export interface EvaluationScore {
  id: string;
  label: string;
  value: number;
  weight: number;
  detail: string;
}

export interface Evaluation {
  overall: number;
  grade: string;
  outcome: "success" | "partial" | "failed";
  scores: EvaluationScore[];
  recommendations: string[];
  highlights: string[];
  durationSols: number;
  crewHealth: number;
  dose: number;
}

export function evaluateMission(state: MissionState): Evaluation {
  const samples = state.history;
  const minBattery = samples.length ? Math.min(...samples.map((s) => s.batteryPct)) : 100;
  const avgBattery = samples.length
    ? samples.reduce((a, s) => a + s.batteryPct, 0) / samples.length
    : 100;
  const metFraction =
    state.objectives.filter((o) => o.met).length / Math.max(1, state.objectives.length);
  const powerCoverage = samples.length
    ? samples.filter((s) => s.powerGenKw + 4 >= s.powerDemandKw).length / samples.length
    : 0.5;
  const lifeSupport = samples.length
    ? samples.filter((s) => s.oxygenKg > 0.2 && s.co2Ppm < 8000).length / samples.length
    : 0.5;
  const waterStability = samples.length
    ? clamp(waterTrend(state) / 20 + 0.6, 0, 1)
    : 0.5;
  const foodRatio = (() => {
    const prod = samples.reduce((a, s) => a + s.foodProduced, 0);
    const cons = samples.reduce((a, s) => a + s.foodConsumed, 0);
    return cons > 0 ? clamp(prod / cons, 0, 1.2) : 0.5;
  })();
  const avgHealth = state.modules.length
    ? state.modules.reduce((a, m) => a + m.health, 0) / state.modules.length
    : 0;
  const safety = clamp(
    state.crewHealth * 0.72 + clamp(1 - state.radiationDose / 450, 0, 1) * 28,
    0,
    100,
  );
  const power = clamp(
    (powerCoverage * 55 + (avgBattery / 100) * 25 + (minBattery / 100) * 20),
    0,
    100,
  );
  const water = clamp(waterStability * 70 + (state.resources.waterL / Math.max(1, state.resources.waterCapL)) * 30, 0, 100);
  const food = clamp(foodRatio * 85 + 10, 0, 100);
  const radiation = clamp(1 - state.radiationDose / 400, 0, 1) * 100;
  const reliability = clamp(avgHealth * 0.85 - state.repairs * 0.6 + 12, 0, 100);
  const objectivesScore = metFraction * 100;
  const overall = Math.round(
    safety * 0.18 +
      lifeSupport * 16 +
      power * 0.14 +
      water * 0.12 +
      food * 0.12 +
      radiation * 0.08 +
      reliability * 0.1 +
      objectivesScore * 0.1,
  );

  const scores: EvaluationScore[] = [
    { id: "safety", label: "Crew safety", value: Math.round(safety), weight: 18, detail: `Final health ${Math.round(state.crewHealth)}%, dose ${Math.round(state.radiationDose)} mSv.` },
    { id: "life", label: "Life-support stability", value: Math.round(lifeSupport * 100), weight: 16, detail: `${Math.round(lifeSupport * 100)}% of logged samples had oxygen and CO₂ in safe bands.` },
    { id: "power", label: "Energy sustainability", value: Math.round(power), weight: 14, detail: `Battery averaged ${Math.round(avgBattery)}%, minimum ${Math.round(minBattery)}%.` },
    { id: "water", label: "Water sustainability", value: Math.round(water), weight: 12, detail: `Water trend ${Math.round(waterTrend(state))} L per sol across the logged window.` },
    { id: "food", label: "Food independence", value: Math.round(food), weight: 12, detail: `${Math.round(foodRatio * 100)}% of consumed food was produced locally.` },
    { id: "radiation", label: "Radiation protection", value: Math.round(radiation), weight: 8, detail: `${Math.round(state.flows.shieldFactor * 100)}% attenuation, ${Math.round(state.radiationDose)} mSv cumulative.` },
    { id: "reliability", label: "Equipment reliability", value: Math.round(reliability), weight: 10, detail: `Average module integrity ${Math.round(avgHealth)}%, ${state.repairs} repairs logged.` },
    { id: "objectives", label: "Mission objectives", value: Math.round(objectivesScore), weight: 10, detail: `${state.objectives.filter((o) => o.met).length} of ${state.objectives.length} objectives met.` },
  ];

  const recommendations: string[] = [];
  if (power < 70) recommendations.push("Increase generation margin or storage. Arrays should cover night-time demand with the battery above 30% at dusk.");
  if (water < 70) recommendations.push("Close the water loop: add recycling throughput or ice extraction so production keeps pace with crew and crop demand.");
  if (food < 70) recommendations.push("Add agricultural capacity or reduce crop water stress; stored food alone cannot deliver independence.");
  if (safety < 70) recommendations.push("Protect the crew: reduce dose through shielding and shelter, and keep oxygen, temperature and CO₂ inside safe bands.");
  if (reliability < 70) recommendations.push("Schedule maintenance earlier and add redundancy for critical modules. A failed oxygen plant is a crew emergency.");
  if (objectivesScore < 80) recommendations.push("Review the mission objectives before the next run and size each subsystem against its target, not just its current load.");

  const highlights: string[] = [];
  if (metFraction >= 0.75) highlights.push(`Met ${state.objectives.filter((o) => o.met).length} of ${state.objectives.length} objectives.`);
  if (minBattery > 25) highlights.push(`Battery never dropped below ${Math.round(minBattery)}%.`);
  if (foodRatio >= 1) highlights.push("Food production met or exceeded consumption across the mission.");
  if (state.research.unlocked.length > 0) highlights.push(`Unlocked ${state.research.unlocked.length} technologies.`);
  if (state.radiationDose < 200) highlights.push(`Cumulative dose kept to ${Math.round(state.radiationDose)} mSv.`);
  if (highlights.length === 0) highlights.push("The mission produced a complete engineering record — use it to find the weakest subsystem.");

  const grade =
    overall >= 85
      ? "Outstanding"
      : overall >= 70
        ? "Strong"
        : overall >= 55
          ? "Functional"
          : overall >= 40
            ? "Marginal"
            : "Critical";

  return {
    overall,
    grade,
    outcome:
      state.status === "complete" ? (metFraction >= 0.5 ? "success" : "partial") : "failed",
    scores,
    recommendations: recommendations.slice(0, 4),
    highlights,
    durationSols: state.sol,
    crewHealth: state.crewHealth,
    dose: state.radiationDose,
  };
}

function waterTrend(state: MissionState): number {
  const samples = state.history;
  if (samples.length < 2) return 0;
  const first = samples[Math.max(0, samples.length - 32)];
  const last = samples[samples.length - 1];
  const sols = Math.max(1, last.sol - first.sol);
  return (last.waterL - first.waterL) / sols;
}

// ── What-if / digital twin ────────────────────────────────────────────────────

export interface WhatIfModifiers {
  crewDelta: number;
  solarMultiplier: number;
  recyclingBonus: number;
  extraGreenhouse: number;
  horizonSols: number;
}

export interface WhatIfMetrics {
  outcome: "stable" | "marginal" | "failure";
  sols: number;
  finalHealth: number;
  minBatteryPct: number;
  avgPowerMarginPct: number;
  finalWaterPct: number;
  finalFoodPct: number;
  foodMarginPct: number;
  waterMarginPct: number;
  dose: number;
}

export interface WhatIfResult {
  baseline: WhatIfMetrics;
  modified: WhatIfMetrics;
  horizonSols: number;
  narrative: string[];
}

function metricsOf(state: MissionState, horizon: number): WhatIfMetrics {
  const samples = state.history.slice(-400);
  const minBatteryPct = samples.length
    ? Math.min(...samples.map((s) => s.batteryPct))
    : 0;
  const avgPowerMarginPct = samples.length
    ? samples.reduce(
        (a, s) => a + ((s.powerGenKw - s.powerDemandKw) / Math.max(1, s.powerDemandKw)) * 100,
        0,
      ) / samples.length
    : 0;
  const finalWaterPct =
    (state.resources.waterL / Math.max(1, state.resources.waterCapL)) * 100;
  const finalFoodPct =
    (state.resources.foodKg / Math.max(1, state.resources.foodCapKg)) * 100;
  return {
    outcome:
      state.status === "failed"
        ? "failure"
        : finalWaterPct < 15 || finalFoodPct < 15
          ? "marginal"
          : "stable",
    sols: state.sol,
    finalHealth: state.crewHealth,
    minBatteryPct,
    avgPowerMarginPct,
    finalWaterPct,
    finalFoodPct,
    foodMarginPct: state.flows.foodMarginPct,
    waterMarginPct: state.flows.waterMarginPct,
    dose: state.radiationDose,
  };
}

export function runWhatIf(
  source: MissionState,
  modifiers: WhatIfModifiers,
): WhatIfResult {
  const horizon = clamp(Math.round(modifiers.horizonSols), 5, 200);
  const targetSol = source.sol + horizon;
  const baseline = structuredClone(source) as MissionState;
  const modified = structuredClone(source) as MissionState;

  for (const state of [baseline, modified]) {
    state.alerts = [];
    state.events = state.events.slice(0, 4);
    state.alertCooldowns = {};
    state.history = state.history.slice(-40);
    state.status = "active";
    state.outcome = null;
  }

  modified.crewCount = clamp(modified.crewCount + modifiers.crewDelta, 1, 12);
  modified.tuning = {
    solarMultiplier: modifiers.solarMultiplier,
    recycleBonus: modifiers.recyclingBonus,
    stormBoost: modifiers.solarMultiplier < 0.8 ? 0.15 : 0,
  };
  for (let i = 0; i < modifiers.extraGreenhouse; i += 1) {
    const position = findPlacement(modified, "greenhouse");
    const spec = specOf("greenhouse");
    modified.modules.push({
      uid: `whatif-greenhouse-${i}`,
      kind: "greenhouse",
      x: position.x,
      z: position.z,
      rotation: 0,
      health: 100,
      enabled: true,
      buildProgress: 1,
      dust: 0,
      lastMaintenanceSol: modified.sol,
      powered: 1,
      connected: true,
      buildCost: spec.cost,
      buildMassKg: spec.massKg,
    });
  }
  recomputeConnections(modified);

  for (const state of [baseline, modified]) {
    let guard = 0;
    while (state.sol < targetSol && state.status === "active" && guard < horizon * 24 + 24) {
      advance(state, 1);
      guard += 1;
    }
  }

  const baseMetrics = metricsOf(baseline, horizon);
  const modMetrics = metricsOf(modified, horizon);
  const narrative: string[] = [];
  narrative.push(
    `Crew ${source.crewCount} → ${modified.crewCount}. Food demand changes from ${(source.crewCount * 1.8).toFixed(1)} to ${(modified.crewCount * 1.8).toFixed(1)} kg/sol.`,
  );
  narrative.push(
    `Solar generation scaled to ${Math.round(modifiers.solarMultiplier * 100)}%. The simulated power margin moves from ${baseMetrics.avgPowerMarginPct.toFixed(0)}% to ${modMetrics.avgPowerMarginPct.toFixed(0)}%.`,
  );
  if (modifiers.recyclingBonus > 0) {
    narrative.push(
      `Water recovery improved by ${Math.round(modifiers.recyclingBonus * 100)} percentage points. Final water reserve: ${baseMetrics.finalWaterPct.toFixed(0)}% → ${modMetrics.finalWaterPct.toFixed(0)}%.`,
    );
  }
  if (modifiers.extraGreenhouse > 0) {
    narrative.push(
      `Added ${modifiers.extraGreenhouse} greenhouse${modifiers.extraGreenhouse > 1 ? "s" : ""}. Food margin changes from ${baseMetrics.foodMarginPct.toFixed(0)}% to ${modMetrics.foodMarginPct.toFixed(0)}%.`,
    );
  }
  narrative.push(
    modMetrics.outcome === "failure"
      ? `The modified design fails at Sol ${modMetrics.sols}. Nothing from this experiment is written back to the live mission.`
      : `The modified design is ${modMetrics.outcome} at Sol ${modMetrics.sols}. Experimental changes are not written back to the live mission.`,
  );

  return {
    baseline: baseMetrics,
    modified: modMetrics,
    horizonSols: horizon,
    narrative,
  };
}

export { round };
