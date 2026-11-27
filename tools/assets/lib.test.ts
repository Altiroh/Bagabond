import { describe, expect, it, vi } from "vitest";
import { loadBaseContent } from "@bagabond/content";
import { checkBudget, generateImage, maskKey, planAssets, readImageConfig } from "./lib.ts";

const content = loadBaseContent();
const cfg = readImageConfig({});

describe("assets", () => {
  it("planifie une image par objet, classe et ennemi", () => {
    const jobs = planAssets(content, "style", {});
    expect(jobs).toHaveLength(content.items.length + content.classes.length + content.enemies.length);
  });

  it("ne régénère pas une image déjà produite avec le même prompt", () => {
    const first = planAssets(content, "style", {}, { only: ["dagger"] });
    const manifest = { [first[0]!.outPath]: first[0]!.promptHash };
    expect(planAssets(content, "style", manifest, { only: ["dagger"] })).toHaveLength(0);
    expect(planAssets(content, "autre style", manifest, { only: ["dagger"] })).toHaveLength(1);
  });

  it("refuse sans budget ou si le budget est insuffisant", () => {
    const jobs = planAssets(content, "style", {});
    expect(checkBudget(jobs, cfg, 0, 5).ok).toBe(false);
    expect(checkBudget(jobs, { ...cfg, costPerImageUsd: 1 }, 2, 5).ok).toBe(false);
    expect(checkBudget(jobs, { ...cfg, costPerImageUsd: 0.02 }, 1, 5).ok).toBe(true);
  });

  it("ne révèle jamais la clé en clair", () => {
    const masked = maskKey("sk-abcdefghijklmnopqrstuvwxyz123456");
    expect(masked).not.toContain("abcdefghij");
    expect(maskKey(undefined)).toBe("(absente)");
  });

  it("appelle l'API avec la clé dans l'en-tête uniquement", async () => {
    const job = planAssets(content, "style", {}, { only: ["dagger"] })[0]!;
    const fake = vi.fn(async () => new Response(JSON.stringify({ data: [{ b64_json: Buffer.from("png").toString("base64") }] })));
    const out = await generateImage(job, cfg, "sk-test", fake as unknown as typeof fetch);
    expect(out.toString()).toBe("png");
    const [, init] = fake.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer sk-test");
    expect(String(init.body)).not.toContain("sk-test");
  });
});
