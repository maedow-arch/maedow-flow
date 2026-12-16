import { DocsBody, DocsDescription, DocsPage, DocsTitle } from "fumadocs-ui/layouts/notebook/page";
import defaultMdxComponents from "fumadocs-ui/mdx";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ComponentProps, ComponentType } from "react";
import { Nouveau } from "@/components/Nouveau";
import { nouveautesActuelles, texteDe, urlDePage } from "@/lib/nouveautes";
import { fichierDuCorpus, source } from "@/lib/source";

type PropsTitre = ComponentProps<"h2">;

/** Un titre de section qui porte le marqueur quand sa section est une nouveauté récente. */
function marquer(Titre: ComponentType<PropsTitre>, sections: Set<string>) {
  return function TitreMarque(props: PropsTitre) {
    if (!sections.has(texteDe(props.children))) return <Titre {...props} />;
    return (
      <Titre {...props}>
        {props.children}
        <Nouveau className="ms-1" />
      </Titre>
    );
  };
}

export default async function Page(props: { params: Promise<{ slug?: string[] }> }) {
  const { slug } = await props.params;
  const page = source.getPage(slug);
  if (!page) notFound();

  // Le contenu se charge à l'affichage de la page (fumadocs-mdx 16).
  const { body: MDX, toc } = await page.data.load();
  const sections = new Set(nouveautesActuelles().filter((n) => urlDePage(n.fichier) === page.url).map((n) => n.section));
  const composants = {
    ...defaultMdxComponents,
    h2: marquer(defaultMdxComponents.h2 as ComponentType<PropsTitre>, sections),
    h3: marquer(defaultMdxComponents.h3 as ComponentType<PropsTitre>, sections),
  };

  return (
    <DocsPage toc={toc} full={page.data.full ?? false}>
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription>{page.data.description}</DocsDescription>
      {/* La même page, en Markdown brut : ce qu'un agent lit sans passer par le HTML. */}
      <p className="-mt-4 mb-6 text-sm text-fd-muted-foreground">
        Version texte pour agents :{" "}
        <a className="underline underline-offset-4" href={`/md/${fichierDuCorpus(slug)}`}>
          /md/{fichierDuCorpus(slug)}
        </a>
      </p>
      <DocsBody>
        <MDX components={composants} />
      </DocsBody>
    </DocsPage>
  );
}

export function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata(props: { params: Promise<{ slug?: string[] }> }): Promise<Metadata> {
  const { slug } = await props.params;
  const page = source.getPage(slug);
  if (!page) notFound();

  return {
    title: page.data.title,
    description: page.data.description ?? null,
    alternates: { types: { "text/markdown": `/md/${fichierDuCorpus(slug)}` } },
  };
}
