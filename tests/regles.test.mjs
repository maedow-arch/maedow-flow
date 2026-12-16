/**
 * Le nombre de règles s'écrit à la main dans plusieurs pages : README, manifeste,
 * accueil du site, fichiers pour agents, modèle AGENTS.md. Une règle ajoutée sans
 * les reprendre les laisse annoncer un compte faux. Ce test les confronte à
 * corpus/regles.md, qui fait foi.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const RACINE = fileURLToPath(new URL("../", import.meta.url));
const lire = (chemin) => readFileSync(RACINE + chemin, "utf8");

const regles = lire("corpus/regles.md");
const sections = [...regles.matchAll(/^## (MF-\d{3}) · /gm)].map(([, code]) => code);
const lignes = [...regles.matchAll(/^\| (MF-\d{3}) \|/gm)].map(([, code]) => code);

const PAGES = [
  "README.md",
  "corpus/manifeste.md",
  "corpus/regles.md",
  "templates/AGENTS.md",
  "site/scripts/sync.mjs",
  "site/src/app/docs/layout.tsx",
  "site/src/components/accueil/Briques.tsx",
];

/** Les nombres en toutes lettres, de 12 à 25 : `MOTS[n - 12]`. */
const MOTS = ["douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf", "vingt", "vingt et une", "vingt-deux", "vingt-trois", "vingt-quatre", "vingt-cinq"];

/** Les annonces d'une page qui contredisent `n` règles dont la dernière est `dernier`. */
function annoncesFausses(texte, n, dernier) {
  const fausses = [];
  for (const [annonce, fin] of texte.matchAll(/MF-001`? à `?(MF-\d{3})/g)) if (fin !== dernier) fausses.push(annonce);
  for (const mot of MOTS) {
    if (mot === MOTS[n - 12]) continue;
    for (const [annonce] of texte.matchAll(new RegExp(`(?<![\\w-])${mot} règles`, "gi"))) fausses.push(annonce);
  }
  return fausses;
}

test("les règles se suivent de MF-001 à la dernière, chacune avec sa ligne au tableau", () => {
  assert.deepEqual(sections, sections.map((_, i) => `MF-${String(i + 1).padStart(3, "0")}`));
  assert.deepEqual(lignes, sections);
});

test("chaque page qui annonce les règles en donne le bon nombre et le dernier code", () => {
  const n = sections.length;
  assert.ok(MOTS[n - 12], `ajouter ${n} en toutes lettres à MOTS`);
  for (const page of PAGES) assert.deepEqual(annoncesFausses(lire(page), n, sections.at(-1)), [], page);
  assert.match(regles, new RegExp(`^${MOTS[n - 12]} règles`, "im"));
});

test("une annonce périmée se voit, une annonce juste passe", () => {
  assert.deepEqual(annoncesFausses("Dix-huit règles codées `MF-001` à `MF-018`.", 19, "MF-019"), ["MF-001` à `MF-018", "Dix-huit règles"]);
  assert.deepEqual(annoncesFausses("MF-001 à MF-018, et ce qui les fait respecter", 19, "MF-019"), ["MF-001 à MF-018"]);
  assert.deepEqual(annoncesFausses("Dix-neuf règles codées `MF-001` à `MF-019`.", 19, "MF-019"), []);
  assert.deepEqual(annoncesFausses("Vingt-deux règles, de MF-001 à MF-022.", 22, "MF-022"), []);
  assert.deepEqual(annoncesFausses("Vingt règles, de MF-001 à MF-020.", 22, "MF-022").length, 2);
});
