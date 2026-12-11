// Sacola: a mesma no início e nas páginas das peças. Guarda as peças no localStorage (sobrevive à troca de página;
// sem localStorage, vale só na página aberta). O painel (motion/paineis.js) mostra a lista, o total e o pedido pronto
// para mandar no WhatsApp (não há checkout: a marca pequena fecha a venda na conversa).
import { gsap } from 'gsap';
import { PECAS, MARCA, WHATSAPP, money } from '../data/pecas.js';

const KEY = 'oversoul:sacola';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };

export function sacola({ reduced = false, panels } = {}) {
  const counts = [...document.querySelectorAll('.nav__count')];
  const btns = [...document.querySelectorAll('[data-panel="sacola"]')];
  const toast = document.querySelector('.toast');
  const bag = document.querySelector('.panel--sacola');
  const list = bag.querySelector('.bag__list');
  const go = bag.querySelector('.bag__go');
  let items = read(), toastT;

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {} };
  const word = (n) => `${n} ${n === 1 ? 'peça' : 'peças'}`;
  function render() {
    const n = items.length;
    const sum = items.reduce((t, it) => t + it.price, 0);
    counts.forEach((c) => { c.textContent = n; });
    btns.forEach((b) => b.setAttribute('aria-label', `Sacola, ${word(n)}`));
    bag.querySelector('.bag__n').textContent = word(n);
    bag.querySelector('.bag__sum').textContent = money(sum);
    list.innerHTML = n
      ? items.map((it, i) => `<li><span>${it.name} <span class="dim">· ${it.size}</span></span><span>${money(it.price)}</span><button class="bag__rm" type="button" data-rm="${i}" aria-label="Tirar ${it.name}, ${it.size}">Tirar</button></li>`).join('')
      : '<li class="bag__empty dim">Sua sacola está vazia.</li>';
    const pedido = [`Olá! Quero fechar este pedido da ${MARCA}:`, ...items.map((it) => `• ${it.name}, ${it.size}: ${money(it.price)}`), `Total: ${money(sum)}`].join('\n');
    go.href = n ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(pedido)}` : '#';
    go.classList.toggle('is-off', !n);
  }
  list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-rm]');
    if (!b) return;
    e.stopPropagation();
    items.splice(+b.dataset.rm, 1);
    save(); render();
  });
  go.addEventListener('click', (e) => { if (!items.length) { e.preventDefault(); panels?.close(); } });
  // outra aba mexeu na sacola
  addEventListener('storage', (e) => { if (e.key === KEY) { items = read(); render(); } });
  render();

  return {
    add(slug, size) {
      const p = PECAS.find((x) => x.slug === slug);
      if (!p) return;
      items.push({ slug, name: `${p.nome} ${p.cor.toLowerCase()}`, size, price: p.preco });
      save(); render();
      if (!reduced) gsap.fromTo(counts, { scale: 1.7 }, { scale: 1, duration: 0.9, ease: 'elastic.out(1, 0.45)' });
      toast.textContent = `${p.nome} ${p.cor.toLowerCase()} · ${size} na sacola`;
      toast.classList.add('is-on');
      clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('is-on'), 2600);
    },
  };
}
