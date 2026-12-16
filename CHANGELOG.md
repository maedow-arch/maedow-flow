# Journal des changements

Chaque entrée dit ce qui change pour celui qui applique Maedow Flow.

## Non publié

- Les skills du cycle viennent du plugin : `/plugin install maedow-flow@maedow-flow` suffit, et `npx skills add JavaScript-Mastery-Pro/skills` ne fait plus partie de l'installation. Ils sont repris de ce dépôt sous licence MIT, mention conservée, et Maedow Flow les tient désormais à ses règles et à ses tests. `/debug` devient `/diagnose`, parce que Claude Code a déjà un skill intégré `/debug`. Une machine qui a installé l'ancien moteur le retire avec `npx skills remove -g JavaScript-Mastery-Pro/skills` : sinon ses skills gardent les noms courts et ceux du plugin ne répondent plus qu'à `/maedow-flow:develop`. `/flow controler` le signale.
- Le garde juge aussi les commandes qu'un skill lance en se chargeant (une ligne `` !`commande` `` de son `SKILL.md`). Elles lui échappaient : un skill tiers pouvait lancer `git commit --no-verify` sans que rien ne l'arrête. Sur ces commandes, « demander » vaut refus, et un garde en panne laisse passer, comme ailleurs. Il faut Claude Code 2.1.332 ou plus récent. Un projet installé avant n'a pas ce branchement dans son `.claude/settings.json`, que le kit n'écrase pas : `/flow controler` le signale, et le bloc `PreSkillShellCommand` du kit se recopie tel quel.
- Le plugin suit enfin les versions publiées. Son manifeste figeait la version `0.1.0`, si bien que `claude plugin update` gardait chacun sur sa copie de septembre : `/flow installer` posait l'ancien kit. Sans version figée, chaque fusion dans `main` devient une mise à jour ; la page Démarrer donne les deux commandes qui la récupèrent.
- La page Design parle autant au web qu'au mobile. Ses repères chiffrés se lisent en trois tableaux (partout, web, mobile), et le web y gagne le clavier, le focus visible, les cibles de 24 px, la largeur de 320 px, le zoom à 200 % et les préférences `prefers-color-scheme` et `prefers-reduced-motion`. L'état hors ligne se vérifie aussi dans le navigateur, les conventions web (liens, retour, adresse qui garde l'état, rien qu'au survol) rejoignent celles du mobile, et les Web Interface Guidelines de Vercel entrent dans les lectures.
- Démarrer suit le Cycle : un nouveau projet fixe sa direction visuelle avant d'entrer dans la boucle, et un projet existant qui a déjà des écrans écrit son `DESIGN.md` à partir de ce qui est livré, dans un lot à part où se résolvent les couleurs que la CI signale. Le prompt « Poser un design system depuis une référence » devient « Proposer des directions visuelles » : l'agent propose deux ou trois directions, l'humain choisit, puis `DESIGN.md` s'écrit avant tout écran.
- `MF-018` est désormais tenue par la machine pour les couleurs. Dès qu'un projet a un `DESIGN.md`, la CI du kit en contrôle le format, puis refuse toute couleur du code absente de sa palette, ainsi que les classes de la palette par défaut de Tailwind ; un cas à part se déclare avec `design-exception: <raison>`. Tailles, espacements et durées restent à la revue. Un projet installé avant n'a pas l'étape dans son `ci.yml`, que le kit n'écrase pas : `/flow installer` pose le script `.github/scripts/design.mjs`, et `/flow controler` signale l'étape manquante dès que `DESIGN.md` existe.
- Le design entre dans le workflow. Une nouvelle page, Design, décrit l'étape Direction (brief, références réelles, deux ou trois directions, choix humain), le fichier `DESIGN.md` au format Google Labs qui garde la direction, les repères chiffrés (contraste, zones tactiles, typographie) et les états d'un écran à écrire dans les critères d'acceptation. La règle `MF-018` la rend obligatoire à partir du palier `Alpha` pour tout projet qui a une interface, et la phase Fonder gagne une sixième étape. Le modèle `DESIGN.md` se télécharge depuis le site ; `/flow installer` ne le pose pas.
- Aucun serveur MCP n'est imposé : la page Claude Code les présente par besoin, avec des exemples selon la stack du projet, et Context7 devient une recommandation, la documentation officielle faisant aussi l'affaire.
- La page Échelle devient « Tenir la charge », à la même adresse. Elle ajoute les précautions du premier jour (requêtes bornées, délais d'expiration, cache HTTP, limitation de débit, plafonds de dépense) et la préparation d'un pic annoncé (test de charge, limites des abonnements, défense, retour arrière).
- La page Échelle cite sa source, retrouve ses exemples concrets (Nginx, Redis pour les sessions, clé de partition) et distingue le serverless des serveurs à soi : ce qui est déjà fait pour toi, et ce qu'il faut exploiter soi-même dès la première mise en production.
- Le plugin s'installe depuis `maedow-arch/maedow-flow#main`, la version publiée, et non depuis la branche par défaut `develop`.

## 0.1.0 · 2026-09-27

Première version.

- Le cycle en cinq phases, avec une porte vérifiable à la sortie de chacune, et quatre paliers d'exigence repris des skills du moteur.
- Dix-sept règles codées `MF-001` à `MF-017`, chacune avec ce qui la fait respecter.
- Le kit de projet : `AGENTS.md` lisible par les skills, garde Claude Code, hooks git `pre-push` et `commit-msg`, CI GitHub (`verify`, `secrets`), garde du flux, modèle de pull request, Dependabot, ruleset de branches.
- Le skill `/flow` et son script, qui installent sans rien écraser, contrôlent la conformité d'un projet et posent la protection GitHub.
- Les profils web (éprouvé), mobile et desktop (à éprouver).
- Le site, et ses fichiers pour agents : `llms.txt`, `llms-full.txt`, chaque page en Markdown brut, le kit téléchargeable.
- Les règles personnelles, à installer dans `~/.claude/CLAUDE.md`.
