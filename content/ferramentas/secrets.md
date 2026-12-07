---
title: Detecção de secrets
short: Secrets
description: Por que chaves e senhas vazam, como Gitleaks, TruffleHog e o GitHub detectam vazamentos e o que fazer quando um secret escapa.
order: 3
---

Um **secret** é qualquer credencial que dá acesso a algo: chave de API, token de acesso, senha de banco, `DATABASE_URL`, chave privada, segredo de assinatura de JWT. Secrets vazados são uma das formas mais diretas de comprometer um sistema: o atacante não precisa explorar nenhum bug, basta usar a chave. E bots varrem repositórios públicos continuamente procurando exatamente isso. Esta página mostra como os vazamentos acontecem, como as ferramentas os detectam e o que fazer quando um acontece.

## Como secrets vazam

### `.env` commitado

O caso clássico: o `.env` não está no `.gitignore` (ou foi adicionado ao `.gitignore` depois do primeiro commit) e vai para o repositório. Mesmo que você o apague no commit seguinte, **ele continua no histórico do Git**.

### Bundles do front-end com `NEXT_PUBLIC_`

No Next.js, variáveis de ambiente com o prefixo `NEXT_PUBLIC_` são **embutidas no JavaScript enviado ao navegador** no momento do build. Qualquer pessoa pode lê-las abrindo as ferramentas de desenvolvedor.

```ts
// Vulnerável: a chave secreta vai parar no bundle do cliente
// .env: NEXT_PUBLIC_STRIPE_SECRET_KEY=sk_live_...
"use client";
const stripe = new Stripe(process.env.NEXT_PUBLIC_STRIPE_SECRET_KEY!);
```

```ts
// Correto: a chave fica só no servidor (sem o prefixo),
// usada em um Route Handler ou Server Action.
// .env: STRIPE_SECRET_KEY=sk_live_...
import "server-only";
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
```

> [!IMPORTANT]
> Regra simples: `NEXT_PUBLIC_` é para valores que você publicaria em um outdoor (URL pública da API, chave **publicável** de um serviço). Nada que dê acesso privilegiado pode ter esse prefixo. O pacote `server-only` faz o build falhar se um módulo de servidor for importado por um componente de cliente.

### Logs

`console.log(req.headers)` registra o cabeçalho `Authorization`. `console.log(process.env)` registra tudo. Mensagens de erro com a string de conexão do banco também. Logs costumam ter controle de acesso mais fraco que o código e são enviados para serviços terceiros.

### Imagens Docker

Um `COPY . .` sem `.dockerignore` copia o `.env` para dentro da imagem. E um secret passado com `ARG` ou `ENV`, ou copiado e depois apagado em outra instrução `RUN rm`, continua visível nas **camadas** da imagem (`docker history` e ferramentas de extração mostram). Veja [IaC e containers](/ferramentas/iac-e-containers).

### Outros caminhos

- Chaves coladas em issues, PRs, wikis, Slack ou prompts de IA.
- Arquivos de exemplo (`.env.example`) preenchidos com valores reais.
- Código gerado por IA com chaves "de exemplo" que na verdade são reais (veja [riscos comuns em código gerado por IA](/codigo-com-ia/riscos-comuns)).

## Como as ferramentas detectam

As ferramentas combinam três técnicas:

1. **Expressões regulares por provedor**: muitas chaves têm formato reconhecível (prefixos como `ghp_` para tokens do GitHub, `AKIA` para chaves de acesso da AWS, `sk_live_` para o Stripe).
2. **Entropia**: strings longas e aleatórias têm alta entropia. Ajuda a achar secrets genéricos, mas gera mais falsos positivos (hashes, IDs).
3. **Verificação ativa**: a ferramenta tenta usar a credencial encontrada contra a API do provedor para saber se ela **ainda funciona**. É o diferencial do TruffleHog.

## Gitleaks

Ferramenta open source em Go, rápida, com centenas de regras embutidas. Varre o histórico do Git, diretórios ou entrada padrão.

### Varrendo o histórico

```bash
# Todo o histórico do repositório atual
gitleaks git -v

# Um diretório qualquer (sem considerar o Git)
gitleaks dir -v .
```

> [!NOTE]
> Versões mais antigas do Gitleaks 8 usavam `gitleaks detect` (histórico) e `gitleaks protect --staged` (mudanças em stage). Esses comandos foram substituídos por `git`, `dir` e `stdin`, mas você vai encontrá-los em muitos tutoriais. Confira `gitleaks --help` na sua versão.

Exemplo de achado:

```
Finding:     const token = "ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
Secret:      ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
RuleID:      github-pat
File:        src/lib/github.ts
Line:        3
Commit:      a1b2c3d...
Author:      ...
Date:        ...
Fingerprint: a1b2c3d...:src/lib/github.ts:github-pat:3
```

Use `--redact` para não imprimir o secret completo em logs de CI.

### Pre-commit

