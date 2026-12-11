"""Fotos da OverSoul -> public/img/ (rodar da raiz do projeto: python3 scripts/imagens.py; precisa de Pillow e numpy).

Entrada: ../loja/assets-source/<camisa>/<cor>-frente.png e <cor>-verso.png (1080 x 1350, fundo liso #E8DFCB, camisa ao centro).
As fotos não são redesenhadas nem ampliadas: só recortadas, reduzidas e convertidas para WebP. O fundo das fotos é
a cor da página (--bg em src/styles/tokens.css); o script confere que a borda de cada arquivo sai com essa cor exata,
senão a emenda entre duas fotos aparece na página da peça.
Saída:
  grade/<slug>-modelo.webp (verso) e grade/<slug>-frente.webp, 720 x 900  -> catálogo, busca, recomendadas
  peca/<slug>-modelo|frente(-800).webp, 1080 x 1350 e 800 x 1000         -> página da peça (verso, frente)
  hero/corpo|perto(-m).webp                                               -> díptico da capa
  feed/feed-01..12.webp, 640 x 640                                        -> grade do Instagram (provisória)
"""
from pathlib import Path
import numpy as np
from PIL import Image

BG = (232, 223, 203)  # #E8DFCB
SRC, OUT = Path('../loja/assets-source'), Path('public/img')

# slug no site -> (pasta em fonte/, cor)
PECAS = {
    'viver-e-cristo-verde': ('viver-e-cristo', 'verde'),
    'is-the-same-preta': ('is-the-same', 'preto'),
    'is-the-same-branca': ('is-the-same', 'branco'),
    'jesus-vive-preta': ('jesus-vive', 'preto'),
    'venceu-a-morte-preta': ('venceu-a-morte', 'preto'),
    'jesus-esta-voltando-preta': ('jesus-esta-voltando', 'preto'),
    'cristo-em-mim-azul': ('cristo-em-mim', 'azul'),
    'frutos-do-espirito-preta': ('frutos-do-espirito', 'preto'),
    'jesus-cristo-branca': ('jesus-cristo', 'branco'),
    'jesus-cristo-verde': ('jesus-cristo', 'verde'),
    'evangelho-branca': ('evangelho', 'branco'),
    'faith-branca': ('faith', 'branco'),
}
HERO = {'corpo': 'jesus-vive-preta', 'perto': 'venceu-a-morte-preta'}
FEED = [
    ('jesus-vive-preta', 'verso'), ('viver-e-cristo-verde', 'frente'), ('evangelho-branca', 'verso'),
    ('frutos-do-espirito-preta', 'verso'), ('cristo-em-mim-azul', 'frente'), ('is-the-same-branca', 'verso'),
    ('faith-branca', 'frente'), ('jesus-esta-voltando-preta', 'verso'), ('jesus-cristo-verde', 'verso'),
    ('venceu-a-morte-preta', 'frente'), ('cristo-em-mim-azul', 'verso'), ('is-the-same-preta', 'verso'),
]


def load(slug, lado):
    pasta, cor = PECAS[slug]
    im = Image.open(SRC / pasta / f'{cor}-{lado}.png').convert('RGB')
    assert im.size == (1080, 1350), (slug, lado, im.size)
    return im


def save(im, path, edge=True):
    path.parent.mkdir(parents=True, exist_ok=True)
    if not edge:  # o feed é quadrado recortado: a borda não emenda em nada
        im.save(path, 'WEBP', quality=82, method=6)
        return
    for q in (84, 86, 82, 88, 80, 90, 78, 92, 76):
        im.save(path, 'WEBP', quality=q, method=6)
        a = np.asarray(Image.open(path).convert('RGB'))
        edge = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
        if np.all(edge == BG):
            return
    im.save(path, 'WEBP', lossless=True, quality=100, method=6)  # último recurso: sem perda
    a = np.asarray(Image.open(path).convert('RGB'))
    if np.all(np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]) == BG):
        print(f'  {path}: sem perda')
        return
    raise SystemExit(f'{path}: a borda não sai em #E8DFCB exato')


def fit(im, w, h):
    return im.resize((w, h), Image.LANCZOS)


for slug in PECAS:
    verso, frente = load(slug, 'verso'), load(slug, 'frente')
    for nome, im in (('modelo', verso), ('frente', frente)):
        save(fit(im, 720, 900), OUT / 'grade' / f'{slug}-{nome}.webp')
        save(im, OUT / 'peca' / f'{slug}-{nome}.webp')
        save(fit(im, 800, 1000), OUT / 'peca' / f'{slug}-{nome}-800.webp')

# capa: à esquerda a camisa inteira; à direita outra, mais de perto. No celular, só a da esquerda, com mais fundo em
# cima e embaixo (a tela é mais alta que a foto)
corpo = load(HERO['corpo'], 'verso')
save(corpo, OUT / 'hero' / 'corpo.webp')
perto = load(HERO['perto'], 'verso').crop((170, 230, 910, 1155))  # 740 x 925, 4:5
save(perto, OUT / 'hero' / 'perto.webp')
save(fit(perto, 720, 900), OUT / 'hero' / 'perto-m.webp')
tall = Image.new('RGB', (900, 1800), BG)
tall.paste(fit(corpo, 900, 1125), (0, 300))
save(tall, OUT / 'hero' / 'corpo-m.webp')

# feed provisório: a camisa recortada em quadrado
for i, (slug, lado) in enumerate(FEED, 1):
    sq = load(slug, lado).crop((175, 325, 905, 1055))
    save(fit(sq, 640, 640), OUT / 'feed' / f'feed-{i:02d}.webp', edge=False)

print(f'{len(PECAS)} camisas, capa e {len(FEED)} quadrados do feed em {OUT}/')
