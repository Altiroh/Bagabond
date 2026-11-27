import { useMemo, useState } from "react";
import { z } from "zod";
import {
  COLLECTIONS,
  collectionSchemas,
  rawContent,
  validateContent,
  type CollectionName,
  type ContentInput,
} from "@bagabond/content";
import { contentStore, useDraft } from "../lib/contentStore.ts";

const LABELS: Record<CollectionName | "run", string> = {
  classes: "Classes",
  items: "Objets",
  skills: "Compétences",
  enemies: "Ennemis",
  recipes: "Recettes",
  events: "Événements",
  run: "Règles de run",
};

const FIELD_LABELS: Record<string, string> = {
  id: "Identifiant", name: "Nom", title: "Titre", description: "Description", text: "Texte", icon: "Icône",
  rarity: "Rareté", price: "Prix", shape: "Forme", tags: "Étiquettes", classes: "Classes autorisées",
  shopExcluded: "Absent de la boutique", triggers: "Déclencheurs", synergies: "Synergies", art: "Illustration",
  baseHp: "PV de base", startingGold: "Or de départ", backpack: "Taille du sac", startingItems: "Objets de départ",
  skills: "Compétences", tier: "Palier", boss: "Boss", hp: "PV", items: "Objets", goldReward: "Or gagné",
  inputs: "Ingrédients", output: "Résultat", requiresAdjacency: "Adjacence requise", choices: "Choix",
};

type Entry = Record<string, unknown>;
const clone = <T,>(x: T): T => structuredClone(x);

/** Retire les ZodDefault / ZodOptional pour connaître le type réel d'un champ. */
function unwrap(t: z.ZodTypeAny): z.ZodTypeAny {
  let cur = t;
  while (cur instanceof z.ZodDefault || cur instanceof z.ZodOptional) cur = cur._def.innerType;
  return cur;
}

