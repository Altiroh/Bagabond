import { useState } from "react";
import type { Content } from "@bagabond/content";
import { canPlace, cellsOf, itemDef, type Backpack, type Rotation } from "@bagabond/engine";

export interface HeldItem {
  uid?: string;
  itemId: string;
  rotation: Rotation;
}

interface Props {
  content: Content;
  backpack: Backpack;
  held?: HeldItem;
  selectedUid?: string;
  flashUids?: Set<string>;
  onCellClick?: (x: number, y: number, occupantUid?: string) => void;
  testId?: string;
}

/**
 * Grille du sac. Interaction « prendre puis poser » : cliquer un objet le prend,
 * cliquer une case le pose (la case cliquée = coin haut-gauche de la forme).
 */
export function BackpackGrid({ content, backpack, held, selectedUid, flashUids, onCellClick, testId }: Props) {
  const [hover, setHover] = useState<{ x: number; y: number }>();
  const def = (id: string) => itemDef(content, id);

  const owner = new Map<string, { uid: string; itemId: string; anchor: boolean }>();
  for (const it of backpack.items) {
    cellsOf(it, def(it.itemId)).forEach(([x, y], i) =>
      owner.set(`${x},${y}`, { uid: it.uid, itemId: it.itemId, anchor: i === 0 }),
    );
  }

  let preview = new Set<string>();
  let previewOk = false;
  if (held && hover) {
    const cand = { uid: held.uid, itemId: held.itemId, x: hover.x, y: hover.y, rotation: held.rotation };
    preview = new Set(cellsOf(cand, def(held.itemId)).map(([x, y]) => `${x},${y}`));
    previewOk = canPlace(backpack, def, cand);
  }

  const cells = [];
  for (let y = 0; y < backpack.height; y++) {
    for (let x = 0; x < backpack.width; x++) {
      const k = `${x},${y}`;
      const o = owner.get(k);
      const d = o ? def(o.itemId) : undefined;
      const cls = ["bp-cell"];
      if (d) cls.push("filled", `r-${d.rarity}`);
      if (o && held?.uid === o.uid) cls.push("held");
      if (o && selectedUid === o.uid) cls.push("selected");
      if (o && flashUids?.has(o.uid)) cls.push("flash");
      if (preview.has(k)) cls.push(previewOk ? "preview-ok" : "preview-bad");
      cells.push(
        <button
          key={k}
          type="button"
          className={cls.join(" ")}
          data-testid={`cell-${x}-${y}`}
          aria-label={d ? `${d.name} (case ${x + 1},${y + 1})` : `Case vide ${x + 1},${y + 1}`}
          title={d?.name}
          onMouseEnter={() => setHover({ x, y })}
          onFocus={() => setHover({ x, y })}
          onClick={() => onCellClick?.(x, y, o?.uid)}
        >
          {o?.anchor ? d!.icon : ""}
        </button>,
      );
    }
  }
  return (
    <div className="grid-wrap" onMouseLeave={() => setHover(undefined)}>
      <div
        className="bp-grid"
        data-testid={testId ?? "backpack"}
        style={{ gridTemplateColumns: `repeat(${backpack.width}, var(--cell))` }}
      >
        {cells}
      </div>
    </div>
  );
}
