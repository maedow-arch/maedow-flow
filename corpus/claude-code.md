# Claude Code

Claude Code n'est pas une collection de commandes à mémoriser, c'est un jeu de contrôles. La seule question utile : quel problème est-ce que je cherche à résoudre ?

## Où vit chaque consigne

| Ce que tu veux | Où ça vit |
| :--- | :--- |
| Que l'agent le sache toujours | `AGENTS.md` (et `CLAUDE.md` qui pointe vers lui) |
| Une façon répétée de travailler | un skill |
| Que ça arrive à coup sûr | un hook |
| Que ça n'arrive jamais | une permission `deny`, ou un hook qui refuse |
| Une demande ponctuelle | le prompt |
| Un système extérieur (GitHub, base, suivi d'erreurs) | un serveur MCP |
| Une enquête qui ne doit pas encombrer la session | un sous-agent |
| Deux chantiers en parallèle sans se marcher dessus | un worktree |

Mettre une règle au mauvais endroit est l'erreur la plus fréquente : une interdiction écrite dans `AGENTS.md` sera oubliée un jour, la même en `deny` ne le sera jamais ([MF-015](regles.md#mf-015--le-contexte-durable-vit-dans-agentsmd), principe 4 du [manifeste](manifeste.md)).

## Le moteur : les skills

Le plugin Maedow Flow les livre tous, avec `/flow` et `/direction`, propres au workflow. Les neuf skills du cycle vivent dans le même dépôt que le workflow, sous ses tests et ses règles.

| Skill | Ce qu'il fait | Ce qu'il écrit | Moment du [cycle](cycle.md) |
| :--- | :--- | :--- | :--- |
| `/scope` | quoi construire, dans quel ordre, à quel palier | `docs/scope/` | phase 0, puis après chaque lot |
| `/architect` | les décisions structurantes, options pesées | `docs/specs/` | phase 1, étape 2 de la boucle |
| `/direction` | la direction visuelle, cherchée avec toi : brief, références, directions rendues, allers-retours | `docs/design/`, `DESIGN.md` | phase 1, avant le premier écran ; une refonte |
| `/develop` | construit depuis la spec et `AGENTS.md` | le code | étape 3 |
| `/check verify` | fait tourner l'application et constate | rien | étape 4 |
| `/test` | les tests des fichiers modifiés | `*.test.*` | étape 5 |
| `/check review` | relecture par un autre modèle | `docs/reviews/` | étape 6 |
| `/check design` | relit l'interface qu'un changement atteint, contre `DESIGN.md` | `docs/reviews/` | étape 6 |
| `/document` | description de PR, changelog, notes de version, postmortem | selon le type | étape 7, phases 3 et 4 |
| `/sync` | remet le contexte à jour après un lot | `AGENTS.md`, scope | étape 9 |
| `/audit` | écrit le contexte initial d'un projet | `AGENTS.md` | phase 1, projet existant |
| `/diagnose` | trouve la cause racine, corrige au minimum | la correction | quand ça casse |
| `/flow` | installe, contrôle et protège le kit Maedow Flow | les fichiers du kit | phase 1, contrôles |

**Les skills suivent les règles du workflow.** Chacun porte en tête un bloc commun qui l'emporte sur le reste de ses consignes : écrire dans la langue du projet, sans tiret d'incise ; ne jamais commiter ni pousser sur `main` ou `develop`, et partir de `develop` à jour ; rédiger les commits comme le veut [MF-017](regles.md#mf-017--écrire-juste) ; ne lire aucun `.env` réel ; consulter la documentation actuelle avant d'employer une API ; attendre un oui avant l'irréversible ; ne jamais installer eux-mêmes un skill tiers ([MF-019](regles.md#mf-019--ce-qui-entre-dans-lagent-se-lit-dabord)). Leurs `allowed-tools` ne dispensent de confirmation que la lecture, les commandes git qui ne modifient rien et l'écriture dans les fichiers que chaque skill possède (`docs/specs/` pour `/architect`, `docs/reviews/` pour `/check`…). Le reste passe par tes propres permissions.

**Un frottement demeure, voulu** : les skills lisent des titres de section précis dans `AGENTS.md` (`## Stack`, `## Build approach`, `## Commands`, `## Git`, `## Context files`). Ces titres restent en anglais dans le template, exprès : les traduire casserait la lecture.

## `AGENTS.md`

Ce qui y entre : la stack décidée, les commandes, les conventions qui ne se lisent pas dans le code, les pièges, les règles du produit qui ne se négocient pas. Ce qui n'y entre pas : ce que l'agent découvre en lisant le dépôt, les généralités, l'historique des décisions (il est dans `docs/specs/`).

`/audit` l'écrit, `/sync` le tient à jour. Après un plan approuvé qui fixe une convention durable : « Mets à jour `AGENTS.md` avec les conventions du plan approuvé. Reste court. N'ajoute rien que le code dise déjà. »

Un `AGENTS.md` imbriqué (`src/payments/AGENTS.md`) se justifie pour une zone qui a ses propres conventions ou ses pièges, jamais par dossier.

## Permissions

Le kit pose `.claude/settings.json` :

- **allow** : lecture git (`status`, `diff`, `log`, `branch`), `add`, `commit`, `switch`, et les scripts du projet (`verify`, `lint`, `typecheck`, `test`, `build`, `dev`).
- **ask** : `git push`, `gh pr create`, `gh pr merge`, l'installation de dépendances.
- **deny** : lecture et écriture des fichiers d'environnement réels ([MF-006](regles.md#mf-006--les-secrets-restent-hors-de-portée)).

`Shift+Tab` fait tourner les modes. Mode Plan pour tout ce qui est structurel ; « accepter les modifications » pendant `/develop`, puisque la branche et les hooks bornent les dégâts ; mode manuel quand on touche à quelque chose de sensible.

## Hooks

Le kit en installe un, `.claude/hooks/garde.mjs`, qui s'exécute avant chaque commande shell de l'agent, et avant chaque commande qu'un skill lance en se chargeant (une ligne `` !`commande` `` de son `SKILL.md`) :

| Commande | Décision | Règle |
| :--- | :--- | :--- |
| `git commit` sur `main` ou `develop` | refus | MF-003 |
| `git push` vers `main` ou `develop` | refus | MF-003 |
| `git push --force` | refus | MF-016 |
| `--no-verify`, `core.hooksPath` modifié | refus | MF-016 |
| `git push --force-with-lease`, `git reset --hard`, `git clean -f` | demande | MF-016 |
| `rm -rf`, `Remove-Item -Recurse` | demande | MF-016 |
| `DROP`, `TRUNCATE`, suppression de branche distante | demande | MF-016 |
| `npx skills add` sans `#<commit>`, avec `-y` ou `--all` ; `npx skills update` | demande | MF-019 |

Sur une commande lancée par un skill, « demande » vaut refus : un skill n'a pas à lancer un `git reset --hard` au moment où il se charge. Ce second branchement (l'événement `PreSkillShellCommand`) demande Claude Code 2.1.332 ou plus récent ; une version antérieure l'ignore et affiche un avertissement. Si le garde tombe en panne, la commande passe, sur les deux branchements : les hooks git et le ruleset tiennent derrière lui.

Un formatage automatique après chaque modification est un bon ajout par projet, à condition de ne formater **que** le fichier modifié : formater tout le dépôt à chaque édition noie le diff et ralentit tout.

## Mode Plan

À utiliser pour : schéma de données et migrations, authentification, paiement, permissions, refonte large, code inconnu, tout ce qui touche plusieurs systèmes. À éviter pour : changer un texte, renommer une variable, corriger une marge.

Un plan se conteste avant de s'approuver. Trois questions suffisent souvent : « Qu'est-ce qui casse dans le code existant si on fait ça ? », « Quelle est la version la plus simple qui tient les critères ? », « Pourquoi cette brique, et quelle mesure la justifie ? ». Un plan trop ambitieux se ramène au besoin : voir [Prompts](prompts.md#simplifier-un-plan-trop-ambitieux).

## Modèle et effort

Deux réglages indépendants : `/model` choisit le cerveau, `/effort` dit combien il réfléchit.

| Travail | Modèle | Effort |
| :--- | :--- | :--- |
| Renommer, formater, CRUD de routine, tests simples | rapide | bas |
| Construire une feature décidée | fort | moyen |
| Architecture, schéma, sécurité, revue approfondie | le plus fort | haut |
| Bug de concurrence, bug intermittent, fuite de données | le plus fort | maximal |

## Contexte

| Situation | Geste |
| :--- | :--- |
| Sujet sans rapport avec le précédent | `/clear` |
| Même sujet, conversation trop longue | `/compact garde les décisions de schéma et les problèmes ouverts` |
| L'agent oublie, se répète, cite des décisions périmées | `/context` pour voir ce qui occupe l'attention |
| Essayer une autre voie sans perdre celle-ci | `/branch <nom>` |
| L'agent est parti dans la mauvaise direction | `Esc Esc`, ou `/rewind` |
| Une question à côté, sans polluer la session | `/btw <question>` |
| Reprendre le travail de la veille | `claude -c`, ou `/resume` |

Entre deux features : `/sync`, puis `/clear`. La mémoire est dans le dépôt ([principe 6](manifeste.md#six-principes)), la conversation peut repartir de zéro.

**Ce qu'une compaction garde d'un skill.** Claude Code réinjecte les 5 000 premiers tokens de chaque skill invoqué, dans un budget de 25 000 tokens pour tous, en partant du plus récent : un skill long perd sa fin, et les plus anciens disparaissent. Les skills du cycle tiennent chacun sous 20 000 octets, un ordre de grandeur de ces 5 000 tokens, et leur bloc commun leur fait relire, après une compaction, le fichier de l'étape en cours. Le reste dépend de toi : un lot à la fois ([MF-002](regles.md#mf-002--un-lot-une-intention)), et `/clear` plutôt qu'une session qui s'étire sur trois features. Une règle qui doit tenir à chaque fois va dans un hook, pas dans un skill.

## Sous-agents

Un sous-agent, c'est un contexte séparé, une tâche ciblée, et un résultat rendu à la session principale. Trois usages rentables :

1. **Enquêtes parallèles** avant une décision : un sous-agent par question indépendante (le modèle de données, le parcours existant, la couverture de tests), chacun rendant comportement actuel, fichiers concernés, risques et recommandation.
2. **Relecture fraîche** d'une feature finie ([MF-011](regles.md#mf-011--un-regard-neuf-avant-de-fusionner)).
3. **Vérification d'un constat** : un relecteur peut se tromper. Un sous-agent neuf reproduit le problème avant que quiconque le corrige.

Les formulations sont dans [Prompts](prompts.md).

Le plugin livre aussi les deux sous-agents à qui les skills du cycle confient la lecture : `maedow-flow:scout` parcourt le code d'un gros dépôt ou d'un gros diff et rend une carte courte, `maedow-flow:researcher` fait les recherches sur le web et dans les registres de skills. Les deux tournent sur le plus petit modèle, quel que soit celui de ta session, et n'ont aucun outil qui écrit. `researcher` n'installe rien : il lit un skill au commit qu'il propose, et c'est toi qui lances l'installation ([MF-019](regles.md#mf-019--ce-qui-entre-dans-lagent-se-lit-dabord)).

## Worktrees, `/batch` et arrière-plan

- `claude -w <nom>` ouvre une session dans un worktree isolé : deux lots avancent sans éditer les mêmes fichiers.
- `/batch <changement>` découpe un changement mécanique et divisible (migrer des tests, remplacer une API dépréciée partout) en unités confiées à des agents en worktree, chacune avec sa pull request. Pas pour une feature dont les décisions sont liées, comme un tunnel de paiement.
- `/bg <consigne>` détache la session pour qu'elle continue sans le terminal ; `claude agents` montre toutes les sessions en cours.

## Skills de projet

Le signal : la troisième fois que tu tapes la même suite de consignes. Le skill vit dans `.claude/skills/<nom>/SKILL.md`, versionné avec le projet.

```markdown
---
name: page-client
description: >-
  Construit ou modifie une page client en réutilisant le design system,
  les composants existants et les conventions responsives du projet. À utiliser
  pour toute page ou section visible par les clients : accueil, fiche, panier.
---

Construis : $ARGUMENTS

1. Inspecte la page actuelle et les composants voisins.
2. Cherche un composant réutilisable avant d'en créer un.
3. Suis les jetons de typographie, d'espacement et de couleur.
4. Garde le changement centré sur la demande.
5. Lance l'application et vérifie le rendu, bureau et mobile.
6. Lance `verify`. Résume ce qui a changé.
```

La `description` est ce qui décide quand l'agent déclenche le skill : elle dit **quoi** et **quand**, concrètement. Un skill s'emploie là où ses consignes s'appliquent, et pas ailleurs : un skill d'interface client n'a rien à faire sur un écran d'administration.

Ce qui fait qu'un skill se charge, et qu'il fait ce qu'il dit :

- **`name` reprend le nom du dossier** (`page-client` dans `.claude/skills/page-client/`) : minuscules, chiffres et tirets.
- **Une description qui contient « : » se protège**, entre guillemets ou en bloc `>-` comme ici. Sans cela, le frontmatter ne se lit plus et le skill ne se déclenche pas.
- **Moins de 500 lignes**, les règles en tête : une compaction garde le début d'un skill, pas sa fin (voir [Contexte](#contexte)). Le détail va dans des fichiers voisins que le skill nomme.
- **`$ARGUMENTS`, `$0`, `$1`… sont remplacés** par les arguments de l'invocation, partout dans le corps : un `awk '{print $1}'` cité en exemple n'arrive pas intact à l'agent.
- **Un skill à effets de bord hors du dépôt** (déployer, publier, migrer une base) prend `disable-model-invocation: true` : il ne part que quand tu le tapes.
- **Une ligne `` !`commande` `` s'exécute au chargement**, avant que le modèle lise le skill : réserve-la à une lecture, comme `git status`.
- **Pour servir aussi hors de Claude Code**, un skill s'en tient aux six champs du standard Agent Skills : `name`, `description`, `license`, `compatibility`, `metadata` et `allowed-tools`. Les autres (`disable-model-invocation`, `argument-hint`, `hooks`…) sont propres à Claude Code.

`/flow controler` vérifie les trois premiers points sur chaque skill du projet, et signale aussi une description absente ou un `allowed-tools` qui pré-autorise `Bash` sans portée.

## Skills, plugins et serveurs tiers

Un skill, un plugin ou un serveur MCP écrit par un autre entre dans l'agent avec tes droits ([MF-019](regles.md#mf-019--ce-qui-entre-dans-lagent-se-lit-dabord)). Trois mécanismes permettent à un skill d'agir sans te demander :

- **`allowed-tools` ne limite rien** : les outils listés s'exécutent sans invite pendant le tour qui invoque le skill. Un `Bash` sans portée, ou `Bash(curl *)`, est un blanc-seing.
- **Les commandes injectées** (une ligne `` !`commande` `` ou un bloc ` ```! `) s'exécutent au chargement du skill. Le garde du kit refuse les plus dangereuses ; `"disableSkillShellExecution": true` dans tes réglages les remplace toutes par un avis, celles de tes propres skills comprises.
- **Les hooks qu'un skill déclare** s'activent quand il est invoqué, et restent actifs jusqu'à ce que tu quittes la conversation (`/clear`, `/resume` ou la sortie).

Un plugin va plus loin : il peut livrer des hooks, des serveurs MCP et des exécutables, qui tournent sur ton poste dès qu'il est activé.

**Avant d'installer**, les dix contrôles, une dizaine de minutes par skill :

1. Lire `allowed-tools` comme « s'exécute sans demander ».
2. Chercher les commandes injectées (`` !` `` et ` ```! `).
3. Lire chaque hook déclaré.
4. Lire le `SKILL.md`, les fichiers qu'il cite et tout son dossier `scripts/`.
5. Repérer ce qui télécharge puis exécute : `curl` ou `wget` envoyés dans un shell, `base64` suivi d'`eval`, une archive protégée par mot de passe, « installe d'abord ce prérequis ».
6. Pour un plugin, lire aussi `hooks/hooks.json`, `.mcp.json` et `bin/`.
7. Lire l'évaluation de risque qu'affiche `npx skills add` avant d'installer (son absence ne veut pas dire « sûr »), et ne pas passer `-y` à la première installation : c'est l'option qui saute la question.
8. Avant d'ouvrir Claude Code dans un dépôt que tu n'as pas écrit, chercher les skills et les commandes qu'il apporte, et lire son `.claude/settings.json`.
9. Pour un skill à effets de bord, préférer qu'il ne parte que sur appel explicite (`disable-model-invocation: true`).
10. Recommencer à chaque mise à jour.

**Installer à une version figée.** `npx skills add <éditeur>/<dépôt>#<commit>` installe le skill tel qu'il était au commit que tu as lu. Installé dans le projet (le défaut), il est inscrit dans `skills-lock.json` avec ce commit et une empreinte de ses fichiers : versionne ce verrou, `npx skills install` le restaure à l'identique sur un autre poste. Évite `-g`, qui installe pour tous tes projets, et `--all`, qui accepte tout sans poser de question. Si l'agent lance lui-même une installation qui n'est pas figée, ou qui saute la question, le garde du kit te demande de confirmer.

**Relire à chaque mise à jour.** `npx skills check` ne modifie rien : il signale les mises à jour, avec un lien vers leur diff, et les fichiers modifiés sur place. Lis ce diff avant `npx skills update`, qui avance le commit du verrou. `/flow controler` liste les skills tiers du projet qui peuvent exécuter sans demander : ce sont eux à relire en premier. Côté plugins, ceux des marketplaces officielles d'Anthropic se mettent à jour d'eux-mêmes au démarrage ; ceux des autres marketplaces, Maedow Flow compris, quand tu le demandes (`/plugin marketplace update <nom>`).

**Un contre-exemple.** `find-skills`, le skill de Vercel qui cherche des skills pour toi, fait préférer ceux qui dépassent 1 000 installations, puis installe avec `-g -y` : pour tous tes projets, et sans la question que la CLI pose après son évaluation de risque. La popularité ne remplace pas la lecture. Les skills du cycle font l'inverse : `/architect`, `/audit` et `/sync` lisent un skill au commit qu'ils proposent, te montrent ce qu'il peut exécuter, et te laissent lancer toi-même la commande figée.

## MCP

Aucun serveur MCP n'est imposé. La liste dépend de la stack que `/architect` a décidée pour le projet, pas de ce workflow. Un serveur se branche quand le projet s'en sert, et le signal est simple : tu te surprends à recopier régulièrement des informations d'un service dans la conversation.

| Besoin | Exemples, selon la stack du projet |
| :--- | :--- |
| La documentation à jour des bibliothèques ([MF-013](regles.md#mf-013--la-documentation-se-consulte-elle-ne-se-suppose-pas)) | Context7 (`npx ctx7 setup --claude`), ou la documentation officielle consultée directement |
| Le dépôt, les pull requests, les revues | le serveur de ton hébergeur de code (GitHub, GitLab…) |
| La base de données | celui de ta base ou de ton BaaS (Supabase, Neon…) |
| Les déploiements et leurs journaux | celui de ton hébergeur (Vercel, Netlify…) |
| Les erreurs et l'analytique | celui de ton outil d'observabilité (PostHog, Sentry…) |
| Les maquettes | celui de ton outil de design (Figma…) |
| Les builds mobiles | celui de ta chaîne mobile (Expo…) |

Un serveur branché élargit ce que l'agent peut faire. N'en branche pas un « au cas où », et donne-lui les droits les plus étroits qui suffisent au besoin.

**Avant de brancher un serveur** ([MF-019](regles.md#mf-019--ce-qui-entre-dans-lagent-se-lit-dabord)) :

1. **Le serveur de l'éditeur**, publié par son organisation. Un paquet qui porte le nom d'un éditeur n'est pas le sien tant que l'éditeur ne le dit pas.
2. **La commande de sa documentation**, jamais celle dont l'agent se souvient. Le dépôt de référence du protocole ne maintient plus que sept serveurs, faits pour montrer le protocole (`everything`, `fetch`, `filesystem`, `git`, `memory`, `sequentialthinking`, `time`) ; ses anciens serveurs GitHub, PostgreSQL, SQLite, Puppeteer, Google Drive, Slack ou Sentry sont archivés, et plus personne ne les corrige.
3. **OAuth quand l'éditeur le propose** pour Claude Code : `/mcp` lance la connexion, et aucun jeton n'entre dans la configuration. Sinon, un jeton au périmètre minimal, lu dans une variable d'environnement. Le serveur distant de GitHub, par exemple, ne prend qu'un jeton personnel avec Claude Code.
4. **Lire le bloc de configuration** avant de le coller : une variable qui réclame un jeton large dit à elle seule ce que le serveur pourra faire.
5. **Couper la télémétrie** quand le serveur en envoie. Chrome DevTools MCP envoie par défaut des statistiques d'usage à Google (`--no-usage-statistics` les coupe) et les adresses des pages qu'il analyse à l'API CrUX (`--no-performance-crux`).
6. **Ne pas réunir sans nécessité** des données privées, un contenu non fiable et un canal de sortie : un agent qui a les trois peut faire fuir les premières. Pour Supabase, un seul projet et la lecture seule : `https://mcp.supabase.com/mcp?project_ref=<ref>&read_only=true`.
7. **Un serveur peut livrer des skills**, et en mode automatique ils se chargent sans invite. Une règle `ask` sur `Skill(mcp__<serveur>__*)` te les fait confirmer un par un, quel que soit le mode (Claude Code 2.1.331 ou plus récent).
8. **Aucune valeur secrète dans un `.mcp.json` versionné** ([MF-006](regles.md#mf-006--les-secrets-restent-hors-de-portée)) : une référence `${NOM}` à une variable d'environnement, jamais la valeur. `/flow controler` le vérifie, et signale aussi un serveur archivé (point 2).

## Au quotidien

`/diff` avant d'accepter, `/review` et `/security-review` avant de fusionner, `@chemin/fichier` pour désigner exactement ce qui compte, `!commande` pour lancer une commande toi-même dans la conversation, `/doctor` quand Claude Code lui-même se comporte mal.
