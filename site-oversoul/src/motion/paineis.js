// Painéis sob a nav: menu, sacola, busca e ajuda. Botões com data-panel="<nome>" abrem e fecham; um por vez;
// fecham com Esc, clique fora ou quando o visitante volta a rolar. A busca filtra as peças pelo nome enquanto digita;
// a ajuda abre já na parte pedida (data-ajuda). O painel abre logo abaixo da nav, onde ela estiver: no alto da página
// ela ainda está abaixo da faixa de avisos.
export function paineis({ lenis } = {}) {
  const html = document.documentElement;
  const panels = new Map([...document.querySelectorAll('.panel')].map((p) => [p.dataset.name, p]));
  const bar = document.querySelector('.nav, .pnav');
  let open = null, y0 = 0;

  function place(p) {
    if (!bar || !p) return;
    const top = Math.round(Math.max(0, bar.getBoundingClientRect().bottom)) + 6;
    p.style.top = `${top}px`;
    p.style.maxHeight = `calc(100svh - ${top + 18}px)`;
  }

  function set(name) {
    if (name) place(panels.get(name));
    open = name;
    panels.forEach((p, n) => {
      p.classList.toggle('is-open', n === name);
      p.setAttribute('aria-hidden', n !== name);
    });
    document.querySelectorAll('[data-panel]').forEach((b) => b.setAttribute('aria-expanded', b.dataset.panel === name));
    html.classList.toggle('panel-open', !!name);
    y0 = lenis ? lenis.scroll : scrollY;
    if (name === 'busca') setTimeout(() => panels.get('busca').querySelector('input').focus({ preventScroll: true }), 60);
  }
  const close = () => { if (open) set(null); };

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-panel]');
    if (b) {
      e.stopPropagation();
      const name = b.dataset.panel;
      const part = b.dataset.ajuda;
      if (part) {
        set(name);
        const sec = document.getElementById(`ajuda-${part}`);
        const box = panels.get(name);
        box.scrollTop = sec ? sec.offsetTop - 20 : 0;
        return;
      }
      set(open === name ? null : name);
      return;
    }
    if (open && !panels.get(open).contains(e.target)) close();
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  const onScroll = () => { if (open && Math.abs((lenis ? lenis.scroll : scrollY) - y0) > 40) close(); };
  if (lenis) lenis.on('scroll', onScroll); else addEventListener('scroll', onScroll, { passive: true });

  // busca: sem acento e sem caixa
  const busca = panels.get('busca');
  if (busca) {
    const items = [...busca.querySelectorAll('.busca__list li')];
    const none = busca.querySelector('.busca__none');
    busca.querySelector('input').addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
      let shown = 0;
      items.forEach((li) => { const on = !q || q.split(/\s+/).every((w) => li.dataset.q.includes(w)); li.hidden = !on; shown += on; });
      none.hidden = shown > 0;
    });
  }

  // conta: confirma o e-mail
  const form = panels.get('conta')?.querySelector('form');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const mail = form.querySelector('input').value.trim();
    form.querySelector('.conta__ok').textContent = `Link enviado para ${mail}. Confira a caixa de entrada.`;
  });

  return { set, close };
}
