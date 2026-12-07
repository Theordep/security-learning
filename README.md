# Segurança de Aplicações: guia de estudos

Site de estudos (estilo MkDocs / GitHub Pages) feito em Next.js, cobrindo OWASP Top 10, OWASP API
Top 10, CWE Top 25, modelagem de ameaças, criptografia aplicada, autenticação e autorização, cadeia
de suprimentos, ferramentas (SAST, SCA, DAST, fuzzing…), riscos de código gerado por IA e como testar.

## Rodando

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # gera o site estático em out/
npm start        # serve a pasta out/
```

## Recursos

- Navegação gerada a partir das pastas em `content/` (sidebar, breadcrumbs, anterior/próximo).
- Índice "Nesta página" com destaque da seção visível.
- Busca no conteúdo (`Ctrl K` ou `/`), sem servidor: o índice é gerado no build.
- Progresso de estudo ("Marcar como estudado"), salvo no navegador.
- Tema claro/escuro, destaques (`> [!TIP]`), realce de código e botão de copiar.

## Escrevendo conteúdo

Veja [CONTEUDO.md](CONTEUDO.md): formato do frontmatter, estilo de escrita e o mapa do site.

## Publicando no GitHub Pages

O workflow em `.github/workflows/deploy.yml` faz o build e publica a cada push na `main`.
No repositório, em **Settings → Pages**, escolha **Source: GitHub Actions**. O site fica em
`https://<usuario>.github.io/<repositorio>/` (o `basePath` é configurado pelo workflow).
