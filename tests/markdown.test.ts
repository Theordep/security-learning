import { afterEach, describe, expect, it, vi } from "vitest";
import { renderMarkdown } from "@/lib/markdown";

describe("renderMarkdown", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("transforma alertas do GitHub em callouts", async () => {
    const { html } = await renderMarkdown("> [!TIP]\n> Use argon2id.");
    expect(html).toContain('class="callout callout-tip"');
    expect(html).toContain('<p class="callout-title">Dica</p>');
    expect(html).toContain("Use argon2id.");
    expect(html).not.toContain("[!TIP]");
  });

  it("mantém um blockquote comum quando não há marcador", async () => {
    const { html } = await renderMarkdown("> Só uma citação.");
    expect(html).toContain("<blockquote>");
    expect(html).not.toContain("callout");
  });

  it("gera ids nos títulos e o TOC com h2 e h3", async () => {
    const { html, toc } = await renderMarkdown("## Autorização em APIs\n\n### IDOR e BOLA\n\n#### Fora do TOC");
    expect(html).toContain('id="autorização-em-apis"');
    expect(toc).toEqual([
      { id: "autorização-em-apis", text: "Autorização em APIs", depth: 2 },
      { id: "idor-e-bola", text: "IDOR e BOLA", depth: 3 },
    ]);
  });

  it("dá sufixo a títulos repetidos", async () => {
    const { toc } = await renderMarkdown("## Exemplo\n\n## Exemplo");
    expect(toc.map((t) => t.id)).toEqual(["exemplo", "exemplo-1"]);
  });

  it("abre links externos em nova aba com rel seguro", async () => {
    const { html } = await renderMarkdown("[OWASP](https://owasp.org)");
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it("não altera links internos sem basePath", async () => {
    const { html } = await renderMarkdown("[CWE](/fundamentos/cwe-top-25)");
    expect(html).toContain('href="/fundamentos/cwe-top-25"');
    expect(html).not.toContain("target=");
  });

  it("prefixa links internos com o basePath quando definido", async () => {
    vi.stubEnv("NEXT_PUBLIC_BASE_PATH", "/security-learning");
    vi.resetModules();
    const { renderMarkdown: render } = await import("@/lib/markdown");
    const { html } = await render("[CWE](/fundamentos/cwe-top-25#topo) e [âncora](#local)");
    expect(html).toContain('href="/security-learning/fundamentos/cwe-top-25#topo"');
    expect(html).toContain('href="#local"');
  });

  it("envolve tabelas em .table-wrap", async () => {
    const { html } = await renderMarkdown("| A | B |\n|---|---|\n| 1 | 2 |");
    expect(html).toMatch(/<div class="table-wrap"><table>/);
  });

  it("remove HTML cru do Markdown", async () => {
    const { html } = await renderMarkdown('Texto <script>alert(1)</script> <img src=x onerror="alert(2)">');
    expect(html).not.toContain("<script");
    expect(html).not.toContain("onerror");
    expect(html).not.toContain("<img");
  });

  it("extrai o texto puro para a busca", async () => {
    const { text } = await renderMarkdown("## Título\n\nUm **parágrafo** com `código`.");
    expect(text).toBe("Título Um parágrafo com código.");
  });
});
