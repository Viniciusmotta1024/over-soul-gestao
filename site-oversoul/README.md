# Site da OverSoul

Loja da OverSoul: capa com duas fotos lado a lado, catálogo com compra rápida, uma página por camisa, sacola que
fecha o pedido pelo WhatsApp e troca de página em quadrados. Feita com Vite, HTML, CSS e JavaScript puros, GSAP
e Lenis (e three.js no 3D do Vista o seu Ministério). A estrutura veio do modelo "argila"; as cores, as fotos e os
textos são os da OverSoul (`../loja`).

No ar: https://lojaoversoul.com.br (site `lojaoversoul.com.br` na Hostinger)

## Rodar no computador

Precisa do Node.js 20 ou mais novo.

```bash
cd site-oversoul
```

```bash
npm install
```

```bash
npm run dev
```

Abre em http://localhost:5173. O `npm run dev` e o `npm run build` rodam antes o `scripts/paginas.mjs`, que escreve a
grade do catálogo e os painéis no `index.html` e uma página por camisa em `peca/<slug>/index.html`.

## Gerar a versão final e publicar

```bash
npm run build
```

O resultado fica em `dist/`, com uma pasta por camisa; abre em qualquer hospedagem, sem configuração. Para publicar
na Hostinger, suba o conteúdo de `dist/` para o `public_html` do site (Gerenciador de arquivos do hPanel), ou use a
CLI da Hostinger:

```bash
hostinger up dist --domain lojaoversoul.com.br
```


## Onde mudar cada coisa

| o quê | onde |
|---|---|
| Camisas: nome, cor, versículo, preço, descrição, ficha, tamanhos | `LISTA`, `PRECO`, `DESC` e `ficha` em `src/data/pecas.js` |
| WhatsApp dos pedidos | `WHATSAPP` em `src/data/pecas.js` e os links `wa.me` do rodapé no `index.html` |
| Prazo, pedido e origem (coluna da direita da camisa) | `ENTREGA` em `src/data/pecas.js` |
| Tabela de medidas e textos da ajuda | `MEDIDAS` e o bloco `panel--ajuda` em `scripts/paginas.mjs` |
| Instagram | `INSTAGRAM` em `scripts/paginas.mjs` e os links do feed e do rodapé no `index.html` |
| Textos da página inicial, título e descrição para o Google | `index.html` |
| Cores | `src/styles/tokens.css` (o bege `--bg` é o mesmo do fundo das fotos: não mude um sem o outro) |
| Fotos | `python3 scripts/imagens.py` lê `../loja/assets-source/` (camisa sozinha) e `fonte/` (com modelo) e grava `public/img/` (precisa de Pillow e numpy) |
| Fotos da capa | `HERO` em `scripts/imagens.py`: duas fotos com modelo de `fonte/` (a da esquerda é a do celular) |
| Coleção que aparece na página da camisa ("Carta Viva") | `colecao` da camisa em `LISTA` (`src/data/pecas.js`); sem ela, aparece "Camisas" |

### Fotos com modelo de uma coleção

1. Ponha as fotos em `fonte/<coleção>/`, duas por camisa, com o slug da camisa no nome: `<slug>-costas.jpg` e
   `<slug>-frente.jpg` (o slug é o da `LISTA`, por exemplo `faith-branca`). Ex.: `fonte/carta-viva/faith-branca-costas.jpg`.
2. Na `LISTA` do `src/data/pecas.js`, ponha `colecao: '<Nome da coleção>'` nessas camisas (e, se quiser, suba as linhas
   delas para o começo: a ordem da lista é a do catálogo).
3. Rode `python3 scripts/imagens.py` e depois `npm run build`.

O script acha as fotos sozinho. Com elas, o card do catálogo abre com a pessoa (e mostra a camisa sozinha ao passar o
mouse) e a página da camisa ganha duas fotos a mais no começo (Modelo, costas; Modelo, frente). As fotos só são
enquadradas em 4:5 pelo centro; se uma pessoa ficar cortada, acerte o centro do corte em `CENTRO` no `imagens.py`.
Funcionam melhor quadradas ou verticais, com 1350 px de altura ou mais.

### Vista o seu Ministério

