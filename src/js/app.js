import {
  estEvenementValide, trierParDate, evenementsAVenir,
  filtrerParCategorie, rechercher, categories, formaterDate,
} from "./events.js";

const liste = document.getElementById("liste");
const champRecherche = document.getElementById("recherche");
const selectCategorie = document.getElementById("categorie");
const caseAVenir = document.getElementById("a-venir");
const compteur = document.getElementById("compteur");

let tous = [];

function carte(evt) {
  const li = document.createElement("li");
  li.className = "carte";
  li.innerHTML = `
    <span class="badge"></span>
    <h2></h2>
    <p class="meta"><time></time> · <span class="lieu"></span></p>
    <p class="desc"></p>`;
  li.querySelector(".badge").textContent = evt.categorie;
  li.querySelector("h2").textContent = evt.titre;
  li.querySelector("time").textContent = formaterDate(evt.date);
  li.querySelector("time").dateTime = evt.date;
  li.querySelector(".lieu").textContent = evt.lieu;
  li.querySelector(".desc").textContent = evt.description || "";
  return li;
}

function afficher() {
  let resultat = tous;
  if (caseAVenir.checked) resultat = evenementsAVenir(resultat);
  resultat = filtrerParCategorie(resultat, selectCategorie.value);
  resultat = rechercher(resultat, champRecherche.value);

  liste.replaceChildren(...resultat.map(carte));
  compteur.textContent = resultat.length === 0
    ? "Aucun événement ne correspond."
    : `${resultat.length} événement${resultat.length > 1 ? "s" : ""}`;
}

async function demarrer() {
  try {
    const rep = await fetch("data/events.json");
    const donnees = await rep.json();
    tous = trierParDate(donnees.filter(estEvenementValide));
    for (const c of categories(tous)) selectCategorie.add(new Option(c, c));
    afficher();
  } catch (err) {
    compteur.textContent = "Impossible de charger les événements.";
    console.error(err);
  }
}

[champRecherche, selectCategorie, caseAVenir].forEach((el) =>
  el.addEventListener("input", afficher)
);
demarrer();
