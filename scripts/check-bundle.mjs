// Vérifie qu'aucune chaîne ressemblant à un secret n'a fui dans le build du client web.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2] ?? "apps/web/dist";
const patterns = [/sk-[A-Za-z0-9_-]{20,}/, /OPENAI_API_KEY/, /BAGABOND_IMAGE_BUDGET/];
const files = [];
const walk = (d) => readdirSync(d).forEach((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : files.push(join(d, f))));
walk(dir);
const hits = files.flatMap((f) => patterns.filter((p) => p.test(readFileSync(f, "utf8"))).map((p) => `${f} : ${p}`));
if (hits.length) {
  console.error("❌ Secret potentiel dans le build :\n" + hits.join("\n"));
  process.exit(1);
}
console.log(`✅ ${files.length} fichiers vérifiés, aucun secret.`);
