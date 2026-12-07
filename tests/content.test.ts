import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ContentError, breadcrumbsOf, flatten, loadTree, prevNextOf } from "@/lib/content";

const dirs: string[] = [];

/** Monta uma pasta de conteúdo temporária a partir de { caminho: conteúdo }. */
function fixture(files: Record<string, string>) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "content-"));
  dirs.push(root);
  for (const [rel, body] of Object.entries(files)) {
    const full = path.join(root, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, body);
  }
  return root;
}

const page = (title: string, order: number | string = 1, extra = "") =>
  `---\ntitle: ${title}\ndescription: Descrição de ${title}\norder: ${order}\n${extra}---\nCorpo.\n`;

afterEach(() => {
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

describe("loadTree", () => {
  const valid = () =>
    fixture({
      "b/index.md": page("Seção B", 2),
      "a/index.md": page("Seção A", 1),
      "a/zeta.md": page("Zeta", 1),
      "a/alfa.md": page("Alfa", 1),
      "a/primeira.md": page("Primeira", 0),
      "a/sub/index.md": page("Sub", 5, "short: Curto\n"),
      "a/sub/folha.md": page("Folha", 1),
      "b/imagens/.gitkeep": "",
    });

  it("ordena por order e, no empate, por título", () => {
    const tree = loadTree(valid());
    expect(tree.map((n) => n.title)).toEqual(["Seção A", "Seção B"]);
    expect(tree[0].children.map((n) => n.title)).toEqual(["Primeira", "Alfa", "Zeta", "Sub"]);
  });

  it("gera slugs, hrefs e marca seções", () => {
    const [a] = loadTree(valid());
    const sub = a.children.find((n) => n.slug === "a/sub")!;
    expect(sub.isSection).toBe(true);
    expect(sub.href).toBe("/a/sub");
    expect(sub.short).toBe("Curto");
    expect(sub.children[0].slug).toBe("a/sub/folha");
  });

  it("ignora pastas sem nenhum Markdown", () => {
    const [, b] = loadTree(valid());
    expect(b.children).toEqual([]);
  });

  it("monta breadcrumbs da raiz até a página", () => {
    const flat = flatten(loadTree(valid()));
    expect(breadcrumbsOf(flat, "a/sub/folha").map((n) => n.title)).toEqual(["Seção A", "Sub", "Folha"]);
  });

  it("calcula anterior e próximo na ordem de leitura", () => {
    const flat = flatten(loadTree(valid()));
    expect(flat.map((n) => n.slug)).toEqual(["a", "a/primeira", "a/alfa", "a/zeta", "a/sub", "a/sub/folha", "b"]);
    const { prev, next } = prevNextOf(flat, "a/sub");
    expect(prev?.slug).toBe("a/zeta");
    expect(next?.slug).toBe("a/sub/folha");
    expect(prevNextOf(flat, "a").prev).toBeUndefined();
    expect(prevNextOf(flat, "b").next).toBeUndefined();
  });
});

describe("loadTree: erros de conteúdo", () => {
  it("falha quando uma pasta com Markdown não tem index.md", () => {
    const root = fixture({ "teste/pagina.md": page("P") });
    expect(() => loadTree(root)).toThrow(ContentError);
    expect(() => loadTree(root)).toThrow(/teste\/ não tem index\.md/);
  });

  it("falha com .md solto na raiz de content/", () => {
    const root = fixture({ "solto.md": page("Solto") });
    expect(() => loadTree(root)).toThrow(/solto\.md está solto na raiz/);
  });

  it("falha sem title", () => {
    const root = fixture({ "s/index.md": "---\ndescription: d\norder: 1\n---\n" });
    expect(() => loadTree(root)).toThrow(/s\/index\.md: `title` ausente/);
  });

  it("falha sem description", () => {
    const root = fixture({ "s/index.md": "---\ntitle: T\norder: 1\n---\n" });
    expect(() => loadTree(root)).toThrow(/`description` ausente/);
  });

  it("falha sem order ou com order que não é inteiro", () => {
    expect(() => loadTree(fixture({ "s/index.md": "---\ntitle: T\ndescription: d\n---\n" }))).toThrow(
      /`order` ausente/
    );
    expect(() => loadTree(fixture({ "s/index.md": page("T", '"primeiro"') }))).toThrow(/`order`/);
    expect(() => loadTree(fixture({ "s/index.md": page("T", 1.5) }))).toThrow(/`order`/);
  });

  it("falha com short que não é texto", () => {
    expect(() => loadTree(fixture({ "s/index.md": page("T", 1, "short: 42\n") }))).toThrow(/`short`/);
  });
});
