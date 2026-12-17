/**
 * Le contrôle des couleurs (MF-018) refuse ce qui sort de DESIGN.md, et
 * seulement ça. Chaque refus a son cas légitime voisin : un contrôle qui crie
 * sur le fichier des tokens lui-même serait retiré de la CI dans la journée.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { constater, controlerProjet, normaliser, paletteDe } from "../templates/.github/scripts/design.mjs";

const SCRIPT = fileURLToPath(new URL("../templates/.github/scripts/design.mjs", import.meta.url));
const MODELE = readFileSync(new URL("../templates/DESIGN.md", import.meta.url), "utf8");

const DESIGN = `---
version: alpha
name: Essai
colors:
  # #ABCDEF dans un commentaire ne déclare rien
  primary: "#1F5FD1"
  on-primary: "#fff"
  accent: "oklch(62% 0.18 250)"
---

# Essai
`;
const PALETTE = paletteDe(DESIGN);
const refus = (ligne) => constater(ligne, PALETTE).map((e) => e.valeur);

test("la palette se lit dans l'en-tête de DESIGN.md, commentaires exclus", () => {
  assert.deepEqual([...PALETTE].sort(), ["#1f5fd1", "#ffffff", "oklch(62% 0.18 250)"]);
  assert.equal(paletteDe("# Pas d'en-tête\n\ncolor: #123456\n").size, 0);
});

test("le modèle DESIGN.md du kit fournit une palette", () => {
  assert.ok(paletteDe(MODELE).has("#1f5fd1"));
  assert.ok(paletteDe(MODELE).has("#b3261e"));
});

test("la palette lit aussi les couleurs groupées sous light et dark (format 0.5.0)", () => {
  const groupe = "---\ncolors:\n  primary: \"#1F5FD1\"\n  light:\n    background: \"#FBFBFA\"\n  dark:\n    background: \"#121211\"\n---\n";
  assert.deepEqual([...paletteDe(groupe)].sort(), ["#121211", "#1f5fd1", "#fbfbfa"]);
  assert.deepEqual(constater("background: #121211;", paletteDe(groupe)), []);
});

test("le modèle DESIGN.md du kit déclare ses tokens de mouvement, que le format lit depuis 0.5.0", () => {
  const entete = MODELE.split(/^---$/m)[1];
  for (const nom of ["state-change", "surface-enter", "surface-exit"]) assert.match(entete, new RegExp(`^  ${nom}:\\n    duration: \\d+ms`, "m"));
});

test("normaliser rapproche les écritures d'une même couleur", () => {
  assert.equal(normaliser("#FFF"), "#ffffff");
  assert.equal(normaliser("#1F5FD1FF"), "#1f5fd1");
  assert.equal(normaliser("rgb( 31 , 95, 209 )"), "rgb(31,95,209)");
});

test("MF-018 : une couleur hexadécimale hors palette est refusée", () => {
  assert.deepEqual(refus("  color: #FF0000;"), ["#FF0000"]);
  assert.deepEqual(refus('<div className="bg-[#123456]">'), ["#123456"]);
  assert.deepEqual(refus("const ombre = '#0008';"), ["#0008"]);
});

test("MF-018 : une couleur de la palette passe, quelle que soit sa casse ou sa forme", () => {
  assert.deepEqual(refus("  --color-primary: #1f5fd1;"), []);
  assert.deepEqual(refus("  --color-on-primary: #FFFFFF;"), []);
  assert.deepEqual(refus('<rect fill="#1F5FD1" />'), []);
});

test("MF-018 : une couleur fonctionnelle littérale hors palette est refusée", () => {
  assert.deepEqual(refus("box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);"), ["rgba(0, 0, 0, 0.2)"]);
  assert.deepEqual(refus("color: hsl(210 40% 50%);"), ["hsl(210 40% 50%)"]);
  assert.deepEqual(refus("color: oklch(70% 0.1 30);"), ["oklch(70% 0.1 30)"]);
});

test("MF-018 : une couleur fonctionnelle de la palette, ou faite de tokens, passe", () => {
  assert.deepEqual(refus("--accent: oklch(62% 0.18 250);"), []);
  assert.deepEqual(refus("color: hsl(var(--primary));"), []);
  assert.deepEqual(refus("color: rgb(var(--texte) / 0.6);"), []);
});

test("MF-018 : une transparence d'une couleur de la palette passe, sous toutes ses notations", () => {
  assert.deepEqual(refus("box-shadow: 0 0 0 4px rgba(31, 95, 209, 0.25);"), []);
  assert.deepEqual(refus("background: rgb(31 95 209 / 12%);"), []);
  assert.deepEqual(refus("border-color: #1F5FD133;"), []);
  assert.deepEqual(refus("color: rgba(255,255,255,.6);"), []);
  assert.deepEqual(refus("outline-color: hsla(0, 0%, 100%, 0.4);"), []);
  // Une palette écrite en rgb() admet aussi l'hexadécimal de la même couleur.
  const rgb = paletteDe('---\ncolors:\n  primary: "rgb(0, 245, 138)"\n---\n');
  assert.deepEqual(constater("color: #00f58a80;", rgb), []);
});

test("MF-018 : une transparence d'une couleur hors palette reste refusée", () => {
  assert.deepEqual(refus("box-shadow: 0 0 0 4px rgba(31, 95, 210, 0.25);"), ["rgba(31, 95, 210, 0.25)"]);
  assert.deepEqual(refus("border-color: #1F5FD233;"), ["#1F5FD233"]);
  assert.deepEqual(refus("background: hsl(210 40% 50% / 0.5);"), ["hsl(210 40% 50% / 0.5)"]);
  // oklch() ne se calcule pas : sa transparence s'écrit telle que DESIGN.md la déclare.
  assert.deepEqual(refus("color: oklch(62% 0.18 250 / 0.5);"), ["oklch(62% 0.18 250 / 0.5)"]);
});

test("MF-018 : la palette par défaut de Tailwind est refusée", () => {
  assert.deepEqual(refus('<p className="text-gray-500 hover:bg-blue-600 dark:border-x-slate-950">'), [
    "text-gray-500",
    "bg-blue-600",
    "border-x-slate-950",
  ]);
  assert.deepEqual(refus('<div className="bg-red-500/50">'), ["bg-red-500"]);
});

test("MF-018 : les classes de tokens et les mots voisins passent", () => {
  assert.deepEqual(refus('<p className="text-primary bg-surface border-border text-muted">'), []);
  assert.deepEqual(refus("const marge = '--text-gray-500';"), []);
  assert.deepEqual(refus("// la couleur neutre est un gris de 500"), []);
});

test("MF-018 : ce qui n'est pas une couleur passe", () => {
  assert.deepEqual(refus("class Cache { #face = 1; #fade() {} lire() { return this.#face; } }"), []);
  assert.deepEqual(refus("const html = '&#123;';"), []);
  assert.deepEqual(refus('<a href="#apropos">'), []);
  assert.deepEqual(refus("const id = '#1';"), []);
});

test("MF-018 : une exception passe avec sa raison, sur la ligne ou juste au-dessus", () => {
  assert.deepEqual(refus('<path fill="#4285F4" /> {/* design-exception: logo Google, couleurs imposées */}'), []);
  assert.deepEqual(constater("/* design-exception: logo du partenaire */\n.logo { color: #E10600; }", PALETTE), []);
});

