---
title: Testes de segurança automatizados
short: Testes automatizados
description: Como escrever testes de autorização, mass assignment, rate limit e entrada maliciosa com Vitest e supertest, e rodá-los no CI.
order: 2
---

Um teste de segurança é só um teste normal cuja asserção é uma regra de segurança: "o usuário A
**não** consegue ler a nota do usuário B". Ele usa o mesmo framework (Vitest ou Jest), roda no
mesmo comando e quebra o CI do mesmo jeito. A diferença está no que você testa: em vez de só o
caminho feliz, você testa o que **não pode** acontecer. Esse tipo de teste é a melhor defesa contra
regressões, inclusive as introduzidas por refatorações feitas com IA.

## O cenário de exemplo

Os exemplos usam uma API Express com Prisma e uma função `createApp()` que monta o app sem chamar
`listen`, para que o supertest consiga fazer requisições em memória. As regras são:

- `GET/PATCH/DELETE /notes/:id`: só o dono da nota.
- `GET /admin/users`: só usuários com papel `ADMIN`.
- `PATCH /me`: o usuário altera o próprio `name`, nunca `role` nem `organizationId`.
- `POST /login`: no máximo 5 tentativas por e-mail a cada 15 minutos.
- A autenticação usa `Authorization: Bearer <token>`, com sessões guardadas no banco.

Instale as dependências de teste:

```bash
npm install -D vitest supertest @types/supertest
```

Os testes rodam contra um **banco de teste real** (um Postgres local ou em container), não contra
mocks do Prisma. Bugs de autorização costumam estar justamente na consulta (`where` sem o dono), e
um mock esconderia isso.

```ts
// vitest.config.ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    fileParallelism: false, // os arquivos compartilham o mesmo banco de teste
  },
});
```

## Fixtures com dois usuários e dois tenants

Todo teste de autorização precisa de pelo menos dois usuários em contextos diferentes. Centralize
a criação em fixtures para que escrever um teste novo custe poucas linhas.

```ts
// test/fixtures.ts
import { randomUUID } from "node:crypto";
import { prisma } from "../src/lib/prisma";

type Role = "USER" | "ADMIN";

export async function createUser(opts: { role?: Role; organizationId?: string } = {}) {
  const organizationId =
    opts.organizationId ??
    (await prisma.organization.create({ data: { name: `org-${randomUUID()}` } })).id;

  const user = await prisma.user.create({
    data: {
      email: `${randomUUID()}@test.local`,
      name: "Usuário de teste",
      role: opts.role ?? "USER",
      organizationId,
    },
  });

  const session = await prisma.session.create({
    data: { userId: user.id, token: randomUUID(), expiresAt: new Date(Date.now() + 3_600_000) },
  });

  return { user, token: session.token, auth: `Bearer ${session.token}` };
}

export async function createNote(ownerId: string, content = "nota privada") {
  return prisma.note.create({ data: { ownerId, content } });
}

export async function resetDb() {
  await prisma.$transaction([
    prisma.note.deleteMany(),
    prisma.session.deleteMany(),
    prisma.user.deleteMany(),
    prisma.organization.deleteMany(),
  ]);
}
```

## Usuário A não lê o recurso do usuário B

Este é o teste mais importante da página. Ele cobre IDOR/BOLA em leitura, escrita e exclusão.

