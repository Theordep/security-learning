import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

export const CONTENT_DIR = path.join(process.cwd(), "content");

export type NavNode = {
  title: string;
  short?: string;
  description?: string;
  href: string;
  slug: string;
  order: number;
  isSection: boolean;
  children: NavNode[];
  /** Caminho do arquivo .md de origem. */
  file: string;
};

export type Frontmatter = {
  title: string;
  short?: string;
  description: string;
  order: number;
};

export class ContentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ContentError";
  }
}

const rel = (file: string, root: string) => path.relative(path.dirname(root), file).split(path.sep).join("/");

/** Lê e valida o frontmatter: falha alto em vez de inventar valores. */
function readFrontmatter(file: string, root: string): Frontmatter {
  const data = matter(fs.readFileSync(file, "utf8")).data as Record<string, unknown>;
  const where = rel(file, root);
  const problems: string[] = [];
  if (typeof data.title !== "string" || !data.title.trim()) problems.push("`title` ausente ou não é texto");
  if (typeof data.description !== "string" || !data.description.trim())
    problems.push("`description` ausente ou não é texto");
  if (typeof data.order !== "number" || !Number.isInteger(data.order))
    problems.push("`order` ausente ou não é um número inteiro");
  if (data.short !== undefined && typeof data.short !== "string") problems.push("`short` precisa ser texto");
  if (problems.length) throw new ContentError(`Frontmatter inválido em ${where}: ${problems.join("; ")}.`);
  return {
    title: data.title as string,
    short: data.short as string | undefined,
    description: data.description as string,
    order: data.order as number,
  };
}

function toNode(slug: string, file: string, root: string, isSection: boolean, children: NavNode[] = []): NavNode {
  const fm = readFrontmatter(file, root);
  return {
    title: fm.title,
    short: fm.short,
    description: fm.description,
    href: `/${slug}`,
    slug,
    order: fm.order,
    isSection,
    children,
    file,
  };
}

function byOrder(a: NavNode, b: NavNode) {
  return a.order - b.order || a.title.localeCompare(b.title, "pt-BR");
}

function hasMarkdown(dir: string): boolean {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .some((e) => (e.isDirectory() ? hasMarkdown(path.join(dir, e.name)) : e.name.endsWith(".md")));
}

/** Lê uma pasta de conteúdo e devolve as páginas e subseções dela, ordenadas. */
function readChildren(dir: string, parentSlug: string, root: string): NavNode[] {
  const nodes: NavNode[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const slug = parentSlug ? `${parentSlug}/${entry.name}` : entry.name;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const index = path.join(full, "index.md");
      if (!fs.existsSync(index)) {
        if (hasMarkdown(full)) throw new ContentError(`A pasta ${rel(full, root)}/ não tem index.md.`);
        continue; // pasta sem Markdown (ex.: imagens) não é seção
      }
      nodes.push(toNode(slug, index, root, true, readChildren(full, slug, root)));
    } else if (entry.name.endsWith(".md")) {
      if (!parentSlug)
        throw new ContentError(
          `O arquivo ${rel(full, root)} está solto na raiz de content/. Coloque-o dentro de uma seção.`
        );
      if (entry.name === "index.md") continue;
      nodes.push(toNode(slug.replace(/\.md$/, ""), full, root, false));
    }
  }
  return nodes.sort(byOrder);
}

/** Carrega a árvore de um diretório de conteúdo. Exportada para os testes usarem fixtures. */
export function loadTree(dir: string = CONTENT_DIR): NavNode[] {
  return fs.existsSync(dir) ? readChildren(dir, "", dir) : [];
}

export function flatten(tree: NavNode[]): NavNode[] {
  const out: NavNode[] = [];
  const walk = (nodes: NavNode[]) => {
    for (const n of nodes) {
      out.push(n);
      walk(n.children);
    }
  };
  walk(tree);
  return out;
}

export function breadcrumbsOf(flat: NavNode[], slug: string): NavNode[] {
  const parts = slug.split("/");
  const crumbs: NavNode[] = [];
  for (let i = 1; i <= parts.length; i++) {
    const node = flat.find((n) => n.slug === parts.slice(0, i).join("/"));
    if (node) crumbs.push(node);
  }
  return crumbs;
}

export function prevNextOf(flat: NavNode[], slug: string) {
  const i = flat.findIndex((n) => n.slug === slug);
  return {
    prev: i > 0 ? flat[i - 1] : undefined,
    next: i >= 0 && i < flat.length - 1 ? flat[i + 1] : undefined,
  };
}

// ---------- API usada pelo app (diretório padrão, com cache no build) ----------

let treeCache: NavNode[] | null = null;

export function getTree(): NavNode[] {
  if (!treeCache || process.env.NODE_ENV === "development") treeCache = loadTree();
  return treeCache;
}

/** Páginas na ordem de leitura (seção, depois os filhos dela), para anterior/próximo. */
export function getFlatPages(): NavNode[] {
  return flatten(getTree());
}

export function getAllSlugs(): string[] {
  return getFlatPages().map((n) => n.slug);
}

export function findNode(slug: string): NavNode | undefined {
  return getFlatPages().find((n) => n.slug === slug);
}

export function getPageSource(slug: string) {
  const node = findNode(slug);
  if (!node) return null;
  const { data, content } = matter(fs.readFileSync(node.file, "utf8"));
  return { frontmatter: data as Frontmatter, content };
}

export function getBreadcrumbs(slug: string): NavNode[] {
  return breadcrumbsOf(getFlatPages(), slug);
}

export function getPrevNext(slug: string) {
  return prevNextOf(getFlatPages(), slug);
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
