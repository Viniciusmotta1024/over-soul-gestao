# Guia do site da OverSoul (para quem for mexer no código, pessoa ou IA)

Este site foi montado a partir do modelo "argila". O guia original do modelo está logo abaixo e continua valendo para
a estrutura, o motion e as regras de qualidade. O que mudou para a OverSoul:

- **Cores**: a página é bege `#E8DFCB` (`--bg`), o mesmo fundo das fotos das camisas, que emendam sem borda; texto
  `#2B1F16`, secundário `#6E5E4F`, fios `#D3C5A9`. Onde o guia diz "branco `#ffffff`", leia `--bg`. Os quadrados da
  troca de página leem `--bg` (`src/motion/troca.js`); a abertura e a cobertura do `<head>` usam `#e8dfcb` direto.
- **Fotos**: a camisa sozinha sai de `../loja/assets-source/` (`<slug>-costas|frente.webp`, borda em `#E8DFCB`
  exato). As fotos com modelo vêm por coleção, em `fonte/<coleção>/<slug>-costas|frente.jpg` (ao ar livre, sem
  fundo bege), e viram `grade/<slug>-modelo.webp` e `peca/<slug>-modelo-costas|frente.webp`. `scripts/paginas.mjs`
  vê se esses arquivos existem: com eles, o card abre com a pessoa e troca para a camisa de costas no hover, e a
  página tem quatro fotos (Modelo, costas; Modelo, frente; Costas; Frente); sem eles, o card vai das costas para a
  frente e a página tem duas. `scripts/imagens.py` só enquadra em 4:5, reduz e converte. Não redesenhe, retoque nem
  gere as camisas ou as fotos com IA: a arte e as fotos têm que ser as originais.
- **Coleções**: `colecao` em cada camisa da `LISTA` (`src/data/pecas.js`) aparece no alto da página da camisa e na
  busca. A ordem da `LISTA` é a do catálogo: as coleções com foto de modelo primeiro, uma linha de quatro.
- **Capa**: duas fotos com modelo da mesma camisa (`HERO` em `scripts/imagens.py`, hoje Jesus está voltando, da
  Carta Viva), gravadas inteiras e quadradas porque o CSS as cobre presas pelo topo; no celular, a da esquerda numa
  fatia 1:2 do meio (`corpo-m`).
- **Nav**: branca sobre o hero, como no modelo, com uma sombra suave no alto (`.hero::after`) que chega junto com ela
  no fim da abertura; escura na abertura e na barra depois do scroll. Sem o botão de conta: login não faz parte do site.
- **Peças**: cada cor de uma estampa é uma peça (`is-the-same-preta`, `is-the-same-branca`), com `nome` e `cor`
  separados e `ref` (versículo) opcional. Tamanhos P, M, G, GG e G1. Preço R$ 89,90.
- **Pedido**: a sacola manda o pedido para o WhatsApp `WHATSAPP` (`src/data/pecas.js`). Não há pagamento no site.
- **Faixa de avisos, rodapé e políticas**: a faixa escura do alto (`.aviso`), o rodapé (`.rod`) e o menu saem de
  `scripts/paginas.mjs` para todas as páginas; a nav é `sticky` logo abaixo da faixa (margem negativa da própria
  altura, então a capa ainda passa por baixo dela). A Central de ajuda e as políticas são geradas de
  `scripts/docs.mjs`: só fatos confirmados pela OverSoul e o que a lei garante.
- **Nada inventado**: preço, versículo, prazo, política de troca e contato só entram se a OverSoul confirmar.
  O que falta está no fim do `README.md`.

---

# Guia do projeto — argila

(Salve como `CLAUDE.md` na raiz do projeto se você usa o Claude Code, ou como `AGENTS.md` se usa o Codex, o Cursor ou outro agente. O conteúdo é o mesmo.)

Guia para construir e manter a loja da argila (streetwear de básicos pesados, fundo branco). Leia inteiro antes de codar.

