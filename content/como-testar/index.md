---
title: Como testar na prática
description: Um fluxo simples para testar a segurança de uma aplicação sua, do modelo de ameaças aos testes automatizados no CI.
order: 6
---

Até aqui você viu as classes de vulnerabilidade, as ferramentas e os riscos do código gerado por
IA. Esta seção junta tudo em um processo repetível que você pode aplicar em um projeto pessoal, no
TCC ou no trabalho, sem precisar ser pentester. A ideia é simples: entender o que proteger, deixar
as ferramentas automáticas pegarem o óbvio, testar à mão o que as ferramentas não enxergam
(principalmente autorização) e transformar cada bug encontrado em um teste que impede que ele volte.

## Por que um fluxo e não uma ferramenta

Nenhuma ferramenta encontra tudo. O [SAST](/ferramentas/sast) lê o código, mas não sabe que o
pedido `42` pertence ao usuário B. O [DAST](/ferramentas/dast) ataca a aplicação rodando, mas não
sabe quais regras de negócio existem. Bugs de autorização, os mais comuns em aplicações reais,
quase sempre exigem um humano que conheça o sistema e um teste escrito para aquela regra.

Por isso o fluxo combina três camadas:

| Camada | O que pega | Exemplos |
|---|---|---|
| Ferramentas automáticas | Padrões conhecidos: injeção, secrets, dependências vulneráveis | Semgrep, Gitleaks, `npm audit`, Trivy |
| Exploração manual | Lógica de negócio, autorização, fluxos estranhos | Burp Suite, OWASP ZAP, duas contas de teste |
| Testes automatizados | Regressões: o bug corrigido não volta | Vitest/Jest, supertest, Playwright |

## Nesta seção

- [O fluxo em 6 passos](/como-testar/fluxo): do modelo de ameaças à correção com teste de
  regressão, com objetivo, procedimento, resultado esperado e tempo estimado de cada passo.
  Inclui o roteiro detalhado para testar autorização com duas contas.
- [Testes de segurança automatizados](/como-testar/testes-automatizados): exemplos completos com
  Vitest e supertest para "usuário A não lê o recurso do usuário B", rotas de admin, mass
  assignment, rate limit e entrada maliciosa, além de testes guiados por uma matriz de autorização.

> [!TIP]
> Comece pelo passo 4 do fluxo (testar autorização com duas contas) em um projeto que você já
> tenha. É o teste com maior chance de encontrar um bug real na primeira tentativa.

## Antes de começar

- Teste apenas aplicações **suas** ou ambientes em que você tem autorização explícita. Atacar
  sistemas de terceiros sem permissão é ilegal, mesmo "só para aprender". Para treinar em alvos
  alheios, use os [laboratórios](/pratica/laboratorios) feitos para isso.
- Use um ambiente local ou de homologação com dados falsos, nunca produção.
- Tenha o projeto rodando localmente e conheça as [ferramentas](/ferramentas) básicas.