Página própria em `lojaoversoul.com.br/vista-o-seu-ministerio/`, para igrejas, ministérios, eventos e empresas. É
curta de propósito: no alto, uma vitrine 3D com cinco camisas da loja, uma de cada vez, cada uma na frente de um
mini cenário sobre a sua mensagem (as miniaturas embaixo escolhem; sozinha, ela passa para a próxima a cada 7 s até
alguém escolher ou arrastar); depois, "O essencial" numa faixa escura com os números que importam
(pedido mínimo, prazo, valor da arte, arte pronta, pagamento e entrega), como funciona em quatro passos, a camisa
(fotos reais, ficha e medidas), as dúvidas e um orçamento de poucos toques que abre o WhatsApp com a mensagem pronta.
Os textos ficam em `vista-o-seu-ministerio/index.html`, o visual em `src/sections/ministerio.css`, o formulário e as
animações em `src/ministerio.js`, e o 3D em `src/motion/cenarios3d.js` (three.js).

A vitrine usa as fotos originais das camisas (`public/img/peca/<slug>-costas.webp`), sem edição: o bege do fundo só
fica transparente na hora de desenhar, e a sombra da foto vira sombra de verdade. Os cenários são ilhas flutuantes
feitas no próprio código, com formas simples (sem modelo baixado e sem imagem gerada por IA):

| camisa | cenário (`data-cena`) |
|---|---|
| Jesus Vive | `ressurreicao`: a cruz no monte com o sol nascendo, o túmulo vazio com a pedra removida, lírios |
| Viver é Cristo | `espinhos`: a coroa de espinhos no alto, um campo florido, oliveiras e borboletas |
| Frutos do Espírito | `frutos`: uma árvore com nove frutos, a pomba e um cesto |
| Faith | `montanhas`: montanhas, uma delas fora do lugar, flutuando, e o grão de mostarda que brotou |
| Jesus está voltando | `volta`: a coroa no céu, a luz entre as nuvens e a ampulheta |

As camisas da vitrine são os botões `.v-vit__b` do `index.html` (`data-slug`, `data-cena`, `data-nome`, `data-tema`).
Para pôr outra camisa num cenário que já existe, troque o `data-slug`; um cenário novo é uma função a mais em `CENAS`
(`cenarios3d.js`). As cores ficam na lista de bolinhas `.v-cor` do formulário e na carta. Sem WebGL, a página mostra a
foto da camisa escolhida; com movimento reduzido, um quadro parado, que só muda quando alguém escolhe outra camisa.

O PDF A4 de cinco folhas (`public/vista-o-seu-ministerio/oversoul-vista-o-seu-ministerio.pdf`) é a carta completa, com
os textos longos. Ele sai de outra página, `vista-o-seu-ministerio/carta.html` (visual em `src/sections/carta.css`,
com o `@media print`), que não entra no site: só o servidor de desenvolvimento a mostra. Depois de mudar um texto da
carta, gere o PDF de novo com o `npm run dev` rodando:

```bash
npm run dev
```

e, em outro terminal (precisa do Playwright: `npm i -D playwright`):

```bash
node scripts/carta-pdf.mjs
```

O script avisa se alguma folha passou do tamanho da página; ele grava o PDF em `public/` (e em `dist/`, se existir). A
imagem que aparece quando o link é mandado no WhatsApp é `public/img/ministerio/og.jpg` (`OG` no `scripts/imagens.py`).

### Camisa nova

As fotos em `../loja/assets-source/<camisa>/<cor>-frente.png` e `<cor>-verso.png` (1080 × 1350, fundo
`#E8DFCB`), uma linha em `PECAS` do `scripts/imagens.py`, uma linha em `LISTA` do `src/data/pecas.js`, e a contagem
"12 camisas" no `index.html`.

## O que ainda falta

- Endereço do Instagram (hoje os links levam à página inicial do Instagram) e fotos de verdade do perfil: as 12 da
  seção "No Instagram" são as fotos da Carta Viva e recortes das fotos das camisas.
- Fotos com modelo das outras coleções (a Carta Viva já tem: Faith, Frutos do Espírito, Evangelho e Jesus está
  voltando) e o nome da coleção de cada camisa.
- "A mensagem por trás da arte" de cada camisa (hoje todas têm o mesmo texto sobre tecido e modelagem).
- Versículos de Jesus Vive, Venceu a Morte e Jesus Cristo, se existirem (os de Jesus está voltando, Marcos 13:32, e
  Faith, Mateus 17:20, vieram da própria estampa).
- Política de troca, e-mail e horário de atendimento (ficaram de fora para não inventar).
- Logo em arquivo (SVG): hoje é o nome escrito na fonte do site.
- Vista o seu Ministério: os nomes das 11 cores (os da página foram dados a partir da cartela).
