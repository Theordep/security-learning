---
title: Comece aqui
description: Boas-vindas, o que este guia cobre e um caminho concreto para as suas primeiras semanas estudando segurança.
order: 1
---

Este guia existe para quem já programa (TypeScript, Next.js, Node, Prisma), mas nunca estudou
segurança de verdade. A ideia não é transformar você em pentester, e sim fazer com que você
**reconheça** as falhas mais comuns, saiba **testar** a sua própria aplicação e tenha **ferramentas**
rodando no seu projeto para pegar o que escapar da revisão. Num mundo em que boa parte do código é
escrita às pressas ou gerada por IA, isso virou habilidade básica de quem desenvolve software.

## O que você vai encontrar aqui

O guia segue uma ideia simples: segurança se aprende principalmente **atacando e quebrando coisas**
em ambientes feitos para isso, e só depois consolidando com teoria. Por isso a teoria vem sempre
acompanhada de código vulnerável, código corrigido e um laboratório para praticar.

Tudo é voltado para o seu stack: os exemplos usam route handlers e server actions do Next.js,
Express e Prisma sempre que possível.

## As seções do site

| Seção | O que tem |
|---|---|
| [Comece aqui](/comece-aqui) | Esta introdução, [como usar o guia](/comece-aqui/como-usar) e [a mentalidade de segurança](/comece-aqui/mentalidade). |
| [Fundamentos](/fundamentos) | O vocabulário básico: [OWASP Top 10](/fundamentos/owasp-top-10), [OWASP API Security Top 10](/fundamentos/owasp-api-top-10), [CWE Top 25](/fundamentos/cwe-top-25), [modelagem de ameaças](/fundamentos/threat-modeling), [criptografia aplicada](/fundamentos/criptografia-aplicada), [autenticação e autorização](/fundamentos/autenticacao-autorizacao) e [cadeia de suprimentos](/fundamentos/cadeia-de-suprimentos). |
| [Prática](/pratica) | Onde treinar sem quebrar a lei: [laboratórios](/pratica/laboratorios) (PortSwigger, Juice Shop, DVWA), [CTFs e trilhas](/pratica/ctfs-e-trilhas) e como [ler CVEs e writeups](/pratica/cves-e-writeups). |
| [Ferramentas](/ferramentas) | SAST, SCA, detecção de secrets, DAST, fuzzing, IaC e containers, testes de API, e um setup mínimo para qualquer projeto. |
| [Código gerado por IA](/codigo-com-ia) | Os [riscos que mais aparecem](/codigo-com-ia/riscos-comuns) em código de LLM e os [hábitos que evitam problemas](/codigo-com-ia/habitos-e-checklist). |
| [Como testar na prática](/como-testar) | [Um fluxo em 6 passos](/como-testar/fluxo) para testar sua aplicação e como escrever [testes de segurança como testes normais](/como-testar/testes-automatizados). |
| [Referências](/referencias) | [Leituras](/referencias/leituras), [certificações](/referencias/certificacoes) e um [glossário](/referencias/glossario). |

> [!TIP]
> Se você nunca viu um termo (IDOR, SSRF, XSS, SAST...), procure no
> [glossário](/referencias/glossario). Não precisa decorar nada antes de começar.

## Um caminho para as próximas semanas

Se você quiser um roteiro direto, sem pensar muito, siga estes três passos. Eles cobrem teoria,
ferramentas e prática ofensiva, nessa ordem.

### 1. PortSwigger Web Security Academy

A [Web Security Academy](https://portswigger.net/web-security) é gratuita e tem laboratórios
interativos excelentes. Comece pelos tópicos que mais aparecem em aplicações reais:

- [SQL injection](https://portswigger.net/web-security/sql-injection)
- [Cross-site scripting (XSS)](https://portswigger.net/web-security/cross-site-scripting)
- [Controle de acesso](https://portswigger.net/web-security/access-control) (inclui IDOR)
- [SSRF](https://portswigger.net/web-security/ssrf)

Em paralelo, leia as páginas correspondentes deste guia:
[A05: Injeção](/fundamentos/owasp-top-10/a05-injecao) e
[A01: Controle de acesso quebrado](/fundamentos/owasp-top-10/a01-controle-de-acesso-quebrado).

### 2. Semgrep e Gitleaks em um projeto seu

Escolha um projeto pessoal (de preferência um que você escreveu com ajuda de IA) e rode:

- **Semgrep** para análise estática do código ([SAST](/ferramentas/sast)).
- **Gitleaks** para procurar chaves e senhas commitadas ([secrets](/ferramentas/secrets)).
- `npm audit` para dependências com vulnerabilidades conhecidas ([SCA](/ferramentas/sca)).

O objetivo é ver achados reais no **seu** código e entender cada um. Depois, coloque tudo no CI.

### 3. Quebrar o OWASP Juice Shop com o Burp

O OWASP Juice Shop é uma loja propositalmente vulnerável que você roda localmente. Use o Burp Suite
Community (ou o OWASP ZAP) como proxy para interceptar e alterar requisições, e tente resolver os
desafios. Veja como montar o ambiente em [laboratórios](/pratica/laboratorios) e como usar as
ferramentas em [DAST](/ferramentas/dast).

> [!IMPORTANT]
> Teste apenas o que é seu ou o que foi feito para ser atacado (laboratórios, CTFs). Atacar sistemas
> de terceiros sem autorização por escrito é crime. Leia
> [a mentalidade de segurança](/comece-aqui/mentalidade#ética-e-legalidade) antes de começar.

## Para fixar

- [ ] Sei quais são as seções do guia e o que cada uma cobre.
- [ ] Criei uma conta na PortSwigger Web Security Academy.
- [ ] Escolhi um projeto meu para rodar Semgrep e Gitleaks.
- [ ] Sei que só posso atacar ambientes meus ou feitos para isso.

## Para ir além

- [PortSwigger Web Security Academy](https://portswigger.net/web-security)
- [OWASP Top 10](https://owasp.org/Top10/)
- [OWASP Juice Shop](https://owasp.org/www-project-juice-shop/)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)
