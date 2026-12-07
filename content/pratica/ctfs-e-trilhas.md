---
title: CTFs e trilhas guiadas
description: O que são CTFs, como Hack The Box, TryHackMe e PicoCTF se diferenciam e como tirar proveito deles como desenvolvedor.
order: 2
---

CTF (*Capture The Flag*) é uma competição ou plataforma de desafios em que você explora uma falha para encontrar uma **flag**, um texto secreto como `picoCTF{s0me_t3xt}`, que prova que você resolveu o problema. Depois que os laboratórios guiados ficarem confortáveis, CTFs e trilhas guiadas treinam algo que laboratórios treinam pouco: **descobrir sozinho onde está a falha**, sem um enunciado dizendo "este é um laboratório de SQL injection".

## Tipos de CTF

### Jeopardy

O formato mais comum para iniciantes. Há um quadro de desafios independentes, separados por categoria e com pontuação crescente por dificuldade. Você escolhe o que resolver e em que ordem.

Categorias típicas:

| Categoria | O que envolve | Relevância para quem desenvolve web |
|---|---|---|
| Web | Aplicações web vulneráveis | Alta: é o seu mundo |
| Crypto | Criptografia mal usada | Média: ensina por que não inventar criptografia |
| Forensics | Analisar arquivos, capturas de rede, imagens de disco | Baixa a média |
| Reverse engineering | Entender binários sem o código-fonte | Baixa no começo |
| Pwn / binary exploitation | Corrupção de memória (buffer overflow etc.) | Baixa para web, alta para entender fuzzing |
| Misc / General skills | Linux, scripts, codificações | Alta no começo: base de terminal |

### Attack-defense

Times recebem servidores idênticos com serviços vulneráveis. Cada time precisa **corrigir** as falhas nos seus serviços enquanto **explora** as mesmas falhas nos serviços dos outros times. É mais avançado e geralmente acontece em eventos ao vivo, mas é curioso notar que a metade "defesa" é exatamente o trabalho de um desenvolvedor: achar o bug no próprio código e corrigir sem quebrar a funcionalidade.

> [!NOTE]
> Existem também formatos mistos e plataformas de máquinas (*boxes*): você recebe o endereço de uma máquina e precisa obter acesso a ela, normalmente encontrando uma flag de usuário e depois uma de administrador. Hack The Box e TryHackMe usam muito esse formato.

## As plataformas

As três abaixo são as mais citadas para quem está começando. Os modelos de acesso mudam com o tempo, então confira os planos atuais em cada site.

### TryHackMe

- **Formato**: "salas" (*rooms*) guiadas, com texto explicativo, perguntas e uma máquina para atacar no navegador ou via VPN. Salas são agrupadas em trilhas (*learning paths*).
- **Bom para**: começar do zero. Explica Linux, redes, HTTP e ferramentas antes de pedir que você ataque algo. Tem trilhas específicas de segurança web.
- **Acesso**: há salas gratuitas e conteúdo extra para assinantes.

### PicoCTF

- **Formato**: CTF jeopardy criado pela Carnegie Mellon University, voltado originalmente a estudantes. Além da competição anual, mantém o **picoGym**, com os desafios de edições anteriores disponíveis o ano todo.
- **Bom para**: aprender categorias variadas com desafios curtos e bem graduados. Ótimo para treinar terminal, scripts em Python e raciocínio.
- **Acesso**: gratuito.

### Hack The Box

- **Formato**: máquinas e desafios mais realistas e menos guiados, além do **HTB Academy**, que tem módulos de estudo estruturados.
- **Bom para**: quando você já tem base e quer praticar sem instruções passo a passo. As máquinas "retiradas" têm writeups oficiais.
- **Acesso**: há conteúdo gratuito e conteúdo pago; o Academy usa um sistema próprio de créditos e assinaturas.

### Ordem sugerida para iniciantes

1. **TryHackMe**: trilhas introdutórias (fundamentos de Linux, redes, web). Elas preenchem lacunas de base que laboratórios web assumem que você tem.
2. **PicoCTF (picoGym)**: desafios das categorias Web e General Skills, depois um pouco de Crypto.
3. **Hack The Box**: comece por máquinas e desafios classificados como fáceis, e pelos módulos introdutórios do Academy.

