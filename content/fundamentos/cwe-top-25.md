---
title: CWE Top 25
description: As 25 classes de fraquezas de software mais perigosas, e como evitar cada uma.
order: 3
---

O OWASP Top 10 fala de **riscos** em aplicações web. A **CWE Top 25** fala de **fraquezas**:
os tipos de erro de programação que mais geraram vulnerabilidades reais nos últimos anos,
independentemente de linguagem ou tipo de software. É a lista que ferramentas de SAST usam
para classificar achados, então você vai ver "CWE-79" ou "CWE-89" em todo relatório.

## CWE, CVE e CVSS: qual a diferença

Três siglas que aparecem juntas o tempo todo e significam coisas diferentes:

| Sigla | O que é | Exemplo |
|---|---|---|
| **CWE** (Common Weakness Enumeration) | Um catálogo de **tipos** de fraqueza. É a "doença". | CWE-89: SQL Injection |
| **CVE** (Common Vulnerabilities and Exposures) | Um identificador para **uma vulnerabilidade específica** em um produto específico. É o "paciente doente". | CVE-2024-3094: backdoor no xz-utils |
| **CVSS** (Common Vulnerability Scoring System) | Uma **nota de severidade** de 0 a 10 para um CVE. É a "gravidade do caso". | 9.8 (crítica) |

