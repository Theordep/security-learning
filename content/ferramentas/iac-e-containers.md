---
title: IaC e containers
description: Configurações inseguras em Dockerfiles, imagens, Terraform e Kubernetes, e como Trivy, Checkov e Hadolint as encontram.
order: 6
---

Hoje a infraestrutura também é código: Dockerfiles descrevem como a aplicação é empacotada, Terraform descreve servidores, bancos e buckets, e manifestos do Kubernetes descrevem como tudo roda. Isso é ótimo para segurança, porque significa que uma **configuração insegura pode ser encontrada lendo arquivos**, antes de existir em produção. Configuração incorreta é uma das categorias do [OWASP Top 10](/fundamentos/owasp-top-10/a02-configuracao-incorreta), e esta página mostra os erros mais comuns e as ferramentas que os detectam.

## Erros de configuração mais comuns

| Erro | Onde | Por que é perigoso |
|---|---|---|
| Container rodando como **root** | Dockerfile, Kubernetes | Se a aplicação for comprometida, o atacante é root dentro do container, o que facilita escapar dele ou alterar arquivos |
| Tag **`latest`** ou sem versão | Dockerfile, manifestos | A imagem muda sem você saber. Builds não são reprodutíveis e uma versão vulnerável ou maliciosa pode entrar silenciosamente |
| **Secrets em camadas** da imagem | Dockerfile | `COPY .env`, `ARG TOKEN`, `ENV SENHA=` ficam gravados nas camadas, visíveis para quem tiver a imagem |
| **Portas expostas** desnecessariamente | Dockerfile, Compose, security groups | Banco de dados ou painel de admin acessível de fora |
| **Buckets públicos** | Terraform (S3, GCS, Azure Blob) | Arquivos de usuários, backups e logs legíveis por qualquer pessoa |
| **Security groups abertos** (`0.0.0.0/0`) | Terraform | SSH, banco ou Redis aceitando conexões da internet inteira |
| **Pods privilegiados** | Kubernetes | `privileged: true` dá ao container acesso quase total ao nó |
| Imagens base **grandes e desatualizadas** | Dockerfile | Mais pacotes significam mais CVEs e mais ferramentas à disposição de um atacante |

## Trivy

O Trivy, da Aqua Security, é um scanner open source que cobre vários alvos com uma só ferramenta. Ele tem três modos principais:

```bash
# 1. Imagem: CVEs nos pacotes do sistema operacional e nas dependências da aplicação
trivy image minha-app:1.4.0

# 2. Sistema de arquivos: lockfiles, secrets e misconfigs no diretório do projeto
trivy fs .

# 3. Configuração: misconfigs em Dockerfile, Terraform, Kubernetes, Helm, CloudFormation
trivy config .
```

Opções úteis para CI:

```bash
trivy image --severity HIGH,CRITICAL --exit-code 1 minha-app:1.4.0
trivy image --ignore-unfixed minha-app:1.4.0   # oculta CVEs sem correção disponível
```

> [!TIP]
> `--ignore-unfixed` reduz o ruído: CVEs sem versão corrigida não são acionáveis com uma simples atualização. Mas não esqueça delas: reavalie periodicamente, ou troque a imagem base por uma menor.

A saída de `trivy image` lista, para cada pacote vulnerável: nome, CVE, severidade, versão instalada, versão corrigida e título. Quando a correção está na imagem base (por exemplo, `openssl` do Alpine), a solução geralmente é atualizar a tag da imagem base e refazer o build.

## Hadolint

O Hadolint é um linter de Dockerfile. Ele analisa as instruções e aplica regras de boas práticas, muitas delas de segurança. Também verifica os comandos shell dentro de `RUN` usando o ShellCheck.

```bash
docker run --rm -i hadolint/hadolint < Dockerfile
```

### Dockerfile ruim

```dockerfile
FROM node:latest
WORKDIR /app
COPY . .
RUN npm install
RUN npm run build
ENV DATABASE_URL=postgres://admin:senha@db:5432/app
EXPOSE 3000 5432
CMD npm start
```

Problemas:

- `node:latest`: versão imprevisível (o Hadolint aponta com a regra DL3007).
- `COPY . .` sem `.dockerignore`: copia `.env`, `.git` e `node_modules` locais para a imagem.
- `npm install` em vez de `npm ci`: não respeita estritamente o lockfile.
- Secret em `ENV`: fica gravado na imagem.
- Imagem final contém código-fonte, dependências de desenvolvimento e ferramentas de build.
- `EXPOSE 5432` sem necessidade.
- Sem `USER`: roda como root (o Hadolint aponta DL3002 quando o último `USER` é root).
- `CMD` em forma shell em vez de JSON (DL3025): sinais como `SIGTERM` não chegam corretamente ao processo.

### Dockerfile bom para Next.js

Usando *multi-stage build* e a saída `standalone` do Next.js (`output: "standalone"` no `next.config`):

```dockerfile
# Fixe a versão (idealmente também o digest: node:22-alpine@sha256:...)
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 nextjs
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
USER nextjs
EXPOSE 3000
ENV PORT=3000 HOSTNAME=0.0.0.0
CMD ["node", "server.js"]
```

