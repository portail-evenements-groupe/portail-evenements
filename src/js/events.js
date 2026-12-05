// Logique métier du portail, sans dépendance au navigateur : testable avec Node.

const CHAMPS_OBLIGATOIRES = ["id", "titre", "date", "lieu", "categorie"];

/** Vérifie qu'un événement est complet et que sa date est valide. */
export function estEvenementValide(evt) {
  if (!evt || typeof evt !== "object") return false;
  for (const champ of CHAMPS_OBLIGATOIRES) {
    if (typeof evt[champ] !== "string" || evt[champ].trim() === "") return false;
  }
  return !Number.isNaN(new Date(evt.date).getTime());
}

/** Trie les événements du plus proche au plus lointain (sans modifier l'original). */
export function trierParDate(evenements) {
  return [...evenements].sort((a, b) => new Date(a.date) - new Date(b.date));
}

/** Garde les événements à venir par rapport à `maintenant`. */
export function evenementsAVenir(evenements, maintenant = new Date()) {
  return evenements.filter((e) => new Date(e.date) >= maintenant);
}

/** Filtre par catégorie ("toutes" ou vide = pas de filtre). */
export function filtrerParCategorie(evenements, categorie) {
  if (!categorie || categorie === "toutes") return evenements;
  return evenements.filter((e) => e.categorie === categorie);
}

/** Recherche plein texte (titre, description, lieu), insensible à la casse et aux accents. */
export function rechercher(evenements, texte) {
  const normaliser = (s) =>
    (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const q = normaliser(texte).trim();
  if (!q) return evenements;
  return evenements.filter((e) =>
    [e.titre, e.description, e.lieu].some((champ) => normaliser(champ).includes(q))
  );
}

/** Liste triée des catégories distinctes. */
export function categories(evenements) {
  return [...new Set(evenements.map((e) => e.categorie))].sort();
}

/** Formate une date ISO en français, ex. « vendredi 15 janvier 2027 à 14:00 ». */
export function formaterDate(iso) {
  const d = new Date(iso);
  const jour = d.toLocaleDateString("fr-FR", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
  const heure = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  return `${jour} à ${heure}`;
}
