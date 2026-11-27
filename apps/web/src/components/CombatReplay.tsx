import { useEffect, useMemo, useRef, useState } from "react";
import type { CombatEvent, CombatResult } from "@bagabond/engine";
import { eventText } from "../lib/format.ts";

const SPEEDS = [1, 2, 4] as const;

interface Props {
  result: CombatResult;
  /** Appelé quand la relecture atteint la fin (ou est passée). */
  onDone?: () => void;
  autoPlay?: boolean;
}

/**
 * Rejoue le journal d'un combat déjà calculé par le moteur.
 * L'interface ne calcule rien : elle affiche l'état à l'instant t.
 */
export function CombatReplay({ result, onDone, autoPlay = true }: Props) {
  const [t, setT] = useState(0);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [playing, setPlaying] = useState(autoPlay);
  const doneRef = useRef(false);
  const end = result.durationMs;

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = now - last;
      last = now;
      setT((prev) => Math.min(end, prev + dt * speed));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, end]);

  useEffect(() => {
    if (t >= end && !doneRef.current) {
      doneRef.current = true;
      setPlaying(false);
      onDone?.();
    }
  }, [t, end, onDone]);

  const shown = useMemo(() => {
    const out: CombatEvent[] = [];
    for (const e of result.log) {
      if (e.t > t) break;
      out.push(e);
    }
    return out;
  }, [result.log, t]);

  const lastEv = shown[shown.length - 1];
  const hp = lastEv?.hp ?? result.maxHp;
  const block = lastEv?.block ?? [0, 0];
  const poison = lastEv?.poison ?? [0, 0];
  const recent = shown.filter((e) => e.t > t - 400);
  const fired = new Set(recent.map((e) => `${e.side}:${e.sourceId}`));
  const hitSides = new Set(recent.filter((e) => e.kind === "damage").map((e) => (e.side === "a" ? "b" : "a")));
  const finished = t >= end;

  const fighter = (idx: 0 | 1) => {
    const f = result.fighters[idx];
    const side = idx === 0 ? "a" : "b";
    const pct = Math.max(0, hp[idx]) / result.maxHp[idx];
    return (
      <div className={`fighter${hitSides.has(side) ? " hit" : ""}`} data-testid={`fighter-${side}`}>
        <div className="row">
          <span className="portrait">{f.icon}</span>
          <div>
            <h3>{f.name}</h3>
            <span className="num small" data-testid={`hp-${side}`}>
              {Math.max(0, hp[idx])} / {result.maxHp[idx]} PV
            </span>
          </div>
        </div>
        <div className="bar hp" role="meter" aria-valuemin={0} aria-valuemax={result.maxHp[idx]} aria-valuenow={Math.max(0, hp[idx])} aria-label={`PV de ${f.name}`}>
          <div style={{ width: `${pct * 100}%` }} />
        </div>
        <div className="statuses num">
          <span className="block">🛡 {block[idx]}</span>
          <span className="poison">☠ {poison[idx]}</span>
        </div>
        <div className="sources">
          {Object.entries(f.sources).map(([id, s]) => (
            <span key={id} className={fired.has(`${side}:${id}`) ? "fired" : ""} title={s.name}>
              {s.icon} {s.name}
            </span>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="stack" data-testid="combat-replay">
      <div className="arena">
        {fighter(0)}
        <div className="vs">contre</div>
        {fighter(1)}
      </div>
      <div className="row">
        <button className="btn" type="button" onClick={() => setPlaying((p) => !p)} disabled={finished}>
          {playing ? "Pause" : "Lecture"}
        </button>
        {SPEEDS.map((s) => (
          <button key={s} className="btn" type="button" aria-pressed={speed === s} onClick={() => setSpeed(s)}
            style={speed === s ? { borderColor: "var(--brass)" } : undefined}>
            ×{s}
          </button>
        ))}
        <button className="btn" type="button" data-testid="skip-combat" onClick={() => setT(end)} disabled={finished}>
          Passer
        </button>
        <span className="num muted small" style={{ marginLeft: "auto" }}>
          {(t / 1000).toFixed(1)} s / {(end / 1000).toFixed(1)} s
        </span>
      </div>
      <div className="panel">
        <div className="label">Journal</div>
        <div className="feed">
          {shown.slice(-40).reverse().map((e, i) => (
            <div key={`${e.t}-${i}`} className={`side-${e.side}`}>
              <span className="num muted">{(e.t / 1000).toFixed(1)} s</span>
              <span>{eventText(e, result)}</span>
            </div>
          ))}
          {shown.length === 0 && <span className="muted">Le combat commence…</span>}
        </div>
      </div>
    </div>
  );
}
