import { useEffect, useState } from "react";
import type { Content } from "@bagabond/content";
import {
  availableRecipes,
  classDef,
  enemyDef,
  eventDef,
  isChoiceAffordable,
  itemDef,
  maxHp,
  recipeDef,
  sellPrice,
  type RunState,
  type Rotation,
} from "@bagabond/engine";
import { BackpackGrid, type HeldItem } from "../components/BackpackGrid.tsx";
import { ItemCard } from "../components/ItemCard.tsx";
import { ItemDetails } from "../components/ItemDetails.tsx";
import { CombatReplay } from "../components/CombatReplay.tsx";
import { loadSavedRun, useRun } from "./useRun.ts";

export function Game({ content }: { content: Content }) {
  const run = useRun(content);
  const { state } = run;
  return (
    <>
      {!state && <TitleScreen content={content} onStart={run.start} onResume={run.resume} />}
      {state && state.phase !== "shop" && state.phase !== "combat" && state.phase !== "event" && (
        <EndScreen content={content} state={state} onRestart={run.quit} />
      )}
      {state && state.phase === "shop" && <ShopScreen content={content} state={state} run={run} />}
      {state && state.phase === "combat" && <CombatScreen content={content} state={state} onContinue={() => run.dispatch({ type: "continue" })} />}
      {state && state.phase === "event" && <EventScreen content={content} state={state} onChoose={(i) => run.dispatch({ type: "chooseEvent", choiceIndex: i })} />}
      {run.error && <div className="toast" role="alert">{run.error}</div>}
    </>
  );
}

