import { defineConfig, type Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

/**
 * Deux modes de build :
 *  - normal : site statique classique (dist/), déployable sur Vercel ou tout hébergeur statique ;
 *  - ARTIFACT=1 : un seul fichier HTML (dist-artifact/) pour un playtest privé partagé par lien.
 *    React y est chargé depuis cdnjs (version figée) au lieu d'être embarqué.
 */
const artifact = process.env.ARTIFACT === "1";

const REACT_CDN = [
  "https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.production.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.production.min.js",
];

/** En mode artefact, React vient du CDN ; sinon le marqueur est simplement retiré. */
const reactCdn: Plugin = {
  name: "bagabond-react-cdn",
  transformIndexHtml: (html) =>
    html.replace("<!--REACT_CDN-->", artifact ? REACT_CDN.map((u) => `<script src="${u}"></script>`).join("\n    ") : ""),
};

export default defineConfig({
  base: "./",
  esbuild: {
    jsx: "transform",
    jsxFactory: "React.createElement",
    jsxFragment: "React.Fragment",
    jsxInject: `import React from "react"`,
  },
  plugins: artifact ? [reactCdn, viteSingleFile({ removeViteModuleLoader: true })] : [reactCdn],
  define: {
    __BUILD_INFO__: JSON.stringify({
      version: process.env.npm_package_version ?? "0.1.0",
      commit: (process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.GITHUB_SHA ?? "local").slice(0, 7),
      builtAt: new Date().toISOString(),
    }),
  },
  build: artifact
    ? {
        outDir: "dist-artifact",
        rollupOptions: {
          external: ["react", "react-dom", "react-dom/client"],
          output: {
            format: "iife",
            globals: { react: "React", "react-dom": "ReactDOM", "react-dom/client": "ReactDOM" },
          },
        },
      }
    : { outDir: "dist" },
});
