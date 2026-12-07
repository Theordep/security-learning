---
title: Testes de API
description: O que testar em uma API do ponto de vista de segurança e como usar Burp, Postman e Schemathesis, incluindo uma matriz de autorização.
order: 7
---

APIs são a porta de entrada de quase toda aplicação moderna: o front-end Next.js, o app mobile e as integrações falam com o back-end por elas. E as falhas mais comuns e mais graves em APIs, como acessar dados de outro usuário, não são encontradas por scanners genéricos, porque dependem de saber **quem deveria poder fazer o quê**. Esta página mostra o que testar, como testar com ferramentas manuais e automatizadas e como organizar esse conhecimento em uma matriz de autorização. A base conceitual está no [OWASP API Security Top 10](/fundamentos/owasp-api-top-10).

## O que testar

| Área | Pergunta | Exemplo de teste |
|---|---|---|
| **Autenticação** | Endpoints protegidos rejeitam quem não está logado? | Requisição sem token, com token expirado, com token de outro ambiente, com assinatura alterada: tudo deve retornar 401 |
| **Autorização de objeto (BOLA/IDOR)** | O usuário A consegue ler, alterar ou apagar um recurso do usuário B? | Logado como A, chamar `GET /api/orders/<id-do-B>`: deve retornar 403 ou 404 |
| **Autorização de função (BFLA)** | Um usuário comum consegue chamar funções de administrador? | Logado como usuário comum, chamar `DELETE /api/admin/users/123`: deve retornar 403 |
| **Mass assignment** | A API aceita campos que o usuário não deveria controlar? | Enviar `{"name": "x", "role": "admin"}` no update de perfil e verificar se o papel mudou |
| **Rate limiting** | Há limite para login, reset de senha, envio de e-mail, endpoints caros? | Enviar 100 tentativas de login seguidas: deve haver bloqueio ou atraso |
| **Validação de entrada** | O servidor valida tipo, formato e tamanho, ou confia no front-end? | Enviar string onde se espera número, valores negativos, arrays enormes, campos extras |
| **Vazamento em erros** | Erros revelam stack trace, SQL, caminhos ou versões? | Forçar erros (JSON inválido, ID malformado) e inspecionar a resposta |
| **Exposição excessiva de dados** | A resposta traz campos que a tela não usa (hash de senha, e-mail de outros)? | Comparar o JSON retornado com o que a interface realmente mostra |

> [!IMPORTANT]
> Se você só puder testar uma coisa, teste **autorização de objeto** (BOLA): duas contas, troque os IDs. É a falha mais comum em APIs reais e a que nenhuma ferramenta automática encontra sozinha. Veja [autenticação e autorização](/fundamentos/autenticacao-autorizacao).

### Mass assignment no seu stack

Um exemplo típico com Prisma:

```ts
// Vulnerável: repassa o corpo inteiro para o banco
export async function PATCH(request: Request) {
  const session = await auth();
  const body = await request.json();
  const user = await prisma.user.update({
    where: { id: session!.user.id },
    data: body, // o cliente pode enviar { "role": "ADMIN" }
  });
  return Response.json(user); // e ainda devolve todos os campos, inclusive o hash da senha
}
```

```ts
// Corrigido: lista explícita do que pode ser alterado e do que é retornado
import { z } from "zod";

const UpdateProfile = z.object({
  name: z.string().min(1).max(100),
  bio: z.string().max(500).optional(),
}).strict(); // rejeita campos desconhecidos

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session) return new Response(null, { status: 401 });

  const parsed = UpdateProfile.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: "Dados inválidos" }, { status: 400 });

  const user = await prisma.user.update({
    where: { id: session.user.id },
    data: parsed.data,
    select: { id: true, name: true, bio: true },
  });
  return Response.json(user);
}
```

## Burp Suite para APIs

