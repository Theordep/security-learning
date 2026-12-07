# Guia de conteúdo

Todo o conteúdo do site fica em `content/`, em Markdown. A navegação (sidebar, breadcrumbs,
anterior/próximo) é gerada a partir das pastas e do frontmatter: não existe arquivo de menu.

## Estrutura

- Cada **pasta** é uma seção e precisa de um `index.md` (a página de abertura da seção).
- Cada arquivo `.md` dentro dela é uma página. Pastas podem ter subpastas.
- A URL é o caminho do arquivo: `content/fundamentos/cwe-top-25.md` → `/fundamentos/cwe-top-25`.

## Frontmatter (obrigatório)

```yaml
---
title: CWE Top 25
description: As 25 classes de fraquezas de software mais perigosas, e como evitar cada uma.
order: 3
---
```

- `title`: título exibido (não repita como `#` no corpo).
- `description`: uma frase, aparece abaixo do título e na busca.
- `order`: posição na sidebar dentro da seção (número inteiro).
- `short` (opcional): título curto para a sidebar, quando o título for longo.

## Escrita

- Português do Brasil, com acentuação correta, falando com "você". Público: estudante de
  Engenharia de Software que programa, mas nunca estudou segurança.
- Não use `#` (H1) no corpo. Use `##` para seções e `###` para subseções: eles formam o
  índice "Nesta página" à direita.
- Comece com um parágrafo curto dizendo o que é e por que importa.
- Mostre **código vulnerável e código corrigido** lado a lado quando fizer sentido. Prefira
  TypeScript/Node/Next.js/Prisma nos exemplos (é o stack do leitor); use outra linguagem só
  quando o tema pedir (por exemplo, Python para Bandit).
- Termine as páginas de conteúdo com `## Para fixar` (checklist curto) e
  `## Para ir além` (links oficiais), nesta ordem e como os dois últimos `##` da página.
  **Exceções:** os `index.md` de seção e `referencias/glossario.md` não precisam dessas seções.
- Sem emojis. Fatos que mudam com o tempo (versões de listas, preços, certificações):
  diga o ano e sugira conferir a fonte oficial.

## Validação

O conteúdo é verificado de duas formas, e as duas falham com uma mensagem que aponta o arquivo:

- **No build** (`lib/content.ts`): pasta com `.md` mas sem `index.md`, `.md` solto na raiz de
  `content/`, e `title`, `description` ou `order` ausentes ou com tipo errado.
- **`npm run check:content`**: links internos e âncoras inexistentes, H1 no corpo e páginas sem
  as seções finais. Roda também no CI.

## Recursos de formatação

Destaques no estilo GitHub:

```md
> [!NOTE]
> Informação complementar.

> [!TIP]
> Dica prática.

> [!WARNING]
> Erro comum ou armadilha.

> [!IMPORTANT]
> O ponto principal da página.

> [!CAUTION]
> Algo que pode causar dano se feito errado.
```

Também são suportados: tabelas GFM, blocos de código com linguagem (`ts`, `tsx`, `js`, `sql`,
`bash`, `python`, `http`, `json`, `yaml`, `go`, `java`), listas de tarefas (`- [ ]`).

Links internos usam caminho absoluto sem extensão: `[IDOR](/fundamentos/autenticacao-autorizacao#idor-e-bola)`.
As âncoras são geradas a partir dos títulos no padrão do GitHub: minúsculas, pontuação removida,
acentos mantidos e espaços trocados por `-` (`## Autorização em APIs` → `#autorização-em-apis`).

## Mapa do site

```
content/
  comece-aqui/                      (order 1) Comece aqui
    index.md
    como-usar.md                    Como usar este guia
    mentalidade.md                  A mentalidade de segurança
  fundamentos/                      (order 2) Fundamentos
    index.md
    owasp-top-10/                   (order 1) OWASP Top 10 (2025)
      index.md
      a01-controle-de-acesso-quebrado.md
      a02-configuracao-incorreta.md
      a03-cadeia-de-suprimentos.md
      a04-falhas-criptograficas.md
      a05-injecao.md
      a06-design-inseguro.md
      a07-falhas-de-autenticacao.md
      a08-integridade-de-software-e-dados.md
      a09-logs-e-alertas.md
      a10-condicoes-excepcionais.md
    owasp-api-top-10.md             (order 2)
    cwe-top-25.md                   (order 3)
    threat-modeling.md              (order 4)
    criptografia-aplicada.md        (order 5)
    autenticacao-autorizacao.md     (order 6)
    cadeia-de-suprimentos.md        (order 7)
  pratica/                          (order 3) Prática
    index.md
    laboratorios.md                 PortSwigger, Juice Shop, DVWA
    ctfs-e-trilhas.md               HTB, TryHackMe, PicoCTF
    cves-e-writeups.md              Lendo CVEs e writeups
  ferramentas/                      (order 4) Ferramentas
    index.md                        Visão geral e setup mínimo
    sast.md
    sca.md
    secrets.md
    dast.md
    fuzzing.md
    iac-e-containers.md
    testes-de-api.md
  codigo-com-ia/                    (order 5) Código gerado por IA
    index.md
    riscos-comuns.md
    habitos-e-checklist.md
  como-testar/                      (order 6) Como testar na prática
    index.md
    fluxo.md                        O fluxo em 6 passos
    testes-automatizados.md         Testes de segurança como testes normais
  referencias/                      (order 7) Referências
    index.md
    leituras.md
    certificacoes.md
    glossario.md
```
