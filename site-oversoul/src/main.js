import './styles/tokens.css';
import './styles/base.css';
import './sections/nav.css';
import './sections/hero.css';
import './sections/cat.css';
import './sections/feed.css';
import './sections/foot.css';
import './sections/paineis.css';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './motion/ease.js';
import { troca as makeTroca } from './motion/troca.js';
import { smoothScroll } from './motion/smooth.js';
import { paineis } from './motion/paineis.js';
import { sacola } from './motion/sacola.js';
import { loader } from './motion/loader.js';
import { nav } from './motion/nav.js';
import { hero as makeHero } from './motion/hero.js';
import { catalogo } from './motion/catalogo.js';
import { feed } from './motion/feed.js';
import { textos } from './motion/textos.js';
import { scrollbar } from './motion/scrollbar.js';

gsap.registerPlugin(ScrollTrigger);
window.__booted = true;

const html = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fonts = Promise.all([
  document.fonts.load('300 40px "General Sans"'),
  document.fonts.load('400 15px "General Sans"'),
  document.fonts.load('500 15px "General Sans"'),
]).catch(() => {});

// onde cada âncora para: o título do catálogo 22 px abaixo da barra da nav
function targetY(hash) {
  if (!hash || hash === '#topo') return 0;
  const el = document.querySelector(hash);
  if (!el) return null;
  const navH = document.querySelector('.nav').offsetHeight;
  const ref = hash === '#catalogo' ? el.querySelector('.cat__head') : el;
  const y = ref.getBoundingClientRect().top + scrollY - (hash === '#catalogo' ? navH + 22 : navH);
  return Math.min(Math.max(0, y), html.scrollHeight - innerHeight);
}

fonts.then(() => {
  const troca = makeTroca({ reduced });
  const lenis = reduced ? null : smoothScroll();
  const panels = paineis({ lenis });
  const bag = sacola({ reduced, panels });
  const hero = makeHero({ reduced });
  catalogo({ reduced, bag });
  feed({ reduced });
  textos({ reduced });

  html.classList.add('motion-ready');
  requestAnimationFrame(() => requestAnimationFrame(() => html.classList.remove('is-booting')));
  scrollbar({ lenis });
  nav({ lenis });
  document.fonts.ready.then(() => ScrollTrigger.refresh());

  // âncoras: rolam com o Lenis (1,6 s) e fecham o painel aberto
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented) return;
    const y = targetY(a.getAttribute('href'));
    if (y == null) return;
    e.preventDefault();
    panels.close();
    if (lenis) lenis.scrollTo(y, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
    history.replaceState(null, '', a.getAttribute('href') === '#topo' ? location.pathname : a.getAttribute('href'));
  });

  const hash = location.hash;
  if (hash && hash !== '#topo') {
    history.scrollRestoration = 'manual';
    ScrollTrigger.refresh();
    const y = targetY(hash) ?? 0;
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y);
    hero.show();
    ScrollTrigger.update();
  } else {
    loader({ lenis, onReveal: () => hero.in() });
  }

  const first = document.querySelector(innerWidth <= 760 ? '.hero__f--1 img' : '.hero__f img');
  const ready = hash ? Promise.resolve() : (first.decode ? first.decode().catch(() => {}) : Promise.resolve());
  troca.arrive(ready);
});
