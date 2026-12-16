/**
 * La comparaison, sans aucune lecture : le profil, les faits de la semaine et l'état
 * de la semaine passée donnent des constats et le nouvel état.
 *
 * Deux sortes de constats :
 * - une **condition** dure tant que sa cause dure (un dépôt archivé, un paquet
 *   abandonné, une version figée dépassée) : elle se signale une fois, et de nouveau
 *   seulement si elle a disparu entre-temps ;
 * - un **changement** compare à la semaine passée (un commit de l'amont, une version
 *   suivie, une version de Claude Code) : la première semaine pose la base et ne dit rien.
 */

import { PAGE_CHANGELOG_CLAUDE_CODE } from "./sources.mjs";

/** Plus de 10 % de lectures en échec : la veille ne compare rien, elle se dit aveugle. */
export const SEUIL_AVEUGLE = 0.1;

/** Un 404 ne devient une disparition qu'à la deuxième semaine de suite. */
export const SEMAINES_AVANT_ABSENCE = 2;

const LIGNE_UTILE = /\b(skills?|hooks?|plugins?|MCP|permissions?|settings\.json|subagents?|allowed-tools|AGENTS\.md|CLAUDE\.md|marketplaces?)\b/i;
const RUPTURE = /\b(remov\w*|deprecat\w*|breaking|renam\w*|no longer|replac\w*)\b/i;
const LIGNES_PAR_VERSION = 8;
const VERSIONS_AU_PLUS = 10;

export const etatVide = () => ({ version: 1, amont: null, versions: {}, licences: {}, claudeCode: null, absences: {}, vus: [] });

const parties = (version) => version.replace(/^v/, "").split(".").map(Number);

/** -1, 0 ou 1 : `v3.97.9` précède `3.100.1`, ce qu'une comparaison de textes ne voit pas. */
export function comparerVersions(a, b) {
  const [x, y] = [parties(a), parties(b)];
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) {
    const ecart = (x[i] ?? 0) - (y[i] ?? 0);
    if (ecart) return Math.sign(ecart);
  }
  return 0;
}

/**
 * La version publiée dépasse-t-elle celle que le kit fige, et casse-t-elle ?
 * Une étiquette flottante (`v7`) suit déjà ses mineures : seule une majeure la dépasse.
 * En `0.x`, une mineure peut casser, comme une majeure.
 */
export function ecartDeVersion(fige, derniere) {
  if (!fige || !derniere || !/^v?\d/.test(derniere)) return null;
  const [f, d] = [parties(fige), parties(derniere)];
  if (f.length === 1) return d[0] > f[0] ? "rupture" : null;
  if (comparerVersions(derniere, fige) <= 0) return null;
  if (d[0] !== f[0] || (f[0] === 0 && d[1] !== f[1])) return "rupture";
  return "mineure";
}

