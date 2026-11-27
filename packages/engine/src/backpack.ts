import type { ItemDef } from "@bagabond/content";

export type Rotation = 0 | 1 | 2 | 3;
export type Cell = readonly [number, number];

export interface PlacedItem {
  uid: string;
  itemId: string;
  x: number;
  y: number;
  rotation: Rotation;
}

export interface Backpack {
  width: number;
  height: number;
  items: PlacedItem[];
}

/** Fait tourner une forme de 90° × rotation (sens horaire) et la recale en (0,0). */
export function rotateShape(shape: readonly Cell[], rotation: Rotation): Cell[] {
  let cells: [number, number][] = shape.map(([x, y]) => [x, y]);
  for (let r = 0; r < rotation; r++) cells = cells.map(([x, y]) => [-y, x]);
  const minX = Math.min(...cells.map((c) => c[0]));
  const minY = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => [x - minX, y - minY] as const);
}

export function shapeSize(shape: readonly Cell[]): { w: number; h: number } {
  return {
    w: Math.max(...shape.map((c) => c[0])) + 1,
    h: Math.max(...shape.map((c) => c[1])) + 1,
  };
}

export function cellsOf(p: Pick<PlacedItem, "x" | "y" | "rotation">, def: Pick<ItemDef, "shape">): Cell[] {
  return rotateShape(def.shape, p.rotation).map(([x, y]) => [x + p.x, y + p.y] as const);
}

type DefLookup = (itemId: string) => Pick<ItemDef, "shape">;

/** Carte case -> uid de l'objet qui l'occupe. */
export function occupancy(bp: Backpack, def: DefLookup, ignoreUid?: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const it of bp.items) {
    if (it.uid === ignoreUid) continue;
    for (const [x, y] of cellsOf(it, def(it.itemId))) map.set(`${x},${y}`, it.uid);
  }
  return map;
}

export function canPlace(
  bp: Backpack,
  def: DefLookup,
  candidate: Pick<PlacedItem, "itemId" | "x" | "y" | "rotation"> & { uid?: string },
): boolean {
  const occ = occupancy(bp, def, candidate.uid);
  return fits(bp, occ, rotateShape(def(candidate.itemId).shape, candidate.rotation), candidate.x, candidate.y);
}

function fits(bp: Backpack, occ: Map<string, string>, shape: readonly Cell[], ox: number, oy: number): boolean {
  for (const [cx, cy] of shape) {
    const x = cx + ox;
    const y = cy + oy;
    if (x < 0 || y < 0 || x >= bp.width || y >= bp.height || occ.has(`${x},${y}`)) return false;
  }
  return true;
}

/** Première position libre (ligne par ligne, toutes rotations). */
export function findFreeSpot(
  bp: Backpack,
  def: DefLookup,
  itemId: string,
): { x: number; y: number; rotation: Rotation } | undefined {
  const occ = occupancy(bp, def);
  const shape = def(itemId).shape;
  for (const rotation of [0, 1, 2, 3] as Rotation[]) {
    const rotated = rotateShape(shape, rotation);
    for (let y = 0; y < bp.height; y++) {
      for (let x = 0; x < bp.width; x++) {
        if (fits(bp, occ, rotated, x, y)) return { x, y, rotation };
      }
    }
  }
  return undefined;
}

/** Voisinage par arête partagée : uid -> uids adjacents. */
export function adjacency(bp: Backpack, def: DefLookup): Map<string, Set<string>> {
  const occ = occupancy(bp, def);
  const result = new Map<string, Set<string>>();
  for (const it of bp.items) {
    const set = new Set<string>();
    for (const [x, y] of cellsOf(it, def(it.itemId))) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const other = occ.get(`${x + dx},${y + dy}`);
        if (other && other !== it.uid) set.add(other);
      }
    }
    result.set(it.uid, set);
  }
  return result;
}
