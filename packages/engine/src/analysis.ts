import type { Content } from "@bagabond/content";
import { simulateCombat, type CombatantSpec } from "./combat.ts";
import { playBotRun, type BotRunSummary } from "./bot.ts";

export interface MatchupReport {
  fights: number;
  winRate: number;
  drawRate: number;
  avgDurationS: number;
  avgHpLeftPct: number;
  /** Dégâts moyens par source du camp A, par combat. */
  avgDamageBySource: Record<string, number>;
}

/** Joue N fois le même affrontement avec des graines différentes. */
export function simulateMatchup(
  content: Content,
  a: CombatantSpec,
  b: CombatantSpec,
  fights: number,
  baseSeed = 1,
): MatchupReport {
  let wins = 0;
  let draws = 0;
  let duration = 0;
  let hpLeft = 0;
  const dmg: Record<string, number> = {};
  for (let i = 0; i < fights; i++) {
    const r = simulateCombat(content.run.combat, a, b, baseSeed + i * 7919, { recordLog: false });
    if (r.winner === "a") wins++;
    if (r.winner === "draw") draws++;
    duration += r.durationMs / 1000;
    hpLeft += Math.max(0, r.finalHp[0]) / r.maxHp[0];
    for (const [id, st] of Object.entries(r.stats[0])) dmg[id] = (dmg[id] ?? 0) + st.damage + st.poison;
  }
  const avgDamageBySource: Record<string, number> = {};
  for (const [id, v] of Object.entries(dmg)) avgDamageBySource[id] = v / fights;
  return {
    fights,
    winRate: wins / fights,
    drawRate: draws / fights,
    avgDurationS: duration / fights,
    avgHpLeftPct: hpLeft / fights,
    avgDamageBySource,
  };
}

export interface BalanceReport {
  runsPerClass: number;
  classes: {
    classId: string;
    victoryRate: number;
    avgRoundReached: number;
    avgWins: number;
  }[];
  /** Taux de victoire des runs dont le sac final contient l'objet. */
  items: { itemId: string; presence: number; victoryRateWith: number }[];
  /** Taux de défaite par manche (sur l'ensemble des runs). */
  deathsByRound: Record<number, number>;
}

export function runBalanceSimulation(content: Content, runsPerClass: number, baseSeed = 1000): BalanceReport {
  const all: BotRunSummary[] = [];
  const classes = content.classes.map((cl) => {
    const runs: BotRunSummary[] = [];
    for (let i = 0; i < runsPerClass; i++) runs.push(playBotRun(content, cl.id, baseSeed + i));
    all.push(...runs);
    return {
      classId: cl.id,
      victoryRate: runs.filter((r) => r.outcome === "victory").length / runs.length,
      avgRoundReached: runs.reduce((s, r) => s + r.roundReached, 0) / runs.length,
      avgWins: runs.reduce((s, r) => s + r.wins, 0) / runs.length,
    };
  });
  const items = content.items.map((it) => {
    const withIt = all.filter((r) => r.finalItems.includes(it.id));
    return {
      itemId: it.id,
      presence: withIt.length / all.length,
      victoryRateWith: withIt.length ? withIt.filter((r) => r.outcome === "victory").length / withIt.length : 0,
    };
  });
  const deathsByRound: Record<number, number> = {};
  for (const r of all) if (r.outcome === "defeat") deathsByRound[r.roundReached] = (deathsByRound[r.roundReached] ?? 0) + 1;
  return { runsPerClass, classes, items, deathsByRound };
}
