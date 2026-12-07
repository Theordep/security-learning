---
title: Certificações
description: As principais certificações de segurança para quem está começando, o foco de cada uma e quando elas valem a pena.
order: 2
---

Certificações são uma forma de estruturar o estudo e de sinalizar conhecimento para recrutadores.
Elas não são obrigatórias para trabalhar com segurança, e menos ainda para escrever código seguro
no seu dia a dia como desenvolvedor. Esta página apresenta as mais citadas para iniciantes, o que
cada uma cobre e para quem faz sentido, para que você decida com calma se e quando investir em uma.

> [!WARNING]
> Preços, formatos de prova, duração, validade e até o nome das certificações mudam com
> frequência. As descrições abaixo são gerais e refletem o cenário de 2026. **Sempre confira o site
> oficial** antes de comprar um voucher ou um curso. Esta página não lista preços de propósito.

## Visão geral

| Certificação | Emissor | Nível | Foco | Formato geral |
|---|---|---|---|---|
| Security+ | CompTIA | Base | Fundamentos amplos de segurança | Prova teórica com questões práticas simuladas |
| eJPT | INE Security | Entrada | Pentest de rede e web básico | Prova prática em laboratório |
| PNPT | TCM Security | Entrada a intermediário | Pentest completo com relatório | Pentest prático de vários dias + relatório + apresentação |
| OSCP | OffSec | Avançado | Pentest prático, exploração | Prova prática longa + relatório |
| BSCP | PortSwigger | Intermediário | Segurança de aplicações web | Prova prática contra aplicações web |
| OSWE | OffSec | Avançado | Revisão de código e exploração web (white-box) | Prova prática longa + relatório |

## Certificações de base e de pentest

### CompTIA Security+

- **Foco:** fundamentos amplos e independentes de fornecedor: ameaças e vulnerabilidades,
  arquitetura segura, criptografia básica, identidade e acesso, operações de segurança, resposta a
  incidentes, governança e conformidade.
- **Formato:** prova com questões de múltipla escolha e questões baseadas em desempenho
  (simulações). O conteúdo segue um código de prova que é revisado periodicamente; a certificação
  tem validade e exige renovação. Confira a versão vigente no site da CompTIA.
- **Para quem:** quem quer uma base teórica organizada de segurança em geral, ou mira vagas que a
  pedem como requisito (comum em empresas que atendem governos e em algumas consultorias). É mais
  larga do que profunda: pouco sobre código e aplicações web.

### eJPT (eLearnSecurity Junior Penetration Tester)

- **Emissor:** INE Security (antes eLearnSecurity).
- **Foco:** primeiro contato prático com pentest: reconhecimento, varredura de rede, enumeração de
  serviços, exploração básica de hosts e aplicações web, pivoteamento simples.
- **Formato:** prova prática em um ambiente de laboratório, respondendo perguntas a partir do que
  você descobre e explora nele.
- **Para quem:** iniciantes que querem validar que conseguem conduzir um pentest simples de ponta
  a ponta. Bom primeiro passo antes de certificações práticas mais difíceis.

### PNPT (Practical Network Penetration Tester)

- **Emissor:** TCM Security.
- **Foco:** simular um pentest real: reconhecimento (incluindo OSINT), comprometimento de um
  ambiente corporativo com forte ênfase em Active Directory, e **comunicação dos resultados**.
- **Formato:** um pentest prático de vários dias, seguido de um relatório profissional e de uma
  apresentação oral (debrief) dos achados.
- **Para quem:** quem quer uma certificação prática e próxima do trabalho real de consultoria. O
  componente de relatório e apresentação é um diferencial, porque é exatamente o que se faz no
  dia a dia de um pentester.

### OSCP (OffSec Certified Professional)

- **Emissor:** OffSec (antes Offensive Security), associada ao curso PEN-200.
- **Foco:** pentest prático e exploração: enumeração, exploração de vulnerabilidades, escalação de
  privilégio em Linux e Windows, Active Directory.
- **Formato:** prova prática longa (cerca de um dia inteiro de ataque a um ambiente de laboratório),
  seguida da entrega de um relatório. Em 2024 a OffSec introduziu a variante OSCP+, com validade
  limitada; confira as regras atuais no site oficial.
- **Para quem:** quem quer seguir carreira em pentest ofensivo. É conhecida e respeitada no
  mercado, mas exige bastante preparo prévio. Não é um bom primeiro passo para quem nunca fez
  CTFs ou laboratórios.

