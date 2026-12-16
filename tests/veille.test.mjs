// La veille centrale : ce qu'elle surveille, ce qu'elle signale, et ce qu'elle tait.
// Aucun appel réseau : les sources et les issues sont simulées.

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AMONT, profilDe } from "../scripts/veille/profil.mjs";
import { lecteur, versionsDuChangelog } from "../scripts/veille/sources.mjs";
import { comparer, comparerVersions, ecartDeVersion, etatVide } from "../scripts/veille/comparer.mjs";
import { corpsEtat, corpsSemaine, encoderEtat, lireEtat, semaineDu, TITRE_ETAT, titreSemaine } from "../scripts/veille/rapport.mjs";
import { passer } from "../scripts/veille/veille.mjs";

const TEXTES = {
  "corpus/design.md": "Le format [DESIGN.md](https://github.com/google-labs-code/design.md). Contrôle : `npx --yes @google/design.md@0.4.0 lint DESIGN.md`.",
  "corpus/demarrer.md": "Lance `npx ctx7 setup`, puis `npx skills add <éditeur>/<dépôt>#<commit>`, et `npx tsc --noEmit`. Voir github.com/maedow-arch/maedow-flow.git et npx skills.",
  "corpus/plateformes.md": "`npx @playwright/mcp@<version> --isolated`",
  "templates/.github/workflows/ci.yml": "steps:\n      - uses: actions/checkout@v7\n        uses: trufflesecurity/trufflehog@v3.97.9\n      - uses: ./local-action\n",
  "templates/notes.md": "- uses: pas/une-action@v1",
  "templates/.claude/settings.json": JSON.stringify({ hooks: { PreToolUse: [], PreSkillShellCommand: [] } }),
};

test("le profil vient du dépôt : dépôts et paquets cités, versions figées par le kit, hooks branchés", () => {
  const p = profilDe(TEXTES);
  const depots = Object.fromEntries(p.depots.map((d) => [d.depot, d.fige]));
  assert.deepEqual(depots, {
    "actions/checkout": "v7",
    "google-labs-code/design.md": null,
    [AMONT]: null,
    "trufflesecurity/trufflehog": "v3.97.9",
  });
  const paquets = Object.fromEntries(p.paquets.map((x) => [x.nom, x.fige]));
  // `tsc` est le binaire de `typescript` ; `<version>` n'est pas une version.
  assert.deepEqual(paquets, { "@google/design.md": "0.4.0", "@playwright/mcp": null, ctx7: null, skills: null });
  assert.equal(p.paquets.find((x) => x.nom === "skills").suivi, true);
  assert.equal(p.paquets.find((x) => x.nom === "ctx7").suivi, undefined);
  assert.deepEqual(p.hooks, ["PreSkillShellCommand", "PreToolUse"]);
  assert.deepEqual(p.paquets.find((x) => x.nom === "@google/design.md").sources, ["corpus/design.md"]);
});

test("une version se compare nombre à nombre, et l'écart dit s'il peut casser", () => {
  assert.equal(comparerVersions("2.1.40", "2.1.332"), -1);
  assert.equal(comparerVersions("v3.100.1", "3.97.9"), 1);
  assert.equal(ecartDeVersion("0.4.0", "0.5.0"), "rupture");
  assert.equal(ecartDeVersion("0.4.0", "0.4.1"), "mineure");
  assert.equal(ecartDeVersion("v3.97.9", "v3.100.1"), "mineure");
  assert.equal(ecartDeVersion("v3.97.9", "v4.0.0"), "rupture");
  assert.equal(ecartDeVersion("v7", "v7.4.0"), null, "une étiquette flottante suit ses mineures");
  assert.equal(ecartDeVersion("v7", "v8.0.0"), "rupture");
  assert.equal(ecartDeVersion("0.5.0", "0.4.0"), null);
  assert.equal(ecartDeVersion("0.4.0", "nightly"), null);
  assert.equal(ecartDeVersion(null, "1.0.0"), null);
});

const PROFIL = {
  depots: [
    { depot: AMONT, fige: null, sources: ["corpus/manifeste.md"] },
    { depot: "acme/outil", fige: "v2", sources: ["templates/ci.yml"] },
  ],
  paquets: [
    { nom: "@google/design.md", fige: "0.4.0", sources: ["corpus/design.md"] },
    { nom: "skills", fige: null, suivi: true, sources: ["corpus/demarrer.md"] },
    { nom: "ctx7", fige: null, sources: ["corpus/demarrer.md"] },
  ],
  hooks: ["PreSkillShellCommand", "PreToolUse"],
};

