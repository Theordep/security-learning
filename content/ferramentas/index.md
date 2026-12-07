---
title: Ferramentas
description: Os tipos de ferramenta de segurança, quando cada uma roda e um setup mínimo pronto para o seu CI.
order: 4
---

Ferramentas de segurança automatizam a busca por classes conhecidas de problemas: padrões perigosos no código, dependências com vulnerabilidades, chaves commitadas, configurações inseguras. Elas não pensam por você, mas pegam muita coisa barata que passaria despercebida, e fazem isso em toda alteração, sem cansar. Esta seção explica como cada tipo funciona por dentro, o que encontra, o que deixa passar e como ler a saída. Os comandos mostrados são para você rodar na sua máquina ou no seu CI.

## Visão geral por tipo

| Tipo | O que faz | Quando roda | Exemplos |
|---|---|---|---|
| [SAST](/ferramentas/sast) | Analisa o código-fonte sem executá-lo, procurando padrões e fluxos de dados inseguros | IDE, pre-commit, CI (em todo PR) | Semgrep, CodeQL, SonarQube, Bandit, gosec, eslint-plugin-security |
| [SCA](/ferramentas/sca) | Compara suas dependências (lockfiles) com bancos de vulnerabilidades conhecidas | CI, bots agendados, ao instalar pacotes | `npm audit`, pip-audit, OSV-Scanner, Dependabot, Renovate, Snyk, Trivy |
| [Secrets](/ferramentas/secrets) | Procura chaves, tokens e senhas no código e no histórico do Git | Pre-commit, push (plataforma), CI | Gitleaks, TruffleHog, GitHub secret scanning |
| [DAST](/ferramentas/dast) | Ataca a aplicação rodando, de fora, via HTTP | Ambiente local ou de homologação, CI noturno | OWASP ZAP, Burp Suite, Nuclei |
| [Fuzzing](/ferramentas/fuzzing) | Gera milhares de entradas inesperadas para quebrar o programa | Local, CI dedicado, contínuo | AFL++, libFuzzer, Atheris, Go fuzzing, Jazzer, fast-check |
| [IaC e containers](/ferramentas/iac-e-containers) | Verifica Dockerfiles, imagens, Terraform e Kubernetes | Pre-commit, CI, registry de imagens | Trivy, Checkov, Hadolint |
| [Testes de API](/ferramentas/testes-de-api) | Verifica autenticação, autorização e validação dos endpoints | Manual, testes automatizados no CI | Burp Suite, Postman/Newman, Schemathesis |

Uma forma útil de pensar: quanto **mais cedo** a ferramenta roda (IDE, commit), mais barato é corrigir; quanto **mais tarde** (aplicação rodando), mais realista é o teste. Você precisa dos dois lados.

## Falsos positivos e falsos negativos

Toda ferramenta erra de dois jeitos:

- **Falso positivo**: aponta um problema que não existe. Exemplo: o SAST reclama de SQL montado com string, mas a variável interpolada é uma constante do próprio código. Custo: tempo de triagem e, se forem muitos, a equipe passa a ignorar os alertas.
- **Falso negativo**: deixa passar um problema real. Exemplo: um endpoint que retorna o pedido de qualquer usuário, sem checar o dono. Nenhuma ferramenta genérica sabe que aquele pedido deveria ser privado. Custo: falsa sensação de segurança.

As ferramentas costumam ser ajustadas para **reduzir falsos positivos**, porque alertas ruidosos são abandonados. A consequência é que elas deixam passar muita coisa de propósito.

> [!WARNING]
> "O scanner não achou nada" **não** significa "o sistema é seguro". Significa "o scanner não achou os padrões que ele conhece". Falhas de autorização e de lógica de negócio, as mais comuns em aplicações reais, quase nunca aparecem em ferramentas automáticas.

## Nenhuma ferramenta substitui pensar

Ferramentas cobrem o que é **genérico** (padrões que valem para qualquer aplicação). O que é **específico** do seu sistema depende de você:

- Quem pode ver este dado? Quem pode alterar? (autorização)
- O que acontece se o usuário pular uma etapa, repetir uma requisição ou mandar um valor negativo? (lógica de negócio)
- O que um atacante ganharia aqui? (modelagem de ameaças)

Use [threat modeling](/fundamentos/threat-modeling) para saber onde olhar e escreva [testes de segurança](/como-testar/testes-automatizados) para o que for específico do seu domínio. As ferramentas liberam seu tempo para isso.

## Setup mínimo recomendado

Para qualquer projeto seu, comece com quatro verificações no CI. Dá para montar em uma tarde:

| Verificação | Ferramenta | O que pega |
|---|---|---|
| SAST | Semgrep (regras públicas do registry) | Injeção, `eval`, XSS via `dangerouslySetInnerHTML`, criptografia fraca |
| Secrets | Gitleaks | Chaves e tokens no código e no histórico |
| SCA | `npm audit` | Dependências com vulnerabilidades conhecidas |
| SCA + IaC | Trivy (`trivy fs`) | Vulnerabilidades em lockfiles, misconfigs em Dockerfile e IaC, secrets |

### Exemplo de workflow do GitHub Actions

