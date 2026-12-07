---
title: Criptografia aplicada
description: Hash, criptografia, senhas, tokens, JWT e TLS, do ponto de vista de quem usa, não de quem implementa.
order: 5
---

Você não precisa saber implementar AES ou entender a matemática das curvas elípticas. Mas
precisa **não errar o uso**: guardar senha com SHA-256, gerar token com `Math.random()`,
aceitar JWT sem verificar o algoritmo. Esses erros de uso são a causa da maioria das
[falhas criptográficas](/fundamentos/owasp-top-10/a04-falhas-criptograficas) em aplicações
reais, e são fáceis de evitar quando você conhece as regras.

## Codificação, hash, criptografia e assinatura

Quatro coisas que são frequentemente confundidas:

| Operação | Reversível? | Precisa de chave? | Para que serve | Exemplos |
|---|---|---|---|---|
| **Codificação** (encoding) | Sim, por qualquer um | Não | Representar dados em outro formato. **Não é segurança.** | Base64, hex, URL encoding |
| **Hash** | Não | Não | Impressão digital de um dado; verificar integridade; guardar senhas (com algoritmo próprio) | SHA-256, argon2id, bcrypt |
| **Criptografia** (encryption) | Sim, com a chave | Sim | Confidencialidade: só quem tem a chave lê | AES-GCM, ChaCha20-Poly1305, RSA-OAEP |
| **Assinatura / MAC** | Não se aplica | Sim | Autenticidade e integridade: provar quem gerou e que não foi alterado | HMAC-SHA256, Ed25519, ECDSA, RSA-PSS |

> [!WARNING]
> Base64 não é criptografia. Um JWT, por exemplo, é Base64URL: qualquer pessoa decodifica o
> conteúdo dele em segundos.

## Armazenamento de senhas

Senhas **não** são criptografadas (se você consegue decifrar, o atacante que roubar a chave
também consegue). Elas passam por um **hash lento e com salt**.

### Por que não SHA-256 ou MD5

SHA-256 e MD5 são projetados para serem **rápidos**. Uma GPU comum calcula bilhões desses hashes
por segundo, o que torna viável testar dicionários enormes de senhas contra um banco vazado.
Algoritmos de senha são propositalmente **lentos e caros em memória**, e o custo é ajustável.

Ordem de preferência recomendada pela OWASP:

1. **argon2id**: o padrão moderno. A OWASP recomenda como configuração mínima 19 MiB de
   memória, 2 iterações e paralelismo 1.
2. **scrypt**: boa alternativa, disponível nativamente no Node (`crypto.scrypt`).
3. **bcrypt**: ainda aceitável em sistemas legados, com fator de custo 10 ou maior. Atenção:
   ele ignora tudo após 72 bytes da senha.

### Salt e pepper

- **Salt**: valor aleatório, único por usuário, guardado junto do hash. Faz com que duas
  senhas iguais gerem hashes diferentes e inviabiliza tabelas pré-calculadas. As bibliotecas
  modernas geram e embutem o salt automaticamente no hash.
- **Pepper**: segredo extra, igual para todos, guardado **fora do banco** (variável de
  ambiente, cofre de segredos). Se só o banco vazar, os hashes ficam inúteis sem o pepper.
  É uma camada opcional.

### Exemplo com argon2

```ts
import argon2 from "argon2";

export async function hashPassword(password: string) {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 19456, // KiB (19 MiB)
    timeCost: 2,
    parallelism: 1,
  });
  // Resultado: $argon2id$v=19$m=19456,t=2,p=1$<salt>$<hash>
}

export async function verifyPassword(hash: string, password: string) {
  return argon2.verify(hash, password); // comparação em tempo constante
}
```

```ts
// Vulnerável: rápido, sem salt, quebrável com dicionário
import { createHash } from "node:crypto";
const hash = createHash("sha256").update(password).digest("hex");
```

