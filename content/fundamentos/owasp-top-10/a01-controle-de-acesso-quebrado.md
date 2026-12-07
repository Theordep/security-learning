---
title: "A01: Controle de acesso quebrado"
short: "A01: Controle de acesso"
description: Quando um usuário consegue ver ou fazer o que não deveria, de IDOR e escalada de privilégio até SSRF.
order: 1
---

Controle de acesso (ou **autorização**) é a regra que decide **o que** cada usuário autenticado pode
ver e fazer. Ele está quebrado quando essa regra falta, está no lugar errado (só no front-end) ou
pode ser contornada. É a categoria número 1 do OWASP Top 10 desde 2021, e em 2025 ela passou a
incluir também o SSRF. Para quem desenvolve, é a falha mais importante de entender: o endpoint
"funciona", os testes passam, e mesmo assim qualquer usuário lê os dados de qualquer outro.

> [!IMPORTANT]
> Autenticação responde "quem é você?". Autorização responde "você pode fazer **isto** com **este**
> recurso?". Estar logado não significa poder acessar tudo. Veja a diferença em detalhe em
> [autenticação e autorização](/fundamentos/autenticacao-autorizacao).

## Como aparece na prática

### IDOR e BOLA

**IDOR** (Insecure Direct Object Reference) é quando a aplicação usa um identificador vindo do
cliente para buscar um objeto sem verificar se ele pertence ao usuário. Em APIs, o mesmo problema
se chama **BOLA** (Broken Object Level Authorization), o item 1 do
[OWASP API Security Top 10](/fundamentos/owasp-api-top-10).

Cenário: você vê seu pedido em `GET /api/pedidos/1041`. Troca para `1040` e recebe o pedido de
outra pessoa, com nome, endereço e telefone. Usar UUID em vez de número sequencial dificulta
adivinhar IDs, mas **não corrige** o problema: IDs vazam em URLs, logs, e-mails e outras respostas.

### Falta de autorização no nível de função

A rota existe, não aparece no menu de quem não é admin, mas também não verifica o papel do usuário.
Exemplos: `POST /api/admin/usuarios`, `DELETE /api/produtos/:id`, uma server action
`excluirConta()`. Esconder o botão não protege nada: o atacante chama a rota diretamente.

### Escalada de privilégio

- **Vertical**: um usuário comum vira admin. Clássico: o endpoint de atualizar perfil aceita o
  corpo inteiro e grava `role: "ADMIN"` porque o atacante adicionou esse campo (mass assignment).
- **Horizontal**: um usuário age como outro usuário do mesmo nível (é o caso do IDOR).
- Confiar em dados controlados pelo cliente para decidir permissão: cookie `isAdmin=true`,
  claim de JWT não verificada, parâmetro `?role=admin`.

### CORS mal configurado

CORS diz ao navegador quais origens podem ler respostas da sua API. Refletir qualquer `Origin`
recebido junto com `Access-Control-Allow-Credentials: true` permite que um site malicioso faça
requisições autenticadas em nome da vítima e **leia** a resposta.

### Path traversal

O usuário controla parte de um caminho de arquivo: `GET /api/arquivos?nome=../../.env`. Sem
validação, o servidor lê arquivos fora da pasta pretendida.

### SSRF (Server-Side Request Forgery)

A aplicação busca uma URL informada pelo usuário (preview de link, importar imagem por URL,
webhook). O atacante passa `http://169.254.169.254/...` (metadados da nuvem, que podem expor
credenciais), `http://localhost:5432` ou um serviço interno sem autenticação. O servidor, que está
dentro da rede, faz a requisição por ele. Por isso a OWASP agora trata SSRF como controle de acesso.

## Código vulnerável e código corrigido

### IDOR em route handler do Next.js

```ts
// app/api/pedidos/[id]/route.ts  (VULNERÁVEL)
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return new Response("Não autenticado", { status: 401 });

  const { id } = await params;
  // Busca pelo ID e pronto: qualquer usuário logado lê qualquer pedido
  const pedido = await prisma.pedido.findUnique({ where: { id } });
  return Response.json(pedido);
}
```

