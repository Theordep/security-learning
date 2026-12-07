---
title: "A10: Tratamento incorreto de condições excepcionais"
short: "A10: Condições excepcionais"
description: O que acontece quando algo dá errado, de erros que deixam a porta aberta (fail open) a exceções que derrubam o servidor ou deixam dados pela metade.
order: 10
---

Esta é uma categoria nova na edição 2025. Ela trata do comportamento da aplicação quando algo
**sai do caminho feliz**: o banco não responde, um serviço externo dá timeout, um campo chega
vazio, uma exceção não é capturada. Se o sistema não foi pensado para essas situações, ele pode
**falhar aberto** (liberar acesso quando a verificação dá erro), vazar informação em mensagens de
erro, travar, ou deixar dados em um estado inconsistente. Atacantes provocam essas condições de
propósito, porque sabem que são as menos testadas.

> [!IMPORTANT]
> Regra de ouro: quando algo der errado em uma verificação de segurança, o sistema deve **negar**
> (fail closed), registrar o ocorrido e devolver uma resposta genérica.

## Como aparece na prática

- **Fail open**: a função que consulta permissões lança erro (banco fora do ar, timeout), o `catch`
  engole o erro e o código segue como se o usuário tivesse permissão.
- **Exceção não tratada derrubando o processo**: uma promise rejeitada sem tratamento ou um
  `JSON.parse` em entrada malformada derruba o servidor Node. Repetido, vira negação de serviço.
- **Estado inconsistente**: o débito na conta foi feito, o crédito falhou, e não houve transação ou
  compensação. Ou o pedido foi marcado como pago antes de a cobrança terminar.
- **Mensagens de erro reveladoras**: stack traces, SQL, caminhos de arquivos ou versões de
  bibliotecas na resposta (ligado a [A02](/fundamentos/owasp-top-10/a02-configuracao-incorreta)).
- **Valores inesperados**: `undefined`, `null`, `NaN`, strings vazias, arrays onde se espera objeto,
  números negativos ou enormes, que passam por verificações mal escritas.
- **Recursos não liberados**: conexões, arquivos ou locks que não são liberados quando ocorre erro,
  até esgotar o pool e parar a aplicação.
- **Erros diferentes para casos diferentes**: respostas distintas para "usuário não existe" e
  "senha errada" (enumeração, veja [A07](/fundamentos/owasp-top-10/a07-falhas-de-autenticacao)).

## Código vulnerável e código corrigido

### Fail open versus fail closed

```ts
// VULNERÁVEL: se a verificação der erro, o acesso é liberado
async function podeEditar(userId: string, docId: string): Promise<boolean> {
  try {
    const doc = await prisma.documento.findUnique({ where: { id: docId } });
    return doc!.donoId === userId;
  } catch {
    return true; // "para não travar o usuário"
  }
}
```

```ts
// CORRIGIDO: na dúvida, nega; o erro é registrado
async function podeEditar(userId: string, docId: string): Promise<boolean> {
  try {
    const doc = await prisma.documento.findUnique({ where: { id: docId } });
    return doc !== null && doc.donoId === userId;
  } catch (err) {
    logger.error({ err, userId, docId }, "falha ao verificar permissão");
    return false;
  }
}
```

Um caso parecido e comum: um serviço antifraude ou de rate limiting fica indisponível e o código
"pula" a verificação. Decida conscientemente (e documente) o que acontece quando cada dependência
falha.

### Comparações que falham com valores inesperados

```ts
// VULNERÁVEL: se o limite não estiver configurado, `valor > undefined` é sempre false,
// e qualquer valor passa
if (valor > Number(process.env.LIMITE_SAQUE)) throw new Error("Acima do limite");
```

```ts
// CORRIGIDO: valide a configuração e a entrada; trate o inválido como erro
const limite = Number(process.env.LIMITE_SAQUE);
if (!Number.isFinite(limite)) throw new Error("LIMITE_SAQUE não configurado");
const valorSeguro = z.number().positive().finite().parse(valor);
if (valorSeguro > limite) throw new Error("Acima do limite");
```

Note que `Number(undefined)` é `NaN`, e qualquer comparação com `NaN` resulta em `false`.

### Entrada malformada e tratamento central de erros

```ts
// VULNERÁVEL: JSON inválido lança exceção não tratada e devolve detalhes internos
export async function POST(req: Request) {
  const dados = JSON.parse(await req.text());
  // ...
}
```

```ts
// CORRIGIDO: entrada validada, erros esperados viram 400, inesperados viram 500 genérico
import { z } from "zod";

const Entrada = z.object({ nome: z.string().min(1).max(100) });

export async function POST(req: Request) {
  let corpo: unknown;
  try {
    corpo = await req.json();
  } catch {
    return Response.json({ erro: "JSON inválido" }, { status: 400 });
  }

  const resultado = Entrada.safeParse(corpo);
  if (!resultado.success) {
    return Response.json({ erro: "Dados inválidos" }, { status: 400 });
  }

  try {
    await processar(resultado.data);
    return Response.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "erro ao processar");
    return Response.json({ erro: "Erro interno" }, { status: 500 });
  }
}
```

