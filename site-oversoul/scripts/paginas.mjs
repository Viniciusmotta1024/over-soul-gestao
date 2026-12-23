// Gera, a partir de src/data/pecas.js:
//   - a grade do catálogo dentro do index.html (entre <!-- grade:inicio --> e <!-- grade:fim -->)
//   - os painéis (menu, sacola, busca, ajuda), os mesmos no início, nas peças e nas páginas de ajuda (<!-- paineis:... -->)
//   - a faixa de avisos do alto (<!-- aviso:... -->) e o rodapé (<!-- rodape:... -->), os mesmos em todas as páginas:
//     no index.html e no vista-o-seu-ministerio/index.html entre os marcadores, nas outras já no modelo
//   - uma página estática por peça em peca/<slug>/index.html (endereço próprio que abre direto em qualquer hospedagem:
//     /peca/moletom-ziper-osso/ é uma pasta com index.html, sem rewrite nem .htaccess)
//   - a central de ajuda (ajuda/index.html) e as políticas (politicas/<slug>/index.html), com os textos de DOCS
//     (scripts/docs.mjs)
// Roda sozinho antes do dev e do build (package.json: predev/prebuild). Uso manual: node scripts/paginas.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { PECAS, ENTREGA, COLECAO, MARCA, WHATSAPP, money } from '../src/data/pecas.js';
import { DOCS, PAGS, DATA, WA, FONE, tabela, MEDIDAS_TXT } from './docs.mjs';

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

// ---------- links ----------
// o endereço da própria página vira âncora (no início, /#catalogo é #catalogo; a própria página, #topo); os outros da
// loja levam data-troca (a troca de página em quadrados), os de fora abrem em outra aba
const rel = (href, aqui) => {
  const [p, h] = href.split('#');
  return p === aqui ? `#${h || 'topo'}` : href;
};
const lk = (href, txt, aqui, cls = 'ul') => {
  const r = rel(href, aqui);
  const extra = /^https?:/.test(r) ? ' target="_blank" rel="noopener"' : r.endsWith('.pdf') ? ' download' : r.startsWith('#') ? '' : ' data-troca';
  return `<a${cls ? ` class="${cls}"` : ''} href="${r}"${extra}>${txt}</a>`;
};
// os links de dentro dos textos das páginas de ajuda (scripts/docs.mjs)
const linksDoTexto = (html, aqui) => html.replace(/<a class="ul is-line" href="([^"]+)">/g, (_, href) => lk(href, '', aqui, 'ul is-line').replace(/<\/a>$/, ''));

const ICON = {
  busca: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.3" /><path d="m15.4 15.4 4.6 4.6" /></svg>',
  sacola: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8.5h14l-1 12H6l-1-12Z" /><path d="M8.8 8.5V7a3.2 3.2 0 0 1 6.4 0v1.5" /></svg>',
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h16" /><path d="M4 15h16" /></svg>',
};

// ---------- faixa de avisos (o alto de todas as páginas; sai com o primeiro scroll) ----------
const aviso = (aqui) => `<!-- aviso:inicio (gerado por scripts/paginas.mjs; não editar à mão) -->
  <div class="aviso">
    <p class="aviso__a">Camisas feitas sob demanda no Rio de Janeiro</p>
    <p class="aviso__b"><a href="${WA}" target="_blank" rel="noopener">Pedidos pelo WhatsApp <span class="aviso__fone">${FONE}</span></a></p>
    <p class="aviso__c">${lk('/ajuda/', 'Ajuda', aqui, '')}${lk('/politicas/trocas-e-devolucoes/', 'Trocas e devoluções', aqui, '')}</p>
  </div>
  <!-- aviso:fim -->`;

