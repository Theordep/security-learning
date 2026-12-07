---
title: Código gerado por IA
description: Por que o vibe coding amplifica riscos de segurança e como revisar o que a IA escreve para você.
order: 5
---

Assistentes de código (Copilot, Cursor, Claude, ChatGPT e afins) escrevem em segundos um endpoint,
um formulário ou uma migração de banco. Isso é ótimo para produtividade, mas muda onde mora o
risco: o gargalo deixa de ser **escrever** o código e passa a ser **revisar** o código. Esta seção
mostra os problemas de segurança que mais aparecem em código gerado por IA e os hábitos que evitam
que eles cheguem à produção.

## Por que o vibe coding amplifica o risco

"Vibe coding" é o estilo de programar descrevendo o que você quer em linguagem natural, aceitando o
que o modelo devolve e seguindo em frente enquanto "funciona". O problema não é a IA em si, e sim a
combinação de três fatores:

### Código que funciona, mas nunca foi revisado para quem pode chamá-lo

O critério do vibe coding é "a tela carregou" ou "o teste passou". Só que um endpoint pode
funcionar perfeitamente para o usuário certo **e também** para qualquer outra pessoa. A pergunta
"quem pode chamar isto, com quais dados?" raramente aparece no prompt, então raramente aparece na
resposta. O resultado típico é autorização ausente: a rota devolve o pedido `123` para qualquer
usuário logado, não só para o dono.

### Código plausível

Modelos de linguagem geram o texto **mais provável**, não o mais seguro. Como boa parte do código
público em tutoriais e repositórios antigos tem falhas (SQL concatenado, CORS `*`, chaves no
front-end), esses padrões aparecem com naturalidade. O código parece correto, tem nomes bons,
comentários e tipagem, e isso reduz a desconfiança de quem lê. Às vezes o modelo também inventa
pacotes ou APIs que não existem.

### Velocidade acima de revisão

Quando gerar 300 linhas custa 10 segundos, a tentação é revisar na mesma velocidade. Em código
escrito à mão, você pensa em cada linha porque teve que digitá-la. Em código gerado, ninguém
pensou nelas, a não ser que você pare para isso.

> [!IMPORTANT]
> Código gerado por IA é código de terceiros. Você é o responsável por ele no momento em que faz
> o commit, exatamente como seria com um trecho copiado de um fórum.

## O que muda na prática

Nada do que você aprendeu em [Fundamentos](/fundamentos) deixa de valer. Os bugs são os mesmos
do [OWASP Top 10](/fundamentos/owasp-top-10) e do [CWE Top 25](/fundamentos/cwe-top-25); o que
muda é a frequência e o volume. Por isso as defesas também são as mesmas, só que aplicadas com mais
disciplina:

| Risco amplificado | Defesa principal |
|---|---|
| Autorização ausente (IDOR/BOLA) | Revisão focada em "de quem é este dado?" e [testes automatizados](/como-testar/testes-automatizados) |
| Secrets no código | [Gitleaks e secret scanning](/ferramentas/secrets) no CI |
| Injeção | [SAST](/ferramentas/sast) (Semgrep, CodeQL) e consultas parametrizadas |
| Pacotes inventados ou vulneráveis | Verificação manual + [SCA](/ferramentas/sca) |
| Configurações permissivas | Revisão de config e [varredura de IaC](/ferramentas/iac-e-containers) |

## Nesta seção

- [Riscos comuns](/codigo-com-ia/riscos-comuns): os problemas que mais aparecem em código gerado,
  cada um com o exemplo típico que a IA escreve e a versão corrigida (TypeScript, Next.js, Prisma,
  Supabase).
- [Hábitos e checklist de revisão](/codigo-com-ia/habitos-e-checklist): como revisar código
  gerado, prompts úteis para pedir uma revisão de segurança à própria IA e um checklist para
  imprimir.

> [!TIP]
> Se você só tiver tempo para uma coisa, leia a seção de autorização ausente em
> [Riscos comuns](/codigo-com-ia/riscos-comuns) e depois escreva o teste "usuário A não consegue
> ler o recurso do usuário B" descrito em [Testes de segurança automatizados](/como-testar/testes-automatizados).
