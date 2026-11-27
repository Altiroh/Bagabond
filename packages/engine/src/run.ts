import type { Content, ItemDef, Rarity } from "@bagabond/content";
import { createRng, weightedPick, type Rng } from "./rng.ts";
import { adjacency, canPlace, findFreeSpot, type Backpack, type Rotation } from "./backpack.ts";
import { buildBackpackCombatant, buildEnemyCombatant, simulateCombat, type CombatResult } from "./combat.ts";
import { classDef, enemyDef, eventDef, itemDef, recipeDef } from "./lookup.ts";

export const RUN_STATE_VERSION = 1;

export type Phase = "shop" | "combat" | "event" | "victory" | "defeat";

export interface OwnedItem {
  uid: string;
  itemId: string;
}

export interface ShopOffer {
  itemId: string;
  price: number;
  sold: boolean;
}

export interface CombatRecord {
  round: number;
  enemyId: string;
  won: boolean;
  draw: boolean;
  goldEarned: number;
  seed: number;
  result: CombatResult;
}

export interface RunState {
  version: number;
  contentVersion: string;
  seed: number;
  rngState: number;
  classId: string;
  /** Manche courante, indexée à partir de 0. */
  round: number;
  lives: number;
  gold: number;
  maxHpBonus: number;
  backpack: Backpack;
  stash: OwnedItem[];
  shop: ShopOffer[];
  phase: Phase;
  lastCombat?: CombatRecord;
  pendingEventId?: string;
  nextUid: number;
  wins: number;
  losses: number;
}

export type RunAction =
  | { type: "buy"; offerIndex: number }
  | { type: "sell"; uid: string }
  | { type: "place"; uid: string; x: number; y: number; rotation: Rotation }
  | { type: "unplace"; uid: string }
  | { type: "reroll" }
  | { type: "craft"; recipeId: string }
  | { type: "startCombat" }
  | { type: "continue" }
  | { type: "chooseEvent"; choiceIndex: number };

export type ActionResult = { ok: true; state: RunState } | { ok: false; state: RunState; error: string };

// ---------------------------------------------------------------------------

/** Copie profonde de l'état, sauf le dernier combat (immuable, partagé par référence). */
function cloneState(s: RunState): RunState {
  const { lastCombat, ...rest } = s;
  const copy = structuredClone(rest) as RunState;
  if (lastCombat) copy.lastCombat = lastCombat;
  return copy;
}

function withRng<T>(state: RunState, fn: (rng: Rng) => T): T {
  // On reprend la suite pseudo-aléatoire là où elle s'était arrêtée.
  const rng = createRng(state.rngState);
  const out = fn(rng);
  state.rngState = rng.state();
  return out;
}

export function maxHp(content: Content, state: RunState): number {
  return Math.max(1, classDef(content, state.classId).baseHp + state.maxHpBonus);
}

/** Objets que la boutique peut proposer à cette classe. */
export function shopPool(content: Content, classId: string): ItemDef[] {
  return content.items.filter((i) => !i.shopExcluded && (!i.classes || i.classes.includes(classId)));
}

function rollShop(content: Content, state: RunState): ShopOffer[] {
  const pool = shopPool(content, state.classId);
  const weights =
    content.run.rarityWeights[Math.min(state.round, content.run.rarityWeights.length - 1)]!;
  return withRng(state, (rng) =>
    Array.from({ length: content.run.shopSize }, () => {
      const rarity = weightedPick<Rarity>(rng, weights);
      const ofRarity = pool.filter((i) => i.rarity === rarity);
      const item = rng.pick(ofRarity.length > 0 ? ofRarity : pool);
      return { itemId: item.id, price: item.price, sold: false };
    }),
  );
}

function newUid(state: RunState): string {
  return `u${state.nextUid++}`;
}

function defLookup(content: Content) {
  return (id: string) => itemDef(content, id);
}

/** Crée une nouvelle run. */
export function createRun(content: Content, classId: string, seed: number): RunState {
  const cls = classDef(content, classId);
  const state: RunState = {
    version: RUN_STATE_VERSION,
    contentVersion: content.version,
    seed,
    rngState: seed >>> 0,
    classId,
    round: 0,
    lives: content.run.lives,
    gold: cls.startingGold,
    maxHpBonus: 0,
    backpack: { width: cls.backpack.width, height: cls.backpack.height, items: [] },
    stash: [],
    shop: [],
    phase: "shop",
    nextUid: 1,
    wins: 0,
    losses: 0,
  };
  for (const itemId of cls.startingItems) addItem(content, state, itemId, true);
  state.shop = rollShop(content, state);
  return state;
}