export function Admin() {
  const draft = useDraft();
  const [work, setWork] = useState<ContentInput>(() => clone(draft?.content ?? rawContent));
  const [col, setCol] = useState<CollectionName | "run">("items");
  const [index, setIndex] = useState(0);
  const [showExport, setShowExport] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [notice, setNotice] = useState<string>();

  const validation = useMemo(() => validateContent(work), [work]);
  const changes = useMemo(() => diffSummary(rawContent, work), [work]);
  const list = col === "run" ? [] : ((work[col] as Entry[] | undefined) ?? []);
  const entry = col === "run" ? undefined : list[index];

  const update = (fn: (w: ContentInput) => void) => {
    const next = clone(work);
    fn(next);
    setWork(next);
  };
  const setField = (key: string, value: unknown) =>
    update((w) => {
      const arr = w[col as CollectionName] as Entry[];
      arr[index] = { ...arr[index]!, [key]: value };
    });

  const entryIssues = validation.ok
    ? []
    : validation.issues.filter((i) => (col === "run" ? i.path.startsWith("run") : i.path === `${col}.${index}` || i.path.startsWith(`${col}.${index}.`)));

  const flash = (m: string) => {
    setNotice(m);
    setTimeout(() => setNotice(undefined), 2500);
  };

  return (
    <div className="stack">
      <div className="stack">
        <h1>Atelier de contenu</h1>
        <p className="muted">
          Modifie classes, objets, ennemis, recettes et événements sans toucher au code. Tes modifications restent un brouillon
          dans ce navigateur : active-le pour le tester dans le jeu et le labo, puis exporte-le pour que Claude l'intègre au dépôt.
        </p>
      </div>

      <div className="panel stack" data-testid="admin-status">
        <div className="row">
          {validation.ok ? <span className="ok-text">✔ Contenu valide</span> : <span className="issues">✖ {validation.issues.length} problème(s) à corriger</span>}
          <span className="muted small">{changes.length} modification(s) par rapport au contenu officiel</span>
          {draft?.active && <span className="draft-pill">Brouillon actif</span>}
        </div>
        <div className="row">
          <button className="btn primary" type="button" data-testid="admin-save" disabled={!validation.ok}
            onClick={() => { contentStore.saveDraft(work, true); flash("Brouillon enregistré et activé dans ce navigateur."); }}>
            Enregistrer et tester en jeu
          </button>
          {draft && (
            <button className="btn" type="button" onClick={() => contentStore.setDraftActive(!draft.active)}>
              {draft.active ? "Désactiver le brouillon" : "Réactiver le brouillon"}
            </button>
          )}
          <button className="btn" type="button" data-testid="admin-export" onClick={() => setShowExport((s) => !s)}>Exporter pour Claude</button>
          <button className="btn danger" type="button" onClick={() => { contentStore.discardDraft(); setWork(clone(rawContent)); flash("Retour au contenu officiel."); }}>
            Tout annuler
          </button>
        </div>
        {notice && <span className="ok-text small" role="status">{notice}</span>}
        {changes.length > 0 && (
          <details>
            <summary className="small">Voir les modifications</summary>
            <ul className="small">{changes.map((c) => <li key={c}>{c}</li>)}</ul>
          </details>
        )}
        {!validation.ok && (
          <details open={entryIssues.length === 0}>
            <summary className="small">Tous les problèmes</summary>
            <div className="issues">{validation.issues.map((i, k) => <span key={k}>{i.path} : {i.message}</span>)}</div>
          </details>
        )}
        {showExport && <ExportBox work={work} changes={changes} />}
      </div>

      <div className="row" role="tablist">
        {[...COLLECTIONS, "run" as const].map((c) => (
          <button key={c} className="tab" type="button" role="tab" aria-current={col === c ? "page" : undefined} data-testid={`admin-tab-${c}`}
            onClick={() => { setCol(c); setIndex(0); setConfirmDelete(false); }}>
            {LABELS[c]}
          </button>
        ))}
      </div>

      {col === "run" ? (
        <div className="panel stack">
          <JsonField label="Règles de run (manches, or, boutique, combat)" value={work.run} onChange={(v) => update((w) => { w.run = v as ContentInput["run"]; })} tall />
          {entryIssues.length > 0 && <div className="issues">{entryIssues.map((i, k) => <span key={k}>{i.path} : {i.message}</span>)}</div>}
        </div>
      ) : (
        <div className="admin-layout">
          <div className="panel stack">
            <div className="entry-list" data-testid="admin-entries">
              {list.map((e, i) => (
                <button key={i} type="button" aria-current={i === index} onClick={() => { setIndex(i); setConfirmDelete(false); }}>
                  {String(e.icon ?? "")} {String(e.name ?? e.title ?? e.id)}
                </button>
              ))}
            </div>
            <button className="btn" type="button" data-testid="admin-new" onClick={() => {
              const base = (entry ? clone(entry) : { id: "nouveau" }) as Entry;
              base.id = `${String(base.id)}_copie`;
              if ("name" in base) base.name = `${String(base.name)} (copie)`;
              update((w) => { (w[col] as Entry[]).push(base); });
              setIndex(list.length);
            }}>
              Dupliquer en nouvelle entrée
            </button>
          </div>
          <div className="panel stack" data-testid="admin-editor">
            {entry ? (
              <>
                <EntryForm col={col} entry={entry} onField={setField} />
                {entryIssues.length > 0 && <div className="issues" data-testid="admin-entry-issues">{entryIssues.map((i, k) => <span key={k}>{i.path.replace(`${col}.${index}.`, "")} : {i.message}</span>)}</div>}
                <div className="row">
                  {!confirmDelete ? (
                    <button className="btn danger" type="button" onClick={() => setConfirmDelete(true)}>Supprimer</button>
                  ) : (
                    <>
                      <span className="small">Supprimer « {String(entry.name ?? entry.title ?? entry.id)} » ?</span>
                      <button className="btn danger" type="button" onClick={() => { update((w) => { (w[col] as Entry[]).splice(index, 1); }); setIndex(Math.max(0, index - 1)); setConfirmDelete(false); }}>Confirmer</button>
                      <button className="btn" type="button" onClick={() => setConfirmDelete(false)}>Annuler</button>
                    </>
                  )}
                </div>
              </>
            ) : (
              <p className="muted">Aucune entrée.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function EntryForm({ col, entry, onField }: { col: CollectionName; entry: Entry; onField: (k: string, v: unknown) => void }) {
  const shape = (collectionSchemas[col] as z.AnyZodObject).shape as Record<string, z.ZodTypeAny>;
  const simple: React.ReactNode[] = [];
  const complex: React.ReactNode[] = [];
  for (const [key, type] of Object.entries(shape)) {
    const t = unwrap(type);
    const label = FIELD_LABELS[key] ?? key;
    const value = entry[key];
    const id = `f-${col}-${key}`;
    if (col === "items" && key === "shape") {
      complex.push(<ShapeEditor key={key} value={(value as [number, number][]) ?? [[0, 0]]} onChange={(v) => onField(key, v)} />);
    } else if (t instanceof z.ZodString) {
      simple.push(
        <label key={key} className="field" style={key === "description" || key === "text" ? { gridColumn: "1 / -1" } : undefined}>
          <span className="label">{label}</span>
          {key === "description" || key === "text" ? (
            <textarea id={id} value={String(value ?? "")} onChange={(e) => onField(key, e.target.value)} style={{ minHeight: 60, fontFamily: "var(--f-body)" }} />
          ) : (
            <input id={id} data-testid={`field-${key}`} value={String(value ?? "")} onChange={(e) => onField(key, e.target.value)} />
          )}
        </label>,
      );
    } else if (t instanceof z.ZodNumber) {
      simple.push(
        <label key={key} className="field">
          <span className="label">{label}</span>
          <input id={id} data-testid={`field-${key}`} type="number" step="any" value={value === undefined ? "" : String(value)}
            onChange={(e) => onField(key, e.target.value === "" ? undefined : Number(e.target.value))} />
        </label>,
      );
    } else if (t instanceof z.ZodBoolean) {
      simple.push(
        <label key={key} className="field">
          <span className="label">{label}</span>
          <select id={id} value={value ? "yes" : "no"} onChange={(e) => onField(key, e.target.value === "yes")}>
            <option value="no">Non</option>
            <option value="yes">Oui</option>
          </select>
        </label>,
      );
    } else if (t instanceof z.ZodEnum) {
      simple.push(
        <label key={key} className="field">
          <span className="label">{label}</span>
          <select id={id} data-testid={`field-${key}`} value={String(value ?? "")} onChange={(e) => onField(key, e.target.value)}>
            {(t.options as string[]).map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </label>,
      );
    } else {
      complex.push(<JsonField key={key} label={label} value={value} onChange={(v) => onField(key, v)} />);
    }
  }
  return (
    <>
      <div className="fields">{simple}</div>
      {complex}
    </>
  );
}

function JsonField({ label, value, onChange, tall }: { label: string; value: unknown; onChange: (v: unknown) => void; tall?: boolean }) {
  const [text, setText] = useState(() => JSON.stringify(value ?? null, null, 2));
  const [err, setErr] = useState<string>();
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    setText(JSON.stringify(value ?? null, null, 2));
    setErr(undefined);
  }
  return (
    <label className="field">
      <span className="label">{label} (JSON)</span>
      <textarea value={text} style={tall ? { minHeight: 420 } : undefined}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => {
          try {
            const v = text.trim() === "" ? undefined : JSON.parse(text);
            setErr(undefined);
            onChange(v);
          } catch (e) {
            setErr(`JSON invalide : ${(e as Error).message}`);
          }
        }} />
      {err && <span className="issues">{err}</span>}
    </label>
  );
}

function ShapeEditor({ value, onChange }: { value: [number, number][]; onChange: (v: [number, number][]) => void }) {
  const size = 5;
  const on = new Set(value.map(([x, y]) => `${x},${y}`));
  const cells = [];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const k = `${x},${y}`;
      cells.push(
        <button key={k} type="button" className={on.has(k) ? "on" : ""} aria-label={`Case ${x},${y}`} aria-pressed={on.has(k)}
          onClick={() => {
            const next = on.has(k) ? value.filter(([a, b]) => !(a === x && b === y)) : [...value, [x, y] as [number, number]];
            onChange(next.sort((a, b) => a[1] - b[1] || a[0] - b[0]));
          }} />,
      );
    }
  return (
    <div className="field">
      <span className="label">Forme (la case en haut à gauche [0,0] est obligatoire)</span>
      <div className="shape-editor" style={{ gridTemplateColumns: `repeat(${size}, 26px)` }}>{cells}</div>
    </div>
  );
}

function ExportBox({ work, changes }: { work: ContentInput; changes: string[] }) {
  const text = JSON.stringify(work, null, 2);
  const [copied, setCopied] = useState<string>();
  const message = `Applique ce brouillon de contenu (${changes.length} modification(s)) :\n${changes.map((c) => `- ${c}`).join("\n")}`;
  return (
    <div className="stack">
      <p className="small">
        Copie ce bloc et colle-le à Claude avec la consigne « applique ce contenu ». Claude le validera, lancera les tests et
        l'enregistrera dans le dépôt sur une branche dédiée.
      </p>
      <div className="row">
        <button className="btn" type="button" onClick={async () => {
          try { await navigator.clipboard.writeText(`${message}\n\n\`\`\`json\n${text}\n\`\`\``); setCopied("Copié !"); }
          catch { setCopied("Copie impossible : sélectionne le texte ci-dessous."); }
        }}>Copier pour Claude</button>
        {copied && <span className="small">{copied}</span>}
      </div>
      <label className="field">
        <span className="label">Contenu complet</span>
        <textarea id="export-json" readOnly value={text} onFocus={(e) => e.target.select()} style={{ minHeight: 200 }} />
      </label>
    </div>
  );
}

/** Liste lisible des différences entre le contenu officiel et le brouillon. */
export function diffSummary(base: ContentInput, work: ContentInput): string[] {
  const out: string[] = [];
  if (JSON.stringify(base.run) !== JSON.stringify(work.run)) out.push("Règles de run modifiées");
  for (const col of COLLECTIONS) {
    const b = new Map(((base[col] ?? []) as Entry[]).map((e) => [String(e.id), JSON.stringify(e)]));
    const w = new Map(((work[col] ?? []) as Entry[]).map((e) => [String(e.id), JSON.stringify(e)]));
    for (const [id, v] of w) {
      if (!b.has(id)) out.push(`${LABELS[col]} : ajout de « ${id} »`);
      else if (b.get(id) !== v) out.push(`${LABELS[col]} : « ${id} » modifié`);
    }
    for (const id of b.keys()) if (!w.has(id)) out.push(`${LABELS[col]} : suppression de « ${id} »`);
  }
  return out;
}
