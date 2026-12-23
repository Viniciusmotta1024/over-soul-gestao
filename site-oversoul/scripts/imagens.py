"""Fotos da OverSoul -> public/img/ (rodar da raiz do projeto: python3 scripts/imagens.py; precisa de Pillow e numpy).

Duas entradas:
  1. A camisa sozinha: ../loja/assets-source/<camisa>/<cor>-frente.png e <cor>-verso.png (1080 x 1350, fundo liso
     #E8DFCB, camisa ao centro). O fundo é a cor da página (--bg em src/styles/tokens.css); o script confere que a
     borda de cada arquivo sai com essa cor exata, senão a emenda entre duas fotos aparece na página da peça.
  2. As fotos com modelo, por coleção: fonte/<coleção>/<slug>-costas.jpg e <slug>-frente.jpg (qualquer tamanho,
     de preferência quadradas ou verticais com 1350 px de altura ou mais). Basta pôr os arquivos com o slug da peça
     no nome: o script acha sozinho, e a peça passa a abrir com a pessoa no catálogo e na página.
As fotos não são redesenhadas nem retocadas: só enquadradas em 4:5 (o mesmo corte que a página faria), reduzidas
e convertidas para WebP.
Saída:
  grade/<slug>-costas|frente.webp, 720 x 900              -> catálogo, busca, recomendadas (a camisa sozinha)
  grade/<slug>-modelo.webp, 720 x 900                     -> catálogo, primeira foto do card (só com foto de modelo)
  peca/<slug>-costas|frente(-800).webp, 1080 x 1350/800   -> página da peça, a camisa sozinha
  peca/<slug>-modelo-costas|frente(-800).webp             -> página da peça, com modelo (só com foto de modelo)
  hero/corpo|perto.webp, 1400 x 1400; corpo-m.webp, 900 x 1800 -> díptico da capa (fotos com modelo de HERO)
  feed/feed-01..12.webp, 640 x 640                        -> grade do Instagram (provisória)
  ministerio/og.jpg, 1200 x 630                            -> prévia do link do Vista o seu Ministério (fotos de OG)
"""
from pathlib import Path
import numpy as np
from PIL import Image

BG = (232, 223, 203)  # #E8DFCB
SRC, FONTE, OUT = Path('../loja/assets-source'), Path('fonte'), Path('public/img')

# slug no site -> (pasta em assets-source/, cor)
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
# enquadramento das fotos com modelo: onde fica o centro do corte 4:5, de 0 (esquerda) a 1 (direita); 0.5 se não listado
CENTRO = {}
# capa: duas fotos com modelo da mesma camisa, (slug, lado). A da esquerda é a única no celular (corpo-m: o meio dela)
HERO = {'corpo': ('jesus-esta-voltando-preta', 'costas'), 'perto': ('jesus-esta-voltando-preta', 'frente')}
# prévia do link do Vista o seu Ministério (WhatsApp, redes): fotos com modelo lado a lado, cortadas pelo meio
OG = [('faith-branca', 'costas'), ('frutos-do-espirito-preta', 'costas'), ('jesus-esta-voltando-preta', 'costas')]
# feed provisório: ('modelo', slug, lado) é a foto com modelo inteira; (slug, lado) é a camisa sozinha recortada
FEED = [
    ('modelo', 'faith-branca', 'costas'), ('jesus-vive-preta', 'verso'), ('modelo', 'evangelho-branca', 'costas'),
    ('modelo', 'jesus-esta-voltando-preta', 'frente'), ('viver-e-cristo-verde', 'frente'), ('modelo', 'frutos-do-espirito-preta', 'costas'),
    ('modelo', 'evangelho-branca', 'frente'), ('venceu-a-morte-preta', 'verso'), ('modelo', 'faith-branca', 'frente'),
    ('modelo', 'jesus-esta-voltando-preta', 'costas'), ('cristo-em-mim-azul', 'frente'), ('modelo', 'frutos-do-espirito-preta', 'frente'),
]


def load(slug, lado):
    pasta, cor = PECAS[slug]
    im = Image.open(SRC / pasta / f'{cor}-{lado}.png').convert('RGB')
    assert im.size == (1080, 1350), (slug, lado, im.size)
    return im


def modelo(slug, lado):
    """A foto com modelo da peça (fonte/<coleção>/<slug>-<lado>.jpg|jpeg|png), ou None."""
    achadas = [f for ext in ('jpg', 'jpeg', 'png', 'webp') for f in FONTE.glob(f'*/{slug}-{lado}.{ext}')]
    if len(achadas) > 1:
        raise SystemExit(f'{slug}-{lado}: mais de um arquivo em fonte/ ({", ".join(map(str, achadas))})')
    return Image.open(achadas[0]).convert('RGB') if achadas else None


