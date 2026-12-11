// O catálogo da OverSoul, num lugar só. Quem lê: scripts/paginas.mjs (gera a grade do index.html e uma página
// estática por peça em peca/<slug>/index.html) e o JS das páginas (sacola, busca).
// Fotos (scripts/imagens.py): /img/grade/<slug>-costas|frente.webp e /img/peca/<slug>-costas|frente(-800).webp, a camisa
// sozinha no fundo #E8DFCB exato; e, para as peças que têm foto com modelo (fonte/<coleção>/), /img/grade/<slug>-modelo.webp
// e /img/peca/<slug>-modelo-costas|frente(-800).webp. scripts/paginas.mjs usa as de modelo quando os arquivos existem.
// Fonte dos dados: o site anterior da OverSoul (loja/src/data). Nada de preço, versículo ou texto inventado:
// o que falta está em PENDENCIAS.md.

export const COLECAO = 'Camisas';
export const WHATSAPP = '5521998959167';
export const MARCA = 'OverSoul';

// coluna da direita da página da peça
export const ENTREGA = [
  ['Prazo', 'Cerca de 15 dias até o envio'],
  ['Pedido', 'Fechado pelo WhatsApp'],
  ['Origem', 'Feita no Rio de Janeiro'],
];

const PRECO = 89.9;
const DESC = 'Oversize americana em algodão de 160 g/m², gola alta canelada e reforço de ombro a ombro. A palavra vai discreta na frente e inteira nas costas.';
const ficha = (cor) => [
  ['Tecido', '100% algodão, fio 30.1, 160 g/m²'],
  ['Modelagem', 'Oversize americana'],
  ['Gola', 'Alta canelada, 3 cm'],
  ['Cor', cor],
  ['Estampa', 'DTF'],
  ['Lavagem', 'Fria, do avesso'],
];

// cor: como aparece no nome da cor ("Camisa preta"); colecao: aparece na página da peça (sem ela, COLECAO).
// A ordem é a do catálogo: as coleções com foto de modelo primeiro, uma linha de quatro por coleção
const CARTA_VIVA = 'Carta Viva';
const LISTA = [
  { slug: 'faith-branca', nome: 'Faith', cor: 'Branca', ref: 'Mateus 17:20', colecao: CARTA_VIVA },
  { slug: 'frutos-do-espirito-preta', nome: 'Frutos do Espírito', cor: 'Preta', ref: 'Gálatas 5:22-23', colecao: CARTA_VIVA },
  { slug: 'evangelho-branca', nome: 'Evangelho', cor: 'Branca', ref: 'Romanos 1:16', colecao: CARTA_VIVA },
  { slug: 'jesus-esta-voltando-preta', nome: 'Jesus está voltando', cor: 'Preta', ref: 'Marcos 13:32', colecao: CARTA_VIVA },
  { slug: 'viver-e-cristo-verde', nome: 'Viver é Cristo', cor: 'Verde', ref: 'Filipenses 1:21' },
  { slug: 'is-the-same-preta', nome: 'Is The Same', cor: 'Preta', ref: 'Hebreus 13:8' },
  { slug: 'is-the-same-branca', nome: 'Is The Same', cor: 'Branca', ref: 'Hebreus 13:8' },
  { slug: 'jesus-vive-preta', nome: 'Jesus Vive', cor: 'Preta', novo: true },
  { slug: 'venceu-a-morte-preta', nome: 'Venceu a Morte', cor: 'Preta', novo: true },
  { slug: 'cristo-em-mim-azul', nome: 'Cristo em mim', cor: 'Azul', ref: 'Gálatas 2:20' },
  { slug: 'jesus-cristo-branca', nome: 'Jesus Cristo', cor: 'Branca' },
  { slug: 'jesus-cristo-verde', nome: 'Jesus Cristo', cor: 'Verde' },
];

export const PECAS = LISTA.map((p, i) => ({
  cat: 'Camisa',
  preco: PRECO,
  desc: DESC,
  ficha: ficha(p.cor),
  alt: `Camisa ${p.nome} ${p.cor.toLowerCase()}`,
  ...p,
  n: String(i + 1).padStart(2, '0'),
  tamanhos: p.tamanhos || ['P', 'M', 'G', 'GG', 'G1'],
  url: `/peca/${p.slug}/`,
}));

export const money = (v) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
