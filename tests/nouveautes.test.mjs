/**
 * Les nouveautés que le site marque : chacune désigne une section réelle du
 * corpus, à une date qui n'est pas à venir. Le contrôle vit dans
 * site/scripts/nouveautes.mjs, et scripts/sync.mjs refuse de publier sans lui.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { erreursDesNouveautes } from "../site/scripts/nouveautes.mjs";

const CORPUS = new URL("../corpus/", import.meta.url);
const PAGES = new Map(readdirSync(CORPUS).filter((f) => f.endsWith(".md")).map((f) => [f, readFileSync(new URL(f, CORPUS), "utf8")]));
const NOUVEAUTES = JSON.parse(readFileSync(new URL("../site/src/lib/nouveautes.json", import.meta.url), "utf8"));

test("chaque nouveauté marquée sur le site désigne une section qui existe", () => {
  assert.ok(NOUVEAUTES.length > 0);
  assert.deepEqual(erreursDesNouveautes(NOUVEAUTES, PAGES), []);
});

test("une nouveauté sur une section renommée, une page absente ou une date à venir est refusée", () => {
  const pages = new Map([["demarrer.md", "# Démarrer\n\n## Suivre le kit\r\n\nTexte.\n"]]);
  const maintenant = Date.parse("2026-12-16");

  assert.deepEqual(erreursDesNouveautes([{ date: "2026-12-16", fichier: "demarrer.md", section: "Suivre le kit" }], pages, maintenant), []);
  assert.match(erreursDesNouveautes([{ date: "2026-12-16", fichier: "demarrer.md", section: "Suivre le kit à jour" }], pages, maintenant)[0], /section introuvable/);
  assert.match(erreursDesNouveautes([{ date: "2026-12-16", fichier: "cycle.md", section: "Suivre le kit" }], pages, maintenant)[0], /page absente/);
  assert.match(erreursDesNouveautes([{ date: "2026-12-17", fichier: "demarrer.md", section: "Suivre le kit" }], pages, maintenant)[0], /date invalide ou à venir/);
  assert.match(erreursDesNouveautes([{ date: "16/12/2026", fichier: "demarrer.md", section: "Suivre le kit" }], pages, maintenant)[0], /date invalide/);
  // Un titre de page (niveau 1) n'est pas une section.
  assert.match(erreursDesNouveautes([{ date: "2026-12-16", fichier: "demarrer.md", section: "Démarrer" }], pages, maintenant)[0], /section introuvable/);
});
