# Site da OverSoul

Loja da OverSoul: capa com duas fotos lado a lado, catálogo com compra rápida, uma página por camisa, sacola que
fecha o pedido pelo WhatsApp e troca de página em quadrados. Feita com Vite, HTML, CSS e JavaScript puros, GSAP
e Lenis. A estrutura veio do modelo "argila"; as cores, as fotos e os textos são os da OverSoul (`../loja`).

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

### Vista o seu Ministério (carta de apresentação)

Página própria em `lojaoversoul.com.br/vista-o-seu-ministerio/`, para igrejas, ministérios, eventos e empresas: a
carta, como funciona, a arte, o DTF, a camisa, exemplos e um formulário de orçamento que abre o WhatsApp com a
mensagem pronta. Os textos ficam em `vista-o-seu-ministerio/index.html`, o visual em `src/sections/ministerio.css` e o
formulário em `src/ministerio.js`.

A mesma página vira o PDF A4 de cinco folhas (o `@media print` do CSS), que fica em
`public/vista-o-seu-ministerio/oversoul-vista-o-seu-ministerio.pdf`. Depois de mudar um texto, gere o PDF de novo:

```bash
npm run build
```

```bash
npx vite preview --port 4173
```

e, em outro terminal (precisa do Playwright: `npm i -D playwright`):

```bash
node scripts/carta-pdf.mjs
```

O script avisa se alguma folha passou do tamanho da página; ele grava o PDF em `public/` e em `dist/`. A imagem que
aparece quando o link é mandado no WhatsApp é `public/img/ministerio/og.jpg` (`OG` no `scripts/imagens.py`).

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
- Vista o seu Ministério: quantidade mínima, valor da criação da arte, prazo de produção, forma de pagamento,
  modelos e cores de camisa disponíveis e como funciona a entrega (a página fala desses pontos sem números).
