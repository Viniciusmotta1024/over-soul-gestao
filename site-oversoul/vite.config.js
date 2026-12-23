import { defineConfig } from 'vite';
import { readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

// uma entrada por página: o início, o Vista o seu Ministério, cada peca/<slug>/index.html, a central de ajuda e cada
// politicas/<slug>/index.html (os três últimos gerados por scripts/paginas.mjs). vista-o-seu-ministerio/carta.html fica
// de fora: é só a fonte do PDF (scripts/carta-pdf.mjs).
const pastas = (dir) => (existsSync(dir) ? readdirSync(dir).filter((s) => existsSync(`${dir}/${s}/index.html`)) : []);
const input = {
  main: resolve('index.html'),
  ministerio: resolve('vista-o-seu-ministerio/index.html'),
  ajuda: resolve('ajuda/index.html'),
  ...Object.fromEntries(pastas('peca').map((s) => [`peca-${s}`, resolve(`peca/${s}/index.html`)])),
  ...Object.fromEntries(pastas('politicas').map((s) => [`politica-${s}`, resolve(`politicas/${s}/index.html`)])),
};

export default defineConfig({
  build: { rolldownOptions: { input } },
});
