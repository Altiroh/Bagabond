import { describe, expect, it } from "vitest";
import { loadBaseContent, type Content } from "@bagabond/content";
import { applyAction, availableRecipes, createRun, deserializeRun, playBotRun, serializeRun, type RunState } from "../src/index.ts";

const content = loadBaseContent();
const ok = (c: Content, s: RunState, a: Parameters<typeof applyAction>[2]) => {
  const r = applyAction(c, s, a);
  if (!r.ok) throw new Error(r.error);
  return r.state;
};

describe("run", () => {
  it("démarre avec l'objet de départ placé dans le sac", () => {
    const s = createRun(content, "warrior", 1);
    expect(s.backpack.items.map((i) => i.itemId)).toEqual(["wooden_sword"]);
    expect(s.shop).toHaveLength(content.run.shopSize);
    expect(s.phase).toBe("shop");
  });

  it("ne propose pas les objets d'autres classes ni les objets exclus", () => {
    for (let seed = 0; seed < 30; seed++) {
      const s = createRun(content, "warrior", seed);
      for (const o of s.shop) {
        const d = content.items.find((i) => i.id === o.itemId)!;
        expect(d.shopExcluded).toBe(false);
        if (d.classes) expect(d.classes).toContain("warrior");
      }
    }
  });

  it("est une fonction pure (l'état précédent n'est pas modifié)", () => {
    const s = createRun(content, "warrior", 1);
    const snapshot = JSON.stringify(s);
    applyAction(content, s, { type: "reroll" });
    expect(JSON.stringify(s)).toBe(snapshot);
  });

  it("refuse un achat sans assez d'or", () => {
    const s = { ...createRun(content, "warrior", 1), gold: 0 };
    const r = applyAction(content, s, { type: "buy", offerIndex: 0 });
    expect(r.ok).toBe(false);
  });

  it("achète, retire du sac, revend", () => {
    let s = { ...createRun(content, "warrior", 1), gold: 100 };
    s = ok(content, s, { type: "buy", offerIndex: 0 });
    expect(s.gold).toBe(100 - createRun(content, "warrior", 1).shop[0]!.price);
    const uid = s.backpack.items[0]!.uid;
    s = ok(content, s, { type: "unplace", uid });
    expect(s.stash.map((x) => x.uid)).toContain(uid);
    const before = s.gold;
    s = ok(content, s, { type: "sell", uid });
    expect(s.gold).toBeGreaterThan(before);
  });

  it("fabrique une recette sans adjacence (2 miches => festin)", () => {
    let s = createRun(content, "warrior", 1);
    s = { ...s, stash: [{ uid: "b1", itemId: "bread" }, { uid: "b2", itemId: "bread" }] };
    expect(availableRecipes(content, s).map((r) => r.recipeId)).toContain("recipe_feast");
    s = ok(content, s, { type: "craft", recipeId: "recipe_feast" });
    const all = [...s.stash, ...s.backpack.items].map((i) => i.itemId);
    expect(all).toContain("feast");
    expect(all).not.toContain("bread");
  });

  it("exige l'adjacence quand la recette le demande", () => {
    const base = createRun(content, "warrior", 1);
    const far: RunState = {
      ...base,
      backpack: { ...base.backpack, items: [
        { uid: "s", itemId: "iron_sword", x: 0, y: 0, rotation: 0 },
        { uid: "w", itemId: "whetstone", x: 4, y: 3, rotation: 0 },
      ] },
    };
    expect(availableRecipes(content, far).map((r) => r.recipeId)).not.toContain("recipe_honed_sword");
    const near: RunState = { ...far, backpack: { ...far.backpack, items: [
      { uid: "s", itemId: "iron_sword", x: 0, y: 0, rotation: 0 },
      { uid: "w", itemId: "whetstone", x: 1, y: 0, rotation: 0 },
    ] } };
    expect(availableRecipes(content, near).map((r) => r.recipeId)).toContain("recipe_honed_sword");
  });

  it("enchaîne combat puis boutique suivante avec l'or de manche", () => {
    let s = createRun(content, "warrior", 3);
    s = ok(content, s, { type: "startCombat" });
    expect(s.phase).toBe("combat");
    expect(s.lastCombat).toBeDefined();
    const gold = s.gold;
    s = ok(content, s, { type: "continue" });
    expect(s.phase).toBe("shop");
    expect(s.round).toBe(1);
    expect(s.gold).toBe(gold + content.run.goldPerRound);
  });

  it("interdit les actions de boutique pendant un combat", () => {
    let s = createRun(content, "warrior", 3);
    s = ok(content, s, { type: "startCombat" });
    expect(applyAction(content, s, { type: "reroll" }).ok).toBe(false);
  });

  it("une run complète par le bot se termine (victoire ou défaite) pour chaque classe", () => {
    for (const cl of content.classes) {
      for (let seed = 0; seed < 10; seed++) {
        const r = playBotRun(content, cl.id, seed);
        expect(["victory", "defeat"]).toContain(r.outcome);
      }
    }
  });

  it("une run est reproductible avec la même graine", () => {
    expect(playBotRun(content, "ranger", 5)).toEqual(playBotRun(content, "ranger", 5));
  });

  it("sauvegarde et recharge une partie", () => {
    const s = createRun(content, "alchemist", 9);
    expect(deserializeRun(serializeRun(s))).toEqual(s);
    expect(deserializeRun("pas du json")).toBeUndefined();
  });
});
