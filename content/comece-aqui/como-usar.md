---
title: Como usar este guia
description: Em que ordem estudar, como as páginas estão organizadas e um ritmo semanal que mistura teoria e laboratório.
order: 1
---

Este guia foi pensado para ser estudado aos poucos, ao longo de algumas semanas, alternando leitura
e prática. Esta página explica a ordem sugerida, como cada página está estruturada e como
acompanhar o seu progresso.

## Ordem de estudo

As seções estão numeradas na sidebar na ordem em que fazem mais sentido para quem está começando:

1. **[Fundamentos](/fundamentos)**: comece pelo [OWASP Top 10](/fundamentos/owasp-top-10). É o
   vocabulário básico de segurança web. Depois, siga para o
   [OWASP API Security Top 10](/fundamentos/owasp-api-top-10), o [CWE Top 25](/fundamentos/cwe-top-25),
   [modelagem de ameaças](/fundamentos/threat-modeling), [criptografia aplicada](/fundamentos/criptografia-aplicada),
   [autenticação e autorização](/fundamentos/autenticacao-autorizacao) e
   [cadeia de suprimentos](/fundamentos/cadeia-de-suprimentos).
2. **[Prática](/pratica)**: em paralelo com os fundamentos, não depois. Cada tema da teoria tem um
   laboratório correspondente.
3. **[Ferramentas](/ferramentas)**: assim que você entender as falhas mais comuns, instale as
   ferramentas no seu projeto para encontrá-las automaticamente.
4. **[Código gerado por IA](/codigo-com-ia)** e **[Como testar na prática](/como-testar)**: juntam
   tudo em hábitos e em um fluxo de trabalho para o dia a dia.
5. **[Referências](/referencias)**: para consultar quando precisar.

> [!TIP]
> Não tente ler tudo de uma vez. Uma página de fundamentos bem entendida, com o laboratório feito,
> vale mais do que dez páginas lidas por cima.

## Como as páginas são estruturadas

As páginas de conteúdo seguem quase sempre o mesmo formato:

- **Parágrafo de abertura**: o que é o tema e por que ele importa.
- **Como aparece na prática**: cenários concretos de ataque.
- **Código vulnerável e código corrigido**: em TypeScript, com Next.js, Express e Prisma sempre que
  possível. Leia os dois e tente entender exatamente qual linha faz a diferença.
- **Como detectar e testar**: testes manuais e ferramentas.
- **Como prevenir**: uma lista concreta de medidas.
- **Para fixar**: um checklist curto para você conferir se entendeu.
- **Para ir além**: links oficiais (OWASP, PortSwigger, MITRE CWE) para aprofundar.

O índice "Nesta página", à direita, mostra as seções da página atual para você pular direto ao que
precisa.

## Tipos de destaque

Ao longo do texto você vai encontrar caixas de destaque. Cada tipo tem um significado:

> [!NOTE]
> **Nota**: informação complementar, contexto ou curiosidade. Pode pular numa primeira leitura.

> [!TIP]
> **Dica**: algo prático que economiza tempo ou deixa o seu código melhor.

> [!WARNING]
> **Atenção**: um erro comum ou uma armadilha em que muita gente cai.

> [!IMPORTANT]
> **Importante**: o ponto principal da página. Se for lembrar de uma coisa só, lembre desta.

> [!CAUTION]
> **Cuidado**: algo que pode causar dano real (a você, a terceiros ou a um sistema) se feito errado.

## Acompanhando o seu progresso

As páginas de conteúdo têm o botão **"Marcar como estudado"**. Ele guarda o seu progresso no
próprio navegador (armazenamento local), sem conta e sem servidor. Isso significa que:

- o progresso aparece apenas no navegador e no computador em que você marcou;
- limpar os dados do site no navegador apaga o progresso;
- ninguém além de você vê o que foi marcado.

> [!TIP]
> Só marque uma página como estudada depois de conseguir responder ao checklist de
> **Para fixar** sem consultar o texto e, quando houver, depois de fazer o laboratório sugerido.

## Um ritmo semanal sugerido

Um ritmo sustentável para quem estuda junto com a faculdade ou o trabalho é algo como 4 a 6 horas
por semana, divididas entre teoria e laboratório:

| Momento | Atividade | Tempo aproximado |
|---|---|---|
| Início da semana | Ler 1 ou 2 páginas de fundamentos (por exemplo, uma categoria do OWASP Top 10) | 1 a 2 h |
| Meio da semana | Fazer os laboratórios da PortSwigger Academy do mesmo tema | 2 h |
| Fim da semana | Procurar a mesma falha em um projeto seu, rodar uma ferramenta e escrever um teste | 1 a 2 h |

A terceira etapa é a mais importante: é ela que transforma o que você leu em hábito. Se você
estudou IDOR, abra o seu projeto e verifique se algum endpoint retorna dados sem conferir o dono.
Se encontrar, corrija e escreva um teste automatizado (veja
[testes de segurança como testes normais](/como-testar/testes-automatizados)).

> [!NOTE]
> O ritmo é só uma sugestão. Se um tema exigir mais tempo (injeção e controle de acesso costumam
> exigir), fique mais tempo nele.

## Para fixar

- [ ] Sei a ordem sugerida de estudo das seções.
- [ ] Sei o que significa cada tipo de destaque.
- [ ] Entendi que o progresso fica salvo apenas no meu navegador.
- [ ] Defini um ritmo semanal com teoria, laboratório e aplicação no meu próprio código.

## Para ir além

- [PortSwigger Web Security Academy: trilhas de aprendizado](https://portswigger.net/web-security/learning-paths)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)
