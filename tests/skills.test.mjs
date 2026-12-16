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

test("chaque skill porte le nom de son dossier et dit quand l'employer", () => {
  for (const nom of dossiers) {
    const fm = frontmatter(nom);
    assert.equal(fm.name, nom, `${nom} : name doit égaler le nom du dossier`);
    assert.ok((fm.description ?? "").length >= 40, `${nom} : description trop courte pour déclencher le skill`);
  }
});

test("aucun skill ne renvoie plus à /debug, qui est le skill intégré de Claude Code", () => {
  const fichiers = (dossier) =>
    readdirSync(dossier, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? fichiers(join(dossier, e.name)) : [join(dossier, e.name)],
    );
  for (const fichier of fichiers(SKILLS)) {
    assert.doesNotMatch(readFileSync(fichier, "utf8"), /\/debug\b/, fichier);
  }
});

test("la licence de l'amont accompagne les skills repris (MIT)", () => {
  const licence = join(SKILLS, "LICENCE-JavaScript-Mastery.txt");
  assert.ok(existsSync(licence));
  const texte = readFileSync(licence, "utf8");
  assert.match(texte, /^MIT License/);
  assert.match(texte, /Copyright \(c\) 2026 JavaScript Mastery/);
});