// ---------- nav das peças e das páginas de ajuda (a do início fica no index.html, sobre o hero) ----------
const pnav = (aqui) => `<header class="pnav">
    <nav class="pnav__links" aria-label="Loja">
      ${lk('/#catalogo', 'Catálogo', aqui)}
      ${lk('/vista-o-seu-ministerio/', 'Para igrejas', aqui, 'ul pnav__largo')}
      ${lk('/ajuda/', 'Ajuda', aqui)}
    </nav>
    <a class="brand" href="/" data-troca aria-label="${MARCA}, início"><span class="brand__in logo">${MARCA}</span></a>
    <div class="pnav__right">
      <button class="nav__i" type="button" data-panel="busca" aria-label="Buscar" aria-expanded="false">${ICON.busca}</button>
      <button class="nav__bag pnav__bag" type="button" data-panel="sacola" aria-label="Sacola, 0 peças" aria-expanded="false">${ICON.sacola}<span>Sacola</span><b class="nav__count">0</b></button>
      <button class="nav__i nav__menu" type="button" data-panel="menu" aria-label="Menu" aria-expanded="false">${ICON.menu}</button>
    </div>
  </header>`;

// ---------- rodapé (o mesmo em todas as páginas) ----------
const rodape = (aqui, { id = 'contato' } = {}) => `<!-- rodape:inicio (gerado por scripts/paginas.mjs; não editar à mão) -->
  <footer class="rod"${id ? ` id="${id}"` : ''}>
    <div class="rod__top">
      <div class="rod__marca">
        <a class="rod__logo logo" href="${rel('/', aqui)}"${rel('/', aqui) === '/' ? ' data-troca' : ''}>${MARCA}</a>
        <p class="rod__say">Mais que uma roupa, uma mensagem.</p>
        <p class="rod__txt">Camisas cristãs oversize, feitas sob demanda no Rio de Janeiro. Dúvida de tamanho ou de pedido? Fala com a gente.</p>
        <a class="btn rod__wa" href="${WA}" target="_blank" rel="noopener"><span class="pill__t" data-t="Falar no WhatsApp">Falar no WhatsApp</span></a>
      </div>
      <nav class="rod__cols" aria-label="Rodapé">
        <div class="rod__col">
          <h2 class="rod__h">Loja</h2>
          <ul>
            <li>${lk('/#catalogo', 'Catálogo', aqui)}</li>
            <li>${lk('/vista-o-seu-ministerio/', 'Vista o seu Ministério', aqui)}</li>
            <li>${lk('/vista-o-seu-ministerio/#orcamento', 'Orçamento para igrejas', aqui)}</li>
            <li>${lk('/vista-o-seu-ministerio/oversoul-vista-o-seu-ministerio.pdf', 'Carta de apresentação (PDF)', aqui)}</li>
          </ul>
        </div>
        <div class="rod__col">
          <h2 class="rod__h">Ajuda</h2>
          <ul>
            <li>${lk('/ajuda/#como-comprar', 'Como comprar', aqui)}</li>
            <li>${lk('/ajuda/#pagamento', 'Pagamento', aqui)}</li>
            <li>${lk('/ajuda/#prazos', 'Prazos de produção', aqui)}</li>
            <li>${lk('/ajuda/#medidas', 'Tabela de medidas', aqui)}</li>
            <li>${lk('/ajuda/#cuidados', 'Cuidados com a camisa', aqui)}</li>
          </ul>
        </div>
        <div class="rod__col">
          <h2 class="rod__h">Políticas</h2>
          <ul>
${PAGS.slice(1).map(([href, nome]) => `            <li>${lk(href, nome, aqui)}</li>`).join('\n')}
          </ul>
        </div>
        <div class="rod__col">
          <h2 class="rod__h">Atendimento</h2>
          <ul>
            <li>${lk(WA, `WhatsApp ${FONE}`, aqui)}</li>
            <li>${lk(INSTAGRAM, 'Instagram', aqui)}</li>
          </ul>
          <p class="rod__info">Pedidos pelo WhatsApp, com pagamento combinado na conversa. Produção sob demanda, cerca de 15 dias até o envio.</p>
        </div>
      </nav>
    </div>
    <div class="rod__base">
      <p>© 2026 ${MARCA} · Feita no Rio de Janeiro</p>
      <p>O pedido é fechado pelo WhatsApp: o site não faz cobranças nem pede dados de cartão.</p>
    </div>
  </footer>
  <!-- rodape:fim -->`;

