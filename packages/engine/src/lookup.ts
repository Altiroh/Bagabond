import type { Content, ItemDef, SkillDef, ClassDef, EnemyDef, EventDef, RecipeDef } from "@bagabond/content";

function find<T extends { id: string }>(arr: T[], id: string, kind: string): T {
  const x = arr.find((e) => e.id === id);
  if (!x) throw new Error(`${kind} inconnu : ${id}`);
  return x;
}

export const itemDef = (c: Content, id: string): ItemDef => find(c.items, id, "Objet");
export const skillDef = (c: Content, id: string): SkillDef => find(c.skills, id, "Compétence");
export const classDef = (c: Content, id: string): ClassDef => find(c.classes, id, "Classe");
export const enemyDef = (c: Content, id: string): EnemyDef => find(c.enemies, id, "Ennemi");
export const eventDef = (c: Content, id: string): EventDef => find(c.events, id, "Événement");
export const recipeDef = (c: Content, id: string): RecipeDef => find(c.recipes, id, "Recette");
