# Site da OverSoul

Loja da OverSoul: capa com duas fotos lado a lado, catálogo com compra rápida, uma página por camisa, sacola que
fecha o pedido pelo WhatsApp e troca de página em quadrados, mais a Central de ajuda e as políticas da loja. Feita
com Vite, HTML, CSS e JavaScript puros, GSAP e Lenis. A estrutura veio do modelo "argila"; as cores, as fotos e os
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
grade do catálogo, a faixa de avisos, o rodapé e os painéis no `index.html` (e a faixa e o rodapé no Vista o seu
Ministério), uma página por camisa em `peca/<slug>/index.html` e as páginas de ajuda e políticas em `ajuda/` e
`politicas/<slug>/`. Essas pastas são geradas: não edite à mão.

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
| WhatsApp dos pedidos | `WHATSAPP` em `src/data/pecas.js` (a faixa de avisos, o rodapé, o menu e as páginas de ajuda leem dele) |
| Prazo, pedido e origem (coluna da direita da camisa) | `ENTREGA` em `src/data/pecas.js` |
| Central de ajuda e políticas (trocas, envio, privacidade, termos), a data "Atualizada em" e a tabela de medidas | `DOCS`, `DATA` e `MEDIDAS_TXT` em `scripts/docs.mjs` |
| Faixa de avisos do alto, rodapé, menu e painel de ajuda | `aviso`, `rodape` e `paineis` em `scripts/paginas.mjs` |
| Instagram | `INSTAGRAM` em `scripts/paginas.mjs` e os links do feed no `index.html` |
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
curta de propósito: no alto, as fotos de cinco camisas da loja passando uma depois da outra (a cada 4,5 s, só com a
capa na tela; paradas com movimento reduzido); depois, "O essencial" numa faixa escura com os números que importam
(pedido mínimo, prazo, valor da arte, arte pronta, pagamento e entrega), como funciona em quatro passos, a camisa
(fotos reais, ficha e medidas), as dúvidas e um orçamento de poucos toques que abre o WhatsApp com a mensagem pronta.
Os textos ficam em `vista-o-seu-ministerio/index.html`, o visual em `src/sections/ministerio.css` e o formulário e as
animações em `src/ministerio.js`.

As camisas da capa são as `<img class="v-vit__f">` do `index.html`, com o nome e a legenda em `data-nome` e
`data-ref`: para trocar uma, troque a foto (`public/img/peca/<slug>-costas.webp`) e os dois textos. As cores ficam na
lista de bolinhas `.v-cor` do formulário e na carta.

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

### Ajuda e políticas

A Central de ajuda (`/ajuda/`) e as quatro políticas (`/politicas/trocas-e-devolucoes/`, `envio-e-entrega/`,
`privacidade/` e `termos-de-uso/`) saem dos textos de `scripts/docs.mjs`: cada página é uma entrada em `DOCS`, com o
título, a frase de abertura e as seções (`[id, título, html]`; o `id` vira o endereço com `#`). Os textos usam só o que
a OverSoul confirmou e o que a lei já garante (Código de Defesa do Consumidor e LGPD). Ao mudar um texto, mude também
`DATA` ("Atualizada em"). Os links do rodapé, do menu e da faixa de avisos estão em `scripts/paginas.mjs`.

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
- Dados da empresa para o rodapé: razão social e CNPJ (ou nome e CPF), endereço físico e e-mail. O Decreto
  7.962/2013 (art. 2) pede que a loja on-line mostre isso em lugar fácil de ver; hoje o rodapé só tem o WhatsApp.
- Horário de atendimento.
- Regras da loja que as políticas deixaram em aberto para não inventar: se troca de tamanho é aceita (e em quanto
  tempo), quem paga o frete de uma troca que não é defeito, as formas de pagamento da loja (Pix, cartão, parcelas),
  se a loja também envia pelo Melhor Envio (como no Vista o seu Ministério) e se tem retirada no Rio. Com isso, as
  páginas `scripts/docs.mjs` ficam completas.
- Uma leitura das políticas pela OverSoul (de preferência com um advogado ou contador) antes de tratá-las como
  definitivas.
- Logo em arquivo (SVG): hoje é o nome escrito na fonte do site.
- Vista o seu Ministério: os nomes das 11 cores (os da página foram dados a partir da cartela).
