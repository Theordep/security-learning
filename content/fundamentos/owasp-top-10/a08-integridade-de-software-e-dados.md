---
title: "A08: Falhas de integridade de software e dados"
short: "A08: Integridade"
description: Confiar em código, atualizações ou dados sem verificar se foram alterados, de desserialização insegura a webhooks sem assinatura.
order: 8
---

Esta categoria trata de **confiar sem verificar**: carregar um script de uma CDN sem saber se ele
foi alterado, aceitar um webhook sem conferir a assinatura, desserializar um objeto vindo do
cliente, publicar um build que ninguém sabe exatamente de onde veio. Ela é parente próxima da
[A03: Cadeia de suprimentos](/fundamentos/owasp-top-10/a03-cadeia-de-suprimentos): a A03 olha para
**de onde** vêm os componentes, e a A08 olha para **como você verifica** que código e dados não
foram adulterados no caminho.

## Como aparece na prática

- **Script de terceiros sem verificação**: `<script src="https://cdn.exemplo.com/lib.js">` sem
  Subresource Integrity (SRI). Se a CDN for comprometida, o script malicioso roda em todas as
  páginas do seu site.
- **Webhook sem assinatura**: a rota `/api/webhooks/pagamento` marca pedidos como pagos para
  qualquer requisição que chegue com o formato certo. O atacante só precisa descobrir a URL.
- **Desserialização insegura**: bibliotecas que reconstroem objetos com funções a partir de texto
  (como `node-serialize`, que teve uma falha conhecida de execução de código) ou que aceitam tipos
  arbitrários permitem executar código ao desserializar dados do atacante.
- **Prototype pollution**: fazer merge profundo de JSON do usuário em objetos permite enviar
  `{"__proto__": {"isAdmin": true}}` e alterar o comportamento de todos os objetos da aplicação.
- **Dados críticos no cliente sem assinatura**: guardar `{ role: "admin" }` ou o preço em um cookie
  ou `localStorage` e confiar nele de volta.
- **Pipeline de CI/CD sem controle**: qualquer pessoa com acesso ao repositório consegue alterar o
  workflow e publicar em produção; artefatos de build não são verificados antes do deploy.
- **Atualizações automáticas sem verificação**: baixar e executar binários ou plugins sem checar
  assinatura ou hash.

## Código vulnerável e código corrigido

### Webhook sem verificação de assinatura

```ts
// app/api/webhooks/pagamento/route.ts  (VULNERÁVEL)
export async function POST(req: Request) {
  const evento = await req.json();
  if (evento.tipo === "pagamento.aprovado") {
    await prisma.pedido.update({ where: { id: evento.pedidoId }, data: { pago: true } });
  }
  return new Response("ok");
}
```

```ts
// app/api/webhooks/pagamento/route.ts  (CORRIGIDO)
import { createHmac, timingSafeEqual } from "node:crypto";

export async function POST(req: Request) {
  const corpo = await req.text(); // a assinatura é calculada sobre o corpo bruto
  const assinatura = req.headers.get("x-assinatura") ?? "";
  const esperada = createHmac("sha256", process.env.WEBHOOK_SECRET!).update(corpo).digest("hex");

  const a = Buffer.from(assinatura);
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return new Response("Assinatura inválida", { status: 401 });
  }

  const evento = JSON.parse(corpo);
  // Idealmente: rejeitar eventos antigos (timestamp) e já processados (id do evento)
  if (evento.tipo === "pagamento.aprovado") {
    await prisma.pedido.update({ where: { id: evento.pedidoId }, data: { pago: true } });
  }
  return new Response("ok");
}
```

> [!TIP]
> Cada provedor (Stripe, Mercado Pago, GitHub e outros) define o próprio header e formato de
> assinatura, e a maioria oferece uma função pronta no SDK. Use a do SDK e siga a documentação do
> provedor; o código acima mostra apenas a ideia.

### Subresource Integrity

```
<!-- VULNERÁVEL: qualquer alteração no arquivo da CDN é executada -->
<script src="https://cdn.exemplo.com/lib@1.2.3/lib.min.js"></script>

<!-- CORRIGIDO: o navegador só executa se o hash bater -->
<script
  src="https://cdn.exemplo.com/lib@1.2.3/lib.min.js"
  integrity="sha384-HASH_DO_ARQUIVO_AQUI"
  crossorigin="anonymous"
></script>
```

Em aplicações Next.js, a alternativa mais simples costuma ser instalar a biblioteca pelo npm (com
lockfile) e deixar o bundler empacotá-la, em vez de carregar de CDN.

### Prototype pollution em merge

