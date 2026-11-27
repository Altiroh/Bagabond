import type { RunState } from "./run.ts";
import { RUN_STATE_VERSION } from "./run.ts";

/**
 * Sérialisation des sauvegardes de partie.
 * Le format est versionné : si RUN_STATE_VERSION change, ajouter une migration ici.
 */
export interface SaveFile {
  format: "bagabond-save";
  savedAt: string;
  state: RunState;
}

export function serializeRun(state: RunState, now = new Date()): string {
  const file: SaveFile = { format: "bagabond-save", savedAt: now.toISOString(), state };
  return JSON.stringify(file);
}

export function deserializeRun(json: string): RunState | undefined {
  try {
    const file = JSON.parse(json) as SaveFile;
    if (file.format !== "bagabond-save" || !file.state) return undefined;
    if (file.state.version !== RUN_STATE_VERSION) return undefined; // pas encore de migration
    return file.state;
  } catch {
    return undefined;
  }
}