```ts
// test/notes.authz.test.ts
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { prisma } from "../src/lib/prisma";
import { createNote, createUser, resetDb } from "./fixtures";

describe("notas: isolamento entre usuários", () => {
  let app: ReturnType<typeof createApp>;
  let alice: Awaited<ReturnType<typeof createUser>>;
  let bob: Awaited<ReturnType<typeof createUser>>;
  let bobNote: Awaited<ReturnType<typeof createNote>>;

  beforeEach(async () => {
    await resetDb();
    app = createApp();
    alice = await createUser();
    bob = await createUser();
    bobNote = await createNote(bob.user.id, "segredo do Bob");
  });

  it("Alice não lê a nota do Bob", async () => {
    const res = await request(app).get(`/notes/${bobNote.id}`).set("Authorization", alice.auth);
    expect(res.status).toBe(404);
    expect(JSON.stringify(res.body)).not.toContain("segredo do Bob");
  });

  it("Alice não altera a nota do Bob", async () => {
    const res = await request(app)
      .patch(`/notes/${bobNote.id}`)
      .set("Authorization", alice.auth)
      .send({ content: "alterado pela Alice" });
    expect(res.status).toBe(404);

    const inDb = await prisma.note.findUniqueOrThrow({ where: { id: bobNote.id } });
    expect(inDb.content).toBe("segredo do Bob"); // confira o efeito, não só o status
  });

  it("Alice não exclui a nota do Bob", async () => {
    await request(app).delete(`/notes/${bobNote.id}`).set("Authorization", alice.auth);
    expect(await prisma.note.count({ where: { id: bobNote.id } })).toBe(1);
  });

  it("o dono continua acessando a própria nota", async () => {
    const res = await request(app).get(`/notes/${bobNote.id}`).set("Authorization", bob.auth);
    expect(res.status).toBe(200);
  });

  it("sem sessão retorna 401", async () => {
    const res = await request(app).get(`/notes/${bobNote.id}`);
    expect(res.status).toBe(401);
  });
});
```

> [!IMPORTANT]
> Sempre inclua o teste positivo ("o dono acessa"). Sem ele, uma rota que retorna 404 para todo
> mundo passaria nos testes de segurança.

### 404 ou 403?

As duas respostas impedem o acesso; a diferença está no que elas revelam.

- **403 Forbidden** diz "este recurso existe, mas não é seu". Um atacante pode varrer ids e
  descobrir quais existem (**enumeração**): quantos pedidos a loja tem, quais e-mails estão
  cadastrados, quais ids de documentos são válidos.
- **404 Not Found** responde igual para "não existe" e "não é seu", então não vaza essa
  informação. É a escolha recomendada para recursos de outros usuários.

O 403 faz sentido quando a existência do recurso não é segredo e a mensagem ajuda o usuário
legítimo, por exemplo, um membro da equipe sem permissão de edição em um documento que ele
consegue ver. O importante é ser **consistente** e o teste fixar o comportamento escolhido.

## Usuário comum não acessa rota de admin

```ts
it("usuário comum recebe 403 em /admin/users", async () => {
  const user = await createUser({ role: "USER" });
  const res = await request(app).get("/admin/users").set("Authorization", user.auth);
  expect(res.status).toBe(403);
});

it("admin acessa /admin/users", async () => {
  const admin = await createUser({ role: "ADMIN" });
  const res = await request(app).get("/admin/users").set("Authorization", admin.auth);
  expect(res.status).toBe(200);
});
```

Aqui o 403 é aceitável: a existência de uma área administrativa raramente é segredo. Se for, use
404 também.

## Não aceita campos extras (mass assignment)

```ts
it("PATCH /me ignora ou rejeita role e organizationId", async () => {
  const user = await createUser({ role: "USER" });
  const other = await createUser();

  const res = await request(app)
    .patch("/me")
    .set("Authorization", user.auth)
    .send({ name: "Novo nome", role: "ADMIN", organizationId: other.user.organizationId });

  // Com um schema zod .strict(), a API rejeita o corpo inteiro:
  expect(res.status).toBe(400);

  const inDb = await prisma.user.findUniqueOrThrow({ where: { id: user.user.id } });
  expect(inDb.role).toBe("USER");
  expect(inDb.organizationId).toBe(user.user.organizationId);
});
```

Se a sua API escolhe **ignorar** campos extras em vez de rejeitar, troque a asserção do status para
200; as asserções sobre o banco continuam iguais, e são elas que importam.

## Rate limit bloqueia após N tentativas

