---
title: "A06: Design inseguro"
short: "A06: Design inseguro"
description: Falhas que nascem na concepção da funcionalidade, e não no código, e como a modelagem de ameaças evita que elas cheguem à produção.
order: 6
---

Design inseguro é a categoria das falhas que **nenhuma implementação perfeita corrige**, porque o
problema está na regra de negócio ou na arquitetura. Um fluxo de recuperação de senha baseado em
"qual o nome do seu primeiro animal?" é inseguro mesmo que o código esteja impecável. Um cupom de
desconto que pode ser aplicado infinitas vezes não é um bug de SQL, é uma regra que ninguém pensou
em limitar. A OWASP separa isso de "implementação insegura": design inseguro é a ausência do
controle certo; implementação insegura é o controle certo feito de forma errada.

> [!IMPORTANT]
> Design seguro começa antes do código, com a pergunta "como alguém pode abusar disto?". A
> ferramenta principal é a [modelagem de ameaças](/fundamentos/threat-modeling).

## Como aparece na prática

- **Falhas de lógica de negócio**: aplicar o mesmo cupom várias vezes, comprar com quantidade
  negativa e receber crédito, pular uma etapa do checkout chamando a etapa seguinte direto,
  confiar no preço enviado pelo cliente.
- **Ausência de limites**: sem rate limiting no envio de SMS (o atacante gera custo enviando milhares
  de códigos), sem limite de tentativas em códigos de verificação de 6 dígitos, sem limite de tamanho
  em uploads ou de itens por requisição.
- **Condições de corrida (race conditions)**: duas requisições simultâneas de saque passam pela
  verificação de saldo antes de qualquer uma debitar; um cupom de uso único é usado duas vezes.
- **Recuperação de conta fraca**: perguntas secretas, links de redefinição que não expiram, código
  de verificação enviado na própria resposta da API.
- **Confiança excessiva no cliente**: regras de negócio implementadas só no front-end, campos que
  definem permissões ou preços aceitos sem recalcular no servidor.
- **Multi-tenant sem isolamento planejado**: o `tenantId` não faz parte do modelo de dados e cada
  consulta "lembra" de filtrar, até a que esquece.

## Código vulnerável e código corrigido

### Confiar no preço do cliente

```ts
// VULNERÁVEL: o cliente manda o preço
"use server";
export async function finalizarCompra(itens: { produtoId: string; qtd: number; preco: number }[]) {
  const total = itens.reduce((s, i) => s + i.preco * i.qtd, 0);
  await cobrar(total);
}
```

```ts
// CORRIGIDO: o servidor busca o preço e valida a quantidade
"use server";
import { z } from "zod";

const Itens = z.array(
  z.object({ produtoId: z.string().uuid(), qtd: z.number().int().min(1).max(100) })
).min(1).max(50);

export async function finalizarCompra(entrada: unknown) {
  const itens = Itens.parse(entrada);
  const produtos = await prisma.produto.findMany({
    where: { id: { in: itens.map((i) => i.produtoId) }, ativo: true },
  });
  const precoPorId = new Map(produtos.map((p) => [p.id, p.precoCentavos]));
  const total = itens.reduce((s, i) => {
    const preco = precoPorId.get(i.produtoId);
    if (preco === undefined) throw new Error("Produto inválido");
    return s + preco * i.qtd;
  }, 0);
  await cobrar(total);
}
```

### Condição de corrida em cupom de uso único

```ts
// VULNERÁVEL: verificar e depois atualizar em passos separados
const cupom = await prisma.cupom.findUnique({ where: { codigo } });
if (!cupom || cupom.usado) throw new Error("Cupom inválido");
// ... duas requisições simultâneas chegam aqui ao mesmo tempo ...
await prisma.cupom.update({ where: { codigo }, data: { usado: true } });
```

```ts
// CORRIGIDO: operação atômica. A condição faz parte da escrita
const { count } = await prisma.cupom.updateMany({
  where: { codigo, usado: false },
  data: { usado: true },
});
if (count === 0) throw new Error("Cupom inválido ou já utilizado");
```

O mesmo princípio vale para saldo: `updateMany({ where: { id, saldo: { gte: valor } }, data: {
saldo: { decrement: valor } } })` e verificar o `count`. Para fluxos mais complexos, use transações
com nível de isolamento adequado ou restrições no banco (`UNIQUE`, `CHECK`).

