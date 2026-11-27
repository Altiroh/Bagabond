import { rawContent, validateContent } from "../src/index.ts";

const result = validateContent(rawContent);
if (!result.ok) {
  console.error("❌ Contenu invalide :");
  for (const i of result.issues) console.error(`  - ${i.path || "(racine)"} : ${i.message}`);
  process.exit(1);
}
const c = result.content;
console.log(
  `✅ Contenu valide — ${c.classes.length} classes, ${c.items.length} objets, ${c.skills.length} compétences, ` +
    `${c.enemies.length} ennemis, ${c.recipes.length} recettes, ${c.events.length} événements.`,
);
