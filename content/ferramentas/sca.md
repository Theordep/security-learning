---
title: "SCA: dependências"
short: SCA
description: Como ferramentas de análise de composição encontram dependências vulneráveis, como ler o resultado e como priorizar o que corrigir.
order: 2
---

A maior parte do código que roda na sua aplicação Next.js não foi escrita por você: está em `node_modules`. SCA (*Software Composition Analysis*) é a verificação dessas dependências contra bancos de vulnerabilidades conhecidas. É a forma mais barata de evitar um ataque, porque a correção geralmente é só atualizar uma versão. Esta página mostra como as ferramentas funcionam, como ler a saída e como decidir o que corrigir primeiro.

## Como o SCA funciona

O processo tem duas metades:

1. **Inventário**: a ferramenta lê os **manifestos** (`package.json`, `requirements.txt`, `go.mod`) e, principalmente, os **lockfiles** (`package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`, `poetry.lock`). O lockfile é essencial porque contém as **versões exatas** de todas as dependências, inclusive as **transitivas** (dependências das suas dependências), que costumam ser a maioria.
2. **Cruzamento**: para cada par (pacote, versão), a ferramenta consulta um banco de *advisories*, como o GitHub Advisory Database ou o OSV, que diz quais faixas de versão são afetadas por cada vulnerabilidade e em qual versão foi corrigida.

```
package-lock.json                 Banco de advisories
  next@14.2.10        --->        next: >=11.1.4 <14.2.25 afetado (exemplo)
  lodash@4.17.21      --->        sem advisories para esta versão
  └─ dependência transitiva ...
```

> [!NOTE]
> SCA encontra **vulnerabilidades conhecidas e publicadas**. Não detecta um pacote malicioso recém-publicado que ainda não foi reportado, nem um bug zero-day. Para esses riscos, veja [cadeia de suprimentos](/fundamentos/cadeia-de-suprimentos).

## npm audit

Vem embutido no npm e usa o GitHub Advisory Database.

```bash
npm audit                       # relatório completo
npm audit --omit=dev            # ignora devDependencies
npm audit --audit-level=high    # sai com erro só se houver high ou critical
npm audit --json                # saída em JSON, para scripts
```

### Lendo a saída

Um trecho ilustrativo:

```
# npm audit report

pacote-exemplo  <2.3.1
Severity: high
Prototype Pollution in pacote-exemplo - https://github.com/advisories/GHSA-xxxx-xxxx-xxxx
fix available via `npm audit fix`
node_modules/pacote-exemplo
  outro-pacote  1.0.0 - 1.4.2
  Depends on vulnerable versions of pacote-exemplo
  node_modules/outro-pacote

2 high severity vulnerabilities
```

Como interpretar:

- **Nome e faixa**: qual pacote e quais versões são vulneráveis.
- **Severity**: a gravidade (low, moderate, high, critical), derivada do CVSS do advisory.
- **Link do advisory**: leia. Ele diz em que condições a falha é explorável.
- **Caminho em `node_modules`**: mostra se a dependência é direta ou transitiva e quem a puxou.
- **fix available**: se existe uma versão corrigida dentro das faixas permitidas pelo seu `package.json`.

### Corrigindo

```bash
npm audit fix           # atualiza dentro das faixas semver permitidas
npm audit fix --force   # permite atualizações major: pode quebrar a aplicação
```

> [!WARNING]
> `npm audit fix --force` pode instalar versões major (e, em alguns casos, até versões mais antigas) de pacotes. Rode só em um branch, revise o diff do `package-lock.json` e rode os testes.

Quando a vulnerabilidade está em uma dependência **transitiva** e o pacote intermediário ainda não atualizou, use `overrides` no `package.json` para forçar uma versão:

```json
{
  "overrides": {
    "pacote-exemplo": "^2.3.1"
  }
}
```

Depois rode `npm install` e confirme com `npm audit`. Use `overrides` como medida temporária e teste bem: você está forçando uma versão que o pacote intermediário não declarou suportar.

## Outras ferramentas

### pip-audit (Python)

Mantido pela PyPA, consulta o banco de advisories do PyPI e o OSV.

```bash
pip install pip-audit
pip-audit -r requirements.txt
pip-audit --fix -r requirements.txt   # tenta atualizar para versões corrigidas
```

### OSV-Scanner

Ferramenta do Google que usa o banco OSV e entende lockfiles de vários ecossistemas ao mesmo tempo (útil em monorepos com Node, Python e Go).

```bash
osv-scanner scan source -r .
```

> [!NOTE]
> A sintaxe da CLI mudou entre as versões principais do OSV-Scanner. Confira `osv-scanner --help` na versão instalada.

### Dependabot e Renovate

Em vez de você rodar a verificação, um bot abre **pull requests** de atualização.

- **Dependabot** (do GitHub): os *alerts* avisam sobre dependências vulneráveis; os *security updates* abrem PRs de correção; os *version updates* mantêm tudo atualizado de forma agendada:

```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
  - package-ecosystem: "github-actions"
    directory: "/"
    schedule:
      interval: "weekly"
```

