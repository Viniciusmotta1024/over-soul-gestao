// Vista o seu Ministério (vista-o-seu-ministerio/index.html): a página do serviço para igrejas, ministérios e eventos.
// Usa a troca de página, o Lenis, a barra de rolagem e a entrada dos títulos da loja. Na capa, as fotos de cinco
// camisas da loja passam sozinhas, uma depois da outra, com uma fusão (paradas com movimento reduzido).
// O orçamento monta a mensagem e abre o WhatsApp. O PDF da carta sai de outra página (carta.html, scripts/carta-pdf.mjs).
import './styles/tokens.css';
import './styles/base.css';
import './sections/foot.css';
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

  // vitrine: as fotos das camisas passam a cada 4,5 s (só com a capa na tela); a legenda acompanha
  const fotos = [...document.querySelectorAll('.v-vit__f')];
  const nomeVit = document.querySelector('[data-vit-nome]');
  const refVit = document.querySelector('[data-vit-ref]');
  let atual = 0, timer = 0;
  const proxima = () => {
    fotos[atual].classList.remove('is-on');
    atual = (atual + 1) % fotos.length;
    fotos[atual].classList.add('is-on');
    nomeVit.textContent = fotos[atual].dataset.nome;
    refVit.textContent = fotos[atual].dataset.ref;
  };
  if (!reduced && fotos.length > 1) {
    new IntersectionObserver(([e]) => {
      clearInterval(timer);
      if (e.isIntersecting) timer = setInterval(proxima, 4500);
    }).observe(document.querySelector('[data-vitrine]'));
  }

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
