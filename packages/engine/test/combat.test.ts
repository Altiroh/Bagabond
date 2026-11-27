import { describe, expect, it } from "vitest";
import { loadBaseContent } from "@bagabond/content";
import { buildBackpackCombatant, buildEnemyCombatant, simulateCombat } from "../src/index.ts";
import { dummy, fighter, source, testCombatConfig as cfg } from "./helpers.ts";

const hitter = (amount: number, cooldown = 1, extra = {}) =>
  source("hit", [{ on: "cooldown", cooldown, effects: [{ type: "damage", amount }] }], extra);

describe("combat", () => {
  it("est déterministe", () => {
    const c = loadBaseContent();
    const a = buildEnemyCombatant(c, "goblin");
    const b = buildEnemyCombatant(c, "bandit");
    expect(simulateCombat(c.run.combat, a, b, 99)).toEqual(simulateCombat(c.run.combat, a, b, 99));
  });

  it("applique les dégâts au rythme du temps de recharge", () => {
    const r = simulateCombat(cfg, fighter("A", 100, [hitter(10, 1)]), dummy(35), 1);
    expect(r.winner).toBe("a");
    expect(r.durationMs).toBe(4000); // 4 coups de 10 à t=1,2,3,4 s
  });

  it("l'armure absorbe avant les PV", () => {
    const shield = source("sh", [{ on: "battleStart", effects: [{ type: "block", amount: 15 }] }]);
    const r = simulateCombat(cfg, fighter("A", 100, [hitter(10, 1)]), fighter("B", 20, [shield]), 1);
    // 15 d'armure + 20 PV = 35 => 4 coups
    expect(r.durationMs).toBe(4000);
  });

  it("le poison ignore l'armure et s'applique chaque seconde", () => {
    const vial = source("p", [{ on: "battleStart", effects: [{ type: "poison", stacks: 5 }] }]);
    const shield = source("sh", [{ on: "battleStart", effects: [{ type: "block", amount: 100 }] }]);
    const r = simulateCombat(cfg, fighter("A", 100, [vial]), fighter("B", 20, [shield]), 1);
    expect(r.winner).toBe("a");
    expect(r.durationMs).toBe(4000);
  });

  it("les épines ne renvoient que les coups de corps à corps", () => {
    const thorny = fighter("B", 1000, [source("t", [{ on: "battleStart", effects: [{ type: "thorns", amount: 3 }] }])]);
    const melee = simulateCombat(cfg, fighter("A", 100, [hitter(1, 1, { tags: ["melee"] })]), thorny, 1);
    const ranged = simulateCombat(cfg, fighter("A", 100, [hitter(1, 1, { tags: ["ranged"] })]), thorny, 1);
    expect(melee.log.some((e) => e.kind === "thornsHit" && e.side === "b")).toBe(true);
    expect(ranged.log.filter((e) => e.kind === "thornsHit" && e.side === "b")).toHaveLength(0);
  });

  it("un déclencheur « sous X % des PV » ne s'active qu'une fois", () => {
    const potion = source("pot", [{ on: "hpBelow", threshold: 0.5, effects: [{ type: "heal", amount: 10 }] }]);
    const r = simulateCombat(cfg, fighter("A", 1000, [hitter(10, 1)]), fighter("B", 100, [potion]), 1);
    expect(r.log.filter((e) => e.kind === "heal" && e.side === "b")).toHaveLength(1);
  });

  it("la fatigue met fin aux combats sans dégâts", () => {
    const r = simulateCombat(cfg, dummy(100), dummy(50), 1);
    expect(r.winner).toBe("a");
    expect(r.durationMs).toBeLessThan(cfg.maxDurationS * 1000);
  });

  it("un combat entre deux combattants identiques passifs finit en égalité", () => {
    const r = simulateCombat(cfg, dummy(50), dummy(50), 1);
    expect(r.winner).toBe("draw");
  });

  it("un combattant à terre ne se soigne plus", () => {
    const heal = source("h", [{ on: "cooldown", cooldown: 1, effects: [{ type: "heal", amount: 100 }] }]);
    const r = simulateCombat(cfg, fighter("A", 100, [hitter(50, 1)]), fighter("B", 40, [heal]), 1);
    expect(r.winner).toBe("a");
  });

  it("applique les synergies d'adjacence du sac", () => {
    const c = loadBaseContent();
    const near = buildBackpackCombatant(c, {
      name: "p", icon: "p", maxHp: 50, skills: [],
      backpack: { width: 4, height: 4, items: [
        { uid: "s", itemId: "wooden_sword", x: 0, y: 0, rotation: 0 },
        { uid: "w", itemId: "whetstone", x: 1, y: 0, rotation: 0 },
      ] },
    });
    const far = buildBackpackCombatant(c, {
      name: "p", icon: "p", maxHp: 50, skills: [],
      backpack: { width: 4, height: 4, items: [
        { uid: "s", itemId: "wooden_sword", x: 0, y: 0, rotation: 0 },
        { uid: "w", itemId: "whetstone", x: 3, y: 3, rotation: 0 },
      ] },
    });
    expect(near.sources.find((s) => s.id === "s")!.damageBonus).toBe(1);
    expect(far.sources.find((s) => s.id === "s")!.damageBonus).toBe(0);
  });
});
