import type { Content, Effect, Trigger, RunConfig } from "@bagabond/content";
import { createRng, type Rng } from "./rng.ts";
import { adjacency, type Backpack } from "./backpack.ts";
import { itemDef, skillDef } from "./lookup.ts";

export type Side = "a" | "b";

/** Une source d'effets en combat : un objet du sac ou une compétence. */
export interface CombatSource {
  id: string;
  name: string;
  icon: string;
  kind: "item" | "skill";
  refId: string;
  /** Étiquettes de l'objet d'origine (ex. « melee »). Vide pour les compétences. */
  tags: string[];
  triggers: Trigger[];
  damageBonus: number;
  /** Multiplicateur appliqué aux temps de recharge (1 = normal, 0.8 = 20 % plus rapide). */
  cooldownMultiplier: number;
}

export interface CombatantSpec {
  name: string;
  icon: string;
  maxHp: number;
  sources: CombatSource[];
}

export type CombatEventKind =
  | "damage"
  | "miss"
  | "heal"
  | "block"
  | "poison"
  | "poisonTick"
  | "thorns"
  | "thornsHit"
  | "fatigue";

export interface CombatEvent {
  /** Temps en millisecondes. */
  t: number;
  /** Camp à l'origine de l'événement (pour poisonTick/fatigue : camp qui subit). */
  side: Side;
  sourceId: string;
  kind: CombatEventKind;
  amount: number;
  /** Instantané après l'événement, pour l'affichage. */
  hp: [number, number];
  block: [number, number];
  poison: [number, number];
}

export interface SourceStats {
  damage: number;
  healing: number;
  block: number;
  poison: number;
  activations: number;
}

export interface CombatResult {
  winner: Side | "draw";
  durationMs: number;
  log: CombatEvent[];
  finalHp: [number, number];
  maxHp: [number, number];
  stats: [Record<string, SourceStats>, Record<string, SourceStats>];
  /** Noms et icônes des combattants et de leurs sources, pour l'affichage. */
  fighters: [FighterInfo, FighterInfo];
}

export interface FighterInfo {
  name: string;
  icon: string;
  sources: Record<string, { name: string; icon: string; kind: "item" | "skill" }>;
}

function fighterInfo(spec: CombatantSpec): FighterInfo {
  const sources: FighterInfo["sources"] = {};
  for (const s of spec.sources) sources[s.id] = { name: s.name, icon: s.icon, kind: s.kind };
  return { name: spec.name, icon: spec.icon, sources };
}

interface Fighter {
  spec: CombatantSpec;
  hp: number;
  block: number;
  poison: number;
  thorns: number;
  timers: { source: CombatSource; trigger: Extract<Trigger, { on: "cooldown" }>; periodMs: number; elapsed: number }[];
  thresholds: { source: CombatSource; trigger: Extract<Trigger, { on: "hpBelow" }>; fired: boolean }[];
  stats: Record<string, SourceStats>;
}

const emptyStats = (): SourceStats => ({ damage: 0, healing: 0, block: 0, poison: 0, activations: 0 });

function makeFighter(spec: CombatantSpec): Fighter {
  const f: Fighter = {
    spec,
    hp: spec.maxHp,
    block: 0,
    poison: 0,
    thorns: 0,
    timers: [],
    thresholds: [],
    stats: {},
  };
  for (const source of spec.sources) {
    f.stats[source.id] = emptyStats();
    for (const trigger of source.triggers) {
      if (trigger.on === "cooldown") {
        const periodMs = Math.max(100, Math.round(trigger.cooldown * 1000 * source.cooldownMultiplier));
        f.timers.push({ source, trigger, periodMs, elapsed: 0 });
      } else if (trigger.on === "hpBelow") {
        f.thresholds.push({ source, trigger, fired: false });
      }
    }
  }
  return f;
}

/**
 * Simule un combat automatique complet entre deux combattants.
 * Déterministe pour une graine donnée. Ne dépend d'aucune interface.
 */