Na prática: um CVE é publicado, recebe uma nota CVSS e é classificado em uma ou mais CWEs
que explicam a causa raiz. O catálogo de CWEs é mantido pelo MITRE em
[cwe.mitre.org](https://cwe.mitre.org/); os CVEs com suas notas ficam na
[NVD](https://nvd.nist.gov/), base mantida pelo NIST.

> [!NOTE]
> Uma CVE descreve **onde** o problema está (produto, versão). Uma CWE descreve **por que**
> ele existe. Para você, como desenvolvedor, a CWE é mais útil: ela diz que tipo de erro não
> repetir.

## Como a lista é montada

A CWE Top 25 não é uma opinião de especialistas. O MITRE (em parceria com a CISA) analisa os
CVEs publicados em um período de cerca de um ano e verifica a qual CWE cada um foi atribuído.
A pontuação de cada CWE combina **frequência** (quantos CVEs têm aquela causa raiz) com
**severidade** (a média das notas CVSS desses CVEs). A página de cada edição também mostra
quantos desses CVEs estão no catálogo
[KEV](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) (Known Exploited
Vulnerabilities) da CISA, ou seja, quantos foram de fato explorados por atacantes.

Consequências disso:

- A lista reflete o que é **reportado** como CVE, o que inclui muito software em C/C++
  (sistemas operacionais, roteadores, firmware). Por isso aparecem várias fraquezas de memória.
- A ordem muda um pouco de ano para ano. Use a lista para saber **quais famílias** de erro
  importam, não para decorar posições.

> [!IMPORTANT]
> A tabela abaixo é a edição de **2024**. O MITRE publica uma edição nova periodicamente
> (geralmente no fim do ano). Confira a versão mais recente em
> [cwe.mitre.org/top25](https://cwe.mitre.org/top25/).

## A lista de 2024

| # | CWE | Nome | Como evitar |
|---|---|---|---|
| 1 | CWE-79 | Cross-site Scripting (*Improper Neutralization of Input During Web Page Generation*) | Deixe o React escapar a saída; evite `dangerouslySetInnerHTML` ou sanitize com DOMPurify; use CSP. |
| 2 | CWE-787 | Escrita fora dos limites (*Out-of-bounds Write*) | Linguagens com checagem de limites; em C/C++, funções seguras, sanitizers e fuzzing. |
| 3 | CWE-89 | Injeção de SQL (*SQL Injection*) | Consultas parametrizadas; no Prisma, evite `$queryRawUnsafe` com input do usuário. |
| 4 | CWE-352 | Falsificação de requisição entre sites (*Cross-Site Request Forgery*) | Cookies `SameSite`, tokens anti-CSRF e verificação de `Origin`. |
| 5 | CWE-22 | Travessia de diretório (*Path Traversal*) | Não monte caminhos com input; normalize com `path.resolve` e confira o prefixo da pasta base. |
| 6 | CWE-125 | Leitura fora dos limites (*Out-of-bounds Read*) | Mesmo que CWE-787: checagem de limites, sanitizers, fuzzing. |
| 7 | CWE-78 | Injeção de comando do sistema operacional (*OS Command Injection*) | Evite `exec` com string; use `execFile`/`spawn` com array de argumentos e allowlist. |
| 8 | CWE-416 | Uso após liberação (*Use After Free*) | Gerenciamento de memória seguro (Rust, smart pointers em C++), sanitizers. |
| 9 | CWE-862 | Autorização ausente (*Missing Authorization*) | Verifique permissão no servidor em toda rota; negue por padrão. |
| 10 | CWE-434 | Upload irrestrito de arquivo perigoso (*Unrestricted Upload of File with Dangerous Type*) | Allowlist de tipos, checar conteúdo real, renomear, guardar fora da raiz web. |
| 11 | CWE-94 | Injeção de código (*Code Injection*) | Nunca use `eval`, `new Function` ou `vm` com dados do usuário. |
| 12 | CWE-20 | Validação de entrada inadequada (*Improper Input Validation*) | Valide no servidor com schema (zod) por allowlist: tipo, tamanho, formato. |
| 13 | CWE-77 | Injeção de comando (*Command Injection*) | Não passe input para interpretadores de comando; separe dados de comandos. |
| 14 | CWE-287 | Autenticação inadequada (*Improper Authentication*) | Use bibliotecas maduras de autenticação; MFA; proteção contra força bruta. |
| 15 | CWE-269 | Gerenciamento inadequado de privilégios (*Improper Privilege Management*) | Menor privilégio; papéis revisados; não deixe usuários alterarem o próprio papel. |
| 16 | CWE-502 | Desserialização de dados não confiáveis (*Deserialization of Untrusted Data*) | Use JSON com validação de schema; evite formatos que reconstroem objetos arbitrários. |
| 17 | CWE-200 | Exposição de informação sensível (*Exposure of Sensitive Information to an Unauthorized Actor*) | `select` explícito, erros genéricos para o cliente, nada de segredo em logs. |
| 18 | CWE-863 | Autorização incorreta (*Incorrect Authorization*) | Teste a regra de autorização com dois usuários; centralize a lógica de permissão. |
| 19 | CWE-918 | Server-Side Request Forgery (SSRF) | Allowlist de destinos; bloqueie IPs internos; não siga redirecionamentos. |
| 20 | CWE-119 | Operações fora dos limites de um buffer de memória (*Improper Restriction of Operations within the Bounds of a Memory Buffer*) | Checagem de limites, linguagens memory-safe, fuzzing. |
| 21 | CWE-476 | Desreferência de ponteiro nulo (*NULL Pointer Dereference*) | Checar nulos; em TS, `strictNullChecks` ligado. |
| 22 | CWE-798 | Credenciais embutidas no código (*Use of Hard-coded Credentials*) | Segredos em variáveis de ambiente/cofre; scanner de segredos no CI. |
| 23 | CWE-190 | Estouro de inteiro (*Integer Overflow or Wraparound*) | Valide faixas numéricas; cuidado com `Number` acima de 2^53 em JS (use `BigInt`/`Decimal`). |
| 24 | CWE-400 | Consumo descontrolado de recursos (*Uncontrolled Resource Consumption*) | Limites de tamanho, paginação, timeouts, rate limiting, cuidado com regex (ReDoS). |
| 25 | CWE-306 | Autenticação ausente em função crítica (*Missing Authentication for Critical Function*) | Toda rota sensível exige sessão; middleware de autenticação com negação por padrão. |

Fonte: [2024 CWE Top 25](https://cwe.mitre.org/top25/archive/2024/2024_top25_list.html).

## As famílias

Decorar 25 itens não ajuda muito. Agrupados, eles contam uma história mais simples.

### Injeção: dados virando código

CWE-79 (XSS), CWE-89 (SQL), CWE-78 e CWE-77 (comandos), CWE-94 (código).

A causa raiz é sempre a mesma: **dado do usuário misturado com instrução** em uma string que
algum interpretador vai executar (navegador, banco, shell, motor JavaScript). A solução também
é sempre a mesma ideia: manter dado e instrução separados (parâmetros, arrays de argumentos,
escape automático do framework).

```ts
// Vulnerável: o input vira parte do SQL
await prisma.$queryRawUnsafe(`SELECT * FROM "Cliente" WHERE nome = '${nome}'`);

// Corrigido: tagged template, o Prisma envia como parâmetro
await prisma.$queryRaw`SELECT * FROM "Cliente" WHERE nome = ${nome}`;
```

Veja [A05: Injeção](/fundamentos/owasp-top-10/a05-injecao).

### Segurança de memória

CWE-787, CWE-125, CWE-416, CWE-119, CWE-476, CWE-190.

São erros de quem gerencia memória manualmente: escrever ou ler além do fim de um buffer,
usar memória já liberada, acessar ponteiro nulo. Em C e C++ esses erros podem permitir que o
atacante **execute código arbitrário**, e por isso dominam os CVEs de sistemas operacionais,
navegadores e dispositivos.

Em TypeScript/JavaScript o runtime faz a checagem de limites e a coleta de lixo, então você
praticamente não escreve esse tipo de bug. Mas ele ainda importa para você:

- O Node.js, o V8, o OpenSSL e dependências nativas (módulos com binários C/C++) são escritos
  nessas linguagens. Um CVE nelas afeta a sua aplicação; daí a importância de manter tudo
  atualizado.
- O equivalente em JS é mais brando: um `null` inesperado derruba o processo (negação de
  serviço), e números acima de `Number.MAX_SAFE_INTEGER` perdem precisão silenciosamente.

> [!NOTE]
> É por isso que governos e grandes empresas vêm recomendando linguagens *memory-safe* (Rust,
> Go, Java, C#, Swift, além de JS/TS) para código novo.

### Autenticação e autorização

CWE-862, CWE-863, CWE-287, CWE-306, CWE-269, CWE-352, CWE-798.

Quem é você (autenticação) e o que você pode fazer (autorização). Este é o grupo mais
relevante para quem escreve aplicações web e APIs: autorização ausente ou incorreta é o
equivalente CWE do BOLA/IDOR. Veja
[Autenticação e autorização](/fundamentos/autenticacao-autorizacao).

### Tratamento de entrada

CWE-20, CWE-22, CWE-434, CWE-502, CWE-918.

O programa confia no formato ou no conteúdo de algo que veio de fora: um nome de arquivo com
`../`, um upload que diz ser imagem, um objeto serializado, uma URL. A defesa é validar por
**allowlist** no servidor e tratar todo dado externo como hostil.

```ts
import path from "node:path";

const BASE = path.resolve("./uploads");

function safePath(nomeArquivo: string) {
  const full = path.resolve(BASE, nomeArquivo);
  if (!full.startsWith(BASE + path.sep)) throw new Error("Caminho inválido");
  return full;
}
```

### Recursos e exposição

CWE-400, CWE-200.

O sistema gasta recursos sem limite (negação de serviço, conta de nuvem alta) ou entrega
informação demais (stack traces, campos internos, dados de outros usuários).

## Para fixar

- [ ] Sei explicar a diferença entre CWE, CVE e CVSS.
- [ ] Sei que a Top 25 é calculada a partir de CVEs reais e muda a cada edição.
- [ ] Reconheço as famílias: injeção, memória, authn/authz, entrada, recursos.
- [ ] Entendo por que fraquezas de memória pesam menos no meu código TS, mas ainda me afetam
      via runtime e dependências nativas.
- [ ] Consigo citar a defesa padrão de cada família.

## Para ir além

- [CWE Top 25 (edição atual)](https://cwe.mitre.org/top25/)
- [2024 CWE Top 25: lista completa](https://cwe.mitre.org/top25/archive/2024/2024_top25_list.html)
- [Catálogo CWE](https://cwe.mitre.org/)
- [NVD: National Vulnerability Database](https://nvd.nist.gov/)
- [CISA Known Exploited Vulnerabilities Catalog](https://www.cisa.gov/known-exploited-vulnerabilities-catalog)
- [FIRST: CVSS](https://www.first.org/cvss/)
- Neste guia: [Lendo CVEs e writeups](/pratica/cves-e-writeups)
