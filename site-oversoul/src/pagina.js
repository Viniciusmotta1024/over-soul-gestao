// Central de ajuda e políticas (ajuda/, politicas/<slug>/, geradas por scripts/paginas.mjs): a nav, a sacola, a busca
// e o menu da loja, a troca de página e o Lenis. As âncoras (índice, links do texto, endereço com #) param com a seção
// logo abaixo da nav, e o índice marca a seção que está na tela.
import './styles/tokens.css';
import './styles/base.css';
import './sections/nav.css';
import './sections/paineis.css';
import './sections/doc.css';
import './sections/foot.css';

import { troca as makeTroca } from './motion/troca.js';
import { smoothScroll } from './motion/smooth.js';
import { paineis } from './motion/paineis.js';
import { sacola } from './motion/sacola.js';
import { scrollbar } from './motion/scrollbar.js';

window.__booted = true;

const html = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const troca = makeTroca({ reduced });
const lenis = reduced ? null : smoothScroll();
const panels = paineis({ lenis });
sacola({ reduced, panels });
scrollbar({ lenis });
html.classList.add('motion-ready');
requestAnimationFrame(() => requestAnimationFrame(() => html.classList.remove('is-booting')));

const navH = () => document.querySelector('.pnav').offsetHeight;
const alvo = (hash) => {
  if (!hash || hash === '#topo') return 0;
  const el = document.getElementById(decodeURIComponent(hash.slice(1)));
  return el ? Math.max(0, el.getBoundingClientRect().top + scrollY - navH() - 24) : null;
};
const ir = (y, imediato) => {
  if (lenis) lenis.scrollTo(y, imediato ? { immediate: true, force: true } : { duration: 1.2, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else scrollTo({ top: y, behavior: imediato || reduced ? 'auto' : 'smooth' });
};

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented) return;
  const y = alvo(a.getAttribute('href'));
  if (y == null) return;
  e.preventDefault();
  panels.close();
  ir(y);
  history.replaceState(null, '', a.getAttribute('href') === '#topo' ? location.pathname : a.getAttribute('href'));
});

const ready = Promise.all([
  document.fonts.load('300 40px "General Sans"'),
  document.fonts.load('400 15px "General Sans"'),
]).catch(() => {});
ready.then(() => {
  if (location.hash) {
    history.scrollRestoration = 'manual';
    const y = alvo(location.hash);
    if (y != null) ir(y, true);
  }
});
troca.arrive(ready);

// índice: a última seção cujo topo já passou de um terço da tela
const secs = [...document.querySelectorAll('.doc__sec')];
const idx = [...document.querySelectorAll('.doc__idx a')];
let on = -1;
const marca = () => {
  let k = 0;
  secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight / 3) k = i; });
  if (k === on) return;
  on = k;
  idx.forEach((a, i) => a.classList.toggle('is-on', i === k));
};
if (lenis) lenis.on('scroll', marca); else addEventListener('scroll', marca, { passive: true });
addEventListener('resize', marca);
marca();