## O que importa
- **É uma loja silenciosa: a foto faz tudo.** A interface é preta e cinza no branco, pequena e quieta; a cor vem só das fotos. Se der vontade de pôr um selo, um destaque colorido, um card com sombra ou um texto de efeito, não ponha.
- A capa é um **díptico**: duas fotos do mesmo modelo, encostadas, cobrindo a tela. Elas são alinhadas pelo topo e a cabeça nunca sai cortada.
- O catálogo é **sem card**: cada peça numa pessoa diferente, recortada no branco, todas na mesma escala e na mesma linha dos olhos. É o que dá cara de loja de moda e não de template.
- **A loja funciona como loja**: compra rápida no hover, sacola que persiste entre as páginas, uma página por peça com endereço próprio, a troca de página em quadrados brancos.
- As imagens em `arquivos/conceito/` são o alvo. Compare o resultado com elas.
- A abertura, a troca de página, a sacola, os painéis, a nav, o hero, o catálogo, o feed e os utilitários vêm prontos em `arquivos/motion/`; os dados e o gerador das páginas em `arquivos/data/` e `arquivos/scripts/`. Não reescreva: monte o HTML que eles esperam (prompt, Parte 2) e ajuste só as constantes do topo.

## Design system
Tokens em `src/styles/tokens.css`, sempre por variável:

| Token | Valor | Uso |
|---|---|---|
| `--bg` | `#ffffff` | página, painéis, barra da nav depois do hero, quadrados da troca (as fotos de produto têm esse branco exato) |
| `--fg` | `#1b1a18` | texto, ícones, botão cheio, tamanho escolhido |
| `--dim` | `#8f8a84` | preço na grade, rótulos, secundário |
| `--rule` | `#e8e5e1` | fios |
| `--soft` | `#f4f2ef` | fundo das fotos do feed enquanto carregam |
| `--wall` | `#3a2820` | fundo do hero enquanto as fotos não chegam (é a cor da parede delas) |

- **General Sans** (Fontshare, licença ITF Free Font License, gratuita para uso comercial), hospedada em `src/fonts/`:
  - 400: o logo "argila" (2,75vw, 30–42 px, tracking −0,035em), nav (14 px), interface e texto (13–16 px);
  - 300: títulos ("Catálogo", "@argila", a frase do rodapé: 26–36 px, tracking −0,02em), nome da peça (3,8vw, −0,035em), "Você também pode gostar", campo da busca;
  - 500: o link ativo da nav.
- Sem serifa, sem mono, sem caixa alta.
- Margem `--gut: clamp(16px, 2.6vw, 40px)`, vão da grade `--col-gap: clamp(10px, 1.5vw, 24px)`, nav `--nav-h: clamp(60px, 5.4vw, 78px)`.

## Componentes
- **Nav**: grade de três colunas (links | logo | ícones). Branca sobre o hero só com a página no topo; no primeiro scroll, barra branca fixa com fio. Ícones de linha fina em SVG próprio (22 px, traço 1,35), nunca biblioteca de ícones.
- **Pílula de vidro** ("Comprar"): 44 px, `rgba(40,28,22,.32)` + `backdrop-filter: blur(12px)`, contorno branco de 1 px por `box-shadow: inset`; hover branca com o texto escuro e o rótulo rolando para cima (`.pill__t` com `data-t`).
- **Botão cheio**: pílula preta (`.btn`), 46–60 px, rótulo que rola no hover.
- **Card da grade**: foto 4:5 com duas `<img>` (modelo e peça sozinha) trocando por opacidade e desfoque no hover; faixa "Adicionar · P M G GG" que sobe de dentro da foto; legenda em duas linhas (nome; preço em cinza). No celular, sem faixa.
- **Painel**: 380 px sob a nav, fio de 1 px e sombra longa; um aberto por vez.
- **Página da peça**: três colunas (ficha | fotos | compra); os lados são `sticky` com a altura da tela; as fotos no meio empilhadas sem vão, fundo `#ffffff`. Tamanhos em quadrados de 52 px com contorno de 1 px.
- **Troca de página**: canvas fixo por cima de tudo; quadrados brancos de ~140 px que crescem do centro em onda diagonal (0,1 s cada, 0,6 s a onda).

