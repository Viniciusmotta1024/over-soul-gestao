// 03 Feed: os quadrados saem do desfoque em cascata (linha por linha, da esquerda para a direita) quando a grade chega
// na tela; saem de uma vez ao voltar para baixo dela.
import { gsap } from 'gsap';
import { onReach } from './reveal.js';
import { EASE } from './ease.js';

export function feed({ reduced }) {
  const grid = document.querySelector('.feed__grid');
  const tiles = [...grid.querySelectorAll('a')];
  const follow = document.querySelector('.feed__follow');
  if (reduced) return;
  gsap.set([...tiles, follow], { opacity: 0 });
  onReach(grid, {
    start: 'top 88%',
    enter: () => {
      const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
      gsap.fromTo(tiles, { opacity: 0, filter: 'blur(14px)', y: 20 }, {
        opacity: 1, filter: 'blur(0px)', y: 0, duration: 1.1, ease: EASE.out, overwrite: true, clearProps: 'filter,transform',
        delay: (i) => ((i % cols) + Math.floor(i / cols)) * 0.06,
      });
      gsap.fromTo(follow, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.9, ease: EASE.out, delay: 0.2, overwrite: true });
    },
    leave: () => gsap.to([...tiles, follow], { opacity: 0, duration: 0.3, ease: EASE.in, overwrite: true }),
  });
}
