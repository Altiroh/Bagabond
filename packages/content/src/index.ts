import run from "../data/run.json";
import classes from "../data/classes.json";
import items from "../data/items.json";
import skills from "../data/skills.json";
import enemies from "../data/enemies.json";
import recipes from "../data/recipes.json";
import events from "../data/events.json";
import { ContentSchema, type Content, type ContentInput } from "./schema.ts";

export * from "./schema.ts";
export * from "./validate.ts";

/** Contenu brut tel qu'il est stocké dans les fichiers JSON. */
export const rawContent: ContentInput = {
  version: "0.1.0",
  run,
  classes,
  items,
  skills,
  enemies,
  recipes,
  events,
} as ContentInput;

/** Contenu de base validé (lève une erreur si les données sont invalides). */
export function loadBaseContent(): Content {
  return ContentSchema.parse(rawContent);
}
