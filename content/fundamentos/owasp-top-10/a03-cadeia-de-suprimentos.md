---
title: "A03: Falhas na cadeia de suprimentos de software"
short: "A03: Cadeia de suprimentos"
description: Dependências vulneráveis ou maliciosas, typosquatting e pipelines comprometidos, e como se proteger no ecossistema npm.
order: 3
---

Quase todo o código que roda na sua aplicação Next.js foi escrito por outras pessoas: um
`npm install` comum traz centenas de pacotes, a maioria dependências de dependências. A **cadeia de
suprimentos de software** é tudo o que entra no seu produto sem você ter escrito: pacotes, imagens
de container, actions do GitHub, ferramentas de build, extensões do editor. Em 2021 a categoria
equivalente era "componentes vulneráveis e desatualizados". Em 2025 ela foi ampliada para cobrir
também pacotes **maliciosos** e o comprometimento do processo de build e distribuição.

> [!NOTE]
> Esta página é o resumo da categoria no Top 10. O tema completo, com mais exemplos e práticas, está
> em [cadeia de suprimentos](/fundamentos/cadeia-de-suprimentos).

## Como aparece na prática

- **Dependência com vulnerabilidade conhecida**: você usa uma versão de uma biblioteca com CVE
  publicado (por exemplo, uma falha de prototype pollution ou de ReDoS) e não atualizou. O
  atacante só precisa ler o aviso público.
- **Pacote malicioso**: uma versão nova de um pacote legítimo é publicada por alguém que roubou o
  token do mantenedor, e inclui código que rouba variáveis de ambiente no `postinstall`. Já houve
  vários incidentes desse tipo no npm.
- **Typosquatting**: o atacante publica `expres` ou `reactt`, esperando erros de digitação.
- **Slopsquatting**: assistentes de IA às vezes sugerem pacotes que **não existem**. Atacantes
  registram esses nomes inventados com código malicioso. Veja
  [riscos comuns de código gerado por IA](/codigo-com-ia/riscos-comuns).
- **Dependency confusion**: sua empresa usa um pacote interno `@empresa/utils` ou `empresa-utils`;
  alguém publica um pacote público com o mesmo nome e versão maior, e o gerenciador baixa o público.
- **Pipeline comprometido**: uma GitHub Action de terceiros referenciada por tag (`@v1`) é alterada
  e passa a exfiltrar segredos do CI.
- **Componente abandonado**: uma biblioteca sem manutenção há anos, que não vai receber correção.
- **Imagem base desatualizada**: o `Dockerfile` usa `node:16`, sem atualizações de segurança.

## Exemplos no seu projeto

### Versões sem lockfile e instalação não reprodutível

```bash
# VULNERÁVEL: no CI, "npm install" pode resolver versões diferentes das testadas
npm install

# CORRIGIDO: instala exatamente o que está no package-lock.json, e falha se houver divergência
npm ci
```

Sempre faça commit do `package-lock.json` (ou `pnpm-lock.yaml`, `yarn.lock`).

### Scripts de instalação

```bash
# Instala sem executar scripts de ciclo de vida (preinstall, postinstall...)
npm ci --ignore-scripts
```

Isso reduz bastante o risco de pacotes maliciosos que agem na instalação. Alguns pacotes legítimos
precisam de scripts (binários nativos, por exemplo), então teste antes de adotar e libere apenas os
necessários. O pnpm, em versões recentes, já bloqueia scripts de dependências por padrão e pede
liberação explícita; confira a documentação da versão que você usa.

### Actions do GitHub fixadas por commit

```yaml
# VULNERÁVEL: a tag pode ser movida para outro código
- uses: alguem/alguma-action@v2

# MAIS SEGURO: fixado no SHA completo do commit revisado
- uses: alguem/alguma-action@3f1e2d4c5b6a7980f1e2d3c4b5a69788f0e1d2c3 # v2.1.0
```

### Antes de instalar uma dependência sugerida

```bash
# O pacote existe? Quem publica? Há quanto tempo? Quantos downloads?
npm view nome-do-pacote
# Abra também a página do pacote no npmjs.com e o repositório de código
```