const faits = (modif = {}) => ({
  depots: {
    [AMONT]: { statut: "ok", nom: AMONT, archive: false, licence: "MIT", tete: "aaa" },
    "acme/outil": { statut: "ok", nom: "acme/outil", archive: false, licence: "MIT", derniere: "v2.3.0" },
    ...modif.depots,
  },
  paquets: {
    "@google/design.md": { statut: "ok", derniere: "0.4.0", deprecie: null },
    skills: { statut: "ok", derniere: "1.0.0", deprecie: null },
    ctx7: { statut: "ok", derniere: "3.0.0", deprecie: null },
    ...modif.paquets,
  },
  claudeCode: modif.claudeCode ?? { statut: "ok", versions: [{ version: "2.1.348", lignes: ["Added a hook"] }] },
  lectures: modif.lectures ?? { total: 9, echecs: [] },
});

const cles = (r) => r.constats.map((c) => `${c.niveau} ${c.cle}`);

test("le premier passage signale ce qui ne va pas, mais pose la base des changements sans rien en dire", () => {
  const r = comparer(PROFIL, faits({ depots: { "acme/outil": { statut: "ok", nom: "acme/outil", archive: true, licence: "MIT", derniere: "v2.3.0" } } }));
  assert.deepEqual(cles(r), ["alerte depot-archive:acme/outil"]);
  assert.equal(r.etat.amont, "aaa");
  assert.equal(r.etat.versions.skills, "1.0.0");
  assert.equal(r.etat.claudeCode, "2.1.348");
  assert.equal(r.etat.licences["acme/outil"], "MIT");
});

test("une condition se signale une fois, puis de nouveau seulement si elle était partie", () => {
  const archive = faits({ depots: { "acme/outil": { statut: "ok", nom: "acme/outil", archive: true, licence: "MIT" } } });
  const premier = comparer(PROFIL, archive);
  const second = comparer(PROFIL, archive, premier.etat);
  assert.deepEqual(cles(second), []);
  const repare = comparer(PROFIL, faits(), second.etat);
  assert.deepEqual(cles(repare), []);
  assert.deepEqual(cles(comparer(PROFIL, archive, repare.etat)), ["alerte depot-archive:acme/outil"]);
});

test("une version figée dépassée : alerte si elle peut casser, à savoir sinon, et de nouveau à la version suivante", () => {
  const r = comparer(PROFIL, faits({ paquets: { "@google/design.md": { statut: "ok", derniere: "0.5.0", deprecie: null } } }));
  assert.deepEqual(cles(r), ["alerte version:@google/design.md:0.5.0"]);
  assert.match(r.constats[0].detail, /en 0\.x, une mineure peut casser/);
  const mineure = comparer(PROFIL, faits({ paquets: { "@google/design.md": { statut: "ok", derniere: "0.4.2", deprecie: null } } }));
  assert.deepEqual(cles(mineure), ["a-savoir version:@google/design.md:0.4.2"]);
  const suivante = comparer(PROFIL, faits({ paquets: { "@google/design.md": { statut: "ok", derniere: "0.5.1", deprecie: null } } }), r.etat);
  assert.deepEqual(cles(suivante), ["alerte version:@google/design.md:0.5.1"]);
  const flottante = comparer(PROFIL, faits({ depots: { "acme/outil": { statut: "ok", nom: "acme/outil", licence: "MIT", derniere: "v3.0.0" } } }));
  assert.deepEqual(cles(flottante), ["alerte version:acme/outil:v3.0.0"]);
});

test("un changement se compare à la semaine passée : l'amont, la CLI skills, pas les autres paquets", () => {
  const base = comparer(PROFIL, faits()).etat;
  const r = comparer(
    PROFIL,
    faits({
      depots: { [AMONT]: { statut: "ok", nom: AMONT, licence: "MIT", tete: "bbb" } },
      paquets: { skills: { statut: "ok", derniere: "1.1.0" }, ctx7: { statut: "ok", derniere: "4.0.0" } },
    }),
    base,
  );
  assert.deepEqual(cles(r), ["a-savoir amont:bbb", "a-savoir version:skills:1.1.0"]);
  assert.equal(r.constats[0].lien, `https://github.com/${AMONT}/compare/aaa...bbb`);
});

