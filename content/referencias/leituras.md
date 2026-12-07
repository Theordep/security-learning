---
title: Leituras
description: Livros e guias da OWASP para aprofundar em segurança de aplicações, com uma ordem de leitura sugerida.
order: 1
---

Esta página lista leituras que complementam o guia: alguns livros consolidados e os principais
projetos gratuitos da OWASP. Não é preciso ler tudo, e muito menos de capa a capa. A maior parte
deste material funciona melhor como referência consultada enquanto você pratica nos
[laboratórios](/pratica/laboratorios) ou revisa o seu próprio código.

## Livros

### The Web Application Hacker's Handbook

*The Web Application Hacker's Handbook: Finding and Exploiting Security Flaws*, de Dafydd Stuttard
e Marcus Pinto (2ª edição, Wiley, 2011). Stuttard é o criador do Burp Suite e fundador da
PortSwigger.

- **O que é:** o clássico sobre ataques a aplicações web. Percorre metodicamente mapeamento da
  aplicação, autenticação, sessão, controle de acesso, injeção, XSS, lógica de negócio e mais.
- **Ainda vale?** Para **conceitos e metodologia**, sim: a forma de pensar o teste continua
  atual. Já exemplos de tecnologias, ferramentas e alguns ataques ficaram datados (não cobre SPAs
  modernas, APIs JSON, OAuth atual etc.).
