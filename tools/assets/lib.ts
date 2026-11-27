import { createHash } from "node:crypto";
import type { Content } from "@bagabond/content";

/**
 * Génération d'illustrations via l'API d'images OpenAI — logique pure et testable.
 * Règles de sécurité :
 *  - la clé n'est lue que depuis l'environnement du processus Node (jamais dans le client web) ;
 *  - par défaut on ne fait QUE planifier (aucun appel, aucune dépense) ;
 *  - l'exécution exige --execute ET un budget explicite couvrant le coût estimé.
 */
export interface AssetJob {
  kind: "items" | "classes" | "enemies";
  id: string;
  name: string;
  prompt: string;
  promptHash: string;
  outPath: string;
}

export interface ImageConfig {
  model: string;
  size: string;
  quality: string;
  costPerImageUsd: number;
}

export function readImageConfig(env: NodeJS.ProcessEnv): ImageConfig {
  return {
    model: env.BAGABOND_IMAGE_MODEL || "gpt-image-1",
    size: env.BAGABOND_IMAGE_SIZE || "1024x1024",
    quality: env.BAGABOND_IMAGE_QUALITY || "low",
    // Estimation PROVISOIRE, à vérifier sur la grille tarifaire OpenAI avant toute exécution.
    costPerImageUsd: Number(env.BAGABOND_IMAGE_COST_USD || "0.02"),
  };
}

export function buildPrompt(styleGuide: string, subject: string): string {
  return `${styleGuide.trim()}\n\nSujet : ${subject.trim()}`;
}

export function planAssets(content: Content, styleGuide: string, existing: Record<string, string>, opts: { only?: string[]; force?: boolean } = {}): AssetJob[] {
  const jobs: AssetJob[] = [];
  const add = (kind: AssetJob["kind"], e: { id: string; name: string; description?: string; art?: { prompt?: string } }) => {
    if (opts.only && !opts.only.includes(e.id)) return;
    const subject = e.art?.prompt ?? `${e.name}. ${e.description ?? ""}`;
    const prompt = buildPrompt(styleGuide, subject);
    const promptHash = createHash("sha256").update(prompt).digest("hex").slice(0, 16);
    const outPath = `${kind}/${e.id}.png`;
    if (!opts.force && existing[outPath] === promptHash) return; // déjà généré avec ce prompt
    jobs.push({ kind, id: e.id, name: e.name, prompt, promptHash, outPath });
  };
  content.items.forEach((e) => add("items", e));
  content.classes.forEach((e) => add("classes", e));
  content.enemies.forEach((e) => add("enemies", e));
  return jobs;
}

export type BudgetCheck = { ok: true; estimatedUsd: number } | { ok: false; estimatedUsd: number; reason: string };

export function checkBudget(jobs: AssetJob[], cfg: ImageConfig, budgetUsd: number, limit: number): BudgetCheck {
  const estimatedUsd = Math.min(jobs.length, limit) * cfg.costPerImageUsd;
  if (!(budgetUsd > 0)) return { ok: false, estimatedUsd, reason: "Aucun budget défini (BAGABOND_IMAGE_BUDGET_USD)." };
  if (estimatedUsd > budgetUsd)
    return { ok: false, estimatedUsd, reason: `Coût estimé ${estimatedUsd.toFixed(2)} $ > budget ${budgetUsd.toFixed(2)} $.` };
  return { ok: true, estimatedUsd };
}

/** Masque une clé pour l'affichage (on ne l'imprime jamais en clair). */
export function maskKey(key: string | undefined): string {
  if (!key) return "(absente)";
  return `${key.slice(0, 3)}…${key.slice(-2)} (${key.length} caractères)`;
}

export async function generateImage(job: AssetJob, cfg: ImageConfig, apiKey: string, fetchImpl: typeof fetch = fetch): Promise<Buffer> {
  const res = await fetchImpl("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model: cfg.model, prompt: job.prompt, size: cfg.size, quality: cfg.quality, n: 1 }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`OpenAI a répondu ${res.status} pour ${job.id} : ${text.slice(0, 300)}`);
  }
  const json = (await res.json()) as { data?: { b64_json?: string }[] };
  const b64 = json.data?.[0]?.b64_json;
  if (!b64) throw new Error(`Réponse sans image pour ${job.id}`);
  return Buffer.from(b64, "base64");
}
