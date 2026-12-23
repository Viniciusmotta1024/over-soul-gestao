// Gera o PDF da carta do Vista o seu Ministério a partir de vista-o-seu-ministerio/carta.html, impressa em A4
// (carta.css, no @media print: cinco .folha de 210 × 297 mm). A carta não entra no build do site (é só a fonte do
// PDF), então o script lê do servidor de desenvolvimento. Grava em public/vista-o-seu-ministerio/ (vai para o site no
// próximo build) e, se já existir, também em dist/ (para publicar sem build de novo).
//
// Uso, da raiz do site, com o npm run dev rodando:
//   node scripts/carta-pdf.mjs [http://localhost:5173]
// Precisa do Playwright com o Chromium (npm i -D playwright; ou NODE_PATH="$(npm root -g)" com ele instalado global).
import { createRequire } from 'node:module';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE = process.argv[2] || 'http://localhost:5173';
const NOME = 'oversoul-vista-o-seu-ministerio.pdf';
const OUT = `public/vista-o-seu-ministerio/${NOME}`;

const browser = await chromium.launch();
// a largura da folha A4 (210 mm a 96 dpi), a mesma em que o Chromium monta o PDF
const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 794, height: 1123 } });
await page.emulateMedia({ media: 'print', reducedMotion: 'reduce' });
await page.goto(`${BASE}/vista-o-seu-ministerio/carta.html`, { waitUntil: 'networkidle' });
await page.evaluate(async () => {
  await document.fonts.ready;
  const imgs = [...document.images];
  imgs.forEach((i) => { i.loading = 'eager'; });
  await Promise.all(imgs.map((i) => (i.complete ? i.decode().catch(() => {}) : new Promise((r) => { i.onload = i.onerror = r; }))));
  // o Chromium guarda WebP no PDF sem compressão com perda (5,9 MB); em JPEG, a foto entra como está (~1/3 disso)
  await Promise.all(imgs.map((i) => {
    const c = document.createElement('canvas');
    c.width = i.naturalWidth;
    c.height = i.naturalHeight;
    c.getContext('2d').drawImage(i, 0, 0);
    i.removeAttribute('srcset');
    i.src = c.toDataURL('image/jpeg', 0.88);
    return i.decode().catch(() => {});
  }));
});

// cada folha tem que caber nos 297 mm, sem invadir a margem de baixo (o que passar seria cortado)
const folhas = await page.evaluate(() => {
  const mm = (v) => v * 96 / 25.4;
  return [...document.querySelectorAll('.folha')].map((f, i) => {
    const top = f.getBoundingClientRect().top;
    let fundo = 0;
    f.querySelectorAll('*').forEach((el) => {
      if (el.closest('.folha__topo, .folha__pe')) return;
      const r = el.getBoundingClientRect();
      if (r.height) fundo = Math.max(fundo, r.bottom - top);
    });
    return { folha: i + 1, ocupado_mm: +(fundo * 25.4 / 96).toFixed(1), limite_mm: 297 - 18, cabe: fundo <= mm(297 - 18) + 0.5 };
  });
});
console.table(folhas);
if (folhas.some((f) => !f.cabe)) {
  await browser.close();
  console.error('Alguma folha passou do limite: ajuste o @media print em src/sections/carta.css.');
  process.exit(1);
}

mkdirSync('public/vista-o-seu-ministerio', { recursive: true });
await page.pdf({ path: OUT, format: 'A4', printBackground: true, preferCSSPageSize: true });
await browser.close();
if (existsSync('dist')) {
  mkdirSync('dist/vista-o-seu-ministerio', { recursive: true });
  copyFileSync(OUT, `dist/vista-o-seu-ministerio/${NOME}`);
}
console.log(`PDF gravado em ${OUT}`);