/** Ajoute un objet : dans le sac si demandé et s'il y a la place, sinon dans la réserve. */
function addItem(content: Content, state: RunState, itemId: string, autoPlace: boolean): string {
  const uid = newUid(state);
  const spot = autoPlace ? findFreeSpot(state.backpack, defLookup(content), itemId) : undefined;
  if (spot) state.backpack.items.push({ uid, itemId, ...spot });
  else state.stash.push({ uid, itemId });
  return uid;
}

function findOwned(state: RunState, uid: string): { itemId: string; where: "backpack" | "stash" } | undefined {
  const b = state.backpack.items.find((i) => i.uid === uid);
  if (b) return { itemId: b.itemId, where: "backpack" };
  const s = state.stash.find((i) => i.uid === uid);
  if (s) return { itemId: s.itemId, where: "stash" };
  return undefined;
}

function removeOwned(state: RunState, uid: string) {
  state.backpack.items = state.backpack.items.filter((i) => i.uid !== uid);
  state.stash = state.stash.filter((i) => i.uid !== uid);
}

export function sellPrice(content: Content, itemId: string): number {
  return Math.floor(itemDef(content, itemId).price * content.run.sellRatio);
}

/** Recettes réalisables maintenant, avec les uids qui seraient consommés. */
export function availableRecipes(content: Content, state: RunState): { recipeId: string; uids: string[] }[] {
  const owned: OwnedItem[] = [...state.backpack.items, ...state.stash];
  const adj = adjacency(state.backpack, defLookup(content));
  const out: { recipeId: string; uids: string[] }[] = [];
  for (const r of content.recipes) {
    const uids = matchRecipe(r.inputs, owned, r.requiresAdjacency ? adj : undefined);
    if (uids) out.push({ recipeId: r.id, uids });
  }
  return out;
}

function matchRecipe(
  inputs: string[],
  owned: OwnedItem[],
  adj: Map<string, Set<string>> | undefined,
): string[] | undefined {
  // Recherche exhaustive (les recettes sont petites).
  const search = (idx: number, chosen: string[]): string[] | undefined => {
    if (idx === inputs.length) return chosen;
    for (const o of owned) {
      if (o.itemId !== inputs[idx] || chosen.includes(o.uid)) continue;
      if (adj) {
        if (!adj.has(o.uid)) continue; // doit être dans le sac
        if (chosen.length > 0 && !chosen.some((c) => adj.get(o.uid)!.has(c))) continue;
      }
      const res = search(idx + 1, [...chosen, o.uid]);
      if (res) return res;
    }
    return undefined;
  };
  return search(0, []);
}

const fail = (state: RunState, error: string): ActionResult => ({ ok: false, state, error });

/**
 * Point d'entrée unique pour faire évoluer une run.
 * Fonction pure : ne modifie jamais `prev`, renvoie un nouvel état.
 */
