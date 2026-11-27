import type { Effect, ItemDef, Rarity, Trigger } from "@bagabond/content";
import type { CombatEvent, CombatResult } from "@bagabond/engine";

export const rarityLabel: Record<Rarity, string> = {
  common: "Commun",
  rare: "Rare",
  epic: "Épique",
  legendary: "Légendaire",
};

const fmtS = (s: number) => `${s.toLocaleString("fr-FR")} s`;

export function effectText(e: Effect): string {
  switch (e.type) {
    case "damage":
      return `${e.amount} dégâts${e.accuracy !== undefined && e.accuracy < 1 ? ` (${Math.round(e.accuracy * 100)} %)` : ""}`;
    case "heal":
      return `soigne ${e.amount}`;
    case "block":
      return `${e.amount} d'armure`;
    case "poison":
      return `${e.stacks} poison`;
    case "thorns":
      return `${e.amount} épines`;
  }
}

export function triggerText(t: Trigger): string {
  const effects = t.effects.map(effectText).join(", ");
  switch (t.on) {
    case "battleStart":
      return `Début de combat : ${effects}`;
    case "cooldown":
      return `Toutes les ${fmtS(t.cooldown)} : ${effects}`;
    case "hpBelow":
      return `Une fois sous ${Math.round(t.threshold * 100)} % PV : ${effects}`;
  }
}

export function itemRules(item: ItemDef): string[] {
  return [
    ...item.triggers.map(triggerText),
    ...item.synergies.map((s) => s.description ?? `Synergie avec « ${s.withTag} »`),
  ];
}

export function eventText(e: CombatEvent, r: CombatResult): string {
  const actorIdx = e.side === "a" ? 0 : 1;
  const actor = r.fighters[actorIdx]!;
  const target = r.fighters[1 - actorIdx]!;
  const src = actor.sources[e.sourceId];
  const via = src ? `${src.icon} ${src.name}` : "";
  switch (e.kind) {
    case "damage":
      return `${actor.name} · ${via} inflige ${e.amount}`;
    case "miss":
      return `${actor.name} · ${via} rate sa cible`;
    case "heal":
      return `${actor.name} · ${via} soigne ${e.amount}`;
    case "block":
      return `${actor.name} · ${via} +${e.amount} armure`;
    case "poison":
      return `${actor.name} · ${via} empoisonne (+${e.amount})`;
    case "thorns":
      return `${actor.name} · ${via} +${e.amount} épines`;
    case "thornsHit":
      return `Les épines de ${actor.name} renvoient ${e.amount} à ${target.name}`;
    case "poisonTick":
      return `${actor.name} subit ${e.amount} de poison`;
    case "fatigue":
      return `${actor.name} subit ${e.amount} de fatigue`;
  }
}
