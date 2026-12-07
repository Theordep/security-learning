---
title: Laboratórios
description: PortSwigger Web Security Academy, OWASP Juice Shop e DVWA, com um plano de estudos e um setup local seguro.
order: 1
---

Laboratórios são aplicações construídas de propósito com vulnerabilidades, para você explorar sem medo e sem risco legal. São o melhor primeiro passo depois da teoria: cada laboratório isola um tipo de falha, então você aprende uma coisa de cada vez. Nesta página você vai conhecer os três mais usados, como rodá-los com segurança e uma ordem para estudá-los.

> [!IMPORTANT]
> Se você só tiver tempo para uma coisa, faça a **PortSwigger Web Security Academy**. É gratuita, tem teoria e laboratórios lado a lado e cobre praticamente todo o [OWASP Top 10](/fundamentos/owasp-top-10).

## PortSwigger Web Security Academy

A Web Security Academy é mantida pela PortSwigger, a empresa que desenvolve o Burp Suite. O conteúdo e os laboratórios são gratuitos; basta criar uma conta.

### Como é organizada

- **Tópicos**: cada classe de vulnerabilidade (SQL injection, XSS, controle de acesso etc.) tem uma página de teoria com exemplos, seguida de laboratórios.
- **Laboratórios**: cada um sobe uma instância isolada de um site vulnerável, hospedada pela própria PortSwigger, só para você. O objetivo vem descrito no enunciado ("acesse a conta do usuário `carlos`", "delete o usuário X") e o laboratório é marcado como resolvido automaticamente.
- **Níveis**:
  - **Apprentice**: o conceito puro, com pouca ou nenhuma proteção. Comece por aqui.
  - **Practitioner**: o mesmo conceito com obstáculos realistas (filtros, validações parciais, contextos diferentes). É onde está a maior parte do aprendizado.
  - **Expert**: variações difíceis e técnicas avançadas. Deixe para depois.
- **Learning paths**: a Academy oferece trilhas sugeridas que agrupam tópicos em sequência. Vale conferir a versão atual no site.

### Burp Suite Community

Os laboratórios foram pensados para serem resolvidos com o **Burp Suite**, um proxy que fica entre o navegador e o servidor e permite ver e alterar cada requisição. A edição **Community** é gratuita e suficiente para a grande maioria dos laboratórios de nível Apprentice e Practitioner. O próprio Burp traz um navegador Chromium pré-configurado (aba Proxy, botão "Open browser"), então você não precisa configurar certificados.

