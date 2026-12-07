import { describe, expect, it } from "vitest";
import { MAX_IMPORT_BYTES, parseImportedProgress, parseStudied } from "@/lib/progress";

const known = ["comece-aqui", "fundamentos", "fundamentos/cwe-top-25"];

describe("parseStudied", () => {
  it("aceita só array de strings", () => {
    expect(parseStudied('["a","b"]')).toEqual(["a", "b"]);
    expect(parseStudied('["a",1,null]')).toEqual(["a"]);
    expect(parseStudied('{"a":1}')).toEqual([]);
    expect(parseStudied("não é json")).toEqual([]);
    expect(parseStudied(null)).toEqual([]);
  });
});

describe("parseImportedProgress", () => {
  const parse = (text: string) => parseImportedProgress(text, text.length, known);

  it("importa páginas válidas e remove duplicatas", () => {
    expect(parse('["fundamentos","fundamentos","comece-aqui"]')).toEqual({
      ok: true,
      slugs: ["fundamentos", "comece-aqui"],
      ignored: 0,
    });
  });

  it("ignora páginas que não existem no guia", () => {
    expect(parse('["fundamentos","../../etc/passwd","<script>"]')).toEqual({
      ok: true,
      slugs: ["fundamentos"],
      ignored: 2,
    });
  });

  it("rejeita JSON inválido", () => {
    expect(parse("{quebrado")).toMatchObject({ ok: false, error: expect.stringMatching(/JSON válido/) });
  });

  it("rejeita o que não é array de strings", () => {
    for (const bad of ['{"slugs":[]}', '["ok", 1]', '"texto"', "null"]) {
      expect(parse(bad)).toMatchObject({ ok: false, error: expect.stringMatching(/Formato inválido/) });
    }
  });

  it("rejeita arquivos grandes demais", () => {
    expect(parseImportedProgress("[]", MAX_IMPORT_BYTES + 1, known)).toMatchObject({ ok: false });
  });
});
