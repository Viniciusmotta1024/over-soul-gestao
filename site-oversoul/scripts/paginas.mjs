// Gera, a partir de src/data/pecas.js:
//   - a grade do catálogo dentro do index.html (entre <!-- grade:inicio --> e <!-- grade:fim -->)
//   - os painéis (sacola, busca, conta, ajuda), os mesmos no início e nas peças (entre <!-- paineis:... -->)
//   - uma página estática por peça em peca/<slug>/index.html (endereço próprio que abre direto em qualquer hospedagem:
//     /peca/moletom-ziper-osso/ é uma pasta com index.html, sem rewrite nem .htaccess)
// Roda sozinho antes do dev e do build (package.json: predev/prebuild). Uso manual: node scripts/paginas.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { PECAS, ENTREGA, COLECAO, MARCA, WHATSAPP, money } from '../src/data/pecas.js';

// Instagram da marca: troque quando tiver o endereço (aparece no feed, no marquee das peças e no rodapé)
export const INSTAGRAM = 'https://www.instagram.com/';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const total = String(PECAS.length).padStart(2, '0');

// fotos de cada peça: com modelo (quando scripts/imagens.py achou as fotos em fonte/<coleção>/) e a camisa sozinha
const temModelo = (p) => existsSync(`public/img/peca/${p.slug}-modelo-costas.webp`);
const fotos = (p) => [
  ...(temModelo(p) ? [['modelo-costas', 'Modelo, costas'], ['modelo-frente', 'Modelo, frente']] : []),
  ['costas', 'Costas'],
  ['frente', 'Frente'],
];

// ---------- grade ----------
const card = (p) => `        <li class="card" data-slug="${p.slug}">
          <div class="card__media">
            <a class="card__fig" href="${p.url}" data-troca aria-label="${esc(p.nome)}, ${p.cor.toLowerCase()}, ${money(p.preco)}">
              <img class="card__img card__img--1" src="/img/grade/${p.slug}-${temModelo(p) ? 'modelo' : 'costas'}.webp" alt="${esc(p.alt)}, ${temModelo(p) ? 'com modelo' : 'costas'}" width="720" height="900" loading="lazy" decoding="async" />
              <img class="card__img card__img--2" src="/img/grade/${p.slug}-${temModelo(p) ? 'costas' : 'frente'}.webp" alt="" width="720" height="900" loading="lazy" decoding="async" />
            </a>
            <div class="card__quick"><span class="dim">Adicionar</span><span class="card__sizes">${p.tamanhos.map((t) => `<button type="button" data-add="${p.slug}" data-size="${t}">${t}</button>`).join('')}</span></div>
          </div>
          <a class="card__cap" href="${p.url}" data-troca tabindex="-1">
            <span class="card__name">${esc(p.nome)}</span>
            <span class="card__price dim">${p.cor} · ${money(p.preco)}</span>
          </a>
        </li>`;
const grade = `<!-- grade:inicio (gerado por scripts/paginas.mjs a partir de src/data/pecas.js; não editar à mão) -->
      <ul class="grade">
${PECAS.map(card).join('\n')}
      </ul>
      <!-- grade:fim -->`;

