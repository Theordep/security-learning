---
title: "A04: Falhas criptográficas"
short: "A04: Falhas criptográficas"
description: Dados sensíveis expostos por falta de criptografia, algoritmos fracos, senhas mal armazenadas e chaves mal gerenciadas.
order: 4
---

Falhas criptográficas acontecem quando dados que deveriam estar protegidos ficam expostos: trafegam
sem TLS, são guardados em texto puro, usam algoritmos quebrados ou dependem de chaves que vazaram.
Você não precisa saber implementar criptografia (e não deve tentar), mas precisa saber **escolher e
usar** as ferramentas certas. Quase todas as falhas desta categoria são erros de uso, não de
matemática.

> [!NOTE]
> Esta página foca nos erros. Para entender os conceitos (hash, HMAC, criptografia simétrica e
> assimétrica, TLS, JWT), leia [criptografia aplicada](/fundamentos/criptografia-aplicada).

## Como aparece na prática

- **Senhas guardadas com hash rápido**: `md5(senha)` ou `sha256(senha)` sem salt. Se o banco vazar,
  GPUs testam bilhões de tentativas por segundo e a maioria das senhas cai em pouco tempo.
- **Dados sensíveis em texto puro**: CPF, documentos, tokens de integração de terceiros guardados
  sem criptografia, e expostos em backups ou dumps.
- **Tráfego sem TLS** ou com TLS mal configurado: HTTP em vez de HTTPS, ausência de HSTS, conexão
  com o banco sem TLS atravessando a internet.
- **Aleatoriedade fraca**: token de redefinição de senha gerado com `Math.random()`, que não é
  criptograficamente seguro e pode ser previsível.
- **Chaves no código**: segredo do JWT ou chave de criptografia commitados no repositório, ou com
  valor fraco como `"secret"`.
- **Algoritmos ou modos inseguros**: DES, RC4, AES em modo ECB, IV fixo ou reutilizado.
- **JWT mal validado**: aceitar `alg: none`, não verificar a assinatura (usar `decode` em vez de
  `verify`), segredo HMAC fraco que pode ser quebrado offline.
- **Comparação de segredos com `===`**: em alguns cenários, a diferença de tempo de resposta vaza
  informação (timing attack).

## Código vulnerável e código corrigido

### Armazenamento de senhas

```ts
// VULNERÁVEL: hash rápido e sem salt
import { createHash } from "node:crypto";
const senhaHash = createHash("sha256").update(senha).digest("hex");
```

```ts
// CORRIGIDO: Argon2id, feito para senhas (lento, com salt embutido)
import argon2 from "argon2";

const senhaHash = await argon2.hash(senha, { type: argon2.argon2id });
// No login:
const ok = await argon2.verify(senhaHash, senhaDigitada);
```

O `bcrypt` também é uma escolha aceitável. Os parâmetros recomendados (custo, memória) mudam com o
tempo; consulte o Password Storage Cheat Sheet da OWASP.

### Tokens aleatórios

```ts
// VULNERÁVEL: Math.random não é criptograficamente seguro
const token = Math.random().toString(36).slice(2);
```

```ts
// CORRIGIDO
import { randomBytes } from "node:crypto";
const token = randomBytes(32).toString("base64url");
// Guarde no banco apenas o hash do token, como se fosse uma senha de uso único
```

### Criptografia de um campo sensível

```ts
// VULNERÁVEL: ECB não usa IV e revela padrões; chave fixa no código
const cipher = createCipheriv("aes-256-ecb", Buffer.from("minha-chave-de-32-bytes-12345678"), null);
```

```ts
// CORRIGIDO: AES-256-GCM, IV aleatório por mensagem, chave vinda de fora do código
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const KEY = Buffer.from(process.env.DATA_KEY!, "base64"); // 32 bytes, guardada em um gerenciador de segredos

export function cifrar(texto: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", KEY, iv);
  const dados = Buffer.concat([cipher.update(texto, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, dados]).toString("base64");
}

export function decifrar(payload: string): string {
  const buf = Buffer.from(payload, "base64");
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const dados = buf.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", KEY, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(dados), decipher.final()]).toString("utf8");
}
```

