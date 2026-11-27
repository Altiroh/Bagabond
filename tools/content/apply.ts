/**
 * Applique un export de l'Atelier de contenu aux fichiers du dépôt.
 *   pnpm content:apply -- chemin/vers/export.json   (accepte aussi un texte contenant un bloc ```json)
 * Le contenu est validé AVANT toute écriture ; rien n'est écrit s'il est invalide.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { COLLECTIONS, validateContent } from "@bagabond/content";

const file = process.argv.slice(2).find((a) => !a.startsWith("--"));
if (!file) {
  console.error("Usage : pnpm content:apply -- <fichier>");
  process.exit(1);
}
let text = readFileSync(file, "utf8");
const fence = text.match(/```json\s*([\s\S]*?)```/);
if (fence) text = fence[1]!;
const result = validateContent(JSON.parse(text));
if (!result.ok) {
  console.error("❌ Export invalide, aucun fichier modifié :");
  result.issues.forEach((i) => console.error(`  - ${i.path} : ${i.message}`));
  process.exit(1);
}
const raw = JSON.parse(text);
const dataDir = join(import.meta.dirname, "../../packages/content/data");
writeFileSync(join(dataDir, "run.json"), JSON.stringify(raw.run, null, 2) + "\n");
for (const col of COLLECTIONS) writeFileSync(join(dataDir, `${col}.json`), JSON.stringify(raw[col], null, 2) + "\n");
console.log("✅ Contenu appliqué. Lancer ensuite : pnpm check");
