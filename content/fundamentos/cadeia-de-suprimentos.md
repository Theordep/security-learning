---
title: Segurança da cadeia de suprimentos
description: Dependências vulneráveis e maliciosas, lockfiles, segredos vazados, SBOM e proveniência.
order: 7
---

Um projeto Next.js recém-criado já tem centenas de pacotes em `node_modules`, escritos por
pessoas que você não conhece. Cada um deles roda com as mesmas permissões que o seu código, no
seu computador, no CI e em produção. A **cadeia de suprimentos de software** é tudo o que
entra no seu produto sem ter sido escrito por você: dependências, ferramentas de build,
actions do CI, imagens Docker. Atacar essa cadeia é eficiente: comprometa um pacote popular e
você alcança milhares de aplicações de uma vez.

## Dependências com CVEs

O caso mais comum não é malícia, é **desatualização**: você usa uma versão de biblioteca com
uma vulnerabilidade conhecida e publicada.

```bash
npm audit                 # lista vulnerabilidades conhecidas nas dependências
npm audit --omit=dev      # só as que vão para produção
npm outdated              # o que tem versão mais nova
```

Nem todo alerta é explorável no seu caso (a função vulnerável pode nem ser usada), mas
triar e atualizar com frequência é muito mais barato do que atualizar dez versões de uma vez
sob pressão. Ferramentas como Dependabot, Renovate, OSV-Scanner e Trivy automatizam isso. Veja
[SCA](/ferramentas/sca).

### Dependências transitivas

Você instala 30 pacotes; eles instalam outros 800. As **dependências transitivas** (as
dependências das suas dependências) são a maior parte do código e a parte que você nunca
olhou.

```bash
npm ls nome-do-pacote     # mostra quem puxou este pacote para o projeto
npm explain nome-do-pacote
```

Quando uma transitiva vulnerável não tem correção no pacote pai, você pode forçar a versão com
`overrides` no `package.json` (e testar).

## Lockfiles e npm ci

O `package.json` aceita faixas (`"zod": "^3.23.0"`). Sem lockfile, dois `npm install` em dias
diferentes podem instalar versões diferentes, inclusive uma versão maliciosa publicada ontem.

- **Commite o `package-lock.json`** (ou `pnpm-lock.yaml`, `yarn.lock`). Ele fixa a versão
  exata e o hash de integridade de cada pacote.
- **No CI e em produção, use `npm ci`**: instala exatamente o que está no lockfile e falha se
  ele estiver inconsistente com o `package.json`. `npm install` pode reescrever o lockfile.
- Revise mudanças no lockfile em PRs: um pacote novo que ninguém pediu é um sinal de alerta.

## Pacotes maliciosos

### Typosquatting

Pacotes com nomes parecidos com os populares, esperando um erro de digitação: um nome com
letra trocada, hífen a mais ou ordem invertida. O pacote costuma funcionar (reexporta o
original) e roubar variáveis de ambiente em segundo plano.

### Dependency confusion

Se a sua empresa usa um pacote interno, digamos `@empresa/utils` ou `crm-utils` sem escopo,
em um registro privado, um atacante publica um pacote com o **mesmo nome** e versão maior no
registro público. Gerenciadores mal configurados podem preferir o público. O pesquisador Alex
Birsan demonstrou o ataque em 2021 contra várias grandes empresas. Defesa: use **escopos**
(`@empresa/`) registrados no npm público e configure o registro por escopo no `.npmrc`.

### Slopsquatting

Assistentes de IA às vezes sugerem pacotes **que não existem**, com nomes plausíveis. Como as
alucinações tendem a se repetir, atacantes registram esses nomes e esperam alguém rodar o
`npm install` sugerido. Veja [Riscos comuns de código gerado por IA](/codigo-com-ia/riscos-comuns).

> [!CAUTION]
> Antes de instalar um pacote sugerido por IA, confirme no npmjs.com que ele existe, é o
> pacote certo, tem histórico, mantenedores conhecidos e downloads compatíveis com a
> popularidade que você espera.

### Scripts de instalação

Pacotes npm podem declarar `preinstall`, `install` e `postinstall`, que rodam **automaticamente
durante o `npm install`**, com acesso às suas variáveis de ambiente, chaves SSH e tokens. É o
vetor mais usado por pacotes maliciosos.

```bash
npm ci --ignore-scripts                 # não executa scripts de instalação
npm config set ignore-scripts true      # padrão para a máquina (cuidado: alguns pacotes nativos precisam)
```

Gerenciadores mais recentes caminham para bloquear scripts por padrão e exigir uma allowlist
explícita (o pnpm, por exemplo, tem configuração para isso). Confira a documentação da versão
que você usa.

### Mantenedores comprometidos

Mesmo um pacote legítimo pode virar malicioso quando o mantenedor perde o controle da conta ou
entrega o projeto à pessoa errada. Dois casos bem documentados:

- **event-stream (2018)**: o mantenedor original, sem tempo para o projeto, passou a
  manutenção a um voluntário. O novo mantenedor adicionou uma dependência (`flatmap-stream`)
  com código ofuscado que tentava roubar fundos de uma carteira de bitcoin específica que usava
  o pacote.
