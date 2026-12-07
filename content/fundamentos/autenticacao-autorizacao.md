---
title: Autenticação e autorização
description: "Sessões, cookies, CSRF, CORS, OAuth2/OIDC e o bug mais comum em APIs: IDOR/BOLA."
order: 6
---

Esta é a página mais importante da seção. A maior parte dos bugs graves em aplicações web e
APIs modernas não é uma injeção sofisticada: é um endpoint que **funciona perfeitamente**, mas
não verifica se o usuário logado tem direito àquele dado. Aqui você vai entender os mecanismos
de login e sessão, as proteções do navegador (cookies, CSRF, CORS), o OAuth2/OIDC e, por fim,
como escrever autorização que não vaza.

## Autenticação vs. autorização

- **Autenticação (authn)**: *quem é você?* Login, senha, MFA, "Entrar com Google".
- **Autorização (authz)**: *o que você pode fazer?* Ler este cliente, excluir aquele usuário,
  ver o relatório da outra filial.

Autenticação acontece uma vez por sessão. Autorização precisa acontecer **em toda requisição,
para todo recurso**. Por isso é onde mais se erra.

> [!IMPORTANT]
> Estar logado não significa poder fazer qualquer coisa. Toda rota precisa responder às duas
> perguntas: o usuário está autenticado? E **este** usuário pode fazer **esta** ação sobre
> **este** recurso?

## Sessões vs. tokens

| | Sessão no servidor | Token autocontido (JWT) |
|---|---|---|
| O que o cliente guarda | Um ID aleatório e opaco (cookie) | O token com as claims assinadas |
| Onde está o estado | No servidor (banco, Redis) | No próprio token |
| Revogar (logout, conta bloqueada) | Simples: apague a sessão | Difícil: o token vale até expirar |
| Escala entre serviços | Precisa de armazenamento compartilhado | Qualquer serviço com a chave valida |
| Uso típico | Aplicação web monolítica, Next.js | APIs entre serviços, clientes mobile, OIDC |

