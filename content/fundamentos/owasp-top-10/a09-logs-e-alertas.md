---
title: "A09: Falhas de logs e alertas de segurança"
short: "A09: Logs e alertas"
description: Ataques que acontecem sem que ninguém perceba, e como registrar os eventos certos e transformá-los em alertas úteis.
order: 9
---

Nenhuma aplicação é perfeita: em algum momento alguém vai tentar (ou conseguir) explorar uma falha.
A diferença entre um incidente pequeno e um vazamento descoberto meses depois está em **perceber**
o ataque. Esta categoria cobre a falta de logs de eventos de segurança, logs que não são olhados por
ninguém, ausência de alertas e, no sentido oposto, logs que registram dados sensíveis demais. Em
2021 ela se chamava "Logging and Monitoring Failures"; em 2025 o nome destaca os **alertas**: ter o
log não adianta se ninguém é avisado quando algo estranho acontece.

## Como aparece na prática

- **Credential stuffing invisível**: milhares de logins falhos por hora, e nenhum registro ou
  alerta. O time só descobre quando clientes reclamam de contas invadidas.
- **IDOR explorado em massa**: um usuário percorre `/api/pedidos/1` até `/api/pedidos/50000`. Cada
  requisição parece normal isoladamente; ninguém olha o padrão.
- **Logs só em `console.log`** no container, perdidos a cada deploy ou reinício.
- **Logs sem contexto**: "erro ao processar" sem usuário, IP, rota, horário ou ID de requisição.
- **Dados sensíveis no log**: senhas, tokens, números de cartão e documentos gravados em texto puro,
  transformando o sistema de logs em um alvo.
- **Log injection**: o atacante envia quebras de linha em um campo registrado e forja entradas
  falsas no log (`usuario=pedro\n2025-01-01 INFO login ok usuario=admin`).
- **Sem plano de resposta**: o alerta dispara, mas ninguém sabe o que fazer.

## O que registrar

Registre **eventos de segurança**, com contexto suficiente para investigar:

| Evento | Exemplos |
|---|---|
| Autenticação | login com sucesso e falha, logout, MFA ativado ou desativado, troca e recuperação de senha |
| Autorização | acesso negado (401/403), tentativa de acessar recurso de outro usuário |
| Validação | entradas rejeitadas de forma suspeita (payloads de injeção, tamanhos absurdos) |
| Mudanças sensíveis | alteração de papel/permissão, criação de admin, mudança de e-mail, exclusão de conta |
| Operações de alto valor | pagamentos, exportações de dados, geração de chaves de API |
| Sistema | erros inesperados, falhas de integridade (webhook com assinatura inválida) |

Para cada evento: data e hora (UTC), tipo de evento, ID do usuário, IP, rota, resultado e um ID de
requisição para correlacionar.

## Código vulnerável e código corrigido

### Log sem estrutura e com dados sensíveis

```ts
// VULNERÁVEL
console.log("login falhou", req.body); // inclui a senha digitada
```

```ts
// CORRIGIDO: log estruturado (JSON), sem segredos, com contexto
import pino from "pino";

export const logger = pino({
  redact: ["req.headers.authorization", "req.headers.cookie", "*.senha", "*.token"],
});

logger.warn(
  {
    evento: "auth.login_falhou",
    email: emailNormalizado, // avalie se pode registrar; às vezes um hash basta
    ip: req.ip,
    requestId,
  },
  "falha de login"
);
```

Logs estruturados em JSON (com `pino`, por exemplo) são fáceis de filtrar, agregar e transformar em
alertas. Valores vindos do usuário ficam dentro de campos JSON, o que também evita a forja de linhas
(log injection).

### Registrando negações de acesso

```ts
// Junto da verificação de autorização (veja A01)
const pedido = await prisma.pedido.findFirst({ where: { id, clienteId: session.user.id } });
if (!pedido) {
  logger.info({ evento: "authz.recurso_nao_encontrado", userId: session.user.id, recurso: "pedido", id });
  return new Response("Não encontrado", { status: 404 });
}
```