O fluxo manual com o Burp (descrito em [DAST](/ferramentas/dast#burp-suite-community)) funciona igualmente para APIs:

1. Use o front-end normalmente com o tráfego passando pelo Burp. Todas as chamadas `fetch` para `/api/...` aparecem no *HTTP history*.
2. Abra **duas sessões**, uma para cada usuário (por exemplo, uma janela anônima do navegador do Burp para o usuário B).
3. Pegue uma requisição do usuário A no **Repeater** e troque o token/cookie pelo do usuário B. Depois faça o inverso: mantenha o token de A e troque o ID do recurso pelo de B.
4. Teste também os **métodos**: se `GET /api/orders/42` está protegido, `PUT` e `DELETE` também estão?
5. Teste o corpo: adicione campos (`role`, `ownerId`, `price`), mude tipos, envie arrays no lugar de objetos.

Extensões da BApp Store, como a **Autorize**, automatizam a troca de sessões: você navega como administrador e a extensão repete cada requisição com o token de um usuário comum, destacando as respostas que deveriam ter sido bloqueadas.

## Postman

O Postman é conhecido como cliente HTTP, mas também serve para **testes automatizados de API**, inclusive de segurança.

- **Collections**: grupos de requisições organizados por recurso. Podem ser exportadas em JSON e versionadas no repositório.
- **Environments**: conjuntos de variáveis (`baseUrl`, `tokenUserA`, `tokenUserB`, `orderIdUserB`) que permitem rodar a mesma collection em local, homologação etc.
- **Scripts**: código JavaScript que roda antes da requisição (*pre-request*) ou depois dela (*post-response*/*tests*), com asserções usando o objeto `pm`.

Exemplo: uma requisição `GET {{baseUrl}}/api/orders/{{orderIdUserB}}` enviada com `Authorization: Bearer {{tokenUserA}}`, com este script de teste:

```js
pm.test("usuário A não lê pedido do usuário B", function () {
  pm.expect(pm.response.code).to.be.oneOf([403, 404]);
});

pm.test("resposta não vaza dados do pedido", function () {
  const body = pm.response.text();
  pm.expect(body).to.not.include(pm.environment.get("orderIdUserB"));
});
```

E uma para garantir que endpoints protegidos exigem autenticação (requisição sem o cabeçalho `Authorization`):

```js
pm.test("sem token retorna 401", function () {
  pm.response.to.have.status(401);
});
```

Para rodar a collection no CI, use a CLI **Newman** (ou a Postman CLI):

```bash
npx newman run tests/api.postman_collection.json -e tests/local.postman_environment.json
```

> [!WARNING]
> Não versione environments com tokens reais. Gere os tokens no próprio CI (por exemplo, com uma requisição de login no início da collection, usando usuários de teste) e guarde credenciais nos secrets do CI.

> [!TIP]
> Testes de autorização também podem (e devem) existir na sua suíte normal, com Vitest ou Jest, chamando os Route Handlers. Veja [testes de segurança como testes normais](/como-testar/testes-automatizados).

## Schemathesis

O Schemathesis aplica **property-based testing** a APIs: ele lê a especificação **OpenAPI** (ou GraphQL) e gera automaticamente milhares de requisições, com dados válidos e inválidos, para cada endpoint. Depois verifica propriedades como:

- A API nunca responde **500** (erro não tratado costuma indicar validação ausente).
- O código de status está entre os documentados.
- O corpo da resposta segue o schema documentado.
- Dados inválidos são rejeitados (e não aceitos silenciosamente).

```bash
pip install schemathesis   # ou use a imagem Docker oficial

schemathesis run http://localhost:3000/api/openapi.json \
  --header "Authorization: Bearer $TOKEN"
```

Quando encontra uma falha, o Schemathesis mostra a requisição mínima que a reproduz, muitas vezes como um comando `curl` pronto para copiar.

> [!NOTE]
> As opções da CLI mudaram entre versões principais do Schemathesis (por exemplo, como informar a URL base quando o schema é um arquivo local e quais verificações rodam por padrão). Confira `schemathesis run --help` na versão instalada.

O Schemathesis encontra muitos problemas de **robustez e validação**, mas não sabe que o pedido 42 pertence a outro usuário. Ele complementa, não substitui, os testes de autorização. Veja também [Fuzzing](/ferramentas/fuzzing).

## Matriz de autorização

A ferramenta mais útil para testar autorização não é software: é uma **tabela**. Liste os papéis (incluindo "não autenticado" e "outro usuário") nas colunas e as operações nas linhas, e escreva o resultado esperado em cada célula.

| Endpoint | Anônimo | Usuário (dono) | Usuário (outro) | Admin |
|---|---|---|---|---|
| `GET /api/orders` (lista) | 401 | 200, só os próprios | 200, só os próprios | 200, todos |
| `GET /api/orders/:id` | 401 | 200 | 404 | 200 |
| `PATCH /api/orders/:id` | 401 | 200 se status "aberto" | 404 | 200 |
| `DELETE /api/orders/:id` | 401 | 403 | 404 | 204 |
| `PATCH /api/users/me` (campo `role`) | 401 | 400, campo rejeitado | n/a | 400, usar endpoint de admin |
| `GET /api/admin/users` | 401 | 403 | 403 | 200 |
| `POST /api/auth/login` (11ª tentativa em 1 min) | 429 | 429 | 429 | 429 |

Como usar a matriz:

1. **Construa durante o design**, junto com o [threat model](/fundamentos/threat-modeling). Discutir as células com o time revela regras de negócio que ninguém tinha formalizado.
2. **Cada célula vira um teste** automatizado (Vitest, Postman ou outro). Uma matriz de 7 endpoints por 4 papéis já são 28 testes, e cada um é simples.
3. **Teste também os métodos não listados**: se `DELETE` não deveria existir, ele deve retornar 405, não 200.
4. **Atualize a matriz a cada endpoint novo.** Um endpoint sem linha na matriz é um endpoint sem decisão de autorização.

> [!TIP]
> Retornar **404** em vez de 403 para recursos de outro usuário evita confirmar que o ID existe. Qualquer que seja a escolha, seja consistente e registre-a na matriz.

## Para fixar

- [ ] Sei o que testar: autenticação, BOLA, BFLA, mass assignment, rate limit, validação, erros e exposição de dados.
- [ ] Consigo testar BOLA manualmente no Burp com duas contas.
- [ ] Sei escrever um teste no Postman que exige 403/404 para o recurso de outro usuário e rodá-lo com Newman.
- [ ] Sei o que o Schemathesis verifica a partir do OpenAPI e o que ele não verifica.
- [ ] Tenho (ou sei montar) uma matriz de autorização com papéis por endpoint, e cada célula vira um teste.

## Para ir além

- [OWASP API Security Top 10](https://owasp.org/API-Security/)
- [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- [OWASP Mass Assignment Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html)
- [PortSwigger: API testing](https://portswigger.net/web-security/api-testing)
- [Postman: escrevendo testes](https://learning.postman.com/docs/tests-and-scripts/write-scripts/test-scripts/)
- [Newman](https://github.com/postmanlabs/newman)
- [Schemathesis: documentação](https://schemathesis.readthedocs.io/)