### Limite de tentativas

```ts
// Ideia geral de rate limiting por usuário e por IP (use uma biblioteca e um store
// compartilhado, como Redis, em produção)
const tentativas = await limiter.consume(`verificar-codigo:${userId}`);
if (tentativas.excedeu) return new Response("Muitas tentativas", { status: 429 });
```

## Como detectar e testar

- **Modelagem de ameaças** no início de cada funcionalidade: o que pode dar errado, quem pode
  abusar, qual o impacto. Use STRIDE como roteiro (veja [threat modeling](/fundamentos/threat-modeling)).
- **Casos de abuso** (abuse cases): para cada história de usuário, escreva também "como atacante,
  eu quero...". Exemplo: "como atacante, quero usar o mesmo cupom em vários pedidos".
- **Teste manual de lógica**: valores negativos, zero, enormes; pular etapas; repetir requisições;
  mudar a ordem do fluxo; alterar campos que deveriam ser calculados pelo servidor.
- **Race conditions**: no Burp Repeater, envie várias requisições em paralelo (o recurso "send
  group in parallel") e veja se a regra de "uso único" se mantém.
- **Revisão de design** por outra pessoa antes de implementar fluxos sensíveis (pagamento,
  recuperação de conta, permissões).

> [!NOTE]
> Ferramentas automáticas (SAST, DAST) encontram pouco desta categoria, porque não conhecem as suas
> regras de negócio. Testes automatizados escritos por você são a melhor defesa contra regressões.
> Veja [testes de segurança como testes normais](/como-testar/testes-automatizados).

## Como prevenir

- Faça modelagem de ameaças para funcionalidades novas e mudanças em fluxos críticos.
- Escreva requisitos de segurança junto com os requisitos funcionais (o
  [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) ajuda).
- Recalcule no servidor tudo que importa: preços, totais, permissões, estados do fluxo.
- Defina limites: rate limiting, tamanho máximo, quantidade máxima, número de tentativas.
- Use operações atômicas, transações e restrições do banco para regras de unicidade e saldo.
- Modele o isolamento entre tenants e usuários no esquema de dados desde o início.
- Use padrões e bibliotecas consolidados (autenticação, pagamentos) em vez de reinventar.
- Escreva testes para os casos de abuso, não só para o caminho feliz.

## CWEs relacionadas

| CWE | Nome |
|---|---|
| [CWE-840](https://cwe.mitre.org/data/definitions/840.html) | Business Logic Errors (categoria) |
| [CWE-362](https://cwe.mitre.org/data/definitions/362.html) | Race Condition |
| [CWE-770](https://cwe.mitre.org/data/definitions/770.html) | Allocation of Resources Without Limits or Throttling |
| [CWE-602](https://cwe.mitre.org/data/definitions/602.html) | Client-Side Enforcement of Server-Side Security |
| [CWE-640](https://cwe.mitre.org/data/definitions/640.html) | Weak Password Recovery Mechanism for Forgotten Password |
| [CWE-799](https://cwe.mitre.org/data/definitions/799.html) | Improper Control of Interaction Frequency |

## Para fixar

- [ ] Sei a diferença entre design inseguro e implementação insegura.
- [ ] Faço a pergunta "como alguém pode abusar disto?" antes de implementar.
- [ ] Nunca confio em preços, totais ou estados enviados pelo cliente.
- [ ] Sei corrigir uma condição de corrida com uma atualização atômica no Prisma.
- [ ] Minhas funcionalidades sensíveis têm limites de uso e de tentativas.

## Para ir além

- [OWASP Top 10:2025 A06 Insecure Design](https://owasp.org/Top10/2025/A06_2025-Insecure_Design/)
- [OWASP Threat Modeling Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html)
- [OWASP Secure Product Design Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secure_Product_Design_Cheat_Sheet.html)
- [OWASP Abuse Case Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Abuse_Case_Cheat_Sheet.html)
- PortSwigger Academy: [Business logic vulnerabilities](https://portswigger.net/web-security/logic-flaws)
  e [Race conditions](https://portswigger.net/web-security/race-conditions)
