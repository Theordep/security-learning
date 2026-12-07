---
title: OWASP Top 10 (2025)
short: OWASP Top 10
description: O que é a OWASP, como o Top 10 é construído e as 10 categorias de risco da edição 2025, com o mapeamento a partir de 2021.
order: 1
---

O OWASP Top 10 é a lista mais conhecida de riscos de segurança em aplicações web. Ele é o
vocabulário comum entre desenvolvedores, times de segurança, auditores e ferramentas: quando alguém
fala em "controle de acesso quebrado" ou "injeção", está quase sempre falando das categorias desta
lista. Por isso ele é o primeiro passo deste guia.

## O que é a OWASP

A **OWASP** (Open Worldwide Application Security Project) é uma fundação sem fins lucrativos que
produz material aberto e gratuito sobre segurança de software. Além do Top 10, você vai encontrar
neste guia outros projetos dela:

- **OWASP Cheat Sheet Series**: guias curtos e práticos sobre como implementar cada defesa.
- **OWASP ASVS** (Application Security Verification Standard): uma lista detalhada de requisitos
  de segurança verificáveis.
- **OWASP API Security Top 10**: a versão do Top 10 focada em APIs (veja
  [OWASP API Security Top 10](/fundamentos/owasp-api-top-10)).
- **OWASP ZAP** e **OWASP Juice Shop**: ferramenta de DAST e aplicação vulnerável para treino.

## Como o Top 10 é construído

O Top 10 combina duas fontes:

1. **Dados**: organizações e empresas de teste de segurança contribuem com dados de aplicações
   testadas, indicando quais CWEs (classes de fraquezas) foram encontradas. As categorias são
   agrupamentos de CWEs relacionadas, e os dados mostram quais aparecem em mais aplicações.
2. **Pesquisa com a comunidade**: dados de testes automatizados demoram a refletir riscos novos ou
   difíceis de testar. Por isso, parte das categorias vem de uma pesquisa com profissionais da área,
   que apontam os riscos que consideram mais importantes e que ainda não aparecem bem nos dados.

O resultado é uma lista **ordenada por risco** (não só por frequência), atualizada a cada poucos
anos. A edição anterior era a de 2021; a de 2025 é a usada neste guia.

> [!IMPORTANT]
> O Top 10 é um documento de **conscientização**, não um padrão completo. Ele mostra onde estão os
> problemas mais comuns, mas uma aplicação "sem nenhum item do Top 10" não é necessariamente
> segura. Para uma lista de requisitos verificáveis, use o
> [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/).

## As 10 categorias de 2025

| Código | Categoria | Em uma frase |
|---|---|---|
| A01 | [Controle de acesso quebrado](/fundamentos/owasp-top-10/a01-controle-de-acesso-quebrado) | O usuário consegue fazer ou ver algo que não deveria (IDOR, escalada de privilégio, SSRF). |
| A02 | [Configuração incorreta](/fundamentos/owasp-top-10/a02-configuracao-incorreta) | Padrões inseguros, debug em produção, CORS aberto, headers ausentes. |
| A03 | [Falhas na cadeia de suprimentos de software](/fundamentos/owasp-top-10/a03-cadeia-de-suprimentos) | Dependências vulneráveis ou maliciosas, pipeline de build comprometido. |
| A04 | [Falhas criptográficas](/fundamentos/owasp-top-10/a04-falhas-criptograficas) | Dados sensíveis sem criptografia, algoritmos fracos, senhas mal armazenadas. |
| A05 | [Injeção](/fundamentos/owasp-top-10/a05-injecao) | Entrada do usuário interpretada como código: SQL, comandos, XSS, NoSQL. |
| A06 | [Design inseguro](/fundamentos/owasp-top-10/a06-design-inseguro) | Falhas na concepção da funcionalidade, não na implementação. |
| A07 | [Falhas de autenticação](/fundamentos/owasp-top-10/a07-falhas-de-autenticacao) | Brute force, senhas fracas, sessões e tokens mal gerenciados. |
| A08 | [Falhas de integridade de software e dados](/fundamentos/owasp-top-10/a08-integridade-de-software-e-dados) | Confiar em código ou dados sem verificar se foram alterados. |
| A09 | [Falhas de logs e alertas de segurança](/fundamentos/owasp-top-10/a09-logs-e-alertas) | Ataques acontecem e ninguém fica sabendo. |
| A10 | [Tratamento incorreto de condições excepcionais](/fundamentos/owasp-top-10/a10-condicoes-excepcionais) | Erros e casos inesperados que deixam o sistema num estado inseguro. |