As ferramentas do Burp que você mais vai usar estão explicadas em [DAST](/ferramentas/dast#burp-suite-community). Em resumo: **Proxy** para interceptar, **Repeater** para reenviar uma requisição alterando um detalhe de cada vez e **Intruder** para testar listas de valores (limitado em velocidade na Community).

### Ordem sugerida de tópicos

A ordem abaixo prioriza o que mais aparece em aplicações web modernas como as que você escreve (APIs em Node/Next.js com banco relacional):

| # | Tópico | Por que nessa posição |
|---|---|---|
| 1 | SQL injection | Ensina o conceito central de "dado virando código". Base para todas as injeções |
| 2 | Cross-site scripting (XSS) | Mesma ideia no navegador. Importante para quem escreve React |
| 3 | Access control | Onde está a maioria dos bugs reais (IDOR, escalação de privilégio) |
| 4 | Authentication | Login, reset de senha, 2FA, força bruta |
| 5 | Business logic vulnerabilities | Falhas que nenhuma ferramenta acha: preço negativo, etapas puladas |
| 6 | Server-side request forgery (SSRF) | Comum em funcionalidades de "importar URL" e webhooks |
| 7 | Path traversal e File upload | Qualquer app que lida com arquivos |
| 8 | CSRF e CORS | Entender cookies, mesma origem e cabeçalhos |
| 9 | Information disclosure | Mensagens de erro, arquivos esquecidos, stack traces |
| 10 | API testing, JWT, OAuth | Específicos de APIs e autenticação moderna |
| 11 | Race conditions, NoSQL injection, Prototype pollution, SSTI | Tópicos mais avançados, relevantes para o ecossistema JavaScript |

> [!TIP]
> Em cada tópico, faça todos os laboratórios Apprentice e só alguns Practitioner antes de passar para o próximo. Volte depois para completar. Ver todos os tópicos cedo dá uma visão geral mais útil do que dominar um só.

## OWASP Juice Shop

O Juice Shop é uma loja virtual moderna (Angular no front-end, Node.js/Express no back-end) propositalmente insegura, mantida pela OWASP. Ele é especialmente útil para você porque usa o mesmo ecossistema JavaScript do seu dia a dia: APIs REST, JWT, SPA consumindo JSON.

### Rodando com Docker

```bash
docker pull bkimminich/juice-shop
docker run --rm -p 127.0.0.1:3000:3000 bkimminich/juice-shop
```

Depois acesse `http://localhost:3000`. O `127.0.0.1:` antes da porta faz o Docker publicar o serviço só na interface local, e não em todas as interfaces de rede da máquina.

### Score Board e categorias

O Juice Shop tem um **Score Board**, uma página escondida que lista todos os desafios, sua dificuldade (de 1 a 6 estrelas) e quais você já resolveu. Encontrar o Score Board é, ele mesmo, o primeiro desafio: procure pistas no código JavaScript do front-end.

Os desafios são agrupados em categorias que lembram o OWASP Top 10, como:

- Broken Access Control e Broken Authentication
- Injection e XSS
- Sensitive Data Exposure e Security Misconfiguration
- Improper Input Validation
- Vulnerable Components
- Broken Anti Automation
- Cryptographic Issues

> [!NOTE]
> O Juice Shop tem um guia oficial gratuito, *Pwning OWASP Juice Shop*, com dicas por desafio e soluções completas no apêndice. Use as dicas antes das soluções.

## DVWA (Damn Vulnerable Web Application)

O DVWA é uma aplicação PHP/MySQL antiga e simples, com um módulo por vulnerabilidade (Brute Force, Command Injection, CSRF, File Inclusion, File Upload, SQL Injection, XSS e outros). A interface é crua, mas tem um recurso didático excelente: **níveis de segurança**.

| Nível | O que muda |
|---|---|
| Low | Nenhuma proteção. Mostra a falha no estado mais puro |
| Medium | Proteções ingênuas (filtros de blacklist, escapes parciais) que podem ser contornadas |
| High | Proteções mais fortes, mas ainda falhas |
| Impossible | A implementação correta, para comparação |

Cada módulo tem um botão "View Source" que mostra o código PHP do nível atual. Comparar o código **Low** com o **Impossible** é um exercício ótimo: você vê exatamente qual mudança eliminou a falha, e consegue traduzir isso para TypeScript.

### Rodando com Docker

O repositório oficial (`github.com/digininja/DVWA`) inclui um arquivo Docker Compose:

```bash
git clone https://github.com/digininja/DVWA.git
cd DVWA
docker compose up -d
```

Confira no README do projeto a porta publicada e as credenciais padrão, e clique em "Create / Reset Database" na página de setup antes do primeiro uso. Para parar: `docker compose down`.

## Setup seguro

Aplicações vulneráveis são, por definição, fáceis de invadir. Se ficarem acessíveis na rede, qualquer pessoa pode usá-las para entrar na sua máquina.

> [!CAUTION]
> Nunca exponha Juice Shop, DVWA ou qualquer laboratório vulnerável à internet ou a uma rede compartilhada (Wi-Fi público, rede da faculdade). Não faça deploy deles em uma VPS "para testar de fora".

Regras práticas:

- **Publique só em `127.0.0.1`.** Use `-p 127.0.0.1:PORTA:PORTA` no `docker run`, ou `"127.0.0.1:PORTA:PORTA"` no `ports` do Compose.
- **Use containers ou uma máquina virtual.** Se algo der errado (por exemplo, um desafio de command injection), o estrago fica dentro do container.
- **Não reutilize senhas reais** nos laboratórios e não guarde dados pessoais neles.
- **Desligue quando terminar.** `docker ps` mostra o que está rodando; `docker stop <id>` encerra.
- **Separe do trabalho.** Não rode laboratórios na mesma máquina ou rede onde ficam ambientes da empresa.

## Plano sugerido de laboratórios

Um roteiro de seis semanas, assumindo três sessões curtas por semana:

| Semana | Foco | Atividade |
|---|---|---|
| 1 | Ferramenta e injeção | Instalar o Burp Community. PortSwigger: SQL injection (Apprentice) |
| 2 | Navegador | PortSwigger: XSS (Apprentice e alguns Practitioner) |
| 3 | Autorização | PortSwigger: Access control e Authentication (Apprentice) |
| 4 | App completa | Juice Shop: achar o Score Board e resolver desafios de 1 e 2 estrelas |
| 5 | Comparar código | DVWA: SQL Injection, Command Injection e File Upload em Low e Impossible, lendo o código |
| 6 | Revisão | PortSwigger: SSRF e Business logic. Revisar suas notas e escrever um teste de regressão no seu projeto para cada classe estudada |

Ao final, aplique o que aprendeu: instale as ferramentas do [setup mínimo](/ferramentas) em um projeto seu e teste a autorização dele com duas contas, como descrito em [Testes de API](/ferramentas/testes-de-api).

## Para fixar

- [ ] Criei conta na PortSwigger Academy e sei a diferença entre Apprentice, Practitioner e Expert.
- [ ] Sei usar o Proxy e o Repeater do Burp Suite Community.
- [ ] Consigo rodar o Juice Shop com Docker publicando só em `127.0.0.1`.
- [ ] Sei o que são os níveis de segurança do DVWA e por que comparar Low com Impossible.
- [ ] Nunca exponho laboratórios vulneráveis na rede.

## Para ir além

- [PortSwigger Web Security Academy: todos os laboratórios](https://portswigger.net/web-security/all-labs)
- [PortSwigger: learning paths](https://portswigger.net/web-security/learning-paths)
- [Burp Suite Community Edition](https://portswigger.net/burp/communitydownload)
- [OWASP Juice Shop](https://owasp.org/www-project-juice-shop/) e [repositório no GitHub](https://github.com/juice-shop/juice-shop)
- [Pwning OWASP Juice Shop (guia oficial)](https://pwning.owasp-juice.shop/)
- [DVWA no GitHub](https://github.com/digininja/DVWA)
