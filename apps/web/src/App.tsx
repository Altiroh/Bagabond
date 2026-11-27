import { Component, type ReactNode } from "react";
import { Game } from "./game/Game.tsx";
import { Lab } from "./lab/Lab.tsx";
import { Admin } from "./admin/Admin.tsx";
import { useActiveContent, useDraft } from "./lib/contentStore.ts";
import { useHashRoute } from "./lib/useHash.ts";
import { clearSavedRun } from "./game/useRun.ts";

const ROUTES = ["jeu", "labo", "atelier"] as const;
type Route = (typeof ROUTES)[number];
const NAMES: Record<Route, string> = { jeu: "Jeu", labo: "Labo de combat", atelier: "Atelier de contenu" };

export function App() {
  const [route, go] = useHashRoute(ROUTES, "jeu");
  const content = useActiveContent();
  const draft = useDraft();
  return (
    <>
      <header className="topnav">
        <span className="brand">Bagabond</span>
        {draft?.active && <span className="draft-pill" title="Le jeu utilise ton brouillon de contenu">Brouillon actif</span>}
        <nav aria-label="Sections">
          {ROUTES.map((r) => (
            <button key={r} type="button" className="tab" aria-current={route === r ? "page" : undefined} data-testid={`nav-${r}`} onClick={() => go(r)}>
              {NAMES[r]}
            </button>
          ))}
        </nav>
      </header>
      <main>
        <ErrorBoundary key={route}>
          {route === "jeu" && <Game key={draft?.updatedAt ?? "base"} content={content} />}
          {route === "labo" && <Lab key={draft?.updatedAt ?? "base"} content={content} />}
          {route === "atelier" && <Admin />}
        </ErrorBoundary>
      </main>
      <footer className="build num">
        v{__BUILD_INFO__.version} · {__BUILD_INFO__.commit} · contenu {content.version}
      </footer>
    </>
  );
}

class ErrorBoundary extends Component<{ children: ReactNode }, { error?: Error }> {
  override state: { error?: Error } = {};
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  override render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="panel stack" role="alert">
        <h2>Un problème est survenu</h2>
        <p className="muted small">{this.state.error.message}</p>
        <p className="small">
          C'est souvent une sauvegarde qui ne correspond plus au contenu actuel. Tu peux l'effacer et recommencer.
        </p>
        <div className="row">
          <button className="btn primary" type="button" onClick={() => { clearSavedRun(); this.setState({ error: undefined }); }}>
            Effacer la sauvegarde et réessayer
          </button>
        </div>
      </div>
    );
  }
}
