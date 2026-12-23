// Vista o seu Ministério (vista-o-seu-ministerio/index.html): a página do serviço para igrejas, ministérios e eventos.
// Usa a troca de página, o Lenis, a barra de rolagem e a entrada dos títulos da loja; a vitrine da capa
// (motion/cenarios3d.js, three.js) chega depois do texto, num import à parte: cinco camisas da loja, cada uma na frente
// de um cenário 3D sobre a sua mensagem, passando sozinhas até alguém escolher uma pelas miniaturas.
// O orçamento monta a mensagem e abre o WhatsApp. O PDF da carta sai de outra página (carta.html, scripts/carta-pdf.mjs).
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
  document.fonts.load('500 40px "General Sans"'),
]).catch(() => {});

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

  // o essencial e os passos chegam em sequência quando a lista entra na tela
  if (!reduced) {
    [['.v-ess__l', '.v-ess__i'], ['.v-passos__l', '.v-passos__l li'], ['.v-specs', '.v-specs li']].forEach(([lista, itens]) => {
      const els = gsap.utils.toArray(itens);
      gsap.set(els, { autoAlpha: 0, y: 34 });
      ScrollTrigger.create({
        trigger: lista, start: 'top 86%', once: true,
        onEnter: () => gsap.to(els, { autoAlpha: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08 }),
      });
    });
  }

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

  // vitrine: as camisas da loja, cada uma no seu cenário 3D (three.js só depois do texto)
  const elVit = document.querySelector('[data-vitrine]');
  const semTres = elVit.querySelector('.v-sem3d');
  const legenda = document.querySelector('.v-vit__n');
  const nomeVit = legenda.querySelector('[data-vit-nome]');
  const temaVit = legenda.querySelector('[data-vit-tema]');
  const botoes = [...document.querySelectorAll('.v-vit__b')];
  const pecasVit = botoes.map((b) => ({ cena: b.dataset.cena, foto: `/img/peca/${b.dataset.slug}-costas.webp` }));
  let vit = null;
  let atual = Math.max(0, botoes.findIndex((b) => b.getAttribute('aria-pressed') === 'true'));
  let roda = null; // passa sozinha para a próxima camisa até alguém escolher uma
  const escolhe = (i) => {
    atual = i;
    botoes.forEach((b, k) => { b.setAttribute('aria-pressed', String(k === i)); gsap.set(b, { '--p': 0 }); });
    nomeVit.textContent = botoes[i].dataset.nome;
    temaVit.textContent = botoes[i].dataset.tema;
    if (!reduced) gsap.fromTo(legenda, { y: 8, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, delay: 0.35, ease: 'expo.out' });
    if (vit) vit.mostra(i); else semTres.src = pecasVit[i].foto;
  };
  const gira = () => {
    roda?.kill();
    roda = gsap.fromTo(botoes[atual], { '--p': 0 }, {
      '--p': 1, duration: 7, ease: 'none',
      onComplete: () => { escolhe((atual + 1) % botoes.length); gira(); },
    });
  };
  const para = () => { roda?.kill(); roda = null; gsap.set(botoes[atual], { '--p': 0 }); };
  botoes.forEach((b, i) => b.addEventListener('click', () => {
    para();
    legenda.setAttribute('aria-live', 'polite'); // anuncia a troca só quando é a pessoa que escolhe
    if (i !== atual) escolhe(i);
  }));

  import('./motion/cenarios3d.js').then(({ cenarios3d }) => {
    vit = cenarios3d(elVit, {
      pecas: pecasVit, inicial: atual, reduced, lenis,
      onReady: () => elVit.classList.add('is-3d'),
      onArrasta: para,
    });
    if (!vit) { html.classList.add('no-3d'); return; }
    if (import.meta.env.DEV) window.__vitrine = { mostra: escolhe, para };
    ScrollTrigger.create({
      trigger: '.v-hero', start: 'top top', end: 'bottom top',
      onUpdate: (self) => vit.setProgress(self.progress),
      onToggle: (self) => { if (roda) self.isActive ? roda.resume() : roda.pause(); },
    });
    if (!reduced) gira();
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
    ['Cores', f.getAll('cor').join(', ')],
  ].filter(([, x]) => x).map(([k, x]) => `*${k}:* ${x}`);
  return ['Olá, OverSoul! Quero um orçamento do Vista o seu Ministério.', ...(linhas.length ? ['', ...linhas] : [])].join('\n');
}

const coresForm = document.querySelector('[data-cores-form]');
const coresTexto = coresForm.textContent;

function mostrar() {
  const cores = new FormData(form).getAll('cor');
  coresForm.textContent = cores.length ? cores.join(', ') : coresTexto;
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
