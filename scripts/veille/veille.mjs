#!/usr/bin/env node
/**
 * La veille centrale de Maedow Flow, une fois par semaine (`.github/workflows/veille.yml`).
 *
 *   node scripts/veille/veille.mjs           lit, compare, puis écrit les issues (GITHUB_TOKEN)
 *   node scripts/veille/veille.mjs --essai   lit et compare, affiche le rapport, n'écrit rien
 *
 * Elle ne lit que des sources primaires et n'écrit que des issues : l'issue de la semaine
 * quand quelque chose a bougé, « Veille aveugle » quand elle n'a pas pu lire, et
 * « Veille · état », sa mémoire. Elle n'écrit jamais dans le dépôt.
 */

import { fileURLToPath } from "node:url";
import { AMONT, profilDe, textesDuDepot } from "./profil.mjs";
import { collecter, USER_AGENT } from "./sources.mjs";
import { comparer, etatVide } from "./comparer.mjs";
import { corpsAveugle, corpsEtat, corpsSemaine, lireEtat, prefixeSemaine, semaineDu, TITRE_ETAT, titreSemaine } from "./rapport.mjs";

/** Les issues ouvertes du dépôt, et de quoi en créer ou en réécrire une. */
export function issues({ depot, jeton, fetch = globalThis.fetch }) {
  const appel = async (chemin, { methode = "GET", corps } = {}) => {
    const reponse = await fetch(`https://api.github.com/repos/${depot}${chemin}`, {
      method: methode,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${jeton}`,
        "User-Agent": USER_AGENT,
        ...(corps ? { "Content-Type": "application/json" } : {}),
      },
      body: corps ? JSON.stringify(corps) : undefined,
    });
    if (!reponse.ok) throw new Error(`${methode} ${chemin} : HTTP ${reponse.status} ${await reponse.text()}`);
    return reponse.json();
  };
  return {
    async ouvertes() {
      const toutes = [];
      for (let page = 1; page <= 10; page += 1) {
        const lot = await appel(`/issues?state=open&per_page=100&page=${page}`);
        toutes.push(...lot.filter((i) => !i.pull_request));
        if (lot.length < 100) break;
      }
      return toutes;
    },
    creer: (titre, corps, etiquettes) => appel("/issues", { methode: "POST", corps: { title: titre, body: corps, labels: etiquettes } }),
    reecrire: (numero, titre, corps) => appel(`/issues/${numero}`, { methode: "PATCH", corps: { title: titre, body: corps } }),
    commenter: (numero, corps) => appel(`/issues/${numero}/comments`, { methode: "POST", corps: { body: corps } }),
  };
}

/**
 * Un passage complet. Tout ce qui touche le monde s'injecte : la lecture des sources
 * (`collecte`), les issues (`depotIssues`) et l'horloge. Sans `depotIssues`, rien ne s'écrit.
 */
export async function passer({ racine, collecte, depotIssues = null, maintenant = new Date(), journal = console.log }) {
  const profil = profilDe(textesDuDepot(racine));
  const ouvertes = depotIssues ? await depotIssues.ouvertes() : [];
  const issueEtat = ouvertes.find((i) => i.title === TITRE_ETAT && lireEtat(i.body));
  const etat = issueEtat ? lireEtat(issueEtat.body) : etatVide();
  const faits = await collecte(profil);
  const resultat = comparer(profil, faits, etat);
  const semaine = semaineDu(maintenant);

  if (resultat.aveugle) {
    const titre = `Veille aveugle · semaine du ${semaine}`;
    const corps = corpsAveugle(resultat.echecs, faits.lectures.total);
    journal(`${titre}\n\n${corps}`);
    if (depotIssues) {
      const existante = ouvertes.find((i) => i.title === titre);
      if (existante) await depotIssues.reecrire(existante.number, titre, corps);
      else await depotIssues.creer(titre, corps, ["veille"]);
    }
    return { ...resultat, issueEtat: issueEtat?.number ?? null };
  }

  if (resultat.constats.length) {
    const titre = titreSemaine(semaine, resultat.constats);
    const corps = corpsSemaine(resultat.constats);
    journal(`${titre}\n\n${corps}`);
    if (depotIssues) {
      // Un second passage la même semaine ne signale que ce qui est nouveau depuis le premier :
      // il le dit en commentaire de l'issue déjà ouverte, au lieu d'en ouvrir une autre.
      const existante = ouvertes.find((i) => i.title.startsWith(prefixeSemaine(semaine)));
      if (existante) await depotIssues.commenter(existante.number, `Nouveau depuis le passage précédent : ${titre.slice(prefixeSemaine(semaine).length + 3)}.\n\n${corps}`);
      else await depotIssues.creer(titre, corps, ["veille"]);
    }
  } else {
    journal(`${prefixeSemaine(semaine)} : rien à signaler (${faits.lectures.total} lectures).`);
  }

  if (depotIssues) {
    const corps = corpsEtat(resultat.etat, maintenant);
    if (issueEtat) await depotIssues.reecrire(issueEtat.number, TITRE_ETAT, corps);
    else await depotIssues.creer(TITRE_ETAT, corps, ["veille"]);
  }
  return resultat;
}

async function principal() {
  const essai = process.argv.includes("--essai");
  const jeton = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || null;
  const depot = process.env.GITHUB_REPOSITORY || "maedow-arch/maedow-flow";
  if (!essai && !jeton) {
    console.error("La veille écrit des issues : il lui faut GITHUB_TOKEN. Pour lire sans rien écrire : --essai.");
    process.exit(1);
  }
  const racine = fileURLToPath(new URL("../../", import.meta.url));
  const resultat = await passer({
    racine,
    collecte: (profil) => collecter(profil, { jeton, amont: AMONT }),
    depotIssues: essai ? null : issues({ depot, jeton }),
  });
  if (essai) console.log(`\n(essai : rien n'a été écrit ; ${resultat.constats.length} constats)`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  principal().catch((erreur) => {
    console.error(erreur.message);
    process.exit(1);
  });
}
