// Verifica o conteúdo em content/ contra as regras do CONTEUDO.md:
//  - links internos apontam para páginas e âncoras que existem;
//  - nenhuma página usa H1 (`# `) no corpo;
//  - páginas de conteúdo terminam com `## Para fixar` e `## Para ir além`
//    (exceto os index.md de seção e referencias/glossario.md).
// Uso: node scripts/check-content.mjs [diretório]   (padrão: content/)
import fs from "node:fs";
import path from "node:path";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import matter from "gray-matter";
import GithubSlugger from "github-slugger";
import { toString } from "mdast-util-to-string";
import { visit } from "unist-util-visit";

const root = path.resolve(process.argv[2] ?? "content");
const FINAL_SECTIONS = ["Para fixar", "Para ir além"];
const EXEMPT_FINAL = new Set(["referencias/glossario"]);

const walk = (dir) =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : e.name.endsWith(".md") ? [path.join(dir, e.name)] : []));

const slugOf = (file) => {
  const r = path.relative(root, file).split(path.sep).join("/").replace(/\.md$/, "");
  return r.endsWith("/index") ? r.slice(0, -"/index".length) : r;
};

const parser = unified().use(remarkParse).use(remarkGfm);
const pages = new Map(); // slug -> { file, isIndex, tree }

for (const file of walk(root)) {
  const raw = fs.readFileSync(file, "utf8");
  const { content } = matter(raw);
  const offset = raw.split(/\n/).length - content.split(/\n/).length; // linhas do frontmatter
  pages.set(slugOf(file), { file, offset, isIndex: path.basename(file) === "index.md", tree: parser.parse(content) });
}

// Âncoras: o mesmo algoritmo do rehype-slug (github-slugger), com sufixos -1, -2 em títulos repetidos.
const anchors = new Map();
for (const [slug, page] of pages) {
  const slugger = new GithubSlugger();
  const ids = new Set();
  visit(page.tree, "heading", (h) => ids.add(slugger.slug(toString(h))));
  anchors.set(slug, ids);
}

const errors = [];
const where = (page, node) => `${path.relative(process.cwd(), page.file).split(path.sep).join("/")}:${(node?.position?.start.line ?? 1) + (node ? page.offset : 0)}`;

for (const [slug, page] of pages) {
  visit(page.tree, "heading", (h) => {
    if (h.depth === 1) errors.push(`${where(page, h)}  H1 no corpo ("${toString(h)}"). Use o title do frontmatter e comece em ##.`);
  });

  visit(page.tree, "link", (link) => {
    const url = link.url;
    if (!url.startsWith("/") && !url.startsWith("#")) return;
    const [p, hash] = url.split("#");
    const target = p ? decodeURIComponent(p).replace(/^\/+|\/+$/g, "") : slug;
    if (!anchors.has(target)) {
      errors.push(`${where(page, link)}  link para página inexistente: ${url}`);
    } else if (hash && !anchors.get(target).has(decodeURIComponent(hash))) {
      errors.push(`${where(page, link)}  âncora inexistente: ${url}`);
    }
  });

  if (!page.isIndex && !EXEMPT_FINAL.has(slug)) {
    const h2 = page.tree.children.filter((n) => n.type === "heading" && n.depth === 2).map((n) => toString(n).trim());
    const last = h2.slice(-2);
    if (last[0] !== FINAL_SECTIONS[0] || last[1] !== FINAL_SECTIONS[1]) {
      errors.push(
        `${where(page)}  a página deve terminar com "## ${FINAL_SECTIONS[0]}" e "## ${FINAL_SECTIONS[1]}" (últimos h2 encontrados: ${last.map((t) => `"${t}"`).join(", ") || "nenhum"})`
      );
    }
  }
}

if (errors.length) {
  console.error(`check:content encontrou ${errors.length} problema(s):\n`);
  for (const e of errors) console.error("  " + e);
  process.exit(1);
}
console.log(`check:content: ${pages.size} páginas verificadas, nenhum problema.`);