test("un dépôt renommé, une licence changée, un paquet abandonné sont des alertes", () => {
  const base = comparer(PROFIL, faits()).etat;
  const r = comparer(
    PROFIL,
    faits({
      depots: { "acme/outil": { statut: "ok", nom: "nouveau/outil", licence: "BUSL-1.1" } },
      paquets: { ctx7: { statut: "ok", derniere: "3.0.0", deprecie: "Use @upstash/ctx7" } },
    }),
    base,
  );
  assert.deepEqual(cles(r).sort(), [
    "alerte depot-deplace:acme/outil:nouveau/outil",
    "alerte licence:acme/outil:BUSL-1.1",
    "alerte paquet-deprecie:ctx7",
  ]);
});

test("un 404 ne devient une disparition qu'à la deuxième semaine, et un échec de lecture jamais", () => {
  const absent = faits({ paquets: { ctx7: { statut: "absent" } } });
  const une = comparer(PROFIL, absent);
  assert.deepEqual(cles(une), []);
  const deux = comparer(PROFIL, absent, une.etat);
  assert.deepEqual(cles(deux), ["alerte paquet-absent:ctx7"]);
  assert.deepEqual(cles(comparer(PROFIL, absent, comparer(PROFIL, faits(), une.etat).etat)), [], "un retour remet le compte à zéro");
  const erreur = faits({ paquets: { ctx7: { statut: "erreur" } } });
  let etat = etatVide();
  for (let i = 0; i < 4; i += 1) etat = comparer(PROFIL, erreur, etat).etat;
  assert.equal(etat.absences["paquet:ctx7"], undefined);
});

test("une condition déjà signalée reste connue quand sa source ne répond pas une semaine", () => {
  const deprecie = faits({ paquets: { ctx7: { statut: "ok", derniere: "3.0.0", deprecie: "fin" } } });
  const premier = comparer(PROFIL, deprecie);
  const panne = comparer(PROFIL, faits({ paquets: { ctx7: { statut: "erreur" } } }), premier.etat);
  assert.ok(panne.etat.vus.includes("paquet-deprecie:ctx7"));
  assert.deepEqual(cles(comparer(PROFIL, deprecie, panne.etat)), []);
});

test("au-delà de 10 % de lectures en échec, la veille se dit aveugle et ne touche pas à l'état", () => {
  const etat = { ...etatVide(), amont: "aaa" };
  const echecs = [{ url: "https://registry.npmjs.org/ctx7", raison: "HTTP 503" }, { url: "x", raison: "HTTP 503" }];
  const aveugle = comparer(PROFIL, faits({ lectures: { total: 10, echecs } }), etat);
  assert.equal(aveugle.aveugle, true);
  assert.equal(aveugle.etat, etat);
  assert.deepEqual(aveugle.constats, []);
  assert.equal(comparer(PROFIL, faits({ lectures: { total: 10, echecs: echecs.slice(1) } }), etat).aveugle, false, "10 % tout juste passe");
});

test("Claude Code : une ligne qui retire un hook du kit est une alerte, une ligne sur les skills est à savoir, le reste se tait", () => {
  const base = comparer(PROFIL, faits()).etat;
  const r = comparer(
    PROFIL,
    faits({
      claudeCode: {
        statut: "ok",
        versions: [
          { version: "2.1.350", lignes: ["Removed the `PreSkillShellCommand` hook event", "Added `skills` sorting in /skills", "Fixed a typo in the status line"] },
          { version: "2.1.349", lignes: ["Fixed scrolling"] },
          { version: "2.1.348", lignes: ["Added a plugin flag"] },
        ],
      },
    }),
    base,
  );
  assert.deepEqual(cles(r), ["alerte claude-code:2.1.350:Removed the `PreSkillShellCommand` hook event", "a-savoir claude-code:2.1.350"]);
  assert.equal(r.constats[1].detail, "Added `skills` sorting in /skills");
  assert.equal(r.etat.claudeCode, "2.1.350");
});