Um único 404 não significa nada. Centenas do mesmo usuário em poucos minutos significam muito.

## Alertas: do log à ação

Log só gera valor quando alguém olha para ele. Alguns alertas simples e muito úteis:

- muitas falhas de login para a mesma conta ou do mesmo IP em pouco tempo;
- muitos 401/403/404 de um mesmo usuário em rotas de recursos;
- criação de usuário admin ou mudança de permissão;
- webhooks com assinatura inválida;
- pico de erros 500 após um deploy.

Envie os logs para um lugar centralizado e persistente (o serviço de logs do seu provedor de nuvem,
uma stack como Grafana Loki ou Elastic, ou uma ferramenta como Sentry para erros) e configure os
alertas lá. Defina **quem** recebe e **o que** fazer quando cada alerta disparar.

> [!WARNING]
> Alerta demais vira ruído e passa a ser ignorado. Comece com poucos alertas de alto sinal e ajuste
> com o tempo.

## Como detectar e testar

- Faça você mesmo alguns "ataques" no ambiente de teste (logins falhos em sequência, troca de IDs,
  payload de injeção) e verifique: os eventos aparecem no log? Com contexto? Algum alerta disparou?
- Procure no código `console.log` com `req.body`, tokens ou senhas; SAST e Gitleaks ajudam a achar
  segredos em logs ([SAST](/ferramentas/sast), [secrets](/ferramentas/secrets)).
- Revise a retenção: por quanto tempo os logs ficam guardados e quem tem acesso a eles.
- Faça um exercício: "se uma conta admin fosse invadida ontem, como descobriríamos e o que
  conseguiríamos reconstruir?".

## Como prevenir

- Registre eventos de autenticação, autorização, validação e mudanças sensíveis.
- Use logs estruturados com contexto (usuário, IP, rota, ID de requisição, horário em UTC).
- Nunca registre senhas, tokens, chaves, dados de cartão; use `redact` e revise o que é logado.
- Centralize os logs fora do servidor da aplicação, com retenção definida e acesso restrito.
- Proteja a integridade dos logs (quem escreve não deveria conseguir apagar).
- Configure alertas para padrões suspeitos e tenha um responsável e um plano de resposta.
- Teste periodicamente se ataques simulados geram os eventos e alertas esperados.

## CWEs relacionadas

| CWE | Nome |
|---|---|
| [CWE-778](https://cwe.mitre.org/data/definitions/778.html) | Insufficient Logging |
| [CWE-223](https://cwe.mitre.org/data/definitions/223.html) | Omission of Security-relevant Information |
| [CWE-532](https://cwe.mitre.org/data/definitions/532.html) | Insertion of Sensitive Information into Log File |
| [CWE-117](https://cwe.mitre.org/data/definitions/117.html) | Improper Output Neutralization for Logs (log injection) |

## Para fixar

- [ ] Sei listar os eventos de segurança que minha aplicação deveria registrar.
- [ ] Meus logs são estruturados e têm contexto suficiente para investigar.
- [ ] Meus logs não contêm senhas, tokens ou dados de cartão.
- [ ] Os logs ficam centralizados e persistem após deploys.
- [ ] Tenho pelo menos um alerta para falhas de login em massa.

## Para ir além

- [OWASP Top 10:2025 A09 Security Logging and Alerting Failures](https://owasp.org/Top10/2025/A09_2025-Security_Logging_and_Alerting_Failures/)
- [OWASP Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)
- [OWASP Logging Vocabulary Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Vocabulary_Cheat_Sheet.html)
- A PortSwigger Academy não tem um tópico dedicado a logs; para praticar, observe os logs da sua
  própria aplicação enquanto faz os laboratórios de [A01](/fundamentos/owasp-top-10/a01-controle-de-acesso-quebrado)
  e [A07](/fundamentos/owasp-top-10/a07-falhas-de-autenticacao).
