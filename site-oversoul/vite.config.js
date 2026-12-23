import { defineConfig } from 'vite';
import { readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

// uma entrada por página: o início, a carta do Vista o seu Ministério e cada peca/<slug>/index.html (gerados por
// scripts/paginas.mjs)
const pecas = existsSync('peca') ? readdirSync('peca') : [];
const input = {
  main: resolve('index.html'),
  ministerio: resolve('vista-o-seu-ministerio/index.html'),
  ...Object.fromEntries(pecas.map((s) => [`peca-${s}`, resolve(`peca/${s}/index.html`)])),
};

export default defineConfig({
  build: { rolldownOptions: { input } },
});
