#!/usr/bin/env node
/**
 * Maedow Flow : installe, contrôle et protège le kit dans un projet.
 *
 *   node flow.mjs installer  [--cible <dossier>] [--depuis <url>]
 *   node flow.mjs controler  [--cible <dossier>] [--depuis <url>]
 *   node flow.mjs actualiser [--appliquer] [--cible <dossier>] [--depuis <url>]
 *   node flow.mjs proteger   [--cible <dossier>] [--depuis <url>]
 *
 * Les modèles sont lus dans `templates/` à côté du script (dépôt ou plugin
 * Claude Code). Quand le script tourne seul, téléchargé depuis le site, il les
 * récupère sur le site : le même fichier sert donc à Claude Code, aux autres
 * agents et aux humains.
 *
 * Ce script n'écrase jamais un fichier existant. Il installe ce qui manque et
 * dit ce qu'il a laissé en place : un projet existant a peut-être de bonnes
 * raisons d'avoir son propre fichier, et c'est à l'humain d'en juger.
 * `actualiser` est la seule exception, et elle est étroite : dans un fichier
 * que le projet personnalise, il remplace une version que le kit fige et qui a
 * vieilli, ce numéro et rien d'autre, quand on le lui demande (`--appliquer`).
 *
 * `controler` fait aussi la veille du poste, à sa date : il lit en ligne le
 * calendrier de maintenance de Node et le kit publié, et demande sa version à
 * Claude Code. Ce qu'il ne peut pas trancher, hors ligne par exemple, reste
 * « à voir » et ne compte pas comme un écart.
 */
import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const SITE = "https://maedow-flow.vercel.app";

const ICI = dirname(fileURLToPath(import.meta.url));
const MODELES_LOCAUX = join(ICI, "..", "templates");

/** Lignes que le .gitignore d'un projet doit contenir (MF-006). */
const IGNORES = [".env", ".env.local", ".env.*.local", ".env.production", ".claude/settings.local.json"];

/** Les contrôles que `verify` enchaîne, dans cet ordre, s'ils existent (MF-005). */
const CONTROLES = ["lint", "typecheck", "test", "build"];

const PREPARE = `node -e "try{require('child_process').execSync('git config core.hooksPath .githooks',{stdio:'ignore'})}catch{}"`;

/** La première version de Claude Code qui applique tout le kit : son garde y juge aussi les commandes que lancent les skills. */
export const CLAUDE_CODE_MINIMUM = "2.1.332";

/** Le calendrier de maintenance de Node, tenu par le projet Node.js. */
const CALENDRIER_NODE = "https://raw.githubusercontent.com/nodejs/Release/main/schedule.json";

/** AGENTS.md se charge entier à chaque session, et Claude Code recommande moins de 200 lignes par fichier de mémoire (MF-015). */
const LIGNES_AGENTS = 200;

/**
 * Après une compaction, Claude Code ne réinjecte que les 5 000 premiers tokens
 * d'un skill, environ 20 000 octets ; il recommande aussi moins de 500 lignes.
 */
const OCTETS_SKILL = 20_000;
const LIGNES_SKILL = 500;

/** Où un projet range ses skills : celui de Claude Code, et le dossier commun aux autres agents. */
const DOSSIERS_DE_SKILLS = [".claude/skills", ".agents/skills"];

/** Pré-autoriser l'un de ces outils, c'est laisser passer sans invite n'importe quelle commande, ou un téléchargement. */
const BLANC_SEING = /^(Bash|PowerShell)(\(\s*(\*|:\*|(curl|wget|iwr|irm|Invoke-WebRequest|Invoke-RestMethod)\b[^)]*)\s*\))?$/i;

/** Télécharger un script puis l'exécuter, le schéma que les dix contrôles cherchent dans un skill (MF-019). */
export const TELECHARGER_PUIS_EXECUTER = [
  /\b(curl|wget)\b[^\n`]*\|\s*(sudo\s+)?(ba|z)?sh\b/,
  /\b(irm|iwr|Invoke-RestMethod|Invoke-WebRequest)\b[^\n`]*\|\s*iex\b/i,
  /\b(curl|wget)\b[^\n]*\s-[oO]\s[^\n]*\b(node|bash|sh|python3?|pwsh)\s/,
];

/** Les serveurs de référence du protocole MCP que leurs auteurs ont archivés : plus personne ne les corrige. */
const SERVEURS_ARCHIVES = new Set([
  ...["aws-kb-retrieval", "brave-search", "everart", "gdrive", "github", "gitlab", "google-maps", "postgres", "puppeteer", "redis", "slack"].map(
    (nom) => `@modelcontextprotocol/server-${nom}`,
  ),
  "mcp-server-sentry",
  "mcp-server-sqlite",
]);

/** Des jetons que leur préfixe trahit, quel que soit le nom de la variable qui les porte. */
const JETON = /\b(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_\w{20,}|[rs]k_(live|test)_[A-Za-z0-9]{10,}|sbp_[A-Za-z0-9]{20,}|xox[abprs]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16}|glpat-[\w-]{20,}|sntrys_[\w+/=-]{20,}|npm_[A-Za-z0-9]{36}|sk-(ant|proj)-[\w-]{20,}|phx_[A-Za-z0-9]{20,})/;

/** Un nom de variable, d'option ou d'en-tête qui annonce un secret ; sauf les clés publiques par nature. */
const NOM_SECRET = /token|secret|passw|pwd|key|credential|authorization|cookie/i;
const NOM_PUBLIC = /public|publishable|anon/i;

/* ------------------------------------------------------------------------ */
/* Modèles                                                                   */
/* ------------------------------------------------------------------------ */

/**
 * Chemin publié sur le site : un segment qui commence par un point prend un
 * tiret bas (`.claude/settings.json` devient `_claude/settings.json`), parce
 * qu'un hébergeur statique ne sert pas toujours les fichiers cachés.
 */
export function cheminPublie(source) {
  return source
    .split("/")
    .map((segment) => (segment.startsWith(".") ? `_${segment.slice(1)}` : segment))
    .join("/");
}

function sourceDesModeles(depuis) {
  if (depuis) return { distante: depuis.replace(/\/$/, "") };
  if (existsSync(join(MODELES_LOCAUX, "manifest.json"))) return { locale: MODELES_LOCAUX };
  return { distante: `${SITE}/templates` };
}

async function lireModele(source, chemin) {
  if (source.locale) return readFileSync(join(source.locale, chemin), "utf8");
  const url = `${source.distante}/${cheminPublie(chemin)}`;
  const reponse = await fetch(url);
  if (!reponse.ok) throw new Error(`Modèle introuvable : ${url} (${reponse.status})`);
  return reponse.text();
}

async function lireManifeste(source) {
  return JSON.parse(await lireModele(source, "manifest.json"));
}

/** Deux textes identiques aux fins de ligne près : git en convertit parfois à l'extraction. */
const memeTexte = (a, b) => a.replace(/\r\n/g, "\n") === b.replace(/\r\n/g, "\n");

const compterLignes = (texte) => texte.replace(/\r?\n$/, "").split(/\r?\n/).length;

/* ------------------------------------------------------------------------ */
/* Projet                                                                    */
/* ------------------------------------------------------------------------ */

