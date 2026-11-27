import type { ItemDef } from "@bagabond/content";
import { itemRules, rarityLabel } from "../lib/format.ts";
import { MiniShape } from "./ItemCard.tsx";

export function ItemDetails({ item, children }: { item?: ItemDef; children?: React.ReactNode }) {
  if (!item)
    return <p className="muted small">Sélectionne un objet pour voir ses effets. Touche R pour le faire pivoter.</p>;
  return (
    <div className="details" data-testid="item-details">
      <div className="row">
        <span style={{ fontSize: "2rem" }}>{item.icon}</span>
        <div>
          <h3>{item.name}</h3>
          <span className={`small t-${item.rarity}`}>{rarityLabel[item.rarity]}</span>{" "}
          <span className="small muted num">· {item.price} or</span>
        </div>
        <span style={{ marginLeft: "auto" }}><MiniShape shape={item.shape} /></span>
      </div>
      <ul className="small">
        {itemRules(item).map((r) => (
          <li key={r}>{r}</li>
        ))}
        {itemRules(item).length === 0 && <li className="muted">{item.description || "Aucun effet propre."}</li>}
      </ul>
      <div className="row">{item.tags.map((t) => <span key={t} className="tag">{t}</span>)}</div>
      {children}
    </div>
  );
}
