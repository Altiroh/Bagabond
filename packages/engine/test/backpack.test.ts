import { describe, expect, it } from "vitest";
import { adjacency, canPlace, findFreeSpot, rotateShape, type Backpack } from "../src/index.ts";

const shapes: Record<string, { shape: [number, number][] }> = {
  bar: { shape: [[0, 0], [0, 1], [0, 2]] },
  dot: { shape: [[0, 0]] },
  sq: { shape: [[0, 0], [1, 0], [0, 1], [1, 1]] },
};
const def = (id: string) => shapes[id]!;

describe("backpack", () => {
  it("fait tourner une forme et la recale en (0,0)", () => {
    expect(rotateShape([[0, 0], [0, 1], [0, 2]], 1)).toEqual([[2, 0], [1, 0], [0, 0]]);
    expect(rotateShape([[0, 0], [0, 1], [0, 2]], 2)).toEqual([[0, 2], [0, 1], [0, 0]]);
  });

  it("refuse les placements hors du sac ou superposés", () => {
    const bp: Backpack = { width: 3, height: 3, items: [{ uid: "a", itemId: "sq", x: 0, y: 0, rotation: 0 }] };
    expect(canPlace(bp, def, { itemId: "dot", x: 2, y: 2, rotation: 0 })).toBe(true);
    expect(canPlace(bp, def, { itemId: "dot", x: 1, y: 1, rotation: 0 })).toBe(false);
    expect(canPlace(bp, def, { itemId: "bar", x: 2, y: 1, rotation: 0 })).toBe(false);
    expect(canPlace(bp, def, { itemId: "bar", x: 0, y: 2, rotation: 1 })).toBe(true);
  });

  it("ignore l'objet déplacé lui-même", () => {
    const bp: Backpack = { width: 3, height: 3, items: [{ uid: "a", itemId: "sq", x: 0, y: 0, rotation: 0 }] };
    expect(canPlace(bp, def, { uid: "a", itemId: "sq", x: 1, y: 1, rotation: 0 })).toBe(true);
  });

  it("trouve une place libre en essayant les rotations", () => {
    const bp: Backpack = { width: 3, height: 1, items: [] };
    expect(findFreeSpot(bp, def, "bar")).toEqual({ x: 0, y: 0, rotation: 1 });
    bp.items.push({ uid: "x", itemId: "dot", x: 1, y: 0, rotation: 0 });
    expect(findFreeSpot(bp, def, "bar")).toBeUndefined();
  });

  it("calcule l'adjacence par arête (pas en diagonale)", () => {
    const bp: Backpack = {
      width: 4,
      height: 4,
      items: [
        { uid: "a", itemId: "dot", x: 0, y: 0, rotation: 0 },
        { uid: "b", itemId: "dot", x: 1, y: 0, rotation: 0 },
        { uid: "c", itemId: "dot", x: 2, y: 1, rotation: 0 },
      ],
    };
    const adj = adjacency(bp, def);
    expect([...adj.get("a")!]).toEqual(["b"]);
    expect(adj.get("c")!.size).toBe(0);
  });
});
