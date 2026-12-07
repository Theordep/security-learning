---
title: Hábitos e checklist de revisão
short: Hábitos e checklist
description: Como revisar código gerado por IA, prompts para pedir revisões de segurança e um checklist para imprimir.
order: 2
---

Saber quais bugs a IA costuma gerar (veja [Riscos comuns](/codigo-com-ia/riscos-comuns)) só ajuda
se você tiver o hábito de procurá-los. Esta página reúne quatro hábitos simples e um checklist de
revisão que você pode usar em todo pull request, seja o código seu, de um colega ou de um modelo.

## Revise como código de um estagiário desconhecido

Imagine que o trecho foi escrito por alguém que você nunca viu, que programa rápido, escreve
código bonito e nunca ouviu falar de segurança. Você não recusaria o código, mas também não faria
merge sem ler. Na prática:

- **Leia cada linha que vai para o commit.** Se você não entende o que uma linha faz, ela não
  entra. Peça explicação (à IA ou à documentação) até entender.
- **Siga o dado.** Para cada entrada do usuário (body, query string, parâmetros de rota, headers,
  cookies, arquivos enviados), descubra onde ela chega: banco, shell, HTML, outra API, log.
- **Pergunte "quem pode chamar isto?"** para cada rota, server action e função exportada. A
  resposta precisa estar no código, não na sua cabeça.
- **Desconfie de mudanças que "resolveram" um erro de permissão.** Se o erro sumiu depois de trocar
  uma chave, mudar o CORS ou desligar uma verificação, provavelmente a proteção foi removida.
- **Diffs grandes merecem revisão em partes.** Peça à IA mudanças menores, uma de cada vez, para
  que você consiga revisar de verdade.

> [!TIP]
> Uma boa pergunta de revisão: "se eu trocar o id na URL por o id de outra pessoa, o que
> acontece?". Ela encontra a maior parte dos bugs de autorização.

## Peça uma revisão de segurança à IA

O mesmo modelo que gerou o código pode encontrar falhas nele quando você pede explicitamente e com
foco. Pedidos genéricos ("este código é seguro?") geram respostas genéricas. Seja específico sobre
o tipo de bug e peça um formato de resposta que você consiga conferir.

Exemplos de prompts:

```text
Verifique IDOR, injeção e autorização neste endpoint. Liste cada entrada do usuário
(body, query, params, headers, cookies) e onde ela chega (banco, shell, HTML, log,
outra API). Para cada uma, diga se há validação e se o acesso é restrito ao dono do recurso.
```

```text
Aja como um atacante com uma conta comum neste sistema. Descreva três formas de ler
ou alterar dados de outro usuário usando esta rota e esta server action. Para cada uma,
mostre a requisição HTTP que você enviaria.
```

```text
Liste todas as variáveis de ambiente e chaves usadas neste projeto e diga quais acabam
no bundle do cliente. Aponte qualquer uso de NEXT_PUBLIC_ com valor sensível e qualquer
uso da chave service_role do Supabase fora do servidor.
```

```text
Para cada dependência no package.json abaixo, diga se é um pacote conhecido, qual o
repositório oficial e se existe alternativa mais mantida. Marque explicitamente qualquer
nome que você não tenha certeza de que existe.
```

```text
Escreva testes Vitest que provem que: (1) o usuário A não lê o recurso do usuário B,
(2) campos extras como "role" são rejeitados, (3) a rota retorna 401 sem sessão.
Não altere o código de produção.
```

> [!WARNING]
> A revisão feita por IA **ajuda, mas não substitui** ferramentas de [SAST](/ferramentas/sast),
> [SCA](/ferramentas/sca) e [secrets](/ferramentas/secrets), nem testes reais. O modelo pode deixar
> passar bugs, inventar bugs que não existem e afirmar com confiança que algo está correto. Use a
> resposta como lista de suspeitas a verificar, não como laudo.

## Verifique cada dependência sugerida

Antes de rodar `npm install` com um nome que veio da IA:

1. Abra a página do pacote no registro (`npmjs.com/package/<nome>`) e confira se existe.
2. Veja downloads semanais, data de criação, número de versões e mantenedor.
3. Confirme que o link do repositório leva a um projeto real e ativo.
4. Prefira o pacote que a documentação oficial da ferramenta recomenda.
5. Fixe a versão no lockfile e deixe o [SCA](/ferramentas/sca) rodando no CI.

