---
title: O fluxo em 6 passos
description: Um roteiro repetível para testar a segurança de uma aplicação, do modelo de ameaças ao teste de regressão.
order: 1
---

Este é um fluxo enxuto para testar a segurança de uma aplicação web que você mesmo desenvolve.
Ele não substitui um pentest profissional, mas encontra a maior parte dos problemas comuns e,
principalmente, cria o hábito de pensar como atacante. Cada passo tem objetivo, procedimento,
resultado esperado (o artefato que você produz) e uma estimativa de tempo para um projeto pequeno,
como um CRUD com login e algumas dezenas de rotas.

> [!NOTE]
> As estimativas de tempo são uma referência para a primeira vez. Nas rodadas seguintes, os
> passos 2 e 6 ficam automáticos e o resto fica bem mais rápido.

## Passo 1: modele as ameaças

**Objetivo:** saber o que proteger e por onde alguém pode entrar, antes de sair testando.

**Como:**

1. Liste os **ativos sensíveis**: dados pessoais, senhas, tokens, dados financeiros, arquivos
   enviados, ações irreversíveis (excluir conta, transferir dinheiro, mudar e-mail).
2. Liste os **pontos de entrada**: cada rota de API, server action, página com formulário,
   webhook, upload, job que lê dados externos, integração com terceiros.
3. Liste os **papéis**: anônimo, usuário comum, dono do recurso, membro de outra organização,
   admin.
4. Para cada ponto de entrada importante, pergunte "quem pode atacar, o que quer, por onde entra"
   e aplique o STRIDE (falsificação, adulteração, repúdio, vazamento, negação de serviço, elevação
   de privilégio).

**Resultado:** um documento curto (pode ser um `THREATS.md` no repositório) com ativos, pontos de
entrada, papéis e uma lista priorizada de ameaças. Esse documento guia os passos 3 a 5.

**Tempo:** 1 a 2 horas.

**Leia:** [Threat modeling](/fundamentos/threat-modeling), [Design inseguro](/fundamentos/owasp-top-10/a06-design-inseguro).

## Passo 2: rode SAST, SCA e secrets no CI

**Objetivo:** deixar as máquinas pegarem os problemas conhecidos e repetitivos, em todo push.

**Como:**

1. **SAST**: Semgrep (ou CodeQL) procurando padrões inseguros no código.
2. **SCA**: `npm audit`, OSV-Scanner ou Trivy procurando dependências com CVEs.
3. **Secrets**: Gitleaks no código e no histórico do Git.
4. Rode tudo localmente uma vez, trie os resultados (falso positivo, corrigir agora, corrigir
   depois) e só então ligue no CI, para não começar com centenas de alertas ignorados.

```bash
semgrep scan --config auto       # SAST
npm audit --audit-level=high     # ou: osv-scanner -r .
gitleaks detect --source . --verbose
```

**Resultado:** um workflow de CI (por exemplo, GitHub Actions) que roda as três ferramentas em
cada pull request e uma lista inicial de achados triados.

**Tempo:** uma tarde para montar; minutos por execução depois disso.

**Leia:** [SAST](/ferramentas/sast), [SCA](/ferramentas/sca), [Secrets](/ferramentas/secrets),
[Ferramentas: setup mínimo](/ferramentas).

## Passo 3: suba a app e explore com ZAP ou Burp

**Objetivo:** ver a aplicação como o atacante vê: requisições HTTP, não telas.

**Como:**

1. Suba a aplicação localmente com dados falsos.
2. Configure o navegador para passar pelo proxy do **Burp Suite Community** ou do **OWASP ZAP**
   (ambos têm navegador embutido já configurado).
3. Use a aplicação normalmente: cadastro, login, criar, editar, excluir, upload. O proxy registra
   todas as requisições e monta o mapa do site.
4. Revise o histórico procurando: ids nas URLs e no corpo, campos ocultos, cookies e seus
   atributos, respostas que devolvem mais dados do que a tela mostra, mensagens de erro detalhadas.