def quatro_por_cinco(im, cx=0.5):
    w, h = im.size
    if w * 5 > h * 4:  # mais larga que 4:5: corta dos lados
        cw = h * 4 // 5
        x = min(max(round(w * cx - cw / 2), 0), w - cw)
        return im.crop((x, 0, x + cw, h))
    ch = w * 5 // 4  # mais alta: corta em cima e embaixo, guardando a cabeça
    y = min(max(round((h - ch) * 0.3), 0), h - ch)
    return im.crop((0, y, w, y + ch))


def save(im, path, edge=True):
    path.parent.mkdir(parents=True, exist_ok=True)
    if not edge:  # foto com modelo e feed: a borda não emenda em nada
        im.save(path, 'WEBP', quality=80, method=6)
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


# arquivos de rodadas anteriores (nomes antigos, fotos de modelo que saíram) não ficam para trás
for pasta in ('grade', 'peca'):
    for f in (OUT / pasta).glob('*.webp'):
        f.unlink()

com_modelo = []
for slug in PECAS:
    verso, frente = load(slug, 'verso'), load(slug, 'frente')
    for nome, im in (('costas', verso), ('frente', frente)):
        save(fit(im, 720, 900), OUT / 'grade' / f'{slug}-{nome}.webp')
        save(im, OUT / 'peca' / f'{slug}-{nome}.webp')
        save(fit(im, 800, 1000), OUT / 'peca' / f'{slug}-{nome}-800.webp')
    fotos = {lado: modelo(slug, lado) for lado in ('costas', 'frente')}
    if not any(fotos.values()):
        continue
    if not all(fotos.values()):
        raise SystemExit(f'{slug}: falta a foto com modelo de {"costas" if fotos["frente"] else "frente"} em fonte/')
    com_modelo.append(slug)
    for lado, im in fotos.items():
        im = quatro_por_cinco(im, CENTRO.get(f'{slug}-{lado}', 0.5))
        assert im.size[0] >= 1080, f'{slug}-{lado}: pequena demais ({im.size[0]} px de largura no corte 4:5)'
        save(fit(im, 1080, 1350), OUT / 'peca' / f'{slug}-modelo-{lado}.webp', edge=False)
        save(fit(im, 800, 1000), OUT / 'peca' / f'{slug}-modelo-{lado}-800.webp', edge=False)
        if lado == 'costas':
            save(fit(im, 720, 900), OUT / 'grade' / f'{slug}-modelo.webp', edge=False)

# capa: as fotos inteiras (quadradas), porque o CSS as cobre na metade da tela com o topo preso, e a proporção da
# metade muda com a tela; no celular, uma fatia vertical do meio da foto da esquerda
for nome, (slug, lado) in HERO.items():
    im = modelo(slug, lado)
    s = min(im.size)
    sq = im.crop(((im.width - s) // 2, 0, (im.width + s) // 2, s))  # quadrado preso no topo: a cabeça fica
    save(fit(sq, 1400, 1400), OUT / 'hero' / f'{nome}.webp', edge=False)
    if nome == 'corpo':
        save(fit(sq.crop((s // 4, 0, s - s // 4, s)), 900, 1800), OUT / 'hero' / 'corpo-m.webp', edge=False)
for velho in ('perto-m.webp',):
    (OUT / 'hero' / velho).unlink(missing_ok=True)

# feed provisório: fotos com modelo (quadradas, inteiras) e camisas recortadas em quadrado
for i, item in enumerate(FEED, 1):
    if item[0] == 'modelo':
        im = modelo(item[1], item[2])
        s = min(im.size)
        sq = im.crop(((im.width - s) // 2, (im.height - s) // 2, (im.width + s) // 2, (im.height + s) // 2))
    else:
        sq = load(*item).crop((175, 325, 905, 1055))
    save(fit(sq, 640, 640), OUT / 'feed' / f'feed-{i:02d}.webp', edge=False)

# prévia do link: cada foto numa faixa vertical do meio (1200 / len(OG) x 630), em JPEG (o WebP não abre em toda prévia)
og = Image.new('RGB', (1200, 630), BG)
w = 1200 // len(OG)
for i, (slug, lado) in enumerate(OG):
    im = modelo(slug, lado)
    cw = round(im.height * w / 630)
    x0 = (im.width - cw) // 2
    og.paste(fit(im.crop((x0, 0, x0 + cw, im.height)), w, 630), (i * w, 0))
(OUT / 'ministerio').mkdir(parents=True, exist_ok=True)
og.save(OUT / 'ministerio' / 'og.jpg', quality=84, optimize=True, progressive=True)

print(f'{len(PECAS)} camisas ({len(com_modelo)} com modelo: {", ".join(com_modelo)}), capa e {len(FEED)} quadrados do feed em {OUT}/')