> [!TIP]
> Como desenvolvedor, priorize as categorias **Web** e **General Skills**. Não se sinta obrigado a dominar exploração de binários ou forense para escrever aplicações seguras. Use o resto como curiosidade.

## Como estudar com CTFs

### Antes de pedir ajuda, faça um timebox

Fique travado de propósito por um tempo definido (por exemplo, 30 a 60 minutos), anotando o que tentou. O desconforto de não saber é onde o aprendizado acontece. Se passar do limite, procure uma dica, não a solução completa.

### Tome notas enquanto resolve

Não confie na memória. Uma estrutura que funciona para cada desafio:

```md
# Desafio: <nome> (<plataforma>, <categoria>, <dificuldade>)

## Reconhecimento
- O que a aplicação faz, quais rotas e parâmetros existem
- Tecnologias identificadas (cabeçalhos, mensagens de erro, extensões)

## Hipóteses
- [ ] Parâmetro `id` em /api/orders pode ser IDOR -> testado, retornou 403
- [x] Campo de busca reflete input sem escape -> XSS confirmado

## Exploração
- Requisição final que funcionou (cole a requisição HTTP)
- Por que funcionou

## Lições
- Causa raiz em uma frase
- Como isso apareceria em Next.js/Prisma
- Como eu impediria e detectaria no meu código
```

Ferramentas de notas que salvam Markdown (Obsidian, um repositório Git privado, ou até um arquivo por desafio) funcionam bem. O importante é poder buscar depois.

> [!WARNING]
> Se o seu repositório de notas for público, não publique soluções de desafios ativos. Muitas plataformas proíbem divulgar soluções de conteúdo que ainda vale pontos. Mantenha as notas privadas até o desafio ser retirado.

### Leia writeups depois de resolver (ou desistir)

Um **writeup** é o relato de como alguém resolveu um desafio. Lê-lo depois de resolver é tão importante quanto resolver:

- Você descobre **caminhos mais curtos** e ferramentas que não conhecia.
- Você vê como pessoas experientes fazem **reconhecimento**, que costuma ser a etapa mais fraca de quem está começando.
- Se você não resolveu, o writeup mostra qual peça faltou. Anote essa peça: ela é o seu aprendizado do dia.

Onde encontrar: as próprias plataformas costumam ter writeups oficiais de conteúdo retirado (Hack The Box, por exemplo), e muitos jogadores publicam os seus em blogs e no GitHub após o encerramento das competições. A página [Lendo CVEs e writeups](/pratica/cves-e-writeups) mostra como ler writeups de bugs reais, que é o passo seguinte.

### Escreva os seus

Escrever um writeup curto de cada desafio resolvido força você a explicar a causa raiz com as suas palavras. Se não conseguir explicar, ainda não entendeu. Com o tempo, esses textos viram um portfólio que mostra raciocínio, não só certificados.

## Do CTF para o seu código

CTFs têm um viés: as falhas são plantadas e, muitas vezes, exageradas. No mundo real, os bugs mais comuns são mais "chatos", como uma rota que esqueceu de checar o dono do recurso. Para não perder o foco:

- Depois de cada desafio web, procure o mesmo padrão no seu código. Por exemplo, depois de um desafio de path traversal, procure por `path.join` com entrada do usuário no seu projeto.
- Converta a lição em teste automatizado (veja [Testes de segurança como testes normais](/como-testar/testes-automatizados)).
- Se o padrão for detectável por regra, escreva uma regra de [Semgrep](/ferramentas/sast#semgrep).

## Para fixar

- [ ] Sei a diferença entre CTF jeopardy e attack-defense.
- [ ] Sei para que serve cada plataforma: TryHackMe para base guiada, PicoCTF para desafios curtos, Hack The Box para prática menos guiada.
- [ ] Uso timebox antes de procurar dicas.
- [ ] Tomo notas com reconhecimento, hipóteses, exploração e lições.
- [ ] Leio writeups depois de resolver e transformo a lição em algo aplicável ao meu código.

## Para ir além

- [TryHackMe](https://tryhackme.com/)
- [picoCTF](https://picoctf.org/)
- [Hack The Box](https://www.hackthebox.com/) e [HTB Academy](https://academy.hackthebox.com/)
- [CTFtime: calendário e arquivo de CTFs](https://ctftime.org/)