## O que mudou de 2021 para 2025

| 2025 | Categoria 2025 | Origem em 2021 |
|---|---|---|
| A01 | Broken Access Control | A01:2021 Broken Access Control, agora absorvendo **SSRF** (que era A10:2021) |
| A02 | Security Misconfiguration | A05:2021 Security Misconfiguration (subiu) |
| A03 | Software Supply Chain Failures | **Nova**; amplia A06:2021 Vulnerable and Outdated Components |
| A04 | Cryptographic Failures | A02:2021 Cryptographic Failures |
| A05 | Injection | A03:2021 Injection (continua incluindo XSS) |
| A06 | Insecure Design | A04:2021 Insecure Design |
| A07 | Authentication Failures | A07:2021 Identification and Authentication Failures (renomeada) |
| A08 | Software or Data Integrity Failures | A08:2021 Software and Data Integrity Failures |
| A09 | Security Logging and Alerting Failures | A09:2021 Security Logging and Monitoring Failures (foco em alertas) |
| A10 | Mishandling of Exceptional Conditions | **Nova** |

Algumas leituras dessa mudança:

- **Controle de acesso continua em primeiro.** Na prática, é o tipo de falha mais encontrado em
  aplicações reais, e é exatamente o que costuma faltar em código escrito às pressas.
- **SSRF virou um caso de controle de acesso**: o servidor é induzido a acessar recursos que o
  atacante não poderia acessar diretamente.
- **Cadeia de suprimentos ganhou escopo**: não é mais só "usar uma biblioteca com CVE", mas também
  pacotes maliciosos, typosquatting e comprometimento do processo de build.
- **Condições excepcionais** é uma categoria nova sobre o que acontece quando algo dá errado:
  exceções não tratadas, falhas que deixam a porta aberta (fail open), vazamento de informação em
  mensagens de erro.

> [!NOTE]
> Os nomes, a ordem e as CWEs associadas a cada categoria são definidos pela OWASP e podem receber
> ajustes de texto. Confira sempre o texto oficial em [owasp.org/Top10](https://owasp.org/Top10/)
> antes de citar a lista em um trabalho, auditoria ou relatório.

## Como estudar esta seção

Cada página de categoria tem a mesma estrutura: o que é, como aparece na prática, código vulnerável
e corrigido, como testar, como prevenir, CWEs relacionadas e links para aprofundar. Uma sugestão:

1. Comece por [A01](/fundamentos/owasp-top-10/a01-controle-de-acesso-quebrado) e
   [A05](/fundamentos/owasp-top-10/a05-injecao), que são as mais frequentes e as que têm mais
   laboratórios na PortSwigger Academy.
2. Para cada categoria, faça pelo menos um laboratório e procure o mesmo padrão em um projeto seu.
3. Depois de passar pelas 10, siga para o [OWASP API Security Top 10](/fundamentos/owasp-api-top-10)
   e o [CWE Top 25](/fundamentos/cwe-top-25).

## Para fixar

- [ ] Sei explicar o que é a OWASP e para que serve o Top 10.
- [ ] Sei que o Top 10 combina dados de testes com uma pesquisa com a comunidade.
- [ ] Entendi que o Top 10 é conscientização e que o ASVS é o padrão de requisitos.
- [ ] Sei citar as 10 categorias de 2025 e o que mudou em relação a 2021 (SSRF em A01, duas novas).

## Para ir além

- [OWASP Top 10 (texto oficial)](https://owasp.org/Top10/)
- [OWASP Top 10:2025](https://owasp.org/Top10/2025/)
- [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)
- [PortSwigger Web Security Academy](https://portswigger.net/web-security)
