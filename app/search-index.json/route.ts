import { getBreadcrumbs, getFlatPages, getPageSource } from "@/lib/content";
import { renderMarkdown } from "@/lib/markdown";
import type { SearchDoc } from "@/components/Search";

export const dynamic = "force-static";

// Índice de busca gerado no build e servido como arquivo estático.
export async function GET() {
  const docs: SearchDoc[] = [];
  for (const node of getFlatPages()) {
    const source = getPageSource(node.slug);
    if (!source) continue;
    const { toc, text } = await renderMarkdown(source.content);
    docs.push({
      title: node.title,
      description: node.description ?? "",
      href: node.href,
      section: getBreadcrumbs(node.slug)
        .slice(0, -1)
        .map((c) => c.short ?? c.title)
        .join(" › ") || "Seção",
      headings: toc.map(({ id, text }) => ({ id, text })),
      text,
    });
  }
  return Response.json(docs);
}
