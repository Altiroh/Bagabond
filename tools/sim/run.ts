/**
 * Simulation automatique d'équilibrage.
 *   pnpm sim                 → 500 runs par classe, rapport dans reports/balance/latest.md
 *   pnpm sim -- --runs 2000  → plus précis
 *   pnpm sim -- --strict     → code d'erreur si une classe sort de la fourchette cible (CI)
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadBaseContent } from "@bagabond/content";
import { runBalanceSimulation } from "@bagabond/engine";
import { renderBalanceReport, TARGETS } from "./report.ts";

const args = process.argv.slice(2);
const opt = (name: string, def: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1]! : def;
};
const runs = Number(opt("runs", "500"));
const strict = args.includes("--strict");

const content = loadBaseContent();
const started = Date.now();
const report = runBalanceSimulation(content, runs);
const md = renderBalanceReport(content, report, { durationMs: Date.now() - started, date: new Date() });

const dir = join(import.meta.dirname, "../../reports/balance");
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, "latest.md"), md);
writeFileSync(join(dir, "latest.json"), JSON.stringify(report, null, 2));
console.log(md);

const outOfRange = report.classes.filter((c) => c.victoryRate < TARGETS.classVictoryMin || c.victoryRate > TARGETS.classVictoryMax);
if (strict && outOfRange.length > 0) {
  console.error(`❌ Classes hors cible : ${outOfRange.map((c) => c.classId).join(", ")}`);
  process.exit(1);
}
