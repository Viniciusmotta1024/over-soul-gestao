// 01 Hero: as duas fotos descem mais devagar que a página, cada uma num ritmo (a da esquerda fica mais para trás),
// o que separa os dois planos do díptico. Preso ao scroll (é imagem, não texto). Entrada: as fotos saem do desfoque
// sobre o branco (.hero.is-in), então o marrom da parede chega com elas, devagar, e não num corte do branco.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EASE } from './ease.js';

export function hero({ reduced }) {
  const sec = document.querySelector('.hero');
  const imgs = [...sec.querySelectorAll('.hero__f img')];
  const buy = sec.querySelector('.hero__buy');
  if (!reduced) {
    // deslocamento ao fim do hero, em % da altura da foto (a sobra em cima é 2,5% da figura = 2,3% da foto)
    const rates = [2.2, 1.1];
    imgs.forEach((img, i) => {
      gsap.to(img, {
        yPercent: rates[i], ease: 'none',
        scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom top', scrub: true },
      });
    });
    gsap.set(imgs, { opacity: 0 });
    gsap.set(buy, { opacity: 0 });
    sec.classList.add('is-in');
  }
  return {
    /** entrada (depois da abertura, ou direto) */
    in({ delay = 0 } = {}) {
      if (reduced) return;
      // opacidade numa curva suave dos dois lados (sem o salto do expo), desfoque e escala assentando mais devagar
      const tl = gsap.timeline({ delay, onComplete: () => sec.classList.remove('is-in') });
      tl.fromTo(imgs, { opacity: 0 }, { opacity: 1, duration: 1.5, ease: 'power1.inOut', stagger: 0.2 }, 0)
        .fromTo(imgs, { filter: 'blur(30px)', scale: 1.08 }, { filter: 'blur(0px)', scale: 1, duration: 2.3, ease: 'power3.out', stagger: 0.2, clearProps: 'filter,scale' }, 0)
        .fromTo(buy, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 1.1, ease: EASE.out, clearProps: 'transform' }, 1.1);
    },
    show() { gsap.set([...imgs, buy], { opacity: 1, clearProps: 'filter,scale' }); sec.classList.remove('is-in'); },
  };
}
