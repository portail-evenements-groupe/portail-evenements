// Vérifie que les fichiers du site existent et sont reliés entre eux.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";

const src = (p) => new URL(`../src/${p}`, import.meta.url);

test("index.html charge la feuille de style et le script", async () => {
  const html = await readFile(src("index.html"), "utf8");
  assert.match(html, /<html lang="fr">/);
  assert.match(html, /href="css\/style.css"/);
  assert.match(html, /src="js\/app.js"/);
});

test("les fichiers référencés existent", async () => {
  for (const f of ["css/style.css", "js/app.js", "js/events.js", "data/events.json"]) {
    await access(src(f));
  }
});