// ---------- painéis ----------
const paineis = (aqui) => `<!-- paineis:inicio (gerado por scripts/paginas.mjs; não editar à mão) -->
  <aside class="panel panel--menu" data-name="menu" aria-label="Menu" aria-hidden="true">
    <nav class="menu__l" aria-label="Páginas">
      ${lk('/', 'Início', aqui, '')}
      ${lk('/#catalogo', 'Catálogo', aqui, '')}
      ${lk('/vista-o-seu-ministerio/', 'Vista o seu Ministério<span class="dim">Camisas para igrejas e eventos</span>', aqui, '')}
      ${lk('/ajuda/', 'Central de ajuda', aqui, '')}
    </nav>
    <p class="menu__k dim">Políticas</p>
    <ul class="menu__s">
${PAGS.slice(1).map(([href, nome]) => `      <li>${lk(href, nome, aqui)}</li>`).join('\n')}
    </ul>
    <a class="btn menu__wa" href="${WA}" target="_blank" rel="noopener"><span class="pill__t" data-t="Falar no WhatsApp">Falar no WhatsApp</span></a>
  </aside>
  <aside class="panel panel--sacola" data-name="sacola" aria-label="Sacola" aria-hidden="true">
    <p class="panel__head"><span>Sacola</span><span class="bag__n dim">0 peças</span></p>
    <ul class="bag__list"><li class="bag__empty dim">Sua sacola está vazia.</li></ul>
    <p class="bag__total"><span>Total</span><span class="bag__sum">R$ 0</span></p>
    <a class="bag__go btn" href="${WA}" target="_blank" rel="noopener"><span class="pill__t" data-t="Finalizar pelo WhatsApp">Finalizar pelo WhatsApp</span></a>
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
    <section id="ajuda-medidas"><h3>Tabela de medidas</h3><p class="dim">${MEDIDAS_TXT}</p>
${tabela()}
    </section>
    <p class="panel__mais">${lk('/ajuda/', 'Central de ajuda', aqui, 'ul is-line')}</p>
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
index = fill(index, 'aviso', aviso('/'));
index = fill(index, 'rodape', rodape('/'));
index = fill(index, 'paineis', paineis('/'));
writeFileSync('index.html', index);

// Vista o seu Ministério: a faixa e o rodapé (a nav e o resto da página ficam no próprio arquivo); #contato lá é a
// seção do fim
const VISTA = 'vista-o-seu-ministerio/index.html';
let vista = readFileSync(VISTA, 'utf8');
vista = fill(vista, 'aviso', aviso('/vista-o-seu-ministerio/'));
vista = fill(vista, 'rodape', rodape('/vista-o-seu-ministerio/', { id: '' }));
writeFileSync(VISTA, vista);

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
  ${aviso(p.url)}
  ${pnav(p.url)}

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

  ${rodape(p.url)}

  <!-- celular: tamanho e "Adicionar" numa barra fixa embaixo -->
  <div class="pbar" aria-label="Comprar">
    <p class="pbar__row"><span class="pbar__name">${esc(p.nome)}</span><span class="pbar__price">${money(p.preco)}</span></p>
    <div class="pbar__row">
      <div class="sizes sizes--bar">${sizes('tam-bar')}</div>
      <button class="pbar__add btn" type="button">Adicionar</button>
    </div>
  </div>
  <ol class="pdots" aria-hidden="true">${FOTOS.map((_, j) => `<li${j ? '' : ' class="is-on"'}></li>`).join('')}</ol>

  ${paineis(p.url)}
</body>
</html>
`;
};