Para uma aplicação Next.js com front e back no mesmo domínio, sessão em cookie costuma ser a
escolha mais simples e segura. Se usar JWT, veja os cuidados em
[Criptografia aplicada](/fundamentos/criptografia-aplicada#jwt).

## Cookies e suas flags

```http
Set-Cookie: session=3f9a...; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=28800
```

| Flag | O que faz | Protege contra |
|---|---|---|
| `HttpOnly` | JavaScript não consegue ler o cookie (`document.cookie`) | Roubo de sessão via XSS |
| `Secure` | Cookie só é enviado por HTTPS | Interceptação na rede |
| `SameSite=Lax` | Não envia o cookie em requisições cross-site, exceto navegação de nível superior com GET | A maior parte do CSRF |
| `SameSite=Strict` | Nunca envia em requisições cross-site | CSRF, com custo de UX (links externos chegam "deslogados") |
| `SameSite=None` | Sempre envia (exige `Secure`) | Nada; use só se precisar de contexto cross-site |

Prefixos ajudam: um cookie chamado `__Host-session` só é aceito pelo navegador se tiver
`Secure`, `Path=/` e nenhum `Domain`, o que impede subdomínios de sobrescrevê-lo.

## CSRF

**Cross-Site Request Forgery**: um site malicioso faz o navegador da vítima enviar uma
requisição para o seu site, e o navegador anexa o cookie de sessão automaticamente.

```html
<!-- em site-malicioso.com -->
<form action="https://crm.exemplo.com/api/usuarios/convidar" method="POST">
  <input type="hidden" name="email" value="atacante@mal.com" />
  <input type="hidden" name="role" value="ADMIN" />
</form>
<script>document.forms[0].submit()</script>
```

Se a vítima estiver logada e o cookie não tiver `SameSite`, o convite é criado com as
permissões dela. Defesas, em camadas:

1. **`SameSite=Lax` ou `Strict`** nos cookies de sessão (os navegadores modernos já tratam
   cookies sem `SameSite` como `Lax` por padrão, mas não dependa disso).
2. **Nunca altere estado com GET.**
3. **Token anti-CSRF** (*synchronizer token* ou *double submit cookie*) em formulários e
   requisições que alteram estado.
4. **Verificação de `Origin`/`Referer`** no servidor.

> [!NOTE]
> **Server Actions do Next.js** só aceitam POST e comparam o cabeçalho `Origin` com o host da
> requisição, rejeitando chamadas de outras origens. Se você usa proxy ou domínios extras,
> configure `serverActions.allowedOrigins` no `next.config` em vez de desligar a verificação.
> Route Handlers (`app/api/.../route.ts`) **não** têm essa proteção automática: você é
> responsável por ela.

## CORS

**Cross-Origin Resource Sharing** é um mecanismo para **relaxar** a *Same-Origin Policy* do
navegador. Por padrão, um script em `site-a.com` não consegue ler respostas de `api.site-b.com`.
O CORS permite que o servidor diga ao navegador: "pode deixar `site-a.com` ler minhas respostas".

O que CORS **não** é:

- **Não é uma proteção do servidor.** Ele só é aplicado pelo navegador. `curl`, Postman e
  scripts de atacante ignoram CORS completamente.
- **Não impede a requisição de chegar.** Em muitos casos (requisições "simples"), o navegador
  envia a requisição e só bloqueia a *leitura* da resposta. Por isso CORS não substitui a
  proteção contra CSRF.

O erro perigoso é refletir qualquer origem junto com credenciais:

```ts
// Vulnerável: qualquer site lê as respostas autenticadas do usuário
res.headers.set("Access-Control-Allow-Origin", req.headers.get("origin") ?? "*");
res.headers.set("Access-Control-Allow-Credentials", "true");
```

```ts
// Corrigido: allowlist explícita
const ALLOWED = new Set(["https://app.exemplo.com", "https://admin.exemplo.com"]);
const origin = req.headers.get("origin");
if (origin && ALLOWED.has(origin)) {
  res.headers.set("Access-Control-Allow-Origin", origin);
  res.headers.set("Access-Control-Allow-Credentials", "true");
  res.headers.set("Vary", "Origin");
}
```

> [!TIP]
> Se o front e a API estão no mesmo domínio (o caso comum em Next.js), você provavelmente
> **não precisa de CORS nenhum**. Não adicione `cors()` "por garantia".

## OAuth2 e OpenID Connect

- **OAuth2** é um protocolo de **autorização delegada**: o usuário permite que um aplicativo
  acesse recursos dele em outro serviço (ler a agenda do Google) sem entregar a senha.
- **OpenID Connect (OIDC)** é uma camada sobre o OAuth2 para **autenticação**: "Entrar com
  Google". Ele adiciona o **ID token**, um JWT que diz quem é o usuário.

### Papéis

| Papel | Quem é no "Entrar com Google" |
|---|---|
| Resource Owner | O usuário |
| Client | A sua aplicação |
| Authorization Server | O servidor de login do Google |
| Resource Server | A API do Google que guarda os dados |

### Authorization Code com PKCE

É o fluxo recomendado hoje para praticamente todos os tipos de cliente:

1. Sua aplicação gera um `code_verifier` aleatório, calcula
   `code_challenge = BASE64URL(SHA256(code_verifier))` e um `state` aleatório.
2. Redireciona o usuário para o servidor de autorização com `client_id`, `redirect_uri`,
   `scope`, `state` e `code_challenge`.
3. O usuário faz login e consente.
4. O servidor redireciona de volta para `redirect_uri` com um `code` e o mesmo `state`.
5. Sua aplicação confere o `state` e troca o `code` + `code_verifier` por tokens, em uma
   chamada servidor a servidor.
6. Com OIDC, valida o ID token (assinatura, `iss`, `aud`, `exp`, `nonce`).

O PKCE garante que só quem iniciou o fluxo consegue trocar o `code`, mesmo que ele seja
interceptado.

### Erros comuns

- **Validação fraca de `redirect_uri`**: aceitar qualquer URL que "comece com" o domínio
  permite redirecionar o `code` para o atacante. O servidor deve comparar a URL exata.
- **Sem `state`** (ou sem PKCE): permite CSRF no login, ligando a conta da vítima à do
  atacante.
- **Usar o access token como prova de identidade**: o access token é para chamar APIs; ele
  pode ter sido emitido para *outro* client. Identidade vem do ID token validado (incluindo
  `aud` igual ao seu `client_id`).
- **Fluxo implícito** (tokens direto na URL): está obsoleto. Use Authorization Code com PKCE.

> [!TIP]
> Não implemente OAuth à mão. Use uma biblioteca certificada ou um provedor (Auth.js, Clerk,
> Auth0, Keycloak, Supabase Auth) e entenda o fluxo para configurá-lo corretamente.

## IDOR e BOLA

**IDOR** (*Insecure Direct Object Reference*) e **BOLA** (*Broken Object Level Authorization*,
o [API1 do OWASP API Top 10](/fundamentos/owasp-api-top-10#api1-broken-object-level-authorization-bola))
são nomes para o mesmo bug: o servidor recebe o identificador de um recurso e o devolve ou
altera **sem verificar se ele pertence ao usuário**.

Código vulnerável, muito comum em código gerado às pressas ou por IA:

```ts
// app/api/clientes/[id]/route.ts
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return new Response("Não autenticado", { status: 401 });

  const { id } = await params;
  // Autenticou, mas não autorizou: qualquer usuário logado lê qualquer cliente
  const cliente = await prisma.cliente.findUnique({ where: { id } });
  return Response.json(cliente);
}
```

Código corrigido, com a consulta **escopada pelo tenant** do usuário:

```ts
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return new Response("Não autenticado", { status: 401 });

  const { id } = await params;
  const cliente = await prisma.cliente.findFirst({
    where: { id, tenantId: session.tenantId }, // ou ownerId: session.userId
    select: { id: true, nome: true, email: true, telefone: true },
  });
  // 404 em vez de 403: não confirma que o recurso existe para outro tenant
  if (!cliente) return new Response("Não encontrado", { status: 404 });
  return Response.json(cliente);
}
```

O mesmo vale para `update` e `delete`. Com o Prisma, use `updateMany`/`deleteMany` com o filtro
de dono e confira a contagem, ou busque primeiro com o filtro:

```ts
const { count } = await prisma.cliente.updateMany({
  where: { id, tenantId: session.tenantId },
  data: parsed.data,
});
if (count === 0) return new Response("Não encontrado", { status: 404 });
```

### Centralizando a autorização

Repetir `tenantId: session.tenantId` em cada rota funciona, até alguém esquecer uma. Padrões
que reduzem o risco:

```ts
// lib/authz.ts
type Action = "cliente:ler" | "cliente:editar" | "cliente:excluir" | "usuario:gerenciar";

const PERMISSIONS: Record<Role, Action[]> = {
  ADMIN: ["cliente:ler", "cliente:editar", "cliente:excluir", "usuario:gerenciar"],
  VENDEDOR: ["cliente:ler", "cliente:editar"],
  LEITURA: ["cliente:ler"],
};

export async function requireUser(action: Action) {
  const session = await getSession();
  if (!session) throw new HttpError(401, "Não autenticado");
  if (!PERMISSIONS[session.role].includes(action)) throw new HttpError(403, "Proibido");
  return session;
}

// Repositório que SEMPRE aplica o escopo do tenant
export function clientesDo(session: { tenantId: string }) {
  return {
    buscar: (id: string) =>
      prisma.cliente.findFirst({ where: { id, tenantId: session.tenantId } }),
    listar: () => prisma.cliente.findMany({ where: { tenantId: session.tenantId } }),
  };
}
```

```ts
// Na rota: impossível esquecer o filtro, porque não há outro caminho
const session = await requireUser("cliente:ler");
const cliente = await clientesDo(session).buscar(id);
```

Outras opções: extensões do Prisma Client (`$extends`) que injetam o filtro de tenant, ou
Row-Level Security do Postgres como segunda camada.

> [!WARNING]
> O teste que encontra IDOR é simples e deve ser automatizado: crie dois usuários de tenants
> diferentes e verifique que A recebe 404 ao acessar o recurso de B. Veja
> [Testes de segurança como testes normais](/como-testar/testes-automatizados).

## RBAC vs. ABAC

- **RBAC** (*Role-Based Access Control*): permissões ligadas a papéis (admin, vendedor,
  leitura). Simples de entender e auditar. É o exemplo acima.
- **ABAC** (*Attribute-Based Access Control*): a decisão usa atributos do usuário, do recurso
  e do contexto. "Vendedor pode editar clientes **da própria carteira**, em horário comercial."
  Mais expressivo, mais complexo.

Na prática, a maioria dos sistemas usa RBAC para as funções e regras de atributo (dono,
tenant, equipe) para os objetos. O importante é que a regra esteja **no servidor**, em **um
lugar só**, e **negue por padrão**.

## Isolamento multi-tenant

Em um CRM onde várias empresas compartilham o mesmo banco, vazar dados entre tenants é o pior
cenário possível. Cuidados:

- `tenantId` vem **sempre da sessão**, nunca do corpo, da query string ou de um cabeçalho
  enviado pelo cliente.
- Toda tabela com dados de cliente tem `tenantId`, e toda consulta filtra por ele (inclusive
  `count`, buscas, exportações, relatórios e jobs em segundo plano).
- Índices únicos incluem o tenant (`@@unique([tenantId, email])`), senão o erro de "e-mail já
  existe" vaza informação de outro tenant.
- Arquivos em storage ficam em prefixos por tenant, com URLs assinadas e de curta duração.
- Considere Row-Level Security no Postgres como rede de segurança.

## Rate limiting e força bruta

Sem limite de tentativas, um atacante testa milhares de senhas (força bruta) ou senhas vazadas
de outros sites (*credential stuffing*) contra o seu login. O mesmo vale para códigos de MFA,
tokens de redefinição de senha e qualquer endpoint caro.

- Limite por IP **e** por conta (o atacante pode usar muitos IPs).
- Aumente o atraso progressivamente ou bloqueie temporariamente após falhas seguidas.
- Responda com a mesma mensagem e em tempo parecido para "usuário não existe" e "senha
  errada", para não permitir enumeração de usuários.
- Em produção com várias instâncias, guarde os contadores em armazenamento compartilhado
  (Redis, por exemplo), não em memória.

## MFA

Autenticação multifator exige algo além da senha: algo que você **tem** (celular, chave de
segurança) ou **é** (biometria). Reduz drasticamente o impacto de senhas vazadas.

Do mais forte ao mais fraco: **passkeys/WebAuthn** e chaves de segurança (resistentes a
phishing), **TOTP** (aplicativo autenticador), **SMS** (melhor que nada, mas vulnerável a
SIM swap e phishing). Ofereça MFA, e exija para contas administrativas.

## Para fixar

- [ ] Toda rota verifica autenticação **e** autorização no servidor.
- [ ] Cookies de sessão com `HttpOnly`, `Secure` e `SameSite`.
- [ ] Nada altera estado via GET; Route Handlers que alteram estado têm proteção CSRF.
- [ ] CORS com allowlist, nunca refletindo origem com credenciais.
- [ ] OAuth/OIDC com Authorization Code + PKCE, `state` e `redirect_uri` exata.
- [ ] Toda consulta filtrada por dono/tenant; teste automatizado "A não acessa B".
- [ ] Rate limiting no login e em endpoints sensíveis; MFA disponível.

## Para ir além

- [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- [OWASP IDOR Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html)
- [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [PortSwigger: Access control](https://portswigger.net/web-security/access-control)
- [PortSwigger: CSRF](https://portswigger.net/web-security/csrf), [CORS](https://portswigger.net/web-security/cors) e [OAuth](https://portswigger.net/web-security/oauth)
- [MDN: CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS)
- [RFC 7636: PKCE](https://datatracker.ietf.org/doc/html/rfc7636) e [RFC 9700: OAuth 2.0 Security Best Current Practice](https://datatracker.ietf.org/doc/html/rfc9700)
- [Next.js: How to Think About Security in Next.js](https://nextjs.org/blog/security-nextjs-server-components-actions)
