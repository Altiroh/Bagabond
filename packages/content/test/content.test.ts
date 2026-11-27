import { describe, expect, it } from "vitest";
import { loadBaseContent, rawContent, validateContent } from "../src/index.ts";

describe("contenu", () => {
  it("le contenu de base est valide", () => {
    const r = validateContent(rawContent);
    expect(r.issues).toEqual([]);
    expect(r.ok).toBe(true);
  });

  it("détecte une référence vers un objet inconnu", () => {
    const c = structuredClone(loadBaseContent());
    c.classes[0]!.startingItems = ["objet_fantome"];
    const r = validateContent(c);
    expect(r.ok).toBe(false);
    expect(r.issues.some((i) => i.message.includes("objet_fantome"))).toBe(true);
  });

  it("détecte un id en double", () => {
    const c = structuredClone(loadBaseContent());
    c.items.push({ ...c.items[0]! });
    expect(validateContent(c).issues.some((i) => i.message.includes("double"))).toBe(true);
  });

  it("refuse un prix négatif", () => {
    const c = structuredClone(loadBaseContent());
    c.items[0]!.price = -1;
    expect(validateContent(c).ok).toBe(false);
  });

  it("exige un ennemi pour chaque manche", () => {
    const c = structuredClone(loadBaseContent());
    c.enemies = c.enemies.filter((e) => !e.boss);
    expect(validateContent(c).issues.some((i) => i.path.startsWith("run.rounds"))).toBe(true);
  });
});
