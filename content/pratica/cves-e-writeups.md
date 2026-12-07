---
title: Lendo CVEs e writeups
description: Como ler CVEs, vetores CVSS, bancos de vulnerabilidades e relatórios de bugs reais, e transformar cada um em lição para o seu código.
order: 3
---

Laboratórios mostram vulnerabilidades em ambientes controlados. CVEs e writeups mostram **bugs reais, em software real, escritos por pessoas competentes**. Ler esses relatos com regularidade muda a forma como você programa: você começa a reconhecer os mesmos padrões no seu código antes que eles virem incidentes. Esta página explica o vocabulário (CVE, CVSS, NVD, KEV, GHSA, OSV), onde encontrar bons relatos e um método para estudar cada um.

## O vocabulário básico

### CVE

**CVE** (*Common Vulnerabilities and Exposures*) é um identificador único para uma vulnerabilidade publicamente conhecida, no formato `CVE-ANO-NÚMERO`, por exemplo `CVE-2021-44228` (Log4Shell). O programa é coordenado pela MITRE, e os IDs são atribuídos por organizações autorizadas chamadas **CNAs** (fabricantes de software, empresas de segurança, o próprio GitHub).

Um CVE, por si só, é pouco mais que um ID e uma descrição curta. O valor está nas informações que outros bancos agregam a ele.

### CWE

Enquanto o CVE identifica **um bug específico** em um produto, o **CWE** classifica o **tipo** de fraqueza (por exemplo, CWE-89 é SQL injection, CWE-639 é autorização baseada em chave controlada pelo usuário). Veja [CWE Top 25](/fundamentos/cwe-top-25).

### CVSS

O **CVSS** (*Common Vulnerability Scoring System*), mantido pelo FIRST, dá uma nota de 0 a 10 para a **gravidade técnica** de uma vulnerabilidade. A nota vem de um **vetor**, uma string compacta que descreve as características da falha. Aprender a ler o vetor é mais útil que olhar só o número.

Exemplo de vetor CVSS 3.1:

```
CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H
```

| Métrica | Valor | Significado |
|---|---|---|
| `AV` (Attack Vector) | `N` | Explorável pela rede (o pior caso). Outros: `A` rede adjacente, `L` local, `P` físico |
| `AC` (Attack Complexity) | `L` | Baixa complexidade, não depende de condições especiais |
| `PR` (Privileges Required) | `N` | Não precisa estar autenticado |
| `UI` (User Interaction) | `N` | Não precisa que a vítima clique em nada |
| `S` (Scope) | `U` | O impacto fica no mesmo componente (`C` = afeta outros componentes) |
| `C` / `I` / `A` | `H` | Impacto alto em confidencialidade, integridade e disponibilidade |

Esse vetor resulta em 9.8 (crítico): qualquer pessoa na internet, sem login e sem ajuda da vítima, compromete tudo. Compare com `AV:N/AC:L/PR:L/UI:R/...`, que exige uma conta e uma ação da vítima: a nota cai bastante.

> [!NOTE]
> Existe o **CVSS 4.0** (publicado em 2023), com métricas reorganizadas (por exemplo, `AT` para requisitos de ataque e impactos separados para o sistema vulnerável e sistemas subsequentes). Muitos bancos ainda exibem 3.1, então você vai ver os dois. A lógica de leitura é a mesma.