## Motion
- GSAP + ScrollTrigger + SplitText + CustomEase, Lenis (`lerp 0.1`) como **única** suavização.
- **O scroll dirige só o parallax das fotos do hero. Todo texto entra por tempo** quando cruza uma linha da tela.
- Curvas: entradas `expo.out` (1–1,25 s); saídas `power3.in` (0,3–0,45 s); `linha` (`M0,0 C0.76,0 0.12,1 1,1`) no voo do logo.
- Desfoque como assinatura: as fotos do hero saindo do desfoque na abertura, os cards e os quadrados do feed entrando, a troca modelo → peça no hover, os painéis. A troca de página é o contrário: **seca**.
- Nenhuma transição CSS em propriedade que o GSAP anima.
- `prefers-reduced-motion`: sem abertura, sem Lenis, sem parallax, `transition: none !important`, texto direto, troca de página por fusão curta.

## Regras de qualidade
- Nenhum texto cortado em repouso em 1456, 1280 e 390 px (acentos de "Catálogo", "Dúvida", a cedilha de "Calça").
- A cabeça do modelo nunca sai cortada no hero, em nenhuma largura.
- A barra da nav nunca cobre o título do catálogo quando se chega por "Catálogo", "Comprar" ou `/#catalogo`.
- **Emenda invisível na página da peça**: o pixel na junção de duas fotos tem que dar `#ffffff`, e a borda de cada foto também; nada de `gap`, borda, sombra ou fundo diferente na coluna.
- Nenhum fio aparecendo na base das fotos da grade (a faixa de compra rápida fica escondida com `translateY(calc(100% + 2px))`).
- **Troca sem flash**: gravar catálogo → peça → peça recomendada → catálogo e conferir quadro a quadro que nenhum quadro mostra a página nova antes da onda.
- **Uma entrada por texto**: nenhum texto aparece antes da sua entrada nem entra duas vezes (descendo e subindo, abrindo uma peça direto pelo endereço, chegando por `/#catalogo`).
- Na abertura, o logo aparece desde o primeiro quadro (a nav fica acima do branco da abertura: `z-index: 95`) e inteiro, com a perna do "g" (folga embaixo da caixa, que a máscara recorta).
- Nenhum corte do branco para o marrom: o hero fica branco por baixo enquanto as fotos saem do desfoque (`.hero.is-in`).
- Cada página de peça abre direto pelo endereço no `dist/` servido por um servidor estático qualquer (`npx vite preview` ou `npx serve dist`).
- Console limpo; `npm run build` passa; imagens com `width`/`height`.

## Como checar
1. `npm run dev`, recarregue e veja a abertura inteira (o logo nascendo no centro pela máscara macia → voando para o centro do topo → as duas fotos saindo do desfoque, ~2,4 s).
2. Role um pouco: a nav vira barra branca logo no primeiro scroll; as fotos do hero descem um pouco mais devagar que a página.
3. No catálogo: as linhas de cards saem do desfoque; passe o mouse (modelo → peça sozinha, sobe a faixa); clique num tamanho (o número da sacola pula, o aviso aparece no pé); abra a sacola, a busca (digite "moletom"), a conta e a ajuda pelo rodapé.
4. Clique numa peça: quadrados brancos cobrem a tela em diagonal e descobrem a página; role as fotos (os lados ficam presos, o índice acompanha), tente adicionar sem tamanho (aviso e tremida), escolha um e adicione, abra uma das recomendadas no fim, veja o marquee do feed andar (e parar no hover) e volte ao catálogo (cai direto na grade).
5. Repita em 1280 × 720, no celular (390 × 844), no Safari e com movimento reduzido.

