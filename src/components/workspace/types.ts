import type { Id } from "@/convex/_generated/dataModel";

export type MissionPlanet = "lunar" | "mars";
export type MissionStatus = "draft" | "active" | "archived";

export interface MissionSummary {
  _id: Id<"missions">;
  slug: string;
  title: string;
  codename: string;
  planet: MissionPlanet;
  site: string;
  summary: string;
  briefing: string;
  focus: string;
  difficulty: string;
  status: MissionStatus;
  scenarioId: string;
  durationSols: number;
  crew: number;
  objectives: string[];
  order: number;
  createdAt: number;
  updatedAt: number;
}