function TitleScreen({ content, onStart, onResume }: { content: Content; onStart: (id: string) => void; onResume: (s: RunState) => void }) {
  const saved = loadSavedRun();
  const savedValid = saved && saved.classId && content.classes.some((c) => c.id === saved.classId);
  return (
    <div className="title-screen">
      <div className="stack">
        <h1>Choisis ton aventurier</h1>
        <p className="muted">
          Remplis ton sac, organise-le, et laisse-le combattre à ta place. {content.run.rounds.length} manches, {content.run.lives} vies, un boss au bout.
        </p>
      </div>
      {savedValid && (
        <div className="panel row">
          <span>
            Partie en cours : <b>{classDef(content, saved.classId).name}</b>, manche {saved.round + 1}.
          </span>
          <button className="btn primary" type="button" data-testid="resume" onClick={() => onResume(saved)}>
            Reprendre
          </button>
        </div>
      )}
      <div className="class-grid">
        {content.classes.map((c) => (
          <button key={c.id} type="button" className="panel class-card" data-testid={`class-${c.id}`} onClick={() => onStart(c.id)}>
            <span className="icon">{c.icon}</span>
            <h2>{c.name}</h2>
            <p className="muted">{c.description}</p>
            <span className="small num">{c.baseHp} PV · {c.startingGold} or · sac {c.backpack.width}×{c.backpack.height}</span>
            <span className="small">
              Départ : {c.startingItems.map((i) => itemDef(content, i).icon + " " + itemDef(content, i).name).join(", ")}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Hud({ content, state }: { content: Content; state: RunState }) {
  const cls = classDef(content, state.classId);
  return (
    <div className="hud" data-testid="hud">
      <span className="stat"><span style={{ fontSize: "1.5rem" }}>{cls.icon}</span> <b style={{ fontFamily: "var(--f-display)" }}>{cls.name}</b></span>
      <span className="stat"><span className="label">Manche</span> <b data-testid="round">{state.round + 1}/{content.run.rounds.length}</b></span>
      <span className="rounds" aria-hidden="true">
        {content.run.rounds.map((r, i) => (
          <span key={i} className={[i < state.round ? "done" : "", i === state.round ? "now" : "", r.boss ? "boss" : ""].join(" ")} />
        ))}
      </span>
      <span className="stat"><span className="label">Vies</span> <b data-testid="lives">{"♥".repeat(Math.max(0, state.lives))}</b></span>
      <span className="stat"><span className="label">Or</span> <b data-testid="gold">{state.gold}</b></span>
      <span className="stat"><span className="label">PV max</span> <b>{maxHp(content, state)}</b></span>
      <span className="stat"><span className="label">Bilan</span> <b>{state.wins}V – {state.losses}D</b></span>
    </div>
  );
}

type Selection = { kind: "offer"; index: number } | { kind: "owned"; uid: string };

function ShopScreen({ content, state, run }: { content: Content; state: RunState; run: ReturnType<typeof useRun> }) {
  const [held, setHeld] = useState<HeldItem>();
  const [sel, setSel] = useState<Selection>();
  const roundCfg = content.run.rounds[state.round]!;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "r" || e.key === "R") setHeld((h) => (h ? { ...h, rotation: (((h.rotation + 1) % 4) as Rotation) } : h));
      if (e.key === "Escape") setHeld(undefined);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const ownedItemId = (uid: string) =>
    state.backpack.items.find((i) => i.uid === uid)?.itemId ?? state.stash.find((i) => i.uid === uid)?.itemId;

  const pick = (uid: string) => {
    const placed = state.backpack.items.find((i) => i.uid === uid);
    const itemId = ownedItemId(uid);
    if (!itemId) return;
    setHeld({ uid, itemId, rotation: placed?.rotation ?? 0 });
    setSel({ kind: "owned", uid });
  };

  const onCell = (x: number, y: number, occupant?: string) => {
    if (held?.uid && (!occupant || occupant === held.uid)) {
      if (run.dispatch({ type: "place", uid: held.uid, x, y, rotation: held.rotation })) setHeld(undefined);
      return;
    }
    if (held?.uid && occupant) {
      run.setError("Case occupée.");
      return;
    }
    if (occupant) pick(occupant);
  };

  const selectedItem =
    sel?.kind === "offer" ? itemDef(content, state.shop[sel.index]!.itemId) : sel?.kind === "owned" && ownedItemId(sel.uid) ? itemDef(content, ownedItemId(sel.uid)!) : undefined;
  const recipes = availableRecipes(content, state);
  const selectedUid = sel?.kind === "owned" && ownedItemId(sel.uid) ? sel.uid : undefined;

  return (
    <div>
      <Hud content={content} state={state} />
      <div className="shop-layout">
        <div className="stack">
          <div className="panel">
            <div className="panel-title">
              <h2>Sac</h2>
              <span className="small muted">
                {held ? "Clique une case pour poser · R pour pivoter · Échap pour annuler" : "Clique un objet pour le déplacer"}
              </span>
            </div>
            <BackpackGrid content={content} backpack={state.backpack} held={held} selectedUid={selectedUid} onCellClick={onCell} />
            <div className="row" style={{ marginTop: 10 }}>
              <button className="btn" type="button" disabled={!held} onClick={() => setHeld((h) => h && { ...h, rotation: (((h.rotation + 1) % 4) as Rotation) })}>
                ⟳ Pivoter
              </button>
              <button className="btn" type="button" data-testid="to-stash" disabled={!selectedUid || !state.backpack.items.some((i) => i.uid === selectedUid)}
                onClick={() => { if (selectedUid && run.dispatch({ type: "unplace", uid: selectedUid })) setHeld(undefined); }}>
                Ranger en réserve
              </button>
              <button className="btn danger" type="button" data-testid="sell" disabled={!selectedUid}
                onClick={() => { if (selectedUid && run.dispatch({ type: "sell", uid: selectedUid })) { setHeld(undefined); setSel(undefined); } }}>
                Vendre{selectedUid && ownedItemId(selectedUid) ? ` (+${sellPrice(content, ownedItemId(selectedUid)!)} or)` : ""}
              </button>
            </div>
          </div>
          <div className="panel">
            <div className="panel-title"><h3>Réserve</h3><span className="small muted">Les objets en réserve ne combattent pas.</span></div>
            <div className="item-list" data-testid="stash">
              {state.stash.map((o) => (
                <ItemCard key={o.uid} item={itemDef(content, o.itemId)} pressed={held?.uid === o.uid} onClick={() => pick(o.uid)} testId={`stash-${o.itemId}`} />
              ))}
              {state.stash.length === 0 && <span className="muted small">Vide.</span>}
            </div>
          </div>
          {recipes.length > 0 && (
            <div className="panel">
              <h3>Recettes disponibles</h3>
              <div className="row" style={{ marginTop: 8 }}>
                {recipes.map((r) => {
                  const rec = recipeDef(content, r.recipeId);
                  const out = itemDef(content, rec.output);
                  return (
                    <button key={r.recipeId} className="btn" type="button" data-testid={`craft-${r.recipeId}`}
                      onClick={() => { run.dispatch({ type: "craft", recipeId: r.recipeId }); setHeld(undefined); setSel(undefined); }}>
                      {rec.inputs.map((i) => itemDef(content, i).icon).join(" + ")} → {out.icon} {out.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        <div className="stack">
          <div className="panel">
            <div className="panel-title">
              <h2>Boutique</h2>
              <button className="btn" type="button" data-testid="reroll" disabled={state.gold < content.run.rerollCost} onClick={() => run.dispatch({ type: "reroll" })}>
                Relancer ({content.run.rerollCost} or)
              </button>
            </div>
            <div className="item-list" data-testid="shop">
              {state.shop.map((o, i) => (
                <ItemCard key={i} item={itemDef(content, o.itemId)} price={o.price} sold={o.sold}
                  pressed={sel?.kind === "offer" && sel.index === i} onClick={() => setSel({ kind: "offer", index: i })} testId={`offer-${i}`} />
              ))}
            </div>
          </div>
          <div className="panel">
            <ItemDetails item={selectedItem}>
              {sel?.kind === "offer" && !state.shop[sel.index]!.sold && (
                <button className="btn primary" type="button" data-testid="buy" disabled={state.gold < state.shop[sel.index]!.price}
                  onClick={() => { if (run.dispatch({ type: "buy", offerIndex: sel.index })) setSel(undefined); }}>
                  Acheter ({state.shop[sel.index]!.price} or)
                </button>
              )}
            </ItemDetails>
          </div>
          <div className="panel stack">
            <span className="small muted">
              Prochain adversaire : palier {roundCfg.enemyTier}{roundCfg.boss ? " — BOSS" : ""}
            </span>
            <button className="btn primary big" type="button" data-testid="start-combat" onClick={() => { setHeld(undefined); run.dispatch({ type: "startCombat" }); }}>
              Combattre ⚔
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CombatScreen({ content, state, onContinue }: { content: Content; state: RunState; onContinue: () => void }) {
  const [done, setDone] = useState(false);
  const c = state.lastCombat!;
  const enemy = enemyDef(content, c.enemyId);
  // Tant que la relecture n'est pas finie, on affiche l'état d'avant combat (pas de divulgâchage).
  const before: RunState = done
    ? state
    : {
        ...state,
        gold: state.gold - c.goldEarned,
        wins: state.wins - (c.won ? 1 : 0),
        losses: state.losses - (c.won ? 0 : 1),
        lives: state.lives + (c.won ? 0 : 1),
      };
  return (
    <div className="stack">
      <Hud content={content} state={before} />
      <h2>Manche {c.round + 1} : {enemy.icon} {enemy.name}{enemy.boss ? " (boss)" : ""}</h2>
      <CombatReplay result={c.result} onDone={() => setDone(true)} />
      {done && (
        <div className="panel row" data-testid="combat-result">
          <span className={`result-banner ${c.won ? "win" : "lose"}`}>{c.won ? "Victoire" : c.draw ? "Égalité (défaite)" : "Défaite"}</span>
          <span className="muted">{c.won ? `+${c.goldEarned} or` : "−1 vie"}</span>
          <button className="btn primary big" type="button" data-testid="continue" style={{ marginLeft: "auto" }} onClick={onContinue}>
            Continuer
          </button>
        </div>
      )}
    </div>
  );
}

function EventScreen({ content, state, onChoose }: { content: Content; state: RunState; onChoose: (i: number) => void }) {
  const ev = eventDef(content, state.pendingEventId!);
  return (
    <div className="stack" style={{ maxWidth: 640 }}>
      <Hud content={content} state={state} />
      <div className="panel stack" data-testid="event">
        <span style={{ fontSize: "2.5rem" }}>{ev.icon}</span>
        <h2>{ev.title}</h2>
        <p>{ev.text}</p>
        <div className="stack">
          {ev.choices.map((ch, i) => (
            <button key={i} className="btn" type="button" data-testid={`choice-${i}`} disabled={!isChoiceAffordable(state, ch.outcomes)} onClick={() => onChoose(i)}>
              {ch.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function EndScreen({ content, state, onRestart }: { content: Content; state: RunState; onRestart: () => void }) {
  const win = state.phase === "victory";
  return (
    <div className="panel stack" style={{ maxWidth: 640 }} data-testid="end-screen">
      <span className={`result-banner ${win ? "win" : "lose"}`}>{win ? "Run gagnée !" : "Run terminée"}</span>
      <p>
        {classDef(content, state.classId).name} · manche {state.round + 1}/{content.run.rounds.length} · {state.wins} victoires, {state.losses} défaites.
      </p>
      <p className="small muted">Sac final : {state.backpack.items.map((i) => itemDef(content, i.itemId).icon).join(" ") || "vide"}</p>
      <p className="small muted num">Graine de la run : {state.seed}</p>
      <button className="btn primary" type="button" data-testid="restart" onClick={onRestart}>Nouvelle partie</button>
    </div>
  );
}
