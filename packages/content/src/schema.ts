import { z } from "zod";

/**
 * Schémas du contenu de Bagabond.
 * TOUT le contenu jouable (classes, objets, compétences, ennemis, recettes, événements,
 * règles de run) est décrit ici et vit dans packages/content/data/*.json.
 * Le moteur ne contient aucune donnée de jeu en dur.
 */

export const Id = z.string().regex(/^[a-z0-9_]+$/, "id en snake_case (a-z, 0-9, _)");

export const Rarity = z.enum(["common", "rare", "epic", "legendary"]);
export type Rarity = z.infer<typeof Rarity>;

/** Effet élémentaire produit par un déclencheur. */
export const Effect = z.discriminatedUnion("type", [
  z.object({ type: z.literal("damage"), amount: z.number().int().min(0), accuracy: z.number().min(0).max(1).optional() }),
  z.object({ type: z.literal("heal"), amount: z.number().int().min(0) }),
  z.object({ type: z.literal("block"), amount: z.number().int().min(0) }),
  z.object({ type: z.literal("poison"), stacks: z.number().int().min(0) }),
  z.object({ type: z.literal("thorns"), amount: z.number().int().min(0) }),
]);
export type Effect = z.infer<typeof Effect>;

/** Quand des effets se déclenchent pendant un combat. */
export const Trigger = z.discriminatedUnion("on", [
  z.object({ on: z.literal("battleStart"), effects: z.array(Effect).min(1) }),
  z.object({ on: z.literal("cooldown"), cooldown: z.number().positive(), effects: z.array(Effect).min(1) }),
  z.object({
    on: z.literal("hpBelow"),
    threshold: z.number().gt(0).lt(1),
    effects: z.array(Effect).min(1),
  }),
]);
export type Trigger = z.infer<typeof Trigger>;

/** Bonus accordé à un objet quand un objet portant `withTag` lui est adjacent dans le sac. */
export const Synergy = z.object({
  withTag: z.string(),
  damageBonus: z.number().int().optional(),
  cooldownReduction: z.number().min(0).max(0.9).optional(),
  description: z.string().optional(),
});
export type Synergy = z.infer<typeof Synergy>;

export const Cell = z.tuple([z.number().int().min(0), z.number().int().min(0)]);

export const ArtSpec = z.object({
  prompt: z.string().optional(),
  image: z.string().optional(),
});

export const ItemDef = z.object({
  id: Id,
  name: z.string().min(1),
  description: z.string().default(""),
  icon: z.string().default("❔"),
  rarity: Rarity,
  price: z.number().int().min(0),
  /** Cases occupées, relatives à (0,0). */
  shape: z.array(Cell).min(1),
  tags: z.array(z.string()).default([]),
  /** Si défini, seules ces classes voient l'objet en boutique. */
  classes: z.array(Id).optional(),
  /** Absent de la boutique (ex. : résultat de recette). */
  shopExcluded: z.boolean().default(false),
  triggers: z.array(Trigger).default([]),
  synergies: z.array(Synergy).default([]),
  art: ArtSpec.optional(),
});
export type ItemDef = z.infer<typeof ItemDef>;

export const SkillDef = z.object({
  id: Id,
  name: z.string().min(1),
  description: z.string().default(""),
  icon: z.string().default("✨"),
  triggers: z.array(Trigger).min(1),
});
export type SkillDef = z.infer<typeof SkillDef>;

export const ClassDef = z.object({
  id: Id,
  name: z.string().min(1),
  description: z.string().default(""),
  icon: z.string().default("🧍"),
  baseHp: z.number().int().positive(),
  startingGold: z.number().int().min(0),
  backpack: z.object({ width: z.number().int().min(1).max(12), height: z.number().int().min(1).max(12) }),
  startingItems: z.array(Id).default([]),
  skills: z.array(Id).default([]),
  art: ArtSpec.optional(),
});
export type ClassDef = z.infer<typeof ClassDef>;

export const EnemyDef = z.object({
  id: Id,
  name: z.string().min(1),
  description: z.string().default(""),
  icon: z.string().default("👾"),
  tier: z.number().int().min(1),
  boss: z.boolean().default(false),
  hp: z.number().int().positive(),
  items: z.array(Id).default([]),
  skills: z.array(Id).default([]),
  goldReward: z.number().int().min(0).default(0),
  art: ArtSpec.optional(),
});
export type EnemyDef = z.infer<typeof EnemyDef>;

export const RecipeDef = z.object({
  id: Id,
  inputs: z.array(Id).min(2),
  output: Id,
  /** Les ingrédients doivent-ils être adjacents dans le sac ? */
  requiresAdjacency: z.boolean().default(false),
});
export type RecipeDef = z.infer<typeof RecipeDef>;

export const Outcome = z.discriminatedUnion("type", [
  z.object({ type: z.literal("gold"), amount: z.number().int() }),
  z.object({ type: z.literal("maxHp"), amount: z.number().int() }),
  z.object({ type: z.literal("item"), itemId: Id }),
  z.object({ type: z.literal("lives"), amount: z.number().int() }),
]);
export type Outcome = z.infer<typeof Outcome>;

export const EventDef = z.object({
  id: Id,
  title: z.string().min(1),
  text: z.string().default(""),
  icon: z.string().default("📜"),
  choices: z
    .array(z.object({ label: z.string().min(1), outcomes: z.array(Outcome).default([]) }))
    .min(1),
});
export type EventDef = z.infer<typeof EventDef>;

export const RunConfig = z.object({
  lives: z.number().int().min(1),
  rounds: z.array(
    z.object({
      enemyTier: z.number().int().min(1),
      boss: z.boolean().default(false),
      event: z.boolean().default(false),
    }),
  ).min(1),
  goldPerRound: z.number().int().min(0),
  winGoldBonus: z.number().int().min(0),
  shopSize: z.number().int().min(1),
  rerollCost: z.number().int().min(0),
  sellRatio: z.number().min(0).max(1),
  /** Poids de rareté par manche (index = manche, on prend le dernier si dépassé). */
  rarityWeights: z.array(z.record(Rarity, z.number().min(0))).min(1),
  combat: z.object({
    tickMs: z.number().int().positive(),
    maxDurationS: z.number().positive(),
    fatigueStartS: z.number().positive(),
    fatigueDamagePerS: z.number().int().min(0),
    poisonTickS: z.number().positive(),
  }),
});
export type RunConfig = z.infer<typeof RunConfig>;

export const ContentSchema = z.object({
  version: z.string(),
  run: RunConfig,
  classes: z.array(ClassDef),
  items: z.array(ItemDef),
  skills: z.array(SkillDef),
  enemies: z.array(EnemyDef),
  recipes: z.array(RecipeDef),
  events: z.array(EventDef),
});
export type Content = z.infer<typeof ContentSchema>;
export type ContentInput = z.input<typeof ContentSchema>;

export const COLLECTIONS = ["classes", "items", "skills", "enemies", "recipes", "events"] as const;
export type CollectionName = (typeof COLLECTIONS)[number];

export const collectionSchemas = {
  classes: ClassDef,
  items: ItemDef,
  skills: SkillDef,
  enemies: EnemyDef,
  recipes: RecipeDef,
  events: EventDef,
} as const;
