---
title: Fuzzing
description: Como gerar milhares de entradas inesperadas para encontrar crashes e falhas, de AFL++ e libFuzzer a fast-check no seu código TypeScript.
order: 5
---

Fuzzing é a técnica de **alimentar um programa com uma enorme quantidade de entradas inesperadas, malformadas ou aleatórias** e observar se ele quebra: trava, lança exceção não tratada, consome memória sem limite ou viola alguma regra que deveria valer sempre. É a forma automatizada de fazer a pergunta "e se o usuário mandar algo que eu não imaginei?". Fuzzers encontraram milhares de vulnerabilidades em navegadores, bibliotecas de imagem, parsers e kernels, justamente nos lugares onde testes escritos à mão não chegam.

## Tipos de fuzzing

| Tipo | Como gera entradas | Ponto forte | Ponto fraco |
|---|---|---|---|
| **Dumb (aleatório)** | Bytes ou strings totalmente aleatórios | Trivial de montar | Quase nunca passa da primeira validação |
| **Mutation-based** | Pega exemplos válidos e os altera (troca bytes, duplica, corta, insere valores extremos) | Gera entradas "quase válidas", que exercitam código profundo | Depende de bons exemplos iniciais |
| **Generation-based** | Gera entradas a partir de uma gramática ou especificação (JSON Schema, OpenAPI, formato de arquivo) | Entradas sempre bem formadas na estrutura | Exige descrever o formato |
| **Coverage-guided** | Mutação + instrumentação: guarda as entradas que fazem o programa executar **código novo** e as usa como base para novas mutações | Explora o programa de forma progressiva e eficiente | Exige instrumentar o código |

O fuzzing guiado por cobertura é o que tornou a técnica tão eficaz. A ideia: se uma entrada fez o programa entrar em um `if` que nenhuma outra entrada tinha alcançado, ela é "interessante" e merece ser mutada mais. Com o tempo, o fuzzer descobre sozinho a estrutura que o parser espera.

## Conceitos essenciais

- **Alvo (target)**: a função que você quer testar, normalmente algo que recebe dados externos (um parser, um decodificador, um validador).
- **Harness**: o código "cola" que recebe os bytes gerados pelo fuzzer, converte para o formato que o alvo espera e chama o alvo. Escrever um bom harness é a parte mais importante do trabalho.
- **Corpus**: o conjunto de entradas de exemplo. O **corpus inicial** (*seed corpus*) são exemplos válidos que você fornece; o fuzzer vai acrescentando as entradas que aumentam a cobertura.
- **Oráculo**: como o fuzzer sabe que algo deu errado. O mais simples é um crash ou exceção. Melhor ainda são **asserções** de propriedades (por exemplo, "decodificar o que eu codifiquei devolve o original").
- **Sanitizers**: instrumentações do compilador que transformam bugs silenciosos em crashes visíveis. O **ASan** (*AddressSanitizer*) detecta acesso fora dos limites de memória e uso após liberação; o **UBSan** detecta comportamento indefinido. Em C/C++, fuzzing sem sanitizers deixa passar a maioria dos bugs de memória.
- **Minimização**: quando um crash é encontrado, o fuzzer reduz a entrada ao menor exemplo que ainda reproduz o problema, o que facilita a depuração.

## Ferramentas por linguagem

### AFL++ e libFuzzer (C/C++)

São as ferramentas clássicas de fuzzing guiado por cobertura.

- **libFuzzer** faz parte do LLVM/Clang. Você escreve uma função de entrada e compila com `-fsanitize=fuzzer,address`:

```
// harness.c
#include <stdint.h>
#include <stddef.h>

int parse_header(const uint8_t *data, size_t size); // função alvo

int LLVMFuzzerTestOneInput(const uint8_t *data, size_t size) {
  parse_header(data, size);
  return 0;
}
```

```bash
clang -g -fsanitize=fuzzer,address harness.c parser.c -o fuzz_parser
./fuzz_parser corpus/
```

- **AFL++** é um fork mantido pela comunidade do AFL original. Instrumenta o binário na compilação (`afl-clang-fast`) e roda com `afl-fuzz -i entradas -o saida -- ./alvo @@`, em que `@@` é substituído pelo caminho do arquivo gerado.