```ts
// VULNERÁVEL: merge profundo ingênuo de dados do usuário
function merge(alvo: any, origem: any) {
  for (const chave in origem) {
    if (typeof origem[chave] === "object") {
      alvo[chave] ??= {};
      merge(alvo[chave], origem[chave]);
    } else {
      alvo[chave] = origem[chave];
    }
  }
}
merge(config, JSON.parse(req.body)); // {"__proto__": {"isAdmin": true}}
```

```ts
// CORRIGIDO: valide com schema e copie só os campos esperados
const Preferencias = z.object({ tema: z.enum(["claro", "escuro"]), idioma: z.string().max(10) });
const prefs = Preferencias.parse(req.body);
```

Se precisar de mapas com chaves arbitrárias, use `Map` ou `Object.create(null)`.

### Desserialização

```ts
// VULNERÁVEL: biblioteca que desserializa funções e tipos arbitrários
import serialize from "node-serialize";
const obj = serialize.unserialize(req.cookies.perfil);

// CORRIGIDO: JSON puro + validação de schema; dados de sessão ficam no servidor
const perfil = PerfilSchema.parse(JSON.parse(req.cookies.perfil ?? "{}"));
```

## Como detectar e testar

- Liste toda entrada que o sistema "confia": webhooks, cookies com dados, scripts externos,
  artefatos de build, callbacks de integrações. Para cada um, pergunte: como sei que isso não foi
  alterado?
- Envie um webhook falso (sem assinatura ou com assinatura errada) para o seu ambiente e veja se
  ele é aceito.
- Teste `__proto__` e `constructor.prototype` em corpos JSON.
- SAST encontra desserialização insegura, `merge` com entrada do usuário e scripts sem SRI
  ([SAST](/ferramentas/sast)); SCA aponta bibliotecas com prototype pollution conhecido
  ([SCA](/ferramentas/sca)).
- Revise permissões do CI: quem pode alterar workflows, aprovar deploys e acessar segredos.

## Como prevenir

- Verifique assinaturas de webhooks, com comparação em tempo constante e proteção contra replay.
- Use SRI em scripts e estilos de CDN, ou empacote as dependências.
- Não desserialize dados não confiáveis com formatos que reconstroem tipos ou funções; use JSON e
  valide com schema.
- Não guarde dados críticos no cliente sem assinatura; prefira mantê-los no servidor.
- Evite merge profundo de entrada do usuário; valide e copie apenas os campos esperados.
- Proteja o pipeline: branch protegida, revisão obrigatória, segredos com menor privilégio,
  ambientes de deploy com aprovação.
- Considere assinar artefatos e gerar proveniência de build (por exemplo, seguindo o SLSA e usando
  o Sigstore); veja [cadeia de suprimentos](/fundamentos/cadeia-de-suprimentos).

## CWEs relacionadas

| CWE | Nome |
|---|---|
| [CWE-345](https://cwe.mitre.org/data/definitions/345.html) | Insufficient Verification of Data Authenticity |
| [CWE-502](https://cwe.mitre.org/data/definitions/502.html) | Deserialization of Untrusted Data |
| [CWE-353](https://cwe.mitre.org/data/definitions/353.html) | Missing Support for Integrity Check |
| [CWE-829](https://cwe.mitre.org/data/definitions/829.html) | Inclusion of Functionality from Untrusted Control Sphere |
| [CWE-1321](https://cwe.mitre.org/data/definitions/1321.html) | Prototype Pollution |
| [CWE-565](https://cwe.mitre.org/data/definitions/565.html) | Reliance on Cookies without Validation and Integrity Checking |

## Para fixar

- [ ] Meus webhooks verificam assinatura antes de processar o evento.
- [ ] Sei o que é SRI e quando usar.
- [ ] Sei o que é prototype pollution e como um merge ingênuo causa o problema.
- [ ] Não desserializo dados não confiáveis com bibliotecas que reconstroem funções ou tipos.
- [ ] Sei quem pode alterar o pipeline de deploy do meu projeto.

## Para ir além

- [OWASP Top 10:2025 A08 Software or Data Integrity Failures](https://owasp.org/Top10/2025/A08_2025-Software_or_Data_Integrity_Failures/)
- [OWASP Deserialization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Deserialization_Cheat_Sheet.html)
- [OWASP Third Party JavaScript Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Third_Party_Javascript_Management_Cheat_Sheet.html)
- [OWASP Prototype Pollution Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Prototype_Pollution_Prevention_Cheat_Sheet.html)
- [OWASP CI/CD Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/CI_CD_Security_Cheat_Sheet.html)
- PortSwigger Academy: [Insecure deserialization](https://portswigger.net/web-security/deserialization)
  e [Prototype pollution](https://portswigger.net/web-security/prototype-pollution)
