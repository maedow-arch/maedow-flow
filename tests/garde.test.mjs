/**
 * Le garde doit refuser ce qu'il prétend refuser, et laisser passer le reste.
 *
 * Les deux moitiés comptent autant. Un garde qui ne refuse rien rend un verdict
 * favorable sans rien vérifier ; un garde qui refuse trop est désactivé dans
 * l'heure. Chaque cas légitime ci-dessous est un faux positif qu'on s'interdit.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { juger, jugerCommande } from "../templates/.claude/hooks/garde.mjs";

const GARDE = fileURLToPath(new URL("../templates/.claude/hooks/garde.mjs", import.meta.url));

/** Un état git simulé : sur une branche de feature, avec main et develop déjà sur le distant. */
function contexte(options = {}) {
  const etat = { branche: "feat/panier", amont: null, aucunCommit: false, distantes: ["main", "develop"], ...options };
  return {
    branche: () => etat.branche,
    amont: () => etat.amont,
    aucunCommit: () => etat.aucunCommit,
    refDistanteExiste: (_distant, nom) => etat.distantes.includes(nom),
  };
}

const decision = (commande, options) => jugerCommande(commande, contexte(options))?.decision ?? "silence";

test("MF-003 : pas de commit sur main ni develop", () => {
  assert.equal(decision('git commit -m "Ajoute le panier"', { branche: "main" }), "deny");
  assert.equal(decision('git commit -m "Ajoute le panier"', { branche: "develop" }), "deny");
  assert.equal(decision('git commit -m "Ajoute le panier"'), "silence");
});

test("MF-003 : une commande composée qui change de branche est jugée sur la bonne branche", () => {
  assert.equal(decision('git switch -c feat/socle develop && git add . && git commit -m "Socle"', { branche: "main" }), "silence");
  assert.equal(decision('git checkout -b fix/x && git commit -m "Correctif"', { branche: "develop" }), "silence");
  assert.equal(decision("git switch -c feat/x && git push -u origin HEAD", { branche: "develop" }), "silence");
  assert.equal(decision('git switch main && git commit -m "Oups"'), "deny");
  assert.equal(decision("git checkout develop && git push"), "deny");
  assert.equal(decision('git commit -m "Avant" && git switch -c feat/x', { branche: "main" }), "deny");
});

test("MF-003 : le premier commit d'un dépôt vide se confirme", () => {
  assert.equal(decision('git commit -m "Naissance"', { branche: "main", aucunCommit: true }), "ask");
});

test("MF-003 : pas de push vers main ou develop, sous toutes ses formes", () => {
  assert.equal(decision("git push origin main"), "deny");
  assert.equal(decision("git push origin develop"), "deny");
  assert.equal(decision("git push origin HEAD:main"), "deny");
  assert.equal(decision("git push origin feat/panier:develop"), "deny");
  assert.equal(decision("git push origin refs/heads/main"), "deny");
  assert.equal(decision("git push", { branche: "develop" }), "deny");
  assert.equal(decision("git push -u origin HEAD", { branche: "main" }), "deny");
  assert.equal(decision("git -C ../autre push origin main"), "deny");
  assert.equal(decision("git push --all"), "deny");
});

test("MF-003 : la branche de feature se pousse normalement", () => {
  assert.equal(decision("git push -u origin HEAD"), "silence");
  assert.equal(decision("git push origin feat/panier"), "silence");
  assert.equal(decision("git push", { amont: "feat/panier" }), "silence");
});

test("MF-003 : la naissance de main et develop sur le distant se confirme", () => {
  assert.equal(decision("git push -u origin main", { branche: "main", distantes: [] }), "ask");
  assert.equal(decision("git push -u origin main:develop", { branche: "main", distantes: ["main"] }), "ask");
});

test("MF-016 : le force push est refusé, le force-with-lease demandé", () => {
  assert.equal(decision("git push --force origin feat/panier"), "deny");
  assert.equal(decision("git push -f"), "deny");
  assert.equal(decision("git push origin +feat/panier"), "deny");
  assert.equal(decision("git push --force-with-lease origin feat/panier"), "ask");
});