Mesmo que você não programe em C, vale conhecer: as bibliotecas nativas que o Node usa (processamento de imagem, compressão, parsers) são testadas assim.

### Atheris (Python)

Fuzzer guiado por cobertura para Python, mantido pelo Google e baseado no libFuzzer.

```python
# fuzz_config.py
import sys
import atheris

with atheris.instrument_imports():
    from meu_app.config import parse_config  # alvo instrumentado

def TestOneInput(data: bytes) -> None:
    fdp = atheris.FuzzedDataProvider(data)
    texto = fdp.ConsumeUnicodeNoSurrogates(4096)
    try:
        parse_config(texto)
    except ValueError:
        pass  # erro esperado para entrada inválida: não é bug

atheris.Setup(sys.argv, TestOneInput)
atheris.Fuzz()
```

```bash
pip install atheris
python fuzz_config.py corpus/
```

Repare no `except ValueError`: o harness define o que é comportamento **esperado**. Qualquer outra exceção (`KeyError`, `RecursionError`, `IndexError`) é tratada como bug e o fuzzer salva a entrada que a causou.

### Go: fuzzing nativo

Desde o Go 1.18, fuzzing faz parte da ferramenta padrão de testes:

```go
// slug_test.go
package slug

import (
	"strings"
	"testing"
)

func FuzzNormalize(f *testing.F) {
	f.Add("Olá Mundo")         // corpus inicial
	f.Add("../../etc/passwd")
	f.Fuzz(func(t *testing.T, s string) {
		out := Normalize(s)
		if strings.Contains(out, "/") || strings.Contains(out, "..") {
			t.Errorf("Normalize(%q) = %q contém caracteres proibidos", s, out)
		}
		if Normalize(out) != out {
			t.Errorf("Normalize não é idempotente para %q", s)
		}
	})
}
```

```bash
go test -fuzz=FuzzNormalize -fuzztime=60s
```

Entradas que falham são salvas em `testdata/fuzz/FuzzNormalize/` e passam a rodar como testes normais no `go test`, virando testes de regressão automaticamente.

### Jazzer (Java)

Fuzzer guiado por cobertura para a JVM, baseado no libFuzzer. Além de crashes, tem detectores para classes de vulnerabilidade como injeção de SQL, desserialização insegura e path traversal.

```java
import com.code_intelligence.jazzer.api.FuzzedDataProvider;

public class ConfigFuzzer {
  public static void fuzzerTestOneInput(FuzzedDataProvider data) {
    String input = data.consumeRemainingAsString();
    try {
      ConfigParser.parse(input);
    } catch (IllegalArgumentException e) {
      // esperado para entrada inválida
    }
  }
}
```

### JavaScript e TypeScript

Há dois caminhos no seu stack:

**Jazzer.js** traz o fuzzing guiado por cobertura para Node.js. O alvo é um módulo que exporta uma função `fuzz`:

```js
// fuzz.js
const { parseQuery } = require("./dist/parse-query");

module.exports.fuzz = function (data) {
  try {
    parseQuery(data.toString());
  } catch (e) {
    if (!(e instanceof SyntaxError)) throw e; // só SyntaxError é esperado
  }
};
```

```bash
npx jazzer fuzz
```

> [!NOTE]
> Confira o status de manutenção do Jazzer e do Jazzer.js no repositório oficial antes de adotá-los em um projeto novo.

**Property-based testing com fast-check** é a forma mais prática de começar em TypeScript. Não é fuzzing guiado por cobertura, mas segue a mesma ideia: em vez de escrever exemplos, você descreve uma **propriedade** que deve valer para **qualquer** entrada, e a biblioteca gera centenas de entradas, incluindo casos extremos, e **reduz** (*shrinking*) qualquer falha ao menor exemplo.

Exemplo: uma função que monta o caminho de um arquivo enviado pelo usuário nunca pode sair do diretório de uploads.

```ts
// lib/safe-join.ts
import path from "node:path";

export function safeJoin(base: string, userPath: string): string {
  const root = path.resolve(base);
  const resolved = path.resolve(root, userPath);
  if (!resolved.startsWith(root + path.sep)) {
    throw new Error("path traversal");
  }
  return resolved;
}
```

