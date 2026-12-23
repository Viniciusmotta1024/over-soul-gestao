// Vista o seu Ministério (vista-o-seu-ministerio/index.html): a página do serviço para igrejas, ministérios e eventos.
// Usa a troca de página, o Lenis, a barra de rolagem e a entrada dos títulos da loja; a vitrine 3D das camisas
// (motion/vitrine3d.js, three.js) chega depois do texto, num import à parte. O orçamento monta a mensagem e abre o
// WhatsApp. O PDF da carta sai de outra página (carta.html, scripts/carta-pdf.mjs).
import './styles/tokens.css';
import './styles/base.css';
import './sections/ministerio.css';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { troca as makeTroca } from './motion/troca.js';
import { smoothScroll } from './motion/smooth.js';
import { textos } from './motion/textos.js';
import { scrollbar } from './motion/scrollbar.js';
import { WHATSAPP } from './data/pecas.js';

gsap.registerPlugin(ScrollTrigger);
window.__booted = true;

const html = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fonts = Promise.all([
  document.fonts.load('300 40px "General Sans"'),
  document.fonts.load('400 15px "General Sans"'),
]).catch(() => {});

// a ordem do anel: as cores se alternam
const ANEL = [
  'jesus-esta-voltando-preta', 'faith-branca', 'viver-e-cristo-verde', 'cristo-em-mim-azul',
  'frutos-do-espirito-preta', 'evangelho-branca', 'jesus-cristo-verde', 'venceu-a-morte-preta',
  'is-the-same-branca', 'jesus-vive-preta', 'jesus-cristo-branca', 'is-the-same-preta',
];

fonts.then(() => {
  const troca = makeTroca({ reduced });
  const lenis = reduced ? null : smoothScroll();
  scrollbar({ lenis });
  textos({ reduced });

  html.classList.add('motion-ready');
  requestAnimationFrame(() => requestAnimationFrame(() => html.classList.remove('is-booting')));
  troca.arrive(Promise.resolve());

  // os botões da capa chegam logo depois do título
  if (!reduced) gsap.from('.v-hero__go', { autoAlpha: 0, y: 18, duration: 1.1, ease: 'expo.out', delay: 0.55 });

  // nav: barra de vidro depois do primeiro scroll
  const solid = () => html.classList.toggle('nav-solid', (lenis ? lenis.scroll : scrollY) > 4);
  if (lenis) lenis.on('scroll', solid); else addEventListener('scroll', solid, { passive: true });
  solid();

  // âncoras: rolam com o Lenis, a seção logo abaixo da nav
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented) return;
    const el = document.querySelector(a.getAttribute('href'));
    if (!el) return;
    e.preventDefault();
    const navH = document.querySelector('.vnav').offsetHeight;
    const y = Math.max(0, el.getBoundingClientRect().top + scrollY - navH + 1);
    if (lenis) lenis.scrollTo(y, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
    history.replaceState(null, '', a.getAttribute('href'));
  });

  // passos: o que está no meio da tela acende
  document.querySelectorAll('.v-passos__l li').forEach((li) => {
    ScrollTrigger.create({
      trigger: li, start: 'top 62%', end: 'bottom 62%',
      onToggle: (self) => li.classList.toggle('is-on', self.isActive),
    });
  });

  // cartões: inclinam em 3D seguindo o mouse, com um brilho no ponto
  if (!reduced && matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('[data-tilt]').forEach((el) => {
      gsap.set(el, { transformPerspective: 900 });
      const rx = gsap.quickTo(el, 'rotationX', { duration: 0.9, ease: 'power3.out' });
      const ry = gsap.quickTo(el, 'rotationY', { duration: 0.9, ease: 'power3.out' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        ry((x - 0.5) * 14);
        rx((0.5 - y) * 12);
        el.style.setProperty('--mx', `${x * 100}%`);
        el.style.setProperty('--my', `${y * 100}%`);
      });
      el.addEventListener('pointerleave', () => { rx(0); ry(0); });
    });
  }

  // dúvidas: abrem e fecham deslizando
  document.querySelectorAll('.v-acc details').forEach((d) => {
    const sum = d.querySelector('summary');
    const box = d.querySelector('.v-acc__in');
    sum.addEventListener('click', (e) => {
      if (reduced) return;
      e.preventDefault();
      gsap.killTweensOf(box);
      if (!d.open) {
        d.open = true;
        gsap.fromTo(box, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: 0.7, ease: 'expo.out', clearProps: 'height,opacity' });
      } else {
        d.classList.add('is-closing');
        gsap.to(box, {
          height: 0, opacity: 0, duration: 0.45, ease: 'power3.inOut',
          onComplete: () => { d.open = false; d.classList.remove('is-closing'); gsap.set(box, { clearProps: 'height,opacity' }); },
        });
      }
    });
  });

  // vitrine 3D: three.js só depois do texto
  import('./motion/vitrine3d.js').then(({ vitrine }) => {
    const elAnel = document.querySelector('[data-vitrine="anel"]');
    const elGiro = document.querySelector('[data-vitrine="giro"]');
    const anel = vitrine(elAnel, {
      modo: 'anel', pecas: ANEL, reduced, lenis,
      onReady: () => elAnel.classList.add('is-3d'),
      // o anel fica na faixa entre os botões e o pé da capa (onde vai a dica de arrastar)
      area: () => {
        const topo = elAnel.getBoundingClientRect().top;
        const go = document.querySelector('.v-hero__go').getBoundingClientRect();
        const pe = matchMedia('(hover: hover)').matches ? 52 : 22;
        return { top: go.bottom - topo + 26, bottom: elAnel.clientHeight - pe };
      },
    });
    const giro = vitrine(elGiro, {
      modo: 'giro', pecas: ['jesus-esta-voltando-preta'], reduced, lenis,
      onReady: () => elGiro.classList.add('is-3d'),
    });
    if (!anel || !giro) { html.classList.add('no-3d'); return; }
    ScrollTrigger.create({
      trigger: '.v-hero', start: 'top top', end: 'bottom top',
      onUpdate: (self) => anel.setProgress(self.progress),
    });
    ScrollTrigger.create({
      trigger: '.v-passos', start: 'top 80%', end: 'bottom 40%',
      onUpdate: (self) => giro.setProgress(self.progress),
    });
  }).catch(() => html.classList.add('no-3d'));

  document.fonts.ready.then(() => ScrollTrigger.refresh());
});

// ---------- orçamento: monta a mensagem e abre o WhatsApp ----------
const form = document.querySelector('.v-form');
const previa = document.querySelector('.v-msg__b');

function mensagem() {
  const f = new FormData(form);
  const v = (k) => String(f.get(k) || '').trim();
  const linhas = [
    ['Nome', v('nome')],
    ['Igreja, ministério ou evento', v('grupo')],
    ['Quantidade', v('qtd')],
    ['Arte', v('arte')],
  ].filter(([, x]) => x).map(([k, x]) => `*${k}:* ${x}`);
  return ['Olá, OverSoul! Quero um orçamento do Vista o seu Ministério.', ...(linhas.length ? ['', ...linhas] : [])].join('\n');
}

function mostrar() {
  // a prévia mostra o negrito do WhatsApp como negrito
  previa.innerHTML = mensagem()
    .replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
    .replace(/\*(.+?)\*/g, '<b>$1</b>');
}
form.addEventListener('input', mostrar);
form.addEventListener('change', mostrar);
mostrar();

form.addEventListener('submit', (e) => {
  e.preventDefault();
  window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensagem())}`, '_blank', 'noopener');
});
