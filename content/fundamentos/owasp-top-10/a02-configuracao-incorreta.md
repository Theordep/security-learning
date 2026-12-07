---
title: "A02: Configuração incorreta"
short: "A02: Configuração incorreta"
description: Padrões inseguros, debug em produção, headers ausentes e serviços expostos, e como deixar o seguro como padrão.
order: 2
---

Configuração incorreta (security misconfiguration) acontece quando o código pode até estar certo,
mas o ambiente em volta dele não está: modo debug ligado em produção, credenciais padrão, bucket
público, headers de segurança ausentes, porta de banco aberta para a internet. Na edição 2025 ela
subiu para a segunda posição, em parte porque cada vez mais comportamento de segurança vive em
configuração (frameworks, nuvem, containers, serviços como Supabase e Firebase) e não em código.

## Como aparece na prática

- **Debug e stack traces em produção**: uma página de erro mostra a stack trace, caminhos do
  servidor, versões de bibliotecas e às vezes trechos de SQL. Isso dá ao atacante um mapa da
  aplicação.
- **Credenciais e contas padrão**: painel de admin com `admin/admin`, banco com a senha do
  `docker-compose.yml` de exemplo, Redis sem senha exposto na internet.
- **Armazenamento público**: bucket S3 (ou equivalente) com listagem pública, contendo backups ou
  documentos de clientes.
- **Regras de banco abertas em BaaS**: tabelas do Supabase sem Row Level Security habilitado ou
  regras do Firebase como `allow read, write: if true`. Como o cliente fala direto com o banco, a
  chave pública no front-end vira acesso total.
- **CORS `*` e métodos desnecessários**: a API aceita qualquer origem, ou expõe `PUT`/`DELETE` onde
  não precisava.
- **Headers de segurança ausentes**: sem `Content-Security-Policy`, `Strict-Transport-Security`,
  `X-Content-Type-Options`, proteção contra clickjacking.
- **Funcionalidades desnecessárias ligadas**: endpoints de exemplo, rotas de teste (`/api/debug`,
  `/api/seed`), listagem de diretórios, painéis de métricas sem autenticação.
- **Arquivos sensíveis servidos pelo servidor web**: `.env`, `.git/`, source maps com código e
  comentários internos.
- **XXE (XML External Entities)**: parsers de XML que resolvem entidades externas por padrão podem
  ler arquivos do servidor. Menos comum em stacks JS, mas ainda existe em bibliotecas e integrações.

> [!WARNING]
> Variáveis com prefixo `NEXT_PUBLIC_` no Next.js são embutidas no JavaScript enviado ao navegador.
> Nunca coloque segredos nelas. Qualquer pessoa pode ler o bundle.

## Código vulnerável e código corrigido

### Mensagens de erro que vazam detalhes (Express)

```ts
// VULNERÁVEL: devolve a mensagem e a stack trace para o cliente
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  res.status(500).json({ erro: err.message, stack: err.stack });
});
```

```ts
// CORRIGIDO: detalhe vai para o log, o cliente recebe algo genérico
import { randomUUID } from "node:crypto";

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  const id = randomUUID();
  logger.error({ id, err }, "erro não tratado");
  res.status(500).json({ erro: "Erro interno", id }); // id ajuda o suporte a achar o log
});
```

### Headers de segurança no Next.js

```ts
// next.config.ts
import type { NextConfig } from "next";

const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false, // remove o "X-Powered-By: Next.js"
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
```

A `Content-Security-Policy` merece atenção própria: com nonce, ela costuma ser configurada no
middleware do Next.js. Consulte a documentação do Next.js e o cheat sheet de CSP da OWASP.

Em Express, o pacote `helmet` aplica um conjunto razoável de headers com uma linha:
`app.use(helmet())`.

### Rotas de desenvolvimento esquecidas

```ts
// VULNERÁVEL: rota de seed acessível em produção
export async function POST() {
  await seedDatabase();
  return Response.json({ ok: true });
}
```

```ts
// CORRIGIDO: a rota não existe fora do ambiente de desenvolvimento
export async function POST() {
  if (process.env.NODE_ENV !== "development") {
    return new Response("Não encontrado", { status: 404 });
  }
  await seedDatabase();
  return Response.json({ ok: true });
}
```

Melhor ainda: rode seeds como script (`prisma db seed`) e não como rota HTTP.

### Validação das variáveis de ambiente na inicialização

