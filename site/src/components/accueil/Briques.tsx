import Link from "next/link";
import type { ReactNode } from "react";

/**
 * « Ce que Maedow Flow réunit », en grille de cartes à visuels, à la manière
 * des bentos des références. Les cartes à aperçu montrent une pièce réelle (les
 * skills du moteur, les codes des règles, un extrait de DESIGN.md, un prompt) ;
 * les autres restent textuelles, et chacune mène à sa page du corpus. Sur trois
 * colonnes, les largeurs remplissent quatre lignes pleines.
 */

const SKILLS = ["/scope", "/architect", "/develop", "/check", "/test", "/diagnose", "/sync", "/audit", "/document", "/flow"];
const REGLES = Array.from({ length: 18 }, (_, i) => `MF-${String(i + 1).padStart(3, "0")}`);

/** Un extrait de DESIGN.md : chaque couleur nommée par son rôle, la pastille tirée des jetons du site. */
const ROLES = [
  { role: "primary", pastille: "bg-fd-primary" },
  { role: "surface", pastille: "bg-fd-card" },
  { role: "text", pastille: "bg-fd-foreground" },
  { role: "text-muted", pastille: "bg-fd-muted-foreground" },
  { role: "border", pastille: "bg-fd-border" },
];

function Carte({
  nom,
  texte,
  url,
  visuel,
  large = false,
}: {
  nom: string;
  texte: string;
  url: string;
  visuel?: ReactNode;
  large?: boolean | "pleine";
}) {
  return (
    <Link
      href={url}
      data-anime="carte"
      className={`flow-coins group flex min-w-0 flex-col border bg-fd-card transition-colors hover:bg-fd-accent ${
        large === "pleine" ? "md:col-span-3" : large ? "md:col-span-2" : ""
      }`}
    >
      {visuel ? <div className="flow-sombre m-2 mb-0 overflow-hidden rounded-sm p-5">{visuel}</div> : null}
      <div className="flex flex-1 flex-col p-6">
        <h3 className="font-heading text-xl font-medium tracking-tight">{nom}</h3>
        <p className="mt-2 text-sm text-fd-muted-foreground">{texte}</p>
        <span className="mt-auto pt-5 text-sm font-medium text-fd-primary group-hover:underline">Lire la page</span>
      </div>
    </Link>
  );
}

export function Briques() {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Carte
        large
        nom="Le moteur"
        url="/docs/claude-code"
        texte="Les skills qui cadrent, décident, construisent et vérifient. Maedow Flow les ordonne et comble ce qu'ils ne couvrent pas."
        visuel={
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {SKILLS.map((s) => (
              <li
                key={s}
                className={`rounded-sm border px-2 py-2 text-center font-snippet text-xs ${
                  s === "/flow" ? "border-fd-primary text-fd-primary" : "text-fd-muted-foreground"
                }`}
              >
                {s}
              </li>
            ))}
          </ul>
        }
      />
      <Carte
        nom="Les règles"
        url="/docs/regles"
        texte="Dix-neuf règles codées, chacune avec ce qui la fait respecter."
        visuel={
          <ul className="grid grid-cols-3 gap-1.5">
            {REGLES.slice(0, 9).map((r) => (
              <li key={r} className="rounded-sm border px-1.5 py-1 text-center font-snippet text-[11px] text-fd-muted-foreground">
                {r}
              </li>
            ))}
          </ul>
        }
      />
      <Carte nom="Le kit" url="/docs/demarrer" texte="AGENTS.md, garde-fous de l'agent, hooks git, CI GitHub, installés par /flow sans rien écraser." />
      <Carte nom="Les profils" url="/docs/plateformes" texte="Les stacks par défaut pour le web, le mobile et le desktop, avec leur degré de preuve." />
      <Carte nom="Les socles" url="/docs/securite" texte="La sécurité minimale, et ce qu'il faut pour ne pas tomber sous la charge." />
      <Carte
        large
        nom="Le design"
        url="/docs/design"
        texte="La direction visuelle se choisit avant le premier écran, parmi deux ou trois propositions, et s'écrit dans DESIGN.md. La CI refuse ensuite toute couleur du code qui n'en vient pas."
        visuel={
          <div className="grid gap-5 sm:grid-cols-[1fr_auto] sm:items-end">
            <ul className="flex flex-col gap-2 font-snippet text-xs text-fd-muted-foreground">
              <li className="text-fd-foreground">colors:</li>
              {ROLES.map((r) => (
                <li key={r.role} className="flex items-center gap-2.5 pl-4">
                  <span aria-hidden className={`size-3 rounded-sm border border-fd-muted-foreground/50 ${r.pastille}`} />
                  {r.role}
                </li>
              ))}
            </ul>
            <ul className="flex flex-col gap-2 font-snippet text-xs text-fd-muted-foreground">
              <li>lint DESIGN.md : 0 erreur</li>
              <li>couleurs hors palette : 0</li>
            </ul>
          </div>
        }
      />
      <Carte nom="Le cycle" url="/docs/cycle" texte="Cinq phases, une porte vérifiable à la sortie de chacune, et quatre paliers d'exigence." />
      <Carte
        large="pleine"
        nom="Les prompts"
        url="/docs/prompts"
        texte="Les formulations éprouvées pour chaque moment du cycle : planifier, simplifier un plan trop ambitieux, vérifier un constat, corriger seulement ce qui est confirmé."
        visuel={
          <p className="font-snippet text-xs leading-relaxed text-fd-muted-foreground">
            <span className="text-fd-foreground">Corrige uniquement les problèmes confirmés de la relecture.</span>
            <br />
            Ne refonds pas la feature et n&apos;élargis pas son périmètre. Relance les vérifications après les
            corrections et résume exactement ce qui a changé.
          </p>
        }
      />
    </div>
  );
}
