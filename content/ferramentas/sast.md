---
title: "SAST: análise estática"
short: SAST
description: Como ferramentas de análise estática encontram falhas lendo o código, e como usar Semgrep, CodeQL e companhia no seu projeto.
order: 1
---

SAST (*Static Application Security Testing*) é a análise de segurança feita **lendo o código-fonte, sem executá-lo**. A ferramenta procura padrões perigosos (como SQL montado com concatenação) e caminhos pelos quais um dado vindo do usuário chega a uma operação sensível. É a verificação mais barata de rodar: funciona na IDE, no pre-commit e em todo PR, e aponta o arquivo e a linha exatos do problema.

## Como o SAST funciona por dentro

### 1. Do texto para a árvore (AST)

A ferramenta primeiro faz o *parsing* do código e gera uma **AST** (*Abstract Syntax Tree*), a mesma estrutura que o compilador do TypeScript usa. Na AST, `prisma.$queryRawUnsafe(sql)` deixa de ser texto e vira "uma chamada de método, cujo objeto é `prisma`, cujo método é `$queryRawUnsafe` e cujo primeiro argumento é o identificador `sql`".

Isso é o que diferencia SAST de um `grep`: a ferramenta entende estrutura, então ignora comentários, aceita formatação diferente e sabe distinguir uma string literal de uma variável.

### 2. Pattern matching

O nível mais simples: regras que descrevem um **formato de código** perigoso. Exemplos: "qualquer chamada a `eval` com argumento não literal", "qualquer `dangerouslySetInnerHTML`", "`crypto.createHash('md5')`". É rápido e fácil de escrever, mas não sabe de onde o dado veio.

### 3. Taint analysis (análise de fluxo de dados)

O nível mais poderoso. A ferramenta acompanha o **fluxo de dados** pelo programa usando quatro conceitos:

| Conceito | O que é | Exemplos no seu stack |
|---|---|---|
| **Source** (fonte) | Onde entra dado controlado pelo usuário | `req.body`, `request.nextUrl.searchParams`, `params` de rota, `formData` de Server Action |
| **Sink** (sumidouro) | Operação perigosa se receber dado não confiável | `$queryRawUnsafe`, `child_process.exec`, `eval`, `fs.readFile`, `res.redirect` |
| **Sanitizer** | Função que torna o dado seguro para aquele sink | `Number.parseInt`, validação com Zod, `path.basename`, escape de HTML |
| **Propagação** | Como o dado "contaminado" se espalha | Atribuições, concatenação, template strings, retorno de funções |

Se existe um caminho de uma **source** até um **sink** sem passar por um **sanitizer**, a ferramenta reporta. A análise pode ser *intraprocedural* (dentro de uma função) ou *interprocedural* (atravessando chamadas de função e arquivos), que é mais precisa e mais cara.

```ts
// Source: searchParams (controlado pelo usuário)
export async function GET(request: NextRequest) {
  const name = request.nextUrl.searchParams.get("name");
  // Propagação: template string carrega o "taint" para query
  const query = `SELECT * FROM "User" WHERE name = '${name}'`;
  // Sink: SQL executado sem parâmetros -> achado de SQL injection
  const users = await prisma.$queryRawUnsafe(query);
  return Response.json(users);
}
```

A correção usa a API parametrizada do Prisma, em que a template tag separa o SQL dos valores:

```ts
const users = await prisma.$queryRaw`SELECT * FROM "User" WHERE name = ${name}`;
```

Veja mais em [Injeção](/fundamentos/owasp-top-10/a05-injecao).

## Semgrep

O Semgrep é um SAST open source, rápido, com regras escritas em YAML usando uma sintaxe que **parece o próprio código**. Suporta TypeScript, JavaScript, Python, Go, Java e muitas outras linguagens.

### Rodando com regras prontas

```bash
# Instalação (uma das opções)
pip install semgrep        # ou: brew install semgrep

# Regras públicas do registry
semgrep scan --config p/default
semgrep scan --config p/typescript --config p/react

# Falhar com código de saída diferente de zero se houver achados (para CI)
semgrep scan --config p/default --error
```

### Escrevendo uma regra própria