## Origem das imagens
Todas as fotos (a capa, as três de cada peça e as doze do Instagram) foram geradas para esta marca fictícia: a pessoa, as peças e os lugares são inventados. Os prompts estão em `arquivos/receitas/`; o `arquivos/scripts/imagens.py` trata as fotos (fundo branco exato, mesma escala, recortes da grade).

## Personalizar

O site chega como a demo da argila, uma marca inventada. Esta seção vale sempre que a pessoa pedir uma mudança, hoje ou daqui a meses: trocar a marca, uma peça, um preço, uma foto, ou levar uma parte para outro site.

### Antes de mexer
- Se ainda não sabe o objetivo, pergunte qual destes é (uma pergunta por vez, em linguagem simples):
  1. **Ver a demo funcionando** como está, para trocar depois.
  2. **O site da minha marca**, com esta estrutura e estas animações.
  3. **Só algumas peças** (a troca de página em quadrados, o catálogo com compra rápida, a página da peça, a grade do Instagram) para um site que já existe.
- Para o caminho 2, pergunte o que ainda não sabe: nome da marca, o que vende e para quem, as peças (nome, categoria, preço, tamanhos, descrição, ficha), envio e trocas, tabela de medidas, contato (e-mail, WhatsApp, horário), Instagram e TikTok, e **que material a pessoa já tem** (fotos das peças, fotos com modelo, fotos do Instagram, logo). Não peça tudo de uma vez.
- Para o caminho 3, pergunte quais peças e onde fica o site de destino. Leia o código do destino antes: se for React, Next ou outro framework, adapte o módulo de `src/motion/` ao framework em vez de colar o HTML desta página. A troca de página (`troca.js`) depende de páginas separadas com o script do `<head>`.
- Diga com clareza o que muda só com texto e o que depende de foto nova (tabela abaixo). Todas as fotos da demo mostram o modelo e as peças da argila: numa loja de verdade, são as primeiras a trocar.
- A sacola é de vitrine: guarda as peças no navegador, soma o total e manda o pedido pelo WhatsApp; não cobra. Ligar a um pagamento de verdade (link de checkout, Shopify, Nuvemshop, Mercado Pago) é um trabalho à parte: avise e pergunte como a pessoa vende hoje. O número do WhatsApp entra no `href` do `.bag__go` (`https://wa.me/55DDDNUMERO?text=...`, em `sacola.js`) e no rodapé.

### O que muda e onde
| o quê | onde | precisa de material novo? |
|---|---|---|
| Nome e textos do `<head>`, nav, cabeçalhos, rodapé | `index.html` (`<title>`, `description`, `.nav__links`, `.cat__head`, `.feed__head`, `.foot`) | não |
| Logo | `index.html` (`.brand__in`) e o modelo de página em `scripts/paginas.mjs`; a abertura mede o tamanho sozinha. Logo em imagem: um SVG no lugar do texto, com a cor por `currentColor` (ele fica escuro na abertura e branco no hero) | não (SVG, se tiver) |
| Peças: nome, categoria, preço, tamanhos, descrição, ficha | `PECAS` em `src/data/pecas.js` (`tamanhos` só se não for P M G GG). Grade, busca e páginas `peca/<slug>/` saem de `scripts/paginas.mjs`, que roda sozinho no `dev` e no `build` | não (fotos, se a peça é nova) |
| Coleção ("Inverno 26"), envio, frete, trocas | `COLECAO` e `ENTREGA` em `src/data/pecas.js`; "Inverno 26 · 8 peças" no `index.html` | não |
| Tabela de medidas e textos da ajuda | `MEDIDAS` e o bloco `panel--ajuda` em `scripts/paginas.mjs` | não |
| Contato, WhatsApp, Instagram, TikTok | `.foot__contact` e `.foot__row` no `index.html`; os links do feed; o rodapé das peças em `scripts/paginas.mjs`; o `wa.me` em `src/motion/sacola.js` | não |
| Cores | `src/styles/tokens.css`. O `#ffffff` está também **dentro das fotos de produto** (fundo branco exato): página de outra cor pede fotos tratadas para ela | não |
| Fonte | os `@font-face` em `tokens.css` e os arquivos em `src/fonts/`; os `document.fonts.load` em `main.js` e `peca.js` | não |
| Fotos da capa | `public/img/hero/corpo|perto(-m).webp` | sim: duas fotos verticais 2:3 |
| Fotos das peças | `public/img/grade/<slug>-modelo|frente.webp` e `public/img/peca/<slug>-modelo|frente|costas(-800).webp` | sim: três fotos por peça |
| Fotos do Instagram | `public/img/feed/feed-01…12.webp` e os `href` dos links | sim: doze quadradas |
| Tirar o feed | apague a `<section class="feed">`, o import do `feed.css` e a chamada `feed()` em `main.js` | não |

