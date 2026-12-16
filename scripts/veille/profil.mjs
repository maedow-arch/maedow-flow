/**
 * Ce que la veille surveille, tiré du dépôt et non d'une liste tenue à la main :
 * les dépôts GitHub et les paquets npm que le corpus et le kit citent, les versions
 * que le kit fige, et les hooks de Claude Code qu'il branche. Un ajout au corpus
 * entre dans la veille sans qu'on y pense.
 */

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/** Le dépôt d'où viennent les neuf skills du cycle (MIT) : un signal, plus une dépendance. Anciennement JavaScript-Mastery-Pro/skills. */
export const AMONT = "jsmastery-pro/skills";

/** Suivis pour leurs versions, même quand rien ne les fige : leur comportement porte le kit. */
export const SUIVIS = ["skills"];

/**
 * Des noms que `npx` lance sans qu'ils soient le paquet du même nom : `tsc` vient de
 * `typescript`, et le paquet `tsc` du registre est abandonné.
 */
const IGNORES = new Set(["tsc"]);

const DEPOT = /github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/g;
const NPX = /\bnpx\s+((?:-{1,2}[A-Za-z][\w-]*\s+)*)(@[a-z0-9][\w.-]*\/[\w.-]+|[a-z0-9][\w.-]*)(?:@([^\s`'"<>]+))?/g;
const ACTION = /^\s*-?\s*uses:\s*([\w.-]+\/[\w.-]+)@([\w.-]+)\s*$/gm;

/** Une version que l'on peut comparer : `0.4.0`, `v3.97.9`, `v7`. */
export const estVersion = (texte) => /^v?\d+(\.\d+){0,2}$/.test(texte ?? "");

const nettoyerDepot = (nom) => nom.replace(/\.git$/, "").replace(/[.]+$/, "");

/**
 * Le profil, depuis des textes `{ chemin: contenu }` : ce qui est cité, et où.
 * `proprietaire` écarte les dépôts de Maedow Flow lui-même.
 */
export function profilDe(textes, { proprietaire = "maedow-arch" } = {}) {
  const depots = new Map();
  const paquets = new Map();
  const hooks = new Set();

  const depot = (nom, source, fige = null) => {
    const cle = nettoyerDepot(nom);
    if (cle.split("/")[0].toLowerCase() === proprietaire.toLowerCase()) return;
    const entree = depots.get(cle.toLowerCase()) ?? { depot: cle, fige: null, sources: new Set() };
    entree.sources.add(source);
    if (fige) entree.fige = fige;
    depots.set(cle.toLowerCase(), entree);
  };
  const paquet = (brut, source, version) => {
    const nom = brut.replace(/\.+$/, "");
    if (IGNORES.has(nom)) return;
    const entree = paquets.get(nom) ?? { nom, fige: null, sources: new Set() };
    entree.sources.add(source);
    if (estVersion(version)) entree.fige = version;
    paquets.set(nom, entree);
  };

  for (const [chemin, texte] of Object.entries(textes)) {
    for (const [, owner, repo] of texte.matchAll(DEPOT)) depot(`${owner}/${repo}`, chemin);
    for (const [, , nom, version] of texte.matchAll(NPX)) paquet(nom, chemin, version);
    if (/\.ya?ml$/.test(chemin)) {
      for (const [, nom, version] of texte.matchAll(ACTION)) depot(nom, chemin, estVersion(version) ? version : null);
    }
    if (chemin.endsWith("settings.json")) {
      try {
        for (const evenement of Object.keys(JSON.parse(texte).hooks ?? {})) hooks.add(evenement);
      } catch {
        // Un réglage illisible n'apporte aucun hook ; le contrôle du kit le signale ailleurs.
      }
    }
  }
  depot(AMONT, "skills/LICENCE-JavaScript-Mastery.txt");
  for (const nom of SUIVIS) {
    paquet(nom, "veille", null);
    paquets.get(nom).suivi = true;
  }

  const liste = (map) =>
    [...map.values()]
      .map((e) => ({ ...e, sources: [...e.sources].sort() }))
      .sort((a, b) => (a.depot ?? a.nom).localeCompare(b.depot ?? b.nom));
  return { depots: liste(depots), paquets: liste(paquets), hooks: [...hooks].sort() };
}

/** Les textes du corpus et du kit, lus sur le disque. */
export function textesDuDepot(racine) {
  const textes = {};
  const parcourir = (dossier) => {
    for (const nom of readdirSync(dossier)) {
      const chemin = join(dossier, nom);
      if (statSync(chemin).isDirectory()) parcourir(chemin);
      else if (/\.(md|ya?ml|json|mjs|sh)$/.test(nom) || !nom.includes(".")) {
        textes[relative(racine, chemin).replace(/\\/g, "/")] = readFileSync(chemin, "utf8");
      }
    }
  };
  for (const dossier of ["corpus", "templates"]) parcourir(join(racine, dossier));
  return textes;
}
