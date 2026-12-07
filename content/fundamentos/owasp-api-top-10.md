---
title: OWASP API Security Top 10 (2023)
short: OWASP API Top 10
description: Os dez riscos mais críticos em APIs, com exemplos de requisição e correções em TypeScript.
order: 2
---

Uma aplicação Next.js moderna é, no fundo, um front-end conversando com uma API (rotas
`app/api`, Server Actions, um back-end Node separado). O atacante não precisa usar a sua tela:
ele abre o DevTools, copia a requisição e começa a trocar IDs, campos e parâmetros. O
**OWASP API Security Top 10** lista os riscos que mais aparecem nesse cenário. A edição atual
é a de **2023** (confira em [owasp.org/API-Security](https://owasp.org/API-Security/) se saiu
uma mais nova).

## Diferenças em relação ao Top 10 web

O [OWASP Top 10](/fundamentos/owasp-top-10) cobre aplicações web em geral. A lista de APIs é um
recorte com outra ênfase:

- **Autorização aparece três vezes**: no nível do objeto (API1), da propriedade (API3) e da
  função (API5). Em APIs, quem decide o que o usuário vê não é a tela, é o servidor, e é aí que
  os bugs acontecem.
- **Injeção não tem item próprio** em 2023 (tinha em 2019). Ela continua existindo, mas é
  tratada no Top 10 web e na [CWE Top 25](/fundamentos/cwe-top-25).
- Há itens que não existem no Top 10 web: **consumo irrestrito de recursos** (API4),
  **fluxos de negócio sensíveis** (API6), **inventário de APIs** (API9) e
  **consumo inseguro de APIs de terceiros** (API10).

> [!IMPORTANT]
> Os itens API1, API3 e API5 são todos variações da mesma pergunta: "o servidor verificou se
> **este usuário** pode fazer **esta ação** sobre **este dado**?". Se você só lembrar de uma
> coisa desta página, lembre dessa.

## API1: Broken Object Level Authorization (BOLA)

A API recebe o ID de um objeto e devolve ou altera esse objeto **sem verificar se ele pertence
ao usuário autenticado**. É o mesmo bug que no mundo web se chama IDOR.

```http
GET /api/clientes/1043 HTTP/1.1
Cookie: session=sessao-do-usuario-A
```

O usuário A troca `1043` por `1044` e recebe o cliente de outra empresa. A correção é sempre
filtrar a consulta pelo dono ou pelo tenant. Veja o código completo, vulnerável e corrigido,
em [IDOR e BOLA](/fundamentos/autenticacao-autorizacao#idor-e-bola).

> [!TIP]
> IDs aleatórios (UUID) dificultam adivinhar, mas **não corrigem** BOLA. IDs vazam em URLs,
> logs, e-mails e respostas de outras rotas. A verificação de dono é obrigatória.

## API2: Broken Authentication

Falhas no mecanismo de autenticação: login sem proteção contra força bruta, tokens sem
expiração, JWT aceitando `alg: none`, recuperação de senha com token previsível, endpoints
internos que não exigem autenticação nenhuma.

```http
POST /api/auth/login HTTP/1.1
Content-Type: application/json

{"email": "admin@empresa.com", "password": "tentativa-0001"}
```

Se a API aceita milhares dessas requisições por minuto sem bloqueio, um ataque de
*credential stuffing* (senhas vazadas de outros sites) vai funcionar em alguma conta. Veja
[Criptografia aplicada](/fundamentos/criptografia-aplicada) (senhas e JWT) e
[Autenticação e autorização](/fundamentos/autenticacao-autorizacao).

## API3: Broken Object Property Level Authorization

Junta dois problemas que eram separados em 2019:

- **Exposição excessiva de dados**: a API devolve o objeto inteiro (com `passwordHash`,
  `isAdmin`, dados internos) e confia que o front-end vai esconder o que não deve aparecer.
- **Mass assignment**: a API aceita o corpo da requisição inteiro e grava no banco, incluindo
  campos que o usuário não deveria poder alterar.

```http
PATCH /api/usuarios/me HTTP/1.1
Content-Type: application/json

{"nome": "Pedro", "role": "ADMIN", "tenantId": "outra-empresa"}
```

Código vulnerável:

```ts
// app/api/usuarios/me/route.ts
export async function PATCH(req: Request) {
  const session = await getSession();
  const body = await req.json();
  // Grava qualquer campo enviado: role, tenantId, emailVerified...
  const user = await prisma.user.update({
    where: { id: session.userId },
    data: body,
  });
  return Response.json(user); // devolve passwordHash junto
}
```

Código corrigido, com **allowlist** de entrada (zod) e de saída (`select`):

```ts
import { z } from "zod";

const UpdateMeSchema = z
  .object({
    nome: z.string().min(1).max(100),
    telefone: z.string().max(20).optional(),
  })
  .strict(); // rejeita campos desconhecidos em vez de ignorá-los

export async function PATCH(req: Request) {
  const session = await getSession();
  const parsed = UpdateMeSchema.safeParse(await req.json());
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const user = await prisma.user.update({
    where: { id: session.userId },
    data: parsed.data, // só os campos permitidos
    select: { id: true, nome: true, telefone: true, email: true },
  });
  return Response.json(user);
}
```

> [!WARNING]
> Esconder um campo no formulário não é controle de acesso. O atacante não usa o seu
> formulário.

## API4: Unrestricted Resource Consumption

A API não limita quanto recurso cada requisição ou cada cliente pode consumir: CPU, memória,
banda, chamadas pagas (SMS, e-mail, APIs de IA). O resultado pode ser indisponibilidade ou uma
conta de nuvem enorme.

Exemplos: `GET /api/clientes?limit=1000000`, upload de arquivo de 5 GB, envio ilimitado de
SMS de verificação, uma consulta GraphQL profundamente aninhada.

```ts
const ListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20), // teto explícito
});
```

Combine limites de paginação, tamanho máximo de corpo e de upload, timeouts e
[rate limiting](/fundamentos/autenticacao-autorizacao#rate-limiting-e-força-bruta).

## API5: Broken Function Level Authorization

O usuário comum consegue chamar **funções** administrativas: a rota existe, o botão só não
aparece na tela dele.

```http
DELETE /api/admin/usuarios/87 HTTP/1.1
Cookie: session=sessao-de-usuario-comum
```

A correção é verificar o papel/permissão **no servidor, em toda rota sensível**, de
preferência de forma centralizada (um helper `requirePermission("usuarios:excluir")` ou um
middleware), e negar por padrão.

## API6: Unrestricted Access to Sensitive Business Flows

O código funciona exatamente como foi escrito, mas um fluxo de negócio pode ser **abusado em
escala por automação**: comprar todo o estoque de um lançamento para revender, criar milhares
de contas para ganhar um bônus de indicação, reservar todos os horários de uma agenda sem
pagar.

Não é um bug técnico clássico, por isso ferramentas raramente acham. A mitigação vem da
modelagem: identificar os fluxos sensíveis e aplicar limites por conta/dispositivo, detecção
de automação, CAPTCHA em pontos específicos, atrasos e revisão manual quando fizer sentido.
Veja [Modelagem de ameaças](/fundamentos/threat-modeling).

## API7: Server Side Request Forgery (SSRF)

A API busca uma URL fornecida pelo usuário (webhook, "importar avatar por link", preview de
link) e o atacante aponta essa URL para dentro da sua rede.

```http
POST /api/integracoes/webhook HTTP/1.1
Content-Type: application/json

{"url": "http://169.254.169.254/latest/meta-data/"}
```

O endereço acima é o serviço de metadados de instâncias em nuvem, que pode devolver
credenciais. Mitigações: allowlist de domínios quando possível, resolver o DNS e bloquear IPs
privados, de loopback e link-local, não seguir redirecionamentos automaticamente, e não
devolver a resposta bruta ao usuário.

```ts
const ALLOWED_HOSTS = new Set(["hooks.slack.com", "api.parceiro.com.br"]);

function assertAllowedUrl(raw: string) {
  const url = new URL(raw);
  if (url.protocol !== "https:" || !ALLOWED_HOSTS.has(url.hostname)) {
    throw new Error("URL não permitida");
  }
  return url;
}

await fetch(assertAllowedUrl(input.url), { redirect: "error" });
```

## API8: Security Misconfiguration

Configurações inseguras em qualquer camada: CORS refletindo qualquer origem com credenciais,
stack traces e mensagens de erro detalhadas em produção, cabeçalhos de segurança ausentes,
métodos HTTP desnecessários habilitados, TLS ausente entre serviços, modo debug ligado.

Mitigações: configuração revisada e versionada, ambientes de produção sem debug, respostas de
erro genéricas para o cliente (detalhes só no log), e varredura automática com as ferramentas
de [IaC e containers](/ferramentas/iac-e-containers) e [DAST](/ferramentas/dast).

## API9: Improper Inventory Management

Você não pode proteger o que não sabe que existe. Versões antigas (`/api/v1` esquecida ao
lado da `/api/v2` corrigida), ambientes de staging expostos com dados reais, endpoints de
debug, documentação desatualizada.

```http
GET /api/v1/clientes/1044 HTTP/1.1
```

A v2 corrigiu o BOLA, mas a v1 ainda está no ar. Mitigações: manter inventário (OpenAPI
atualizado) de todas as rotas e ambientes, desligar versões antigas com prazo definido e
aplicar as mesmas proteções a todos os ambientes que tocam dados reais.

## API10: Unsafe Consumption of APIs

Desenvolvedores tendem a confiar mais em dados vindos de APIs de terceiros do que em dados
do usuário. Mas se o parceiro for comprometido, ou se a resposta passar por um canal inseguro,
esses dados viram entrada maliciosa.

Exemplos: gravar no banco o retorno de um CEP/CNPJ sem validar, seguir redirecionamentos de
uma API externa, renderizar HTML vindo de um serviço de terceiros.

```ts
const CnpjResponse = z.object({
  razaoSocial: z.string().max(200),
  situacao: z.enum(["ATIVA", "BAIXADA", "SUSPENSA", "INAPTA", "NULA"]),
});

const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
const dados = CnpjResponse.parse(await res.json()); // valida como se fosse input do usuário
```

## Para fixar

- [ ] Toda rota que recebe um ID filtra a consulta pelo dono ou tenant (API1).
- [ ] Entrada validada com schema `.strict()` e saída com `select` explícito (API3).
- [ ] Paginação com teto, limite de corpo/upload, timeouts e rate limiting (API4).
- [ ] Permissão verificada no servidor em toda rota administrativa (API5).
- [ ] Fluxos de negócio sensíveis identificados e limitados (API6).
- [ ] URLs fornecidas pelo usuário passam por allowlist e não alcançam a rede interna (API7).
- [ ] Inventário de rotas, versões e ambientes atualizado (API9).
- [ ] Respostas de APIs de terceiros validadas como entrada não confiável (API10).

## Para ir além

- [OWASP API Security Top 10 (2023)](https://owasp.org/API-Security/editions/2023/en/0x11-t10/)
- [OWASP API Security Project](https://owasp.org/www-project-api-security/)
- [OWASP Mass Assignment Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html)
- [OWASP SSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html)
- [PortSwigger: API testing](https://portswigger.net/web-security/api-testing)
- [PortSwigger: SSRF](https://portswigger.net/web-security/ssrf)
- Neste guia: [Testes de API](/ferramentas/testes-de-api)
