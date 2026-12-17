# Maedow Flow

Ce fichier s'adresse aux agents et aux humains qui modifient **ce dépôt**. Il ne dit pas comment appliquer Maedow Flow à un projet (c'est le rôle du corpus), il dit ce qu'il faut savoir avant de toucher au workflow lui-même.

## Ce que contient ce dépôt

Un workflow de développement, son kit de projet, le plugin Claude Code qui l'installe, et le site qui le publie pour les humains et pour les agents.

| Chemin | Rôle |
| :--- | :--- |
| `corpus/*.md` | le workflow, source de vérité |
| `templates/` | le kit, décrit par `templates/manifest.json` |
| `scripts/flow.mjs` | installer, contrôler, actualiser, protéger ; Node pur, sans dépendance |
| `scripts/controle-corpus.mjs` | tirets d'incise et liens internes morts |
| `scripts/veille/` | la veille centrale : chaque lundi (`.github/workflows/veille.yml`), les sources primaires de ce que le corpus cite et le kit fige ; une issue qu'un humain tranche, jamais d'écriture dans le dépôt ni dans le kit |
| `skills/` | les neuf skills du cycle, repris de jsmastery-pro/skills, anciennement JavaScript-Mastery-Pro/skills (MIT, licence dans le dossier), plus `/flow` et `/direction`, propres au workflow |
| `agents/` | les deux sous-agents des skills, `scout` (lire le code) et `researcher` (chercher sur le web), repris de jsmastery-pro/skills (MIT) ; sur `haiku`, sans outil qui écrit |
| `.claude-plugin/` | manifeste du plugin et de la marketplace (le plugin est le dépôt entier) |
| `global/CLAUDE.md` | les règles personnelles du propriétaire |
| `site/` | Next.js et Fumadocs ; `site/scripts/sync.mjs` dérive tout ce que le site publie |
| `tests/` | `node --test`, sans dépendance |

## Les règles de ce dépôt

**Le corpus vit dans `corpus/`.** Les pages du site (`site/content/docs/`) et les fichiers pour agents (`site/public/llms.txt`, `llms-full.txt`, `md/`, `templates/`, `flow.mjs`) en sont dérivés par `site/scripts/sync.mjs`, et ne sont pas versionnés. Modifier un fichier dérivé revient à écrire dans le vide : le prochain build l'écrase.

**Un code de règle ne change jamais.** `MF-007` désigne la même règle pour toujours. Une règle abandonnée garde son code et devient « retirée », elle n'est jamais renumérotée : des projets et des commits la citent.

**Une règle tenue par la machine n'existe que si un test le prouve.** Chaque refus du garde, de `pre-push` ou de `commit-msg` a son test qui échoue si on retire la règle, et chaque cas légitime voisin a son test qui passe. Un garde-fou qui ne refuse rien ressemble trait pour trait à un garde-fou qui marche.

**Le kit ne détruit rien.** `flow.mjs installer` n'écrase jamais un fichier existant ; un test le vérifie. Toute évolution du kit garde cette propriété.

**Toute modification du corpus ou du kit prend une ligne au `CHANGELOG.md`**, qui dit ce qui change pour celui qui applique le workflow, pas ce qui change dans le fichier.

**Les titres anglais du template `AGENTS.md`** (`## Stack`, `## Build approach`, `## Commands`, `## Git`, `## Context files`…) sont lus par les skills du moteur. Les traduire casserait `/audit`, `/develop` et `/sync`.

**Les skills se tiennent aux règles du workflow.** Les neuf skills du cycle et `/direction` partagent un bloc de règles Maedow Flow identique, chaque `SKILL.md` reste sous 20 000 octets (ce que Claude Code restaure entier après une compaction ; le détail d'une étape va dans un fichier voisin, lu à cette étape), et `allowed-tools` ne pré-autorise que la lecture, les commandes git qui ne modifient rien et l'écriture dans les fichiers du skill. `tests/skills.test.mjs` le vérifie.

**Ce dépôt applique son propre kit.** Les règles `MF-003`, `MF-016` et `MF-017` s'y appliquent comme ailleurs, et `MF-018` au site, qui a son `DESIGN.md`.

## Stack

- **Scripts** : Node 20 ou plus, ESM, aucune dépendance.
- **Site** : Next.js et Fumadocs, versions épinglées exactement (les deux paquets Fumadocs dérivent l'un de l'autre sous des plages de versions).
- **Package manager** : npm.

## Commands

```bash
npm test               # les garde-fous refusent ce qu'ils doivent, et seulement ça
npm run corpus         # typographie et liens internes
npm run site:dev       # le site en local, corpus synchronisé
npm run design         # le DESIGN.md du site et les couleurs de son code (MF-018)
npm run verify         # tout ce qui précède, plus le build du site : avant chaque pull request
node scripts/veille/veille.mjs --essai   # la veille de la semaine, lue et comparée, sans rien écrire
```

## Git

- integration: on
- branch prefix: feat/
- commit: per-milestone

Flux : `<type>/<sujet>` vers `develop` par pull request, puis `develop` vers `main`. Messages de commit en français, une phrase au présent qui dit ce qui est désormais vrai, sans trailer d'attribution (MF-017).

## Où chercher une réponse

| Question | Document |
| :--- | :--- |
| Que dit le workflow ? | `corpus/manifeste.md`, puis `corpus/cycle.md` |
| Pourquoi cette règle ? | `corpus/regles.md`, rubrique « Pourquoi » de la règle |
| Comment le site dérive-t-il du corpus ? | `site/scripts/sync.mjs` |
| Qu'est-ce qui a changé, et pourquoi ? | `CHANGELOG.md` |

## Context files

- [site/AGENTS.md](site/AGENTS.md) (le site de documentation et ses fichiers pour agents)
