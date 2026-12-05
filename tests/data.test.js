// Vérifie le fichier de données réellement publié : une erreur ici bloque le déploiement.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { estEvenementValide } from "../src/js/events.js";

const evenements = JSON.parse(
  await readFile(new URL("../src/data/events.json", import.meta.url), "utf8")
);

test("events.json contient au moins un événement", () => {
  assert.ok(Array.isArray(evenements) && evenements.length > 0);
});

test("chaque événement de events.json est valide", () => {
  for (const e of evenements) {
    assert.ok(estEvenementValide(e), `Événement invalide : ${JSON.stringify(e)}`);
  }
});

test("les identifiants sont uniques", () => {
  const ids = evenements.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
});
