---
title: "A07: Falhas de autenticação"
short: "A07: Autenticação"
description: Brute force, credential stuffing, senhas fracas, sessões e tokens mal gerenciados, e como fazer login do jeito certo.
order: 7
---

Autenticação é o processo de confirmar **quem** é o usuário. Ela falha quando um atacante consegue
se passar por outra pessoa: adivinhando ou reutilizando senhas, roubando ou fixando sessões,
explorando fluxos de recuperação de conta ou tokens mal validados. Em 2021 a categoria se chamava
"Identification and Authentication Failures"; em 2025 o nome ficou mais curto, mas o tema é o mesmo.
Na maioria dos projetos, a melhor decisão é **não implementar autenticação do zero**: use uma
biblioteca ou um provedor consolidado e configure-o bem.

> [!NOTE]
> Sessões, cookies, OAuth2/OIDC, CSRF e a diferença entre autenticação e autorização estão
> detalhados em [autenticação e autorização](/fundamentos/autenticacao-autorizacao).

## Como aparece na prática

- **Credential stuffing**: o atacante pega listas de e-mail e senha vazadas de outros sites e testa
  em massa no seu login. Funciona porque muita gente reutiliza senhas.
- **Brute force** e **password spraying**: tentar muitas senhas em uma conta, ou poucas senhas
  comuns (`Senha@123`) em muitas contas, para não disparar bloqueio por conta.
- **Senhas fracas permitidas**: sem verificação de tamanho mínimo nem de senhas conhecidamente
  vazadas.
- **Enumeração de usuários**: "e-mail não cadastrado" versus "senha incorreta", ou tempos de
  resposta diferentes, revelam quais e-mails têm conta.
- **Sessões mal gerenciadas**: ID de sessão na URL, sessão que não expira, logout que não invalida
  a sessão no servidor, ID de sessão não renovado após o login (session fixation).
- **Cookies sem proteção**: sem `HttpOnly`, `Secure` e `SameSite`.
- **Tokens mal validados**: JWT aceito sem verificar assinatura ou expiração (veja
  [A04](/fundamentos/owasp-top-10/a04-falhas-criptograficas)).
- **Recuperação de conta fraca**: token de redefinição previsível, sem expiração ou reutilizável.
- **Ausência de MFA** em contas sensíveis (admin, financeiro).

## Código vulnerável e código corrigido

### Login que enumera usuários e não limita tentativas

```ts
// VULNERÁVEL
app.post("/login", async (req, res) => {
  const user = await prisma.user.findUnique({ where: { email: req.body.email } });
  if (!user) return res.status(404).json({ erro: "E-mail não cadastrado" });
  if (!(await argon2.verify(user.senhaHash, req.body.senha))) {
    return res.status(401).json({ erro: "Senha incorreta" });
  }
  res.cookie("sid", await criarSessao(user.id));
  res.json({ ok: true });
});
```

```ts
// CORRIGIDO
import rateLimit from "express-rate-limit";
import { z } from "zod";

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 }); // por IP
const Login = z.object({ email: z.string().email(), senha: z.string().min(1).max(200) });
// Hash fixo para gastar o mesmo tempo quando o usuário não existe
const HASH_FALSO = await argon2.hash("senha-que-nao-existe");

app.post("/login", loginLimiter, async (req, res) => {
  const { email, senha } = Login.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await argon2.verify(user?.senhaHash ?? HASH_FALSO, senha);

  if (!user || !ok) {
    await registrarFalhaLogin(email, req.ip); // alimenta bloqueio por conta e alertas (A09)
    return res.status(401).json({ erro: "E-mail ou senha inválidos" });
  }

  const sid = await criarSessao(user.id); // sempre um ID novo após o login
  res.cookie("sid", sid, {
    httpOnly: true,   // JavaScript não lê o cookie
    secure: true,     // só via HTTPS
    sameSite: "lax",  // reduz CSRF
    maxAge: 8 * 60 * 60 * 1000,
  });
  res.json({ ok: true });
});
```

> [!TIP]
> Rate limiting só por IP não para ataques distribuídos. Combine limite por IP, limite por conta
> (com atraso progressivo em vez de bloqueio permanente, para não permitir que o atacante tranque
> contas de propósito) e, se fizer sentido, CAPTCHA após algumas falhas.

### Logout que não encerra a sessão

```ts
// VULNERÁVEL: só apaga o cookie no navegador; a sessão continua válida no servidor
app.post("/logout", (_req, res) => {
  res.clearCookie("sid");
  res.sendStatus(204);
});
```

```ts
// CORRIGIDO: invalida no servidor também
app.post("/logout", async (req, res) => {
  await prisma.sessao.delete({ where: { id: req.cookies.sid } }).catch(() => {});
  res.clearCookie("sid");
  res.sendStatus(204);
});
```