## Certificações focadas em segurança de aplicações

Se o seu interesse é segurança **de código e de aplicações web** (o foco deste guia), estas são
mais próximas do assunto do que as de pentest de rede.

### Burp Suite Certified Practitioner (BSCP)

- **Emissor:** PortSwigger, a empresa do Burp Suite e da Web Security Academy.
- **Foco:** encontrar e explorar vulnerabilidades web (injeção, XSS, controle de acesso, SSRF,
  autenticação, entre outras) usando o Burp Suite.
- **Formato:** prova prática com tempo limitado, em que você precisa comprometer aplicações web.
  O conteúdo cobrado vem da própria Web Security Academy.
- **Para quem:** quem já fez boa parte dos [laboratórios da PortSwigger](/pratica/laboratorios)
  e quer formalizar esse conhecimento. É a mais diretamente ligada ao conteúdo deste site.

### OSWE (OffSec Web Expert)

- **Emissor:** OffSec, associada ao curso WEB-300 (Advanced Web Attacks and Exploitation).
- **Foco:** análise **white-box**: ler o código-fonte de aplicações web, encontrar
  vulnerabilidades e escrever exploits que encadeiam várias falhas.
- **Formato:** prova prática longa seguida de relatório.
- **Para quem:** desenvolvedores e profissionais de AppSec avançados. Combina muito bem com o
  perfil de quem sabe programar, mas é um objetivo de médio a longo prazo, não de início.

> [!NOTE]
> Existem outras certificações voltadas ao ciclo de desenvolvimento seguro, como a CSSLP, da
> ISC2, mais teórica e orientada a processos. Elas costumam exigir experiência profissional prévia
> comprovada.

## Vale a pena?

Certificações são **opcionais**. Pontos a considerar:

- **Elas não substituem prática.** Um portfólio com laboratórios resolvidos, writeups de CTFs,
  relatórios de bug bounty (mesmo os que foram duplicados), ferramentas ou regras de Semgrep
  publicadas e testes de segurança no seu GitHub mostram o mesmo conhecimento, e às vezes mais.
- **Para desenvolvedores**, o retorno maior costuma vir de aplicar segurança no próprio trabalho:
  o [fluxo em 6 passos](/como-testar/fluxo), [testes automatizados](/como-testar/testes-automatizados)
  e ferramentas no CI.
- **Para quem quer migrar para segurança**, uma certificação ajuda a passar por filtros de
  currículo. Escolha pelo tipo de vaga: pentest (eJPT, PNPT, OSCP), AppSec (BSCP, OSWE), áreas
  mais amplas ou corporativas (Security+).
- **Custo e tempo:** algumas são caras e exigem meses de preparo. Faça primeiro o material gratuito
  ([PortSwigger Academy, TryHackMe, Hack The Box](/pratica/ctfs-e-trilhas)) para saber se gosta da
  área antes de investir.

### Uma sequência possível

1. Material gratuito: PortSwigger Web Security Academy e trilhas iniciais do TryHackMe.
2. Se quiser algo formal de entrada: eJPT (pentest) ou Security+ (fundamentos).
3. Para aplicações web: BSCP.
4. Para aprofundar: PNPT, OSCP ou OSWE, conforme o rumo de carreira.

> [!TIP]
> Documente o caminho. Um writeup por laboratório ou CTF publicado em um blog ou no GitHub é, ao
> mesmo tempo, revisão de estudo e portfólio. Veja [Lendo CVEs e writeups](/pratica/cves-e-writeups).

## Para fixar

- [ ] Sei a diferença entre certificações de base (Security+), de pentest (eJPT, PNPT, OSCP) e de AppSec (BSCP, OSWE).
- [ ] Sei que formatos e preços mudam e que devo conferir o site oficial.
- [ ] Entendo que um portfólio de laboratórios e writeups também demonstra conhecimento.
- [ ] Se eu for fazer uma certificação, escolhi pela vaga ou área que quero, não pela fama.

## Para ir além

- [CompTIA Security+](https://www.comptia.org/certifications/security)
- [INE (eJPT)](https://ine.com/)
- [TCM Security (PNPT)](https://tcm-sec.com/)
- [OffSec: OSCP (PEN-200)](https://www.offsec.com/courses/pen-200/)
- [OffSec: OSWE (WEB-300)](https://www.offsec.com/courses/web-300/)
- [PortSwigger: Burp Suite Certified Practitioner](https://portswigger.net/web-security/certification)
