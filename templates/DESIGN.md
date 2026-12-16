---
# Modèle Maedow Flow, au format DESIGN.md de Google Labs.
# Il se remplit à la fin de l'étape Direction, une fois la direction choisie
# par l'humain : https://maedow-flow.vercel.app/docs/design
# Les tokens font foi. Toute valeur ci-dessous est un exemple neutre à remplacer.
# Contrôles : npx @google/design.md@0.5.0 lint DESIGN.md, puis
# node .github/scripts/design.mjs (aucune couleur du code hors de cette palette).
version: alpha
name: <Nom du projet>
description: <La direction en une phrase.>
colors:
  # Chaque couleur porte un rôle, jamais une teinte. `primary` est exigée
  # par le format : c'est la couleur de l'action principale.
  # Avec un mode sombre, les rôles qui changent selon le mode (fond, surface,
  # texte, bordure) passent dans deux groupes, `light:` et `dark:`
  # (`{colors.dark.background}`) ; ceux qui ne changent pas restent ici.
  primary: "#1F5FD1"
  on-primary: "#FFFFFF"
  background: "#FBFBFA"
  surface: "#FFFFFF"
  text: "#1B1B1A"
  text-muted: "#5E5E5A"
  border: "#8C8C87"
  success: "#1E7A43"
  error: "#B3261E"
typography:
  # Deux familles au plus.
  title:
    fontFamily: <Police des titres>
    fontSize: 1.75rem
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: <Police du texte>
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.45
  caption:
    fontFamily: <Police du texte>
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.4
spacing:
  # Des multiples de 4.
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
rounded:
  sm: 6px
  md: 12px
  full: 9999px
motion:
  # Nommés par ce qu'ils animent, jamais par leur vitesse. La réduction des
  # animations demandée par le système se décrit dans la prose.
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: 12px
    height: 44px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: 16px
---

# <Nom du projet>

## Overview

<La direction retenue en trois à cinq lignes : pour qui, quel sentiment l'application laisse.>

- **Les mots du brief** : <trois à cinq mots>.
- **Ne doit pas ressembler à** : <ce qu'on écarte, et pourquoi>.
- **Références retenues** : <chaque référence, avec ce qu'on lui prend>.

## Colors

<Pour chaque rôle, quand l'employer. Le mode sombre, s'il existe : les rôles qui changent selon le mode, groupés sous `light` et `dark` dans l'en-tête, et les contrastes vérifiés dans les deux.>

## Typography

<Les deux familles, pourquoi elles, et où s'emploie chaque niveau de l'échelle. Le corps suit la taille de texte choisie par l'utilisateur dans son système.>

## Layout

<La grille, les marges d'écran, la largeur utile du texte (45 à 90 caractères). Sur le web, les points de rupture et ce qui change à chacun ; lisible dès 320 px de large.>

## Elevation & Depth

<Une seule ombre ou aucune. Comment la hiérarchie se lit : surfaces, bordures, contraste.>

## Shapes

<Où s'emploie chaque rayon.>

## Motion & Micro-interaction

<Ce qui bouge et pourquoi, avec les tokens `motion` de l'en-tête ; ce qui se passe quand le système demande moins d'animation.>

- **Rapide** : <120 ms, ease-out>, pour une réponse à un geste.
- **Standard** : <220 ms, ease-in-out>, pour une transition d'écran ou de panneau.

## Voice & Content Strategy

<Vouvoiement ou tutoiement, longueur des phrases, ce que les messages d'erreur disent toujours (quoi, pourquoi, que faire).>

## Components

<Les composants clés et leurs variantes. Les composants de la plateforme sont repris avant d'en inventer.>

## Do's and Don'ts

- **À faire** : <…>
- **À éviter** : <…>
- **Écarts assumés** : <chaque écart aux conventions de la plateforme, avec sa raison>.