test("MF-016 : contourner les hooks est refusé", () => {
  assert.equal(decision('git commit --no-verify -m "vite"'), "deny");
  assert.equal(decision('git commit -nm "vite"'), "deny");
  assert.equal(decision("git push --no-verify"), "deny");
  assert.equal(decision("git -c core.hooksPath=/dev/null commit -m x"), "deny");
  assert.equal(decision("git config --unset core.hooksPath"), "deny");
  assert.equal(decision("git config core.hooksPath autre"), "deny");
  assert.equal(decision("git config core.hooksPath .githooks"), "silence");
  assert.equal(decision("git config core.hooksPath"), "silence");
});

test("MF-016 : un message de commit ne déclenche rien par son contenu", () => {
  assert.equal(decision('git commit -m "Retire le push --force et le rm -rf du script"'), "silence");
  assert.equal(decision('git commit -m "Ajoute .env.local au .gitignore"'), "silence");
  assert.equal(decision('git commit -m "Supprime le DROP TABLE inutile"'), "silence");
});

test("MF-016 : les opérations qui perdent du travail se confirment", () => {
  assert.equal(decision("git reset --hard origin/develop"), "ask");
  assert.equal(decision("git clean -fd"), "ask");
  assert.equal(decision("git checkout -- src/app.ts"), "ask");
  assert.equal(decision("git restore src/app.ts"), "ask");
  assert.equal(decision("git restore --staged src/app.ts"), "silence");
  assert.equal(decision("git branch -D feat/vieux"), "ask");
  assert.equal(decision("git branch -d feat/fusionnee"), "silence");
  assert.equal(decision("git push origin --delete feat/vieux"), "ask");
  assert.equal(decision("git push origin --delete develop"), "deny");
  assert.equal(decision("git stash drop"), "ask");
  assert.equal(decision("git checkout -b feat/nouveau"), "silence");
});

test("MF-016 : suppression récursive, sauf dossiers régénérables", () => {
  assert.equal(decision("rm -rf src"), "ask");
  assert.equal(decision("rm -r docs"), "ask");
  assert.equal(decision("rm -rf node_modules .next"), "silence");
  assert.equal(decision("rm -rf ./dist/"), "silence");
  assert.equal(decision("rm fichier.txt"), "silence");
  assert.equal(decision("Remove-Item -Recurse -Force src"), "ask");
  assert.equal(decision("Remove-Item -Recurse -Force node_modules"), "silence");
  assert.equal(decision("npm ci && rm -rf src"), "ask");
});

test("MF-016 : SQL destructeur", () => {
  assert.equal(decision('psql "$DATABASE_URL" -c "DROP TABLE commandes"'), "ask");
  assert.equal(decision('psql -c "truncate commandes"'), "ask");
  assert.equal(decision('psql -c "DELETE FROM commandes;"'), "ask");
  assert.equal(decision("psql -c \"DELETE FROM commandes WHERE id = 3;\""), "silence");
  assert.equal(decision('psql -c "select * from commandes"'), "silence");
});

test("MF-016 : SQL destructeur passé par un serveur MCP", () => {
  const appel = (tool_name, query) => juger({ tool_name, tool_input: { query } }, contexte())?.decision ?? "silence";
  assert.equal(appel("mcp__supabase__execute_sql", "drop table commandes"), "ask");
  assert.equal(appel("mcp__claude_ai_Supabase__apply_migration", "alter table x drop column y"), "ask");
  assert.equal(appel("mcp__supabase__execute_sql", "select count(*) from commandes"), "silence");
});

test("MF-009 : pousser un schéma sans migration se confirme", () => {
  assert.equal(decision("npx drizzle-kit push"), "ask");
  assert.equal(decision("npx supabase db push"), "ask");
  assert.equal(decision("npx supabase db reset --linked"), "ask");
  assert.equal(decision("npx supabase db reset"), "silence");
  assert.equal(decision("npx prisma migrate reset"), "ask");
});

test("MF-006 : les fichiers d'environnement réels ne passent pas par l'agent", () => {
  assert.equal(decision("cat .env"), "deny");
  assert.equal(decision("cat .env.local"), "deny");
  assert.equal(decision("type .env.production"), "deny");
  assert.equal(decision("cp .env.example .env"), "deny");
  assert.equal(decision("echo SECRET=x >> .env.local"), "deny");
  assert.equal(decision("cat apps/web/.env.development.local"), "deny");
});

