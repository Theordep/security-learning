---
title: A mentalidade de segurança
description: Pensar como atacante, desconfiar de toda entrada e aplicar os princípios que evitam a maioria das falhas, sempre dentro da lei.
order: 2
---

Quem desenvolve pensa em como fazer o sistema **funcionar**. Quem ataca pensa em como fazer o
sistema fazer **algo que não deveria**. A mentalidade de segurança é treinar a segunda forma de
pensar sem abandonar a primeira. Ela importa mais do que qualquer ferramenta: ferramentas acham
padrões conhecidos, mas só você sabe que "este endpoint não deveria devolver o pedido de outro
cliente".

## Aprenda atacando e quebrando

A forma mais rápida de aprender segurança é explorar falhas de verdade em ambientes feitos para isso.
Ler que "SQL injection permite extrair dados" é uma coisa; extrair a tabela de usuários de um
laboratório com um `' UNION SELECT` que você mesmo montou é outra. Depois que você quebra algo com
as próprias mãos, passa a enxergar o mesmo padrão no seu código.

Por isso este guia sempre aponta um laboratório junto com a teoria. Veja as opções em
[laboratórios](/pratica/laboratorios) e [CTFs e trilhas](/pratica/ctfs-e-trilhas).

## Pense como um atacante

Diante de qualquer funcionalidade, faça três perguntas:

1. **Quem pode atacar?** Um visitante anônimo, um usuário logado comum, um usuário de outra empresa
   (em sistemas multi-tenant), um funcionário, um serviço interno comprometido, uma dependência
   maliciosa.
2. **O que ele quer?** Ler dados de outras pessoas, alterar dados (preço, saldo, permissões), se
   passar por outro usuário, derrubar o serviço, usar o seu servidor para atacar terceiros.
3. **Por onde ele entra?** Cada parâmetro de URL, campo de formulário, header, cookie, corpo JSON,
   upload de arquivo, webhook, fila de mensagens e variável de ambiente é uma porta.

Exemplo: uma rota `GET /api/pedidos/[id]`. O atacante é um cliente logado; ele quer ver pedidos de
outros clientes; ele entra trocando o `id` na URL. Se a rota não verifica o dono do pedido, você
tem um [IDOR](/fundamentos/owasp-top-10/a01-controle-de-acesso-quebrado). Essas três perguntas são
a base da [modelagem de ameaças](/fundamentos/threat-modeling).

> [!TIP]
> Ao revisar um endpoint, troque a pergunta "isto funciona?" por "o que acontece se eu mandar algo
> diferente do que o front-end manda?".

## Fronteiras de confiança

Uma **fronteira de confiança** (trust boundary) é qualquer ponto em que dados passam de um lugar
menos confiável para um mais confiável. Exemplos no seu stack:

- do navegador para o route handler ou server action do Next.js;
- da sua API para o banco de dados (via Prisma);
- de um serviço externo (webhook de pagamento, API de terceiros) para o seu backend;
- de um pacote do npm para dentro do seu processo.

Tudo o que cruza uma fronteira precisa ser verificado do lado mais confiável. O front-end está do
lado de **fora** da fronteira: ele roda na máquina do usuário, que pode alterá-lo à vontade.

> [!WARNING]
> Server actions do Next.js parecem funções comuns chamadas pelo componente, mas na prática são
> endpoints HTTP públicos. Qualquer pessoa pode chamá-las com os argumentos que quiser. Valide e
> autorize dentro delas, sempre.

## Nunca confie na entrada

Toda entrada é controlada pelo atacante até que se prove o contrário. Isso inclui coisas que parecem
"seguras":

- campos escondidos de formulário e valores de `<select>`;
- IDs na URL;
- headers como `X-Forwarded-For`, `Referer`, `Host`;
- o conteúdo e o nome de arquivos enviados;
- dados vindos do seu próprio banco, se em algum momento eles vieram de um usuário.