> [!WARNING]
> Desconfie de pacotes muito novos, com pouquíssimos downloads, sem repositório, com nome quase
> igual a um pacote famoso, ou que pedem scripts de instalação sem motivo claro.

## Como detectar e testar

- **SCA** (Software Composition Analysis): `npm audit`, OSV-Scanner, Dependabot, Snyk e Trivy
  comparam suas dependências com bases de vulnerabilidades conhecidas. Veja [SCA](/ferramentas/sca).
- **SBOM** (Software Bill of Materials): um inventário de tudo o que entra no produto, em formatos
  como CycloneDX ou SPDX. Ajuda a responder rápido "estamos afetados?" quando sai um CVE novo.
- **Scanners de containers**: Trivy verifica pacotes do sistema na imagem
  ([IaC e containers](/ferramentas/iac-e-containers)).
- **Secrets no repositório e no CI**: Gitleaks e o secret scanning do GitHub
  ([secrets](/ferramentas/secrets)). Um token do npm vazado é a porta de entrada de muitos ataques.
- **Revisão manual** do diff do lockfile em pull requests: dependências novas e inesperadas merecem
  atenção.

## Como prevenir

- Mantenha um inventário (lockfile versionado e, idealmente, SBOM gerado no build).
- Use `npm ci` no CI e lockfile em todos os projetos.
- Rode SCA no CI e trate vulnerabilidades críticas como bugs com prazo.
- Ative atualizações automáticas (Dependabot ou Renovate), com testes rodando nos PRs.
- Remova dependências que você não usa; cada pacote é superfície de ataque.
- Verifique se um pacote existe e é o correto antes de instalar, especialmente se sugerido por IA.
- Considere `--ignore-scripts` e allowlist de scripts de instalação.
- Use escopo (`@empresa/`) e registry privado configurado para pacotes internos.
- Fixe actions de terceiros por SHA e dê ao `GITHUB_TOKEN` apenas as permissões necessárias.
- Proteja as contas de publicação (npm, GitHub) com MFA.
- Atualize imagens base de containers e prefira imagens mínimas.
- Prefira bibliotecas mantidas ativamente, com histórico de correções de segurança.

## CWEs relacionadas

| CWE | Nome |
|---|---|
| [CWE-1104](https://cwe.mitre.org/data/definitions/1104.html) | Use of Unmaintained Third Party Components |
| [CWE-1395](https://cwe.mitre.org/data/definitions/1395.html) | Dependency on Vulnerable Third-Party Component |
| [CWE-829](https://cwe.mitre.org/data/definitions/829.html) | Inclusion of Functionality from Untrusted Control Sphere |
| [CWE-494](https://cwe.mitre.org/data/definitions/494.html) | Download of Code Without Integrity Check |

Confira a lista oficial de CWEs na página da categoria, pois ela é nova e o mapeamento pode ser
refinado.

## Para fixar

- [ ] Meus projetos têm lockfile versionado e o CI usa `npm ci`.
- [ ] Rodo `npm audit` ou outro SCA no CI.
- [ ] Sei o que é typosquatting, slopsquatting e dependency confusion.
- [ ] Confiro se um pacote existe e é legítimo antes de instalar.
- [ ] Sei por que fixar GitHub Actions por SHA é mais seguro que por tag.

## Para ir além

- [OWASP Top 10:2025 A03 Software Supply Chain Failures](https://owasp.org/Top10/2025/A03_2025-Software_Supply_Chain_Failures/)
- [OWASP Vulnerable Dependency Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Vulnerable_Dependency_Management_Cheat_Sheet.html)
- [OWASP NPM Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/NPM_Security_Cheat_Sheet.html)
- [OWASP CI/CD Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/CI_CD_Security_Cheat_Sheet.html)
- [OWASP CycloneDX](https://owasp.org/www-project-cyclonedx/)
- A PortSwigger Academy não tem um tópico dedicado a cadeia de suprimentos; para prática, veja
  [laboratórios](/pratica/laboratorios).
