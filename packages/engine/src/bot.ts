import type { Content } from "@bagabond/content";
import { findFreeSpot } from "./backpack.ts";
import { itemDef } from "./lookup.ts";
import { applyAction, availableRecipes, createRun, isChoiceAffordable, type RunState } from "./run.ts";
import { createRng } from "./rng.ts";
import { eventDef } from "./lookup.ts";

/**
 * Bot de référence pour les simulations d'équilibrage.
 * Stratégie volontairement simple et lisible : achète l'objet le plus cher qui tient dans le sac,
 * fabrique toute recette disponible, relance la boutique une fois si rien n'est achetable.
 */
export interface BotRunSummary {
  classId: string;
  seed: number;
  outcome: "victory" | "defeat";
  roundReached: number;
  wins: number;
  losses: number;
  itemsBought: string[];
  finalItems: string[];
}

export function botShopTurn(content: Content, state: RunState, bought?: string[]): RunState {
  let s = state;
  let rerolled = false;
  for (let guard = 0; guard < 50; guard++) {
    for (const r of availableRecipes(content, s)) {
      const res = applyAction(content, s, { type: "craft", recipeId: r.recipeId });
      if (res.ok) s = res.state;
    }
    const candidates = s.shop
      .map((o, i) => ({ o, i }))
      .filter(({ o }) => !o.sold && o.price <= s.gold)
      .filter(({ o }) => findFreeSpot(s.backpack, (id) => itemDef(content, id), o.itemId))
      .sort((x, y) => y.o.price - x.o.price);
    const best = candidates[0];
    if (best) {
      const res = applyAction(content, s, { type: "buy", offerIndex: best.i });
      if (res.ok) {
        s = res.state;
        bought?.push(best.o.itemId);
        continue;
      }
    }
    if (!rerolled && s.gold >= content.run.rerollCost + 3) {
      const res = applyAction(content, s, { type: "reroll" });
      if (res.ok) {
        s = res.state;
        rerolled = true;
        continue;
      }
    }
    break;
  }
  return s;
}

export function playBotRun(content: Content, classId: string, seed: number): BotRunSummary {
  let s = createRun(content, classId, seed);
  const choiceRng = createRng(seed ^ 0x9e3779b9);
  const bought: string[] = [];
  for (let guard = 0; guard < 200; guard++) {
    if (s.phase === "victory" || s.phase === "defeat") break;
    if (s.phase === "shop") {
      s = botShopTurn(content, s, bought);
      s = applyAction(content, s, { type: "startCombat" }).state;
    } else if (s.phase === "combat") {
      s = applyAction(content, s, { type: "continue" }).state;
    } else if (s.phase === "event") {
      const ev = eventDef(content, s.pendingEventId!);
      const valid = ev.choices.map((c, i) => ({ c, i })).filter(({ c }) => isChoiceAffordable(s, c.outcomes));
      const pick = choiceRng.pick(valid);
      s = applyAction(content, s, { type: "chooseEvent", choiceIndex: pick.i }).state;
    }
  }
  return {
    classId,
    seed,
    outcome: s.phase === "victory" ? "victory" : "defeat",
    roundReached: s.round + 1,
    wins: s.wins,
    losses: s.losses,
    itemsBought: bought,
    finalItems: s.backpack.items.map((i) => i.itemId),
  };
}