export function applyAction(content: Content, prev: RunState, action: RunAction): ActionResult {
  const state = cloneState(prev);
  const def = defLookup(content);

  const inShop = state.phase === "shop";
  const shopOnly = ["buy", "sell", "place", "unplace", "reroll", "craft", "startCombat"];
  if (shopOnly.includes(action.type) && !inShop) return fail(prev, "Action possible uniquement en boutique.");

  switch (action.type) {
    case "buy": {
      const offer = state.shop[action.offerIndex];
      if (!offer || offer.sold) return fail(prev, "Offre indisponible.");
      if (state.gold < offer.price) return fail(prev, "Pas assez d'or.");
      state.gold -= offer.price;
      offer.sold = true;
      addItem(content, state, offer.itemId, true);
      return { ok: true, state };
    }
    case "sell": {
      const owned = findOwned(state, action.uid);
      if (!owned) return fail(prev, "Objet introuvable.");
      state.gold += sellPrice(content, owned.itemId);
      removeOwned(state, action.uid);
      return { ok: true, state };
    }
    case "place": {
      const owned = findOwned(state, action.uid);
      if (!owned) return fail(prev, "Objet introuvable.");
      const candidate = { uid: action.uid, itemId: owned.itemId, x: action.x, y: action.y, rotation: action.rotation };
      if (!canPlace(state.backpack, def, candidate)) return fail(prev, "Emplacement invalide.");
      removeOwned(state, action.uid);
      state.backpack.items.push(candidate);
      return { ok: true, state };
    }
    case "unplace": {
      const item = state.backpack.items.find((i) => i.uid === action.uid);
      if (!item) return fail(prev, "Objet absent du sac.");
      removeOwned(state, action.uid);
      state.stash.push({ uid: item.uid, itemId: item.itemId });
      return { ok: true, state };
    }
    case "reroll": {
      if (state.gold < content.run.rerollCost) return fail(prev, "Pas assez d'or.");
      state.gold -= content.run.rerollCost;
      state.shop = rollShop(content, state);
      return { ok: true, state };
    }
    case "craft": {
      const match = availableRecipes(content, state).find((r) => r.recipeId === action.recipeId);
      if (!match) return fail(prev, "Ingrédients manquants.");
      const recipe = recipeDef(content, action.recipeId);
      const anchor = state.backpack.items.find((i) => match.uids.includes(i.uid));
      match.uids.forEach((u) => removeOwned(state, u));
      const uid = addItem(content, state, recipe.output, false);
      // On essaie de poser le résultat à l'emplacement d'un des ingrédients.
      if (anchor) {
        for (const rotation of [0, 1, 2, 3] as Rotation[]) {
          const c = { uid, itemId: recipe.output, x: anchor.x, y: anchor.y, rotation };
          if (canPlace(state.backpack, def, c)) {
            state.stash = state.stash.filter((s) => s.uid !== uid);
            state.backpack.items.push(c);
            break;
          }
        }
      }
      return { ok: true, state };
    }
    case "startCombat": {
      const roundCfg = content.run.rounds[state.round]!;
      const pool = content.enemies.filter((e) => e.tier === roundCfg.enemyTier && e.boss === roundCfg.boss);
      const enemy = withRng(state, (rng) => rng.pick(pool));
      const combatSeed = withRng(state, (rng) => rng.int(2 ** 31));
      const cls = classDef(content, state.classId);
      const player = buildBackpackCombatant(content, {
        name: cls.name,
        icon: cls.icon,
        maxHp: maxHp(content, state),
        backpack: state.backpack,
        skills: cls.skills,
      });
      const result = simulateCombat(content.run.combat, player, buildEnemyCombatant(content, enemy.id), combatSeed);
      const won = result.winner === "a";
      const goldEarned = won ? enemyDef(content, enemy.id).goldReward + content.run.winGoldBonus : 0;
      if (won) state.wins++;
      else {
        state.losses++;
        state.lives--;
      }
      state.gold += goldEarned;
      state.lastCombat = {
        round: state.round,
        enemyId: enemy.id,
        won,
        draw: result.winner === "draw",
        goldEarned,
        seed: combatSeed,
        result,
      };
      state.phase = "combat";
      return { ok: true, state };
    }
    case "continue": {
      if (state.phase !== "combat") return fail(prev, "Rien à continuer.");
      const last = state.lastCombat!;
      const roundCfg = content.run.rounds[state.round]!;
      const isFinal = state.round === content.run.rounds.length - 1;
      if (state.lives <= 0) {
        state.phase = "defeat";
        return { ok: true, state };
      }
      if (isFinal) {
        if (last.won) {
          state.phase = "victory";
          return { ok: true, state };
        }
        // Boss perdu mais vies restantes : nouvelle boutique puis nouvelle tentative.
        enterShop(content, state, false);
        return { ok: true, state };
      }
      if (roundCfg.event && content.events.length > 0) {
        state.pendingEventId = withRng(state, (rng) => rng.pick(content.events)).id;
        state.phase = "event";
        return { ok: true, state };
      }
      enterShop(content, state, true);
      return { ok: true, state };
    }
    case "chooseEvent": {
      if (state.phase !== "event" || !state.pendingEventId) return fail(prev, "Aucun événement en cours.");
      const ev = eventDef(content, state.pendingEventId);
      const choice = ev.choices[action.choiceIndex];
      if (!choice) return fail(prev, "Choix invalide.");
      if (!isChoiceAffordable(state, choice.outcomes)) return fail(prev, "Pas assez d'or.");
      for (const o of choice.outcomes) {
        if (o.type === "gold") state.gold += o.amount;
        else if (o.type === "maxHp") state.maxHpBonus += o.amount;
        else if (o.type === "lives") state.lives += o.amount;
        else if (o.type === "item") addItem(content, state, o.itemId, true);
      }
      state.pendingEventId = undefined;
      if (state.lives <= 0) {
        state.phase = "defeat";
        return { ok: true, state };
      }
      enterShop(content, state, true);
      return { ok: true, state };
    }
  }
}

export function isChoiceAffordable(state: RunState, outcomes: { type: string; amount?: number }[]): boolean {
  const goldDelta = outcomes.reduce((s, o) => s + (o.type === "gold" ? (o.amount ?? 0) : 0), 0);
  return state.gold + goldDelta >= 0;
}

function enterShop(content: Content, state: RunState, advance: boolean) {
  if (advance) state.round++;
  state.gold += content.run.goldPerRound;
  state.shop = rollShop(content, state);
  state.phase = "shop";
}