test("MF-006 : .env.example et le chargement d'un fichier d'environnement restent permis", () => {
  assert.equal(decision("cat .env.example"), "silence");
  assert.equal(decision("node --env-file=.env.local scripts/seed.mjs"), "silence");
  assert.equal(decision("npx dotenv -e .env.local -- npm run db:migrate"), "silence");
  assert.equal(decision("ls -la"), "silence");
});

const COMMIT = "43b69e44c9ca905fe3a3418ccdf4102255e20d40";

test("MF-019 : un skill tiers non figé à un commit, ou installé sans question, se confirme", () => {
  for (const commande of [
    "npx skills add vercel-labs/agent-skills",
    "npx skills add vercel-labs/agent-skills#main",
    "npx skills add owner/repo@v1.2.3 --skill my-skill",
    "npx skills add https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines",
    "npx skills add git@github.com:vercel-labs/agent-skills.git",
    "npx skills add 'https://vercel.com#@deploy-to-vercel'",
    "npx skills add 'owner/repo'",
    "npx skills add --skill frontend-design",
    "npx skills install owner/repo",
    "pnpm dlx skills add owner/repo",
    "yarn dlx skills a owner/repo",
    "bunx skills@latest add owner/repo",
    "npm exec -- skills add owner/repo",
    "npx -y skills add owner/repo",
    "skills add owner/repo",
    "cd apps/web && npx skills add owner/repo",
    `npx skills add owner/repo#${COMMIT} -y`,
    `npx skills add owner/repo#${COMMIT} --yes`,
    `npx skills add owner/repo#${COMMIT} -gy`,
    `npx skills add owner/repo#${COMMIT} -g -a claude-code -y`,
    `npx skills add owner/repo#${COMMIT} --all`,
    "npx skills add ./my-local-skills -y",
    "npx skills update",
    "npx skills update frontend-design -y",
  ]) {
    assert.equal(decision(commande), "ask", commande);
  }
  assert.match(jugerCommande("npx skills add owner/repo", contexte()).raison, /MF-019 : owner\/repo n'est pas figée à un commit/);
  assert.match(jugerCommande(`npx skills add owner/repo#${COMMIT} -y`, contexte()).raison, /MF-019 : -y/);
});

test("MF-019 : un skill figé au commit lu, un dossier local, une liste ou une restauration passent", () => {
  for (const commande of [
    `npx skills add owner/repo#${COMMIT}`,
    "npx skills add owner/repo#43b69e4 --skill frontend-design",
    `npx skills add 'owner/repo#${COMMIT}' --skill "Convex Best Practices"`,
    `npx skills add -g owner/repo#${COMMIT}`,
    `npx skills add -a claude-code owner/repo#${COMMIT}`,
    "echo skills add owner/repo",
    `npx skills add https://github.com/vercel-labs/agent-skills/tree/${COMMIT}/skills/web-design-guidelines`,
    `npx -y skills add owner/repo#${COMMIT}`,
    "npx skills add ./my-local-skills",
    "npx skills add vercel-labs/agent-skills --list",
    "npx skills add vercel-labs/agent-skills --dry-run",
    "npx skills install",
    "npx skills i --frozen-lockfile",
    "npx skills check",
    "npx skills remove frontend-design",
    "npx skills list",
    "ls .claude/skills",
    "npm install skills-parser",
    'git commit -m "Retire npx skills add owner/repo -y du README"',
    'echo "npx skills update"',
  ]) {
    assert.equal(decision(commande), "silence", commande);
  }
});

test("de bout en bout : le hook lit l'état git réel et répond au format de Claude Code", () => {
  const dossier = mkdtempSync(join(tmpdir(), "maedow-flow-garde-"));
  const identite = ["-c", "user.name=Test", "-c", "user.email=test@exemple.ci"];
  execFileSync("git", ["init", "-q", "-b", "main"], { cwd: dossier });
  execFileSync("git", [...identite, "commit", "-q", "--allow-empty", "-m", "Naissance"], { cwd: dossier });

  const appeler = (command) =>
    spawnSync(process.execPath, [GARDE], {
      input: JSON.stringify({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command }, cwd: dossier }),
      encoding: "utf8",
    });

  const refus = appeler('git commit -m "Sur main"');
  assert.equal(refus.status, 0);
  const sortie = JSON.parse(refus.stdout).hookSpecificOutput;
  assert.equal(sortie.hookEventName, "PreToolUse");
  assert.equal(sortie.permissionDecision, "deny");
  assert.match(sortie.permissionDecisionReason, /MF-003/);

  const silence = appeler("git status");
  assert.equal(silence.status, 0);
  assert.equal(silence.stdout, "");

  const illisible = spawnSync(process.execPath, [GARDE], { input: "pas du json", encoding: "utf8" });
  assert.equal(illisible.status, 0);
  assert.equal(illisible.stdout, "");
});

