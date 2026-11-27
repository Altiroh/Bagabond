import type { ItemDef } from "@bagabond/content";
import { rotateShape, shapeSize, type Rotation } from "@bagabond/engine";

export function MiniShape({ shape, rotation = 0 }: { shape: ItemDef["shape"]; rotation?: Rotation }) {
  const cells = rotateShape(shape, rotation);
  const { w, h } = shapeSize(cells);
  const on = new Set(cells.map(([x, y]) => `${x},${y}`));
  const out = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out.push(<i key={`${x},${y}`} className={on.has(`${x},${y}`) ? "on" : ""} />);
  return (
    <span className="mini-shape" style={{ gridTemplateColumns: `repeat(${w}, 7px)` }} aria-hidden="true">
      {out}
    </span>
  );
}

interface Props {
  item: ItemDef;
  price?: number;
  sold?: boolean;
  pressed?: boolean;
  onClick?: () => void;
  testId?: string;
  footer?: React.ReactNode;
}

export function ItemCard({ item, price, sold, pressed, onClick, testId, footer }: Props) {
  return (
    <button
      type="button"
      className={`item-card r-${item.rarity}${sold ? " sold" : ""}`}
      aria-pressed={pressed ?? false}
      onClick={onClick}
      disabled={sold}
      data-testid={testId}
    >
      <span className="ic">{item.icon}</span>
      <span className="nm">{item.name}</span>
      <span className="row small muted" style={{ gap: 6 }}>
        <MiniShape shape={item.shape} />
        {price !== undefined && <span className="num">{price} or</span>}
        {footer}
      </span>
    </button>
  );
}
