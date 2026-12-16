---
# Le DESIGN.md du site de Maedow Flow, au format de Google Labs (0.5.0).
# Tiré de ce que le site livrait au 16/12/2026 (src/app/theme-flow.css,
# src/app/globals.css, src/lib/animation.ts, conventions de AGENTS.md) :
# il consigne la direction, il ne la change pas.
# Contrôles : npx @google/design.md@0.5.0 lint DESIGN.md, puis
# node ../.github/scripts/design.mjs --racine . (aucune couleur du code hors de cette palette).
version: alpha
name: Site de Maedow Flow
description: Une documentation technique sombre et précise, un seul vert électrique pour la marque, la page d'accueil assumée comme un écran de console.
colors:
  # La marque et les familles de signal, nommées par leur rôle.
  primary: "#00F58A"
  on-primary: "#060908"
  primary-deep: "#0B5D3B"
  warning: "#FFD700"
  info: "#00FFFF"
  error: "#FF4D6D"
  light:
    background: "#F3F8F5"
    surface: "#FFFFFF"
    surface-muted: "#E5EFE9"
    surface-accent: "#E8F3EC"
    text: "#060908"
    text-muted: "#557163"
    border: "#D5E3DA"
    primary: "#007B45"
    on-primary: "#F3F8F5"
    info: "#007D7D"
    warning: "#836E00"
    error: "#CA0024"
  dark:
    background: "#060908"
    surface: "#0B1110"
    surface-raised: "#101815"
    text: "#F3F8F5"
    text-muted: "#9DB5A9"
    border: "#1A2620"
  # Les bandes `flow-releve` de l'accueil : un cran plus clair que le fond.
  band:
    background: "#0D1712"
    surface: "#122019"
    surface-hover: "#17271F"
    border: "#22342B"
  # La cellule lumineuse des pixels de l'accueil, son seul emploi.
  pixel:
    highlight: "#D9FFEC"
    edge: "#C9FFE3"
    shade: "#03140C"
typography:
  # Les quatre familles de Maedow Arch : voir « Écarts assumés ».
  display:
    fontFamily: Space Grotesk
    fontSize: 4.75rem
    fontWeight: 500
    lineHeight: 1.02
    letterSpacing: -0.035em
  title:
    fontFamily: Space Grotesk
    fontSize: 3rem
    fontWeight: 500
    lineHeight: 1
    letterSpacing: -0.03em
  body:
    fontFamily: Google Sans Flex
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.75
  caption:
    fontFamily: Google Sans Flex
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.4
  action:
    fontFamily: Google Sans Flex
    fontSize: 0.875rem
    fontWeight: 600
    lineHeight: 1.43
  label:
    fontFamily: Google Sans Flex
    fontSize: 0.75rem
    fontWeight: 600
    lineHeight: 1.33
  code:
    fontFamily: Google Sans Code
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.9
  terminal:
    fontFamily: Geist Mono
    fontWeight: 400
    lineHeight: 1.9
spacing:
  # L'échelle de Tailwind, au pas de 4.
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  section: 80px
rounded:
  tag: 3px
  badge: 6px
  panel: 8px
  frame: 16px
  full: 9999px
motion:
  # Les valeurs de src/lib/animation.ts, et la transition de couleur de Tailwind.
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.4, 0, 0.2, 1)
  fragment-enter:
    duration: 500ms
    delay: 0ms
    timingFunction: cubic-bezier(0.215, 0.61, 0.355, 1)
  block-enter:
    duration: 700ms
    delay: 0ms
    timingFunction: cubic-bezier(0.215, 0.61, 0.355, 1)
  count-up:
    duration: 1600ms
    delay: 0ms
    timingFunction: cubic-bezier(0.25, 0.46, 0.45, 0.94)
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.action}"
    rounded: "{rounded.tag}"
    padding: 12px
    height: 36px
  button-primary-light:
    backgroundColor: "{colors.light.primary}"
    textColor: "{colors.light.on-primary}"
    typography: "{typography.action}"
    rounded: "{rounded.tag}"
    padding: 12px
    height: 36px
  card-light:
    backgroundColor: "{colors.light.surface}"
    textColor: "{colors.light.text}"
    rounded: "{rounded.panel}"
    padding: 16px
  card-dark:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.text}"
    rounded: "{rounded.panel}"
    padding: 16px
  card-band:
    backgroundColor: "{colors.band.surface}"
    textColor: "{colors.dark.text-muted}"
    rounded: "{rounded.panel}"
    padding: 24px
  marker-new:
    backgroundColor: "{colors.dark.background}"
    textColor: "{colors.primary}"
    typography: "{typography.label}"
    rounded: "{rounded.tag}"
    padding: 6px