5. Reenvie requisições alteradas (Repeater no Burp, "Open/Resend" no ZAP): mude ids, remova o
   cookie de sessão, adicione campos ao JSON, troque o método HTTP.
6. Opcionalmente, rode o scan ativo do ZAP contra o ambiente local.

**Resultado:** o mapa de rotas (compare com a lista do passo 1) e uma lista de comportamentos
suspeitos para investigar.

**Tempo:** 2 a 4 horas.

**Leia:** [DAST](/ferramentas/dast), [Testes de API](/ferramentas/testes-de-api), [Laboratórios](/pratica/laboratorios).

## Passo 4: teste autorização à mão com duas contas

**Objetivo:** encontrar IDOR/BOLA e escalonamento de privilégio, que ferramentas automáticas
raramente encontram.

### Preparação

1. Crie dois usuários comuns, **A** e **B** (se o sistema é multi-tenant, em organizações
   diferentes), e um **admin**.
2. Com cada conta, crie alguns recursos (pedidos, notas, arquivos) e anote os ids.
3. Faça login com cada conta e guarde o cookie de sessão ou o token de cada uma.

### Procedimento

Para cada rota que recebe um identificador, repita a requisição de A trocando o id pelo de um
recurso de B.

```http
GET /api/orders/ord_A1 HTTP/1.1
Host: localhost:3000
Cookie: session=TOKEN_DO_USUARIO_A
```

Resposta esperada: `200` com o pedido de A. Agora o teste de verdade:

```http
GET /api/orders/ord_B7 HTTP/1.1
Host: localhost:3000
Cookie: session=TOKEN_DO_USUARIO_A
```

Se a resposta for `200` com o pedido de B, você achou um IDOR. O correto é `404` (ou `403`).
Repita para escrita e exclusão, que costumam ser esquecidas:

```http
PATCH /api/orders/ord_B7 HTTP/1.1
Host: localhost:3000
Cookie: session=TOKEN_DO_USUARIO_A
Content-Type: application/json

{"status": "cancelled"}
```

```http
DELETE /api/orders/ord_B7 HTTP/1.1
Host: localhost:3000
Cookie: session=TOKEN_DO_USUARIO_A
```

Depois, teste os outros eixos:

- **Sem sessão**: remova o cookie. Deve retornar `401`.
- **Rotas de admin com usuário comum**: `GET /api/admin/users` com o token de A deve retornar
  `403` (ou `404`).
- **Mass assignment**: envie campos que o usuário não deveria controlar.

```http
PATCH /api/me HTTP/1.1
Host: localhost:3000
Cookie: session=TOKEN_DO_USUARIO_A
Content-Type: application/json

{"name": "A", "role": "ADMIN", "userId": "id_do_usuario_B"}
```

- **Ids no corpo, não só na URL**: `POST /api/orders` com `"customerId": "id_de_B"`.
- **Listagens e filtros**: `GET /api/orders?userId=id_de_B` devolve pedidos de B?
- **Recursos aninhados**: `GET /api/projects/proj_A/files/file_B` verifica se o arquivo pertence
  ao projeto e se o projeto pertence ao usuário?

> [!TIP]
> No Burp, a extensão **Autorize** automatiza parte disso: você navega como admin e ela reenvia
> cada requisição com o cookie de um usuário comum, marcando onde a resposta foi igual.

**Resultado:** uma matriz de autorização (rota x papel x resultado esperado x resultado obtido)
com os desvios marcados. Essa matriz vira o teste guiado por tabela de
[Testes de segurança automatizados](/como-testar/testes-automatizados).

**Tempo:** 2 a 6 horas, dependendo do número de rotas.

**Leia:** [Autenticação e autorização](/fundamentos/autenticacao-autorizacao),
[Controle de acesso quebrado](/fundamentos/owasp-top-10/a01-controle-de-acesso-quebrado),
[OWASP API Top 10](/fundamentos/owasp-api-top-10).

## Passo 5: faça fuzzing em parsers e entradas complexas

