import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { SCENARIOS } from "../sim/scenarios";

const planetValidator = v.union(v.literal("lunar"), v.literal("mars"));
const statusValidator = v.union(
  v.literal("draft"),
  v.literal("active"),
  v.literal("archived"),
);

const missionFields = {
  title: v.string(),
  codename: v.string(),
  planet: planetValidator,
  site: v.string(),
  summary: v.string(),
  briefing: v.string(),
  focus: v.string(),
  difficulty: v.string(),
  status: statusValidator,
  scenarioId: v.string(),
  durationSols: v.number(),
  crew: v.number(),
  objectives: v.array(v.string()),
};

async function requireUserId(ctx: QueryCtx | MutationCtx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) {
    throw new Error("Sign in to manage the team mission catalogue.");
  }
  return userId;
}

async function requireEditor(ctx: QueryCtx | MutationCtx) {
  const userId = await requireUserId(ctx);
  const user = await ctx.db.get(userId);
  if (!user || user.isAnonymous) {
    throw new Error("Sign in with an email account to change the shared catalogue.");
  }
  return userId;
}

function slugify(value: string) {
  const base = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || `mission-${Date.now().toString(36)}`;
}

function seedRecord(scenario: (typeof SCENARIOS)[number], index: number) {
  const now = Date.now();
  return {
    slug: scenario.id,
    title: scenario.name,
    codename: scenario.codename,
    planet: scenario.planet,
    site: scenario.site,
    summary: scenario.tagline,
    briefing: scenario.briefing,
    focus: scenario.challenges.slice(0, 2).join(" · "),
    difficulty: scenario.difficulty,
    status: "active" as const,
    scenarioId: scenario.id,
    durationSols: scenario.durationSols,
    crew: scenario.crew,
    objectives: scenario.objectives.map(
      (objective) => `${objective.label} — ${objective.detail}`,
    ),
    order: index,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Populates the catalogue the first time a signed-in teammate opens it. Every
 * record maps to one of the simulation templates, so admin edits never fork the
 * engineering engine.
 */
export const seedIfEmpty = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const marker = await ctx.db
      .query("catalogueMeta")
      .withIndex("by_key", (q) => q.eq("key", "missions"))
      .unique();
    if (marker) return { seeded: 0 };

    const existing = await ctx.db.query("missions").take(1);
    if (existing.length === 0) {
      for (const [index, scenario] of SCENARIOS.entries()) {
        await ctx.db.insert("missions", {
          ...seedRecord(scenario, index),
          createdBy: userId,
        });
      }
    }
    await ctx.db.insert("catalogueMeta", {
      key: "missions",
      seededAt: Date.now(),
    });
    return { seeded: existing.length === 0 ? SCENARIOS.length : 0 };
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireUserId(ctx);
    const records = await ctx.db.query("missions").collect();
    return records.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
  },
});

export const listPublished = query({
  args: {},
  handler: async (ctx) => {
    await requireUserId(ctx);
    const records = await ctx.db
      .query("missions")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .collect();
    return records.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
  },
});

export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    await requireUserId(ctx);
    return await ctx.db
      .query("missions")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();
  },
});

export const create = mutation({
  args: {
    ...missionFields,
    order: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await requireEditor(ctx);
    let slug = slugify(args.title);
    let suffix = 2;
    while (
      await ctx.db
        .query("missions")
        .withIndex("by_slug", (q) => q.eq("slug", slug))
        .unique()
    ) {
      slug = `${slugify(args.title)}-${suffix}`;
      suffix += 1;
    }

    const all = await ctx.db.query("missions").collect();
    const now = Date.now();
    const id = await ctx.db.insert("missions", {
      ...args,
      slug,
      order: args.order ?? all.length,
      createdBy: userId,
      createdAt: now,
      updatedAt: now,
    });
    return { id, slug };
  },
});

export const update = mutation({
  args: {
    id: v.id("missions"),
    ...missionFields,
  },
  handler: async (ctx, { id, ...fields }) => {
    await requireEditor(ctx);
    const record = await ctx.db.get(id);
    if (!record) throw new Error("That mission no longer exists.");
    await ctx.db.patch(id, { ...fields, updatedAt: Date.now() });
    return record.slug;
  },
});

export const setStatus = mutation({
  args: {
    id: v.id("missions"),
    status: statusValidator,
  },
  handler: async (ctx, { id, status }) => {
    await requireEditor(ctx);
    const record = await ctx.db.get(id);
    if (!record) throw new Error("That mission no longer exists.");
    await ctx.db.patch(id, { status, updatedAt: Date.now() });
    return record.slug;
  },
});

export const remove = mutation({
  args: { id: v.id("missions") },
  handler: async (ctx, { id }) => {
    await requireEditor(ctx);
    await ctx.db.delete(id);
    return { removed: true };
  },
});
