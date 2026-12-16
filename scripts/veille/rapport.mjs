/**
 * Ce que la veille écrit : l'issue de la semaine, l'issue « Veille aveugle », et l'état,
 * gardé dans un bloc caché de l'issue « Veille · état ». Rien ici ne lit ni n'écrit :
 * des textes en entrée, des textes en sortie.
 */

export const TITRE_ETAT = "Veille · état";
const MARQUE = /<!-- veille-etat: ([A-Za-z0-9+/=]+) -->/;

/** Le lundi de la semaine, en UTC : la semaine que l'issue désigne. */
export function semaineDu(date = new Date()) {
  const jour = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  jour.setUTCDate(jour.getUTCDate() - ((jour.getUTCDay() + 6) % 7));
  return jour.toISOString().slice(0, 10);
}

const compte = (n, singulier, pluriel) => `${n} ${n > 1 ? pluriel : singulier}`;

export const prefixeSemaine = (semaine) => `Veille · semaine du ${semaine}`;

export function titreSemaine(semaine, constats) {
  const alertes = constats.filter((c) => c.niveau === "alerte").length;
  const aSavoir = constats.length - alertes;
  const parties = [];
  if (alertes) parties.push(compte(alertes, "alerte", "alertes"));
  if (aSavoir) parties.push(`${aSavoir} à savoir`);
  return [prefixeSemaine(semaine), ...parties].join(" · ");
}

const ligne = ({ titre, detail, lien }) => `- **${titre}** : ${detail.replace(/[.\s]+$/, "")}. [Voir](${lien})`;

export function corpsSemaine(constats) {
  const sections = [
    ["Alertes", "Ce que Maedow Flow prescrit a bougé : à trancher avant la prochaine mise en production.", constats.filter((c) => c.niveau === "alerte")],
    ["À savoir", "Rien ne casse, mais le workflow pourrait en tenir compte.", constats.filter((c) => c.niveau !== "alerte")],
  ];
  const blocs = sections
    .filter(([, , liste]) => liste.length)
    .map(([titre, chapeau, liste]) => [`## ${titre}`, "", chapeau, "", ...liste.map(ligne)].join("\n"));
  return [
    ...blocs,
    "---",
    "Écrite par la veille (`scripts/veille/`), aux sources primaires : l'API GitHub, le registre npm, le CHANGELOG de Claude Code. " +
      "Elle n'écrit jamais dans le dépôt : une décision passe par une pull request, avec sa ligne de `CHANGELOG.md` si elle touche le corpus ou le kit. " +
      "Fermer l'issue une fois chaque ligne tranchée.",
  ].join("\n\n");
}

export function corpsAveugle(echecs, total) {
  return [
    `La veille n'a pas pu lire ${echecs.length} sources sur ${total} : elle n'a rien comparé, et l'état reste celui de la semaine passée.`,
    "Un échec de lecture n'est jamais une disparition. Si la panne dure, la cause est de notre côté (jeton, limite de l'API) ou chez la source.",
    "",
    ...echecs.map(({ url, raison }) => `- ${url} : ${raison}`),
  ].join("\n");
}

export function encoderEtat(etat) {
  return `<!-- veille-etat: ${Buffer.from(JSON.stringify(etat), "utf8").toString("base64")} -->`;
}

/** L'état caché dans un corps d'issue, ou `null` s'il manque ou ne se lit pas. */
export function lireEtat(corps) {
  const trouve = (corps ?? "").match(MARQUE);
  if (!trouve) return null;
  try {
    const etat = JSON.parse(Buffer.from(trouve[1], "base64").toString("utf8"));
    return etat && typeof etat === "object" && !Array.isArray(etat) ? etat : null;
  } catch {
    return null;
  }
}

export function corpsEtat(etat, quand = new Date()) {
  return [
    "Cette issue garde la mémoire de la veille d'une semaine à l'autre : ce qu'elle a déjà signalé, les versions et le commit qu'elle a vus.",
    "Elle se réécrit à chaque passage. La laisser ouverte et épinglée ; la fermer ou la vider fait repartir la veille de zéro, et chaque condition encore vraie sera signalée de nouveau.",
    "",
    `Dernier passage : ${quand.toISOString().slice(0, 16).replace("T", " ")} UTC.`,
    "",
    encoderEtat(etat),
  ].join("\n");
}
