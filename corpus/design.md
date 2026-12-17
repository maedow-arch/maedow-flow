# Design

Le design se décide comme l'architecture : par écrit, avant de construire, et c'est l'humain qui tranche. Un agent à qui personne n'a donné de direction visuelle en invente une à chaque écran, et le résultat se reconnaît au premier coup d'œil : couleurs par défaut, cartes partout, trois polices, un écran qui ne ressemble pas au précédent.

Cette page dit comment fixer la direction d'un projet, où l'écrire, et quels repères chiffrés tiennent la qualité ensuite.

## Quand elle s'applique

| Palier | Ce qui est demandé |
| :--- | :--- |
| `Prototype` | rien d'obligatoire ; une démo jetable n'a pas besoin de direction |
| `Alpha` et au-delà | l'étape Direction avant le premier écran, et un `DESIGN.md` à la racine ([MF-018](regles.md#mf-018--le-design-se-décide-avant-lécran)) |

Un projet sans interface (une API, une bibliothèque, un outil en ligne de commande) n'est pas concerné. Un prototype qui passe en `Alpha` fait l'étape Direction à ce moment-là, avant d'ajouter un écran.

Au `Prototype`, `/develop` peut écrire lui-même un `DESIGN.md` provisoire, pour que les écrans de la démo restent cohérents entre eux. Sa `description` commence par « Provisoire » : il ne vaut pas direction, et l'étape Direction le remplace au passage en `Alpha`.

### Un projet qui a déjà des écrans