test("MF-018 : une exception sans raison est refusée", () => {
  const ecarts = constater(".logo { color: #E10600; } /* design-exception: */", PALETTE);
  assert.equal(ecarts.length, 1);
  assert.equal(ecarts[0].motif, "exception sans raison");
  assert.equal(constater("// design-exception\n.logo { color: #E10600; }", PALETTE).length, 1);
});

test("MF-018 : l'exception ne couvre que la ligne suivante", () => {
  assert.equal(constater("// design-exception: logo\n.a { color: #E10600; }\n.b { color: #E10600; }", PALETTE).length, 1);
});

function projet(fichiers) {
  const dossier = mkdtempSync(join(tmpdir(), "maedow-flow-design-"));
  for (const [chemin, contenu] of Object.entries(fichiers)) {
    mkdirSync(join(dossier, chemin, ".."), { recursive: true });
    writeFileSync(join(dossier, chemin), contenu);
  }
  return dossier;
}

test("sans DESIGN.md, le contrôle n'a rien à dire", () => {
  const dossier = projet({ "src/App.tsx": 'export const A = () => <p className="text-red-500" />;\n' });
  assert.equal(controlerProjet(dossier), null);
  const sortie = spawnSync(process.execPath, [SCRIPT, "--racine", dossier], { encoding: "utf8" });
  assert.equal(sortie.status, 0);
});

