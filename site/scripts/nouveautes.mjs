/**
 * Le contrôle des nouveautés que le site marque (src/lib/nouveautes.json) :
 * chacune désigne une section qui existe dans le corpus, à une date réelle qui
 * n'est pas à venir. Un titre renommé ferait sinon disparaître son marqueur
 * sans un mot. Partagé par scripts/sync.mjs et par tests/nouveautes.test.mjs.
 *
 * `pages` associe chaque fichier du corpus à son texte. Renvoie la liste des
 * erreurs, vide quand tout est en ordre.
 */
export function erreursDesNouveautes(nouveautes, pages, maintenant = Date.now()) {
  const erreurs = [];
  for (const n of nouveautes) {
    const lieu = `${n.fichier}, « ${n.section} »`;
    const date = Date.parse(n.date);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(n.date ?? "") || Number.isNaN(date) || date > maintenant) {
      erreurs.push(`date invalide ou à venir (${n.date}) : ${lieu}`);
    }
    const texte = pages.get(n.fichier);
    if (texte === undefined) {
      erreurs.push(`page absente du corpus : ${lieu}`);
      continue;
    }
    const titres = texte
      .split(/\r?\n/)
      .filter((l) => /^#{2,3} /.test(l))
      .map((l) => l.replace(/^#{2,3} /, "").trim());
    if (!titres.includes(n.section)) erreurs.push(`section introuvable : ${lieu}`);
  }
  return erreurs;
}