// ---------- painéis ----------
const TAMS = ['P', 'M', 'G', 'GG', 'G1'];
const MEDIDAS = [
  ['Oversize americana', ['Largura', '49', '52', '55', '58', '61'], ['Comprimento', '68', '70', '72', '74', '77'], ['Mangas', '21', '22', '23', '24', '25']],
];
const paineis = `<!-- paineis:inicio (gerado por scripts/paginas.mjs; não editar à mão) -->
  <aside class="panel panel--sacola" data-name="sacola" aria-label="Sacola" aria-hidden="true">
    <p class="panel__head"><span>Sacola</span><span class="bag__n dim">0 peças</span></p>
    <ul class="bag__list"><li class="bag__empty dim">Sua sacola está vazia.</li></ul>
    <p class="bag__total"><span>Total</span><span class="bag__sum">R$ 0</span></p>
    <a class="bag__go btn" href="https://wa.me/${WHATSAPP}" target="_blank" rel="noopener"><span class="pill__t" data-t="Finalizar pelo WhatsApp">Finalizar pelo WhatsApp</span></a>
  </aside>
  <aside class="panel panel--busca" data-name="busca" aria-label="Buscar" aria-hidden="true">
    <label class="busca__field"><span class="sr-only">Buscar camisa</span><input class="busca__in" type="search" placeholder="Buscar camisa" autocomplete="off" /></label>
    <ul class="busca__list">
${PECAS.map((p) => `      <li data-q="${esc(`${p.nome} ${p.cor} ${p.cat} ${p.ref || ''} ${p.colecao || ''}`.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''))}"><a href="${p.url}" data-troca><img src="/img/grade/${p.slug}-frente.webp" alt="" width="720" height="900" loading="lazy" decoding="async" /><span>${esc(p.nome)} <span class="dim">· ${p.cor.toLowerCase()}</span></span><span class="dim">${money(p.preco)}</span></a></li>`).join('\n')}
    </ul>
    <p class="busca__none dim" hidden>Nenhuma camisa com esse nome.</p>
  </aside>
  <aside class="panel panel--ajuda" data-name="ajuda" aria-label="Ajuda" aria-hidden="true">
    <section id="ajuda-pedido"><h3>Como pedir</h3><p class="dim">Escolha a camisa e o tamanho e ponha na sacola. Em “Finalizar pelo WhatsApp” a mensagem já abre pronta com o pedido: é só enviar. A gente confirma e combina com você o pagamento e a entrega.</p></section>
    <section id="ajuda-prazo"><h3>Prazo</h3><p class="dim">As camisas são feitas sob demanda: depois do pedido, a camisa e a estampa são produzidas e a arte é prensada na peça. São cerca de 15 dias do pedido até o envio. O tempo de entrega depende da sua cidade e a gente informa no WhatsApp.</p></section>
    <section id="ajuda-cuidados"><h3>Cuidados</h3><p class="dim">Lave do avesso, com água fria e sabão neutro. Evite alvejante e secadora, seque à sombra e não passe o ferro em cima da estampa.</p></section>
    <section id="ajuda-medidas"><h3>Tabela de medidas</h3><p class="dim">Em centímetros, com a camisa esticada na mesa: largura de uma axila à outra, comprimento do ombro à barra. As medidas podem variar 2 cm para mais ou para menos.</p>
${MEDIDAS.map(([t, ...rows]) => `      <table><caption>${t}</caption><thead><tr><th></th>${TAMS.map((t) => `<th>${t}</th>`).join('')}</tr></thead><tbody>${rows.map(([k, ...v]) => `<tr><th>${k}</th>${v.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`).join('\n')}
    </section>
  </aside>
  <p class="toast" role="status" aria-live="polite"></p>
  <!-- paineis:fim -->`;

const fill = (html, name, body) => {
  const re = new RegExp(`<!-- ${name}:inicio[\\s\\S]*?<!-- ${name}:fim -->`);
  if (!re.test(html)) throw new Error(`sem os marcadores ${name}`);
  return html.replace(re, body);
};
let index = readFileSync('index.html', 'utf8');
index = fill(index, 'grade', grade);
index = fill(index, 'paineis', paineis);
writeFileSync('index.html', index);

// ---------- páginas das peças ----------
const head = (p, primeira = fotos(p)[0][0]) => `<!doctype html>
<html lang="pt-BR" class="pg-peca">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(p.nome)} ${p.cor.toLowerCase()} · ${MARCA}</title>
  <meta name="description" content="${esc(p.desc)}" />
  <meta name="theme-color" content="#e8dfcb" />
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <link rel="preload" as="font" type="font/woff2" href="/src/fonts/general-sans-400.woff2" crossorigin />
  <link rel="preload" as="image" type="image/webp" href="/img/peca/${p.slug}-${primeira}.webp" imagesrcset="/img/peca/${p.slug}-${primeira}-800.webp 800w, /img/peca/${p.slug}-${primeira}.webp 1080w" imagesizes="(max-width: 760px) 100vw, min(40vw, 80svh, 660px)" />
  <script>
    // chegou por uma troca de página (motion/troca.js): a tela nasce coberta de branco e só faz a metade de descobrir
    (function () {
      var d = document.documentElement;
      try { if (sessionStorage.getItem('oversoul:troca')) d.classList.add('is-troca'); } catch (e) {}
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) d.classList.add('js-motion');
      d.classList.add('is-booting');
      setTimeout(function () { if (!window.__booted) d.classList.remove('js-motion', 'is-booting'); }, 5000);
    })();
  </script>
  <style>html.is-troca::after { content: ''; position: fixed; inset: 0; z-index: 300; background: #e8dfcb; } html.js-motion { background: #e8dfcb; } .is-booting *, .is-booting *::before, .is-booting *::after { transition: none !important; } .js-motion:not(.motion-ready) body > * { visibility: hidden; }</style>
  <script type="module" src="/src/peca.js"></script>
</head>`;

// recomendadas: as 4 seguintes na ordem do catálogo, primeiro as de outra categoria (o moletom puxa calça, camiseta, gorro)
const recs = (p, i) => {
  const rest = PECAS.slice(i + 1).concat(PECAS.slice(0, i));
  return [...rest.filter((q) => q.cat !== p.cat), ...rest.filter((q) => q.cat === p.cat)].slice(0, 4);
};
// marquee do feed antes do rodapé: as mesmas fotos do feed do início (lidas do index.html), duas vezes para emendar
const feedLis = readFileSync('index.html', 'utf8').match(/<ul class="feed__grid">([\s\S]*?)<\/ul>/)[1].trim().split('\n').map((l) => l.trim());
const feed = '\n          ' + feedLis.join('\n          ') + '\n        ';
const feedCopy = feed.replace(/<a /g, '<a tabindex="-1" ').replace(/alt="[^"]*"/g, 'alt=""');

const page = (p, i) => {
  const one = p.tamanhos.length === 1;
  const FOTOS = fotos(p);
  const sizes = (name) => p.tamanhos.map((t) => `<label class="size"><input type="radio" name="${name}" value="${t}"${one ? ' checked' : ''} /><span>${t}</span></label>`).join('');
  return `${head(p)}
<body data-slug="${p.slug}">
  <header class="pnav">
    <nav class="pnav__crumb" aria-label="Você está em"><a class="ul" href="/#catalogo" data-troca>Catálogo</a><span class="dim"> / </span><span class="dim">${esc(p.cat + 's')}</span></nav>
    <a class="brand" href="/" data-troca aria-label="${MARCA}, início"><span class="brand__in logo">${MARCA}</span></a>
    <div class="pnav__right">
      <a class="pnav__back ul" href="/#catalogo" data-troca>Voltar ao catálogo</a>
      <button class="nav__bag pnav__bag" type="button" data-panel="sacola" aria-label="Sacola, 0 peças" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8.5h14l-1 12H6l-1-12Z" /><path d="M8.8 8.5V7a3.2 3.2 0 0 1 6.4 0v1.5" /></svg><span>Sacola</span><b class="nav__count">0</b></button>
    </div>
  </header>

  <main class="peca">
    <aside class="peca__info">
      <div class="peca__top">
        <p class="peca__k dim" data-in>${esc(p.colecao || COLECAO)}${p.novo ? ' · Lançamento' : ''} · ${p.n}/${total}</p>
        <h1 class="peca__t" data-in>${esc(p.nome)}</h1>${p.ref ? `\n        <p class="peca__ref dim" data-in>${esc(p.ref)}</p>` : ''}
        <p class="peca__price" data-in>${money(p.preco)} <span class="dim">· ${p.cor.toLowerCase()}</span></p>
        <p class="peca__desc" data-in>${esc(p.desc)}</p>
      </div>
      <dl class="peca__ficha" data-in>
${p.ficha.map(([k, v]) => `        <div><dt class="dim">${k}</dt><dd>${esc(v)}</dd></div>`).join('\n')}
      </dl>
    </aside>

    <div class="peca__fotos" aria-label="Fotos da peça">
${FOTOS.map(([k, label], j) => `      <figure class="peca__foto" id="foto-${j + 1}">
        <img src="/img/peca/${p.slug}-${k}.webp" srcset="/img/peca/${p.slug}-${k}-800.webp 800w, /img/peca/${p.slug}-${k}.webp 1080w" sizes="(max-width: 760px) 100vw, min(40vw, 80svh, 660px)" alt="${esc(p.alt)}, ${label.toLowerCase()}" width="1080" height="1350"${j ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async" />
      </figure>`).join('\n')}
    </div>

    <aside class="peca__buy">
      <form class="peca__form" data-slug="${p.slug}">
        <fieldset class="peca__sizes" data-in>
          <legend><span>Tamanho</span><button class="ul dim" type="button" data-panel="ajuda" data-ajuda="medidas">Tabela de medidas</button></legend>
          <div class="sizes">${sizes('tam')}</div>
          <p class="peca__warn" aria-live="polite"></p>
        </fieldset>
        <button class="peca__add btn" type="submit" data-in><span class="pill__t" data-t="Adicionar à sacola · ${money(p.preco)}">Adicionar à sacola · ${money(p.preco)}</span></button>
      </form>
      <div class="peca__bottom">
        <dl class="peca__ship" data-in>
${ENTREGA.map(([k, v]) => `          <div><dt class="dim">${k}</dt><dd>${esc(v)}</dd></div>`).join('\n')}
        </dl>
        <ol class="peca__idx" aria-label="Fotos" data-in>
${FOTOS.map(([, label], j) => `          <li><a class="${j ? '' : 'is-on'}" href="#foto-${j + 1}" data-ir="${j}"><span>0${j + 1}</span>${label}</a></li>`).join('\n')}
        </ol>
      </div>
    </aside>
  </main>

  <section class="cat recs" aria-labelledby="recs-t">
    <div class="cat__head">
      <h2 class="cat__t" id="recs-t">Você também pode gostar</h2>
      <a class="cat__n ul is-line" href="/#catalogo" data-troca>Ver o catálogo</a>
    </div>
    <ul class="grade">
${recs(p, i).map(card).join('\n')}
    </ul>
  </section>

  <section class="mq" aria-labelledby="mq-t">
    <div class="mq__head">
      <h2 class="mq__t" id="mq-t">No Instagram</h2>
      <a class="mq__follow ul is-line" href="${INSTAGRAM}" target="_blank" rel="noopener">Seguir no Instagram</a>
    </div>
    <div class="mq__vp">
      <div class="mq__track">
        <ul class="mq__set">${feed}</ul>
        <ul class="mq__set" aria-hidden="true">${feedCopy}</ul>
      </div>
    </div>
  </section>

  <footer class="pfoot dim">
    <p>${MARCA} © 2026 · Mais que uma roupa, uma mensagem.</p>
    <p class="pfoot__links"><a class="ul" href="/vista-o-seu-ministerio/" data-troca>Vista o seu Ministério</a><a class="ul" href="https://wa.me/${WHATSAPP}" target="_blank" rel="noopener">Falar no WhatsApp</a></p>
  </footer>

  <!-- celular: tamanho e "Adicionar" numa barra fixa embaixo -->
  <div class="pbar" aria-label="Comprar">
    <p class="pbar__row"><span class="pbar__name">${esc(p.nome)}</span><span class="pbar__price">${money(p.preco)}</span></p>
    <div class="pbar__row">
      <div class="sizes sizes--bar">${sizes('tam-bar')}</div>
      <button class="pbar__add btn" type="button">Adicionar</button>
    </div>
  </div>
  <ol class="pdots" aria-hidden="true">${FOTOS.map((_, j) => `<li${j ? '' : ' class="is-on"'}></li>`).join('')}</ol>

  ${paineis}
</body>
</html>
`;
};

if (existsSync('peca')) rmSync('peca', { recursive: true });
PECAS.forEach((p, i) => {
  mkdirSync(`peca/${p.slug}`, { recursive: true });
  writeFileSync(`peca/${p.slug}/index.html`, page(p, i));
});
console.log(`grade com ${PECAS.length} peças; ${PECAS.length} páginas em peca/`);
