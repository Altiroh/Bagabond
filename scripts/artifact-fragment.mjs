// Transforme le build fichier-unique en fragment HTML publiable comme page privée claude.ai
// (la plateforme fournit elle-même <!doctype>, <html>, <head> et <body>).
import { readFileSync, writeFileSync } from "node:fs";

const src = process.argv[2] ?? "apps/web/dist-artifact/index.html";
const out = process.argv[3] ?? "apps/web/dist-artifact/bagabond-playtest.html";
const html = readFileSync(src, "utf8");
const head = html.match(/<head>([\s\S]*?)<\/head>/i)?.[1] ?? "";
const body = html.match(/<body>([\s\S]*?)<\/body>/i)?.[1] ?? "";
const keepHead = head
  .replace(/<meta charset[^>]*>/i, "")
  .replace(/<meta name="viewport"[^>]*>/i, "")
  .trim();
// Le <title> doit figurer dans les 8 premiers Ko : on place la tête (titre, polices, React, styles) en premier.
writeFileSync(out, `${keepHead}\n${body.trim()}\n`);
console.log(`Fragment écrit : ${out} (${(readFileSync(out).length / 1024).toFixed(0)} Ko)`);
