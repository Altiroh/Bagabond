import { describe, expect, it } from "vitest";
import { createRng, weightedPick } from "../src/index.ts";

describe("rng", () => {
  it("est déterministe pour une graine donnée", () => {
    const a = createRng(42);
    const b = createRng(42);
    expect([a.next(), a.next(), a.next()]).toEqual([b.next(), b.next(), b.next()]);
  });

  it("peut reprendre depuis son état", () => {
    const a = createRng(7);
    a.next();
    const resumed = createRng(a.state());
    expect(resumed.next()).toBe(a.next());
  });

  it("produit des valeurs dans [0,1)", () => {
    const r = createRng(1);
    for (let i = 0; i < 1000; i++) {
      const v = r.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it("weightedPick ignore les poids nuls", () => {
    const r = createRng(3);
    for (let i = 0; i < 200; i++) expect(weightedPick(r, { a: 0, b: 5 })).toBe("b");
    expect(weightedPick(r, { a: 0 })).toBeUndefined();
  });
});
