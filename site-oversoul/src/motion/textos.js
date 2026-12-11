// Títulos e frases com data-lines: as linhas sobem da máscara por tempo quando chegam na tela e descem ao voltar
// para baixo dela. Nunca presos ao scroll. Divididos e escondidos já na inicialização (entram uma vez só).
import { showLines, hideLines, split } from './split.js';
import { onReach } from './reveal.js';

export function textos({ reduced, root = document }) {
  root.querySelectorAll('[data-lines]').forEach((el) => {
    if (reduced) return;
    split(el);
    onReach(el, {
      start: 'top 90%',
      enter: () => showLines(el),
      leave: (d) => hideLines(el, { dir: d }),
    });
  });
}