- **xz-utils (2024, CVE-2024-3094)**: ao longo de cerca de dois anos, uma pessoa ganhou a
  confiança do projeto e se tornou co-mantenedora. As versões 5.6.0 e 5.6.1 incluíram um
  backdoor escondido nos arquivos de build e de teste, que afetava o `sshd` em algumas
  distribuições Linux. Foi descoberto por acaso, por um engenheiro que investigava uma lentidão
  no SSH, antes de chegar às versões estáveis da maioria das distribuições.

A lição: confiança em um pacote não é permanente, e o código publicado no registro pode ser
diferente do que está no repositório.

## Segredos vazados em repositórios

Chaves de API, senhas de banco e tokens commitados são uma das formas mais comuns de
comprometimento. Bots varrem o GitHub público continuamente procurando por eles.

- Use `.env` fora do controle de versão (`.gitignore`) e um `.env.example` sem valores.
- Variáveis com prefixo `NEXT_PUBLIC_` vão para o JavaScript do navegador: **nunca** coloque
  segredos nelas.
- Rode um scanner de segredos (Gitleaks, TruffleHog, GitHub secret scanning) em pre-commit e
  no CI. Veja [Secrets](/ferramentas/secrets).

> [!WARNING]
> **Apagar o commit não resolve.** O segredo continua no histórico, em forks, em clones, em
> caches e possivelmente já foi coletado por um bot. A única resposta correta é **revogar e
> rotacionar** a credencial imediatamente; limpar o histórico é um passo secundário.

## SBOM, proveniência e SLSA

- **SBOM** (*Software Bill of Materials*): a lista de ingredientes do seu software, com cada
  componente e versão, em formato padrão (CycloneDX ou SPDX). Quando sai um novo CVE, você
  consulta o SBOM e sabe na hora se é afetado. O npm gera com `npm sbom`.
- **Proveniência**: uma prova verificável de **onde e como** um pacote foi construído (qual
  repositório, qual commit, qual pipeline). Pacotes publicados com
  `npm publish --provenance` a partir de um CI suportado exibem essa informação no npmjs.com,
  e `npm audit signatures` verifica assinaturas e atestados das dependências instaladas.
- **Sigstore**: infraestrutura aberta para assinar e verificar artefatos sem gerenciar chaves
  de longa duração; é a base da proveniência do npm.
- **SLSA** (*Supply-chain Levels for Software Artifacts*): um framework com níveis
  progressivos de garantia sobre o processo de build (build em plataforma hospedada,
  proveniência gerada e assinada, build isolado), para dificultar a adulteração entre o
  código-fonte e o artefato publicado.

## GitHub Actions: fixe por SHA

Uma action referenciada por tag (`@v4`) aponta para o que o autor da action quiser naquele
momento: tags podem ser movidas. Se o repositório da action for comprometido, o seu CI roda
o código do atacante com acesso aos seus segredos. Isso aconteceu em 2025 com a action
`tj-actions/changed-files`, cujas tags foram redirecionadas para um commit que expunha
segredos nos logs.

```yaml
# Vulnerável a tag movida
- uses: actions/checkout@v4

# Fixado no commit exato (o comentário ajuda o Dependabot/Renovate a atualizar)
- uses: actions/checkout@<sha-completo-de-40-caracteres> # v4.x.y
```

Também: dê ao `GITHUB_TOKEN` só as permissões necessárias (`permissions:` no workflow) e
tenha cuidado com `pull_request_target`, que roda com segredos em PRs de forks.

## Checklist antes de adicionar uma dependência

- [ ] Eu realmente preciso dela? São 10 linhas que eu mesmo escreveria?
- [ ] O nome está exatamente certo (conferido no npmjs.com e no repositório oficial)?
- [ ] O pacote tem histórico, mantenedores identificáveis e manutenção recente?
- [ ] Os downloads semanais condizem com a popularidade esperada?
- [ ] Tem scripts de instalação? Por quê?
- [ ] Quantas dependências transitivas ele traz?
- [ ] Tem vulnerabilidades conhecidas (`npm audit`, OSV) ou nota baixa no OpenSSF Scorecard?
- [ ] A licença é compatível com o projeto?

## Para fixar

- [ ] Lockfile commitado e `npm ci` no CI.
- [ ] `npm audit` (ou outra ferramenta de SCA) rodando no CI, com atualizações frequentes.
- [ ] Sei o que é typosquatting, dependency confusion e slopsquatting.
- [ ] Scripts de instalação tratados com desconfiança (`--ignore-scripts` quando possível).
- [ ] Scanner de segredos no CI; segredo vazado é rotacionado, não só apagado.
- [ ] Actions fixadas por SHA e `GITHUB_TOKEN` com permissões mínimas.

## Para ir além

- [OWASP NPM Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/NPM_Security_Cheat_Sheet.html)
- [OWASP Top 10: A03 Cadeia de suprimentos](/fundamentos/owasp-top-10/a03-cadeia-de-suprimentos)
- [SLSA](https://slsa.dev/)
- [Sigstore](https://www.sigstore.dev/)
- [npm: Generating provenance statements](https://docs.npmjs.com/generating-provenance-statements)
- [OpenSSF Scorecard](https://github.com/ossf/scorecard)
- [GitHub: Security hardening for GitHub Actions](https://docs.github.com/en/actions/security-guides/security-hardening-for-github-actions)
- [CycloneDX](https://cyclonedx.org/) e [SPDX](https://spdx.dev/)
- [NVD: CVE-2024-3094](https://nvd.nist.gov/vuln/detail/CVE-2024-3094)