```ts
// lib/safe-join.test.ts
import path from "node:path";
import fc from "fast-check";
import { describe, expect, test } from "vitest";
import { safeJoin } from "./safe-join";

const BASE = path.resolve("/srv/uploads");

// Strings aleatórias + caminhos montados com segmentos "perigosos"
const caminho = fc.oneof(
  fc.string(),
  fc
    .array(fc.constantFrom("..", ".", "a", "uploads", "uploads-x", "", "/"), { maxLength: 8 })
    .map((partes) => partes.join("/")),
);

describe("safeJoin", () => {
  test("nunca retorna caminho fora do diretório base", () => {
    fc.assert(
      fc.property(caminho, (p) => {
        try {
          const r = safeJoin(BASE, p);
          expect(r.startsWith(BASE + path.sep)).toBe(true);
        } catch (e) {
          expect((e as Error).message).toBe("path traversal");
        }
      }),
    );
  });
});
```

Se alguém "simplificar" a função para `path.join(base, userPath)` sem a checagem, ou trocar a checagem por `resolved.startsWith(root)` (que aceita `/srv/uploads-x`), o teste encontra um contraexemplo como `"../uploads-x"` e mostra exatamente qual entrada quebrou a regra. Veja como encaixar isso na sua suíte em [testes de segurança como testes normais](/como-testar/testes-automatizados).

## O que vale a pena fuzzar

Fuzzing rende mais onde a entrada é **complexa** e vem de **fora**:

- **Parsers**: de query strings, Markdown, CSV, formatos de data, expressões de filtro, templates.
- **Upload e processamento de arquivos**: imagens, PDFs, planilhas, arquivos compactados (ZIP com caminhos `../`, "zip bombs").
- **Formatos binários e protocolos**: qualquer coisa que leia bytes e interprete tamanhos e offsets.
- **Entradas JSON**: endpoints que aceitam objetos aninhados, arrays grandes, tipos inesperados (`null` onde se espera string, números enormes, chaves como `__proto__`).
- **Funções de segurança**: sanitizadores de HTML, normalizadores de caminho e URL, validadores. Propriedades como "a saída nunca contém `<script`" ou "nunca sai do diretório base" são oráculos excelentes.
- **Pares codificar/decodificar**: `decode(encode(x)) === x` é uma propriedade que encontra muitos bugs.

> [!TIP]
> Comece com property-based testing nas funções puras que validam ou transformam entrada do usuário. É barato, roda junto com os testes unitários e já pega casos extremos que você não teria escrito.

## Fuzzing de APIs HTTP

Para APIs, em vez de fuzzar funções isoladas, você pode gerar requisições HTTP a partir da especificação OpenAPI. O **Schemathesis** faz exatamente isso: gera entradas válidas e inválidas para cada endpoint e verifica se a API responde de acordo com o contrato (sem erros 500, com códigos e formatos documentados). Veja em [Testes de API](/ferramentas/testes-de-api#schemathesis).

## Para fixar

- [ ] Sei a diferença entre fuzzing aleatório, por mutação, por geração e guiado por cobertura.
- [ ] Sei o que são alvo, harness, corpus, oráculo e sanitizers.
- [ ] Consigo escrever um teste de fuzzing nativo em Go ou um harness com Atheris.
- [ ] Sei escrever uma propriedade com fast-check em TypeScript.
- [ ] Sei escolher bons alvos: parsers, uploads, formatos de arquivo, JSON e funções de segurança.

## Para ir além

- [OWASP: Fuzzing](https://owasp.org/www-community/Fuzzing)
- [AFL++](https://github.com/AFLplusplus/AFLplusplus)
- [libFuzzer (LLVM)](https://llvm.org/docs/LibFuzzer.html)
- [Atheris](https://github.com/google/atheris)
- [Go: tutorial de fuzzing](https://go.dev/doc/tutorial/fuzz)
- [Jazzer](https://github.com/CodeIntelligenceTesting/jazzer) e [Jazzer.js](https://github.com/CodeIntelligenceTesting/jazzer.js)
- [fast-check](https://fast-check.dev/)
- [Google OSS-Fuzz](https://google.github.io/oss-fuzz/)
