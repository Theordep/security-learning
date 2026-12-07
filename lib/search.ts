// Busca no conteúdo, feita inteiramente no navegador sobre o índice gerado no build.

export type SearchDoc = {
  title: string;
  description: string;
  href: string;
  section: string;
  headings: { id: string; text: string }[];
  text: string;
};

export type SearchResult = { doc: SearchDoc; score: number; href: string; heading?: string; snippet?: string };

/** Minúsculas e sem acentos: "Autenticação" e "autenticacao" ficam iguais. */
export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

const WEIGHTS = { title: 10, heading: 5, description: 3, text: 1 };

/**
 * Todos os termos precisam aparecer em algum lugar da página. A pontuação soma os pesos
 * de onde cada termo apareceu, então um match no título vem antes de um match só no texto.
 */
export function search(docs: SearchDoc[], query: string, limit = 20): SearchResult[] {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const results: SearchResult[] = [];

  for (const doc of docs) {
    const title = normalize(doc.title);
    const desc = normalize(doc.description);
    // NFC antes de normalizar mantém as posições do texto normalizado iguais às do original.
    const original = doc.text.normalize("NFC");
    const text = normalize(original);
    const heads = doc.headings.map((h) => ({ ...h, n: normalize(h.text) }));

    let score = 0;
    let matchesAll = true;
    for (const t of terms) {
      const inTitle = title.includes(t);
      const inHead = heads.some((h) => h.n.includes(t));
      const inDesc = desc.includes(t);
      const inText = text.includes(t);
      if (!inTitle && !inHead && !inDesc && !inText) {
        matchesAll = false;
        break;
      }
      score +=
        (inTitle ? WEIGHTS.title : 0) +
        (inHead ? WEIGHTS.heading : 0) +
        (inDesc ? WEIGHTS.description : 0) +
        (inText ? WEIGHTS.text : 0);
    }
    if (!matchesAll) continue;

    const heading =
      heads.find((h) => terms.every((t) => h.n.includes(t))) ?? heads.find((h) => h.n.includes(terms[0]));
    const pos = text.indexOf(terms[0]);
    const snippet =
      pos >= 0
        ? (pos > 60 ? "…" : "") + original.slice(Math.max(0, pos - 60), pos + 100).trim() + "…"
        : doc.description;

    results.push({
      doc,
      score,
      // Se o termo não está no título mas está num subtítulo, o resultado leva direto à seção.
      href: heading && !title.includes(terms[0]) ? `${doc.href}#${heading.id}` : doc.href,
      heading: heading?.text,
      snippet,
    });
  }

  return results.sort((a, b) => b.score - a.score).slice(0, limit);
}
