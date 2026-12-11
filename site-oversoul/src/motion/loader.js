// Abertura (o padrão da Vulto): tela da cor da página e só o logo no centro, grande, que nasce por uma máscara de borda
// macia da esquerda para a direita enquanto o desfoque limpa. Espera a primeira foto do hero (nunca menos de 1,2 s,
// no máximo 6 s) e voa para o lugar dele na nav enquanto o branco some, as fotos saem do desfoque e a nav entra.
import { gsap } from 'gsap';
import { EASE } from './ease.js';

const MIN_TIME = 1.2;
const MAX_WAIT = 6;

export function loader({ lenis, onReveal }) {
  const root = document.documentElement;
  const el = document.querySelector('.loader');
  const logo = document.querySelector('.nav .brand__in');
  const brand = logo.parentElement;
  const done = () => { root.classList.remove('is-loading'); el?.remove(); lenis?.start(); };
  if (!el || !root.classList.contains('is-loading')) { done(); onReveal?.(0); return; }

  lenis?.stop();
  history.scrollRestoration = 'manual';
  scrollTo(0, 0);
  const others = ['.nav__links', '.nav__icons'];
  gsap.set(others, { opacity: 0 });

  // o logo no centro da tela, grande
  const r = logo.getBoundingClientRect();
  const k = innerWidth <= 760 ? 2.1 : 2.6;
  gsap.set(logo, { transformOrigin: '50% 50%', x: innerWidth / 2 - (r.left + r.width / 2), y: innerHeight / 2 - (r.top + r.height / 2), scale: k });
  gsap.set(brand, { opacity: 1 });
  const mask = 'linear-gradient(90deg, #000 calc(var(--reveal) - 25%), transparent var(--reveal))';
  gsap.set(logo, { '--reveal': '0%', maskImage: mask, webkitMaskImage: mask, filter: 'blur(14px)' });
  const intro = gsap.timeline()
    .to(logo, { '--reveal': '125%', duration: 0.95, ease: 'power2.out' }, 0)
    .to(logo, { filter: 'blur(0px)', duration: 1.1, ease: EASE.out }, 0.05)
    .set(logo, { clearProps: 'maskImage,webkitMaskImage,filter,--reveal' });

  const first = document.querySelector(innerWidth <= 760 ? '.hero__f--1 img' : '.hero__f img');
  let loaded = false;
  (first.decode ? first.decode() : Promise.resolve()).catch(() => {}).then(() => { loaded = true; });
  const t0 = performance.now();
  const tick = () => {
    const t = (performance.now() - t0) / 1000;
    if (t < MIN_TIME || intro.isActive() || (!loaded && t < MAX_WAIT)) return;
    gsap.ticker.remove(tick);
    reveal();
  };
  gsap.ticker.add(tick);

  function reveal() {
    // o branco da abertura sai na hora: o hero por baixo também está branco (.hero.is-in) e as fotos saem do desfoque
    // sobre ele. A nav segue escura (html.is-intro) até as fotos cobrirem o branco e só então passa a branca (0,6 s).
    root.classList.add('is-intro');
    root.classList.remove('is-loading');
    el?.remove();
    gsap.timeline({ onComplete: done })
      .to(logo, { x: 0, y: 0, scale: 1, duration: 1.15, ease: EASE.linha, clearProps: 'transform' }, 0)
      .add(() => onReveal?.(0), 0.15)
      .add(() => root.classList.remove('is-intro'), 0.85)
      .to(others, { opacity: 1, duration: 0.8, ease: EASE.out, clearProps: 'opacity' }, 0.75);
  }
}
