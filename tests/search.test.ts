import { describe, expect, it } from "vitest";
import { normalize, search, type SearchDoc } from "@/lib/search";

const doc = (over: Partial<SearchDoc>): SearchDoc => ({
  title: "Página",
  description: "",
  href: "/pagina",
  section: "Seção",
  headings: [],
  text: "",
  ...over,
});

const docs: SearchDoc[] = [
  doc({
    title: "Criptografia aplicada",
    href: "/fundamentos/criptografia-aplicada",
    text: "Para guardar senhas use argon2id. Autenticação depende de senhas bem guardadas.",
    headings: [{ id: "senhas", text: "Senhas" }],
  }),
  doc({
    title: "Autenticação e autorização",
    href: "/fundamentos/autenticacao-autorizacao",
    description: "Sessões, cookies e IDOR.",
    text: "Sessões e tokens.",
    headings: [{ id: "idor-e-bola", text: "IDOR e BOLA" }],
  }),
  doc({ title: "Glossário", href: "/referencias/glossario", text: "XSS: injeção de script." }),
];

describe("normalize", () => {
  it("remove acentos e deixa em minúsculas", () => {
    expect(normalize("Autenticação ÇÃO")).toBe("autenticacao cao");
  });
});

describe("search", () => {
  it("devolve vazio para query vazia ou só com espaços", () => {
    expect(search(docs, "")).toEqual([]);
    expect(search(docs, "   ")).toEqual([]);
  });

  it("ignora acentos: 'autenticacao' encontra 'autenticação'", () => {
    const titles = search(docs, "autenticacao").map((r) => r.doc.title);
    expect(titles).toContain("Autenticação e autorização");
    expect(titles).toContain("Criptografia aplicada");
  });

  it("coloca match no título antes de match só no texto", () => {
    const results = search(docs, "autenticação");
    expect(results[0].doc.title).toBe("Autenticação e autorização");
    expect(results[0].score).toBeGreaterThan(results[1].score);
  });

  it("exige que todos os termos apareçam", () => {
    expect(search(docs, "argon2id cookies")).toEqual([]);
    expect(search(docs, "argon2id senhas").map((r) => r.doc.title)).toEqual(["Criptografia aplicada"]);
  });

  it("aponta para o subtítulo quando o termo não está no título", () => {
    const [r] = search(docs, "bola");
    expect(r.href).toBe("/fundamentos/autenticacao-autorizacao#idor-e-bola");
    expect(r.heading).toBe("IDOR e BOLA");
  });

  it("gera um trecho do texto em volta do termo", () => {
    const [r] = search(docs, "argon2id");
    expect(r.snippet).toContain("argon2id");
  });

  it("respeita o limite de resultados", () => {
    const many = Array.from({ length: 30 }, (_, i) => doc({ title: `Página ${i}`, href: `/p${i}` }));
    expect(search(many, "pagina")).toHaveLength(20);
    expect(search(many, "pagina", 5)).toHaveLength(5);
  });
});