test("le contrôle lit les sources du projet, pas les dépendances, les fichiers générés ni les autres formats", () => {
  const dossier = projet({
    "DESIGN.md": DESIGN,
    "src/theme.css": ":root { --primary: #1F5FD1; }\n",
    "src/Carte.tsx": 'export const C = () => <div style={{ color: "#C0FFEE" }} />;\n',
    "node_modules/lib/index.js": "const c = '#123456';\n",
    "dist/app.js": "const c = '#123456';\n",
    "public/logo.svg": '<svg><path fill="#123456"/></svg>\n',
    "src/vendor.min.js": "var c='#123456';\n",
    "README.md": "La couleur #123456.\n",
  });
  execFileSync("git", ["init", "-q"], { cwd: dossier });
  assert.deepEqual(controlerProjet(dossier), [{ fichier: "src/Carte.tsx", ligne: 1, valeur: "#C0FFEE", motif: "absente de DESIGN.md" }]);

  const sortie = spawnSync(process.execPath, [SCRIPT, "--racine", dossier], { encoding: "utf8" });
  assert.equal(sortie.status, 1);
  assert.match(sortie.stderr, /src\/Carte\.tsx:1 : #C0FFEE/);
});

test("MF-018 : le dossier de /direction (docs/design/) n'est pas lu, et lui seul", () => {
  const dossier = projet({
    "DESIGN.md": DESIGN,
    "docs/design/directions/a-bleu/accueil.html": '<p style="color: #C0FFEE">Direction écartée</p>\n',
    "docs/design/planche.html": "<style>.non { background: #F7F5F0; }</style>\n",
    "docs/guide.html": '<p style="color: #BADA55">Guide</p>\n',
    "src/design/carte.css": ".carte { color: #ABC123; }\n",
  });
  execFileSync("git", ["init", "-q"], { cwd: dossier });
  assert.deepEqual(
    controlerProjet(dossier).map((e) => e.fichier).sort(),
    ["docs/guide.html", "src/design/carte.css"],
  );
});

test("un projet conforme passe, même hors d'un dépôt git", () => {
  const dossier = projet({
    "DESIGN.md": DESIGN,
    "src/theme.css": ":root { --primary: #1F5FD1; --on-primary: #FFF; }\n",
    "src/Bouton.tsx": 'export const B = () => <button className="bg-primary text-on-primary" />;\n',
    "node_modules/lib/index.js": "const c = '#123456';\n",
  });
  assert.deepEqual(controlerProjet(dossier), []);
  const sortie = spawnSync(process.execPath, [SCRIPT, "--racine", dossier], { encoding: "utf8" });
  assert.equal(sortie.status, 0);
});

test("la CI du kit lance le lint de DESIGN.md puis le contrôle des couleurs, seulement quand DESIGN.md existe", () => {
  const ci = readFileSync(new URL("../templates/.github/workflows/ci.yml", import.meta.url), "utf8");
  const etape = ci.slice(ci.indexOf("- name: Design"));
  assert.match(etape, /if: hashFiles\('DESIGN\.md'\) != ''/);
  assert.match(etape, /npx --yes @google\/design\.md@\d+\.\d+\.\d+ lint DESIGN\.md/);
  assert.match(etape, /node \.github\/scripts\/design\.mjs/);
});