```ts
it("bloqueia login após 5 tentativas erradas para o mesmo e-mail", async () => {
  const user = await createUser();

  for (let i = 0; i < 5; i++) {
    const res = await request(app)
      .post("/login")
      .send({ email: user.user.email, password: `errada-${i}` });
    expect(res.status).toBe(401);
  }

  const blocked = await request(app)
    .post("/login")
    .send({ email: user.user.email, password: "errada-6" });
  expect(blocked.status).toBe(429);
});
```

Para este teste funcionar de forma isolada, o limitador precisa ser criado dentro de `createApp()`
(ou ter uma função de reset), e não como variável global do módulo. Se ele usa Redis, aponte para
uma instância de teste ou injete um armazenamento em memória. Para janelas de tempo, use
`vi.useFakeTimers()` em vez de esperar de verdade.

## Input malicioso é rejeitado ou escapado

```ts
describe("entradas maliciosas", () => {
  it.each([
    ["tipo errado", { content: { $gt: "" } }],
    ["muito longo", { content: "a".repeat(100_001) }],
    ["vazio", { content: "" }],
  ])("POST /notes rejeita %s", async (_nome, body) => {
    const user = await createUser();
    const res = await request(app).post("/notes").set("Authorization", user.auth).send(body);
    expect(res.status).toBe(400);
  });

  it("busca com payload de SQLi não vaza notas de outros nem quebra", async () => {
    const alice = await createUser();
    const bob = await createUser();
    await createNote(bob.user.id, "segredo do Bob");

    const res = await request(app)
      .get("/notes")
      .query({ q: "' OR '1'='1" })
      .set("Authorization", alice.auth);

    expect(res.status).toBe(200); // nem 500, nem stack trace
    expect(JSON.stringify(res.body)).not.toContain("segredo do Bob");
  });
});
```

Para XSS, teste a função que transforma conteúdo do usuário em HTML:

```ts
import { renderUserHtml } from "../src/lib/render"; // usa DOMPurify internamente

it("remove handlers de evento e scripts", () => {
  const html = renderUserHtml('<img src=x onerror="alert(1)"><script>alert(2)</script>');
  expect(html).not.toMatch(/onerror|<script/i);
});
```

## Testes guiados por uma matriz de autorização

Em vez de escrever um teste por combinação, descreva as regras em uma tabela e deixe o `it.each`
gerar os casos. A tabela vira documentação viva das permissões, e adicionar uma rota nova é
adicionar linhas.

```ts
// test/authz-matrix.test.ts
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { createNote, createUser, resetDb } from "./fixtures";

type Actor = "anon" | "owner" | "otherUser" | "otherTenant" | "admin";
type Ctx = { noteId: string; tokens: Record<Exclude<Actor, "anon">, string> };

const matrix: Array<{
  route: string;
  method: "get" | "patch" | "delete";
  path: (c: Ctx) => string;
  actor: Actor;
  expected: number;
}> = [
  { route: "nota", method: "get", path: (c) => `/notes/${c.noteId}`, actor: "anon", expected: 401 },
  { route: "nota", method: "get", path: (c) => `/notes/${c.noteId}`, actor: "owner", expected: 200 },
  { route: "nota", method: "get", path: (c) => `/notes/${c.noteId}`, actor: "otherUser", expected: 404 },
  { route: "nota", method: "get", path: (c) => `/notes/${c.noteId}`, actor: "otherTenant", expected: 404 },
  { route: "nota", method: "delete", path: (c) => `/notes/${c.noteId}`, actor: "otherUser", expected: 404 },
  { route: "admin", method: "get", path: () => "/admin/users", actor: "owner", expected: 403 },
  { route: "admin", method: "get", path: () => "/admin/users", actor: "admin", expected: 200 },
];

describe("matriz de autorização", () => {
  let ctx: Ctx;

  beforeEach(async () => {
    await resetDb();
    const owner = await createUser();
    const otherUser = await createUser({ organizationId: owner.user.organizationId }); // mesmo tenant
    const otherTenant = await createUser(); // outra organização
    const admin = await createUser({ role: "ADMIN" });
    const note = await createNote(owner.user.id);
    ctx = {
      noteId: note.id,
      tokens: { owner: owner.auth, otherUser: otherUser.auth, otherTenant: otherTenant.auth, admin: admin.auth },
    };
  });

  it.each(matrix)("$method $route como $actor -> $expected", async ({ method, path, actor, expected }) => {
    let req = request(createApp())[method](path(ctx));
    if (actor !== "anon") req = req.set("Authorization", ctx.tokens[actor]);
    const res = await req;
    expect(res.status).toBe(expected);
  });
});
```

