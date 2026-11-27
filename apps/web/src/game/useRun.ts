import { useCallback, useEffect, useState } from "react";
import type { Content } from "@bagabond/content";
import { applyAction, createRun, deserializeRun, serializeRun, type RunAction, type RunState } from "@bagabond/engine";
import { readRaw, remove, writeRaw } from "../lib/storage.ts";

const SAVE_KEY = "bagabond.save.v1";

export function loadSavedRun(): RunState | undefined {
  const raw = readRaw(SAVE_KEY);
  return raw ? deserializeRun(raw) : undefined;
}

export function clearSavedRun() {
  remove(SAVE_KEY);
}

/** État de la run courante + sauvegarde automatique à chaque action. */
export function useRun(content: Content) {
  const [state, setState] = useState<RunState | undefined>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (state && state.phase !== "victory" && state.phase !== "defeat") writeRaw(SAVE_KEY, serializeRun(state));
    if (state && (state.phase === "victory" || state.phase === "defeat")) clearSavedRun();
  }, [state]);

  useEffect(() => {
    if (!error) return;
    const id = setTimeout(() => setError(undefined), 2500);
    return () => clearTimeout(id);
  }, [error]);

  const dispatch = useCallback(
    (action: RunAction): boolean => {
      if (!state) return false;
      const r = applyAction(content, state, action);
      if (!r.ok) {
        setError(r.error);
        return false;
      }
      setState(r.state);
      return true;
    },
    [content, state],
  );

  const start = (classId: string, seed = Math.floor(Math.random() * 2 ** 31)) => setState(createRun(content, classId, seed));
  const resume = (s: RunState) => setState(s);
  const quit = () => {
    clearSavedRun();
    setState(undefined);
  };

  return { state, dispatch, start, resume, quit, error, setError };
}
