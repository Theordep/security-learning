# Segurança de Aplicações: guia de estudos

Site de estudos (estilo MkDocs / GitHub Pages) feito em Next.js, cobrindo OWASP Top 10, OWASP API
Top 10, CWE Top 25, modelagem de ameaças, criptografia aplicada, autenticação e autorização, cadeia
de suprimentos, ferramentas (SAST, SCA, DAST, fuzzing…), riscos de código gerado por IA e como testar.

Publicado em https://theordep.github.io/security-learning/

## Rodando

Requer Node.js 22 ou mais novo.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # gera o site estático em out/ (com CSP)
npm start        # serve a pasta out/
```

> Ao servir `out/` localmente com `npm start`, o console mostra 404 em arquivos
> `__next.*.__PAGE__.txt`. São prefetches de navegação que o `serve` não resolve; a navegação
> funciona mesmo assim, e no GitHub Pages esses arquivos respondem normalmente.

## Scripts de qualidade

| Script | O que faz |
|---|---|
| `npm run typecheck` | Gera os tipos de rota do Next (`next typegen`) e roda `tsc --noEmit` |
| `npm run lint` | ESLint com `eslint-config-next` (core-web-vitals + TypeScript) |
| `npm test` | Vitest: conteúdo, Markdown, busca e progresso |
| `npm run check:content` | Links internos e âncoras, H1 no corpo, seções finais obrigatórias |

O build também valida o conteúdo: pasta sem `index.md`, `.md` solto na raiz de `content/` e
frontmatter incompleto fazem `next build` falhar com uma mensagem que aponta o arquivo.

## Recursos

- Navegação gerada a partir das pastas em `content/` (sidebar, breadcrumbs, anterior/próximo).
- Índice "Nesta página" com destaque da seção visível.
- Busca no conteúdo (`Ctrl K` ou `/`), sem servidor: o índice é gerado no build.
- Progresso de estudo salvo no navegador, com exportação e importação em JSON.
- Tema claro/escuro, destaques (`> [!TIP]`), realce de código e botão de copiar.
- Sitemap, Open Graph e URL canônica por página.

## Segurança do próprio site

- **Content Security Policy** via `<meta>` (o GitHub Pages não permite headers). O passo
  `scripts/csp.mjs`, executado depois do `next build`, calcula o SHA-256 de cada script inline
  de cada página (o script de tema e o payload RSC que o Next coloca no HTML) e injeta uma política
  com exatamente esses hashes: `script-src 'self'` sem `'unsafe-inline'` e `style-src 'self'`.
  Em `npm run dev` não há CSP.
- O Markdown não aceita HTML cru, e links externos abrem com `rel="noopener noreferrer"`.
- O progresso importado é tratado como entrada não confiável: tamanho limitado, só array de
  textos, e apenas páginas que existem no guia são aceitas.

## CI e deploy

- **`.github/workflows/ci.yml`** roda em pull requests e em pushes fora da `main`: typecheck,
  lint, testes, `check:content`, `npm audit --audit-level=high`, build, Gitleaks (histórico
  completo) e Semgrep (`p/typescript`, `p/react`).
- **`.github/workflows/deploy.yml`** roda a cada push na `main`: chama o CI e só publica no
  GitHub Pages se ele passar. As actions são fixadas por SHA de commit, e só o job de deploy tem
  permissão de escrita no Pages.
- **Dependabot** abre PRs semanais para dependências npm e para as actions.

Para publicar num repositório novo: em **Settings → Pages**, escolha **Source: GitHub Actions**.
O site fica em `https://<usuario>.github.io/<repositorio>/` (o workflow define o `basePath` e a URL).

## Escrevendo conteúdo

Veja [CONTEUDO.md](CONTEUDO.md): formato do frontmatter, estilo de escrita, validação e o mapa do
site. A anotação que deu origem ao projeto está em [docs/ideia-inicial.md](docs/ideia-inicial.md).