Salve como `.github/workflows/security.yml` em um projeto Node/Next.js com `package-lock.json`:

```yaml
name: security

on:
  pull_request:
  push:
    branches: [main]
  schedule:
    - cron: "0 6 * * 1" # toda segunda: pega CVEs novas em código parado

# Menor privilégio: o token do workflow só pode ler o repositório.
permissions:
  contents: read

env:
  # Versões de exemplo. Fixe versões explícitas e atualize de propósito
  # (o Dependabot/Renovate pode abrir PRs para isso).
  SEMGREP_VERSION: "1.97.0"
  TRIVY_VERSION: "0.57.1"

jobs:
  semgrep:
    name: SAST (Semgrep)
    runs-on: ubuntu-latest
    steps:
      # Ideal: fixar actions pelo SHA completo do commit, com a tag em comentário,
      # por exemplo: actions/checkout@<sha-de-40-caracteres> # v4
      - uses: actions/checkout@v4
      - name: Semgrep
        run: |
          docker run --rm -v "${{ github.workspace }}:/src" -w /src \
            semgrep/semgrep:${SEMGREP_VERSION} \
            semgrep scan --config p/default --config p/typescript --error

  gitleaks:
    name: Secrets (Gitleaks)
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0 # histórico completo: secrets antigos também contam
      - uses: gitleaks/gitleaks-action@v2
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          # Repositórios de organização exigem GITLEAKS_LICENSE (veja o README da action).

  npm-audit:
    name: SCA (npm audit)
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      # npm audit lê o package-lock.json; não precisa instalar as dependências.
      - run: npm audit --audit-level=high

  trivy:
    name: SCA + IaC (Trivy)
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Trivy filesystem scan
        run: |
          docker run --rm -v "${{ github.workspace }}:/src" \
            aquasec/trivy:${TRIVY_VERSION} \
            fs --scanners vuln,misconfig,secret \
            --severity HIGH,CRITICAL --exit-code 1 /src
```

O que cada parte faz:

- **`permissions: contents: read`**: limita o que o token do workflow pode fazer. Se uma action for comprometida, o estrago é menor.
- **Versões fixadas**: tags de action podem ser movidas para outro commit; SHAs não. Em 2025, a action `tj-actions/changed-files` foi comprometida justamente assim, afetando quem usava tags. Veja [cadeia de suprimentos](/fundamentos/cadeia-de-suprimentos).
- **`--error` no Semgrep e `--exit-code 1` no Trivy**: fazem o job falhar quando há achados, bloqueando o PR.
- **`--audit-level=high`**: o `npm audit` só falha para severidade alta ou crítica; abaixo disso, o relatório aparece mas não bloqueia.
- **`schedule`**: vulnerabilidades novas são publicadas todo dia. Um projeto sem commits também precisa ser verificado.

> [!TIP]
> Comece com os jobs **sem bloquear** (por exemplo, `continue-on-error: true` no job) por uma ou duas semanas, triando o que aparece e ajustando regras. Depois ligue o bloqueio. Ligar tudo bloqueando no primeiro dia costuma gerar frustração e desligamento das ferramentas.

> [!NOTE]
> Para um projeto Python, troque o job do `npm audit` por `pip-audit -r requirements.txt`. O Trivy e o Gitleaks funcionam iguais para qualquer linguagem.

### Depois do mínimo

Quando o básico estiver estável, adicione na ordem que fizer sentido para o projeto:

1. **Dependabot ou Renovate** para atualizar dependências automaticamente ([SCA](/ferramentas/sca)).
2. **Push protection** do GitHub para bloquear secrets antes de chegarem ao repositório ([Secrets](/ferramentas/secrets)).
3. **CodeQL** via GitHub code scanning, se o repositório for público ([SAST](/ferramentas/sast)).
4. **Hadolint e Trivy image** se você publica imagens Docker ([IaC e containers](/ferramentas/iac-e-containers)).
5. **ZAP baseline** contra o ambiente de preview/homologação ([DAST](/ferramentas/dast)).
6. **Testes de autorização** automatizados com duas contas ([Testes de API](/ferramentas/testes-de-api)).

## Para fixar

- [ ] Sei a diferença entre SAST, SCA, Secrets, DAST, Fuzzing, IaC e testes de API.
- [ ] Entendo falso positivo e falso negativo, e por que "nenhum achado" não significa "seguro".
- [ ] Sei que autorização e lógica de negócio dependem de mim, não da ferramenta.
- [ ] Tenho (ou sei montar) um workflow com Semgrep, Gitleaks, `npm audit` e Trivy.
- [ ] Fixo versões de actions e imagens e uso `permissions` mínimas no workflow.

## Para ir além

- [OWASP DevSecOps Guideline](https://owasp.org/www-project-devsecops-guideline/)
- [GitHub Docs: Security hardening for GitHub Actions](https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions)
- [Semgrep: documentação](https://semgrep.dev/docs/)
- [Gitleaks](https://github.com/gitleaks/gitleaks) e [gitleaks-action](https://github.com/gitleaks/gitleaks-action)
- [Trivy: documentação](https://trivy.dev/)
- [npm audit](https://docs.npmjs.com/cli/commands/npm-audit)