O melhor momento para pegar um secret é **antes do commit**. Com o framework [pre-commit](https://pre-commit.com/):

```yaml
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.21.2 # exemplo: use a versão mais recente
    hooks:
      - id: gitleaks
```

```bash
pip install pre-commit
pre-commit install
```

Em projetos Node, também é comum chamar o Gitleaks a partir de um hook do Husky.

### Configuração e allowlist

Para ajustar regras ou ignorar falsos positivos, crie um `.gitleaks.toml` que estende a configuração padrão:

```toml
[extend]
useDefault = true

[allowlist]
description = "Fixtures de teste com chaves falsas"
paths = [
  '''tests/fixtures/.*''',
]
```

Outras formas de suprimir um falso positivo específico:

- Comentário `gitleaks:allow` na linha do código.
- Arquivo `.gitleaksignore` com o **fingerprint** do achado (mostrado na saída).

> [!WARNING]
> Não use allowlist para esconder um secret real "porque é só de desenvolvimento". Chaves de desenvolvimento também dão acesso a algo, e costumam ser reaproveitadas.

## TruffleHog

O TruffleHog procura secrets em repositórios Git, organizações do GitHub, sistemas de arquivos, imagens Docker, buckets S3 e outras fontes. Seu grande diferencial é a **verificação**: para centenas de tipos de credencial, ele chama a API do provedor para checar se a chave está ativa.

```bash
# Repositório local, só credenciais verificadas como ativas
trufflehog git file://. --only-verified

# Um repositório remoto
trufflehog git https://github.com/org/repo.git --only-verified

# Diretório
trufflehog filesystem .
```

Resultados **verified** são urgentes: a chave funciona agora. Resultados **unverified** podem ser chaves revogadas, falsos positivos ou credenciais de serviços que ele não sabe verificar.

> [!CAUTION]
> A verificação faz requisições reais aos provedores usando a credencial encontrada. Rode-a apenas em repositórios seus ou da sua organização, com autorização.

## GitHub secret scanning e push protection

O GitHub varre repositórios com padrões de parceiros (provedores de nuvem, serviços de pagamento etc.):

- **Secret scanning**: detecta secrets já presentes no repositório e gera alertas. Para vários provedores, o GitHub também **notifica o provedor**, que pode revogar a chave automaticamente.
- **Push protection**: bloqueia o `git push` quando detecta um secret conhecido no conteúdo enviado, antes de ele entrar no repositório. O desenvolvedor pode contornar com justificativa, e isso fica registrado.

Em 2025, esses recursos são gratuitos para repositórios públicos; para privados, fazem parte das ofertas pagas do GitHub. Confira as condições atuais na documentação.

## Quando um secret vaza

A ordem importa:

1. **Revogue e rotacione primeiro.** Gere uma nova chave no provedor, atualize onde ela é usada e **revogue a antiga**. A partir desse momento o vazamento deixa de ser explorável.
2. **Investigue o uso.** Verifique os logs do provedor (acessos, chamadas de API, cobranças) desde o momento do vazamento. Procure ações que o atacante possa ter feito com a chave.
3. **Limpe o histórico**, se fizer sentido: ferramentas como `git filter-repo` ou BFG Repo-Cleaner reescrevem o histórico removendo o arquivo. Depois é preciso forçar o push e todos os clones precisam ser refeitos.
4. **Corrija a causa.** Por que vazou? Falta de `.gitignore`, de pre-commit hook, uso indevido de `NEXT_PUBLIC_`?

> [!CAUTION]
> Reescrever o histórico **não** resolve o vazamento. A chave pode já ter sido copiada por bots (que varrem pushes públicos em minutos), estar em forks, clones locais, caches, PRs e logs de CI. A única correção real é **rotacionar**. Limpar o histórico é higiene, não remediação.

## Prevenção

- **`.gitignore` desde o primeiro commit**: `.env`, `.env*.local`, chaves (`*.pem`, `*.key`). Versione só um `.env.example` com valores fictícios.
- **`.dockerignore`** com as mesmas entradas, para não copiar secrets para imagens.
- **Gerenciador de secrets** em produção: o painel de variáveis da plataforma de deploy, AWS Secrets Manager, GCP Secret Manager, HashiCorp Vault, Doppler, 1Password, entre outros. O código lê variáveis de ambiente; os valores ficam fora do repositório.
- **Pre-commit hook** com Gitleaks em todas as máquinas da equipe.
- **Gitleaks ou TruffleHog no CI**, para pegar o que passou do hook (veja o [setup mínimo](/ferramentas)).
- **Push protection** ativado no GitHub.
- **Credenciais com menor privilégio e prazo curto**: se vazar, o estrago é limitado.
- **Nunca logue headers de autenticação, cookies ou `process.env`.**

## Para fixar

- [ ] Sei que apagar um arquivo em um novo commit não o remove do histórico.
- [ ] Sei que variáveis `NEXT_PUBLIC_` vão para o navegador e nunca devem conter secrets.
- [ ] Consigo rodar o Gitleaks no histórico e configurá-lo como pre-commit hook.
- [ ] Sei a diferença entre resultados verified e unverified do TruffleHog.
- [ ] Sei a ordem quando um secret vaza: rotacionar, investigar, limpar, corrigir a causa.
- [ ] Uso `.gitignore`, `.dockerignore` e um gerenciador de secrets.

## Para ir além

- [Gitleaks](https://github.com/gitleaks/gitleaks)
- [TruffleHog](https://github.com/trufflesecurity/trufflehog)
- [GitHub secret scanning](https://docs.github.com/en/code-security/secret-scanning)
- [Next.js: variáveis de ambiente](https://nextjs.org/docs/app/guides/environment-variables)
- [OWASP Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
- [git filter-repo](https://github.com/newren/git-filter-repo)
- [GitHub Docs: removendo dados sensíveis de um repositório](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)
