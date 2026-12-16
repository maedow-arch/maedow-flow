import { defineDocs } from "fumadocs-mdx/macro";
import { loader } from "fumadocs-core/source";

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

export const source = loader(docs.toFumadocsSource(), {
  baseUrl: "/docs",
});

/** Le fichier du corpus d'où vient une page, pour son lien vers le Markdown brut. */
export function fichierDuCorpus(slug: string[] | undefined): string {
  return slug?.length ? `${slug.join("/")}.md` : "manifeste.md";
}