export function comparer(profil, faits, etat = etatVide()) {
  const { total, echecs } = faits.lectures;
  if (total > 0 && echecs.length / total > SEUIL_AVEUGLE) {
    return { aveugle: true, echecs, constats: [], etat };
  }

  const conditions = [];
  const changements = [];
  const suivant = { ...etatVide(), ...structuredClone(etat), vus: [] };
  const condition = (niveau, cle, titre, detail, lien) => conditions.push({ niveau, cle, titre, detail, lien });
  const changement = (niveau, cle, titre, detail, lien) => changements.push({ niveau, cle, titre, detail, lien });

  const absence = (cle, reponse) => {
    if (reponse.statut === "absent") suivant.absences[cle] = (etat.absences?.[cle] ?? 0) + 1;
    else if (reponse.statut === "ok") delete suivant.absences[cle];
    return (suivant.absences[cle] ?? 0) >= SEMAINES_AVANT_ABSENCE;
  };

  for (const { depot, fige, sources } of profil.depots) {
    const f = faits.depots[depot] ?? { statut: "erreur" };
    const lien = `https://github.com/${depot}`;
    const cite = `cité par ${sources.join(", ")}`;
    if (absence(`depot:${depot}`, f)) {
      condition("alerte", `depot-absent:${depot}`, `${depot} ne répond plus`, `404 deux semaines de suite ; ${cite}`, lien);
    }
    if (f.statut !== "ok") continue;
    if (f.archive) condition("alerte", `depot-archive:${depot}`, `${depot} est archivé`, `plus de correctifs à attendre ; ${cite}`, lien);
    if (f.nom && f.nom.toLowerCase() !== depot.toLowerCase()) {
      condition("alerte", `depot-deplace:${depot}:${f.nom}`, `${depot} est devenu ${f.nom}`, `l'adresse citée redirige ; ${cite}`, `https://github.com/${f.nom}`);
    }
    const licenceAvant = etat.licences?.[depot];
    if (licenceAvant !== undefined && licenceAvant !== f.licence) {
      changement("alerte", `licence:${depot}:${f.licence}`, `La licence de ${depot} a changé`, `${licenceAvant ?? "aucune"} devient ${f.licence ?? "aucune"} ; ${cite}`, lien);
    }
    suivant.licences[depot] = f.licence;
    const ecart = ecartDeVersion(fige, f.derniere);
    if (ecart) {
      condition(
        ecart === "rupture" ? "alerte" : "a-savoir",
        `version:${depot}:${f.derniere}`,
        `${depot} publie ${f.derniere}, le kit fige ${fige}`,
        `${ecart === "rupture" ? "version majeure : lire les notes avant de monter" : "mise à jour sans rupture annoncée"} ; ${cite}`,
        `${lien}/releases/tag/${f.derniere}`,
      );
    }
    if (f.tete !== undefined) {
      if (etat.amont && f.tete && etat.amont !== f.tete) {
        changement("a-savoir", `amont:${f.tete}`, `Nouveau commit chez ${depot}`, "le moteur d'origine a bougé : à relire, rien ne se reprend sans PR", `${lien}/compare/${etat.amont}...${f.tete}`);
      }
      if (f.tete) suivant.amont = f.tete;
    }
  }

  for (const { nom, fige, suivi, sources } of profil.paquets) {
    const f = faits.paquets[nom] ?? { statut: "erreur" };
    const lien = `https://www.npmjs.com/package/${nom}`;
    const cite = `cité par ${sources.filter((s) => s !== "veille").join(", ") || "la veille"}`;
    if (absence(`paquet:${nom}`, f)) {
      condition("alerte", `paquet-absent:${nom}`, `${nom} n'est plus sur npm`, `404 deux semaines de suite ; ${cite}`, lien);
    }
    if (f.statut !== "ok") continue;
    if (f.deprecie) condition("alerte", `paquet-deprecie:${nom}`, `${nom} est abandonné`, `« ${f.deprecie} » ; ${cite}`, lien);
    const ecart = ecartDeVersion(fige, f.derniere);
    if (ecart) {
      condition(
        ecart === "rupture" ? "alerte" : "a-savoir",
        `version:${nom}:${f.derniere}`,
        `${nom} publie ${f.derniere}, le kit fige ${fige}`,
        `${ecart === "rupture" ? (fige.startsWith("0.") ? "en 0.x, une mineure peut casser" : "version majeure") + " : lire les notes avant de monter" : "mise à jour sans rupture annoncée"} ; ${cite}`,
        `${lien}/v/${f.derniere}`,
      );
    }
    if (suivi && !fige && f.derniere) {
      const avant = etat.versions?.[nom];
      if (avant && avant !== f.derniere) {
        changement("a-savoir", `version:${nom}:${f.derniere}`, `${nom} passe de ${avant} à ${f.derniere}`, `son comportement porte le kit ; ${cite}`, `${lien}?activeTab=versions`);
      }
      suivant.versions[nom] = f.derniere;
    }
  }

  if (faits.claudeCode?.statut === "ok" && faits.claudeCode.versions.length) {
    const versions = faits.claudeCode.versions;
    if (etat.claudeCode) {
      const nouvelles = versions.filter((v) => comparerVersions(v.version, etat.claudeCode) > 0).slice(0, VERSIONS_AU_PLUS);
      for (const { version, lignes } of nouvelles.reverse()) {
        const hookDuKit = (l) => profil.hooks.some((h) => l.includes(h));
        for (const ligne of lignes.filter((l) => hookDuKit(l) && RUPTURE.test(l))) {
          changement("alerte", `claude-code:${version}:${ligne.slice(0, 60)}`, `Claude Code ${version} touche un hook du kit`, ligne, PAGE_CHANGELOG_CLAUDE_CODE);
        }
        const utiles = lignes.filter((l) => LIGNE_UTILE.test(l) && !(hookDuKit(l) && RUPTURE.test(l)));
        if (utiles.length) {
          const reste = utiles.length - LIGNES_PAR_VERSION;
          const detail = utiles.slice(0, LIGNES_PAR_VERSION).join(" · ") + (reste > 0 ? ` · et ${reste} autres lignes` : "");
          changement("a-savoir", `claude-code:${version}`, `Claude Code ${version} : skills, hooks, plugins ou réglages`, detail, PAGE_CHANGELOG_CLAUDE_CODE);
        }
      }
    }
    suivant.claudeCode = versions.reduce((max, v) => (comparerVersions(v.version, max) > 0 ? v.version : max), versions[0].version);
  }

  // Une condition déjà signalée dont la source n'a pas répondu cette semaine reste connue :
  // sans ça, elle reviendrait la semaine suivante comme une nouveauté.
  const enEchec = new Set([
    ...profil.depots.filter((d) => faits.depots[d.depot]?.statut !== "ok").map((d) => d.depot),
    ...profil.paquets.filter((p) => faits.paquets[p.nom]?.statut !== "ok").map((p) => p.nom),
  ]);
  const dejaVus = new Set(etat.vus ?? []);
  const gardes = [...dejaVus].filter((cle) => enEchec.has(cle.split(":")[1]));
  suivant.vus = [...new Set([...conditions.map((c) => c.cle), ...gardes])].sort();
  const constats = [...conditions.filter((c) => !dejaVus.has(c.cle)), ...changements];
  constats.sort((a, b) => (a.niveau === b.niveau ? 0 : a.niveau === "alerte" ? -1 : 1));
  return { aveugle: false, echecs, constats, etat: suivant };
}