> [!TIP]
> Na maioria dos projetos, o melhor é nem escrever esse código: use uma solução de
> autenticação madura (Auth.js, Lucia, Clerk, Supabase Auth, etc.) que já faz isso direito.

## Simétrica vs. assimétrica

- **Simétrica**: a mesma chave cifra e decifra. Rápida. Exemplo: AES. Problema: as duas
  partes precisam compartilhar a chave de forma segura.
- **Assimétrica**: par de chaves. A **pública** cifra ou verifica assinaturas; a **privada**
  decifra ou assina. Mais lenta. Exemplos: RSA, curvas elípticas (ECDSA, Ed25519, X25519).

Na prática, os dois são combinados: o TLS usa criptografia assimétrica para autenticar o
servidor e combinar uma chave, e depois usa criptografia simétrica para os dados.

## Criptografia autenticada (AES-GCM)

Se você precisar cifrar dados no banco (por exemplo, um token de integração de terceiros),
use criptografia **autenticada** (AEAD): ela garante confidencialidade **e** detecta
alteração. AES-256-GCM é a escolha mais comum.

```ts
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const KEY = Buffer.from(process.env.DATA_KEY!, "base64"); // 32 bytes, fora do código

export function encrypt(plaintext: string) {
  const iv = randomBytes(12); // nonce NOVO a cada cifragem
  const cipher = createCipheriv("aes-256-gcm", KEY, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv, tag, ciphertext].map((b) => b.toString("base64")).join(".");
}

export function decrypt(payload: string) {
  const [iv, tag, ciphertext] = payload.split(".").map((p) => Buffer.from(p, "base64"));
  const decipher = createDecipheriv("aes-256-gcm", KEY, iv);
  decipher.setAuthTag(tag); // lança erro se o dado foi adulterado
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}
```

> [!CAUTION]
> **Nunca reutilize um nonce (IV) com a mesma chave no GCM.** Reutilizar permite recuperar o
> XOR dos textos claros e forjar mensagens. Gere 12 bytes aleatórios a cada cifragem, como
> acima. Também evite modos sem autenticação, como AES-ECB e AES-CBC sem MAC.

## Números aleatórios

`Math.random()` **não é seguro** para nada que um atacante possa querer adivinhar: tokens de
sessão, links de redefinição de senha, códigos de convite, IDs secretos. Ele é previsível.

```ts
import { randomBytes, randomUUID, randomInt } from "node:crypto";

const resetToken = randomBytes(32).toString("base64url"); // 256 bits
const id = randomUUID();                                   // UUID v4 seguro
const codigo = randomInt(0, 1_000_000).toString().padStart(6, "0"); // código de 6 dígitos
```

No navegador e em runtimes Edge, use `crypto.getRandomValues()` e `crypto.randomUUID()`.

## JWT

Um JSON Web Token tem três partes em Base64URL separadas por ponto:
`header.payload.signature`. O header diz o algoritmo, o payload traz as *claims* (`sub`,
`exp`, `iat`, `iss`, `aud`) e a assinatura prova que ninguém alterou as duas primeiras.

### Erros clássicos

- **`alg: none`**: algumas bibliotecas antigas aceitavam tokens sem assinatura se o header
  dissesse `"alg": "none"`.
- **Confusão HS/RS**: o servidor espera RS256 (verifica com chave pública). O atacante envia
  um token HS256 assinado usando a **chave pública como segredo HMAC**. Se a biblioteca
  escolhe o algoritmo pelo header do token, aceita a falsificação.
- **Achar que o JWT é secreto**: ele é só assinado, não cifrado. Não coloque dados sensíveis
  no payload (para cifrar existe o JWE, raramente necessário).
- **Sem expiração ou com expiração longa**: um token roubado vale até expirar.
- **Segredo HMAC fraco**: `"secret"` ou `"changeme"` são quebrados por força bruta offline.
- **Revogação**: JWT é *stateless*; não dá para "deslogar" um token já emitido sem uma lista
  de bloqueio ou consulta ao servidor. Use expiração curta (minutos) com refresh token
  rotativo, ou use sessões no servidor.
