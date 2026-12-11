// Nav: branca e sem fundo só com a página no topo; no primeiro scroll vira barra branca fixa com o texto escuro
// (como a referência). O link da seção na tela fica marcado.
export function nav({ lenis }) {
  const html = document.documentElement;
  const links = [...document.querySelectorAll('.nav__a')];
  const secs = links.map((a) => document.querySelector(a.getAttribute('href')));
  const onScroll = () => {
    const y = lenis ? lenis.scroll : scrollY;
    html.classList.toggle('nav-solid', y > 6);
    // a seção ativa: a última cujo topo já passou do meio da tela (o rodapé conta quando aparece inteiro)
    let on = 0;
    secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * 0.5) on = i; });
    if (y + innerHeight >= document.documentElement.scrollHeight - 4) on = secs.length - 1;
    links.forEach((a, i) => a.classList.toggle('is-on', i === on));
  };
  if (lenis) lenis.on('scroll', onScroll); else addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();
}
