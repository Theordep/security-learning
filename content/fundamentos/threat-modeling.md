---
title: Modelagem de ameaças
description: Como pensar no que pode dar errado no seu sistema antes que um atacante pense por você.
order: 4
---

Modelagem de ameaças (*threat modeling*) é o hábito de olhar para um sistema, ou uma
funcionalidade nova, e perguntar de forma estruturada: **quem pode atacar, o que essa pessoa
quer e por onde ela entra?** Ferramentas acham padrões no código; a modelagem acha problemas de
**design**, como uma regra de negócio abusável ou um dado sensível passando por onde não
deveria. É a habilidade que mais rende por minuto investido.

## As quatro perguntas

Adam Shostack, um dos autores mais conhecidos do tema, resume a modelagem em quatro perguntas,
que também aparecem no [Threat Modeling Manifesto](https://www.threatmodelingmanifesto.org/):

1. **No que estamos trabalhando?** Desenhe o sistema: componentes, dados, fluxos, quem acessa.
2. **O que pode dar errado?** Liste ameaças, usando um método como o STRIDE para não depender
   só da inspiração.
3. **O que vamos fazer a respeito?** Para cada ameaça: mitigar, eliminar, transferir ou aceitar
   (de forma consciente e registrada).
4. **Fizemos um bom trabalho?** Revise: as mitigações foram implementadas? Há testes? O
   modelo ainda representa o sistema?

> [!IMPORTANT]
> Não existe modelo de ameaças "certo". Um modelo simples feito por quem conhece o sistema
> vale mais que um diagrama perfeito que ninguém atualiza.

## Diagramas de fluxo de dados e fronteiras de confiança

Para responder à primeira pergunta, o formato mais usado é o **DFD** (*Data Flow Diagram*),
com quatro tipos de elemento:

| Elemento | O que representa | Exemplo |
|---|---|---|
| Entidade externa | Algo fora do seu controle | Usuário, navegador, API de terceiros |
| Processo | Código que você roda | Servidor Next.js, API Node, worker |
| Armazenamento | Onde dados ficam parados | Postgres, bucket S3, Redis |
| Fluxo de dados | Dados se movendo | Requisição HTTP, query SQL, webhook |

E um quinto conceito, o mais importante: a **fronteira de confiança** (*trust boundary*). É
qualquer ponto onde os dados passam de um nível de confiança para outro: da internet para o
seu servidor, do servidor para o banco, do seu sistema para um parceiro. **As ameaças se
concentram nas fronteiras**, porque é ali que dados não confiáveis entram.

### Exemplo: um CRM em Next.js

```
        INTERNET (não confiável)
  +-------------+                     +--------------------+
  |  Navegador  |                     | API de e-mail (3º) |
  |  (usuário)  |                     +--------------------+
  +------+------+                               ^
         | HTTPS (cookie de sessão)             | HTTPS (chave de API)
=========|======== fronteira 1 =================|=========== fronteira 3 ===
         v                                      |
  +-----------------+    HTTP interno   +-------+---------+
  |  Next.js        | ----------------> |  API Node       |
  |  (SSR, actions) |  (token serviço)  |  (regras, authz)|
  +-----------------+                   +--------+--------+
                                                 | SQL (Prisma)
=================================== fronteira 2 =|==========================
                                                 v
                                        +-----------------+
                                        |   PostgreSQL    |
                                        | clientes, deals |
                                        +-----------------+
```

| Fronteira | O que atravessa | Pergunta-chave |
|---|---|---|
| 1. Internet → Next.js | Requisições, formulários, uploads, cookies | Toda entrada é validada e autenticada no servidor? |
| 2. API → Postgres | Consultas com dados do usuário | As consultas são parametrizadas e filtradas por tenant? |
| 3. API → serviço de e-mail | Dados de clientes, chave de API | A chave tem escopo mínimo? O retorno do parceiro é validado? |

## STRIDE

Para responder "o que pode dar errado?", o STRIDE (criado na Microsoft) dá seis categorias. Cada
uma viola uma propriedade de segurança:

| Ameaça | Propriedade violada | Exemplo no CRM | Mitigação típica |
|---|---|---|---|
| **S**poofing (falsificação de identidade) | Autenticação | Atacante usa senha vazada e entra como vendedor | Senhas fortes com hash, MFA, rate limiting no login |
| **T**ampering (adulteração) | Integridade | Usuário altera `valor` de um deal pelo DevTools | Validação no servidor, allowlist de campos, assinatura de dados |
| **R**epudiation (repúdio) | Não repúdio | Vendedor apaga clientes e nega que foi ele | Log de auditoria com quem, o quê e quando, protegido contra alteração |
| **I**nformation disclosure (vazamento) | Confidencialidade | Empresa A lê clientes da empresa B trocando o ID | Filtro por tenant em toda consulta, `select` explícito, TLS |
| **D**enial of service (negação de serviço) | Disponibilidade | Exportação de 1 milhão de linhas trava o servidor | Paginação com teto, timeouts, filas para tarefas pesadas, rate limiting |
| **E**levation of privilege (elevação de privilégio) | Autorização | Vendedor chama `/api/admin/usuarios` e vira admin | Verificação de papel no servidor, negação por padrão |

> [!TIP]
> Aplique o STRIDE **por elemento do diagrama** ou **por fronteira**, não ao sistema inteiro
> de uma vez. "Que ameaças STRIDE existem no fluxo navegador → Next.js?" gera respostas muito
> mais concretas.

## Exemplo trabalhado: importação de clientes por planilha

Funcionalidade nova: o usuário faz upload de um CSV com clientes, o sistema processa e grava
no banco do tenant dele.

**1. No que estamos trabalhando?** Navegador envia arquivo → Server Action recebe → worker
processa linhas → Prisma grava em `Cliente` com `tenantId`.

**2. O que pode dar errado?**

| STRIDE | Ameaça concreta |
|---|---|
| S | Requisição de upload sem sessão válida |
| T | CSV com coluna `tenantId` sobrescrevendo o tenant do usuário (mass assignment) |
| R | Importação apaga ou sobrescreve dados e não há registro de quem fez |
| I | Célula começando com `=` vira fórmula quando outro usuário exporta e abre no Excel (CSV injection) |
| D | Arquivo de 2 GB ou com 10 milhões de linhas trava o worker |
| E | Usuário com papel "leitura" consegue importar |

**3. O que vamos fazer?**

- Exigir sessão e permissão `clientes:importar` na action.
- Mapear colunas por allowlist; `tenantId` sempre vem da sessão, nunca do arquivo.
- Limite de tamanho (por exemplo, 5 MB) e de linhas; processar em fila.
- Gravar log de auditoria com usuário, arquivo e quantidade de linhas.
- Ao exportar, prefixar células que começam com `=`, `+`, `-` ou `@` (recomendação da OWASP
  para CSV injection).

**4. Fizemos um bom trabalho?** Cada mitigação vira um item no PR e, quando possível, um teste
automatizado: "usuário com papel leitura recebe 403 ao importar", "CSV com `tenantId` ignora a
coluna".

## Como fazer de forma leve

Modelagem de ameaças não precisa ser um documento de 40 páginas. Um formato que funciona
para times pequenos e projetos pessoais:

- **Quando:** ao planejar uma funcionalidade que toca dados sensíveis, autenticação,
  pagamentos, uploads, integrações ou permissões.
- **Quanto tempo:** cerca de 30 minutos.
- **Como:**
  1. (5 min) Desenhe o fluxo em um quadro ou em texto, marcando as fronteiras de confiança.
  2. (15 min) Passe o STRIDE em cada fronteira e anote as ameaças, sem filtrar.
  3. (5 min) Escolha a resposta para cada uma: mitigar, aceitar, ou investigar.
  4. (5 min) Transforme as mitigações em tarefas e testes, e guarde o modelo junto do código
     (um `THREAT_MODEL.md` na pasta da funcionalidade, ou na descrição do PR).

> [!WARNING]
> O erro mais comum é fazer o modelo uma vez e nunca mais olhar. Revise quando o fluxo mudar:
> nova integração, novo papel de usuário, dado novo sendo coletado.

## Ferramentas

Papel e caneta são suficientes. Se quiser algo estruturado:

- **[OWASP Threat Dragon](https://owasp.org/www-project-threat-dragon/)**: gratuito e de código
  aberto, roda no navegador ou como app desktop, desenha DFDs e sugere ameaças STRIDE.
- **Microsoft Threat Modeling Tool**: gratuito, apenas para Windows, com modelos prontos para
  arquiteturas comuns.
- Diagramas como código (Mermaid, PlantUML) também funcionam bem e ficam versionados no
  repositório.

## Para fixar

- [ ] Sei as quatro perguntas da modelagem de ameaças.
- [ ] Consigo desenhar um DFD simples e marcar as fronteiras de confiança.
- [ ] Sei o que cada letra do STRIDE significa e qual propriedade ela viola.
- [ ] Transformo cada ameaça em uma decisão (mitigar, aceitar) e em tarefas ou testes.
- [ ] Faço uma modelagem leve ao planejar funcionalidades sensíveis.

## Para ir além

- [OWASP Threat Modeling Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html)
- [OWASP Threat Modeling Process](https://owasp.org/www-community/Threat_Modeling_Process)
- [Threat Modeling Manifesto](https://www.threatmodelingmanifesto.org/)
- [OWASP Threat Dragon](https://owasp.org/www-project-threat-dragon/)
- [OWASP CSV Injection](https://owasp.org/www-community/attacks/CSV_Injection)
- Livro: *Threat Modeling: Designing for Security*, de Adam Shostack.
- Neste guia: [A06: Design inseguro](/fundamentos/owasp-top-10/a06-design-inseguro)