> [!TIP]
> Antes de cifrar um campo por conta própria, verifique se o seu banco ou provedor de nuvem já
> oferece criptografia gerenciada, ou se você pode simplesmente **não guardar** o dado.

### JWT

```ts
import jwt from "jsonwebtoken";

// VULNERÁVEL: decode não verifica assinatura nenhuma
const payload = jwt.decode(token);

// CORRIGIDO: verifica assinatura e fixa o algoritmo esperado
const payload = jwt.verify(token, process.env.JWT_SECRET!, { algorithms: ["HS256"] });
```

### Comparação de segredos

```ts
import { timingSafeEqual } from "node:crypto";

function iguais(a: string, b: string) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}
```

## Como detectar e testar

- **Revise o que é sensível**: liste os dados (senhas, documentos, dados de saúde, tokens) e
  verifique como cada um é transmitido e armazenado. Isso faz parte da
  [modelagem de ameaças](/fundamentos/threat-modeling).
- **SAST**: Semgrep e CodeQL têm regras para `createHash("md5")`, `Math.random` em contexto de
  segurança, modos ECB, `jwt.decode` e segredos fixos ([SAST](/ferramentas/sast)).
- **Secrets**: Gitleaks encontra chaves commitadas ([secrets](/ferramentas/secrets)).
- **TLS**: ferramentas como o SSL Labs (para sites públicos) e o `testssl.sh` avaliam versões de
  protocolo, cifras e certificados.
- **JWT**: no Burp, a extensão JWT Editor permite alterar o algoritmo e o payload para testar se o
  servidor valida corretamente.

## Como prevenir

- Classifique os dados e não guarde o que não precisa (o dado mais seguro é o que você não tem).
- Use HTTPS em tudo, com HSTS; use TLS também na conexão com banco e serviços internos.
- Guarde senhas com Argon2id, scrypt ou bcrypt; nunca com MD5, SHA-1 ou SHA-256 puro.
- Gere tokens e IDs secretos com `crypto.randomBytes` ou `crypto.randomUUID`.
- Use algoritmos modernos com autenticação (AES-GCM, ChaCha20-Poly1305) por meio de bibliotecas
  conhecidas; nunca invente o seu algoritmo.
- Mantenha chaves fora do código, em variáveis de ambiente ou gerenciador de segredos, com rotação.
- Valide JWT com `verify`, algoritmo fixo e segredo forte; verifique `exp`, `iss` e `aud`.
- Desative cache de respostas com dados sensíveis (`Cache-Control: no-store`).

## CWEs relacionadas

| CWE | Nome |
|---|---|
| [CWE-327](https://cwe.mitre.org/data/definitions/327.html) | Use of a Broken or Risky Cryptographic Algorithm |
| [CWE-328](https://cwe.mitre.org/data/definitions/328.html) | Use of Weak Hash |
| [CWE-916](https://cwe.mitre.org/data/definitions/916.html) | Use of Password Hash With Insufficient Computational Effort |
| [CWE-319](https://cwe.mitre.org/data/definitions/319.html) | Cleartext Transmission of Sensitive Information |
| [CWE-338](https://cwe.mitre.org/data/definitions/338.html) | Use of Cryptographically Weak PRNG |
| [CWE-321](https://cwe.mitre.org/data/definitions/321.html) | Use of Hard-coded Cryptographic Key |

## Para fixar

- [ ] Sei por que SHA-256 puro não serve para senhas e o que usar no lugar.
- [ ] Nunca uso `Math.random()` para tokens, códigos ou IDs secretos.
- [ ] Sei a diferença entre `jwt.decode` e `jwt.verify`.
- [ ] Minhas chaves e segredos estão fora do repositório.
- [ ] Sei listar quais dados sensíveis minha aplicação guarda e como cada um é protegido.

## Para ir além

- [OWASP Top 10:2025 A04 Cryptographic Failures](https://owasp.org/Top10/2025/A04_2025-Cryptographic_Failures/)
- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [OWASP Cryptographic Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html)
- [OWASP Transport Layer Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html)
- [OWASP JSON Web Token Cheat Sheet (exemplos em Java, conceitos gerais)](https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_for_Java_Cheat_Sheet.html)
- PortSwigger Academy: [JWT attacks](https://portswigger.net/web-security/jwt)
