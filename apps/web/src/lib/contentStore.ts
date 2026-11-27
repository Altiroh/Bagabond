import { useSyncExternalStore } from "react";
import { ContentSchema, rawContent, validateContent, type Content, type ContentInput } from "@bagabond/content";
import { readJson, remove, writeJson } from "./storage.ts";

/**
 * Contenu actif du jeu.
 * Par défaut : le contenu de base (fichiers JSON du dépôt).
 * L'outil d'administration peut enregistrer un BROUILLON dans ce navigateur et l'activer :
 * le jeu et le labo utilisent alors ce brouillon, s'il est valide.
 */
const DRAFT_KEY = "bagabond.contentDraft.v1";

interface DraftFile {
  active: boolean;
  content: ContentInput;
  updatedAt: string;
}

const base: Content = ContentSchema.parse(rawContent);
let draft: DraftFile | undefined = readJson<DraftFile>(DRAFT_KEY);
let active: Content = computeActive();
const listeners = new Set<() => void>();

function computeActive(): Content {
  if (draft?.active) {
    const r = validateContent(draft.content);
    if (r.ok) return r.content;
  }
  return base;
}

function emit() {
  active = computeActive();
  listeners.forEach((l) => l());
}

export const contentStore = {
  base: () => base,
  active: () => active,
  draft: () => draft,
  isDraftActive: () => active !== base,
  saveDraft(content: ContentInput, activate?: boolean) {
    draft = { active: activate ?? draft?.active ?? false, content, updatedAt: new Date().toISOString() };
    writeJson(DRAFT_KEY, draft);
    emit();
  },
  setDraftActive(on: boolean) {
    if (!draft) return;
    draft = { ...draft, active: on };
    writeJson(DRAFT_KEY, draft);
    emit();
  },
  discardDraft() {
    draft = undefined;
    remove(DRAFT_KEY);
    emit();
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

export function useActiveContent(): Content {
  return useSyncExternalStore(contentStore.subscribe, contentStore.active);
}

export function useDraft(): DraftFile | undefined {
  return useSyncExternalStore(contentStore.subscribe, contentStore.draft);
}
