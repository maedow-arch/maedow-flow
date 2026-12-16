/**
 * La collecte, aux sources primaires seulement : l'API GitHub, le registre npm et le
 * CHANGELOG de Claude Code. Une lecture ne lève jamais d'erreur : elle répond, ou elle
 * échoue et se compte. Un échec n'est jamais une disparition ; seul un 404 en est une.
 */

/** Le robot se nomme : décision du 15/12/2026. */
export const USER_AGENT = "MaedowFlowWatch/1.0 (+https://github.com/maedow-arch/maedow-flow)";

export const CHANGELOG_CLAUDE_CODE = "https://raw.githubusercontent.com/anthropics/claude-code/main/CHANGELOG.md";
export const PAGE_CHANGELOG_CLAUDE_CODE = "https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md";

const attendre = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Un lecteur poli : une requête à la fois, une pause entre deux, et une attente
 * progressive sur 429 et 5xx (trois essais). `fetch` et `pause` s'injectent pour les tests.
 */
export function lecteur({ fetch = globalThis.fetch, jeton = null, pause = 1000, essais = 3 } = {}) {
  const journal = { total: 0, echecs: [] };
  let precedente = 0;

  async function lire(url, { json = true, accepte404 = true } = {}) {
    journal.total += 1;
    const entetes = { "User-Agent": USER_AGENT };
    if (url.startsWith("https://api.github.com/")) {
      entetes.Accept = "application/vnd.github+json";
      if (jeton) entetes.Authorization = `Bearer ${jeton}`;
    } else if (url.startsWith("https://registry.npmjs.org/")) {
      entetes.Accept = "application/vnd.npm.install-v1+json";
    }
    for (let essai = 1; essai <= essais; essai += 1) {
      const ecoule = Date.now() - precedente;
      if (pause && ecoule < pause) await attendre(pause - ecoule);
      precedente = Date.now();
      let reponse;
      try {
        reponse = await fetch(url, { headers: entetes, redirect: "follow", signal: AbortSignal.timeout(15_000) });
      } catch (erreur) {
        if (essai === essais) return echec(url, erreur.message);
        continue;
      }
      if (reponse.status === 404 && accepte404) return { statut: "absent" };
      if (reponse.status === 429 || reponse.status >= 500) {
        if (essai === essais) return echec(url, `HTTP ${reponse.status}`);
        const delai = Number(reponse.headers.get("retry-after")) * 1000 || pause * 2 ** essai;
        await attendre(Math.min(delai, 60_000));
        continue;
      }
      if (!reponse.ok) return echec(url, `HTTP ${reponse.status}`);
      try {
        return { statut: "ok", donnees: json ? await reponse.json() : await reponse.text() };
      } catch (erreur) {
        return echec(url, `réponse illisible : ${erreur.message}`);
      }
    }
    return echec(url, "aucune réponse");
  }

  function echec(url, raison) {
    journal.echecs.push({ url, raison });
    return { statut: "erreur", raison };
  }

  return { lire, journal };
}

const API = "https://api.github.com/repos/";

async function faitsDepot(lire, { depot, fige }, { amont }) {
  const reponse = await lire(`${API}${depot}`);
  if (reponse.statut !== "ok") return { statut: reponse.statut };
  const d = reponse.donnees;
  const faits = { statut: "ok", nom: d.full_name, archive: Boolean(d.archived), licence: d.license?.spdx_id ?? null };
  if (fige) {
    const version = await lire(`${API}${depot}/releases/latest`);
    if (version.statut === "ok") faits.derniere = version.donnees.tag_name ?? null;
  }
  if (amont) {
    const commits = await lire(`${API}${depot}/commits?per_page=1`, { accepte404: false });
    if (commits.statut === "ok") faits.tete = commits.donnees[0]?.sha ?? null;
  }
  return faits;
}

async function faitsPaquet(lire, { nom }) {
  const reponse = await lire(`https://registry.npmjs.org/${nom.replace("/", "%2f")}`);
  if (reponse.statut !== "ok") return { statut: reponse.statut };
  const derniere = reponse.donnees["dist-tags"]?.latest ?? null;
  const deprecie = derniere ? reponse.donnees.versions?.[derniere]?.deprecated ?? null : null;
  return { statut: "ok", derniere, deprecie: deprecie || null };
}

/** Les versions du CHANGELOG de Claude Code, la plus récente d'abord, avec leurs lignes. */
export function versionsDuChangelog(texte) {
  const versions = [];
  for (const bloc of texte.split(/^## /m).slice(1)) {
    const [entete, ...lignes] = bloc.split("\n");
    const version = entete.trim().match(/^v?(\d+\.\d+\.\d+)\b/)?.[1];
    if (!version) continue;
    versions.push({ version, lignes: lignes.filter((l) => /^\s*[-*] /.test(l)).map((l) => l.replace(/^\s*[-*] /, "").trim()) });
  }
  return versions;
}

/** Tous les faits de la semaine, et le journal des lectures (combien, lesquelles ont échoué). */
export async function collecter(profil, options = {}) {
  const { lire, journal } = lecteur(options);
  const depots = {};
  for (const entree of profil.depots) {
    depots[entree.depot] = await faitsDepot(lire, entree, { amont: entree.depot === options.amont });
  }
  const paquets = {};
  for (const entree of profil.paquets) paquets[entree.nom] = await faitsPaquet(lire, entree);
  const changelog = await lire(CHANGELOG_CLAUDE_CODE, { json: false, accepte404: false });
  const claudeCode =
    changelog.statut === "ok" ? { statut: "ok", versions: versionsDuChangelog(changelog.donnees).slice(0, 40) } : { statut: changelog.statut };
  return { depots, paquets, claudeCode, lectures: { total: journal.total, echecs: journal.echecs } };
}