**Objetivo:** descobrir como o sistema se comporta com entradas inesperadas: malformadas, enormes,
vazias, com tipos errados ou caracteres especiais.

**Como:**

1. Priorize o que tem lógica de interpretação: upload de arquivos (imagens, CSV, PDF), parsing de
   JSON aninhado, markdown, datas, filtros de busca, importações.
2. Para APIs com OpenAPI, use o **Schemathesis**, que gera requisições a partir do schema e
   procura respostas `500` e violações do contrato.
3. Para funções TypeScript isoladas (um parser de CSV, um validador), use testes baseados em
   propriedades com **fast-check**, que geram milhares de entradas aleatórias.
4. No Burp ou ZAP, use o Intruder/Fuzzer com listas de payloads em campos específicos.
5. Observe: erros `500`, stack traces na resposta, tempo de resposta muito alto (possível ReDoS ou
   negação de serviço), uso de memória crescente.

```bash
schemathesis run http://localhost:3000/api/openapi.json --checks all
```

**Resultado:** uma lista de entradas que quebram o sistema, cada uma reproduzível.

**Tempo:** 2 a 4 horas para a primeira rodada.

**Leia:** [Fuzzing](/ferramentas/fuzzing), [Condições excepcionais](/fundamentos/owasp-top-10/a10-condicoes-excepcionais).

## Passo 6: corrija, escreva o teste de regressão e repita

**Objetivo:** garantir que cada bug encontrado seja corrigido **e não volte**.

**Como:**

1. Para cada achado, escreva primeiro um teste que reproduz o bug e falha.
2. Corrija o código até o teste passar.
3. Procure o mesmo padrão em outros lugares: se uma rota tinha IDOR, as rotas vizinhas
   provavelmente também têm. Uma regra customizada de Semgrep ajuda a achar ocorrências parecidas.
4. Registre o que foi corrigido (issue ou changelog) e atualize o modelo de ameaças se descobriu
   algo novo.
5. Repita o fluxo a cada funcionalidade relevante ou, no mínimo, antes de cada release importante.

**Resultado:** commits de correção acompanhados de testes de segurança que rodam no CI.

**Tempo:** varia por achado; o teste costuma levar menos tempo que a investigação.

**Leia:** [Testes de segurança automatizados](/como-testar/testes-automatizados),
[Hábitos e checklist de revisão](/codigo-com-ia/habitos-e-checklist).

## Resumo do fluxo

| Passo | Artefato | Frequência |
|---|---|---|
| 1. Modelo de ameaças | `THREATS.md` com ativos, entradas e papéis | A cada mudança de arquitetura |
| 2. SAST + SCA + secrets | Workflow de CI | Todo pull request |
| 3. Exploração com proxy | Mapa de rotas e suspeitas | A cada funcionalidade nova |
| 4. Autorização com duas contas | Matriz de autorização | A cada rota nova |
| 5. Fuzzing | Entradas que quebram o sistema | Em parsers e uploads novos |
| 6. Correção + teste | Testes de regressão no CI | A cada achado |

## Para fixar

- [ ] Sei listar os ativos sensíveis e os pontos de entrada da minha aplicação.
- [ ] SAST, SCA e secrets rodam em todo pull request.
- [ ] Já explorei minha aplicação com Burp ou ZAP, olhando as requisições.
- [ ] Testei cada rota com id usando duas contas e trocando os ids (leitura, escrita e exclusão).
- [ ] Testei uploads e parsers com entradas malformadas.
- [ ] Cada bug corrigido tem um teste de regressão.

## Para ir além

- [OWASP Web Security Testing Guide (WSTG)](https://owasp.org/www-project-web-security-testing-guide/)
- [OWASP Threat Modeling Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html)
- [PortSwigger: Access control vulnerabilities](https://portswigger.net/web-security/access-control)
- [OWASP ZAP](https://www.zaproxy.org/)
- [Burp Suite Community Edition](https://portswigger.net/burp/communitydownload)
- [Schemathesis](https://schemathesis.readthedocs.io/)