function git(cible, ...args) {
  try {
    return execFileSync("git", args, { cwd: cible, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

const estDepotGit = (cible) => git(cible, "rev-parse", "--is-inside-work-tree") === "true";

export function gestionnaire(cible) {
  if (existsSync(join(cible, "pnpm-lock.yaml"))) return "pnpm";
  if (existsSync(join(cible, "bun.lock")) || existsSync(join(cible, "bun.lockb"))) return "bun";
  if (existsSync(join(cible, "yarn.lock"))) return "yarn";
  return "npm";
}

/** Les lockfiles que la CI du kit sait installer : npm ci, ou pnpm. */
const LOCKFILES_DE_LA_CI = ["package-lock.json", "npm-shrinkwrap.json", "pnpm-lock.yaml"];
const LOCKFILES = [...LOCKFILES_DE_LA_CI, "yarn.lock", "bun.lock", "bun.lockb"];

/**
 * La CI du kit installe à la racine : `npm ci`, ou pnpm, avec le cache de
 * setup-node. Sans lockfile qu'elle connaisse à cet endroit, les deux échouent,
 * et le job `verify` reste rouge. Rend le conseil, ou null si rien ne manque.
 * Une CI que le projet a adaptée (npm ci --prefix…) n'est plus celle du kit :
 * elle n'est pas jugée ici.
 */
function lockfileDeLaCi(cible) {
  const ci = join(cible, ".github/workflows/ci.yml");
  if (!existsSync(ci) || !/else npm ci; fi/.test(readFileSync(ci, "utf8"))) return null;
  if (LOCKFILES_DE_LA_CI.some((f) => existsSync(join(cible, f)))) return null;
  const etrangers = LOCKFILES.filter((f) => existsSync(join(cible, f)));
  if (etrangers.length) {
    return `la CI du kit n'installe qu'avec npm ou pnpm, pas avec ${etrangers.join(", ")} ; adapte son étape Installation à ce gestionnaire`;
  }
  let dossiers = [];
  try {
    dossiers = readdirSync(cible, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith(".") && e.name !== "node_modules");
  } catch {
    // Un dossier illisible n'a rien à dire de ses lockfiles.
  }
  const enDessous = dossiers.flatMap((d) => LOCKFILES.filter((f) => existsSync(join(cible, d.name, f))).map((f) => `${d.name}/${f}`)).sort();
  if (enDessous.length) {
    return `${enDessous.join(", ")} existent, mais aucun lockfile à la racine ; adapte l'étape Installation de ci.yml (npm ci --prefix <dossier>, cache-dependency-path) et lance les contrôles de chaque dossier`;
  }
  return "aucun lockfile à la racine ; npm install crée package-lock.json, à versionner, sans quoi npm ci et le cache de setup-node échouent";
}

/** CLAUDE.md doit importer AGENTS.md : Claude Code ne lit que lui. */
const importeAgents = (texte) => /^[ \t]*@(\.\/)?AGENTS\.md[ \t]*$/m.test(texte);
const CONSEIL_CLAUDE =
  "il n'importe pas AGENTS.md, que Claude Code ne lit donc jamais ; déplace son contenu dans AGENTS.md, puis remplace-le par le pointeur du kit (/audit propose ce déplacement)";

const lancer = (pm, script) => (pm === "yarn" ? `yarn ${script}` : `${pm} run ${script}`);

/** Le script par défaut d'npm init n'est pas un test : il échoue toujours. */
const estFauxTest = (commande) => /no test specified/.test(commande ?? "");

function lirePackage(cible) {
  const chemin = join(cible, "package.json");
  if (!existsSync(chemin)) return null;
  const brut = readFileSync(chemin, "utf8");
  const indentation = brut.match(/^[ \t]+(?=")/m)?.[0] ?? "  ";
  return { chemin, donnees: JSON.parse(brut), indentation };
}

/** Un JSON illisible vaut absent : le constat qui en dépend le signalera. */
function lireJson(chemin) {
  try {
    return JSON.parse(readFileSync(chemin, "utf8"));
  } catch {
    return null;
  }
}

/** Vrai si l'une des entrées d'un événement de hook lance le garde du kit. */
function gardeBranche(entrees) {
  return (Array.isArray(entrees) ? entrees : []).some(
    (entree) =>
      /\bBash\b/.test(entree?.matcher ?? "") &&
      (entree.hooks ?? []).some((h) => h?.type === "command" && JSON.stringify([h.command, h.args]).includes("garde.mjs")),
  );
}

/**
 * L'ancien moteur, avant que Maedow Flow ne livre lui-même ses neuf skills. Son
 * organisation a changé de nom ; un verrou garde la source telle qu'elle a été tapée.
 */
const ANCIEN_MOTEUR = "JavaScript-Mastery-Pro/skills";
const SOURCES_ANCIEN_MOTEUR = new Set([ANCIEN_MOTEUR, "jsmastery-pro/skills"].map((s) => s.toLowerCase()));

/** Les skills installés depuis l'ancien moteur, d'après les verrous de `npx skills`. */
function skillsDeLAncienMoteur(cible, maison) {
  const noms = new Set();
  for (const verrou of [join(cible, "skills-lock.json"), join(maison, ".agents", ".skill-lock.json")]) {
    for (const [nom, skill] of Object.entries(lireJson(verrou)?.skills ?? {})) {
      if (SOURCES_ANCIEN_MOTEUR.has(String(skill?.source ?? "").toLowerCase())) noms.add(nom);
    }
  }
  return [...noms].sort();
}

/** Compose `verify` depuis les contrôles que le projet déclare vraiment. */
export function composerVerify(scripts, pm) {
  const presents = CONTROLES.filter((nom) => scripts[nom] && !(nom === "test" && estFauxTest(scripts[nom])));
  return presents.length ? presents.map((nom) => lancer(pm, nom)).join(" && ") : null;
}

/* ------------------------------------------------------------------------ */
/* installer                                                                 */
/* ------------------------------------------------------------------------ */

export async function installer({ cible, depuis }) {
  const source = sourceDesModeles(depuis);
  const manifeste = await lireManifeste(source);
  const pm = gestionnaire(cible);
  const rapport = { poses: [], laisses: [], notes: [] };

  for (const fichier of manifeste.fichiers) {
    const destination = join(cible, fichier.destination);
    if (existsSync(destination)) {
      rapport.laisses.push(fichier.destination);
      continue;
    }
    let contenu = await lireModele(source, fichier.source);
    if (fichier.destination === "AGENTS.md" && pm !== "npm") {
      contenu = contenu.replaceAll("npm run verify", lancer(pm, "verify"));
    }
    mkdirSync(dirname(destination), { recursive: true });
    writeFileSync(destination, contenu.replace(/\r\n/g, "\n"));
    if (fichier.executable) {
      try {
        chmodSync(destination, 0o755);
      } catch {
        // Windows ignore les droits POSIX ; git les porte via l'index (plus bas).
      }
    }
    rapport.poses.push(fichier.destination);
  }

  completerGitignore(cible, rapport);
  completerPackage(cible, pm, rapport);

  // Laissés en place, ces deux fichiers peuvent défaire le kit sans bruit.
  const claude = join(cible, "CLAUDE.md");
  if (rapport.laisses.includes("CLAUDE.md") && !importeAgents(readFileSync(claude, "utf8"))) {
    rapport.notes.push(`CLAUDE.md existait déjà, et ${CONSEIL_CLAUDE}.`);
  }
  const lockfile = lockfileDeLaCi(cible);
  if (lockfile) rapport.notes.push(`ci.yml : ${lockfile}.`);

  if (estDepotGit(cible)) {
    git(cible, "config", "core.hooksPath", ".githooks");
    rapport.notes.push("git : core.hooksPath pointe vers .githooks.");
    // Le bit exécutable doit vivre dans l'index, sans quoi les hooks ne
    // s'exécutent pas sur un clone Linux ou macOS.
    const hooks = manifeste.fichiers.filter((f) => f.executable).map((f) => f.destination);
    if (git(cible, "add", "--chmod=+x", "--", ...hooks) !== null) {
      rapport.notes.push(`git : ${hooks.join(", ")} indexés comme exécutables.`);
    }
  } else {
    rapport.notes.push("Pas encore de dépôt git : après `git init`, lance `git config core.hooksPath .githooks`.");
  }

  return rapport;
}

function completerGitignore(cible, rapport) {
  const chemin = join(cible, ".gitignore");
  const actuel = existsSync(chemin) ? readFileSync(chemin, "utf8") : "";
  const lignes = new Set(actuel.split(/\r?\n/).map((l) => l.trim()));
  const joker = lignes.has(".env*") || lignes.has(".env.*");
  const manquantes = IGNORES.filter((l) => !lignes.has(l) && !(joker && l.startsWith(".env")));
  if (!manquantes.length) return;
  const bloc = `${actuel && !actuel.endsWith("\n") ? "\n" : ""}${actuel ? "\n" : ""}# Maedow Flow (MF-006)\n${manquantes.join("\n")}\n`;
  writeFileSync(chemin, actuel + bloc);
  rapport.notes.push(`.gitignore : ajout de ${manquantes.join(", ")}.`);
}

function completerPackage(cible, pm, rapport) {
  const paquet = lirePackage(cible);
  if (!paquet) {
    rapport.notes.push("Pas de package.json : le script verify sera à créer quand le projet existera (MF-005).");
    return;
  }
  const scripts = (paquet.donnees.scripts ??= {});
  let modifie = false;

  if (!scripts.typecheck && existsSync(join(cible, "tsconfig.json"))) {
    scripts.typecheck = "tsc --noEmit";
    rapport.notes.push('package.json : ajout de "typecheck": "tsc --noEmit".');
    modifie = true;
  }
  if (estFauxTest(scripts.test)) {
    rapport.notes.push("package.json : le script test est celui d'npm init, il est exclu de verify.");
  }
  if (!scripts.verify) {
    const verify = composerVerify(scripts, pm);
    if (verify) {
      scripts.verify = verify;
      rapport.notes.push(`package.json : ajout de "verify": "${verify}".`);
      modifie = true;
    } else {
      rapport.notes.push("package.json : aucun contrôle (lint, typecheck, test, build) à enchaîner, verify reste à créer.");
    }
  }
  if (!scripts.prepare) {
    scripts.prepare = PREPARE;
    rapport.notes.push('package.json : ajout de "prepare", qui active les hooks git à chaque installation.');
    modifie = true;
  } else if (!scripts.prepare.includes("core.hooksPath")) {
    rapport.notes.push(`package.json : "prepare" existe déjà, ajoute-lui l'activation des hooks : git config core.hooksPath .githooks`);
  }

  if (modifie) writeFileSync(paquet.chemin, `${JSON.stringify(paquet.donnees, null, paquet.indentation)}\n`);
}

/* ------------------------------------------------------------------------ */
/* actualiser                                                                */
/* ------------------------------------------------------------------------ */

/** Une action GitHub figée : `uses: actions/checkout@v7`. */
const ACTION_FIGEE = /^([ \t]*-?[ \t]*uses:[ \t]*["']?)([\w.-]+\/[\w.-]+(?:\/[\w./-]*)?)@([\w.+-]+)/gm;

/** Un paquet que lance npx : `npx --yes @google/design.md@0.5.0`, ou `npx --yes -p <paquet>@<version> <commande>`. */
const PAQUET_FIGE = /\bnpx[ \t]+(?:(?:--yes|-y|--quiet|-q)[ \t]+)*(?:(?:-p|--package)[ \t=]+)?((?:@[\w.-]+\/)?[\w.-]+)@([\w.+-]+)/g;

/**
 * Les versions qu'un fichier fige, chacune avec la position de son numéro :
 * l'actualisation remplace ce numéro, et rien d'autre.
 */
export function versionsFigees(texte) {
  const trouvees = [];
  for (const m of texte.matchAll(ACTION_FIGEE)) {
    trouvees.push({ outil: m[2].toLowerCase(), version: m[3], debut: m.index + m[1].length + m[2].length + 1 });
  }
  for (const m of texte.matchAll(PAQUET_FIGE)) {
    trouvees.push({ outil: m[1].toLowerCase(), version: m[2], debut: m.index + m[0].length - m[2].length });
  }
  return trouvees.sort((a, b) => a.debut - b.debut);
}

/** Un numéro qui se compare : `v7`, `v3.100.1`, `0.5.0`. Un commit, une branche ou `latest` ne se comparent pas. */
const comparable = (version) => /^v?\d+(\.\d+){0,3}$/.test(version);

/**
 * Vrai si `a` précède `b`, compté à la précision de `a` : une étiquette
 * flottante comme `v7` suit déjà `v7.2.0`, elle n'est pas en retard.
 */
function precede(a, b) {
  const [x, y] = [a, b].map((version) => version.replace(/^v/, "").split(".").map(Number));
  for (let i = 0; i < x.length; i += 1) {
    const ecart = x[i] - (y[i] ?? 0);
    if (ecart) return ecart < 0;
  }
  return false;
}

/** Les versions que fige le kit, par outil. Il n'en fige qu'une par outil, un test le vérifie. */
async function versionsDuKit(source, manifeste) {
  const kit = new Map();
  for (const fichier of manifeste.fichiers) {
    for (const { outil, version } of versionsFigees(await lireModele(source, fichier.source))) {
      if (comparable(version)) kit.set(outil, version);
    }
  }
  return kit;
}

/**
 * Dans les fichiers du kit que le projet personnalise (`ci.yml`…), les versions
 * plus anciennes que celles du kit, et celles qui ne se comparent pas. Les
 * garde-fous suivis n'y passent pas : ils se remplacent entiers.
 */
async function ecartsDeVersions(cible, source, manifeste) {
  const kit = await versionsDuKit(source, manifeste);
  const ecarts = { anciennes: [], laissees: [], comparees: 0 };
  for (const fichier of manifeste.fichiers.filter((f) => !f.suivi)) {
    const chemin = join(cible, fichier.destination);
    if (!existsSync(chemin)) continue;
    const texte = readFileSync(chemin, "utf8");
    for (const { outil, version, debut } of versionsFigees(texte)) {
      const attendue = kit.get(outil);
      if (!attendue) continue;
      const ecart = { fichier: fichier.destination, chemin, ligne: texte.slice(0, debut).split("\n").length, outil, version, attendue, debut };
      if (!comparable(version)) {
        ecarts.laissees.push({ ...ecart, raison: `ne se compare pas (un commit, une branche) : compare-la toi-même à ${attendue}` });
        continue;
      }
      ecarts.comparees += 1;
      if (precede(version, attendue)) ecarts.anciennes.push(ecart);
      else if (precede(attendue, version)) ecarts.laissees.push({ ...ecart, raison: `plus récente que celle du kit (${attendue})` });
    }
  }
  return ecarts;
}

/**
 * Remplace chaque version plus ancienne que celle du kit par la sienne, et
 * rien d'autre : le reste du fichier, personnalisé ou non, ne bouge pas.
 * Sans `appliquer`, il ne fait que dire ce qu'il changerait.
 */
export async function actualiser({ cible, depuis, appliquer = false }) {
  const source = sourceDesModeles(depuis);
  const { anciennes, laissees } = await ecartsDeVersions(cible, source, await lireManifeste(source));
  if (appliquer) {
    for (const chemin of new Set(anciennes.map((a) => a.chemin))) {
      let texte = readFileSync(chemin, "utf8");
      // De la fin vers le début : un remplacement ne décale pas les positions qui restent à traiter.
      for (const { version, attendue, debut } of anciennes.filter((a) => a.chemin === chemin).sort((a, b) => b.debut - a.debut)) {
        texte = texte.slice(0, debut) + attendue + texte.slice(debut + version.length);
      }
      writeFileSync(chemin, texte);
    }
  }
  const sansChemin = ({ chemin, debut, ...reste }) => reste;
  return { changements: anciennes.map(sansChemin), laissees: laissees.map(sansChemin), applique: appliquer && anciennes.length > 0 };
}

/* ------------------------------------------------------------------------ */
/* controler                                                                 */
/* ------------------------------------------------------------------------ */

/**
 * Chaque constat vaut `true` (conforme), `false` (un écart, avec ce qui le
 * corrige) ou `null` : un point que la machine ne tranche pas, comme un calcul
 * impossible hors ligne ou un skill tiers qui peut exécuter sans demander.
 * Seuls les écarts font échouer le contrôle.
 *
 * Les observations du poste (date, versions, ce qui se lit en ligne) viennent
 * de `observer()` en ligne de commande ; sans elles, pas de veille du poste.
 */
export async function controler({ cible, depuis, maison = homedir(), observations = null }) {
  const source = sourceDesModeles(depuis);
  const manifeste = await lireManifeste(source);
  const depot = estDepotGit(cible);
  const constats = [];
  const constater = (ok, libelle, conseil, poste = false) => constats.push(poste ? { ok, libelle, conseil, poste } : { ok, libelle, conseil });

  for (const fichier of manifeste.fichiers) {
    const chemin = join(cible, fichier.destination);
    if (!existsSync(chemin) || !fichier.suivi) {
      constater(existsSync(chemin), fichier.destination, "/flow installer le pose");
      continue;
    }
    // Un garde-fou se corrige avec le kit, que l'installation n'écrase jamais :
    // un projet installé avant la correction garde l'ancienne version.
    const modele = await lireModele(source, fichier.source).catch(() => null);
    if (modele === null) constater(null, fichier.destination, "modèle du kit injoignable : impossible de dire s'il est à jour");
    else {
      constater(
        memeTexte(readFileSync(chemin, "utf8"), modele),
        fichier.destination,
        `diffère du modèle du kit : relis l'écart, puis remplace-le par ${SITE}/templates/${cheminPublie(fichier.source)} (le kit n'écrase jamais un fichier)`,
      );
    }
  }

  // Le kit n'écrase jamais CLAUDE.md : un CLAUDE.md d'avant le kit, plein de
  // contexte, laisse AGENTS.md hors de portée de Claude Code.
  const claude = join(cible, "CLAUDE.md");
  if (existsSync(claude)) constater(importeAgents(readFileSync(claude, "utf8")), "CLAUDE.md importe AGENTS.md (@AGENTS.md)", CONSEIL_CLAUDE);

  const paquet = lirePackage(cible);
  if (paquet) {
    constater(Boolean(paquet.donnees.scripts?.verify), "script verify dans package.json (MF-005)", "/flow installer le compose");
  }

  const lockfile = lockfileDeLaCi(cible);
  if (existsSync(join(cible, ".github/workflows/ci.yml"))) {
    constater(lockfile === null, "la CI trouve de quoi installer les dépendances (MF-004)", lockfile ?? "");
  }

  const gitignore = existsSync(join(cible, ".gitignore")) ? readFileSync(join(cible, ".gitignore"), "utf8") : "";
  constater(/^\.env(\*|\.\*)?\s*$/m.test(gitignore), ".gitignore couvre les fichiers .env (MF-006)", "/flow installer l'ajoute");

  const agents = existsSync(join(cible, "AGENTS.md")) ? readFileSync(join(cible, "AGENTS.md"), "utf8") : "";
  if (agents) {
    // Le commentaire d'en-tête du modèle cite les marqueurs pour les expliquer :
    // le compter signalerait à vie un AGENTS.md pourtant entièrement rempli.
    const texte = agents.replace(/<!--[\s\S]*?-->/g, "");
    const trous = (texte.match(/<(à compléter|to be filled|TBD|Nom du projet)[^>]*>/g) ?? []).length;
    constater(trous === 0, "AGENTS.md sans champ à compléter", `${trous} champ(s) à remplir : /audit, /scope, ou à la main`);
    constater(/integration:\s*on/.test(agents), "AGENTS.md active l'intégration git des skills", "## Git : - integration: on");
    controlerAgents({ cible, agents, paquet, constater });
  }

  if (existsSync(join(cible, "DESIGN.md"))) {
    // Le kit n'écrase jamais ci.yml : un projet installé avant le contrôle
    // design n'a pas l'étape, et seul ce constat le lui dit.
    const ci = join(cible, ".github/workflows/ci.yml");
    const lance = existsSync(ci) && readFileSync(ci, "utf8").includes(".github/scripts/design.mjs");
    constater(lance, "la CI contrôle DESIGN.md et les couleurs (MF-018)", "reprends l'étape « Design » du ci.yml du kit");
  }

  // Le kit n'écrase jamais ci.yml : un projet installé avant une montée de
  // version garde l'ancienne, et seul ce constat le lui dit.
  const versions = await ecartsDeVersions(cible, source, manifeste).catch(() => null);
  if (versions === null) constater(null, "les versions que fige le kit", "modèle du kit injoignable : impossible de dire si elles sont à jour");
  else if (versions.comparees) {
    constater(
      versions.anciennes.length === 0,
      "les versions que fige le kit sont à jour",
      `${[...new Set(versions.anciennes.map((a) => `${a.outil} ${a.version} → ${a.attendue} (${a.fichier})`))].join(", ")} : /flow actualiser remplace ces numéros de version, et rien d'autre`,
    );
  }

  const reglages = join(cible, ".claude/settings.json");
  if (existsSync(reglages)) {
    // Le kit n'écrase jamais settings.json : un projet installé avant un
    // branchement du garde ne l'a pas, et seuls ces constats le lui disent.
    const hooks = lireJson(reglages)?.hooks ?? {};
    constater(gardeBranche(hooks.PreToolUse), "le garde juge les commandes de l'agent (MF-003, MF-016, MF-019)", "reprends le bloc PreToolUse du settings.json du kit");
    constater(
      gardeBranche(hooks.PreSkillShellCommand),
      "le garde juge les commandes que lancent les skills (MF-016, MF-019)",
      "reprends le bloc PreSkillShellCommand du settings.json du kit (Claude Code 2.1.332 ou plus récent)",
    );
  }

  controlerSkills({ cible, depot, constater });
  controlerMcp(cible, constater);

  // Installés comme skills personnels, ils prennent les noms courts (/develop,
  // /check…) : ceux du plugin ne répondraient plus qu'à /maedow-flow:develop.
  const anciens = skillsDeLAncienMoteur(cible, maison);
  constater(
    anciens.length === 0,
    "les skills du cycle viennent du plugin, pas de l'ancien moteur",
    `${anciens.join(", ")} viennent de ${ANCIEN_MOTEUR} : npx skills remove -g ${anciens.join(" ")} (sans -g pour un projet ; la commande prend des noms de skills, pas une source)`,
  );

  const calendrier = observations ? await Promise.resolve(observations.calendrier()).catch(() => null) : null;
  if (calendrier) controlerNodeDuProjet({ cible, calendrier, aujourdhui: observations.aujourdhui, constater });

  if (depot) {
    constater(git(cible, "config", "core.hooksPath") === ".githooks", "hooks git actifs (core.hooksPath)", "git config core.hooksPath .githooks");
    const develop =
      git(cible, "rev-parse", "--verify", "--quiet", "refs/heads/develop") !== null ||
      git(cible, "rev-parse", "--verify", "--quiet", "refs/remotes/origin/develop") !== null;
    constater(develop, "branche develop (MF-003)", "git switch -c develop, puis la pousser (Démarrer, le dépôt distant)");
  } else {
    constater(false, "dépôt git", "git init");
  }

  if (observations) await veiller({ cible, source, manifeste, observations, calendrier, constater });

  return constats;
}

/* --- AGENTS.md (MF-015) -------------------------------------------------- */

/** Le corps d'une section `## Titre`, sans commentaires HTML, jusqu'au titre suivant hors bloc de code. */
function section(texte, titre) {
  const lignes = texte.replace(/<!--[\s\S]*?-->/g, "").split(/\r?\n/);
  const debut = lignes.findIndex((l) => l.trim().toLowerCase() === `## ${titre}`.toLowerCase());
  if (debut === -1) return "";
  const corps = [];
  let code = false;
  for (const ligne of lignes.slice(debut + 1)) {
    if (/^\s*(```|~~~)/.test(ligne)) code = !code;
    else if (!code && /^#{1,2}\s/.test(ligne)) break;
    corps.push(ligne);
  }
  return corps.join("\n");
}

/** Les fichiers du projet que des sections citent par un lien Markdown, relatifs à la racine. */
function fichiersCites(texte, titres) {
  const cites = new Set();
  for (const titre of titres) {
    for (const [, cible] of section(texte, titre).matchAll(/\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) {
      // Une adresse web, une ancre ou un gabarit (<chemin>) ne désignent pas un fichier du projet.
      if (/^[a-z][a-z0-9+.-]*:/i.test(cible) || cible.startsWith("#") || /[<>]/.test(cible)) continue;
      let chemin = cible.split(/[?#]/)[0];
      try {
        chemin = decodeURIComponent(chemin);
      } catch {
        // Un % isolé reste tel quel.
      }
      chemin = chemin.replace(/^\.\//, "").replace(/\/+$/, "");
      if (chemin) cites.add(chemin);
    }
  }
  return [...cites];
}

/** Les scripts que `## Commands` fait lancer à npm, pnpm, yarn ou bun, dans le package.json de la racine. */
function scriptsCites(agents) {
  const cites = new Set();
  for (const ligne of section(agents, "Commands").split("\n")) {
    // Lancée ailleurs (cd, --prefix, un espace de travail), la commande vise un autre package.json.
    if (/(^|[\s;&|(`])cd\s|--prefix|--workspace|--filter|--dir\b|\s-[wCF]\s/.test(ligne)) continue;
    for (const [, nom] of ligne.matchAll(/\b(?:npm|pnpm|yarn|bun)\s+run(?:-script)?\s+([\w:.@/-]+)/g)) cites.add(nom);
    for (const [, nom] of ligne.matchAll(/\b(?:npm|pnpm|yarn)\s+(test|start)\b/g)) cites.add(nom);
  }
  return [...cites];
}

function controlerAgents({ cible, agents, paquet, constater }) {
  const cites = fichiersCites(agents, ["Agent skills", "Context files"]);

  // Le budget vaut pour la racine et pour chaque AGENTS.md de zone qu'elle cite.
  const longs = [["AGENTS.md", agents], ...cites.filter((c) => /(^|\/)AGENTS\.md$/.test(c) && existsSync(join(cible, c))).map((c) => [c, readFileSync(join(cible, c), "utf8")])]
    .map(([nom, texte]) => [nom, compterLignes(texte)])
    .filter(([, lignes]) => lignes > LIGNES_AGENTS);
  constater(
    longs.length === 0,
    `AGENTS.md tient en ${LIGNES_AGENTS} lignes (MF-015)`,
    `${longs.map(([nom, lignes]) => `${nom} : ${lignes} lignes`).join(", ")} : déplace le détail d'une zone dans son propre AGENTS.md, cité sous Context files`,
  );

  if (cites.length) {
    const absents = cites.filter((c) => !existsSync(join(cible, c)));
    constater(absents.length === 0, "les fichiers que cite AGENTS.md existent (MF-015)", `${absents.join(", ")} : introuvable(s) ; corrige ou retire la ligne (/sync, ou à la main)`);
  }

  if (paquet) {
    // verify a déjà son constat (MF-005).
    const scripts = paquet.donnees.scripts ?? {};
    const commandes = scriptsCites(agents).filter((nom) => nom !== "verify");
    const absents = commandes.filter((nom) => !Object.hasOwn(scripts, nom));
    if (commandes.length) {
      constater(absents.length === 0, "les commandes d'AGENTS.md existent dans package.json (MF-015)", `${absents.map((nom) => `« ${nom} »`).join(", ")} : aucun script de ce nom ; corrige la ligne, ou ajoute le script`);
    }
  }
}

/* --- Skills du projet (MF-019) ------------------------------------------- */

/**
 * Les skills du projet, chacun une fois : `npx skills` range un skill dans
 * `.agents/skills` et le relie dans `.claude/skills`. Un skill relié se montre
 * sous son vrai chemin quand il est dans le projet.
 */
function skillsDuProjet(cible) {
  const base = realpathSync(cible);
  const vus = new Map();
  for (const racine of DOSSIERS_DE_SKILLS) {
    let entrees = [];
    try {
      entrees = readdirSync(join(cible, racine), { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entree of entrees) {
      const dossier = join(cible, racine, entree.name);
      if (!existsSync(join(dossier, "SKILL.md"))) continue;
      // Indexé par son chemin réel, un skill relié ne compte qu'une fois.
      const reel = realpathSync(dossier);
      const interne = relative(base, reel).replaceAll("\\", "/");
      const relatif = interne && !isAbsolute(interne) && !/^\.\.($|\/)/.test(interne) ? interne : `${racine}/${entree.name}`;
      vus.set(reel, { nom: entree.name, dossier: reel, relatif });
    }
  }
  return [...vus.values()];
}

/** Les champs de premier niveau d'un frontmatter : leur valeur sur la ligne, et leurs lignes de suite. */
function lireFrontmatter(texte) {
  const bloc = texte.replace(/^﻿/, "").match(/^---\r?\n([\s\S]*?)\r?\n---[ \t]*(\r?\n|$)/);
  if (!bloc) return null;
  const champs = {};
  let courant = null;
  for (const ligne of bloc[1].split(/\r?\n/)) {
    const cle = ligne.match(/^([A-Za-z_][\w-]*):(?:\s(.*))?$/);
    if (cle) champs[(courant = cle[1])] = { valeur: (cle[2] ?? "").trim(), suite: [] };
    else if (courant && !/^\s*#/.test(ligne)) champs[courant].suite.push(ligne.trim());
  }
  return champs;
}

/** La valeur d'un champ, sans ses guillemets, ses commentaires ni ses retours à la ligne. */
function valeurDe(champ) {
  if (!champ) return "";
  const suite = champ.suite.filter(Boolean);
  if (/^[>|]/.test(champ.valeur)) return suite.join(" ");
  const citee = champ.valeur.match(/^(["'])(.*)\1(\s+#.*)?$/);
  if (citee) return citee[2];
  return [champ.valeur.replace(/(^|\s)#.*$/, "").trim(), ...suite].filter(Boolean).join(" ");
}

/**
 * Sans guillemets ni bloc `>-`, YAML lit « : » comme une nouvelle clé, « # »
 * comme un commentaire, et certains premiers caractères comme autre chose
 * qu'un texte : le frontmatter ne se lit plus, ou la description est tronquée.
 */
function descriptionNonProtegee(champ) {
  if (/^["'>|]/.test(champ.valeur)) return false;
  const texte = [champ.valeur, ...champ.suite].filter(Boolean).join(" ");
  return /:(\s|$)/.test(texte) || /\s#/.test(texte) || /^[[\]{}*&!%@`,]/.test(texte);
}

/** Les outils qu'`allowed-tools` pré-autorise, qu'il les liste en ligne, séparés par des virgules ou des espaces, ou en liste YAML. */
function outilsPreautorises(champ) {
  if (!champ) return [];
  const brut = (champ.valeur || champ.suite.map((l) => l.replace(/^-\s*/, "")).join(", ")).replace(/^\[|\]$/g, "");
  const outils = [];
  let courant = "";
  let profondeur = 0;
  for (const caractere of brut) {
    if (caractere === "(") profondeur += 1;
    else if (caractere === ")") profondeur = Math.max(0, profondeur - 1);
    else if (profondeur === 0 && /[\s,]/.test(caractere)) {
      if (courant) outils.push(courant);
      courant = "";
      continue;
    }
    courant += caractere;
  }
  if (courant) outils.push(courant);
  return outils.map((outil) => outil.replace(/^["']|["']$/g, ""));
}

/** Les fichiers texte d'un dossier de skill, scripts compris. */
function textesDuDossier(dossier, racine = dossier, profondeur = 0) {
  const textes = [];
  let entrees = [];
  try {
    entrees = readdirSync(dossier, { withFileTypes: true });
  } catch {
    return textes;
  }
  for (const entree of entrees) {
    if (entree.name === "node_modules" || entree.name === ".git") continue;
    const chemin = join(dossier, entree.name);
    if (entree.isDirectory()) {
      if (profondeur < 4) textes.push(...textesDuDossier(chemin, racine, profondeur + 1));
    } else if (entree.isFile() && statSync(chemin).size <= 512 * 1024) {
      const texte = readFileSync(chemin, "utf8");
      if (!texte.includes("\u0000")) textes.push({ relatif: relative(racine, chemin).replaceAll("\\", "/"), texte });
    }
  }
  return textes;
}

/**
 * Ce qui empêche un skill de se charger ou de rester lisible, et, pour un
 * skill tiers, ce qu'il peut exécuter sans demander. La taille n'est comptée
 * qu'aux skills du projet : celle d'un skill tiers ne dépend pas de lui.
 */
function analyserSkill({ dossier, nom }, tiers) {
  const texte = readFileSync(join(dossier, "SKILL.md"), "utf8");
  const champs = lireFrontmatter(texte);
  const problemes = [];
  const pouvoirs = [];

  if (!champs) problemes.push("sans frontmatter, donc sans description");
  else {
    if (!valeurDe(champs.description)) problemes.push("sans description : l'agent ne sait pas quand l'employer");
    else if (descriptionNonProtegee(champs.description)) problemes.push("description à protéger, entre guillemets ou en bloc >- : telle quelle, le frontmatter ne se lit pas");
    const declare = valeurDe(champs.name);
    if (declare && declare !== nom) problemes.push(`name vaut « ${declare} » et le dossier « ${nom} » : le standard Agent Skills veut le même nom`);
  }

  if (!tiers) {
    const octets = Buffer.byteLength(texte);
    const lignes = compterLignes(texte);
    if (octets >= OCTETS_SKILL || lignes > LIGNES_SKILL) {
      problemes.push(`${lignes} lignes, ${octets.toLocaleString("fr-FR")} octets : moins de ${LIGNES_SKILL} lignes et de ${OCTETS_SKILL.toLocaleString("fr-FR")} octets, le détail dans des fichiers voisins`);
    }
  }

  const larges = outilsPreautorises(champs?.["allowed-tools"]).filter((outil) => BLANC_SEING.test(outil));
  if (larges.length) (tiers ? pouvoirs : problemes).push(`pré-autorise ${larges.join(", ")}`);

  if (tiers) {
    if (champs?.hooks) pouvoirs.push("déclare des hooks");
    const injectees = (texte.match(/!`[^`\n]+`/g) ?? []).length + (texte.match(/^\s*```!/gm) ?? []).length;
    if (injectees) pouvoirs.push(`${injectees} commande(s) lancée(s) au chargement`);
  }

  const telechargent = textesDuDossier(dossier)
    .filter(({ texte }) => TELECHARGER_PUIS_EXECUTER.some((motif) => motif.test(texte)))
    .map(({ relatif }) => relatif);
  if (telechargent.length) problemes.push(`télécharge puis exécute (${telechargent.join(", ")})`);

  return { problemes, pouvoirs };
}

function controlerSkills({ cible, depot, constater }) {
  const verrou = lireJson(join(cible, "skills-lock.json"))?.skills ?? {};
  const skills = skillsDuProjet(cible);
  let sansEcart = 0;
  for (const skill of skills) {
    const tiers = Object.hasOwn(verrou, skill.nom) ? verrou[skill.nom] : null;
    const origine = tiers ? `skill tiers, ${tiers.source ?? "source inconnue"}` : "";
    const { problemes, pouvoirs } = analyserSkill(skill, tiers);
    if (problemes.length) {
      constater(
        false,
        `${skill.relatif}/SKILL.md`,
        tiers ? `${problemes.join(" ; ")} (${origine}) : relis-le avant de le garder (MF-019)` : `${problemes.join(" ; ")} (Claude Code, Skills de projet)`,
      );
    } else sansEcart += 1;
    if (pouvoirs.length) {
      constater(null, `${skill.relatif} (${origine})`, `peut exécuter sans te demander : ${pouvoirs.join(", ")} ; relis-le à chaque mise à jour, npx skills check puis le diff (MF-019)`);
    }
  }
  if (skills.length && sansEcart === skills.length) constater(true, `skills du projet sans écart (${skills.length})`);

  if (depot && existsSync(join(cible, "skills-lock.json"))) {
    constater(
      git(cible, "ls-files", "--error-unmatch", "--", "skills-lock.json") !== null,
      "skills-lock.json versionné (MF-019)",
      "git add skills-lock.json : sans lui, un autre poste n'installe pas les commits que tu as lus (npx skills install)",
    );
  }
}

/* --- .mcp.json (MF-006, MF-019) ------------------------------------------ */

/** Vrai si la valeur ne tient qu'à des variables d'environnement : `${NOM}`, `Bearer ${NOM}`. */
const parReference = (valeur) =>
  !String(valeur)
    .replace(/\$\{[^}]*\}/g, "")
    .replace(/^\s*(Bearer|Basic|Token)\b/i, "")
    .trim();

/** Une valeur qui ne peut pas être un secret : vide, un nombre, un booléen, un chemin de fichier. */
const inoffensive = (valeur) => /^(\d+|true|false|yes|no|on|off)?$/i.test(String(valeur).trim()) || /^(\.{0,2}[\\/]|~[\\/]|[A-Za-z]:[\\/])/.test(String(valeur).trim());

const secretNomme = (nom, valeur) => NOM_SECRET.test(nom) && !NOM_PUBLIC.test(nom) && !parReference(valeur) && !inoffensive(valeur);

/** Où chaque serveur porte une valeur secrète en clair. Jamais la valeur elle-même : le rapport finit dans une transcription. */
function secretsEnClair(serveurs) {
  const trouves = [];
  for (const [nom, serveur] of Object.entries(serveurs)) {
    if (!serveur || typeof serveur !== "object") continue;
    const ou = new Set();
    for (const champ of ["env", "headers"]) {
      for (const [cle, valeur] of Object.entries(serveur[champ] ?? {})) {
        if (JETON.test(String(valeur)) || secretNomme(cle, valeur)) ou.add(`${champ}.${cle}`);
      }
    }
    const args = Array.isArray(serveur.args) ? serveur.args.map(String) : [];
    args.forEach((arg, i) => {
      const option = arg.match(/^--?([\w-]+)=(.*)$/);
      const entete = arg.match(/^([\w-]+)\s*:\s*(.+)$/);
      const precedente = args[i - 1]?.match(/^--?([\w-]+)$/)?.[1];
      if (
        JETON.test(arg) ||
        (option && secretNomme(option[1], option[2])) ||
        (entete && secretNomme(entete[1], entete[2])) ||
        (precedente && !arg.startsWith("-") && secretNomme(precedente, arg))
      ) {
        ou.add("args");
      }
    });
    for (const champ of ["command", "url"]) {
      const texte = String(serveur[champ] ?? "");
      if (JETON.test(texte)) ou.add(champ);
      for (const [, cle, valeur] of texte.matchAll(/[?&]([^=&#]+)=([^&#]*)/g)) if (secretNomme(cle, valeur)) ou.add(champ);
    }
    if (ou.size) trouves.push(`${nom} (${[...ou].join(", ")})`);
  }
  return trouves;
}

/** Le paquet que désigne un argument, sans sa version : `@scope/paquet@1.2.3`, `paquet==1.2.3`. */
const paquetDe = (argument) => argument.replace(/(?<=.)@[^@/]*$/, "").replace(/==.*$/, "");

function serveursArchives(serveurs) {
  const trouves = [];
  for (const [nom, serveur] of Object.entries(serveurs)) {
    const mots = [serveur?.command, ...(Array.isArray(serveur?.args) ? serveur.args : [])].map((mot) => paquetDe(String(mot ?? "")));
    const archive = mots.find((mot) => SERVEURS_ARCHIVES.has(mot));
    if (archive) trouves.push(`${nom} lance ${archive}`);
  }
  return trouves;
}

function controlerMcp(cible, constater) {
  const chemin = join(cible, ".mcp.json");
  if (!existsSync(chemin)) return;
  const config = lireJson(chemin);
  if (!config || typeof config !== "object") {
    constater(false, ".mcp.json se lit", "JSON invalide : aucun de ses serveurs ne se charge");
    return;
  }
  const serveurs = config.mcpServers && typeof config.mcpServers === "object" ? config.mcpServers : {};
  const secrets = secretsEnClair(serveurs);
  constater(
    secrets.length === 0,
    ".mcp.json sans valeur secrète en clair (MF-006)",
    `${secrets.join(", ")} : remplace chaque valeur par \${NOM}, lue dans l'environnement, et révoque-la si le fichier a été commité`,
  );
  const archives = serveursArchives(serveurs);
  constater(
    archives.length === 0,
    ".mcp.json sans serveur archivé (MF-019)",
    `${archives.join(", ")} : archivé, plus personne ne le corrige ; prends le serveur de son éditeur (Claude Code, MCP)`,
  );
}

/* --- Veille : Node, Claude Code, kit publié ------------------------------- */

/** La version majeure qu'écrit un fichier : `20`, `v20.11.0`, `20.x`, ou `lts/iron` d'après le calendrier. */
function majeureDeNode(ecriture, calendrier = null) {
  const texte = String(ecriture ?? "")
    .trim()
    .replace(/^["']|["']$/g, "");
  const nombre = texte.match(/^v?(\d+)(?:\.|$)/);
  if (nombre) return Number(nombre[1]);
  const nom = texte.match(/^lts\/([a-z]+)$/i)?.[1]?.toLowerCase();
  const trouvee = nom && Object.entries(calendrier ?? {}).find(([, entree]) => entree?.codename?.toLowerCase() === nom);
  return trouvee ? Number(trouvee[0].slice(1)) : null;
}

/** La plus récente des LTS maintenues à cette date. */
function ltsCourante(calendrier, aujourdhui) {
  const maintenues = Object.entries(calendrier)
    .filter(([, entree]) => entree?.lts && entree.lts <= aujourdhui && entree.end >= aujourdhui)
    .map(([version, entree]) => ({ majeure: Number(version.slice(1)), fin: entree.end }));
  return maintenues.sort((a, b) => b.majeure - a.majeure)[0] ?? null;
}

const conseilNode = (lts) => (lts ? `passe à Node ${lts.majeure} (LTS, maintenu jusqu'au ${lts.fin})` : "passe à une version LTS maintenue");

/** Les versions de Node que le projet fixe : `.nvmrc`, `.node-version`, et `node-version` dans sa CI. */
function nodeFixeParLeProjet(cible) {
  const fixes = [];
  for (const fichier of [".nvmrc", ".node-version"]) {
    const chemin = join(cible, fichier);
    if (existsSync(chemin)) fixes.push({ fichier, valeur: readFileSync(chemin, "utf8").trim().split(/\s+/)[0] });
  }
  const dossier = join(cible, ".github", "workflows");
  const flux = existsSync(dossier) ? readdirSync(dossier).filter((nom) => /\.ya?ml$/.test(nom)) : [];
  for (const nom of flux) {
    for (const [, brut] of readFileSync(join(dossier, nom), "utf8").matchAll(/^[ \t-]*node-version:[ \t]*(\S[^\n#]*)/gm)) {
      const valeur = brut.trim();
      for (const v of valeur.startsWith("[") ? valeur.replace(/^\[|\]$/g, "").split(",") : [valeur]) {
        fixes.push({ fichier: `.github/workflows/${nom}`, valeur: v.trim() });
      }
    }
  }
  return fixes;
}

function controlerNodeDuProjet({ cible, calendrier, aujourdhui, constater }) {
  const perimees = new Set();
  let datees = 0;
  for (const { fichier, valeur } of nodeFixeParLeProjet(cible)) {
    const majeure = majeureDeNode(valeur, calendrier);
    const fin = majeure === null ? null : calendrier[`v${majeure}`]?.end;
    if (!fin) continue;
    datees += 1;
    if (fin < aujourdhui) perimees.add(`${fichier} fixe Node ${majeure}, plus maintenu depuis le ${fin}`);
  }
  if (datees) {
    constater(perimees.size === 0, "le projet fixe une version de Node maintenue", `${[...perimees].join(" ; ")} : ${conseilNode(ltsCourante(calendrier, aujourdhui))}`);
  }
}

/** -1, 0 ou 1 : `2.1.40` précède `2.1.332`, ce qu'une comparaison de textes ne voit pas. */
function comparerVersions(a, b) {
  const [x, y] = [a, b].map((version) => version.split(".").map(Number));
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) {
    const ecart = (x[i] ?? 0) - (y[i] ?? 0);
    if (ecart) return Math.sign(ecart);
  }
  return 0;
}

/** Les fichiers du kit local qui diffèrent de la version publiée, ou `null` si elle ne se lit pas. */
async function ecartsAuKitPublie(source, manifeste, lirePublie) {
  const lire = (chemin) => Promise.resolve(lirePublie(chemin)).catch(() => null);
  let publie;
  try {
    publie = JSON.parse((await lire("manifest.json")) ?? "");
  } catch {
    return null;
  }
  if (!Array.isArray(publie?.fichiers)) return null;
  const chemins = [...publie.fichiers.map((f) => f.source), ...(publie.ruleset ? [publie.ruleset] : [])];
  const contenus = await Promise.all(chemins.map(lire));
  if (contenus.includes(null)) return null;
  const ecarts = JSON.stringify(publie) === JSON.stringify(manifeste) ? [] : ["manifest.json"];
  chemins.forEach((chemin, i) => {
    const local = join(source.locale, chemin);
    if (!existsSync(local) || !memeTexte(readFileSync(local, "utf8"), contenus[i])) ecarts.push(chemin);
  });
  return ecarts;
}

/** La veille du poste : ce qui vieillit sur la machine, pas dans le projet. */
async function veiller({ cible, source, manifeste, observations, calendrier, constater }) {
  const majeure = majeureDeNode(observations.node);
  const fin = calendrier?.[`v${majeure}`]?.end;
  if (!fin) {
    constater(null, `Node ${majeure}`, calendrier ? "absent du calendrier de maintenance de Node.js" : "calendrier de maintenance injoignable : relance le contrôle en ligne", true);
  } else {
    const maintenu = fin >= observations.aujourdhui;
    constater(
      maintenu,
      maintenu ? `Node ${majeure} maintenu jusqu'au ${fin}` : `Node ${majeure} maintenu`,
      `plus maintenu depuis le ${fin} : ${conseilNode(ltsCourante(calendrier, observations.aujourdhui))}`,
      true,
    );
  }

  // Sans garde-fous Claude Code dans le projet, sa version ne change rien au kit.
  if (existsSync(join(cible, ".claude/settings.json"))) {
    const version = await Promise.resolve(observations.claude()).catch(() => null);
    if (!version) {
      constater(null, "version de Claude Code", `introuvable sur ce poste (claude --version) : le kit demande ${CLAUDE_CODE_MINIMUM} ou plus récent`, true);
    } else {
      constater(
        comparerVersions(version, CLAUDE_CODE_MINIMUM) >= 0,
        `Claude Code ${version} (${CLAUDE_CODE_MINIMUM} ou plus récent)`,
        `claude update : avant ${CLAUDE_CODE_MINIMUM}, les commandes que lancent les skills échappent au garde (MF-016)`,
        true,
      );
    }
  }

  // Téléchargé seul, le script lit déjà le kit publié : seule une copie locale peut vieillir.
  if (source.locale) {
    const ecarts = await ecartsAuKitPublie(source, manifeste, observations.publie);
    if (ecarts === null) constater(null, "kit du plugin", "kit publié injoignable : relance le contrôle en ligne pour savoir s'il est à jour", true);
    else {
      constater(
        ecarts.length === 0,
        "kit du plugin à jour",
        `${ecarts.length} fichier(s) diffèrent de la version publiée (${ecarts.join(", ")}) : claude plugin marketplace update maedow-flow, puis claude plugin update maedow-flow@maedow-flow, puis /reload-plugins ou une nouvelle session`,
        true,
      );
    }
  }
}

/** Le rapport tel qu'il s'affiche, et le code de sortie : seuls les écarts le font échouer. */
export function resumer(constats) {
  const signe = (ok) => (ok === true ? "✓" : ok === false ? "✗" : "?");
  const ligne = (c) => `  ${signe(c.ok)} ${c.libelle}${c.ok === true ? "" : `  →  ${c.conseil}`}`;
  const lignes = ["", "Maedow Flow · contrôle", "", ...constats.filter((c) => !c.poste).map(ligne)];
  const poste = constats.filter((c) => c.poste);
  if (poste.length) lignes.push("", "  Ce poste", "", ...poste.map(ligne));
  const ecarts = constats.filter((c) => c.ok === false).length;
  const aVoir = constats.filter((c) => c.ok === null).length;
  const bilan = ecarts ? `${ecarts} écart(s)` : aVoir ? "Aucun écart" : "Conforme";
  lignes.push("", `${bilan}${aVoir ? `, ${aVoir} point(s) à voir` : ""}.`, "");
  return { texte: lignes.join("\n"), code: ecarts ? 1 : 0 };
}

/* --- Observations du poste ------------------------------------------------ */

/** La date du jour sur ce poste, AAAA-MM-JJ : la veille se fait à la date de celui qui la lance. */
function dateLocale(maintenant = new Date()) {
  return new Date(maintenant.getTime() - maintenant.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

async function lireEnLigne(url) {
  try {
    const reponse = await fetch(url, { signal: AbortSignal.timeout(8_000) });
    return reponse.ok ? await reponse.text() : null;
  } catch {
    return null;
  }
}

function versionDeClaude() {
  const essais = [["claude", ["--version"]]];
  // Installé par npm sous Windows, claude est un script .cmd, que seul cmd.exe sait lancer.
  if (process.platform === "win32") essais.push(["cmd.exe", ["/d", "/s", "/c", "claude --version"]]);
  for (const [programme, args] of essais) {
    try {
      const sortie = execFileSync(programme, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 15_000, windowsHide: true });
      const version = sortie.match(/\d+\.\d+\.\d+/)?.[0];
      if (version) return version;
    } catch {
      // Essai suivant.
    }
  }
  return null;
}

/** Ce que la veille observe sur ce poste. Chaque lecture ne se fait que si un constat en a besoin. */
export function observer() {
  return {
    aujourdhui: dateLocale(),
    node: process.version,
    claude: async () => versionDeClaude(),
    calendrier: async () => {
      try {
        return JSON.parse((await lireEnLigne(CALENDRIER_NODE)) ?? "null");
      } catch {
        return null;
      }
    },
    publie: (chemin) => lireEnLigne(`${SITE}/templates/${cheminPublie(chemin)}`),
  };
}

/* ------------------------------------------------------------------------ */
/* proteger                                                                  */
/* ------------------------------------------------------------------------ */

function gh(cible, args, entree) {
  return execFileSync("gh", args, {
    cwd: cible,
    encoding: "utf8",
    input: entree,
    stdio: [entree ? "pipe" : "ignore", "pipe", "pipe"],
  });
}

/**
 * Ce que `dependabot.yml` ne peut pas allumer : sans ces deux réglages du dépôt,
 * Dependabot monte les versions mais ne dit rien d'une faille publiée. Les
 * correctifs exigent les alertes : l'ordre compte.
 */
const SECURITE_DEPENDABOT = ["repos/{owner}/{repo}/vulnerability-alerts", "repos/{owner}/{repo}/automated-security-fixes"];

export async function proteger({ cible, depuis, executer = gh }) {
  const source = sourceDesModeles(depuis);
  const manifeste = await lireManifeste(source);
  const regles = await lireModele(source, manifeste.ruleset);

  const ruleset = poserRuleset(cible, regles, executer);
  if (ruleset.sansGh) return { ok: false, message: ruleset.message };
  const securite = activerSecuriteDependabot(cible, executer);
  return { ok: ruleset.ok && securite.ok, message: `${ruleset.message}\n  ${securite.message}` };
}

function poserRuleset(cible, regles, executer) {
  const nom = JSON.parse(regles).name;
  let existants;
  try {
    existants = JSON.parse(executer(cible, ["api", "repos/{owner}/{repo}/rulesets"]));
  } catch (erreur) {
    return expliquerEchec(erreur);
  }
  const existant = existants.find((r) => r.name === nom);
  const [methode, chemin] = existant
    ? ["PUT", `repos/{owner}/{repo}/rulesets/${existant.id}`]
    : ["POST", "repos/{owner}/{repo}/rulesets"];

  try {
    executer(cible, ["api", "--method", methode, chemin, "--input", "-"], regles);
  } catch (erreur) {
    return expliquerEchec(erreur);
  }
  return {
    ok: true,
    message: `Ruleset « ${nom} » ${existant ? "mis à jour" : "créé"} : main et develop exigent une pull request et les statuts verify et secrets, sans contournement possible.`,
  };
}

function activerSecuriteDependabot(cible, executer) {
  for (const chemin of SECURITE_DEPENDABOT) {
    try {
      executer(cible, ["api", "--method", "PUT", chemin]);
    } catch (erreur) {
      const detail = `${erreur.stderr ?? ""}${erreur.message ?? ""}`.trim().split("\n")[0];
      return {
        ok: false,
        message:
          `Dependabot : GitHub a refusé ${chemin.split("/").pop()} (${detail}). ` +
          "Sans les alertes et les correctifs de sécurité, une faille publiée dans une dépendance passe inaperçue : active-les dans les réglages de sécurité du dépôt.",
      };
    }
  }
  return {
    ok: true,
    message: "Dependabot signale les failles publiées dans les dépendances et ouvre de lui-même la pull request qui les corrige.",
  };
}

function expliquerEchec(erreur) {
  const detail = `${erreur.stderr ?? ""}${erreur.message ?? ""}`;
  if (/403|upgrade|not available/i.test(detail)) {
    return {
      ok: false,
      message:
        "GitHub refuse les rulesets sur ce dépôt (403). C'est le cas d'un dépôt privé sur un compte gratuit. " +
        "La règle MF-003 est alors tenue par les hooks locaux et la CI seuls : vérifie que chaque poste a lancé " +
        "`git config core.hooksPath .githooks`.",
    };
  }
  if (/ENOENT/.test(detail)) return { ok: false, sansGh: true, message: "La CLI GitHub (gh) est introuvable. Installe-la puis lance `gh auth login`." };
  return { ok: false, message: `Échec de l'appel à GitHub : ${detail.trim().split("\n")[0]}` };
}

/* ------------------------------------------------------------------------ */
/* Ligne de commande                                                         */
/* ------------------------------------------------------------------------ */

function lireArguments(argv) {
  const [commande, ...reste] = argv;
  const options = { cible: process.cwd(), depuis: null };
  for (let i = 0; i < reste.length; i += 1) {
    if (reste[i] === "--cible") options.cible = resolve(reste[++i]);
    else if (reste[i] === "--depuis") options.depuis = reste[++i];
    else if (reste[i] === "--appliquer") options.appliquer = true;
  }
  return { commande, options };
}

async function principal() {
  const { commande, options } = lireArguments(process.argv.slice(2));

  if (commande === "installer") {
    const rapport = await installer(options);
    console.log("\nMaedow Flow · installation\n");
    for (const f of rapport.poses) console.log(`  + ${f}`);
    for (const f of rapport.laisses) console.log(`  = ${f} (déjà présent, laissé en place)`);
    if (rapport.notes.length) console.log("");
    for (const n of rapport.notes) console.log(`  · ${n}`);
    console.log("\nEnsuite : complète « Le produit » dans AGENTS.md, puis /audit.\n");
    return;
  }

  if (commande === "actualiser") {
    const { changements, laissees, applique } = await actualiser(options);
    console.log("\nMaedow Flow · actualisation\n");
    for (const c of changements) console.log(`  ${applique ? "~" : "→"} ${c.fichier}, ligne ${c.ligne} : ${c.outil} ${c.version} → ${c.attendue}`);
    for (const l of laissees) console.log(`  = ${l.fichier}, ligne ${l.ligne} : ${l.outil}@${l.version}, ${l.raison}`);
    if (!changements.length) console.log(`${laissees.length ? "\n" : ""}  Les versions que fige le kit sont à jour.\n`);
    else if (applique) console.log(`\n${changements.length} version(s) remplacée(s), rien d'autre. Relis le diff (git diff), puis commite sur une branche : la CI du projet prouve que les nouvelles versions passent.\n`);
    else console.log("\nRien n'est écrit. Relance avec --appliquer pour remplacer ces numéros de version, et rien d'autre.\n");
    return;
  }

  if (commande === "controler") {
    const { texte, code } = resumer(await controler({ ...options, observations: observer() }));
    console.log(texte);
    process.exitCode = code;
    return;
  }

  if (commande === "proteger") {
    const resultat = await proteger(options);
    console.log(`\n${resultat.ok ? "✓" : "✗"} ${resultat.message}\n`);
    process.exitCode = resultat.ok ? 0 : 1;
    return;
  }

  console.log("Usage : node flow.mjs <installer | controler | actualiser [--appliquer] | proteger> [--cible <dossier>] [--depuis <url>]");
  process.exitCode = 2;
}

const lanceDirectement =
  process.argv[1] && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (lanceDirectement) {
  principal().catch((erreur) => {
    console.error(`Maedow Flow : ${erreur.message}`);
    process.exitCode = 1;
  });
}