if (existsSync('peca')) rmSync('peca', { recursive: true });
PECAS.forEach((p, i) => {
  mkdirSync(`peca/${p.slug}`, { recursive: true });
  writeFileSync(`peca/${p.slug}/index.html`, page(p, i));
});
// ---------- central de ajuda e políticas ----------
const doc = (d) => {
  const aqui = d.path;
  return `<!doctype html>
<html lang="pt-BR" class="pg-doc">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(d.t)} · ${MARCA}</title>
  <meta name="description" content="${esc(d.desc)}" />
  <meta name="theme-color" content="#e8dfcb" />
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <link rel="preload" as="font" type="font/woff2" href="/src/fonts/general-sans-300.woff2" crossorigin />
  <link rel="preload" as="font" type="font/woff2" href="/src/fonts/general-sans-400.woff2" crossorigin />
  <script>
    (function () {
      var d = document.documentElement;
      try { if (sessionStorage.getItem('oversoul:troca')) d.classList.add('is-troca'); } catch (e) {}
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) d.classList.add('js-motion');
      d.classList.add('is-booting');
      setTimeout(function () { if (!window.__booted) d.classList.remove('js-motion', 'is-booting'); }, 5000);
    })();
  </script>
  <style>html.is-troca::after { content: ''; position: fixed; inset: 0; z-index: 300; background: #e8dfcb; } html.js-motion { background: #e8dfcb; } .is-booting *, .is-booting *::before, .is-booting *::after { transition: none !important; } .js-motion:not(.motion-ready) body > * { visibility: hidden; }</style>
  <script type="module" src="/src/pagina.js"></script>
</head>
<body>
  ${aviso(aqui)}
  ${pnav(aqui)}

  <main class="doc" id="topo">
    <aside class="doc__lado">
      <nav class="doc__pags" aria-label="Ajuda e políticas">
        <p class="doc__k">Ajuda e políticas</p>
        <ul>
${PAGS.map(([href, nome]) => `          <li>${href === aqui ? `<a href="#topo" aria-current="page">${nome}</a>` : lk(href, nome, aqui, '')}</li>`).join('\n')}
        </ul>
      </nav>
      <nav class="doc__idx" aria-label="Nesta página">
        <p class="doc__k">Nesta página</p>
        <ol>
${d.secs.map(([id, h]) => `          <li><a href="#${id}">${h}</a></li>`).join('\n')}
        </ol>
      </nav>
    </aside>

    <article class="doc__txt">
      <header class="doc__cab">
        <p class="doc__k">${d.k}</p>
        <h1 class="doc__t">${d.t}</h1>
        <p class="doc__lead">${d.lead}</p>${d.data ? `\n        <p class="doc__data">Atualizada em ${DATA}</p>` : ''}
      </header>
${d.secs.map(([id, h, body]) => `      <section class="doc__sec" id="${id}">
        <h2>${h}</h2>
        ${linksDoTexto(body, aqui)}
      </section>`).join('\n')}
      <aside class="doc__fim">
        <p><b>Ficou alguma dúvida?</b> Fala com a gente no WhatsApp: ${FONE}.</p>
        <a class="btn" href="${WA}" target="_blank" rel="noopener"><span class="pill__t" data-t="Falar no WhatsApp">Falar no WhatsApp</span></a>
      </aside>
    </article>
  </main>

  ${rodape(aqui)}

  ${paineis(aqui)}
</body>
</html>
`;
};
['ajuda', 'politicas'].forEach((d) => { if (existsSync(d)) rmSync(d, { recursive: true }); });
DOCS.forEach((d) => {
  const dir = d.path.replace(/^\/|\/$/g, '');
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/index.html`, doc(d));
});

console.log(`grade com ${PECAS.length} peças; ${PECAS.length} páginas em peca/; ${DOCS.length} páginas de ajuda e políticas`);
