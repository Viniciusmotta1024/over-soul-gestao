// Vista o seu Ministério: a carta de apresentação (vista-o-seu-ministerio/index.html). Usa a troca de página, o
// Lenis, a barra de rolagem e a entrada dos títulos da loja; o formulário do orçamento monta a mensagem e abre o
// WhatsApp. O PDF sai desta mesma página impressa (ministerio.css, @media print; scripts/carta-pdf.mjs).
import './styles/tokens.css';
import './styles/base.css';
import './sections/ministerio.css';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EASE } from './motion/ease.js';
import { troca as makeTroca } from './motion/troca.js';
import { smoothScroll } from './motion/smooth.js';
import { textos } from './motion/textos.js';
import { scrollbar } from './motion/scrollbar.js';
import { onReach } from './motion/reveal.js';
import { WHATSAPP } from './data/pecas.js';

gsap.registerPlugin(ScrollTrigger);
window.__booted = true;

const html = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fonts = Promise.all([
  document.fonts.load('300 40px "General Sans"'),
  document.fonts.load('400 15px "General Sans"'),
]).catch(() => {});

fonts.then(() => {
  const troca = makeTroca({ reduced });
  const lenis = reduced ? null : smoothScroll();
  scrollbar({ lenis });
  textos({ reduced });

  // fotos: saem do desfoque quando chegam na tela (uma vez)
  if (!reduced) {
    document.querySelectorAll('[data-foto]').forEach((img) => {
      gsap.set(img, { opacity: 0, filter: 'blur(16px)' });
      onReach(img, {
        start: 'top 92%', once: true,
        enter: () => gsap.to(img, { opacity: 1, filter: 'blur(0px)', duration: 1.25, ease: EASE.out, clearProps: 'filter' }),
      });
    });
  }

  html.classList.add('motion-ready');
  requestAnimationFrame(() => requestAnimationFrame(() => html.classList.remove('is-booting')));

  // nav: fio embaixo depois do primeiro scroll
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
    const navH = document.querySelector('.mnav').offsetHeight;
    const y = Math.max(0, el.getBoundingClientRect().top + scrollY - navH + 1);
    if (lenis) lenis.scrollTo(y, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
    history.replaceState(null, '', a.getAttribute('href'));
  });

  const hero = document.querySelector('.m-hero__fotos img');
  troca.arrive(hero.decode ? hero.decode().catch(() => {}) : Promise.resolve());
  document.fonts.ready.then(() => ScrollTrigger.refresh());
});

// ---------- orçamento: monta a mensagem e abre o WhatsApp ----------
const form = document.querySelector('.m-form');
const tams = [...form.querySelectorAll('input[data-tam]')];
const out = form.querySelector('.m-total');
const warn = form.querySelector('.m-form__warn');
const n = (i) => Math.max(0, parseInt(i.value, 10) || 0);
const total = () => tams.reduce((s, i) => s + n(i), 0);

form.addEventListener('input', () => {
  const t = total();
  out.textContent = t ? `${t} ${t === 1 ? 'camisa' : 'camisas'}` : '';
  warn.textContent = '';
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = new FormData(form);
  const v = (k) => String(f.get(k) || '').trim();
  if (!v('nome')) {
    warn.textContent = 'Escreva o seu nome';
    form.elements.nome.focus();
    return;
  }
  const t = total();
  const porTam = tams.filter((i) => n(i)).map((i) => `${i.dataset.tam}: ${n(i)}`).join(', ');
  const linhas = [
    ['Nome', v('nome')],
    ['Igreja, ministério, evento ou empresa', v('grupo')],
    ['Cidade', v('cidade')],
    ['Para quando', v('quando')],
    ['Arte', v('arte')],
    ['Estampa', f.getAll('estampa').join(' e ')],
    ['Cor da camisa', v('cor')],
    ['Quantidade', t ? `${t} ${t === 1 ? 'camisa' : 'camisas'} (${porTam})` : ''],
    ['Ideia e observações', v('obs')],
  ].filter(([, x]) => x).map(([k, x]) => `*${k}:* ${x}`);
  const msg = ['Olá, OverSoul! Quero um orçamento do Vista o seu Ministério.', '', ...linhas].join('\n');
  window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
});
