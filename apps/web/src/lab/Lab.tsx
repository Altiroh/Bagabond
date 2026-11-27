import { useEffect, useMemo, useState } from "react";
import type { Content } from "@bagabond/content";
import {
  buildBackpackCombatant,
  buildEnemyCombatant,
  canPlace,
  simulateCombat,
  simulateMatchup,
  type Backpack,
  type CombatResult,
  type MatchupReport,
  type Rotation,
} from "@bagabond/engine";
import { BackpackGrid, type HeldItem } from "../components/BackpackGrid.tsx";
import { ItemCard } from "../components/ItemCard.tsx";
import { ItemDetails } from "../components/ItemDetails.tsx";
import { CombatReplay } from "../components/CombatReplay.tsx";
import { rarityLabel } from "../lib/format.ts";

const pct = (x: number) => `${Math.round(x * 100)} %`;

/**
 * Laboratoire de combat : construire librement un sac (tous les objets, y compris ceux
 * de recette), choisir une classe et un adversaire, puis rejouer un combat ou en simuler des centaines.
 */
export function Lab({ content }: { content: Content }) {
  const [classId, setClassId] = useState(content.classes[0]!.id);
  const cls = content.classes.find((c) => c.id === classId) ?? content.classes[0]!;
  const [hpBonus, setHpBonus] = useState(0);
  const [useSkills, setUseSkills] = useState(true);
  const [bp, setBp] = useState<Backpack>({ width: cls.backpack.width, height: cls.backpack.height, items: [] });
  const [held, setHeld] = useState<HeldItem>();
  const [inspect, setInspect] = useState<string>();
  const [enemyId, setEnemyId] = useState(content.enemies[0]!.id);
  const [fights, setFights] = useState(300);
  const [replay, setReplay] = useState<CombatResult>();
  const [report, setReport] = useState<MatchupReport>();
  const [matrix, setMatrix] = useState<{ enemyId: string; r: MatchupReport }[]>();
  const [uidCounter, setUidCounter] = useState(1);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    setBp((b) => ({ ...b, width: cls.backpack.width, height: cls.backpack.height, items: b.items.filter((i) => canPlace({ ...b, width: cls.backpack.width, height: cls.backpack.height }, (id) => content.items.find((x) => x.id === id)!, i)) }));
  }, [classId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "r" || e.key === "R") && !(e.target instanceof HTMLInputElement)) setHeld((h) => (h ? { ...h, rotation: (((h.rotation + 1) % 4) as Rotation) } : h));
      if (e.key === "Escape") setHeld(undefined);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const def = (id: string) => content.items.find((x) => x.id === id)!;
  const player = useMemo(
    () => buildBackpackCombatant(content, { name: cls.name, icon: cls.icon, maxHp: cls.baseHp + hpBonus, backpack: bp, skills: useSkills ? cls.skills : [] }),
    [content, cls, hpBonus, bp, useSkills],
  );

  const onCell = (x: number, y: number, occupant?: string) => {
    if (held) {
      const uid = held.uid ?? `lab${uidCounter}`;
      const cand = { uid, itemId: held.itemId, x, y, rotation: held.rotation };
      if (occupant && occupant !== held.uid) return;
      if (!canPlace(bp, def, cand)) return;
      setBp({ ...bp, items: [...bp.items.filter((i) => i.uid !== uid), cand] });
      if (!held.uid) setUidCounter(uidCounter + 1);
      setHeld(undefined);
      return;
    }
    if (occupant) {
      const it = bp.items.find((i) => i.uid === occupant)!;
      setHeld({ uid: it.uid, itemId: it.itemId, rotation: it.rotation });
      setInspect(it.itemId);
    }
  };

  const items = content.items.filter((i) => i.name.toLowerCase().includes(filter.toLowerCase()));

  return (
    <div className="stack">
      <div className="stack">
        <h1>Laboratoire de combat</h1>
        <p className="muted">Compose un sac librement, choisis un adversaire, puis rejoue un combat ou simule-en des centaines. Rien ici n'affecte ta partie.</p>
      </div>
      <div className="lab-layout">
        <div className="stack">
          <div className="panel stack">
            <div className="fields">
              <label className="field">
                <span className="label">Classe</span>
                <select id="lab-class" value={classId} onChange={(e) => setClassId(e.target.value)} data-testid="lab-class">
                  {content.classes.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span className="label">Bonus de PV max</span>
                <input id="lab-hp" type="number" value={hpBonus} onChange={(e) => setHpBonus(Number(e.target.value) || 0)} />
              </label>
              <label className="field">
                <span className="label">Compétences de classe</span>
                <select id="lab-skills" value={useSkills ? "on" : "off"} onChange={(e) => setUseSkills(e.target.value === "on")}>
                  <option value="on">Actives</option>
                  <option value="off">Désactivées</option>
                </select>
              </label>
            </div>
            <span className="small muted num">PV : {player.maxHp} · Sources : {player.sources.length}</span>
            <BackpackGrid content={content} backpack={bp} held={held} onCellClick={onCell} testId="lab-backpack" />
            <div className="row">
              <button className="btn" type="button" disabled={!held} onClick={() => setHeld((h) => h && { ...h, rotation: (((h.rotation + 1) % 4) as Rotation) })}>⟳ Pivoter</button>
              <button className="btn" type="button" disabled={!held?.uid} onClick={() => { setBp({ ...bp, items: bp.items.filter((i) => i.uid !== held?.uid) }); setHeld(undefined); }}>Retirer l'objet</button>
              <button className="btn danger" type="button" onClick={() => { setBp({ ...bp, items: [] }); setHeld(undefined); }}>Vider le sac</button>
            </div>
          </div>
          <div className="panel">
            <div className="panel-title">
              <h3>Tous les objets</h3>
              <input id="lab-filter" placeholder="Filtrer…" value={filter} onChange={(e) => setFilter(e.target.value)} style={{ background: "#0f1018", border: "1px solid var(--line)", borderRadius: 6, padding: "6px 10px", maxWidth: 180 }} />
            </div>
            <div className="item-list" data-testid="lab-palette">
              {items.map((it) => (
                <ItemCard key={it.id} item={it} pressed={held?.itemId === it.id && !held.uid} testId={`lab-item-${it.id}`}
                  onClick={() => { setHeld({ itemId: it.id, rotation: 0 }); setInspect(it.id); }}
                  footer={<span className={`t-${it.rarity}`}>{rarityLabel[it.rarity]}</span>} />
              ))}
            </div>
          </div>
          <div className="panel"><ItemDetails item={inspect ? def(inspect) : undefined} /></div>
        </div>
        <div className="stack">
          <div className="panel stack">
            <div className="fields">
              <label className="field">
                <span className="label">Adversaire</span>
                <select id="lab-enemy" value={enemyId} onChange={(e) => setEnemyId(e.target.value)} data-testid="lab-enemy">
                  {content.enemies.map((e) => <option key={e.id} value={e.id}>{e.icon} {e.name} (palier {e.tier}{e.boss ? ", boss" : ""})</option>)}
                </select>
              </label>
              <label className="field">
                <span className="label">Combats simulés</span>
                <input id="lab-fights" type="number" min={1} max={5000} value={fights} onChange={(e) => setFights(Math.max(1, Math.min(5000, Number(e.target.value) || 1)))} />
              </label>
            </div>
            <div className="row">
              <button className="btn primary" type="button" data-testid="lab-replay"
                onClick={() => { setReport(undefined); setMatrix(undefined); setReplay(simulateCombat(content.run.combat, player, buildEnemyCombatant(content, enemyId), Math.floor(Math.random() * 2 ** 31))); }}>
                Rejouer un combat
              </button>
              <button className="btn" type="button" data-testid="lab-simulate"
                onClick={() => { setReplay(undefined); setMatrix(undefined); setReport(simulateMatchup(content, player, buildEnemyCombatant(content, enemyId), fights)); }}>
                Simuler {fights} combats
              </button>
              <button className="btn" type="button" data-testid="lab-matrix"
                onClick={() => { setReplay(undefined); setReport(undefined); setMatrix(content.enemies.map((e) => ({ enemyId: e.id, r: simulateMatchup(content, player, buildEnemyCombatant(content, e.id), Math.min(fights, 500)) }))); }}>
                Contre tous les ennemis
              </button>
            </div>
          </div>
          {replay && <div className="panel"><CombatReplay key={replay.log.length + replay.durationMs} result={replay} /></div>}
          {report && (
            <div className="panel stack" data-testid="lab-report">
              <h3>Résultat sur {report.fights} combats</h3>
              <div className="row" style={{ gap: 24 }}>
                <span><span className="label">Victoires</span><br /><b className="num" data-testid="lab-winrate">{pct(report.winRate)}</b></span>
                <span><span className="label">Égalités</span><br /><b className="num">{pct(report.drawRate)}</b></span>
                <span><span className="label">Durée moyenne</span><br /><b className="num">{report.avgDurationS.toFixed(1)} s</b></span>
                <span><span className="label">PV restants</span><br /><b className="num">{pct(report.avgHpLeftPct)}</b></span>
              </div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Source</th><th className="num">Dégâts + poison / combat</th></tr></thead>
                  <tbody>
                    {Object.entries(report.avgDamageBySource).sort((a, b) => b[1] - a[1]).map(([id, v]) => {
                      const src = player.sources.find((s) => s.id === id);
                      return <tr key={id}><td>{src ? `${src.icon} ${src.name}` : id}</td><td className="num">{v.toFixed(1)}</td></tr>;
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {matrix && (
            <div className="panel table-wrap" data-testid="lab-matrix-table">
              <table>
                <thead><tr><th>Ennemi</th><th className="num">Palier</th><th className="num">Victoires</th><th className="num">Durée</th><th className="num">PV restants</th></tr></thead>
                <tbody>
                  {matrix.map(({ enemyId: id, r }) => {
                    const e = content.enemies.find((x) => x.id === id)!;
                    return (
                      <tr key={id}>
                        <td>{e.icon} {e.name}{e.boss ? " (boss)" : ""}</td>
                        <td className="num">{e.tier}</td>
                        <td className="num" style={{ color: r.winRate >= 0.5 ? "var(--good)" : "var(--bad)" }}>{pct(r.winRate)}</td>
                        <td className="num">{r.avgDurationS.toFixed(1)} s</td>
                        <td className="num">{pct(r.avgHpLeftPct)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
