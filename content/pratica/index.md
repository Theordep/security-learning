---
title: Prática
description: Por que atacar sistemas feitos para isso é o jeito mais rápido de aprender segurança, e por onde começar.
order: 3
---

Você pode ler dez vezes a definição de SQL injection e ainda assim não reconhecer o bug quando ele aparece no seu próprio código. Segurança é uma habilidade prática: o que fixa o conhecimento é ver uma requisição maliciosa funcionar, entender por que funcionou e depois escrever o código que impede o ataque. Esta seção mostra onde praticar com segurança e como transformar cada exercício em aprendizado para o código que você escreve no dia a dia.

## Por que praticar acelera o aprendizado

Ler teoria dá vocabulário. Praticar dá **intuição**, e é a intuição que faz você parar no meio de um code review e pensar "esse `id` vem da URL, quem garante que ele pertence ao usuário logado?".

Alguns motivos concretos:

- **Você aprende o que o atacante enxerga.** Como desenvolvedor, você vê a aplicação pela interface. O atacante vê requisições HTTP, parâmetros, cabeçalhos e respostas. Laboratórios forçam você a trocar de ponto de vista.
- **O erro fica memorável.** Depois de extrair a tabela de usuários de um laboratório com um `' OR 1=1--`, é difícil esquecer por que consultas parametrizadas existem.
- **Você treina o processo, não só o conceito.** Reconhecer pontos de entrada, formular hipóteses, testar, observar a resposta e ajustar: é o mesmo ciclo que você vai usar para testar suas próprias APIs (veja [Como testar na prática](/como-testar/fluxo)).
- **Ferramentas fazem sentido.** O Burp Suite parece confuso até você usá-lo para resolver um laboratório. Depois disso, ele vira extensão natural do navegador.

> [!IMPORTANT]
> O objetivo final não é virar pentester, e sim escrever código melhor. Para cada vulnerabilidade que você explorar, pergunte: "onde isso poderia existir no meu projeto, e como eu escreveria um teste que pegaria esse bug?".

## O que você encontra nesta seção

| Página | O que é | Quando usar |
|---|---|---|
| [Laboratórios](/pratica/laboratorios) | PortSwigger Web Security Academy, OWASP Juice Shop e DVWA | Primeiro passo. Aprender cada classe de vulnerabilidade de forma isolada e guiada |
| [CTFs e trilhas guiadas](/pratica/ctfs-e-trilhas) | Hack The Box, TryHackMe, PicoCTF | Depois dos primeiros laboratórios. Treinar raciocínio em desafios menos guiados |
| [Lendo CVEs e writeups](/pratica/cves-e-writeups) | CVE, CVSS, bancos de vulnerabilidades, relatórios de bug bounty | Sempre, em paralelo. Entender bugs reais e levar as lições para o seu código |

## Uma ordem que funciona

1. **Base teórica mínima.** Leia o [OWASP Top 10](/fundamentos/owasp-top-10) e a página de [autenticação e autorização](/fundamentos/autenticacao-autorizacao). Não precisa decorar nada, só saber que as categorias existem.
2. **PortSwigger Academy.** Faça os laboratórios de nível Apprentice dos tópicos principais (SQL injection, XSS, controle de acesso, autenticação). É material gratuito e muito bem explicado.
3. **Juice Shop local.** Rode o Juice Shop no seu computador e tente resolver desafios de 1 e 2 estrelas usando o Burp Suite Community.
4. **Ferramentas no seu projeto.** Instale o setup mínimo descrito em [Ferramentas](/ferramentas) em um projeto seu e veja o que aparece.
5. **CTFs e writeups.** Quando os laboratórios guiados ficarem fáceis, passe para trilhas do TryHackMe ou desafios do PicoCTF, e comece a ler um writeup por semana.

> [!TIP]
> Reserve blocos curtos e frequentes (por exemplo, 45 minutos, três vezes por semana) em vez de uma maratona mensal. Laboratórios de segurança se encaixam bem em sessões curtas, e a repetição espaçada ajuda a fixar os padrões.

## Como registrar o que você aprende

Mantenha um repositório privado ou um caderno de notas com uma entrada por laboratório ou desafio:

```md
## [Data] Nome do laboratório

- Classe de vulnerabilidade: (ex.: IDOR / BOLA)
- Onde estava o bug: (parâmetro, endpoint, cabeçalho)
- Como explorei: (passos e requisição usada)
- Por que funcionou: (causa raiz em uma frase)
- Como eu corrigiria em Next.js/Prisma: (trecho de código)
- Como eu detectaria: (teste automatizado, regra de SAST, revisão manual)
```

As duas últimas linhas são as mais importantes. Elas transformam "resolvi um desafio" em "sei evitar esse bug no meu trabalho".

## Ética e legalidade

> [!CAUTION]
> Só ataque sistemas que você tem **autorização explícita** para testar: laboratórios feitos para isso, aplicações que você mesmo roda localmente, plataformas de CTF dentro das regras delas e programas de bug bounty dentro do escopo publicado. Testar sistemas de terceiros sem permissão (mesmo "só para ver se funciona", mesmo sem causar dano) pode ser crime. No Brasil, a Lei 12.737/2012 tipifica a invasão de dispositivo informático; outros países têm leis equivalentes. Na dúvida, não teste.

Algumas regras práticas:

- **Ferramentas automatizadas** (scanners, fuzzers, força bruta) geram tráfego intenso. Aponte-as somente para alvos seus ou explicitamente autorizados.
- **Programas de bug bounty** têm escopo e regras próprias (domínios permitidos, técnicas proibidas, limites de requisições). Leia tudo antes de começar.
- **Se você encontrar uma falha por acaso** em um sistema real, não continue explorando. Procure o canal de divulgação responsável da organização (muitas publicam um arquivo `/.well-known/security.txt`).
- **No trabalho**, tenha autorização por escrito antes de testar qualquer ambiente da empresa, inclusive o de homologação.

## Para fixar

- [ ] Entendi por que praticar ataques ajuda a escrever código mais seguro.
- [ ] Sei a ordem sugerida: teoria mínima, PortSwigger, Juice Shop, ferramentas, CTFs e writeups.
- [ ] Tenho um lugar para registrar cada laboratório, incluindo "como corrigiria" e "como detectaria".
- [ ] Sei que só posso testar sistemas para os quais tenho autorização explícita.

## Para ir além

- [PortSwigger Web Security Academy](https://portswigger.net/web-security)
- [OWASP Juice Shop](https://owasp.org/www-project-juice-shop/)
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [security.txt (RFC 9116)](https://www.rfc-editor.org/rfc/rfc9116)