export function simulateCombat(
  config: RunConfig["combat"],
  specA: CombatantSpec,
  specB: CombatantSpec,
  seed: number,
  options: { recordLog?: boolean } = {},
): CombatResult {
  const recordLog = options.recordLog ?? true;
  const rng: Rng = createRng(seed);
  const fighters: Record<Side, Fighter> = { a: makeFighter(specA), b: makeFighter(specB) };
  const log: CombatEvent[] = [];
  let t = 0;
  const other = (s: Side): Side => (s === "a" ? "b" : "a");

  const emit = (side: Side, sourceId: string, kind: CombatEventKind, amount: number) => {
    if (!recordLog) return;
    log.push({
      t,
      side,
      sourceId,
      kind,
      amount,
      hp: [fighters.a.hp, fighters.b.hp],
      block: [fighters.a.block, fighters.b.block],
      poison: [fighters.a.poison, fighters.b.poison],
    });
  };

  /** Applique des dégâts : l'armure absorbe d'abord sauf si `pierce`. Renvoie les PV perdus. */
  const hurt = (target: Fighter, amount: number, pierce: boolean): number => {
    let remaining = amount;
    if (!pierce) {
      const absorbed = Math.min(target.block, remaining);
      target.block -= absorbed;
      remaining -= absorbed;
    }
    target.hp -= remaining;
    return remaining;
  };

  const checkThresholds = (side: Side) => {
    const f = fighters[side];
    for (const th of f.thresholds) {
      if (!th.fired && f.hp > 0 && f.hp / f.spec.maxHp < th.trigger.threshold) {
        th.fired = true;
        applyEffects(side, th.source, th.trigger.effects);
      }
    }
  };

  const applyEffects = (side: Side, source: CombatSource, effects: Effect[]) => {
    const self = fighters[side];
    const foe = fighters[other(side)];
    const st = self.stats[source.id] ?? (self.stats[source.id] = emptyStats());
    st.activations++;
    for (const e of effects) {
      switch (e.type) {
        case "damage": {
          const accuracy = e.accuracy ?? 1;
          if (accuracy < 1 && rng.next() >= accuracy) {
            emit(side, source.id, "miss", 0);
            break;
          }
          const dmg = Math.max(0, e.amount + source.damageBonus);
          hurt(foe, dmg, false);
          st.damage += dmg;
          emit(side, source.id, "damage", dmg);
          // Les épines ne punissent que les attaques de corps à corps.
          if (foe.thorns > 0 && dmg > 0 && source.tags.includes("melee")) {
            hurt(self, foe.thorns, false);
            emit(other(side), "thorns", "thornsHit", foe.thorns);
            checkThresholds(side);
          }
          checkThresholds(other(side));
          break;
        }
        case "heal": {
          if (self.hp <= 0) break; // un combattant à terre ne se soigne plus
          const before = self.hp;
          self.hp = Math.min(self.spec.maxHp, self.hp + e.amount);
          st.healing += self.hp - before;
          emit(side, source.id, "heal", self.hp - before);
          break;
        }
        case "block":
          self.block += e.amount;
          st.block += e.amount;
          emit(side, source.id, "block", e.amount);
          break;
        case "poison":
          foe.poison += e.stacks;
          st.poison += e.stacks;
          emit(side, source.id, "poison", e.stacks);
          break;
        case "thorns":
          self.thorns += e.amount;
          emit(side, source.id, "thorns", e.amount);
          break;
      }
    }
  };

  // Début de combat.
  for (const side of ["a", "b"] as Side[]) {
    for (const source of fighters[side].spec.sources) {
      for (const trigger of source.triggers) {
        if (trigger.on === "battleStart") applyEffects(side, source, trigger.effects);
      }
    }
  }

  const tick = config.tickMs;
  const maxMs = config.maxDurationS * 1000;
  const poisonMs = Math.round(config.poisonTickS * 1000);
  const fatigueStartMs = config.fatigueStartS * 1000;
  const alive = () => fighters.a.hp > 0 && fighters.b.hp > 0;

  while (alive() && t < maxMs) {
    t += tick;
    for (const side of ["a", "b"] as Side[]) {
      for (const timer of fighters[side].timers) {
        timer.elapsed += tick;
        while (timer.elapsed >= timer.periodMs) {
          timer.elapsed -= timer.periodMs;
          applyEffects(side, timer.source, timer.trigger.effects);
        }
      }
    }
    if (t % poisonMs === 0) {
      for (const side of ["a", "b"] as Side[]) {
        const f = fighters[side];
        if (f.poison > 0) {
          hurt(f, f.poison, true);
          emit(side, "poison", "poisonTick", f.poison);
          checkThresholds(side);
        }
      }
    }
    if (t > fatigueStartMs && (t - fatigueStartMs) % 1000 === 0) {
      const seconds = (t - fatigueStartMs) / 1000;
      const dmg = config.fatigueDamagePerS * seconds;
      if (dmg > 0) {
        for (const side of ["a", "b"] as Side[]) {
          hurt(fighters[side], dmg, true);
          emit(side, "fatigue", "fatigue", dmg);
          checkThresholds(side);
        }
      }
    }
  }

  const { a, b } = fighters;
  let winner: Side | "draw";
  if (a.hp <= 0 && b.hp <= 0) winner = "draw";
  else if (b.hp <= 0) winner = "a";
  else if (a.hp <= 0) winner = "b";
  else {
    const ra = a.hp / a.spec.maxHp;
    const rb = b.hp / b.spec.maxHp;
    winner = ra > rb ? "a" : rb > ra ? "b" : "draw";
  }
  return {
    winner,
    durationMs: t,
    log,
    finalHp: [a.hp, b.hp],
    maxHp: [a.spec.maxHp, b.spec.maxHp],
    stats: [a.stats, b.stats],
    fighters: [fighterInfo(a.spec), fighterInfo(b.spec)],
  };
}