- **Sucessor moderno:** a [PortSwigger Web Security Academy](https://portswigger.net/web-security),
  gratuita e mantida pela mesma empresa, é na prática a sucessora em espírito do livro, com
  conteúdo atualizado e laboratórios interativos.

### Real-World Bug Hunting

*Real-World Bug Hunting: A Field Guide to Web Hacking*, de Peter Yaworski (No Starch Press, 2019).

- **O que é:** cada capítulo apresenta uma classe de vulnerabilidade (open redirect, XSS, SSRF,
  IDOR, condições de corrida, entre outras) e analisa relatos reais de bug bounty que a exploraram.
- **Por que ler:** mostra como bugs aparecem em sistemas de verdade, de empresas grandes, e não
  só em exemplos didáticos. Combina bem com a página [Lendo CVEs e writeups](/pratica/cves-e-writeups).
- **Para quem:** quem quer desenvolver o olhar de atacante; é uma leitura leve e concreta.

### Secure by Design

*Secure by Design*, de Dan Bergh Johnsson, Daniel Deogun e Daniel Sawano (Manning, 2019).

- **O que é:** um livro sobre segurança vista pelo lado do **design de software**, não do ataque.
  Usa ideias de Domain-Driven Design (objetos de domínio, value objects, invariantes) para
  construir código que é seguro por construção.
- **Por que ler:** é o livro desta lista mais próximo do seu dia a dia de desenvolvedor. Ideias
  como "valide na fronteira e represente dados válidos com tipos próprios" se traduzem diretamente
  para TypeScript com zod e tipos de domínio.
- **Para quem:** quem já programa com frequência e quer escrever código menos propenso a bugs de
  segurança, em vez de só caçá-los depois.

### Leituras complementares

- *Alice and Bob Learn Application Security*, de Tanya Janca (Wiley, 2020): introdução ampla a
  segurança de aplicações voltada a desenvolvedores.
- *Threat Modeling: Designing for Security*, de Adam Shostack (Wiley, 2014): referência sobre
  modelagem de ameaças e STRIDE. Veja também [Threat modeling](/fundamentos/threat-modeling).
- *API Security in Action*, de Neil Madden (Manning, 2020): autenticação, tokens e autorização em
  APIs, com profundidade.
- *Hacking APIs*, de Corey Ball (No Starch Press, 2022): testes de segurança em APIs pelo lado
  ofensivo.

## Projetos da OWASP

A OWASP (Open Worldwide Application Security Project) é uma fundação sem fins lucrativos que mantém
projetos abertos e gratuitos. Além do [OWASP Top 10](/fundamentos/owasp-top-10), quatro projetos
são especialmente úteis para desenvolvedores.

### OWASP Cheat Sheet Series

Uma coleção de guias curtos e práticos, um por tema: autenticação, gerenciamento de sessão,
armazenamento de senhas, prevenção de XSS, prevenção de SQL injection, segurança de Node.js,
upload de arquivos, JWT e dezenas de outros.

**Como usar:** antes de implementar algo sensível (login, upload, reset de senha), leia a cheat
sheet correspondente. São textos de poucas páginas, direto ao ponto, e costumam trazer exemplos de
código. É provavelmente o recurso da OWASP com melhor custo-benefício para quem programa.

### OWASP ASVS

O **Application Security Verification Standard** é uma lista de requisitos de segurança
verificáveis, organizada por capítulos (autenticação, sessão, controle de acesso, validação,
criptografia, logs, APIs, configuração etc.). A versão 5.0 foi publicada em 2025; confira no site
oficial qual é a atual.

Os requisitos são agrupados em três níveis:

| Nível | Ideia geral | Quando usar |
|---|---|---|
| **L1** | O mínimo, primeira camada de defesa | Qualquer aplicação; ponto de partida |
| **L2** | Proteções padrão para a maioria das aplicações | Aplicações que lidam com dados pessoais ou negócios relevantes (a maioria) |
| **L3** | O nível mais rigoroso, com defesa em profundidade | Sistemas críticos: saúde, finanças, infraestrutura, dados muito sensíveis |

**Como usar como checklist de requisitos:**

1. Escolha o nível-alvo do seu projeto (para a maioria, L1 como meta inicial e L2 como meta real).
2. Filtre os capítulos que se aplicam (sem upload de arquivos? pule esse capítulo).
3. Transforme os requisitos relevantes em itens de backlog, critérios de aceite ou testes
   automatizados (veja [Testes de segurança automatizados](/como-testar/testes-automatizados)).
4. Revise a lista a cada funcionalidade nova importante.

Diferença em relação ao Top 10: o Top 10 é uma lista de **conscientização** sobre os riscos mais
comuns; o ASVS é um **padrão de requisitos** detalhado, feito para ser verificado item a item.

### OWASP WSTG

O **Web Security Testing Guide** descreve **como testar** cada aspecto de uma aplicação web:
coleta de informações, configuração, gerenciamento de identidade, autenticação, autorização,
sessão, validação de entrada, tratamento de erros, criptografia, lógica de negócio, lado do
cliente e APIs. Cada teste tem um identificador (por exemplo, `WSTG-ATHZ-04` para IDOR), objetivo e
procedimento.

**Como usar:** quando o [fluxo em 6 passos](/como-testar/fluxo) chegar à exploração manual, use os
capítulos do WSTG como roteiro do que verificar. O ASVS diz **o que** precisa ser verdade; o WSTG
diz **como** verificar.

### OWASP SAMM

O **Software Assurance Maturity Model** é um modelo para avaliar e melhorar a maturidade de
segurança de uma **organização** (não de uma aplicação). Ele organiza práticas em cinco funções de
negócio: governança, design, implementação, verificação e operações. Você provavelmente não vai
usá-lo agora, mas é útil saber que existe quando estiver em uma empresa discutindo "como montar um
programa de segurança".

## Ordem de leitura sugerida

1. **OWASP Top 10** (já coberto em [Fundamentos](/fundamentos)): o vocabulário básico.
2. **OWASP Cheat Sheet Series**, sob demanda: leia a de cada tema quando for implementá-lo.
3. **PortSwigger Web Security Academy**, junto com a prática: teoria e laboratório no mesmo lugar.
4. **Real-World Bug Hunting**: para ver os mesmos bugs em sistemas reais.
5. **OWASP ASVS** nível 1: aplique como checklist em um projeto seu.
6. **Secure by Design**: para mudar a forma como você projeta código.
7. **OWASP WSTG** e **The Web Application Hacker's Handbook**: quando quiser testar de forma mais
   sistemática, como um pentester.
8. **OWASP SAMM**: quando o assunto for o processo de segurança de uma equipe ou empresa.

> [!TIP]
> Não espere terminar a lista para praticar. Para cada leitura, escolha um laboratório ou uma
> parte do seu próprio código onde aplicar o que leu na mesma semana.

## Para fixar

- [ ] Sei a diferença entre OWASP Top 10 (conscientização), ASVS (requisitos) e WSTG (como testar).
- [ ] Sei o que significam os níveis L1, L2 e L3 do ASVS e qual faz sentido para meu projeto.
- [ ] Antes de implementar algo sensível, consulto a cheat sheet correspondente.
- [ ] Escolhi um livro para começar e um laboratório para praticar junto.

## Para ir além

- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)
- [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/)
- [OWASP Web Security Testing Guide](https://owasp.org/www-project-web-security-testing-guide/)
- [OWASP SAMM](https://owaspsamm.org/)
- [PortSwigger Web Security Academy](https://portswigger.net/web-security)
- [OWASP: lista de projetos](https://owasp.org/projects/)