O poder do Semgrep está em escrever regras para os padrões do **seu** projeto. Esta regra encontra `$queryRawUnsafe` e `$executeRawUnsafe` do Prisma chamados com algo que não seja uma string literal (template string com interpolação, concatenação, variável):

```yaml
# .semgrep/prisma-raw-unsafe.yml
rules:
  - id: prisma-raw-unsafe-dynamic-sql
    languages: [typescript, javascript]
    severity: ERROR
    message: >-
      SQL dinâmico passado para um método *Unsafe do Prisma. Isso permite SQL
      injection se qualquer parte vier do usuário. Use a template tag
      prisma.$queryRaw ou passe os valores como parâmetros posicionais.
    patterns:
      - pattern-either:
          - pattern: $DB.$queryRawUnsafe($QUERY, ...)
          - pattern: $DB.$executeRawUnsafe($QUERY, ...)
      - pattern-not: $DB.$queryRawUnsafe("...", ...)
      - pattern-not: $DB.$executeRawUnsafe("...", ...)
    metadata:
      cwe: "CWE-89: SQL Injection"
```

Como ler a regra:

- `$DB` e `$QUERY` são **metavariáveis** (sempre em maiúsculas): casam com qualquer expressão. Já `$queryRawUnsafe`, em minúsculas, não é metavariável: é o nome literal do método do Prisma.
- `...` casa com "zero ou mais argumentos".
- `pattern-either` aceita qualquer um dos dois métodos inseguros.
- `pattern-not` exclui chamadas cujo primeiro argumento é uma string literal fixa, como `$queryRawUnsafe("SELECT 1")` ou `$queryRawUnsafe("... WHERE id = $1", id)`, que são seguras.

Para rodar:

```bash
semgrep scan --config .semgrep/ --error
```

Exemplo de saída (resumida):

```
app/api/users/route.ts
   prisma-raw-unsafe-dynamic-sql
      SQL dinâmico passado para um método *Unsafe do Prisma. ...
        8┆ const users = await prisma.$queryRawUnsafe(query);
```

> [!TIP]
> O Semgrep também tem um modo de **taint** (`mode: taint`, com `pattern-sources`, `pattern-sinks` e `pattern-sanitizers`), que reporta só quando o dado vem de uma source. Isso reduz falsos positivos. O playground em semgrep.dev permite testar regras no navegador antes de usá-las.

## CodeQL

O CodeQL, do GitHub, trata o código como um **banco de dados**: ele extrai a estrutura do projeto (AST, fluxo de controle, fluxo de dados) e você escreve **consultas** em uma linguagem própria, a QL, para encontrar padrões. As consultas padrão do GitHub já trazem análise de taint interprocedural para dezenas de classes de vulnerabilidade.

Um exemplo mínimo de consulta, só para ilustrar a ideia:

```
import javascript

from CallExpr call
where call.getCalleeName() = "eval"
select call, "Uso de eval."
```

Na prática, você raramente escreve QL no começo. O caminho comum é o **GitHub code scanning**: em *Settings > Code security*, a opção "default setup" ativa o CodeQL com as consultas padrão, e os achados aparecem na aba *Security* e como comentários nos PRs. Também é possível rodar pela CLI:

```bash
codeql database create codeql-db --language=javascript-typescript
codeql database analyze codeql-db --format=sarif-latest --output=resultados.sarif
```

> [!NOTE]
> Em 2025, o code scanning com CodeQL é gratuito para repositórios **públicos** no GitHub. Para repositórios privados, exige licença paga do GitHub. Confira as condições atuais na documentação oficial.

## Outras ferramentas

### SonarQube

Plataforma de qualidade de código que inclui regras de segurança (*vulnerabilities* e *security hotspots*, estes últimos pedindo revisão humana). Tem versão auto-hospedada e versão em nuvem. É comum em empresas, frequentemente configurada como *quality gate* que bloqueia o merge.

### Bandit (Python)

SAST focado em Python, mantido pelo PyCQA. Exemplo de código que ele aponta:

```python
import subprocess

def ping(host: str):
    # B602: subprocess com shell=True -> command injection se host vier do usuário
    subprocess.call(f"ping -c 1 {host}", shell=True)
```

Versão corrigida: passar argumentos como lista, sem shell.

