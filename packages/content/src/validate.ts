import { ContentSchema, type Content, COLLECTIONS } from "./schema.ts";

export interface ValidationIssue {
  path: string;
  message: string;
}

export type ValidationResult =
  | { ok: true; content: Content; issues: [] }
  | { ok: false; content?: Content; issues: ValidationIssue[] };

/** Valide la structure (zod) puis la cohérence (références, doublons, formes). */
export function validateContent(raw: unknown): ValidationResult {
  const parsed = ContentSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    };
  }
  const content = parsed.data;
  const issues = checkReferences(content);
  if (issues.length > 0) return { ok: false, content, issues };
  return { ok: true, content, issues: [] };
}

export function checkReferences(c: Content): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const ids: Record<string, Set<string>> = {};
  for (const col of COLLECTIONS) {
    const set = new Set<string>();
    (c[col] as { id: string }[]).forEach((e, i) => {
      if (set.has(e.id)) issues.push({ path: `${col}.${i}.id`, message: `id en double : ${e.id}` });
      set.add(e.id);
    });
    ids[col] = set;
  }
  const items = ids.items!;
  const skills = ids.skills!;
  const classes = ids.classes!;
  const ref = (set: Set<string>, id: string, path: string, kind: string) => {
    if (!set.has(id)) issues.push({ path, message: `${kind} inconnu : ${id}` });
  };

  c.classes.forEach((cl, i) => {
    cl.startingItems.forEach((it, j) => ref(items, it, `classes.${i}.startingItems.${j}`, "objet"));
    cl.skills.forEach((s, j) => ref(skills, s, `classes.${i}.skills.${j}`, "compétence"));
  });
  c.items.forEach((it, i) => {
    it.classes?.forEach((cl, j) => ref(classes, cl, `items.${i}.classes.${j}`, "classe"));
    const seen = new Set<string>();
    it.shape.forEach(([x, y], j) => {
      const k = `${x},${y}`;
      if (seen.has(k)) issues.push({ path: `items.${i}.shape.${j}`, message: `case en double ${k}` });
      seen.add(k);
    });
    if (!it.shape.some(([x, y]) => x === 0 && y === 0))
      issues.push({ path: `items.${i}.shape`, message: "la forme doit contenir la case [0,0]" });
  });
  c.enemies.forEach((en, i) => {
    en.items.forEach((it, j) => ref(items, it, `enemies.${i}.items.${j}`, "objet"));
    en.skills.forEach((s, j) => ref(skills, s, `enemies.${i}.skills.${j}`, "compétence"));
  });
  c.recipes.forEach((r, i) => {
    r.inputs.forEach((it, j) => ref(items, it, `recipes.${i}.inputs.${j}`, "objet"));
    ref(items, r.output, `recipes.${i}.output`, "objet");
  });
  c.events.forEach((ev, i) =>
    ev.choices.forEach((ch, j) =>
      ch.outcomes.forEach((o, k) => {
        if (o.type === "item") ref(items, o.itemId, `events.${i}.choices.${j}.outcomes.${k}`, "objet");
      }),
    ),
  );
  c.run.rounds.forEach((r, i) => {
    const pool = c.enemies.filter((e) => e.tier === r.enemyTier && e.boss === r.boss);
    if (pool.length === 0)
      issues.push({
        path: `run.rounds.${i}`,
        message: `aucun ennemi de palier ${r.enemyTier}${r.boss ? " (boss)" : ""}`,
      });
  });
  if (c.run.rounds.some((r) => r.event) && c.events.length === 0)
    issues.push({ path: "events", message: "des manches demandent un événement mais aucun n'existe" });
  return issues;
}
