import type { RunConfig, Trigger } from "@bagabond/content";
import type { CombatantSpec, CombatSource } from "../src/index.ts";

export const testCombatConfig: RunConfig["combat"] = {
  tickMs: 100,
  maxDurationS: 60,
  fatigueStartS: 20,
  fatigueDamagePerS: 1,
  poisonTickS: 1,
};

export function source(id: string, triggers: Trigger[], extra: Partial<CombatSource> = {}): CombatSource {
  return { id, name: id, icon: "x", kind: "item", refId: id, tags: [], triggers, damageBonus: 0, cooldownMultiplier: 1, ...extra };
}

export function fighter(name: string, maxHp: number, sources: CombatSource[]): CombatantSpec {
  return { name, icon: "x", maxHp, sources };
}

/** Un combattant qui ne fait rien. */
export const dummy = (hp = 100) => fighter("dummy", hp, []);
