import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findNode, getAllSlugs, getBreadcrumbs, getPageSource, getPrevNext } from "@/lib/content";
import { renderMarkdown } from "@/lib/markdown";
import { SITE_NAME, absoluteUrl } from "@/lib/site";
import { Article, StudiedButton, Toc } from "@/components/DocParts";

type Props = PageProps<"/[...slug]">;

/** Os segmentos chegam codificados (ex.: acentos); a página e os metadados usam o mesmo slug. */
const slugFrom = (segments: string[]) => segments.map(decodeURIComponent).join("/");

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllSlugs().map((s) => ({ slug: s.split("/") }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const node = findNode(slugFrom((await params).slug));
  if (!node) return {};
  return {
    title: node.title,
    description: node.description,
    alternates: { canonical: absoluteUrl(node.href) },
    // O openGraph da página substitui o do layout por inteiro (não há merge profundo).
    openGraph: {
      type: "article",
      locale: "pt_BR",
      siteName: SITE_NAME,
      title: node.title,
      description: node.description,
      url: absoluteUrl(node.href),
    },
  };
}

export default async function DocPage({ params }: Props) {
  const slug = slugFrom((await params).slug);
  const source = getPageSource(slug);
  const node = findNode(slug);
  if (!source || !node) notFound();

  const { html, toc, text } = await renderMarkdown(source.content);
  const crumbs = getBreadcrumbs(slug);
  const { prev, next } = getPrevNext(slug);
  const minutes = Math.max(1, Math.round(text.split(" ").length / 200));

  return (
    <div className="doc-layout">
      <main className="doc">
        <nav className="breadcrumbs" aria-label="Você está em">
          <ol>
            <li>
              <Link href="/">Início</Link>
            </li>
            {crumbs.map((c, i) => (
              <li key={c.slug}>
                {i === crumbs.length - 1 ? (
                  <span aria-current="page">{c.short ?? c.title}</span>
                ) : (
                  <Link href={c.href}>{c.short ?? c.title}</Link>
                )}
              </li>
            ))}
          </ol>
        </nav>

        <header className="doc-header">
          <h1>{node.title}</h1>
          {node.description && <p className="doc-lead">{node.description}</p>}
          <p className="doc-meta">{minutes} min de leitura</p>
        </header>

        <Article html={html} />

        {node.isSection && node.children.length > 0 && (
          <section className="child-cards" aria-label="Páginas desta seção">
            {node.children.map((c) => (
              <Link key={c.slug} href={c.href} className="card">
                <span className="card-title">{c.title}</span>
                {c.description && <span className="card-desc">{c.description}</span>}
              </Link>
            ))}
          </section>
        )}

        <div className="doc-footer">
          <StudiedButton slug={slug} />
        </div>

        <nav className="prev-next" aria-label="Paginação">
          {prev ? (
            <Link href={prev.href} className="pn pn-prev">
              <span className="pn-label">Anterior</span>
              <span className="pn-title">{prev.short ?? prev.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link href={next.href} className="pn pn-next">
              <span className="pn-label">Próximo</span>
              <span className="pn-title">{next.short ?? next.title}</span>
            </Link>
          )}
        </nav>
      </main>
      <aside className="doc-aside">
        <Toc items={toc} />
      </aside>
    </div>
  );
}
