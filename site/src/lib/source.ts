import { createElement } from "react";
import { defineDocs } from "fumadocs-mdx/macro";
import { loader } from "fumadocs-core/source";
import { Nouveau } from "@/components/Nouveau";
import { nouveautesActuelles, urlDePage } from "@/lib/nouveautes";

/**
 * Les pages du site. Elles sont dérivées du corpus par scripts/sync.mjs dans
 * content/docs, qui n'est pas versionné.
 *
 * fumadocs-core, fumadocs-mdx et fumadocs-ui restent épinglés ensemble : ils
 * ont déjà dérivé l'un de l'autre sous des plages de versions, et le loader
 * recevait alors une fonction là où il attendait un tableau.
 */
const docs = defineDocs({
  dir: "content/docs",
});

/** Les pages qui portent une nouveauté récente, marquées dans la barre latérale. */
const PAGES_NOUVELLES = new Set(nouveautesActuelles().map((n) => urlDePage(n.fichier)));

export const source = loader(docs.toFumadocsSource(), {
  baseUrl: "/docs",
  plugins: [
    {
      transformPageTree: {
        file(noeud) {
          if (!PAGES_NOUVELLES.has(noeud.url)) return noeud;
          return {
            ...noeud,
            name: createElement("span", { className: "inline-flex items-center gap-2" }, noeud.name, createElement(Nouveau)),
          };
        },
      },
    },
  ],
});

/** Le fichier du corpus d'où vient une page, pour son lien vers le Markdown brut. */
export function fichierDuCorpus(slug: string[] | undefined): string {
  return slug?.length ? `${slug.join("/")}.md` : "manifeste.md";
}