```ts
// app/api/pedidos/[id]/route.ts  (CORRIGIDO)
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return new Response("Não autenticado", { status: 401 });

  const { id } = await params;
  // O filtro pelo dono faz parte da consulta
  const pedido = await prisma.pedido.findFirst({
    where: { id, clienteId: session.user.id },
  });
  // 404 em vez de 403: não confirma que o pedido existe
  if (!pedido) return new Response("Não encontrado", { status: 404 });
  return Response.json(pedido);
}
```

> [!TIP]
> Coloque o dono **dentro do `where`** em vez de buscar e comparar depois. Assim é impossível
> esquecer a verificação em um `update` ou `delete`: `prisma.pedido.deleteMany({ where: { id,
> clienteId } })` simplesmente não apaga nada se o pedido não for do usuário.

### Mass assignment e escalada de privilégio em server action

```ts
// VULNERÁVEL: grava o que vier do cliente, inclusive "role"
"use server";
export async function atualizarPerfil(dados: Record<string, unknown>) {
  const session = await getSession();
  await prisma.user.update({ where: { id: session!.user.id }, data: dados });
}
```

```ts
// CORRIGIDO: lista explícita do que pode ser alterado
"use server";
import { z } from "zod";

const PerfilSchema = z.object({
  nome: z.string().min(1).max(100),
  telefone: z.string().max(20).optional(),
});

export async function atualizarPerfil(entrada: unknown) {
  const session = await getSession();
  if (!session) throw new Error("Não autenticado");
  const dados = PerfilSchema.parse(entrada); // campos extras são descartados
  await prisma.user.update({ where: { id: session.user.id }, data: dados });
}
```

### Autorização de função em Express

```ts
import type { Request, Response, NextFunction } from "express";

// Middleware reutilizável: nega por padrão
// (req.user é preenchido pelo seu middleware de autenticação)
function exigirPapel(...papeis: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return res.sendStatus(401);
    if (!papeis.includes(req.user.role)) return res.sendStatus(403);
    next();
  };
}

app.delete("/api/usuarios/:id", exigirPapel("ADMIN"), excluirUsuario);
```

### CORS

```ts
// VULNERÁVEL: reflete qualquer origem e ainda envia cookies
app.use(cors({ origin: (origin, cb) => cb(null, true), credentials: true }));

// CORRIGIDO: lista fixa de origens confiáveis
app.use(cors({ origin: ["https://app.exemplo.com.br"], credentials: true }));
```

### Path traversal

```ts
import path from "node:path";
const BASE = path.resolve("./uploads");

// VULNERÁVEL
const arquivo = path.join("./uploads", req.query.nome as string);

// CORRIGIDO: resolve o caminho e confere se continua dentro da pasta base
const destino = path.resolve(BASE, String(req.query.nome));
if (!destino.startsWith(BASE + path.sep)) return res.sendStatus(400);
```

Melhor ainda: não use o nome vindo do usuário. Guarde os arquivos com um ID gerado por você e
mapeie no banco, verificando o dono como em qualquer outro recurso.

### SSRF

```ts
// VULNERÁVEL: busca qualquer URL que o usuário mandar
const resp = await fetch(body.url);

// MAIS SEGURO: allowlist de hosts e apenas HTTPS
const HOSTS_PERMITIDOS = new Set(["images.exemplo-cdn.com"]);
const url = new URL(body.url);
if (url.protocol !== "https:" || !HOSTS_PERMITIDOS.has(url.hostname)) {
  return new Response("URL não permitida", { status: 400 });
}
const resp = await fetch(url, { redirect: "error" }); // não seguir redirects para outro host
```

> [!WARNING]
> Bloquear apenas `localhost` e `127.0.0.1` por blocklist não funciona: há dezenas de formas de
> representar endereços internos (decimal, IPv6, DNS que resolve para IP interno, redirects). Quando
> precisar aceitar URLs arbitrárias, resolva o DNS, rejeite faixas privadas e de link-local, e faça
> a requisição para o IP já validado. Prefira allowlist sempre que possível.

## Como detectar e testar

**Manualmente** (é aqui que se acha a maioria das falhas de autorização):

- Crie **duas contas** (A e B) e um admin. Faça cada ação com A, capture a requisição no Burp ou no
  ZAP, e repita trocando o cookie ou token pelo de B. Troque também os IDs.