test("le CHANGELOG de Claude Code se lit version par version", () => {
  const v = versionsDuChangelog("# Changelog\n\n## 2.1.349\n\n- Added A\n- Fixed B\n\n## Unreleased\n\n- x\n\n## 2.1.348\n* Added C\n");
  assert.deepEqual(v, [
    { version: "2.1.349", lignes: ["Added A", "Fixed B"] },
    { version: "2.1.348", lignes: ["Added C"] },
  ]);
});

test("le rapport : la semaine commence le lundi, le titre compte juste, l'état fait l'aller-retour", () => {
  assert.equal(semaineDu(new Date("2026-12-16T09:00:00Z")), "2026-12-14");
  assert.equal(semaineDu(new Date("2026-12-20T23:00:00Z")), "2026-12-14");
  assert.equal(semaineDu(new Date("2026-12-21T06:00:00Z")), "2026-12-21");
  const constats = [
    { niveau: "alerte", cle: "a", titre: "A", detail: "d.", lien: "https://a" },
    { niveau: "alerte", cle: "b", titre: "B", detail: "d", lien: "https://b" },
    { niveau: "a-savoir", cle: "c", titre: "C", detail: "d", lien: "https://c" },
  ];
  assert.equal(titreSemaine("2026-12-14", constats), "Veille · semaine du 2026-12-14 · 2 alertes · 1 à savoir");
  assert.equal(titreSemaine("2026-12-14", constats.slice(2)), "Veille · semaine du 2026-12-14 · 1 à savoir");
  const corps = corpsSemaine(constats);
  assert.match(corps, /^## Alertes/);
  assert.match(corps, /- \*\*A\*\* : d\. \[Voir\]\(https:\/\/a\)/);
  assert.doesNotMatch(corps, /—/);
  const etat = { ...etatVide(), amont: "aaa", vus: ["version:x:1.0.0"] };
  assert.deepEqual(lireEtat(corpsEtat(etat)), etat);
  assert.equal(lireEtat("pas d'état"), null);
  assert.equal(lireEtat("<!-- veille-etat: ZZZZ -->"), null);
  assert.equal(lireEtat(encoderEtat([1, 2])), null);
});

const reponse = (status, corps = {}, entetes = {}) => ({
  status,
  ok: status >= 200 && status < 300,
  headers: { get: (n) => entetes[n.toLowerCase()] ?? null },
  json: async () => corps,
  text: async () => JSON.stringify(corps),
});

test("le lecteur : 404 répond « absent », 5xx se réessaie puis compte un échec, le jeton ne part que vers l'API GitHub", async () => {
  const appels = [];
  const fetch = async (url, { headers }) => {
    appels.push({ url, headers });
    if (url.includes("absent")) return reponse(404);
    if (url.includes("panne")) return reponse(503);
    if (url.includes("coupure")) throw new Error("ECONNRESET");
    return reponse(200, { ok: true });
  };
  const { lire, journal } = lecteur({ fetch, jeton: "secret", pause: 0 });
  assert.deepEqual(await lire("https://api.github.com/repos/a/absent"), { statut: "absent" });
  assert.equal((await lire("https://registry.npmjs.org/panne")).statut, "erreur");
  assert.equal(appels.filter((a) => a.url.includes("panne")).length, 3);
  assert.equal((await lire("https://registry.npmjs.org/coupure")).statut, "erreur");
  assert.equal((await lire("https://raw.githubusercontent.com/x/y/main/CHANGELOG.md")).statut, "ok");
  assert.equal(journal.total, 4);
  assert.equal(journal.echecs.length, 2);
  for (const { url, headers } of appels) {
    assert.match(headers["User-Agent"], /^MaedowFlowWatch\/1\.0 \(\+https:\/\/github\.com\/maedow-arch\/maedow-flow\)$/);
    assert.equal(Boolean(headers.Authorization), url.startsWith("https://api.github.com/"), url);
  }
});

function depotFictif() {
  const racine = mkdtempSync(join(tmpdir(), "veille-"));
  for (const [chemin, texte] of Object.entries(TEXTES)) {
    mkdirSync(join(racine, chemin, ".."), { recursive: true });
    writeFileSync(join(racine, chemin), texte);
  }
  return racine;
}

function issuesFictives(initiales = []) {
  const issues = initiales.map((i) => ({ ...i }));
  const ecrits = [];
  return {
    issues,
    ecrits,
    ouvertes: async () => issues.map((i) => ({ ...i })),
    creer: async (title, body, labels) => {
      const issue = { number: issues.length + 1, title, body, labels };
      issues.push(issue);
      ecrits.push(["créer", title]);
      return issue;
    },
    reecrire: async (number, title, body) => {
      Object.assign(issues.find((i) => i.number === number), { title, body });
      ecrits.push(["réécrire", title]);
    },
    commenter: async (number, body) => ecrits.push(["commenter", issues.find((i) => i.number === number).title, body]),
  };
}

const collecteFixe = (archive, total = 9, echecs = []) => async (profil) => ({
  depots: Object.fromEntries(profil.depots.map((d) => [d.depot, { statut: "ok", nom: d.depot, archive: archive && d.depot === "actions/checkout", licence: "MIT" }])),
  paquets: Object.fromEntries(profil.paquets.map((p) => [p.nom, { statut: "ok", derniere: p.fige ?? "1.0.0" }])),
  claudeCode: { statut: "ok", versions: [{ version: "2.1.348", lignes: [] }] },
  lectures: { total, echecs },
});

test("un passage ouvre l'issue de la semaine et l'issue d'état ; le suivant, sans nouveauté, ne réécrit que l'état", async () => {
  const racine = depotFictif();
  try {
    const depot = issuesFictives();
    const lundi = new Date("2026-12-21T06:00:00Z");
    await passer({ racine, collecte: collecteFixe(true), depotIssues: depot, maintenant: lundi, journal: () => {} });
    assert.deepEqual(depot.ecrits, [
      ["créer", "Veille · semaine du 2026-12-21 · 1 alerte"],
      ["créer", TITRE_ETAT],
    ]);
    assert.deepEqual(depot.issues[0].labels, ["veille"]);
    await passer({ racine, collecte: collecteFixe(true), depotIssues: depot, maintenant: new Date("2026-12-28T06:00:00Z"), journal: () => {} });
    assert.deepEqual(depot.ecrits.slice(2), [["réécrire", TITRE_ETAT]]);
    assert.equal(depot.issues.length, 2);
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
});

test("un second passage dans la même semaine commente l'issue déjà ouverte au lieu d'en ouvrir une autre", async () => {
  const racine = depotFictif();
  try {
    const depot = issuesFictives();
    const lundi = new Date("2026-12-21T06:00:00Z");
    await passer({ racine, collecte: collecteFixe(false), depotIssues: depot, maintenant: lundi, journal: () => {} });
    assert.deepEqual(depot.ecrits, [["créer", TITRE_ETAT]], "rien à signaler : pas d'issue de semaine");
    depot.issues.push({ number: 9, title: "Veille · semaine du 2026-12-21 · 1 à savoir", body: "…" });
    await passer({ racine, collecte: collecteFixe(true), depotIssues: depot, maintenant: new Date("2026-12-22T10:00:00Z"), journal: () => {} });
    assert.equal(depot.ecrits[1][0], "commenter");
    assert.equal(depot.ecrits[1][1], "Veille · semaine du 2026-12-21 · 1 à savoir");
    assert.match(depot.ecrits[1][2], /^Nouveau depuis le passage précédent : 1 alerte\./);
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
});

test("aveugle, la veille ouvre « Veille aveugle » et laisse l'état intact ; en essai, elle n'écrit rien", async () => {
  const racine = depotFictif();
  try {
    const depot = issuesFictives([{ number: 1, title: TITRE_ETAT, body: corpsEtat({ ...etatVide(), amont: "aaa" }) }]);
    const echecs = [{ url: "u1", raison: "HTTP 503" }, { url: "u2", raison: "HTTP 503" }];
    await passer({ racine, collecte: collecteFixe(true, 9, echecs), depotIssues: depot, maintenant: new Date("2026-12-21T06:00:00Z"), journal: () => {} });
    assert.deepEqual(depot.ecrits, [["créer", "Veille aveugle · semaine du 2026-12-21"]]);
    assert.equal(lireEtat(depot.issues[0].body).amont, "aaa");
    const sorties = [];
    const r = await passer({ racine, collecte: collecteFixe(true), maintenant: new Date(), journal: (t) => sorties.push(t) });
    assert.equal(r.constats.length, 1);
    assert.match(sorties[0], /1 alerte/);
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
});
