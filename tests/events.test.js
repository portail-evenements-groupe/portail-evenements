import { test } from "node:test";
import assert from "node:assert/strict";
import {
  estEvenementValide, trierParDate, evenementsAVenir,
  filtrerParCategorie, rechercher, categories,
} from "../src/js/events.js";

const exemples = [
  { id: "a", titre: "Atelier Azure", date: "2027-01-15T14:00:00", lieu: "B204", categorie: "Atelier", description: "Découverte" },
  { id: "b", titre: "Conférence DevOps", date: "2026-10-01T10:00:00", lieu: "Amphi", categorie: "Conférence" },
  { id: "c", titre: "Hackathon", date: "2027-03-12T09:00:00", lieu: "Campus", categorie: "Atelier" },
];

test("un événement complet est valide", () => {
  assert.equal(estEvenementValide(exemples[0]), true);
});

test("un événement sans titre ou avec une date invalide est rejeté", () => {
  assert.equal(estEvenementValide({ ...exemples[0], titre: "" }), false);
  assert.equal(estEvenementValide({ ...exemples[0], date: "pas une date" }), false);
  assert.equal(estEvenementValide(null), false);
});

test("trierParDate classe du plus proche au plus lointain sans modifier l'original", () => {
  const ids = trierParDate(exemples).map((e) => e.id);
  assert.deepEqual(ids, ["b", "a", "c"]);
  assert.equal(exemples[0].id, "a");
});

test("evenementsAVenir écarte les événements passés", () => {
  const ids = evenementsAVenir(exemples, new Date("2026-12-04")).map((e) => e.id);
  assert.deepEqual(ids, ["a", "c"]);
});

test("filtrerParCategorie filtre, et 'toutes' renvoie tout", () => {
  assert.equal(filtrerParCategorie(exemples, "Atelier").length, 2);
  assert.equal(filtrerParCategorie(exemples, "toutes").length, 3);
});

test("rechercher ignore la casse et les accents", () => {
  assert.deepEqual(rechercher(exemples, "conference").map((e) => e.id), ["b"]);
  assert.deepEqual(rechercher(exemples, "DÉCOUVERTE").map((e) => e.id), ["a"]);
  assert.equal(rechercher(exemples, "").length, 3);
});

test("categories renvoie la liste distincte et triée", () => {
  assert.deepEqual(categories(exemples), ["Atelier", "Conférence"]);
});
