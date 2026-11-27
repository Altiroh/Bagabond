import { useEffect, useState } from "react";

/** Routage par ancre simple (#jeu, #labo, #admin) : compatible hébergement statique et artefacts. */
export function useHashRoute<T extends string>(routes: readonly T[], fallback: T): [T, (r: T) => void] {
  const read = () => {
    const h = window.location.hash.replace(/^#/, "") as T;
    return routes.includes(h) ? h : fallback;
  };
  const [route, setRoute] = useState<T>(read);
  useEffect(() => {
    const on = () => setRoute(read());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  });
  return [route, (r: T) => { window.location.hash = r; setRoute(r); }];
}