Son `DESIGN.md` part de ce qui est livré, dans un lot à part : les couleurs, polices et espacements réellement employés, regroupés par rôle, puis l'humain tranche ce qu'il garde. Dès que le fichier existe, la CI contrôle les couleurs de tout le code ([plus bas](#le-contrôle-des-couleurs)) : `node .github/scripts/design.mjs` liste les écarts avant la pull request. Chacun se résout dans ce même lot, en employant un token, en ajoutant la couleur à la palette si elle a un vrai rôle, ou en `design-exception` motivée. Une refonte visuelle, elle, reprend l'étape Direction entière.

## L'étape Direction

Elle se joue dans la phase [Fonder](cycle.md#phase-1--fonder), une fois la stack décidée et avant le premier écran. Elle se rejoue pour une refonte, jamais au détour d'une feature.

C'est un travail à deux. Laissé seul, l'agent propose son propre goût et retombe sur les [looks par défaut](#les-looks-par-défaut) ; seul, l'humain n'a pas les références sous la main. Avec Claude Code, `/direction` mène l'étape avec toi, du brief au `DESIGN.md`. Il commence par les sources : il regarde lesquelles sont branchées (Mobbin, Refero, Inspo), te propose de brancher celles qui manquent et te donne la commande de leur éditeur ; il ne cherche sur le web que si tu le choisis, en dernier recours. Une source branchée n'est comptée qu'après une recherche d'essai : ses outils peuvent être là alors que ton compte refuse les recherches. Les références trouvées, il te les montre sur une page qu'il ouvre dans ton navigateur, avant de te demander de trier : les images que renvoient les sources n'arrivent qu'à l'agent. Il ne choisit jamais à ta place. Ce que vous tranchez s'écrit au fur et à mesure dans `docs/design/direction.md` : on reprend après le redémarrage qu'exige souvent un serveur MCP (`/direction resume`), et la trace de ce qui a été écarté reste.

1. **Le brief.** Pour qui, sur quelle plateforme, quel sentiment l'application doit laisser. Trois à cinq mots qui la décrivent, et une liste « ne doit pas ressembler à ». La seconde liste compte autant que la première : elle écarte d'avance les directions génériques.
2. **Les références.** Une recherche d'abord, une création ensuite. Cinq écrans ou parcours réels, déjà livrés par des produits qui résolvent le même problème, pour la structure. Des visuels d'ambiance, si utile, pour l'humeur. Chaque référence est gardée avec une phrase qui dit ce qu'on lui prend.
3. **Les directions.** Deux ou trois, pas une seule : avec une seule proposition, on valide par défaut au lieu de choisir. Chacune commence par un plan court : quatre à six couleurs nommées par leur rôle, les polices et ce qu'elles portent, un croquis de la mise en page, deux ou trois principes. Le plan se relit contre [les looks par défaut](#les-looks-par-défaut) avant tout écran, et la direction dit ceux qu'elle évite et ceux qu'elle assume. Elle est ensuite montrée sur les deux écrans clés du produit, avec une ligne qui dit le raisonnement. Les directions se comparent sur une seule page par écran, en pleine taille, d'une touche à l'autre ; chacune dit quand elle l'emporte et ce qu'elle coûte, sans favori.
4. **Le choix, puis les allers-retours.** L'humain choisit une direction, ou en combine deux en disant ce qu'il prend à chacune. L'agent ne choisit pas à sa place. La direction retenue s'affine ensuite par tours, sur les deux mêmes écrans, jusqu'à ce que l'humain dise que c'est elle. Chaque correction devient une règle, avec les mots de l'humain et sa raison : une raison que l'agent déduit se marque comme telle et se fait confirmer, elle ne s'invente pas.
5. **Le `DESIGN.md`.** La direction retenue s'écrit à la racine du projet, avec les règles apprises pendant les tours, puis passe le contrôle du format (plus bas). Elle se montre ensuite en planche avant d'être validée : chaque couleur avec son contraste mesuré, les composants dans leurs états côte à côte, un écran refait avec les seuls tokens. Les écrans validés restent la référence : `/develop` et `/check design` comparent côte à côte chaque écran construit à sa version validée.

**Porte** : un `DESIGN.md` validé par l'humain, sans erreur au contrôle du format. Aucun écran ne se construit avant, comme aucun code structurant ne s'écrit sans spec ([MF-001](regles.md#mf-001--décider-avant-de-construire)).

### Structure prise du livré, humeur prise de ce qui donne envie

Les sources de références ne se valent pas, et la distinction protège l'ergonomie.

| Source | Ce qu'elle montre | Sert à |
| :--- | :--- | :--- |
| [Mobbin](https://mobbin.com) | des écrans et des parcours d'applications réellement livrées, web et mobile | la structure d'un écran, l'enchaînement d'un parcours, comparer plusieurs produits sur une décision |
| [Refero](https://refero.design) | des écrans et des parcours réels, et des styles complets (typographie, couleurs, espacements, règles) | la structure, et un point de départ de style exportable en `DESIGN.md` |
| [Inspo](https://inspomcp.dev) | plus de 800 sites livrés et 2 300 écrans, avec pour chaque site un `DESIGN.md` déjà extrait (palette, typographie, espacements) | la structure, et un point de départ de style au format de `DESIGN.md` |
| Dribbble, galeries de modèles (Framer…) | des visuels isolés, souvent jamais livrés | l'humeur, l'illustration, l'animation, une identité ; jamais la structure d'un écran |

Mobbin et Refero se branchent à l'agent par MCP, sur abonnement payant ; Inspo aussi, gratuitement, sans compte et en lecture seule. Ils marchent mieux sur une cible précise (un écran, un parcours, une section) que sur « une application entière ». Leurs captures montrent des sites tiers : ce sont des références, jamais des ressources à livrer. Sans eux, des captures d'écran déposées dans la conversation font le même travail, plus lentement. Comme tout ce qui entre dans l'agent, un serveur se lit avant d'être branché ([MF-019](regles.md#mf-019--ce-qui-entre-dans-lagent-se-lit-dabord)).

### Les looks par défaut

Laissé libre, le design que produit un agent se regroupe aujourd'hui autour de cinq looks, qui reviennent quel que soit le sujet. Le skill [Frontend Design](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/frontend-design) d'Anthropic les nomme (version 1.1.1, licence Apache 2.0) ; les voici reformulés :

1. **Crème et terre cuite** : un fond crème chaud (vers `#F4F1EA`), des titres en sérif très contrastés, un accent terre cuite (vers `#D97757`). C'est l'accent de Claude lui-même : sur le produit d'un client, il trahit l'outil.
2. **Presque noir, un seul accent vif** : un vert acide ou un vermillon sur un fond presque noir.
3. **Le quotidien** : des filets fins, aucun arrondi, des colonnes serrées comme dans un journal.
4. **Le kit SaaS** : le contenu découpé en cartes identiques, le même arrondi partout quelle que soit la hiérarchie, la même ombre grise douce sous chaque carte, des dégradés en décor.
5. **L'habillage de gabarit** : une étiquette en capitales espacées au-dessus de chaque titre, des métadonnées jointes par des points médians (« A · B · C »), des libellés bâtis sur un tiret cadratin, un noir teinté (`#0B0B0B`, `#111`) à la place du noir, une police à chasse fixe pour les petites étiquettes, une flèche « → » ajoutée aux liens et aux boutons.

Aucun de ces traits n'est une faute : chacun convient à certains briefs, et quand le brief en demande un, ses mots l'emportent. Ce qui se refuse, c'est de dépenser sur l'un d'eux une liberté que le brief laissait. Un défaut ne se reconnaît pas à son allure, mais à ceci : on l'aurait proposé pour n'importe quel projet voisin.

À l'étape Direction, la liste sert deux fois :

- chaque direction proposée dit quels looks elle évite et lesquels elle assume ;
- un look assumé s'inscrit dans `DESIGN.md`, sous `Do's and Don'ts`, avec sa raison : l'agent suivant le lit comme un choix, et non comme une habitude à prolonger.

## `DESIGN.md`

Le fichier qui garde la direction, à la racine du projet, lu par tous les agents comme `AGENTS.md`. Sans lui, chaque session réinvente le style ; avec lui, l'agent relit ses décisions au lieu de les reprendre.

Il suit le format [DESIGN.md de Google Labs](https://github.com/google-labs-code/design.md) : des **tokens** en en-tête YAML, qui font foi, puis de la **prose** qui dit pourquoi ces valeurs existent et comment les appliquer. Le format est encore en version `alpha` ; il a été retenu parce qu'il se contrôle par un outil, s'exporte en Tailwind et en tokens W3C, et que des sources de styles le produisent déjà.

Le modèle se récupère ainsi :

```bash
curl -fsSL https://maedow-flow.vercel.app/templates/DESIGN.md -o DESIGN.md
```

Il ne fait pas partie du kit que pose `/flow installer`, parce qu'un `Prototype` n'en a pas besoin et qu'un modèle vide posé d'office passerait pour une décision.

### Ce qu'il contient

Les sections suivent l'ordre du format, et gardent leurs titres anglais : l'outil de contrôle les lit.

| Section | Ce qu'on y décide |
| :--- | :--- |
| `Overview` | la direction en quelques lignes : les mots du brief, la liste « ne doit pas ressembler à », les références retenues |
| `Colors` | chaque couleur nommée par son **rôle** (fond, surface, texte, texte secondaire, bordure, action, succès, erreur), jamais par sa teinte ; avec un mode sombre, les rôles qui changent selon le mode passent dans deux groupes, `light` et `dark` (`colors.dark.background`), comme le format le recommande |
| `Typography` | deux familles de police au plus, et une échelle nommée (titre, corps, légende) |
| `Layout` | les espacements, tous multiples de 4, et la largeur utile du texte |
| `Elevation & Depth` | une seule ombre, ou aucune ; la profondeur se fait d'abord par la couleur des surfaces |
| `Shapes` | les rayons d'arrondi, deux ou trois valeurs |
| `Motion & Micro-interaction` | des tokens nommés par ce qu'ils animent (`state-change`, `surface-enter`, `surface-exit`), chacun avec sa durée et sa courbe, et ce qui se passe quand le système demande moins d'animation |
| `Voice & Content Strategy` | le ton des textes d'interface : vouvoiement ou tutoiement, longueur, ce qu'on ne dit jamais |
| `Components` | les composants clés, construits à partir des tokens |
| `Do's and Don'ts` | ce qui est permis, ce qui est exclu, et chaque écart assumé aux conventions de la plateforme, avec sa raison |

### Le contrôle du format

```bash
npx --yes @google/design.md@0.5.0 lint DESIGN.md
```

Il signale les références de tokens cassées, les sections dans le désordre et les contrastes insuffisants entre le texte et le fond des composants. La version est celle que fige la CI du kit. Sous Windows, la forme `npx --yes -p @google/design.md@0.5.0 designmd lint DESIGN.md` évite que le système ouvre le fichier au lieu de lancer l'outil.

Dans un token de mouvement, `timingFunction` n'accepte que `linear`, les mots `ease…`, `steps()` et `cubic-bezier()`. Une courbe à points, comme un ressort écrit `linear(0, 0.57 7.6%, …)`, est refusée : elle s'écrit dans l'en-tête avec le `cubic-bezier()` le plus proche, et la courbe exacte se donne dans la prose de `Motion`.

### Le contrôle des couleurs

Le kit pose `.github/scripts/design.mjs`, qui lit les sources du projet et refuse toute couleur que `DESIGN.md` ne déclare pas :

```bash
node .github/scripts/design.mjs
```

| Refusé | Pourquoi |
| :--- | :--- |
| une couleur littérale (`#e10600`, `rgb()`, `hsl()`, `oklch()`…) absente de l'en-tête de `DESIGN.md` | elle a été inventée en chemin |
| une classe de la palette par défaut de Tailwind (`bg-blue-500`, `text-gray-600`…) | elle contourne `DESIGN.md` par construction |

Une couleur de la palette écrite en clair passe : le fichier qui déclare les tokens (variables CSS, thème Tailwind) doit bien les écrire une fois. Sa transparence aussi : `rgba(0, 245, 138, 0.2)`, `rgb(0 245 138 / 20%)` ou `#00f58a33` ne sont que `#00f58a` moins opaque. Le script le calcule pour l'hexadécimal, `rgb()` et `hsl()` ; une autre notation (`oklch()`…) s'écrit telle que `DESIGN.md` la déclare. Les dépendances, les fichiers générés et les images (`.svg`, `.png`) ne sont pas lus, ni le dossier de l'étape Direction, `docs/design/` : les aperçus des directions écartées, les références et la planche y montrent des couleurs hors palette par nature, et rien n'en entre dans le produit.

Un cas à part, comme le logo d'un tiers dont les couleurs sont imposées, se déclare sur la ligne ou juste au-dessus, avec sa raison : `design-exception: logo du partenaire, couleurs imposées`. Une exception sans raison est refusée.

Ce contrôle ne voit que les couleurs. Une taille, un espacement ou une durée écrits en dur restent à la revue : un contrôle machine y verrait surtout des faux positifs.

### En CI

Le workflow `ci.yml` du kit enchaîne les deux contrôles dans le job `verify`, dès qu'un `DESIGN.md` existe à la racine : le lint du format (outil épinglé, son format étant encore en version `alpha`), puis les couleurs. Une pull request qui échoue à l'un ne fusionne pas ([MF-004](regles.md#mf-004--fusion-sur-ci-verte-uniquement)). Un projet sans `DESIGN.md` ne voit rien changer.

### Le modifier

Une modification de `DESIGN.md` se traite comme une spec : sur sa propre branche, relue par l'humain, jamais glissée dans le lot d'une feature ([MF-002](regles.md#mf-002--un-lot-une-intention)). Une feature qui a besoin d'une couleur absente la demande ; elle ne l'ajoute pas en passant.

Une refonte ne peut pas ouvrir sa pull request seule : le nouveau `DESIGN.md` rend rouges toutes les anciennes couleurs du code, et le contrôle ne s'affaiblit pas pour la laisser passer. La migration du code reste un lot à part, mais elle se construit sur la direction : sa branche part de celle de la direction, et c'est elle qui ouvre l'unique pull request vers `develop`, une fois `node .github/scripts/design.mjs` vert. Le commit de la direction vient en premier, ceux de la migration ensuite : chacun se relit à part.

## Les repères chiffrés

Ils viennent des normes et des plateformes, pas d'un goût. Un écart se justifie dans `Do's and Don'ts`.

Partout :

| Sujet | Repère | Source |
| :--- | :--- | :--- |
| Contraste du texte | 4,5:1 au moins ; 3:1 pour le gros texte | WCAG 2.2, niveau AA |
| Contraste des éléments d'interface | 3:1 au moins pour une bordure de champ, une icône, un indicateur de focus | WCAG 2.2, niveau AA |
| Corps du texte | 15 à 25 px à l'écran, interligne de 120 à 145 % | Butterick, *Practical Typography* |
| Longueur de ligne | 45 à 90 caractères | Butterick, *Practical Typography* |

Sur le web :

| Sujet | Repère | Source |
| :--- | :--- | :--- |
| Clavier | tout se fait au clavier, dans un ordre de tabulation logique, sans piège dont on ne sort pas | WCAG 2.2, niveau A |
| Focus | tout élément atteignable au clavier montre où est le focus ; ne jamais retirer le contour sans le remplacer | WCAG 2.2, niveau AA |
| Cible | 24 × 24 px CSS au moins ; 44 × 44 px pour un usage tactile, comme sur mobile | WCAG 2.2, niveau AA |
| Largeur | lisible à 320 px CSS de large sans défilement horizontal, chaque point de rupture déclaré dans `DESIGN.md` | WCAG 2.2, niveau AA |
| Zoom | le texte agrandi à 200 % reste lisible, sans contenu coupé | WCAG 2.2, niveau AA |
| Préférences | `prefers-color-scheme` et `prefers-reduced-motion` sont respectés | Media Queries, CSS |

Sur mobile :

| Sujet | Repère | Source |
| :--- | :--- | :--- |
| Zone tactile | 44 × 44 points sur iOS, 48 × 48 dp sur Android | Apple HIG, Material 3 |
| Taille du texte | la taille choisie dans les réglages du système s'applique | Apple HIG, Material 3 |
| Préférences | le mode sombre, la réduction des animations et celle de la transparence sont respectés | Apple HIG, Material 3 |

Pour construire une palette qui tient ces contrastes, une échelle en douze paliers par couleur ([Radix Colors](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale)) range d'avance les usages : fonds, fonds de composants, bordures, aplats, texte.

## Les états d'un écran

Un écran a plus d'un état, et ceux qu'on oublie sont ceux que l'utilisateur rencontre au pire moment. Chaque feature qui ajoute un écran écrit ses états dans ses critères d'acceptation, et `/check verify` les constate comme les autres ([MF-010](regles.md#mf-010--fini-veut-dire-prouvé)).

| État | Ce qu'il doit faire |
| :--- | :--- |
| Vide | dire pourquoi c'est vide et proposer l'action qui le remplit |
| Chargement | garder la forme de l'écran (squelette plutôt que roue seule), et dire ce qui se passe quand l'attente dure |
| Erreur | dire ce qui s'est passé, pourquoi si on le sait, et quoi faire ensuite ; ne jamais perdre ce que l'utilisateur a saisi |
| Hors ligne | dire ce qui reste possible ; se vérifie en mode avion sur mobile, avec le réseau coupé dans les outils de développement du navigateur sur le web |

Deux principes tirés de la psychologie de la perception servent de garde-fou à chaque écran : **une attente occupée paraît plus courte qu'une attente vide**, et **plus il y a de choix, plus la décision est lente** (loi de Hick). Un écran montre ce qui sert maintenant, le reste attend son tour.

## Construire avec la direction

Les skills de design et d'interface lisent `DESIGN.md` avant d'écrire un écran, et ne sortent pas de ses tokens : aucune couleur, taille ou durée écrite en dur dans le code. Quand la plateforme a un composant ou un geste pour un besoin, on le reprend plutôt que d'en inventer un : l'utilisateur prédit ce qu'il connaît.

- **Sur le web**, un lien est un `<a>` et une action un `<button>` ; le bouton retour du navigateur ramène où l'on était, et l'adresse garde l'état qu'on voudrait partager (filtre, onglet, page) ; un survol n'est jamais le seul chemin vers une information ou une action, puisqu'un écran tactile n'en a pas.
- **Sur mobile**, le retour, les onglets, l'appui long et la feuille modale de la plateforme passent avant tout composant maison.

**Le mouvement se justifie.** Avant d'animer, une question : l'animation montre-t-elle ce qui vient de changer ? Un mouvement qui répond à un geste (ouvrir, déplier, confirmer) aide à suivre. Une entrée animée sur chaque section ou un effet au survol de chaque carte n'aide personne : c'est un look par défaut de plus. Un seul moment orchestré vaut mieux que des effets partout, rien n'anime une action qu'on répète des dizaines de fois par jour, et la réduction des animations que demande le système est respectée. Les durées et les courbes retenues vivent dans `DESIGN.md`, sous `Motion & Micro-interaction`.

Les skills de design se choisissent comme les serveurs MCP, quand le projet les réclame ([Claude Code](claude-code.md)). Aucun n'est imposé ; un skill qui contredit `DESIGN.md` a tort.

## Relire un changement

Avant la pull request d'une feature qui touche une interface, `/check design` relit ce que le changement a fait à l'interface. Il ne relit pas un écran en entier : il répond à une seule question, « ce changement a-t-il abîmé l'interface, ou l'a-t-il laissée inachevée ? ».

- **Il suit le changement jusqu'à ses écrans.** Un composant modifié se relit là où il s'affiche : chez ceux qui l'importent directement, et deux crans plus loin pour un token, une valeur du thème ou un composant partagé, dont une ligne atteint tout le produit. Cinq écrans au plus par fichier, et il dit combien il en a laissé de côté.
- **Il lit aussi les lignes retirées.** Une régression ne se voit pas dans le code d'après : un nom accessible supprimé, un contour de focus retiré, une requête `prefers-reduced-motion` disparue, un token remplacé par une valeur en dur. Un retrait n'est une régression que si rien ne le remplace.
- **Il cherche ce qui manque.** Les états que la feature annonce et ne livre pas (vide, chargement, erreur, hors ligne, largeur étroite), une nouvelle variante oubliée dans un état, un texte hors du catalogue de traduction.
- **Il juge sur preuve, pas au goût.** Les règles sont celles de `DESIGN.md`, puis les repères chiffrés de cette page. Un écart que `Do's and Don'ts` assume n'est pas un constat, et chaque constat cite sa ligne de code.

Chaque constat porte un statut : introduit par le changement, régression, ou préexistant. Seuls les deux premiers comptent pour le verdict. Le préexistant se signale, trois au plus, sans bloquer : toucher un vieux fichier ne doit pas transformer la revue en audit. Un constat grave (un contrôle sans nom accessible, un contraste qui échoue, une erreur sans issue, `DESIGN.md` absent à partir du palier `Alpha`…) bloque la fusion ; les autres restent à faire.

La revue ne modifie rien : elle écrit ses constats dans `docs/reviews/`. Elle vérifie ce qui se calcule (le contraste des couleurs à partir des tokens, les espacements, les durées) et laisse « non vérifié » ce qui demande un écran, sauf si tu lui demandes de regarder dans le navigateur. Le code, les tests et la sécurité restent à `/check review` ; le fonctionnement, à `/check verify`.

## Pour apprendre

Pour qui n'est pas designer, dans cet ordre :

1. [Refactoring UI](https://www.refactoringui.com), d'Adam Wathan et Steve Schoger : l'interface pratique, écrite pour des développeurs.
2. [Practical Typography](https://practicaltypography.com/summary-of-key-rules.html), de Matthew Butterick : le résumé des règles clés.
3. [Radix Colors](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale) : comprendre une échelle de couleurs.
4. [Les 10 heuristiques de Nielsen](https://www.nngroup.com/articles/ten-usability-heuristics/) : ce qui rend une interface utilisable.
5. Les règles de la plateforme du projet :
   - **web** : les [Web Interface Guidelines](https://vercel.com/design/guidelines) de Vercel, et la [référence rapide de WCAG 2.2](https://www.w3.org/WAI/WCAG22/quickref/) filtrée sur les niveaux A et AA ;
   - **mobile** : [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/) ou [Material 3](https://m3.material.io), pages Layout, Color et Typography.
