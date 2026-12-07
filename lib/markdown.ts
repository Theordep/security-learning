import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeHighlight from "rehype-highlight";
import rehypeStringify from "rehype-stringify";
import { visit } from "unist-util-visit";
import { toString as hastToString } from "hast-util-to-string";
import { common } from "lowlight";
import http from "highlight.js/lib/languages/http";
import dockerfile from "highlight.js/lib/languages/dockerfile";
import type { Root as MdRoot, Paragraph, Text, Blockquote } from "mdast";
import type { Root as HastRoot, Element } from "hast";

export type TocItem = { id: string; text: string; depth: 2 | 3 };
export type Rendered = { html: string; toc: TocItem[]; text: string };

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const CALLOUTS: Record<string, string> = {
  NOTE: "Nota",
  TIP: "Dica",
  IMPORTANT: "Importante",
  WARNING: "Atenção",
  CAUTION: "Cuidado",
};

/** Transforma `> [!TIP]` (sintaxe de alertas do GitHub) em caixas de destaque. */
function remarkCallouts() {
  return (tree: MdRoot) => {
    visit(tree, "blockquote", (node: Blockquote) => {
      const first = node.children[0] as Paragraph | undefined;
      const text = first?.type === "paragraph" ? (first.children[0] as Text | undefined) : undefined;
      if (!first || text?.type !== "text") return;
      const match = text.value.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*\n?/i);
      if (!match) return;
      const kind = match[1].toUpperCase();
      text.value = text.value.slice(match[0].length);
      if (!text.value) first.children.shift();
      if (first.children[0]?.type === "break") first.children.shift();
      if (first.children.length === 0) node.children.shift();
      node.children.unshift({
        type: "paragraph",
        data: { hProperties: { className: ["callout-title"] } },
        children: [{ type: "text", value: CALLOUTS[kind] }],
      });
      node.data = {
        hName: "div",
        hProperties: { className: ["callout", `callout-${kind.toLowerCase()}`], role: "note" },
      };
    });
  };
}

/** Coleta os h2/h3 para o índice "Nesta página" e o texto puro para a busca. */
function rehypeCollect(out: { toc: TocItem[]; text: string }) {
  return () => (tree: HastRoot) => {
    visit(tree, "element", (node: Element) => {
      if ((node.tagName === "h2" || node.tagName === "h3") && node.properties?.id) {
        out.toc.push({
          id: String(node.properties.id),
          text: hastToString(node),
          depth: node.tagName === "h2" ? 2 : 3,
        });
      }
    });
    out.text = hastToString(tree).replace(/\s+/g, " ").trim();
  };
}

/** Links internos ganham o basePath; links externos abrem em nova aba. */
function rehypeLinks() {
  return (tree: HastRoot) => {
    visit(tree, "element", (node: Element) => {
      if (node.tagName !== "a") return;
      const href = node.properties?.href;
      if (typeof href !== "string") return;
      if (/^https?:\/\//.test(href)) {
        node.properties.target = "_blank";
        node.properties.rel = ["noopener", "noreferrer"];
      } else if (href.startsWith("/") && basePath && !href.startsWith(basePath + "/")) {
        node.properties.href = basePath + href;
      }
    });
  };
}

/** Envolve tabelas num contêiner com rolagem horizontal. */
function rehypeTableWrap() {
  return (tree: HastRoot) => {
    visit(tree, "element", (node: Element, index, parent) => {
      if (node.tagName !== "table" || !parent || index === undefined) return;
      parent.children[index] = {
        type: "element",
        tagName: "div",
        properties: { className: ["table-wrap"] },
        children: [node],
      };
    });
  };
}

export async function renderMarkdown(source: string): Promise<Rendered> {
  const out = { toc: [] as TocItem[], text: "" };
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkCallouts)
    .use(remarkRehype)
    .use(rehypeSlug)
    .use(rehypeCollect(out))
    .use(rehypeAutolinkHeadings, {
      behavior: "append",
      properties: { className: ["anchor"], ariaHidden: "true", tabIndex: -1 },
      content: { type: "text", value: "#" },
    })
    .use(rehypeHighlight, { languages: { ...common, http, dockerfile }, detect: false })
    .use(rehypeLinks)
    .use(rehypeTableWrap)
    .use(rehypeStringify)
    .process(source);
  return { html: String(file), toc: out.toc, text: out.text };
}
