import { defineConfig } from 'vite';
import { readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

// uma entrada por página: o início, o Vista o seu Ministério e cada peca/<slug>/index.html (gerados por
// scripts/paginas.mjs). vista-o-seu-ministerio/carta.html fica de fora: é só a fonte do PDF (scripts/carta-pdf.mjs).
const pecas = existsSync('peca') ? readdirSync('peca') : [];
const input = {
  main: resolve('index.html'),
  ministerio: resolve('vista-o-seu-ministerio/index.html'),
  ...Object.fromEntries(pecas.map((s) => [`peca-${s}`, resolve(`peca/${s}/index.html`)])),
};

export default defineConfig({
  build: {
    rolldownOptions: { input },
    // o three.js da vitrine 3D (motion/vitrine3d.js) é um pedaço só, de ~540 kB (~135 kB com gzip), que a página do
    // Vista o seu Ministério carrega depois do texto
    chunkSizeWarningLimit: 600,
  },
});