---

# Site de Maedow Flow

## Overview

Le site publie un workflow pour des développeurs qui travaillent avec un agent. Il doit donner le sentiment d'un outil précis et sûr de lui, pas d'une brochure. La documentation est faite pour être lue longtemps ; l'accueil, pour faire comprendre en une minute ce que le workflow change.

- **Les mots du brief** : précis, technique, nocturne, une seule couleur qui agit.
- **Ne doit pas ressembler à** : un kit SaaS clair aux dégradés pastel, une page de framework générique.
- **Références retenues** : AgentFlow et Mazima pour l'accueil (sombre de bout en bout, un accent unique, des étiquettes de section) ; Maedow Arch pour le système (fontes, structure des couleurs, vocabulaire d'animation), transposé en verts.

Deux des looks par défaut du design généré par IA sont assumés, et c'est une décision du propriétaire du 15/12/2026 : le fond presque noir avec un seul accent vif, et l'étiquette en capitales au-dessus de chaque titre de section (`SectionBadge`). Ils ont été choisis contre les références, pas reçus par défaut.

## Colors

- **`primary`**, le vert électrique, est la marque et l'action sur fond sombre (13,02:1 sur le fond). Sur fond clair il ne fait que 1,36:1 : il n'y sert qu'en aplat, et le texte comme les boutons passent au vert encre (`light.primary`, 4,99:1 sur le fond clair, 4,56:1 sur `light.surface-muted`).
- **`primary-deep`**, la forêt, ne porte jamais de texte sur fond sombre (2,38:1) : la trame de points et l'encart « idée » en clair.
- **Les signaux** ne sont pas verts, exprès : un avertissement (`warning`), une information (`info`) ou une erreur (`error`) doivent se distinguer de la marque d'un coup d'œil. Chacun a sa dérivée claire, la nuance la plus claire qui passe AA sur la surface la plus défavorable où elle s'affiche.
- **Les surfaces sombres** montent par paliers (`dark.background`, `dark.surface`, `dark.surface-raised`) ; les bandes de l'accueil (`band`) relèvent le ton d'un cran, et chaque texte y garde sa mesure (givre 16,13:1, brume 7,93:1, vert 11,90:1 sur leurs cartes).
- **Le thème clair** a pour fond le givre, pas un blanc pur : les cartes s'en détachent en blanc.

Chaque valeur de texte porte sa mesure de contraste dans `src/app/theme-flow.css`. Une couleur de texte ajoutée y entre avec la sienne, et passe AA sur la surface la plus défavorable où elle s'affiche.

## Typography