- Chame rotas de admin com um usuário comum e sem login.
- Adicione campos extras no corpo (`role`, `isAdmin`, `clienteId`, `preco`).
- Teste `../` e variações codificadas (`%2e%2e%2f`) em parâmetros que viram caminho.
- Envie `Origin: https://atacante.com` e veja se ele volta em `Access-Control-Allow-Origin`.
- Em campos de URL, tente `http://127.0.0.1`, `http://169.254.169.254` e um servidor seu para ver
  se o backend faz a requisição.

**Ferramentas**: a extensão Autorize do Burp repete requisições com a sessão de outro usuário
automaticamente; ZAP e Nuclei detectam CORS e path traversal conhecidos; SAST (Semgrep, CodeQL)
encontra `fetch` com URL do usuário e `path.join` com entrada externa. Veja
[DAST](/ferramentas/dast), [SAST](/ferramentas/sast) e [testes de API](/ferramentas/testes-de-api).

> [!NOTE]
> Ferramentas automáticas não sabem que o pedido 1040 "não é seu". IDOR quase sempre é encontrado
> por teste manual ou por testes automatizados escritos por você. Veja
> [testes de segurança como testes normais](/como-testar/testes-automatizados).

## Como prevenir

- Negue por padrão: toda rota e server action exige autenticação, exceto as marcadas como públicas.
- Verifique a autorização **no servidor**, em toda requisição, perto do acesso ao dado.
- Filtre por dono (ou tenant) dentro da própria consulta ao banco.
- Centralize as regras (middlewares, funções `can(user, acao, recurso)`) em vez de espalhar `if`s.
- Valide a entrada com schema e allowlist de campos; nunca passe `req.body` direto ao Prisma.
- Não decida permissões com dados que o cliente controla sem verificar assinatura.
- Configure CORS com lista fixa de origens; nunca reflita o `Origin` com credenciais.
- Não monte caminhos de arquivo com entrada do usuário; se precisar, normalize e confira o prefixo.
- Para SSRF: allowlist de destinos, bloqueio de faixas internas, sem seguir redirects, e
  segmentação de rede (o servidor de aplicação não precisa alcançar tudo).
- Registre falhas de autorização e alerte quando forem frequentes (veja
  [A09](/fundamentos/owasp-top-10/a09-logs-e-alertas)).
- Escreva testes "usuário A não acessa recurso de B" para cada recurso.

## CWEs relacionadas

| CWE | Nome |
|---|---|
| [CWE-284](https://cwe.mitre.org/data/definitions/284.html) | Improper Access Control |
| [CWE-639](https://cwe.mitre.org/data/definitions/639.html) | Authorization Bypass Through User-Controlled Key (IDOR) |
| [CWE-862](https://cwe.mitre.org/data/definitions/862.html) | Missing Authorization |
| [CWE-863](https://cwe.mitre.org/data/definitions/863.html) | Incorrect Authorization |
| [CWE-22](https://cwe.mitre.org/data/definitions/22.html) | Path Traversal |
| [CWE-918](https://cwe.mitre.org/data/definitions/918.html) | Server-Side Request Forgery (SSRF) |
| [CWE-942](https://cwe.mitre.org/data/definitions/942.html) | Permissive Cross-domain Policy with Untrusted Domains |

A lista completa de CWEs mapeadas está na página oficial da categoria.

## Para fixar

- [ ] Sei a diferença entre autenticação e autorização.
- [ ] Toda consulta a recurso de usuário no meu código filtra pelo dono.
- [ ] Sei testar IDOR com duas contas trocando IDs e sessões.
- [ ] Não passo `req.body` ou objetos arbitrários direto para `prisma.*.update`.
- [ ] Sei por que CORS refletindo a origem com credenciais é perigoso.
- [ ] Sei por que blocklist não resolve SSRF e o que fazer no lugar.

## Para ir além

- [OWASP Top 10:2025 A01 Broken Access Control](https://owasp.org/Top10/2025/A01_2025-Broken_Access_Control/)
- [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- [OWASP Insecure Direct Object Reference Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html)
- [OWASP Server-Side Request Forgery Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html)
- [OWASP Mass Assignment Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html)
- PortSwigger Academy: [Controle de acesso](https://portswigger.net/web-security/access-control),
  [IDOR](https://portswigger.net/web-security/access-control/idor),
  [CORS](https://portswigger.net/web-security/cors),
  [Path traversal](https://portswigger.net/web-security/file-path-traversal) e
  [SSRF](https://portswigger.net/web-security/ssrf)
