/**
 * pnpm assets:plan                              → liste les images à générer et le coût estimé (aucun appel)
 * pnpm assets:plan -- --only wooden_sword       → restreint à certains ids (séparés par des virgules)
 * pnpm assets:plan -- --execute --limit 3       → génère réellement (exige OPENAI_API_KEY + budget)
 * NE JAMAIS lancer --execute sans l'accord explicite du Game Director (dépense réelle).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { loadBaseContent } from "@bagabond/content";
import { checkBudget, generateImage, maskKey, planAssets, readImageConfig } from "./lib.ts";

const root = join(import.meta.dirname, "../..");
const outDir = join(root, "apps/web/public/assets/generated");
const manifestPath = join(outDir, "manifest.json");
const args = process.argv.slice(2);
const val = (n: string) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : undefined;
};

const styleGuide = readFileSync(join(root, "docs/art/style-guide.md"), "utf8").split("<!-- PROMPT -->")[1] ?? "";
const manifest: Record<string, string> = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : {};
const cfg = readImageConfig(process.env);
const jobs = planAssets(loadBaseContent(), styleGuide, manifest, {
  only: val("only")?.split(","),
  force: args.includes("--force"),
});
const limit = Number(val("limit") ?? "5");
const budget = Number(process.env.BAGABOND_IMAGE_BUDGET_USD ?? "0");
const check = checkBudget(jobs, cfg, budget, limit);

console.log(`Modèle : ${cfg.model} · ${cfg.size} · qualité ${cfg.quality} · ~${cfg.costPerImageUsd} $/image (estimation)`);
console.log(`Images à générer : ${jobs.length} (limite de cette exécution : ${limit})`);
console.log(`Coût estimé : ${check.estimatedUsd.toFixed(2)} $ · budget autorisé : ${budget.toFixed(2)} $`);
jobs.slice(0, limit).forEach((j) => console.log(`  - ${j.outPath}  (${j.name})`));

if (!args.includes("--execute")) {
  console.log("\nMode planification : aucun appel à OpenAI, aucune dépense.");
  process.exit(0);
}
const key = process.env.OPENAI_API_KEY;
console.log(`Clé OpenAI : ${maskKey(key)}`);
if (!key) {
  console.error("❌ OPENAI_API_KEY absente.");
  process.exit(1);
}
if (!check.ok) {
  console.error(`❌ ${check.reason}`);
  process.exit(1);
}
for (const job of jobs.slice(0, limit)) {
  const png = await generateImage(job, cfg, key);
  const file = join(outDir, job.outPath);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, png);
  manifest[job.outPath] = job.promptHash;
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`✅ ${job.outPath}`);
}
