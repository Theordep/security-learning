---
title: Glossário
description: Definições curtas dos termos e siglas de segurança usados no site, com links para as páginas que os explicam.
order: 3
---

Definições curtas dos termos e siglas que aparecem ao longo do guia, em ordem alfabética. Quando
um termo é tratado em detalhe em alguma página do site, o link leva até ela. Muitos termos são
usados em inglês no dia a dia da área; a tradução aparece entre parênteses quando ajuda.

## A

- **ABAC (Attribute-Based Access Control)**: modelo de autorização em que a decisão depende de
  atributos do usuário, do recurso e do contexto (departamento, dono, horário). Mais flexível que o
  RBAC. Veja [Autenticação e autorização](/fundamentos/autenticacao-autorizacao).
- **Argon2 / bcrypt**: algoritmos de hash feitos para senhas, propositalmente lentos e com salt,
  o que dificulta ataques de força bruta. Veja [Criptografia aplicada](/fundamentos/criptografia-aplicada).
- **ASVS (Application Security Verification Standard)**: padrão da OWASP com requisitos de
  segurança verificáveis, organizados nos níveis L1, L2 e L3. Veja [Leituras](/referencias/leituras#owasp-asvs).
- **Autenticação**: verificar **quem** é o usuário (senha, MFA, login social).
  Veja [Falhas de autenticação](/fundamentos/owasp-top-10/a07-falhas-de-autenticacao).
- **Autorização**: verificar **o que** um usuário autenticado pode fazer, e com quais dados.
  Veja [Controle de acesso quebrado](/fundamentos/owasp-top-10/a01-controle-de-acesso-quebrado).

## B

- **BFLA (Broken Function Level Authorization)**: falha em que um usuário consegue chamar
  funções que não deveria, como rotas de admin. Veja [OWASP API Top 10](/fundamentos/owasp-api-top-10).
- **BOLA (Broken Object Level Authorization)**: nome usado no OWASP API Top 10 para IDOR: acessar
  um objeto de outro usuário trocando seu identificador. Veja [OWASP API Top 10](/fundamentos/owasp-api-top-10).
- **Brute force (força bruta)**: tentar muitas combinações (de senhas, códigos, ids) até acertar.
  Mitigado com rate limiting, bloqueio temporário e MFA.
- **Bug bounty**: programa em que uma empresa paga pesquisadores por vulnerabilidades reportadas
  de forma responsável. Veja [Lendo CVEs e writeups](/pratica/cves-e-writeups).

## C

- **CORS (Cross-Origin Resource Sharing)**: mecanismo em que o servidor diz ao navegador quais
  outras origens podem ler suas respostas. Configurar com `*` é um erro comum.
  Veja [Autenticação e autorização](/fundamentos/autenticacao-autorizacao).
- **Credential stuffing**: testar em massa pares de e-mail e senha vazados de outros sites,
  explorando a reutilização de senhas. Veja [Falhas de autenticação](/fundamentos/owasp-top-10/a07-falhas-de-autenticacao).
- **CSP (Content Security Policy)**: cabeçalho HTTP que restringe de onde a página pode carregar
  scripts e outros recursos; uma camada extra contra XSS.
- **CSRF (Cross-Site Request Forgery)**: ataque em que outro site faz o navegador da vítima
  enviar uma requisição autenticada sem que ela perceba. Veja [Autenticação e autorização](/fundamentos/autenticacao-autorizacao).
- **CTF (Capture The Flag)**: competição ou exercício em que você explora sistemas vulneráveis
  para encontrar "flags". Veja [CTFs e trilhas](/pratica/ctfs-e-trilhas).
- **CVE (Common Vulnerabilities and Exposures)**: identificador público de uma vulnerabilidade
  específica em um produto, como `CVE-2021-44228` (Log4Shell). Veja [Lendo CVEs e writeups](/pratica/cves-e-writeups).
- **CVSS (Common Vulnerability Scoring System)**: sistema que dá uma nota de 0 a 10 para a
  gravidade técnica de uma vulnerabilidade. Veja [Lendo CVEs e writeups](/pratica/cves-e-writeups).
- **CWE (Common Weakness Enumeration)**: catálogo de **classes** de fraquezas de software (por
  exemplo, CWE-79 para XSS). Um CVE é uma ocorrência; um CWE é o tipo. Veja [CWE Top 25](/fundamentos/cwe-top-25).

## D

- **DAST (Dynamic Application Security Testing)**: testar a aplicação em execução, de fora,
  enviando requisições maliciosas. Veja [DAST](/ferramentas/dast).
- **Defesa em profundidade**: usar várias camadas de proteção independentes, para que a falha de
  uma não comprometa o sistema inteiro.
- **Dependency confusion**: ataque em que um pacote público malicioso tem o mesmo nome de um
  pacote interno da empresa e acaba instalado no lugar dele. Veja [Cadeia de suprimentos](/fundamentos/cadeia-de-suprimentos).
- **Desserialização insegura**: transformar dados não confiáveis de volta em objetos de forma que
  o atacante controle tipos ou comportamento, às vezes levando a RCE.
  Veja [Integridade de software e dados](/fundamentos/owasp-top-10/a08-integridade-de-software-e-dados).

## E

- **Enumeração**: descobrir, por diferenças nas respostas, quais usuários, ids ou recursos existem.
  É por isso que se prefere 404 a 403 para recursos alheios. Veja [Testes de segurança automatizados](/como-testar/testes-automatizados#404-ou-403).
- **EPSS (Exploit Prediction Scoring System)**: estimativa da probabilidade de uma vulnerabilidade
  ser explorada nos próximos 30 dias; complementa o CVSS na priorização. Veja [Lendo CVEs e writeups](/pratica/cves-e-writeups).

## F

- **Fail closed (falhar fechado)**: em caso de erro, negar o acesso em vez de liberá-lo.
  Veja [Condições excepcionais](/fundamentos/owasp-top-10/a10-condicoes-excepcionais).
- **Fuzzing**: gerar automaticamente muitas entradas aleatórias ou malformadas para encontrar
  falhas e travamentos. Veja [Fuzzing](/ferramentas/fuzzing).

## H

- **Hash**: função de mão única que transforma um dado em um valor de tamanho fixo. Não é
  criptografia: não há como "descriptografar". Veja [Criptografia aplicada](/fundamentos/criptografia-aplicada).

## I

- **IaC (Infrastructure as Code)**: infraestrutura descrita em arquivos versionados (Terraform,
  Dockerfile, manifests do Kubernetes), que também podem ter configurações inseguras.
  Veja [IaC e containers](/ferramentas/iac-e-containers).
- **IDOR (Insecure Direct Object Reference)**: acessar o recurso de outro usuário só trocando o
  identificador na requisição, porque o servidor não verifica o dono. Veja [Controle de acesso quebrado](/fundamentos/owasp-top-10/a01-controle-de-acesso-quebrado).
- **Injeção**: quando dado do usuário é interpretado como parte de um comando (SQL, shell, HTML,
  LDAP). Veja [Injeção](/fundamentos/owasp-top-10/a05-injecao).

## J

- **JWT (JSON Web Token)**: token assinado que carrega afirmações (claims) sobre o usuário. Erros
  clássicos: não verificar a assinatura, aceitar `alg: none`, não checar expiração.
  Veja [Criptografia aplicada](/fundamentos/criptografia-aplicada).

## K

- **KEV (Known Exploited Vulnerabilities)**: catálogo mantido pela CISA, agência dos EUA, com
  vulnerabilidades que comprovadamente já foram exploradas; uma das melhores fontes para priorizar
  correções. Veja [Lendo CVEs e writeups](/pratica/cves-e-writeups).

## L

- **Least privilege (menor privilégio)**: dar a cada usuário, serviço ou chave apenas as
  permissões necessárias para sua função, e nada mais.
- **Logs de segurança**: registros de eventos relevantes (logins, falhas, negações de acesso) que
  permitem detectar e investigar ataques. Veja [Logs e alertas](/fundamentos/owasp-top-10/a09-logs-e-alertas).

## M

- **Mass assignment**: quando a API copia todos os campos do corpo da requisição para o modelo,
  permitindo que o usuário altere campos como `role` ou `isAdmin`. Veja [Riscos comuns](/codigo-com-ia/riscos-comuns#validação-só-no-front-end).
- **MFA (Multi-Factor Authentication)**: exigir mais de um fator para autenticar (senha mais um
  código de app autenticador ou chave física). Veja [Falhas de autenticação](/fundamentos/owasp-top-10/a07-falhas-de-autenticacao).

## O

- **OAuth2**: protocolo de **autorização delegada**: permite que um app acesse recursos em nome do
  usuário sem receber a senha dele. Veja [Autenticação e autorização](/fundamentos/autenticacao-autorizacao).
- **OIDC (OpenID Connect)**: camada de **autenticação** sobre o OAuth2; é o que está por trás do
  "Entrar com Google". Veja [Autenticação e autorização](/fundamentos/autenticacao-autorizacao).
- **OWASP (Open Worldwide Application Security Project)**: fundação sem fins lucrativos que mantém
  o Top 10, o ASVS, o WSTG e outros projetos abertos. Veja [OWASP Top 10](/fundamentos/owasp-top-10).

## P

- **Path traversal**: usar sequências como `../` em um nome de arquivo para ler ou escrever fora do
  diretório permitido. Veja [CWE Top 25](/fundamentos/cwe-top-25).
- **Pentest (teste de intrusão)**: avaliação em que um profissional autorizado ataca um sistema
  para encontrar vulnerabilidades. Veja [Certificações](/referencias/certificacoes).
- **PKCE (Proof Key for Code Exchange)**: extensão do OAuth2 que impede que um código de
  autorização interceptado seja trocado por um token; recomendada para todos os clientes.
  Veja [Autenticação e autorização](/fundamentos/autenticacao-autorizacao).
- **Prompt injection**: texto controlado pelo atacante que faz um LLM ignorar as instruções do
  desenvolvedor. Veja [Riscos comuns](/codigo-com-ia/riscos-comuns#prompt-injection-quando-sua-app-chama-um-llm).

## R

- **Race condition (condição de corrida)**: bug em que o resultado depende da ordem de operações
  concorrentes; por exemplo, usar o mesmo cupom duas vezes enviando requisições simultâneas.
- **Rate limiting**: limitar o número de requisições por usuário, IP ou chave em um intervalo de
  tempo. Veja [Riscos comuns](/codigo-com-ia/riscos-comuns#falta-de-rate-limiting).
- **RBAC (Role-Based Access Control)**: modelo de autorização baseado em papéis (usuário, editor,
  admin). Veja [Autenticação e autorização](/fundamentos/autenticacao-autorizacao).
- **RCE (Remote Code Execution)**: vulnerabilidade que permite ao atacante executar código
  arbitrário no servidor; geralmente a mais grave possível.
- **RLS (Row Level Security)**: recurso do PostgreSQL (muito usado no Supabase) que aplica regras
  de acesso por linha diretamente no banco. Veja [Riscos comuns](/codigo-com-ia/riscos-comuns#configurações-permissivas).

## S

- **Salt**: valor aleatório único adicionado a cada senha antes do hash, para que senhas iguais
  gerem hashes diferentes. Veja [Criptografia aplicada](/fundamentos/criptografia-aplicada).
- **SAMM (Software Assurance Maturity Model)**: modelo da OWASP para avaliar a maturidade de
  segurança de uma organização. Veja [Leituras](/referencias/leituras#owasp-samm).
- **SAST (Static Application Security Testing)**: análise do código-fonte, sem executá-lo, em
  busca de padrões inseguros. Veja [SAST](/ferramentas/sast).
- **SBOM (Software Bill of Materials)**: inventário de todos os componentes e dependências de um
  software, com versões. Veja [Cadeia de suprimentos](/fundamentos/cadeia-de-suprimentos).
- **SCA (Software Composition Analysis)**: análise das dependências do projeto em busca de
  versões com vulnerabilidades conhecidas ou licenças problemáticas. Veja [SCA](/ferramentas/sca).
- **Secret**: credencial que dá acesso a algo: chave de API, senha de banco, token, chave privada.
  Nunca deve estar no código ou no Git. Veja [Secrets](/ferramentas/secrets).
- **Slopsquatting**: registrar nomes de pacotes que LLMs inventam (alucinam) com frequência, para
  que quem instalar sem conferir receba código malicioso. Veja [Riscos comuns](/codigo-com-ia/riscos-comuns#dependências-inventadas-ou-desatualizadas).
- **SQLi (SQL Injection)**: injeção em consultas SQL montadas com dados do usuário.
  Veja [Injeção](/fundamentos/owasp-top-10/a05-injecao).
- **SSRF (Server-Side Request Forgery)**: fazer o servidor enviar requisições para destinos
  escolhidos pelo atacante, como serviços internos ou o endpoint de metadados da nuvem.
  Veja [OWASP API Top 10](/fundamentos/owasp-api-top-10).
- **STRIDE**: mnemônico para seis categorias de ameaça: Spoofing, Tampering, Repudiation,
  Information disclosure, Denial of service e Elevation of privilege. Veja [Threat modeling](/fundamentos/threat-modeling).
- **Supply chain (cadeia de suprimentos)**: tudo de que o seu software depende para ser
  construído e executado: pacotes, ferramentas de build, CI, imagens de container.
  Veja [Cadeia de suprimentos](/fundamentos/owasp-top-10/a03-cadeia-de-suprimentos).

## T

- **Taint analysis (análise de contaminação)**: técnica de SAST que rastreia dados não confiáveis
  (fontes) até pontos perigosos (sinks), como uma consulta SQL. Veja [SAST](/ferramentas/sast).
- **Threat model (modelo de ameaças)**: análise estruturada de o que proteger, quem pode atacar e
  por onde. Veja [Threat modeling](/fundamentos/threat-modeling).
- **TLS (Transport Layer Security)**: protocolo que cifra e autentica a comunicação na rede; é o
  "S" do HTTPS. Veja [Falhas criptográficas](/fundamentos/owasp-top-10/a04-falhas-criptograficas).
- **Typosquatting**: publicar pacotes com nomes parecidos com os de pacotes populares (erros de
  digitação) para enganar quem instala. Veja [Cadeia de suprimentos](/fundamentos/cadeia-de-suprimentos).

## V

- **Vibe coding**: programar descrevendo o que se quer a um assistente de IA e aceitando o código
  gerado com pouca revisão. Veja [Código gerado por IA](/codigo-com-ia).

## W

- **WSTG (Web Security Testing Guide)**: guia da OWASP que descreve como testar cada aspecto da
  segurança de uma aplicação web. Veja [Leituras](/referencias/leituras#owasp-wstg).

## X

- **XSS (Cross-Site Scripting)**: injeção de JavaScript em páginas vistas por outros usuários,
  permitindo roubar sessões ou agir em nome da vítima. Veja [Injeção](/fundamentos/owasp-top-10/a05-injecao).
- **XXE (XML External Entity)**: ataque a parsers de XML configurados para resolver entidades
  externas, permitindo ler arquivos do servidor ou fazer SSRF. Prevenido desabilitando entidades
  externas e DTDs no parser.

## Z

- **Zero-day**: vulnerabilidade explorada ou divulgada antes de existir correção disponível do
  fabricante.