Na prática: valide no servidor (por exemplo, com Zod), com tipos, tamanhos e formatos explícitos;
use consultas parametrizadas; codifique a saída conforme o contexto (HTML, URL, SQL, shell). A
validação no front-end melhora a experiência do usuário, mas não protege nada.

## Defesa em profundidade

Nenhuma camada de proteção é perfeita, então use várias. Se uma falhar, a próxima segura o ataque.
Por exemplo, contra XSS:

1. o React escapa o conteúdo por padrão;
2. você evita `dangerouslySetInnerHTML` ou sanitiza com uma biblioteca confiável;
3. uma Content Security Policy (CSP) bloqueia scripts inline não autorizados;
4. o cookie de sessão é `HttpOnly`, então mesmo um XSS não consegue lê-lo diretamente.

## Menor privilégio

Cada usuário, serviço, token e processo deve ter **apenas** as permissões de que precisa, e nada
mais. Exemplos:

- o usuário do banco usado pela aplicação não precisa ser dono do schema nem superusuário;
- um token de API para leitura não deveria conseguir escrever;
- um container não deveria rodar como `root`;
- um usuário comum não deveria ver rotas de administração, nem que estejam "escondidas".

Quando algo for comprometido (e um dia algo será), o menor privilégio limita o estrago.

## Seguro por padrão

O comportamento padrão do sistema deve ser o seguro, e o inseguro deve exigir uma decisão explícita:

- uma rota nova nasce exigindo autenticação; rotas públicas são exceção marcada no código;
- autorização nega por padrão (deny by default) e libera apenas o que foi permitido;
- debug desligado, mensagens de erro genéricas e CORS restrito em produção;
- senhas fortes e MFA disponíveis desde o início.

Isso protege contra o erro mais comum de todos: esquecer. Veja
[A02: Configuração incorreta](/fundamentos/owasp-top-10/a02-configuracao-incorreta) e
[A06: Design inseguro](/fundamentos/owasp-top-10/a06-design-inseguro).

## Ética e legalidade

> [!CAUTION]
> Só teste sistemas que são seus ou para os quais você tem **autorização por escrito** do dono.
> Testar a aplicação de outra pessoa ou empresa sem permissão, mesmo "só para ver", pode ser crime.
> No Brasil, a Lei 12.737/2012 tipifica a invasão de dispositivo informático; outros países têm
> leis equivalentes.

Algumas regras práticas:

- **Laboratórios existem para isso.** PortSwigger Academy, Juice Shop, DVWA, Hack The Box,
  TryHackMe e PicoCTF dão a você alvos legais para atacar à vontade.
- **Programas de bug bounty** autorizam testes, mas apenas dentro do escopo e das regras publicadas
  por cada programa. Leia as regras antes de enviar a primeira requisição.
- **No trabalho**, mesmo no sistema da sua empresa, combine antes com quem é responsável. Um scanner
  rodando contra produção pode derrubar o serviço ou disparar alertas.
- **Achou uma falha sem querer?** Não explore além do necessário para confirmar, não acesse dados de
  outras pessoas e reporte de forma responsável ao dono do sistema (muitos sites publicam um
  arquivo `/.well-known/security.txt` com o contato).

Para entender como pesquisadores reportam falhas de forma responsável, veja
[lendo CVEs e writeups](/pratica/cves-e-writeups).

## Para fixar

- [ ] Sei fazer as três perguntas: quem pode atacar, o que ele quer, por onde entra.
- [ ] Sei identificar as fronteiras de confiança da minha aplicação.
- [ ] Entendi que server actions e route handlers são endpoints públicos.
- [ ] Sei explicar defesa em profundidade, menor privilégio e seguro por padrão com um exemplo.
- [ ] Só testo o que é meu, o que é laboratório ou o que tenho autorização por escrito para testar.

## Para ir além

- [OWASP Developer Guide](https://owasp.org/www-project-developer-guide/)
- [OWASP Threat Modeling Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html)
- [OWASP Vulnerability Disclosure Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Vulnerability_Disclosure_Cheat_Sheet.html)
- [PortSwigger Web Security Academy](https://portswigger.net/web-security)
