/**
 * Les skills que livre le plugin : le cycle (repris de JavaScript-Mastery-Pro/skills)
 * et /flow. Claude Code charge un skill d'après son dossier et son frontmatter ;
 * une erreur ici ne se voit qu'au moment où l'on tape la commande.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SKILLS = fileURLToPath(new URL("../skills/", import.meta.url));
const CYCLE = ["architect", "audit", "check", "develop", "diagnose", "document", "scope", "sync", "test"];

const dossiers = readdirSync(SKILLS).filter((n) => statSync(join(SKILLS, n)).isDirectory());

function frontmatter(nom) {
  const texte = readFileSync(join(SKILLS, nom, "SKILL.md"), "utf8").replace(/\r\n/g, "\n");
  const bloc = texte.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(bloc, `${nom} : frontmatter absent`);
  return Object.fromEntries(
    bloc[1]
      .split("\n")
      .map((l) => l.match(/^([\w-]+):\s*(.*)$/))
      .filter(Boolean)
      .map(([, cle, valeur]) => [cle, valeur.replace(/^"|"$/g, "")]),
  );
}

test("le plugin livre les neuf skills du cycle et /flow, et rien d'autre", () => {
  assert.deepEqual(dossiers.sort(), [...CYCLE, "flow"].sort());
});

const fichiers = (dossier) =>
  readdirSync(dossier, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? fichiers(join(dossier, e.name)) : [join(dossier, e.name)],
  );
const textes = () => fichiers(SKILLS).map((f) => [f, readFileSync(f, "utf8")]);

test("chaque skill porte le nom de son dossier et dit quand l'employer, en moins de 400 caractères", () => {
  for (const nom of dossiers) {
    const fm = frontmatter(nom);
    assert.equal(fm.name, nom, `${nom} : name doit égaler le nom du dossier`);
    assert.ok((fm.description ?? "").length >= 40, `${nom} : description trop courte pour déclencher le skill`);
    // Chaque description se charge dans chaque session, skill invoqué ou non.
    assert.ok(fm.description.length <= 400, `${nom} : description de ${fm.description.length} caractères`);
  }
});

test("aucun skill ne renvoie plus à /debug, qui est le skill intégré de Claude Code", () => {
  for (const [fichier, texte] of textes()) assert.doesNotMatch(texte, /\/debug\b/, fichier);
});

/**
 * `allowed-tools` ne limite rien : il dispense de confirmation, pendant le tour
 * qui invoque le skill. On n'y met donc que la lecture, les commandes git qui
 * ne modifient rien, et l'écriture dans les fichiers que le skill possède. Le
 * reste passe par les invites ordinaires de l'utilisateur.
 */
const OUTILS_SANS_PORTEE = new Set(["Read", "Grep", "Glob", "Agent", "AskUserQuestion"]);
const COMMANDES_EXACTES = new Set([
  "git fetch --quiet",
  "git remote",
  "git tag --sort=-creatordate",
  'node "${CLAUDE_SKILL_DIR}/../../scripts/flow.mjs" *',
]);
const LECTURES = /^(git (status|diff|log|show|rev-parse|rev-list|merge-base|ls-files)|gh pr view) \*$/;

function jugerOutils(valeur) {
  const entrees = [];
  let profondeur = 0;
  let courante = "";
  for (const c of valeur) {
    if (c === "(") profondeur++;
    if (c === ")") profondeur--;
    if (c === "," && profondeur === 0) {
      entrees.push(courante.trim());
      courante = "";
    } else courante += c;
  }
  entrees.push(courante.trim());

  return entrees.filter(Boolean).flatMap((entree) => {
    const [, outil, portee] = entree.match(/^(\w+)(?:\((.*)\))?$/) ?? [];
    if (!outil) return [`${entree} : illisible`];
    if (portee === undefined) return OUTILS_SANS_PORTEE.has(outil) ? [] : [`${entree} : sans portée`];
    if (outil === "Bash") {
      return COMMANDES_EXACTES.has(portee) || LECTURES.test(portee) ? [] : [`${entree} : commande qui n'est pas une lecture`];
    }
    if (outil === "Edit") {
      const partout = ["*", "**", "**/*", "./**"].includes(portee) || /^(\/|~|\.\.)/.test(portee);
      return partout ? [`${entree} : portée qui couvre tout le disque ou tout le projet`] : [];
    }
    // Write(...) et NotebookEdit(...) ne correspondent à aucun appel : la portée d'une écriture s'écrit Edit(...).
    return [`${entree} : outil non prévu avec une portée`];
  });
}

