import './styles/tokens.css';
import './styles/base.css';
import './sections/nav.css';
import './sections/cat.css';
import './sections/paineis.css';
import './sections/peca.css';
import './sections/foot.css';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EASE } from './motion/ease.js';
import { troca as makeTroca } from './motion/troca.js';
import { smoothScroll } from './motion/smooth.js';
import { paineis } from './motion/paineis.js';
import { sacola } from './motion/sacola.js';
import { catalogo } from './motion/catalogo.js';
import { scrollbar } from './motion/scrollbar.js';

gsap.registerPlugin(ScrollTrigger);
window.__booted = true;

const html = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const troca = makeTroca({ reduced });
const lenis = reduced ? null : smoothScroll();
const panels = paineis({ lenis });
const bag = sacola({ reduced, panels });
scrollbar({ lenis });
catalogo({ reduced, bag, sel: '.recs' });

// os textos dos lados: escondidos já na inicialização, sobem quando a página descobre
const ins = [...document.querySelectorAll('[data-in]')];
if (!reduced) gsap.set(ins, { opacity: 0, y: 16 });
html.classList.add('motion-ready');
requestAnimationFrame(() => requestAnimationFrame(() => html.classList.remove('is-booting')));

const first = document.querySelector('.peca__foto img');
const ready = Promise.all([
  document.fonts.load('300 40px "General Sans"'),
  document.fonts.load('400 15px "General Sans"'),
  first.decode ? first.decode().catch(() => {}) : Promise.resolve(),
]).catch(() => {});
const wasTroca = html.classList.contains('is-troca');
troca.arrive(ready);
ready.then(() => {
  ScrollTrigger.refresh();
  if (!reduced) gsap.to(ins, { opacity: 1, y: 0, duration: 1.1, ease: EASE.out, stagger: 0.06, delay: wasTroca ? 0.12 : 0, clearProps: 'transform' });
});

// tamanho: a coluna e a barra do celular são o mesmo estado
const form = document.querySelector('.peca__form');
const slug = form.dataset.slug;
const radios = [...document.querySelectorAll('input[name="tam"], input[name="tam-bar"]')];
const warn = form.querySelector('.peca__warn');
const chosen = () => radios.find((r) => r.checked)?.value;
radios.forEach((r) => r.addEventListener('change', () => {
  radios.forEach((o) => { o.checked = o.value === r.value; });
  warn.textContent = '';
}));
function add() {
  const size = chosen();
  if (!size) {
    warn.textContent = 'Escolha o tamanho';
    document.querySelectorAll('.sizes').forEach((s) => { s.classList.remove('is-shake'); void s.offsetWidth; s.classList.add('is-shake'); });
    return;
  }
  bag.add(slug, size);
}
form.addEventListener('submit', (e) => { e.preventDefault(); add(); });
document.querySelector('.pbar__add')?.addEventListener('click', add);

// índice das fotos: a foto que está no meio da tela
const figs = [...document.querySelectorAll('.peca__foto')];
const idx = [...document.querySelectorAll('.peca__idx a')];
const dots = [...document.querySelectorAll('.pdots li')];
let on = -1;
function track() {
  let k = 0;
  figs.forEach((f, i) => { if (f.getBoundingClientRect().top < innerHeight / 2) k = i; });
  if (k === on) return;
  on = k;
  idx.forEach((a, i) => a.classList.toggle('is-on', i === k));
  dots.forEach((d, i) => d.classList.toggle('is-on', i === k));
}
if (lenis) lenis.on('scroll', track); else addEventListener('scroll', track, { passive: true });
addEventListener('resize', track);
track();
idx.forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  const fig = figs[+a.dataset.ir];
  const navH = document.querySelector('.pnav').offsetHeight;
  const y = fig.getBoundingClientRect().top + scrollY - (+a.dataset.ir === 0 ? fig.offsetTop : navH);
  if (lenis) lenis.scrollTo(Math.max(0, y), { duration: 1.4 });
  else scrollTo({ top: Math.max(0, y) });
}));
