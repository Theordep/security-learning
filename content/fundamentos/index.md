---
title: Fundamentos
description: O vocabulário, a forma de pensar e as áreas onde os bugs de segurança reais costumam morar.
order: 2
---

Esta seção é a base teórica do guia. Não é preciso decorar tudo antes de ir para a
[Prática](/pratica), mas cada página aqui vai fazer os laboratórios e as ferramentas fazerem
muito mais sentido. A ideia é sair daqui sabendo **dar nome** aos problemas, **pensar** como
alguém que quer quebrar o seu sistema e **reconhecer** os pontos do código onde os erros mais
caros acontecem.

## Por que nesta ordem

A ordem segue três etapas, do mais geral para o mais específico.

### 1. Vocabulário: as listas de referência

Antes de procurar falhas, você precisa saber como elas se chamam. As três listas abaixo são o
"idioma comum" de quem trabalha com segurança: aparecem em relatórios de ferramentas, em
vagas de emprego, em CVEs e em writeups de bug bounty.

- **OWASP Top 10**: os riscos mais críticos em aplicações web.
- **OWASP API Security Top 10**: o recorte específico para APIs, onde autorização é o
  problema dominante.
- **CWE Top 25**: classes de fraquezas de software independentes de linguagem, calculadas a
  partir de dados reais de vulnerabilidades publicadas.

### 2. Forma de pensar: modelagem de ameaças

Listas dizem *o que* costuma dar errado. A modelagem de ameaças ensina a perguntar *o que pode
dar errado no meu sistema*, olhando para os dados, os pontos de entrada e as fronteiras de
confiança. É a habilidade que mais diferencia um desenvolvedor que "roda ferramentas" de um
desenvolvedor que escreve código seguro.

### 3. Onde os bugs reais moram

Com o vocabulário e a forma de pensar, o próximo passo é aprofundar nas três áreas onde a
maioria dos incidentes reais começa:

- **Criptografia aplicada**: não é sobre implementar algoritmos, e sim sobre **não errar o
  uso** (senhas, tokens, JWT, TLS).
- **Autenticação e autorização**: sessões, cookies, CSRF, CORS, OAuth2/OIDC e, principalmente,
  IDOR/BOLA, o bug mais comum em APIs.
- **Cadeia de suprimentos**: as centenas de dependências que entram no seu projeto com um
  `npm install`, e os segredos que escapam para o repositório.

> [!IMPORTANT]
> Se você só tiver tempo para uma página desta seção, leia
> [Autenticação e autorização](/fundamentos/autenticacao-autorizacao). A maior parte dos
> bugs reais em aplicações modernas está em **autorização**: o usuário A consegue acessar o
> recurso do usuário B.

## Páginas desta seção

| Página | O que você aprende |
|---|---|
| [OWASP Top 10 (2025)](/fundamentos/owasp-top-10) | Os dez riscos mais críticos em aplicações web, um por página |
| [OWASP API Security Top 10 (2023)](/fundamentos/owasp-api-top-10) | Os riscos específicos de APIs: BOLA, mass assignment, SSRF, consumo de recursos |
| [CWE Top 25](/fundamentos/cwe-top-25) | O que é CWE, CVE e CVSS, e as 25 fraquezas mais perigosas agrupadas por família |
| [Modelagem de ameaças](/fundamentos/threat-modeling) | As quatro perguntas, diagramas de fluxo de dados, fronteiras de confiança e STRIDE |
| [Criptografia aplicada](/fundamentos/criptografia-aplicada) | Hash vs. criptografia, armazenamento de senhas, AES-GCM, JWT e TLS |
| [Autenticação e autorização](/fundamentos/autenticacao-autorizacao) | Sessões, cookies, CSRF, CORS, OAuth2/OIDC, IDOR/BOLA e multi-tenant |
| [Segurança da cadeia de suprimentos](/fundamentos/cadeia-de-suprimentos) | Dependências vulneráveis e maliciosas, lockfiles, segredos vazados, SBOM e SLSA |

## Como estudar esta seção

1. Leia as três listas de forma rápida, só para reconhecer os nomes. Você vai voltar a elas
   muitas vezes.
2. Faça a modelagem de ameaças de um projeto seu (o exercício de 30 minutos da página).
3. Leia as três páginas finais com o seu código aberto ao lado e procure os padrões
   vulneráveis nele.
4. Para cada tema, faça os laboratórios correspondentes da
   [PortSwigger Web Security Academy](/pratica/laboratorios): ler sobre IDOR é útil, explorar um
   IDOR é o que fixa.

> [!TIP]
> Não tente ler tudo de uma vez. Alternar uma página de teoria com um laboratório prático
> rende muito mais do que maratonar a teoria.