> [!WARNING]
> CVSS mede gravidade **técnica no pior caso**, não risco para **o seu** sistema. Uma falha 9.8 em uma função que você nunca chama pode ser menos urgente que uma 6.5 no seu fluxo de login. Veja como priorizar em [SCA](/ferramentas/sca#como-priorizar).

## Onde as vulnerabilidades são publicadas

| Fonte | O que é | Quando usar |
|---|---|---|
| **NVD** (nvd.nist.gov) | Banco do NIST que enriquece CVEs com CVSS, CWE e produtos afetados (CPE) | Consultar detalhes e nota de um CVE |
| **CISA KEV** | Catálogo de vulnerabilidades **comprovadamente exploradas** em ataques reais, mantido pela agência americana CISA | Priorizar: se está no KEV, corrija primeiro |
| **GitHub Security Advisories** (GHSA) | Banco de avisos com foco em pacotes de ecossistemas (npm, PyPI, Maven, Go etc.), com IDs `GHSA-xxxx-xxxx-xxxx` | É a fonte usada pelo `npm audit` e pelo Dependabot |
| **OSV** (osv.dev) | Banco aberto, mantido pelo Google, que agrega avisos de vários ecossistemas em um formato padronizado | Consultar por pacote e versão; base do OSV-Scanner |
| **EPSS** (FIRST) | Probabilidade estimada de uma CVE ser explorada nos próximos 30 dias | Complementar o CVSS na priorização |

Para o seu stack, as fontes mais práticas são o **GHSA** e o **OSV**, porque falam em termos de pacote e versão (`next`, `>= 14.0.0, < 14.2.25`) em vez de produtos genéricos.

## Onde encontrar bons writeups

Um **writeup** conta a história de um bug: como foi encontrado, como foi explorado, qual foi o impacto e como foi corrigido. É muito mais didático que a entrada de um CVE.

- **HackerOne Hacktivity**: feed público de relatórios de bug bounty divulgados, com o relatório original do pesquisador e a conversa com a empresa.
- **Blogs de pesquisadores e equipes de pesquisa**: por exemplo, o blog de pesquisa da PortSwigger, e blogs de empresas que publicam análises técnicas detalhadas.
- **Advisories com detalhes técnicos**: muitos advisories no GitHub linkam o commit da correção. Ler o diff da correção é um ótimo exercício.
- **Postmortems de incidentes**: empresas que publicam análises de incidentes mostram falhas de processo, não só de código.

> [!TIP]
> Filtre por tecnologias que você usa. Writeups sobre Next.js, Node.js, Prisma, JWT, OAuth e APIs REST/GraphQL vão gerar lições diretamente aplicáveis.

## Como ler um writeup

Leia buscando responder quatro perguntas:

1. **Causa raiz**: qual suposição do desenvolvedor estava errada? Quase sempre a resposta é "confiou em algo que o usuário controla". Descreva em uma frase.
2. **Impacto**: o que o atacante conseguiu? Ler dados de outros usuários, executar código, escalar privilégio? Com quais pré-requisitos (precisa de conta? de interação da vítima)?
3. **Correção**: o que mudou no código? Foi uma correção pontual (um `if`) ou estrutural (mudança de design)? A correção cobre variantes do mesmo bug?
4. **Como você teria pego**: um teste automatizado? Uma regra de SAST? Revisão de código com um checklist? Modelagem de ameaças na fase de design?

A quarta pergunta é a que transforma leitura em hábito de engenharia.

### Exemplo: bypass de middleware no Next.js (CVE-2025-29927)

Um caso do seu próprio stack, divulgado em março de 2025 (confira os detalhes no advisory oficial):

- **Causa raiz**: o Next.js usava internamente um cabeçalho HTTP, `x-middleware-subrequest`, para evitar que o middleware rodasse em loop. O framework aceitava esse cabeçalho vindo de requisições externas. Um atacante podia enviá-lo e fazer o middleware ser **pulado**.
- **Impacto**: aplicações que faziam **toda** a checagem de autenticação/autorização no `middleware.ts` ficavam com rotas protegidas acessíveis sem login. Afetava aplicações hospedadas por conta própria.
- **Correção**: versões corrigidas do Next.js passaram a não confiar nesse cabeçalho vindo de fora. A mitigação temporária era bloquear o cabeçalho no proxy reverso.
- **Como você teria pego / reduzido o dano**: não depender de uma única camada. Checar autorização também perto do dado (no Route Handler, na Server Action ou na camada de acesso ao banco) teria evitado o impacto, mesmo com o middleware pulado. Isso é **defesa em profundidade**.

A lição para o seu código vai além desse CVE: **middleware é uma camada de conveniência, não a única barreira**. Veja [Controle de acesso quebrado](/fundamentos/owasp-top-10/a01-controle-de-acesso-quebrado).

## Modelo de notas para estudar um bug

Copie este modelo para cada CVE ou writeup que você estudar:

```md
# <CVE / título do writeup>

- Fonte: <link do advisory, relatório ou blog>
- Software / versão afetada:
- Classe (CWE):
- CVSS (vetor):            Está no KEV? (s/n)

## Resumo em uma frase
<O que o atacante conseguia fazer e como.>

## Causa raiz
<Qual suposição estava errada. Qual dado controlado pelo usuário foi confiado.>

## Exploração
<Requisição ou passos mínimos. Pré-requisitos (conta, interação, configuração).>

## Correção
<O que mudou no código. Link para o commit/diff. A correção cobre variantes?>

## Como eu teria pego
- [ ] Teste automatizado:
- [ ] Regra de SAST / lint:
- [ ] Item de checklist de code review:
- [ ] Ameaça que deveria estar no threat model:

## Lição para o meu código
<Onde esse padrão pode existir nos meus projetos. Ação concreta: arquivo, rota, teste.>
```

## Transformando cada writeup em lição

Um writeup só vale se mudar alguma coisa no que você faz. Algumas formas de fechar o ciclo:

- **Procure o padrão no seu código.** Leu sobre IDOR em um endpoint de faturas? Abra o seu projeto e liste todas as rotas que recebem um `id` pela URL. Cada uma filtra pelo usuário logado?
- **Escreva um teste de regressão**, mesmo que o bug não exista no seu código hoje. Ele impede que alguém o introduza amanhã (veja [Testes de segurança como testes normais](/como-testar/testes-automatizados)).
- **Crie uma regra de SAST** quando o padrão for sintático, como uso de `$queryRawUnsafe` com template string (veja [SAST](/ferramentas/sast)).
- **Atualize seu checklist de code review** com uma pergunta nova.
- **Atualize o threat model** do projeto se o writeup revelar um tipo de ameaça que você não tinha considerado (veja [Threat modeling](/fundamentos/threat-modeling)).

> [!IMPORTANT]
> Meta realista: um writeup por semana, com o modelo de notas preenchido e pelo menos uma ação concreta no seu código. Em um semestre, isso dá mais de vinte padrões de bug que você reconhece de cara.

## Para fixar

- [ ] Sei a diferença entre CVE (bug específico), CWE (tipo de fraqueza) e CVSS (nota de gravidade).
- [ ] Consigo ler um vetor CVSS 3.1 e explicar `AV`, `PR`, `UI` e o impacto C/I/A.
- [ ] Sei para que servem NVD, CISA KEV, GHSA, OSV e EPSS.
- [ ] Ao ler um writeup, identifico causa raiz, impacto, correção e como teria pego.
- [ ] Transformo cada writeup em pelo menos uma ação no meu código.

## Para ir além

- [CVE Program](https://www.cve.org/)
- [NVD (NIST)](https://nvd.nist.gov/)
- [CVSS v3.1: especificação (FIRST)](https://www.first.org/cvss/v3.1/specification-document) e [CVSS v4.0](https://www.first.org/cvss/v4.0/specification-document)
- [CISA Known Exploited Vulnerabilities Catalog](https://www.cisa.gov/known-exploited-vulnerabilities-catalog)
- [GitHub Advisory Database](https://github.com/advisories)
- [OSV](https://osv.dev/)
- [EPSS (FIRST)](https://www.first.org/epss/)
- [HackerOne Hacktivity](https://hackerone.com/hacktivity)
- [PortSwigger Research](https://portswigger.net/research)
