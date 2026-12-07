---
title: "DAST: testando a aplicação rodando"
short: DAST
description: Como scanners dinâmicos atacam a aplicação de fora, e como usar OWASP ZAP, Burp Suite Community e Nuclei com responsabilidade.
order: 4
---

DAST (*Dynamic Application Security Testing*) testa a aplicação **rodando**, de fora, do jeito que um atacante faria: enviando requisições HTTP e analisando as respostas. Ele não vê o código, mas vê o que o SAST não vê: cabeçalhos reais do servidor, cookies, configuração de CORS, mensagens de erro, rotas expostas por engano. Esta página explica como scanners DAST funcionam, como usar as três ferramentas mais comuns e o que esperar delas.

> [!CAUTION]
> Scanners DAST enviam milhares de requisições, algumas com payloads de ataque. Rode **somente** contra aplicações suas (local ou homologação) ou com autorização escrita. Escanear sistemas de terceiros sem permissão pode ser crime e pode derrubar serviços. Nunca aponte um scan ativo para produção sem combinar com quem opera o sistema.

## Como o DAST funciona

### 1. Descoberta (crawl / spider)

Antes de atacar, o scanner precisa saber **o que existe**. O *spider* clássico segue links e formulários no HTML. Como aplicações modernas (SPAs, Next.js com navegação no cliente) geram links por JavaScript, os scanners também têm um **spider com navegador** (o ZAP chama de *AJAX Spider*), que abre a aplicação em um navegador real e clica nos elementos.

Para APIs, o melhor é **importar a especificação** (OpenAPI/Swagger, GraphQL) para que o scanner conheça todos os endpoints e parâmetros, inclusive os que nenhuma tela usa.

### 2. Scan passivo

O scanner apenas **observa** as respostas que já passaram por ele, sem enviar nada novo. Encontra:

- Cabeçalhos de segurança ausentes (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options`).
- Cookies sem `HttpOnly`, `Secure` ou `SameSite`.
- Versões de software em cabeçalhos (`X-Powered-By`).
- Mensagens de erro com stack trace, comentários no HTML, dados sensíveis em respostas.

É seguro de rodar em quase qualquer ambiente, porque não altera nada.

### 3. Scan ativo

O scanner **modifica** as requisições, injetando payloads em cada parâmetro, cabeçalho e cookie, e analisa as respostas:

- Envia `'` e observa erro de SQL: possível SQL injection.
- Envia `<script>...` e observa se volta sem escape: possível XSS refletido.
- Envia `../../etc/passwd` e observa o conteúdo: path traversal.
- Mede tempo de resposta com payloads como `SLEEP(5)`: injeção cega.

> [!WARNING]
> Scan ativo **cria, altera e apaga dados**: ele preenche formulários, clica em "excluir", envia milhares de cadastros. Rode contra um ambiente descartável, com banco de testes.

### 4. Scan autenticado

Sem login, o scanner só vê a página inicial e o formulário de login. Para testar a área logada, você precisa ensinar a ferramenta a se autenticar: um script de login, um cookie de sessão ou um token `Authorization: Bearer` fixo. E ela precisa saber reconhecer quando a sessão expirou (por exemplo, quando a resposta redireciona para `/login`) para logar de novo.

Configurar autenticação é a parte mais trabalhosa do DAST, e também a que mais aumenta o valor do resultado.

## OWASP ZAP

O ZAP (*Zed Attack Proxy*) é um projeto open source, gratuito, que funciona como proxy interceptador (como o Burp) e como scanner automatizado. Tem interface gráfica e pacotes prontos para rodar via Docker, ideais para CI.

### Baseline scan

O *baseline* faz spider por um tempo limitado e **só scan passivo**. É seguro para rodar contra ambientes compartilhados e é um bom primeiro passo:

```bash
docker run --rm -t ghcr.io/zaproxy/zaproxy:stable \
  zap-baseline.py -t https://homologacao.seuapp.com.br
```

Para salvar um relatório HTML, monte um diretório de trabalho:

```bash
docker run --rm -v "$(pwd):/zap/wrk/:rw" -t ghcr.io/zaproxy/zaproxy:stable \
  zap-baseline.py -t https://homologacao.seuapp.com.br -r relatorio.html
```

> [!TIP]
> Para escanear uma aplicação rodando em `localhost` na sua máquina a partir do container, use `http://host.docker.internal:3000` como alvo (Docker Desktop no Windows e macOS). No Linux, pode ser necessário adicionar `--add-host=host.docker.internal:host-gateway` ao `docker run`.

### Full scan e API scan

```bash
# Spider + scan ativo: só contra ambiente descartável
docker run --rm -t ghcr.io/zaproxy/zaproxy:stable \
  zap-full-scan.py -t http://host.docker.internal:3000

# Scan de API a partir de uma especificação OpenAPI
docker run --rm -t ghcr.io/zaproxy/zaproxy:stable \
  zap-api-scan.py -t http://host.docker.internal:3000/api/openapi.json -f openapi
```

### Lendo o relatório

Cada alerta do ZAP tem:

- **Risk** (High, Medium, Low, Informational) e **Confidence** (o quanto o ZAP tem certeza).
- **URL e parâmetro** afetados, e a **evidência** (o trecho da resposta que disparou o alerta).
- **Descrição, solução e referências** (CWE, OWASP).

Comece pelos alertas de risco alto com confiança média ou alta. Reproduza cada um manualmente (no Burp ou no próprio ZAP) antes de concluir que é real. Alertas como "cabeçalho X ausente" costumam ser fáceis de corrigir de uma vez no `next.config` ou no proxy reverso.

## Burp Suite Community

O Burp Suite, da PortSwigger, é a ferramenta de referência para testes **manuais** de aplicações web. A edição Community é gratuita; a Professional (paga) acrescenta o scanner automatizado e remove limitações. Para aprender e testar suas próprias aplicações, a Community resolve muito.

### As ferramentas principais

| Ferramenta | Para que serve |
|---|---|
| **Proxy** | Fica entre o navegador e o servidor. Mostra todo o histórico HTTP e permite interceptar e editar requisições antes de enviá-las |
| **Repeater** | Reenvia uma requisição quantas vezes quiser, alterando um detalhe por vez (um ID, um cabeçalho, um campo do JSON). É onde você passa a maior parte do tempo |
| **Intruder** | Automatiza o envio de listas de valores em posições marcadas da requisição (IDs sequenciais, listas de payloads). Na Community, é limitado em velocidade |
| **Decoder** | Codifica e decodifica Base64, URL encoding, HTML, hex. Útil para inspecionar tokens e cookies |
| **Comparer** | Compara duas requisições ou respostas lado a lado. Útil para ver a diferença entre a resposta do usuário A e do usuário B |
| **Sequencer** | Analisa a aleatoriedade de tokens (de sessão, de reset de senha) |

### O fluxo manual

1. Abra o navegador embutido do Burp (aba Proxy) e **use a aplicação normalmente**: faça login, crie um recurso, edite, exclua. Tudo fica registrado no *HTTP history*.
2. Revise o histórico procurando requisições interessantes: as que carregam IDs, as que alteram dados, as que só administradores deveriam fazer.
3. Envie cada uma para o **Repeater** e formule hipóteses: "e se eu trocar este `orderId` pelo de outro usuário?", "e se eu remover o cookie?", "e se eu adicionar `\"role\": \"admin\"` ao JSON?".
4. Use o **Comparer** para comparar respostas de usuários diferentes.
5. Para padrões repetitivos (testar 100 IDs), use o **Intruder**.

Esse fluxo é exatamente o teste de autorização com duas contas descrito em [Testes de API](/ferramentas/testes-de-api). Nenhum scanner faz isso tão bem quanto você, porque só você sabe que o pedido 42 não deveria ser visível para aquele usuário.

## Nuclei

O Nuclei, da ProjectDiscovery, é um scanner baseado em **templates** YAML. Cada template descreve uma requisição e as condições que indicam um problema. A comunidade mantém milhares de templates para CVEs conhecidas, painéis administrativos expostos, arquivos sensíveis e misconfigurações.

```bash
nuclei -u http://localhost:3000
nuclei -u http://localhost:3000 -severity high,critical
nuclei -u http://localhost:3000 -t meu-template.yaml
```

Um template simples que procura um `.env` exposto:

```yaml
id: env-file-exposed

info:
  name: Arquivo .env acessível publicamente
  author: voce
  severity: high

http:
  - method: GET
    path:
      - "{{BaseURL}}/.env"
    matchers-condition: and
    matchers:
      - type: status
        status:
          - 200
      - type: word
        words:
          - "DATABASE_URL="
```

O Nuclei é ótimo para **conhecido e específico** (essa versão tem essa CVE? esse arquivo está exposto?), e fraco para falhas próprias da sua aplicação.

## O que o DAST encontra e o que deixa passar

| Encontra bem | Deixa passar |
|---|---|
| Cabeçalhos de segurança e flags de cookie ausentes | Falhas de autorização (IDOR/BOLA): o scanner não sabe de quem é cada dado |
| Injeções e XSS refletido em parâmetros alcançáveis | Lógica de negócio (preço negativo, etapas puladas) |
| Mensagens de erro e informações expostas | Rotas que o spider não descobriu |
| Arquivos e painéis expostos, versões vulneráveis | Código que nunca é exercitado pelas requisições do scan |
| Problemas de configuração do servidor e TLS | A causa raiz no código (ele mostra o sintoma, não a linha) |

DAST e [SAST](/ferramentas/sast) são complementares: o SAST aponta a linha, mas não sabe se o código é alcançável; o DAST prova que algo é explorável, mas não diz onde está no código.

## Para fixar

- [ ] Sei a diferença entre spider, scan passivo e scan ativo.
- [ ] Sei que scan ativo altera dados e só deve rodar em ambiente descartável.
- [ ] Consigo rodar o ZAP baseline via Docker e ler o relatório.
- [ ] Sei usar Proxy, Repeater e Comparer do Burp no fluxo manual.
- [ ] Entendo para que serve o Nuclei e seus templates.
- [ ] Sei que DAST não encontra falhas de autorização sozinho.
- [ ] Só escaneio sistemas que são meus ou para os quais tenho autorização.

## Para ir além

- [ZAP: documentação](https://www.zaproxy.org/docs/) e [pacotes Docker](https://www.zaproxy.org/docs/docker/)
- [ZAP baseline scan](https://www.zaproxy.org/docs/docker/baseline-scan/)
- [Burp Suite: documentação](https://portswigger.net/burp/documentation)
- [Nuclei: documentação](https://docs.projectdiscovery.io/tools/nuclei/overview) e [templates](https://github.com/projectdiscovery/nuclei-templates)
- [OWASP Web Security Testing Guide](https://owasp.org/www-project-web-security-testing-guide/)
