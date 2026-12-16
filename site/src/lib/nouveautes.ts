import type { ReactNode } from "react";
import { isValidElement } from "react";
import liste from "./nouveautes.json";

/**
 * Les nouveautés que le site marque : une section du corpus, et la date de sa
 * mise en production. Un marqueur s'éteint de lui-même au bout de
 * DUREE_JOURS ; il se calcule au build, et part donc au premier déploiement
 * qui suit. scripts/sync.mjs refuse une entrée dont la section n'existe pas.
 *
 * La plus récente qui porte une `annonce` s'affiche en haut de l'accueil.
 */
export const DUREE_JOURS = 30;

export type Nouveaute = { date: string; fichier: string; section: string; annonce?: string };

export function nouveautesActuelles(maintenant: Date = new Date()): Nouveaute[] {
  const limite = maintenant.getTime() - DUREE_JOURS * 86_400_000;
  return (liste as Nouveaute[])
    .filter((n) => Date.parse(n.date) > limite)
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** L'adresse de la page qui porte une nouveauté : le manifeste est l'index de /docs. */
export function urlDePage(fichier: string): string {
  return fichier === "manifeste.md" ? "/docs" : `/docs/${fichier.replace(/\.md$/, "")}`;
}

/** L'ancre d'une section, comme Fumadocs la calcule pour ses titres (minuscules, ponctuation retirée, espaces en tirets). */
export function ancreDe(section: string): string {
  return section
    .toLowerCase()
    .replace(/[\u2019']/g, "")
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s/g, "-");
}

/** Le texte d'un titre, tel qu'on le compare à la section notée : apostrophes et espaces normalisées. */
export function texteDe(noeud: ReactNode): string {
  const brut = (n: ReactNode): string => {
    if (typeof n === "string" || typeof n === "number") return String(n);
    if (Array.isArray(n)) return n.map(brut).join("");
    if (isValidElement<{ children?: ReactNode }>(n)) return brut(n.props.children);
    return "";
  };
  return brut(noeud).replace(/[’ʼ]/g, "'").replace(/\s+/g, " ").trim();
}
