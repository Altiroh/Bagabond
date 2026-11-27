/**
 * Générateur pseudo-aléatoire déterministe (mulberry32).
 * Toute l'aléatoire du moteur passe par ici : même graine => même partie.
 * L'état tient dans un entier, ce qui rend les parties sérialisables.
 */
export interface Rng {
  /** Flottant dans [0, 1). */
  next(): number;
  /** Entier dans [0, max). */
  int(max: number): number;
  /** Élément au hasard d'un tableau non vide. */
  pick<T>(arr: readonly T[]): T;
  /** État courant, pour sauvegarder et reprendre. */
  state(): number;
}

export function createRng(seed: number): Rng {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (max) => Math.floor(next() * max),
    pick: (arr) => {
      if (arr.length === 0) throw new Error("pick sur un tableau vide");
      return arr[Math.floor(next() * arr.length)]!;
    },
    state: () => a,
  };
}

/** Tirage pondéré : renvoie la clé choisie. */
export function weightedPick<K extends string>(rng: Rng, weights: Partial<Record<K, number>>): K | undefined {
  const entries = Object.entries(weights).filter(([, w]) => (w as number) > 0) as [K, number][];
  const total = entries.reduce((s, [, w]) => s + w, 0);
  if (total <= 0) return undefined;
  let roll = rng.next() * total;
  for (const [k, w] of entries) {
    roll -= w;
    if (roll < 0) return k;
  }
  return entries[entries.length - 1]![0];
}