```ts
// lib/env.ts: falha cedo se a configuração estiver errada
import { z } from "zod";

export const env = z
  .object({
    DATABASE_URL: z.string().url(),
    SESSION_SECRET: z.string().min(32),
    NODE_ENV: z.enum(["development", "test", "production"]),
  })
  .parse(process.env);
```

## Como detectar e testar

**Manualmente:**

- Provoque erros (IDs inválidos, JSON malformado, tipos errados) e veja o que a resposta revela.
- Acesse caminhos comuns: `/.env`, `/.git/config`, `/api/debug`, `/admin`, arquivos `.map`.
- Confira os headers de resposta no DevTools ou com `curl -I https://seu-site`.
- Verifique se o banco, o Redis e painéis internos respondem a partir da internet.
- Em Supabase, confira se todas as tabelas expostas têm RLS habilitado; em Firebase, revise as
  regras de segurança.

**Ferramentas:**

- **OWASP ZAP** e **Nuclei** apontam headers ausentes, arquivos expostos e páginas de debug
  ([DAST](/ferramentas/dast)).
- **Trivy**, **Checkov** e **Hadolint** verificam Dockerfiles, Terraform e Kubernetes
  ([IaC e containers](/ferramentas/iac-e-containers)).
- **Gitleaks** encontra segredos que foram parar no repositório ([secrets](/ferramentas/secrets)).
- Ferramentas de postura de nuvem dos próprios provedores apontam buckets públicos e portas
  abertas.

## Como prevenir

- Tenha um processo de configuração **repetível** (infraestrutura como código, Dockerfiles,
  `next.config` versionado), igual em todos os ambientes, mudando apenas os segredos.
- Desligue debug e stack traces em produção; mostre erros genéricos ao cliente.
- Troque todas as credenciais padrão; não reutilize senhas de exemplo.
- Remova rotas, páginas, dependências e serviços que não são usados.
- Configure headers de segurança (CSP, HSTS, `nosniff`, proteção contra framing).
- Restrinja CORS a origens conhecidas.
- Não exponha banco, cache e painéis internos à internet; use rede privada e firewall.
- Em BaaS, habilite RLS ou regras restritivas em todas as tabelas e coleções.
- Nunca coloque segredos em variáveis públicas do front-end.
- Valide a configuração na inicialização e falhe se algo obrigatório estiver faltando.
- Rode scanners de IaC e de containers no CI.

## CWEs relacionadas

| CWE | Nome |
|---|---|
| [CWE-16](https://cwe.mitre.org/data/definitions/16.html) | Configuration (categoria) |
| [CWE-489](https://cwe.mitre.org/data/definitions/489.html) | Active Debug Code |
| [CWE-209](https://cwe.mitre.org/data/definitions/209.html) | Generation of Error Message Containing Sensitive Information |
| [CWE-611](https://cwe.mitre.org/data/definitions/611.html) | Improper Restriction of XML External Entity Reference (XXE) |
| [CWE-1004](https://cwe.mitre.org/data/definitions/1004.html) | Sensitive Cookie Without 'HttpOnly' Flag |
| [CWE-798](https://cwe.mitre.org/data/definitions/798.html) | Use of Hard-coded Credentials |

> [!NOTE]
> O mapeamento exato de CWEs para cada categoria é definido pela OWASP e algumas CWEs aparecem em
> mais de uma categoria entre edições. Confira a lista oficial na página da categoria.

## Para fixar

- [ ] Minha aplicação não mostra stack traces nem mensagens internas em produção.
- [ ] Sei quais headers de segurança configurar e onde fazer isso no Next.js.
- [ ] Não tenho segredos em variáveis `NEXT_PUBLIC_`.
- [ ] Não existem rotas de debug ou seed acessíveis em produção.
- [ ] Sei verificar RLS no Supabase ou regras no Firebase, se usar esses serviços.

## Para ir além

- [OWASP Top 10:2025 A02 Security Misconfiguration](https://owasp.org/Top10/2025/A02_2025-Security_Misconfiguration/)
- [OWASP HTTP Headers Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html)
- [OWASP Content Security Policy Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html)
- [OWASP Error Handling Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html)
- [OWASP Docker Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html)
- PortSwigger Academy: [Information disclosure](https://portswigger.net/web-security/information-disclosure),
  [Clickjacking](https://portswigger.net/web-security/clickjacking) e
  [XXE](https://portswigger.net/web-security/xxe)
