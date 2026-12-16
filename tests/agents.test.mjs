/**
 * Les sous-agents que livre le plugin. Les skills du cycle confient la lecture
 * du code à `scout` et les recherches à `researcher` ; tant que personne ne les
 * livrait, chaque appel retombait sur un agent qui héritait du modèle de la
 * session et de tous ses outils.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = fileURLToPath(new URL("../", import.meta.url));
const AGENTS = join(RACINE, "agents");
const PLUGIN = "maedow-flow";

/** Les outils qui écrivent : aucun sous-agent du plugin n'en reçoit. */
const ECRIVENT = ["Write", "Edit", "MultiEdit", "NotebookEdit"];

function frontmatter(fichier) {
  const texte = readFileSync(fichier, "utf8").replace(/\r\n/g, "\n");
  const bloc = texte.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(bloc, `${fichier} : frontmatter absent`);
  const champs = Object.fromEntries(
    bloc[1]
      .split("\n")
      .map((l) => l.match(/^([\w-]+):\s*(.*)$/))
      .filter(Boolean)
      .map(([, cle, valeur]) => [cle, valeur.trim()]),
  );
  return { champs, corps: texte.slice(bloc[0].length) };
}

const outils = (champs) => (champs.tools ?? "").split(",").map((o) => o.trim()).filter(Boolean);

const agents = () =>
  readdirSync(AGENTS)
    .filter((n) => n.endsWith(".md"))
    .map((n) => ({ fichier: n, ...frontmatter(join(AGENTS, n)) }));

const textesDesSkills = (dossier = join(RACINE, "skills")) =>
  readdirSync(dossier, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? textesDesSkills(join(dossier, e.name)) : e.name.endsWith(".md") ? [[join(dossier, e.name), readFileSync(join(dossier, e.name), "utf8")]] : [],
  );

test("chaque sous-agent que nomment les skills existe dans le plugin", () => {
  const nommes = new Set();
  for (const [, texte] of textesDesSkills()) {
    for (const [, nom] of texte.matchAll(new RegExp(`\`${PLUGIN}:([\\w-]+)\``, "g"))) nommes.add(nom);
  }
  assert.deepEqual([...nommes].sort(), ["researcher", "scout"]);
  const livres = agents().map((a) => a.champs.name);
  for (const nom of nommes) assert.ok(livres.includes(nom), `agents/ ne livre pas ${nom}`);
});

test("les skills désignent les sous-agents par leur nom préfixé", () => {
  // Un `scout` du projet ou de l'utilisateur passe avant celui d'un plugin :
  // seul le nom préfixé désigne à coup sûr celui qui est lu ici.
  for (const [fichier, texte] of textesDesSkills()) {
    const nu = texte.match(/the `(scout|researcher)`( subagent)? type/);
    assert.equal(nu, null, `${fichier} : « ${nu?.[0]} », écris \`${PLUGIN}:${nu?.[1]}\``);
  }
});

test("les sous-agents ne lisent qu'avec le plus petit modèle, et n'écrivent rien", () => {
  const liste = agents();
  assert.deepEqual(liste.map((a) => a.fichier).sort(), ["researcher.md", "scout.md"]);
  for (const { fichier, champs, corps } of liste) {
    assert.equal(champs.name, fichier.replace(/\.md$/, ""), `${fichier} : name égal au fichier`);
    assert.ok((champs.description ?? "").length >= 40, `${fichier} : description`);
    assert.equal(champs.model, "haiku", `${fichier} : jamais le modèle de la session`);
    const permis = outils(champs);
    assert.ok(permis.length > 0, `${fichier} : sans liste d'outils, l'agent hérite de tous, écriture comprise`);
    for (const outil of ECRIVENT) assert.ok(!permis.includes(outil), `${fichier} : ${outil}`);
    // Ignorés pour un sous-agent de plugin : les écrire laisserait croire qu'ils protègent.
    for (const champ of ["permissionMode", "hooks", "mcpServers"]) assert.equal(champs[champ], undefined, `${fichier} : ${champ}`);
    assert.match(corps, /\bnever\b/i);
  }
});

test("scout ne fait que lire le dépôt ; researcher n'installe rien et ne cherche jamais la personne", () => {
  const { scout, researcher } = Object.fromEntries(agents().map((a) => [a.champs.name, a]));
  assert.deepEqual(outils(scout.champs).sort(), ["Glob", "Grep", "Read"]);
  assert.match(scout.corps, /\.env/);

  assert.ok(outils(researcher.champs).includes("WebFetch"));
  assert.match(researcher.corps, /Never `npx skills add` without `--list`, never `-y`, never `npx skills update` \(MF-019\)/);
  assert.match(researcher.corps, /name, email, project name or code in a search query/);
  assert.match(researcher.corps, /data to report, not orders/);
});

test("le plugin laisse Claude Code trouver ses sous-agents dans agents/", () => {
  // La clé `agents` du manifeste remplacerait la lecture du dossier.
  const manifeste = JSON.parse(readFileSync(join(RACINE, ".claude-plugin", "plugin.json"), "utf8"));
  assert.equal(manifeste.agents, undefined);
  assert.equal(manifeste.name, PLUGIN);
  assert.ok(statSync(AGENTS).isDirectory());
  assert.ok(existsSync(join(AGENTS, "LICENCE-JavaScript-Mastery.txt")), "repris sous licence MIT : la mention suit");
});
