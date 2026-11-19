export interface Tech {
  id: string;
  name: string;
  area: string;
  cost: number;
  requires: string[];
  summary: string;
  benefit: string;
  science: string;
}

/**
 * Research is applied fleet-wide as a retrofit package. This keeps the model
 * honest: a technology is not a free stat boost, it is a change to the
 * engineering parameters of every relevant module.
 */
export const TECHS: Tech[] = [
  {
    id: "pv-efficiency",
    name: "High-efficiency photovoltaics",
    area: "Power",
    cost: 16,
    requires: [],
    summary: "Multi-junction cells raise array conversion efficiency from 22% to 25%.",
    benefit: "+14% solar generation on every array.",
    science: "Multi-junction cells stack semiconductors tuned to different wavelengths, reducing thermalisation losses.",
  },
  {
    id: "storage-density",
    name: "Dense solid-state storage",
    area: "Power",
    cost: 20,
    requires: ["pv-efficiency"],
    summary: "Higher energy density cells and better thermal management.",
    benefit: "+30% usable battery capacity.",
    science: "Solid electrolytes raise energy density and reduce thermal runaway risk, but need careful charge control.",
  },
  {
    id: "water-loop",
    name: "Closed-loop water polishing",
    area: "Water",
    cost: 18,
    requires: [],
    summary: "Improved catalytic oxidation and membrane life in the recycler.",
    benefit: "+4 percentage points of water recovery (92% → 96%).",
    science: "Trace organic contaminants foul membranes; advanced oxidation breaks them down before they accumulate.",
  },
  {
    id: "crop-yield",
    name: "Optimised crop lighting",
    area: "Agriculture",
    cost: 22,
    requires: ["water-loop"],
    summary: "Tuned LED spectra and photoperiod scheduling for edible biomass.",
    benefit: "+18% greenhouse and hydroponic food output.",
    science: "Red and blue wavelengths drive photosynthesis most efficiently; excess green light becomes heat.",
  },
  {
    id: "insulation",
    name: "Aerogel thermal blankets",
    area: "Habitation",
    cost: 20,
    requires: [],
    summary: "Silica aerogel insulation reduces habitat heating demand.",
    benefit: "−22% heating power and slower thermal drift during brownouts.",
    science: "Aerogels are >95% air, suppressing conduction and convection with very low mass.",
  },
  {
    id: "regolith-shielding",
    name: "Sintered regolith shielding",
    area: "Habitation",
    cost: 26,
    requires: ["insulation"],
    summary: "Process local regolith into structural shielding panels.",
    benefit: "+0.12 radiation attenuation when a regolith processor is online.",
    science: "Areal mass density matters more than material: 10 cm of sintered regolith is a strong shield.",
  },
  {
    id: "autonomous-maint",
    name: "Autonomous maintenance",
    area: "Reliability",
    cost: 30,
    requires: ["storage-density"],
    summary: "Robotic inspection and predictive maintenance across the outpost.",
    benefit: "−25% equipment wear and fewer unplanned failures.",
    science: "Vibration and thermal signatures predict bearing and pump failures before they happen.",
  },
  {
    id: "isru-extraction",
    name: "ISRU extraction",
    area: "Resources",
    cost: 28,
    requires: ["regolith-shielding"],
    summary: "Improved drill head design and regolith beneficiation.",
    benefit: "+30% ice extraction and +20% regolith output.",
    science: "In-situ resource utilisation replaces launch mass with local energy and machinery.",
  },
  {
    id: "rad-materials",
    name: "Hydrogen-rich shielding",
    area: "Habitation",
    cost: 32,
    requires: ["regolith-shielding"],
    summary: "Polyethylene and water-wall composites for crew spaces.",
    benefit: "+0.08 radiation attenuation across the outpost.",
    science: "Hydrogen nuclei are effective at slowing high-energy particles through many small collisions.",
  },
];

export interface ResearchEffects {
  solar: number;
  battery: number;
  recycler: number;
  food: number;
  heating: number;
  shield: number;
  wear: number;
  extraction: number;
  regolith: number;
  failure: number;
}

export function researchEffects(unlocked: string[]): ResearchEffects {
  const has = (id: string) => unlocked.includes(id);
  return {
    solar: has("pv-efficiency") ? 1.14 : 1,
    battery: has("storage-density") ? 1.3 : 1,
    recycler: has("water-loop") ? 0.04 : 0,
    food: has("crop-yield") ? 1.18 : 1,
    heating: has("insulation") ? 0.78 : 1,
    shield: (has("regolith-shielding") ? 0.12 : 0) + (has("rad-materials") ? 0.08 : 0),
    wear: has("autonomous-maint") ? 0.75 : 1,
    extraction: has("isru-extraction") ? 1.3 : 1,
    regolith: has("isru-extraction") ? 1.2 : 1,
    failure: has("autonomous-maint") ? 0.75 : 1,
  };
}

export function techById(id: string): Tech | undefined {
  return TECHS.find((t) => t.id === id);
}