## Chamando route handlers do Next.js diretamente

No App Router, um route handler é só uma função que recebe um `Request` e devolve um `Response`.
Você pode importá-la no teste e simular a sessão com `vi.mock`.

```ts
import { expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({ getSession: vi.fn() }));

import { getSession } from "@/lib/auth";
import { GET } from "@/app/api/notes/[id]/route";
import { createNote, createUser } from "./fixtures"; // arquivo em test/

it("Alice não lê a nota do Bob (route handler)", async () => {
  const alice = await createUser();
  const bob = await createUser();
  const note = await createNote(bob.user.id);

  vi.mocked(getSession).mockResolvedValue({ user: { id: alice.user.id } } as any);

  const res = await GET(new Request(`http://test/api/notes/${note.id}`), {
    params: Promise.resolve({ id: note.id }),
  });
  expect(res.status).toBe(404);
});
```

Mockar a sessão é aceitável porque o que está sob teste é a regra de autorização; o banco continua
real. Para server actions, o raciocínio é o mesmo: chame a função com a sessão simulada de outro
usuário.

## Playwright para fluxos de ponta a ponta

Testes E2E com Playwright complementam os testes de API em cenários que dependem do navegador:
login com dois contextos isolados (`browser.newContext()` para cada usuário), verificar que a
página de outro usuário mostra "não encontrado", que o botão de admin não aparece e que a URL de
admin acessada diretamente também é bloqueada. Use-os para poucos fluxos críticos; a maior parte
das regras é mais rápida e estável testada na API.

## Rodando no CI

```yaml
# .github/workflows/test.yml
name: tests
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: app_test
        ports: ["5432:5432"]
        options: >-
          --health-cmd pg_isready --health-interval 5s --health-timeout 5s --health-retries 5
    env:
      DATABASE_URL: postgresql://postgres:postgres@localhost:5432/app_test
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npx prisma migrate deploy
      - run: npx vitest run
```

Marque o job como obrigatório na proteção de branch para que nenhum merge aconteça com um teste de
segurança falhando.

## Para fixar

- [ ] Fixtures criam pelo menos dois usuários, de preferência em tenants diferentes.
- [ ] Cada rota com id tem teste de leitura, escrita e exclusão com o usuário errado.
- [ ] Os testes conferem o efeito no banco, não só o status HTTP.
- [ ] Existe teste positivo (o dono acessa) ao lado de cada teste negativo.
- [ ] Escolhi entre 404 e 403 de forma consistente e o teste fixa essa escolha.
- [ ] Mass assignment, rate limit e entradas malformadas têm testes.
- [ ] A matriz de autorização está em uma tabela e roda com `it.each`.
- [ ] Os testes rodam no CI e bloqueiam o merge.

## Para ir além

- [Vitest: documentação](https://vitest.dev/)
- [supertest no GitHub](https://github.com/ladjs/supertest)
- [Playwright: documentação](https://playwright.dev/)
- [OWASP Authorization Testing Automation Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Testing_Automation_Cheat_Sheet.html)
- [OWASP Mass Assignment Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html)
- [OWASP WSTG: Authorization Testing](https://owasp.org/www-project-web-security-testing-guide/latest/4-Web_Application_Security_Testing/05-Authorization_Testing/)
