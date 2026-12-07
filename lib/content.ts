import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const CONTENT_DIR = path.join(process.cwd(), "content");

export type NavNode = {
  title: string;
  short?: string;
  description?: string;
  href: string;
  slug: string;
  order: number;
  isSection: boolean;
  children: NavNode[];
};

type Frontmatter = {
  title?: string;
  short?: string;
  description?: string;
  order?: number;
};

type PageFile = { slug: string; file: string };

function readFrontmatter(file: string): Frontmatter {
  return matter(fs.readFileSync(file, "utf8")).data as Frontmatter;
}

function toNode(slug: string, file: string, isSection: boolean, children: NavNode[] = []): NavNode {
  const fm = readFrontmatter(file);
  return {
    title: fm.title ?? slug.split("/").pop() ?? slug,
    short: fm.short,
    description: fm.description,
    href: `/${slug}`,
    slug,
    order: fm.order ?? 999,
    isSection,
    children,
  };
}

function byOrder(a: NavNode, b: NavNode) {
  return a.order - b.order || a.title.localeCompare(b.title, "pt-BR");
}

/** Lê uma pasta de conteúdo e devolve as páginas e subseções dela, ordenadas. */
function readChildren(dir: string, parentSlug: string): NavNode[] {
  const nodes: NavNode[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const slug = parentSlug ? `${parentSlug}/${entry.name}` : entry.name;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const index = path.join(full, "index.md");
      if (!fs.existsSync(index)) continue;
      nodes.push(toNode(slug, index, true, readChildren(full, slug)));
    } else if (entry.name.endsWith(".md") && entry.name !== "index.md" && parentSlug) {
      nodes.push(toNode(slug.replace(/\.md$/, ""), full, false));
    }
  }
  return nodes.sort(byOrder);
}

let treeCache: NavNode[] | null = null;
let filesCache: Map<string, PageFile> | null = null;

/** Árvore de navegação completa: as seções de primeiro nível e seus filhos. */
export function getTree(): NavNode[] {
  if (!treeCache || process.env.NODE_ENV === "development") {
    treeCache = fs.existsSync(CONTENT_DIR) ? readChildren(CONTENT_DIR, "") : [];
  }
  return treeCache;
}

/** Páginas na ordem de leitura (seção, depois os filhos dela), para anterior/próximo. */
export function getFlatPages(): NavNode[] {
  const out: NavNode[] = [];
  const walk = (nodes: NavNode[]) => {
    for (const n of nodes) {
      out.push(n);
      walk(n.children);
    }
  };
  walk(getTree());
  return out;
}

function getFiles(): Map<string, PageFile> {
  if (!filesCache || process.env.NODE_ENV === "development") {
    filesCache = new Map();
    for (const node of getFlatPages()) {
      const base = path.join(CONTENT_DIR, ...node.slug.split("/"));
      const file = node.isSection ? path.join(base, "index.md") : `${base}.md`;
      filesCache.set(node.slug, { slug: node.slug, file });
    }
  }
  return filesCache;
}

export function getAllSlugs(): string[] {
  return [...getFiles().keys()];
}

export function getPageSource(slug: string) {
  const entry = getFiles().get(slug);
  if (!entry) return null;
  const { data, content } = matter(fs.readFileSync(entry.file, "utf8"));
  return { frontmatter: data as Frontmatter, content };
}

export function findNode(slug: string): NavNode | undefined {
  return getFlatPages().find((n) => n.slug === slug);
}

/** Cadeia de nós da raiz até a página, para os breadcrumbs. */
export function getBreadcrumbs(slug: string): NavNode[] {
  const parts = slug.split("/");
  const crumbs: NavNode[] = [];
  for (let i = 1; i <= parts.length; i++) {
    const node = findNode(parts.slice(0, i).join("/"));
    if (node) crumbs.push(node);
  }
  return crumbs;
}

export function getPrevNext(slug: string) {
  const flat = getFlatPages();
  const i = flat.findIndex((n) => n.slug === slug);
  return {
    prev: i > 0 ? flat[i - 1] : undefined,
    next: i >= 0 && i < flat.length - 1 ? flat[i + 1] : undefined,
  };
}

/** Versão enxuta da árvore para mandar aos componentes de cliente. */
export type ClientNav = {
  title: string;
  href: string;
  slug: string;
  isSection: boolean;
  children: ClientNav[];
};

export function getClientTree(): ClientNav[] {
  const strip = (n: NavNode): ClientNav => ({
    title: n.short ?? n.title,
    href: n.href,
    slug: n.slug,
    isSection: n.isSection,
    children: n.children.map(strip),
  });
  return getTree().map(strip);
}