/** Construit un combattant à partir d'un sac (synergies d'adjacence comprises). */
export function buildBackpackCombatant(
  content: Content,
  opts: { name: string; icon: string; maxHp: number; backpack: Backpack; skills: string[] },
): CombatantSpec {
  const def = (id: string) => itemDef(content, id);
  const adj = adjacency(opts.backpack, def);
  const byUid = new Map(opts.backpack.items.map((i) => [i.uid, i]));
  const sources: CombatSource[] = opts.backpack.items.map((placed) => {
    const d = def(placed.itemId);
    let damageBonus = 0;
    let cooldownMultiplier = 1;
    const neighbours = [...(adj.get(placed.uid) ?? [])].map((u) => def(byUid.get(u)!.itemId));
    for (const syn of d.synergies) {
      const count = neighbours.filter((n) => n.tags.includes(syn.withTag)).length;
      if (count > 0) {
        damageBonus += (syn.damageBonus ?? 0) * count;
        cooldownMultiplier *= Math.pow(1 - (syn.cooldownReduction ?? 0), count);
      }
    }
    return {
      id: placed.uid,
      name: d.name,
      icon: d.icon,
      kind: "item",
      refId: d.id,
      tags: d.tags,
      triggers: d.triggers,
      damageBonus,
      cooldownMultiplier,
    };
  });
  for (const skillId of opts.skills) sources.push(skillSource(content, skillId));
  return { name: opts.name, icon: opts.icon, maxHp: opts.maxHp, sources };
}

function skillSource(content: Content, skillId: string): CombatSource {
  const s = skillDef(content, skillId);
  return {
    id: `skill:${s.id}`,
    name: s.name,
    icon: s.icon,
    kind: "skill",
    refId: s.id,
    tags: [],
    triggers: s.triggers,
    damageBonus: 0,
    cooldownMultiplier: 1,
  };
}

/** Construit un ennemi (pas de grille : pas de synergies). */
export function buildEnemyCombatant(content: Content, enemyId: string): CombatantSpec {
  const e = content.enemies.find((x) => x.id === enemyId);
  if (!e) throw new Error(`Ennemi inconnu : ${enemyId}`);
  const sources: CombatSource[] = e.items.map((itemId, i) => {
    const d = itemDef(content, itemId);
    return {
      id: `${e.id}#${i}`,
      name: d.name,
      icon: d.icon,
      kind: "item",
      refId: d.id,
      tags: d.tags,
      triggers: d.triggers,
      damageBonus: 0,
      cooldownMultiplier: 1,
    };
  });
  for (const s of e.skills) sources.push(skillSource(content, s));
  return { name: e.name, icon: e.icon, maxHp: e.hp, sources };
}