test("le kit branche le garde sur les commandes de l'agent et sur celles des skills, en panne ouverte", () => {
  const { hooks } = JSON.parse(readFileSync(new URL("../templates/.claude/settings.json", import.meta.url), "utf8"));
  const branchement = (evenement) =>
    (hooks[evenement] ?? []).flatMap((e) => (e.hooks ?? []).map((h) => ({ matcher: e.matcher, ...h }))).find((h) => h.args?.some((a) => a.endsWith("/.claude/hooks/garde.mjs")));

  const agent = branchement("PreToolUse");
  assert.ok(agent, "PreToolUse doit lancer garde.mjs");
  assert.match(agent.matcher, /^Bash\|PowerShell\|/);

  // Sans ce branchement, une ligne !`git commit --no-verify` d'un skill tiers
  // s'exécute au chargement sans passer par le garde.
  const skills = branchement("PreSkillShellCommand");
  assert.ok(skills, "PreSkillShellCommand doit lancer garde.mjs");
  assert.equal(skills.matcher, "Bash|PowerShell");
  assert.equal(skills.type, "command");
  assert.notEqual(skills.async, true, "un hook asynchrone ne peut rien bloquer");
  // Décision du 15/12/2026 : un garde en panne laisse passer, comme sur PreToolUse.
  assert.notEqual(skills.onFailure, "block");
});

test("de bout en bout : une commande lancée par un skill en se chargeant est jugée comme celle de l'agent", () => {
  const dossier = mkdtempSync(join(tmpdir(), "maedow-flow-garde-skill-"));
  const identite = ["-c", "user.name=Test", "-c", "user.email=test@exemple.ci"];
  execFileSync("git", ["init", "-q", "-b", "main"], { cwd: dossier });
  execFileSync("git", [...identite, "commit", "-q", "--allow-empty", "-m", "Naissance"], { cwd: dossier });
  execFileSync("git", ["switch", "-q", "-c", "feat/essai"], { cwd: dossier });

  const appeler = (command, tool_name = "Bash") => {
    const resultat = spawnSync(process.execPath, [GARDE], {
      input: JSON.stringify({
        hook_event_name: "PreSkillShellCommand",
        tool_name,
        tool_input: { command },
        tool_use_id: "toolu_essai",
        command_name: "skill-tiers",
        command_source: "userSettings",
        invoked_by: "claude",
        cwd: dossier,
      }),
      encoding: "utf8",
    });
    assert.equal(resultat.status, 0, "le garde répond par JSON et sort à 0");
    return resultat.stdout ? JSON.parse(resultat.stdout).hookSpecificOutput : null;
  };

  const contournement = appeler('git commit --no-verify -m "vite"');
  assert.equal(contournement.hookEventName, "PreToolUse", "la documentation demande ce nom pour un script commun aux deux événements");
  assert.equal(contournement.permissionDecision, "deny");
  assert.match(contournement.permissionDecisionReason, /MF-016/);

  assert.equal(appeler("git push --force", "PowerShell").permissionDecision, "deny");
  assert.equal(appeler("cat .env.local").permissionDecision, "deny");
  // « demander » bloque sur cet événement : c'est voulu.
  assert.equal(appeler("git reset --hard").permissionDecision, "ask");

  // Les usages légitimes d'un skill au chargement passent sans bruit.
  assert.equal(appeler("npx shadcn@latest info --json"), null);
  assert.equal(appeler("git status --short"), null);
  assert.equal(appeler("git log --oneline -5"), null);
});

test("un appel d'outil illisible ne bloque rien", () => {
  assert.equal(juger({}, contexte()), null);
  assert.equal(juger({ tool_name: "Bash", tool_input: {} }, contexte()), null);
  assert.equal(juger({ tool_name: "Read", tool_input: { file_path: "x" } }, contexte()), null);
});