E um `.dockerignore`:

```
.git
.env*
node_modules
.next
*.pem
```

O que mudou:

- **Versão fixa** da imagem base.
- **Multi-stage**: a imagem final contém só o servidor compilado, sem código-fonte, sem dependências de desenvolvimento e sem cache de build.
- **Usuário não-root** (`nextjs`, UID 1001).
- **Nenhum secret no build**: `DATABASE_URL` e afins são injetados em tempo de execução pela plataforma (variáveis de ambiente ou gerenciador de secrets). Se o build realmente precisar de um secret, use `RUN --mount=type=secret` do BuildKit, que não grava o valor na camada.
- **`CMD` em formato JSON**.

> [!WARNING]
> Apagar um arquivo em uma instrução posterior (`RUN rm .env`) **não** o remove da imagem: ele continua na camada anterior. Por isso o `.dockerignore` e o multi-stage são essenciais.

## Checkov

O Checkov, da Prisma Cloud (Palo Alto Networks), é um scanner open source de IaC com centenas de políticas para Terraform, CloudFormation, Kubernetes, Helm, Dockerfile e pipelines de CI.

```bash
pip install checkov
checkov -d .            # diretório
checkov -f main.tf      # arquivo
```

### Exemplo de achado em Terraform

```
resource "aws_security_group" "web" {
  name = "web"

  ingress {
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"] # SSH aberto para a internet inteira
  }
}
```

Saída (resumida):

```
Check: CKV_AWS_24: "Ensure no security groups allow ingress from 0.0.0.0:0 to port 22"
	FAILED for resource: aws_security_group.web
	File: /main.tf:1-11
```

A correção é restringir `cidr_blocks` ao IP da sua VPN ou bastion, ou eliminar o SSH e usar um acesso gerenciado pelo provedor de nuvem. Se uma regra não se aplica a um recurso, o Checkov aceita uma supressão com comentário no próprio recurso (`# checkov:skip=CKV_AWS_24: motivo`). Sempre escreva o motivo.

## Kubernetes: o básico de securityContext

Se você publicar a aplicação em Kubernetes, o `securityContext` define com quais privilégios o container roda. Uma configuração restritiva para uma aplicação Next.js:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 2
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      automountServiceAccountToken: false
      securityContext:
        runAsNonRoot: true
        runAsUser: 1001
        seccompProfile:
          type: RuntimeDefault
      containers:
        - name: web
          image: registry.exemplo.com/web:1.4.0
          ports:
            - containerPort: 3000
          securityContext:
            allowPrivilegeEscalation: false
            privileged: false
            readOnlyRootFilesystem: true
            capabilities:
              drop: ["ALL"]
          resources:
            limits:
              memory: "512Mi"
              cpu: "500m"
```

- **`runAsNonRoot`**: o Kubernetes recusa iniciar o container se ele tentar rodar como root.
- **`allowPrivilegeEscalation: false`** e **`capabilities.drop: ["ALL"]`**: remove privilégios extras do Linux.
- **`readOnlyRootFilesystem`**: o atacante não consegue gravar arquivos no container. Se a aplicação precisar de um diretório gravável (cache do Next.js, por exemplo), monte um volume `emptyDir` só para ele.
- **`automountServiceAccountToken: false`**: a maioria das aplicações não precisa falar com a API do Kubernetes; sem o token, um atacante dentro do pod também não consegue.
- **`resources.limits`**: limita o impacto de consumo excessivo de memória e CPU.

> [!NOTE]
> O Kubernetes define os **Pod Security Standards** (níveis `privileged`, `baseline` e `restricted`), que podem ser aplicados por namespace. O exemplo acima segue a linha do nível `restricted`. Trivy (`trivy config`) e Checkov verificam esses campos nos manifestos.

## Para fixar

- [ ] Sei listar os erros mais comuns: root, `latest`, secrets em camadas, portas e buckets expostos, security groups abertos, pods privilegiados.
- [ ] Consigo rodar `trivy image`, `trivy fs` e `trivy config` e ler a saída.
- [ ] Sei escrever um Dockerfile multi-stage, com versão fixa, usuário não-root e `.dockerignore`.
- [ ] Sei que apagar um arquivo em uma camada posterior não o remove da imagem.
- [ ] Consigo interpretar um achado do Checkov em Terraform.
- [ ] Conheço os campos principais do `securityContext` no Kubernetes.

## Para ir além

- [Trivy: documentação](https://trivy.dev/)
- [Hadolint](https://github.com/hadolint/hadolint)
- [Checkov: documentação](https://www.checkov.io/)
- [Next.js: exemplo oficial com Docker](https://github.com/vercel/next.js/tree/canary/examples/with-docker)
- [Docker: boas práticas de build](https://docs.docker.com/build/building/best-practices/)
- [Kubernetes: Pod Security Standards](https://kubernetes.io/docs/concepts/security/pod-security-standards/)
- [OWASP Docker Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html)
- [OWASP Kubernetes Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Kubernetes_Security_Cheat_Sheet.html)
