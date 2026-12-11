// 02 Catálogo: cada linha de cards entra do desfoque por tempo quando chega na tela, da esquerda para a direita;
// hover troca o modelo pela peça sozinha e mostra os tamanhos (CSS): clicar num tamanho soma na sacola sem sair da
// página. Clicar na foto ou no nome abre a página da peça com a troca em quadrados (motion/troca.js).
import { gsap } from 'gsap';
import { onReach } from './reveal.js';
import { EASE } from './ease.js';

export function catalogo({ reduced, bag, sel = '.cat' }) {
  const sec = document.querySelector(sel);
  if (!sec) return;
  const cards = [...sec.querySelectorAll('.card')];
  const colOf = (card) => cards.filter((c) => c.offsetTop === card.offsetTop && c.offsetLeft < card.offsetLeft).length;
  cards.forEach((card) => {
    const parts = [card.querySelector('.card__media'), card.querySelector('.card__cap')];
    if (reduced) return;
    gsap.set(parts, { opacity: 0 });
    onReach(card, {
      start: 'top 94%',
      enter: () => {
        if (card._shown) return;
        card._shown = true;
        const d = colOf(card) * 0.08;
        gsap.fromTo(parts[0], { opacity: 0, filter: 'blur(18px)', y: 28 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: 1.25, ease: EASE.out, clearProps: 'filter,transform', delay: d, overwrite: true });
        gsap.fromTo(parts[1], { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 1, ease: EASE.out, delay: 0.16 + d, clearProps: 'transform', overwrite: true });
      },
      leave: () => { if (!card._shown) return; card._shown = false; gsap.to(parts, { opacity: 0, duration: 0.3, ease: EASE.in, overwrite: true }); },
    });
  });

  sec.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-add]');
    if (!b) return;
    e.preventDefault();
    bag.add(b.dataset.add, b.dataset.size);
    b.classList.remove('is-hit'); void b.offsetWidth; b.classList.add('is-hit');
  });
}