O motivo (pacotes inventados registrados por atacantes, o chamado slopsquatting) está em
[Riscos comuns](/codigo-com-ia/riscos-comuns#dependências-inventadas-ou-desatualizadas) e em
[Cadeia de suprimentos](/fundamentos/cadeia-de-suprimentos).

## Escreva testes de segurança como testes normais

Um bug de autorização corrigido sem teste volta na próxima refatoração, principalmente quando a
refatoração é feita por IA. Transforme cada regra de segurança em um teste automatizado:

- "Usuário A não consegue ler o recurso do usuário B."
- "Usuário comum recebe 403 na rota de admin."
- "A rota rejeita o campo `role` no corpo."
- "Depois de 5 tentativas de login erradas, a sexta retorna 429."

Esses testes rodam no CI junto com os demais e funcionam como uma rede de proteção para o código
que a IA vai gerar no futuro. Exemplos completos em
[Testes de segurança automatizados](/como-testar/testes-automatizados).

## Checklist de revisão

Use esta lista em cada pull request que mexe em rotas, dados ou configuração. Nem todo item se
aplica a todo PR; o objetivo é não esquecer nenhuma categoria.

### Entrada

- [ ] Toda entrada do usuário é validada no servidor com schema (zod ou equivalente).
- [ ] O schema rejeita campos extras (sem mass assignment).
- [ ] Tamanhos máximos definidos para strings, arrays e uploads.
- [ ] Nenhum SQL montado por concatenação; nada de `$queryRawUnsafe` com input do usuário.
- [ ] Nada de `eval`, `new Function`, `exec` com input do usuário.
- [ ] Nada de `innerHTML`/`dangerouslySetInnerHTML` sem sanitização.
- [ ] URLs fornecidas pelo usuário não são buscadas pelo servidor sem lista de permissão (SSRF).

### Autorização

- [ ] Cada rota e server action verifica **quem** está chamando e **se pode** fazer aquilo.
- [ ] Consultas por id incluem o dono ou o tenant no filtro.
- [ ] Rotas de admin verificam o papel no servidor, não só escondem o botão na interface.
- [ ] Recursos de outro usuário retornam 404 (ou 403, de forma consistente).
- [ ] No Supabase/Firebase: RLS ligado e políticas revisadas, sem `using (true)`.

### Autenticação

- [ ] Senhas com argon2 ou bcrypt, nunca hash simples ou texto puro.
- [ ] Rate limiting em login, cadastro, recuperação de senha e envio de códigos.
- [ ] Mensagens de erro de login não revelam se o e-mail existe.
- [ ] Cookies de sessão com `HttpOnly`, `Secure` e `SameSite`.
- [ ] Tokens (JWT, links de reset) com expiração e assinatura verificada.

### Dados sensíveis

- [ ] Nenhum secret no código, em `NEXT_PUBLIC_` ou no histórico do Git.
- [ ] Chaves administrativas (`service_role`, chaves secretas de APIs) só no servidor.
- [ ] Respostas da API usam `select` explícito e não devolvem hash de senha, tokens ou dados de outros.
- [ ] Dados sensíveis trafegam só por HTTPS.

### Dependências

- [ ] Cada pacote novo foi conferido no registro (existe, é o oficial, tem histórico).
- [ ] Lockfile commitado e atualizado.
- [ ] `npm audit` ou OSV-Scanner sem vulnerabilidades altas pendentes.

### Configuração

- [ ] CORS com lista explícita de origens.
- [ ] Debug desligado e `NODE_ENV=production` em produção.
- [ ] Buckets de storage privados por padrão.
- [ ] Cabeçalhos de segurança configurados (por exemplo, CSP e `X-Content-Type-Options`).

### Erros e logs

- [ ] Erros para o cliente são genéricos; detalhes ficam no log do servidor.
- [ ] Logs não contêm senhas, tokens, chaves ou dados pessoais desnecessários.
- [ ] Falhas de autenticação e negações de acesso são registradas.
- [ ] Exceções não deixam o sistema em estado inconsistente ou "aberto" (falhe fechado).

## Para fixar

- [ ] Código gerado é código de terceiros: leia tudo antes do commit.
- [ ] Pergunte "quem pode chamar isto?" e "se eu trocar o id, o que acontece?".
- [ ] Use prompts específicos para revisão, mas confirme com SAST, SCA e testes.
- [ ] Confira cada dependência antes de instalar.
- [ ] Cada regra de segurança vira um teste automatizado.

## Para ir além

- [OWASP Code Review Guide](https://owasp.org/www-project-code-review-guide/)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)
- [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/)
- [OWASP Top 10 for LLM Applications (GenAI Security Project)](https://genai.owasp.org/)
- [Semgrep: documentação](https://semgrep.dev/docs/)