### Operações que precisam acontecer juntas

```ts
// VULNERÁVEL: se o segundo update falhar, o dinheiro some
await prisma.conta.update({ where: { id: origem }, data: { saldo: { decrement: valor } } });
await prisma.conta.update({ where: { id: destino }, data: { saldo: { increment: valor } } });
```

```ts
// CORRIGIDO: transação. Ou as duas operações acontecem, ou nenhuma
await prisma.$transaction([
  prisma.conta.update({ where: { id: origem }, data: { saldo: { decrement: valor } } }),
  prisma.conta.update({ where: { id: destino }, data: { saldo: { increment: valor } } }),
]);
```

(Para impedir saldo negativo e condições de corrida, combine com as técnicas de
[A06: Design inseguro](/fundamentos/owasp-top-10/a06-design-inseguro).)

### Última linha de defesa no processo Node

```ts
// Registre e encerre de forma controlada; o orquestrador (Docker, PM2, Kubernetes) reinicia
process.on("unhandledRejection", (reason) => {
  logger.fatal({ reason }, "promise rejeitada sem tratamento");
  process.exit(1);
});
```

Isso não substitui o tratamento correto em cada ponto. Ele só garante que o erro fique registrado e
que o processo não continue em um estado desconhecido.

## Como detectar e testar

- Envie entradas malformadas: JSON inválido, campos ausentes, `null`, tipos trocados, strings
  enormes, números negativos, `NaN`, caracteres Unicode incomuns. Observe status, mensagens e se o
  serviço continua de pé.
- Simule falhas de dependências no ambiente de teste: derrube o banco ou o Redis, injete timeouts
  em serviços externos, e verifique se o sistema nega acesso em vez de liberar.
- Procure no código por `catch {}` vazios, `catch` que retornam `true` ou valores padrão permissivos,
  e operações relacionadas sem transação.
- SAST (Semgrep, CodeQL, ESLint com regras como `no-floating-promises` do typescript-eslint) aponta
  promises sem tratamento e exceções engolidas ([SAST](/ferramentas/sast)).
- [Fuzzing](/ferramentas/fuzzing) é especialmente bom para achar entradas que causam exceções
  inesperadas em parsers.

## Como prevenir

- Falhe fechado: em qualquer erro durante uma verificação de segurança, negue.
- Valide a entrada com schema no servidor e trate dados inválidos como erro 400, não como exceção.
- Tenha um tratador central de erros que registra o detalhe e devolve mensagem genérica.
- Nunca deixe `catch` vazio; registre ou propague o erro.
- Use transações para operações que precisam acontecer juntas.
- Libere recursos em `finally` (ou use APIs que fazem isso por você).
- Valide a configuração na inicialização; não aceite valores ausentes como padrão permissivo.
- Defina timeouts e limites para chamadas externas e decida o comportamento em caso de falha.
- Ative regras de lint para promises não tratadas e teste os caminhos de erro, não só o feliz.

## CWEs relacionadas

| CWE | Nome |
|---|---|
| [CWE-703](https://cwe.mitre.org/data/definitions/703.html) | Improper Check or Handling of Exceptional Conditions |
| [CWE-754](https://cwe.mitre.org/data/definitions/754.html) | Improper Check for Unusual or Exceptional Conditions |
| [CWE-755](https://cwe.mitre.org/data/definitions/755.html) | Improper Handling of Exceptional Conditions |
| [CWE-636](https://cwe.mitre.org/data/definitions/636.html) | Not Failing Securely ('Failing Open') |
| [CWE-248](https://cwe.mitre.org/data/definitions/248.html) | Uncaught Exception |
| [CWE-209](https://cwe.mitre.org/data/definitions/209.html) | Generation of Error Message Containing Sensitive Information |

Por ser uma categoria nova, confira a lista oficial de CWEs mapeadas na página da OWASP.

## Para fixar

- [ ] Sei a diferença entre falhar aberto e falhar fechado.
- [ ] Não tenho `catch` vazios nem `catch` que liberam acesso.
- [ ] Minhas rotas tratam JSON inválido e campos ausentes com 400, sem derrubar o servidor.
- [ ] Uso transações em operações que precisam acontecer juntas.
- [ ] Já testei o que acontece com a minha aplicação quando o banco fica indisponível.

## Para ir além

- [OWASP Top 10:2025 A10 Mishandling of Exceptional Conditions](https://owasp.org/Top10/2025/A10_2025-Mishandling_of_Exceptional_Conditions/)
- [OWASP Error Handling Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html)
- [OWASP Input Validation Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html)
- PortSwigger Academy: [Information disclosure](https://portswigger.net/web-security/information-disclosure)
  (mensagens de erro reveladoras) e [Business logic vulnerabilities](https://portswigger.net/web-security/logic-flaws)
  (tratamento inconsistente de entradas inesperadas)