```python
def ping(host: str):
    subprocess.call(["ping", "-c", "1", host])
```

```bash
pip install bandit
bandit -r .
```

### gosec (Go)

Equivalente para Go. Aponta, por exemplo, SQL montado com `fmt.Sprintf` (G201) e credenciais hardcoded (G101).

```bash
gosec ./...
```

### eslint-plugin-security

Plugin de ESLint com regras para Node.js, como `detect-eval-with-expression`, `detect-child-process` e `detect-non-literal-fs-filename`. Roda na IDE, o que dá feedback imediato. Configuração em *flat config*:

```js
// eslint.config.mjs
import pluginSecurity from "eslint-plugin-security";

export default [
  pluginSecurity.configs.recommended,
];
```

> [!WARNING]
> Algumas regras do plugin, como `detect-object-injection`, geram muitos falsos positivos (qualquer `obj[chave]`). Ajuste ou desligue regras ruidosas em vez de ignorar o plugin inteiro.

## Limitações

O SAST é forte em falhas **sintáticas e de fluxo de dados**. É fraco em:

- **Autorização**: a ferramenta não sabe que `prisma.invoice.findUnique({ where: { id } })` deveria ter `userId: session.user.id`. Para ela, a consulta está perfeita. Veja [controle de acesso quebrado](/fundamentos/owasp-top-10/a01-controle-de-acesso-quebrado).
- **Lógica de negócio**: cupom aplicado duas vezes, quantidade negativa, etapa pulada.
- **Configuração e ambiente**: o que está no `.env` de produção, cabeçalhos do servidor, CORS definido na infraestrutura.
- **Código dinâmico**: muita metaprogramação, `require` com caminho calculado e frameworks com "mágica" confundem a análise.
- **Falsos positivos**: sanitizers que a ferramenta não conhece (por exemplo, um validador seu) fazem fluxos seguros parecerem perigosos.

## Fluxo de triagem

Quando um achado aparece, siga sempre os mesmos passos:

1. **Entenda a regra.** Leia a mensagem e a documentação da regra. Qual source, qual sink?
2. **Confirme o fluxo.** O dado realmente vem do usuário? Há validação no caminho que a ferramenta não reconheceu?
3. **Classifique**: verdadeiro positivo, falso positivo ou "verdadeiro, mas não explorável hoje".
4. **Verdadeiro positivo**: corrija e, se possível, adicione um teste de regressão.
5. **Falso positivo**: suprima **no ponto exato**, com justificativa (no Semgrep, um comentário `// nosemgrep: <id-da-regra>` na linha). Se a regra erra muito, ajuste a regra.
6. **"Não explorável hoje"**: prefira corrigir mesmo assim. Código muda, e o dado que hoje é constante amanhã pode vir de um formulário.

> [!IMPORTANT]
> Toda supressão deve ter um motivo escrito. Um `nosemgrep` sem comentário é uma dívida invisível que ninguém vai revisar.

## Para fixar

- [ ] Sei o que é AST e por que SAST é mais que `grep`.
- [ ] Sei explicar source, sink, sanitizer e propagação em taint analysis.
- [ ] Consigo rodar o Semgrep com regras do registry e com uma regra própria.
- [ ] Sei ativar o CodeQL pelo GitHub code scanning.
- [ ] Sei que SAST não encontra falhas de autorização nem de lógica de negócio.
- [ ] Faço triagem com justificativa escrita para cada supressão.

## Para ir além

- [Semgrep: documentação](https://semgrep.dev/docs/) e [escrevendo regras](https://semgrep.dev/docs/writing-rules/overview)
- [Semgrep Registry](https://semgrep.dev/r)
- [CodeQL: documentação](https://codeql.github.com/docs/)
- [GitHub code scanning](https://docs.github.com/en/code-security/code-scanning)
- [SonarQube: documentação](https://docs.sonarsource.com/sonarqube-server/latest/)
- [Bandit](https://bandit.readthedocs.io/)
- [gosec](https://github.com/securego/gosec)
- [eslint-plugin-security](https://github.com/eslint-community/eslint-plugin-security)
- [OWASP: Source Code Analysis Tools](https://owasp.org/www-community/Source_Code_Analysis_Tools)