- **Space Grotesk** pour les titres (`display`, `title`), en graisse 500 et resserrée (de 2 % dans la documentation, de 3 à 3,5 % sur l'accueil) : elle respire beaucoup aux grandes tailles. Le titre de l'accueil suit la largeur de l'écran (`clamp`) entre 2,6 et 4,75 rem, les titres de section de 2,25 à 3 rem.
- **Google Sans Flex** pour le texte (`body`, `caption`, `action`, `label`).
- **Google Sans Code** pour le code des pages, **Geist Mono** pour le seul bloc terminal de l'accueil.

Les fontes sont auto-hébergées par `next/font` au build : aucune requête vers un domaine tiers. La documentation suit la taille de texte du navigateur (tailles en `rem`).

## Layout

- L'échelle d'espacement de Tailwind, au pas de 4. Une section de l'accueil respire de 80 px en hauteur sur grand écran.
- Le texte de la documentation garde la largeur utile de Fumadocs ; l'accueil plafonne son contenu à `max-w-6xl`.
- Points de rupture : ceux de Tailwind, `sm` (640 px) et `md` (768 px) pour l'essentiel, `lg` (1024 px) pour les grilles de l'accueil. Lisible dès 320 px de large.

## Elevation & Depth

Pas d'ombre portée : la profondeur se lit par les surfaces et les bordures. Deux exceptions, qui sont des lueurs et non des ombres : le halo vert de la cellule lumineuse des pixels, et l'impulsion d'une bulle de la séance de l'accueil quand elle reçoit un message.

## Shapes

- `tag` (3 px) : les boutons d'action, le marqueur « Nouveau », l'annonce de l'accueil.
- `badge` (6 px) : les étiquettes de section (`SectionBadge`).
- `panel` (8 px) : les cartes et les blocs de code.
- `frame` (16 px) : le cadre du contenu de la documentation, à partir de 768 px.
- `full` : les pastilles et les points de la trame.

## Motion & Micro-interaction

Tout le vocabulaire vit dans `src/lib/animation.ts`, et nulle part ailleurs. Trois règles :

- **L'animation dit quelque chose.** Les phases du cycle se révèlent dans l'ordre parce que le cycle avance ; les chiffres comptent parce qu'ils ont été dénombrés.
- **Rien ne rejoue** : tout est en `once`.
- **Rien ne dépend de l'animation pour être lu** : les entrées se font en `from`, l'état de repos du document est l'état final, et la page est entière sans JavaScript.

Une animation se déclare par un rôle (`data-anime`, `data-hero`, `data-seance`), jamais par des valeurs locales. Tout est sous `prefers-reduced-motion: no-preference` : quand le système demande moins d'animation, rien ne bouge et tout est là. Un changement d'état (survol, focus) passe en `state-change`.

## Voice & Content Strategy

- Le corpus tutoie le lecteur ; l'interface du site aussi.
- Des phrases courtes, au présent, qui disent ce qui est vrai. Une accroche ne paraphrase jamais le brief : elle nomme la tension que le workflow résout.
- Jamais de tiret cadratin pour accoler une incise : deux-points, virgule, parenthèses ou deux phrases.
- Une page qui manque ou une erreur dit ce qui s'est passé et où aller.

## Components

Les composants de Fumadocs sont repris avant d'en inventer : barre latérale, table des matières, recherche, encarts, blocs de code. L'accueil a ses pièces propres (`src/components/accueil/`) : la conversation de l'ouverture, les dalles de verre, les phases et leurs aperçus, les briques, les pixels. Le marqueur « Nouveau » (`marker-new`) se pose à côté d'un titre ou d'une entrée de la barre latérale, dans la couleur des liens.

## Do's and Don'ts

- **À faire** : un seul accent qui agit par écran ; les tokens de `src/app/theme-flow.css`, jamais une couleur en clair dans un composant ; une mesure de contraste pour chaque couleur de texte ajoutée ; un rôle d'animation plutôt que des valeurs locales.
- **À éviter** : une seconde couleur d'accent ; une ombre portée ; une animation qui rejoue ou qui cache le contenu tant qu'elle n'a pas joué ; un effet au survol de chaque carte.
- **Écarts assumés** :
  - **Quatre familles de fontes** au lieu de deux : celles de Maedow Arch, dont le site reprend le système ; deux d'entre elles ne servent qu'au code.
  - **Un interligne de 175 %** pour le texte de la documentation, au-dessus du repère de 120 à 145 % : celui de Fumadocs, pour une lecture longue sur écran.
  - **Cinq rayons** au lieu de deux ou trois : chaque famille d'éléments garde le sien.
  - **L'accueil reste sombre quel que soit le thème** : `flow-sombre` enveloppe la page ; le bouton de thème vit dans la documentation.
  - **Les deux looks par défaut** décrits dans l'Overview.
