import type { Content } from "@bagabond/content";
import type { BalanceReport } from "@bagabond/engine";

/**
 * Fourchettes cibles PROVISOIRES (à valider par le Game Director, cf. docs/decisions).
 * Elles portent sur le bot de référence, volontairement naïf : un humain doit faire mieux.
 */
export const TARGETS = {
  classVictoryMin: 0.3,
  classVictoryMax: 0.75,
  itemVictoryGapWarn: 0.25,
};

const pct = (x: number) => `${Math.round(x * 100)} %`;

export function renderBalanceReport(content: Content, r: BalanceReport, meta: { durationMs: number; date: Date }): string {
  const name = (col: "classes" | "items", id: string) =>
    (content[col] as { id: string; name: string }[]).find((e) => e.id === id)?.name ?? id;
  const total = r.runsPerClass * r.classes.length;
  const overall = r.classes.reduce((s, c) => s + c.victoryRate, 0) / r.classes.length;
  const lines: string[] = [];
  lines.push(`# Rapport d'équilibrage`);
  lines.push("");
  lines.push(`- Date : ${meta.date.toISOString().slice(0, 16).replace("T", " ")} UTC`);
  lines.push(`- Contenu : ${content.version} · ${r.runsPerClass} runs par classe (${total} au total) · ${(meta.durationMs / 1000).toFixed(1)} s`);
  lines.push(`- Bot : stratégie de référence (achète l'objet le plus cher qui tient, fabrique les recettes).`);
  lines.push(`- Cible provisoire par classe : ${pct(TARGETS.classVictoryMin)} – ${pct(TARGETS.classVictoryMax)} de runs gagnées.`);
  lines.push("");
  lines.push(`## Classes (moyenne : ${pct(overall)})`);
  lines.push("");
  lines.push("| Classe | Runs gagnées | Manche atteinte | Combats gagnés | Statut |");
  lines.push("|---|---:|---:|---:|---|");
  for (const c of r.classes) {
    const ok = c.victoryRate >= TARGETS.classVictoryMin && c.victoryRate <= TARGETS.classVictoryMax;
    lines.push(`| ${name("classes", c.classId)} | ${pct(c.victoryRate)} | ${c.avgRoundReached.toFixed(1)} | ${c.avgWins.toFixed(1)} | ${ok ? "✅ dans la cible" : "⚠️ hors cible"} |`);
  }
  lines.push("");
  lines.push("## Défaites par manche");
  lines.push("");
  lines.push("| Manche | Runs perdues |");
  lines.push("|---:|---:|");
  for (const [round, n] of Object.entries(r.deathsByRound).sort((a, b) => Number(a[0]) - Number(b[0])))
    lines.push(`| ${round} | ${n} (${pct(n / total)}) |`);
  lines.push("");
  lines.push("## Objets (présence dans le sac final et taux de victoire associé)");
  lines.push("");
  const avg = overall;
  lines.push("| Objet | Présence | Victoire si présent | Écart |");
  lines.push("|---|---:|---:|---|");
  for (const it of [...r.items].sort((a, b) => b.victoryRateWith - a.victoryRateWith)) {
    if (it.presence === 0) {
      lines.push(`| ${name("items", it.itemId)} | 0 % | — | jamais présent |`);
      continue;
    }
    const gap = it.victoryRateWith - avg;
    const flag = Math.abs(gap) >= TARGETS.itemVictoryGapWarn && it.presence > 0.02 ? (gap > 0 ? "⬆️ à surveiller" : "⬇️ à surveiller") : "";
    lines.push(`| ${name("items", it.itemId)} | ${pct(it.presence)} | ${pct(it.victoryRateWith)} | ${gap >= 0 ? "+" : ""}${Math.round(gap * 100)} pts ${flag} |`);
  }
  lines.push("");
  lines.push("> Corrélation n'est pas causalité : un objet présent dans les runs gagnantes peut simplement être un objet de fin de partie.");
  return lines.join("\n") + "\n";
}