- **Renovate**: alternativa open source, muito configurável (agrupar atualizações, automerge de patches, horários). Configuração mínima:

```json
{
  "extends": ["config:recommended"]
}
```

> [!TIP]
> PRs de atualização só são seguros de aceitar se você tiver testes. Um bom conjunto de testes é o que permite manter dependências em dia sem medo.

### Snyk

Plataforma comercial com plano gratuito limitado, com CLI (`snyk test`), integração com repositórios e banco de vulnerabilidades próprio. Confira os limites atuais do plano gratuito no site.

### Trivy

Scanner da Aqua Security que cobre dependências, imagens de container, IaC e secrets com uma única ferramenta.

```bash
trivy fs --scanners vuln .
trivy fs --scanners vuln --severity HIGH,CRITICAL --exit-code 1 .
```

Veja mais em [IaC e containers](/ferramentas/iac-e-containers).

## Alcançabilidade (reachability)

Uma dependência vulnerável nem sempre torna a **sua** aplicação vulnerável. A falha pode estar em uma função que você nunca chama, ou só ser explorável com uma opção que você não usa.

**Análise de alcançabilidade** tenta responder: "o meu código chega até a função vulnerável?". Algumas ferramentas fazem isso automaticamente (por exemplo, o `govulncheck`, para Go, analisa o grafo de chamadas; algumas ferramentas comerciais fazem o mesmo para JavaScript). Quando a ferramenta não faz, você faz à mão: leia o advisory, veja qual função ou opção é afetada e procure no código.

> [!CAUTION]
> "Não é alcançável" é uma conclusão frágil: o código muda e amanhã alguém pode chamar a função. Use alcançabilidade para **priorizar**, não para ignorar para sempre.

## Como priorizar

Em um projeto real, o `npm audit` pode listar dezenas de itens. Uma ordem razoável combina quatro sinais:

| Sinal | Pergunta | Fonte |
|---|---|---|
| **KEV** | Está sendo explorada em ataques reais? | Catálogo CISA KEV |
| **Alcançabilidade** | Meu código usa a parte vulnerável? Em produção ou só em dev? | Advisory + seu código |
| **EPSS** | Qual a probabilidade de exploração nos próximos 30 dias? | FIRST EPSS |
| **CVSS** | Quão grave é no pior caso? Precisa de autenticação? É pela rede? | Advisory / NVD |

Um fluxo prático:

1. **Corrija agora**: está no KEV, ou é crítica/alta, alcançável e exposta à internet.
2. **Corrija nesta sprint**: alta/crítica em dependência de produção, mesmo sem alcançabilidade confirmada.
3. **Agende**: moderada/baixa, ou apenas em `devDependencies` que não rodam em produção.
4. **Aceite com registro**: sem correção disponível e sem alcançabilidade. Anote o motivo e reavalie periodicamente.

Leia mais sobre CVSS, KEV e EPSS em [Lendo CVEs e writeups](/pratica/cves-e-writeups).

## SBOM

**SBOM** (*Software Bill of Materials*) é a "lista de ingredientes" do seu software: todos os componentes, com versões, licenças e origem, em formato padronizado. Ele permite responder rapidamente "estamos usando a biblioteca X na versão Y?" quando sai uma vulnerabilidade nova, sem precisar ter o código de cada projeto à mão.

Os dois formatos principais:

- **CycloneDX**: padrão da OWASP, focado em segurança.
- **SPDX**: padrão da Linux Foundation, com origem em licenciamento; também é norma ISO/IEC.

Gerando um SBOM:

```bash
npm sbom --sbom-format cyclonedx > sbom.cdx.json
trivy fs --format cyclonedx --output sbom.cdx.json .
```

Um SBOM pode depois ser verificado de novo contra bancos de vulnerabilidades (por exemplo, `trivy sbom sbom.cdx.json`), o que é útil para auditar artefatos já publicados.

## Para fixar

- [ ] Sei que SCA compara lockfiles com bancos de advisories e só acha vulnerabilidades conhecidas.
- [ ] Consigo ler a saída do `npm audit` e sei quando usar `npm audit fix`, `--force` e `overrides`.
- [ ] Tenho Dependabot ou Renovate configurado em pelo menos um projeto.
- [ ] Priorizo combinando KEV, alcançabilidade, EPSS e CVSS, não só a nota.
- [ ] Sei o que é um SBOM e os formatos CycloneDX e SPDX.

## Para ir além

- [npm audit](https://docs.npmjs.com/cli/commands/npm-audit) e [overrides](https://docs.npmjs.com/cli/configuring-npm/package-json#overrides)
- [pip-audit](https://github.com/pypa/pip-audit)
- [OSV-Scanner](https://google.github.io/osv-scanner/)
- [Dependabot](https://docs.github.com/en/code-security/dependabot)
- [Renovate](https://docs.renovatebot.com/)
- [Snyk CLI](https://docs.snyk.io/snyk-cli)
- [Trivy](https://trivy.dev/)
- [OWASP Dependency-Track](https://owasp.org/www-project-dependency-track/)
- [CycloneDX](https://cyclonedx.org/) e [SPDX](https://spdx.dev/)