### Política de senhas

```ts
const Senha = z
  .string()
  .min(8)   // mínimo absoluto; com senha como único fator, prefira 15 ou mais (veja a nota abaixo)
  .max(128) // aceite senhas longas e frases-senha
  .refine(async (s) => !(await senhaVazada(s)), "Esta senha apareceu em vazamentos conhecidos");
```

Verificar senhas contra listas de vazamentos (por exemplo, a API do Have I Been Pwned com
k-anonymity) é mais útil do que exigir "uma maiúscula, um número e um símbolo".

> [!NOTE]
> O tamanho mínimo recomendado muda com o tempo. A revisão 4 do NIST SP 800-63B (2025) pede pelo
> menos 15 caracteres quando a senha é o único fator e 8 quando há MFA. Confira a versão atual do
> NIST e do Authentication Cheat Sheet da OWASP antes de definir a sua política.

## Usando bibliotecas e provedores

Em Next.js, bibliotecas como Auth.js (NextAuth) e provedores gerenciados cuidam de boa parte dos
detalhes (cookies, CSRF, OAuth). Mesmo assim, você continua responsável por:

- verificar a sessão **em cada** route handler, server action e página protegida (o middleware
  sozinho não deve ser a única barreira);
- configurar o segredo da sessão com valor forte e fora do repositório;
- limitar tentativas de login e de verificação de códigos;
- oferecer MFA, pelo menos para contas administrativas.

## Como detectar e testar

- Tente logar com e-mail inexistente e com senha errada: as mensagens, os status e os tempos são
  iguais?
- Envie dezenas de tentativas seguidas (no seu ambiente) e veja se algo limita.
- Depois do logout, reenvie uma requisição antiga com o cookie anterior: ela ainda funciona?
- Confira as flags dos cookies no DevTools (aba Application).
- Teste o fluxo de recuperação: o token expira? Pode ser usado duas vezes? Funciona após trocar a
  senha?
- Ferramentas: Burp Intruder (ou ZAP Fuzzer) para tentativas em massa no laboratório, extensão JWT
  Editor para tokens ([DAST](/ferramentas/dast), [testes de API](/ferramentas/testes-de-api)).

## Como prevenir

- Prefira bibliotecas e provedores de autenticação consolidados.
- Ofereça e incentive MFA; exija para administradores.
- Limite tentativas por IP e por conta; registre e alerte sobre falhas em massa.
- Use mensagens genéricas e tempo de resposta uniforme no login e na recuperação de conta.
- Exija um tamanho mínimo de senha adequado (veja a nota sobre o NIST), aceite senhas longas e bloqueie senhas vazadas.
- Guarde senhas com Argon2id ou bcrypt.
- Gere um novo ID de sessão após o login; invalide sessões no logout e após trocar a senha.
- Use cookies `HttpOnly`, `Secure` e `SameSite`; nunca coloque IDs de sessão na URL.
- Tokens de recuperação: aleatórios, de uso único, com expiração curta e guardados como hash.
- Não use credenciais padrão em nenhum ambiente.

## CWEs relacionadas

| CWE | Nome |
|---|---|
| [CWE-287](https://cwe.mitre.org/data/definitions/287.html) | Improper Authentication |
| [CWE-307](https://cwe.mitre.org/data/definitions/307.html) | Improper Restriction of Excessive Authentication Attempts |
| [CWE-521](https://cwe.mitre.org/data/definitions/521.html) | Weak Password Requirements |
| [CWE-384](https://cwe.mitre.org/data/definitions/384.html) | Session Fixation |
| [CWE-613](https://cwe.mitre.org/data/definitions/613.html) | Insufficient Session Expiration |
| [CWE-204](https://cwe.mitre.org/data/definitions/204.html) | Observable Response Discrepancy (enumeração de usuários) |

## Para fixar

- [ ] Sei a diferença entre brute force, password spraying e credential stuffing.
- [ ] Meu login responde igual para e-mail inexistente e senha errada.
- [ ] Meu login tem limite de tentativas.
- [ ] Meus cookies de sessão são `HttpOnly`, `Secure` e `SameSite`.
- [ ] O logout invalida a sessão no servidor.
- [ ] Verifico a sessão em cada route handler e server action, não só no middleware.

## Para ir além

- [OWASP Top 10:2025 A07 Authentication Failures](https://owasp.org/Top10/2025/A07_2025-Authentication_Failures/)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [OWASP Forgot Password Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html)
- [OWASP Multifactor Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html)
- [OWASP Credential Stuffing Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Credential_Stuffing_Prevention_Cheat_Sheet.html)
- PortSwigger Academy: [Authentication](https://portswigger.net/web-security/authentication),
  [JWT attacks](https://portswigger.net/web-security/jwt) e
  [OAuth](https://portswigger.net/web-security/oauth)
