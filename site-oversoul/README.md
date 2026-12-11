# Site da OverSoul

Loja da OverSoul: capa com duas fotos lado a lado, catálogo com compra rápida, uma página por camisa, sacola que
fecha o pedido pelo WhatsApp e troca de página em quadrados. Feita com Vite, HTML, CSS e JavaScript puros, GSAP
e Lenis. A estrutura veio do modelo "argila"; as cores, as fotos e os textos são os da OverSoul (`../loja`).

No ar (endereço provisório da Hostinger): https://glad-greenyellow-alpaca-57.hostingersite.com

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
hostinger up dist --domain glad-greenyellow-alpaca-57.hostingersite.com
```

Quando o domínio próprio estiver ligado ao site na Hostinger, troque o domínio no comando acima.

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
| Fotos | `python3 scripts/imagens.py` lê `../loja/assets-source/` e grava `public/img/` (precisa de Pillow e numpy) |

Camisa nova: as fotos em `../loja/assets-source/<camisa>/<cor>-frente.png` e `<cor>-verso.png` (1080 × 1350, fundo
`#E8DFCB`), uma linha em `PECAS` do `scripts/imagens.py`, uma linha em `LISTA` do `src/data/pecas.js`, e a contagem
"12 camisas" no `index.html`.

## O que ainda falta

- Endereço do Instagram (hoje os links levam à página inicial do Instagram) e fotos de verdade do perfil: as 12 da
  seção "No Instagram" são recortes das fotos das camisas.
- Fotos com pessoas vestindo as camisas, para a capa e o catálogo.
- "A mensagem por trás da arte" de cada camisa (hoje todas têm o mesmo texto sobre tecido e modelagem).
- Versículos de Jesus Vive, Venceu a Morte, Jesus está voltando, Jesus Cristo e Faith, se existirem.
- Política de troca, e-mail e horário de atendimento (ficaram de fora para não inventar).
- Logo em arquivo (SVG): hoje é o nome escrito na fonte do site.