- **Armazenamento**: `localStorage` é legível por qualquer script, então um XSS rouba o
  token. Prefira cookie `HttpOnly`, `Secure`, `SameSite`.

### Validando com jose

Use uma biblioteca e **fixe o algoritmo**, o emissor e a audiência:

```ts
import { SignJWT, jwtVerify } from "jose";

const secret = new TextEncoder().encode(process.env.JWT_SECRET); // 32+ bytes aleatórios

export async function issueToken(userId: string) {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuer("crm.exemplo.com")
    .setAudience("crm-api")
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(secret);
}

export async function verifyToken(token: string) {
  const { payload } = await jwtVerify(token, secret, {
    algorithms: ["HS256"], // nunca deixe o token escolher
    issuer: "crm.exemplo.com",
    audience: "crm-api",
  });
  return payload.sub;
}
```

> [!NOTE]
> Para muitas aplicações web, uma **sessão no servidor** com um ID aleatório em cookie é mais
> simples e mais segura que JWT. Veja
> [Autenticação e autorização](/fundamentos/autenticacao-autorizacao#sessões-vs-tokens).

## TLS

O TLS (o "S" do HTTPS) garante três coisas na conexão entre cliente e servidor:

- **Confidencialidade**: ninguém no caminho lê os dados.
- **Integridade**: ninguém altera os dados sem ser detectado.
- **Autenticidade do servidor**: o certificado, assinado por uma autoridade certificadora
  (CA) em que o navegador confia, prova que você está falando com o domínio certo.

O que o TLS **não** garante: que o servidor é honesto, que a aplicação não tem bugs ou que os
dados estão protegidos depois de chegar ao servidor.

Pontos práticos:

- Use TLS 1.2 ou 1.3; certificados gratuitos e automáticos com Let's Encrypt (ou os da sua
  plataforma de hospedagem).
- Ative **HSTS** (`Strict-Transport-Security: max-age=63072000; includeSubDomains`) para o
  navegador nunca mais tentar HTTP naquele domínio.
- Não desative a verificação de certificado em chamadas de servidor
  (`NODE_TLS_REJECT_UNAUTHORIZED=0` ou `rejectUnauthorized: false`) "só para funcionar".

## Não invente sua própria criptografia

"Don't roll your own crypto" vale em dois níveis:

1. Não crie algoritmos próprios ("vou fazer um XOR com a chave e inverter a string").
2. Não monte protocolos com peças de baixo nível se existe uma solução pronta. Prefira APIs
   de alto nível (bibliotecas de senha, `jose`, libsodium, o TLS da plataforma) a combinar
   cifras, modos e MACs manualmente.

## Para fixar

- [ ] Sei a diferença entre codificação, hash, criptografia e assinatura.
- [ ] Senhas com argon2id (ou scrypt/bcrypt), nunca SHA-256/MD5.
- [ ] Dados cifrados com AES-GCM e nonce novo a cada cifragem.
- [ ] Tokens e segredos gerados com `crypto`, nunca com `Math.random()`.
- [ ] JWT validado por biblioteca com algoritmo, emissor, audiência e expiração fixados.
- [ ] HTTPS em tudo, HSTS ativo, verificação de certificado nunca desligada.

## Para ir além

- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [OWASP Cryptographic Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html)
- [OWASP JSON Web Token Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_for_Java_Cheat_Sheet.html)
- [OWASP HTTP Strict Transport Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Strict_Transport_Security_Cheat_Sheet.html)
- [PortSwigger: JWT attacks](https://portswigger.net/web-security/jwt)
- [Documentação do módulo crypto do Node.js](https://nodejs.org/api/crypto.html)
- [jose (panva/jose)](https://github.com/panva/jose)