### Material da pessoa
Para cada foto, ofereça estes caminhos, do mais simples para o mais trabalhoso, e deixe a pessoa escolher:
1. **Manter a foto da demo por enquanto** e trocar o resto. O site fica pronto hoje, mas as fotos mostram as peças da argila.
2. **Usar fotos que ela já tem.**
   - **Capa**: duas fotos verticais (2:3, 1024 px de largura ou mais) do mesmo look, uma de corpo inteiro e uma mais perto, no mesmo lugar e com a mesma luz, com espaço acima da cabeça (a nav passa por cima). Fundo de uma cor só funciona melhor; ponha a cor dele em `--wall`.
   - **Peças**: três fotos por peça: frente e costas da peça sozinha, deitada ou em cabide, em **fundo branco liso**, e uma de corpo inteiro com modelo, também em fundo branco, da cabeça aos pés. Retrato, 1000 px de largura ou mais, a mesma luz e a mesma escala entre as peças.
   - **Instagram**: doze fotos quadradas (ou que aceitem corte quadrado) do perfil dela.
   - Ponha os originais em `fonte/` com os nomes `hero-corpo`, `hero-perto`, `<slug>-frente`, `<slug>-costas`, `<slug>-modelo` e `feed-01…12` (`.jpg` ou `.png`), acerte a lista `PECAS` do `scripts/imagens.py` e rode `python3 scripts/imagens.py` da raiz do projeto (precisa de Pillow e numpy). Ele leva o fundo ao branco exato, iguala a escala (o modelo sempre com 88% da altura e o pé no mesmo lugar), recorta a grade em 4:5 (cabeça até a coxa; nas calças, cintura ao sapato) e grava tudo em `public/img/`. Foto com fundo cinza, chão aparecendo, sombra forte ou modelo cortado não emenda na tira branca da página da peça nem bate na grade: diga isso e proponha o caminho 3.
3. **Gerar com IA** seguindo `arquivos/receitas/LEIA.md`: são os prompts que fizeram cada foto da demo. Troque o SUBJECT de cada prompt pela peça dela e anexe a foto real como referência; a pessoa roda no gerador de imagem que usar e devolve os arquivos, e você passa pelo `imagens.py` como no caminho 2.

### Regras ao trocar
- As regras de motion e de qualidade acima continuam valendo.
- As fotos da página da peça têm fundo `#ffffff` exato até a borda; confira o pixel na emenda de duas fotos depois de trocar.
- Peça nova: entrada em `PECAS` (`src/data/pecas.js`) + as três fotos + o nome na lista do `imagens.py`. Peça que sai: tire das duas listas (o gerador apaga a pasta `peca/` e recria só as páginas que existem). Atualize a contagem "8 peças" do `index.html`.
- Nada de texto, preço, medida ou contato inventado como se fosse da marca: o que a pessoa não informou fica marcado como `[preencher]` e entra na lista do fim.
- Depois de cada troca, rode o "Como checar" de novo nos trechos que mudaram, e no fim liste para a pessoa o que ficou da demo (fotos, textos, contato) e o que falta ela mandar.