test("allowed-tools ne pré-autorise que la lecture et l'écriture dans les fichiers du skill", () => {
  for (const nom of dossiers) {
    const valeur = frontmatter(nom)["allowed-tools"];
    assert.ok(valeur, `${nom} : allowed-tools absent`);
    assert.deepEqual(jugerOutils(valeur), [], nom);
  }
});

test("le jugement des outils refuse les pré-autorisations larges, et laisse passer leurs voisines", () => {
  for (const refuse of ["Bash", "Write", "Edit", "PowerShell", "Bash(npm *)", "Bash(git push *)", "Bash(git commit *)", "Bash(git branch *)", "Bash(git fetch *)", "Edit(**)", "Edit(//etc/**)", "Edit(~/.ssh/**)", "Write(docs/**)", "WebFetch"]) {
    assert.equal(jugerOutils(`Read, ${refuse}`).length, 1, refuse);
  }
  assert.deepEqual(jugerOutils("Read, Grep, Bash(git diff *), Bash(git fetch --quiet), Edit(docs/specs/**), Edit(**/AGENTS.md)"), []);
});

/** Après une compaction, Claude Code ne restaure que les 5 000 premiers tokens d'un skill invoqué. */
const tropLong = (texte) => Buffer.byteLength(texte) >= 20000 || texte.split("\n").length > 500;

test("chaque SKILL.md tient entier dans ce que Claude Code restaure après une compaction", () => {
  for (const nom of dossiers) {
    const texte = readFileSync(join(SKILLS, nom, "SKILL.md"), "utf8");
    assert.equal(tropLong(texte), false, `${nom} : ${Buffer.byteLength(texte)} octets`);
  }
  assert.equal(tropLong("x".repeat(20000)), true);
  assert.equal(tropLong("x\n".repeat(501)), true);
  assert.equal(tropLong("x".repeat(19999)), false);
});

test("les neuf skills du cycle portent le même bloc des règles Maedow Flow", () => {
  const blocs = CYCLE.map((nom) => {
    const texte = readFileSync(join(SKILLS, nom, "SKILL.md"), "utf8");
    const bloc = texte.match(/<!-- OUTPUT-STYLE:START -->[\s\S]*?<!-- OUTPUT-STYLE:END -->/);
    assert.ok(bloc, `${nom} : bloc commun absent`);
    return bloc[0];
  });
  for (const bloc of blocs) assert.equal(bloc, blocs[0], "le bloc commun a divergé d'un skill à l'autre");
  for (const code of ["MF-003", "MF-006", "MF-013", "MF-016", "MF-017"]) assert.ok(blocs[0].includes(code), code);
  // L'amont proscrivait les mots composés : en français, c'est une faute (MF-017).
  assert.doesNotMatch(blocs[0], /no hyphenated compounds/);
});

/** Les lignes qui prennent `main` pour base sans avoir cherché `develop`, sur la ligne même ou juste avant. */
const baseSansDevelop = (texte) =>
  texte
    .split("\n")
    .filter((l, i, lignes) => /rev-parse --verify main/.test(l) && !/develop/.test(l) && !/develop/.test(lignes[i - 1] ?? ""));

test("un skill compare toujours à develop quand elle existe, d'où partent les branches (MF-003)", () => {
  for (const [fichier, texte] of textes()) assert.deepEqual(baseSansDevelop(texte), [], fichier);
  assert.equal(baseSansDevelop("Base: `main` if `git rev-parse --verify main` succeeds, else `master`.").length, 1);
  assert.equal(baseSansDevelop("# base: main, else master\ngit rev-parse --verify main").length, 1);
  assert.equal(baseSansDevelop("git rev-parse --verify develop\ngit rev-parse --verify main").length, 0);
});

test("aucun skill ne prescrit de trailer d'attribution (MF-017)", () => {
  for (const [fichier, texte] of textes()) assert.doesNotMatch(texte, /Co-Authored-By:/i, fichier);
});

test("rien de l'amont ne reste illisible chez l'utilisateur : encodage abîmé, guide non livré", () => {
  for (const [fichier, texte] of textes()) {
    assert.doesNotMatch(texte, /Â|Ã|â€/, fichier);
    assert.doesNotMatch(texte, /docs\/conventions\.md/, fichier);
  }
});

test("la licence de l'amont accompagne les skills repris (MIT)", () => {
  const licence = join(SKILLS, "LICENCE-JavaScript-Mastery.txt");
  assert.ok(existsSync(licence));
  const texte = readFileSync(licence, "utf8");
  assert.match(texte, /^MIT License/);
  assert.match(texte, /Copyright \(c\) 2026 JavaScript Mastery/);
});
