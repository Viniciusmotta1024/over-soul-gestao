// Vitrine 3D do Vista o seu Ministério (three.js): as camisas da loja, uma de cada vez, cada uma na frente de um mini
// cenário 3D (uma ilha flutuante, com cara de massinha) sobre a mensagem da estampa. O canvas é transparente: o bege da
// página aparece em volta e atrás.
//
// As fotos são as originais (public/img/peca/<slug>-costas.webp), sem edição nenhuma: o fundo bege #E8DFCB delas só fica
// transparente na hora de desenhar, e a sombra da foto vira uma sombra de verdade (escurece o que estiver atrás).
// Os cenários são feitos aqui mesmo, com formas simples (sem modelo baixado e sem IA). Sem WebGL, devolve null e a
// página mostra a foto.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, Object3D, Color, Vector2, Vector3,
  MeshStandardMaterial, MeshBasicMaterial, DataTexture, CanvasTexture, RGBAFormat, SRGBColorSpace,
  LinearFilter, LinearMipmapLinearFilter, DoubleSide, FrontSide, NeutralToneMapping, PCFShadowMap, PMREMGenerator,
  HemisphereLight, DirectionalLight, PlaneGeometry, CircleGeometry, SphereGeometry, CylinderGeometry, ConeGeometry,
  IcosahedronGeometry, DodecahedronGeometry, OctahedronGeometry, LatheGeometry, TubeGeometry, ShapeGeometry,
  TorusGeometry, CatmullRomCurve3, Shape, BufferAttribute, Quaternion,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { gsap } from 'gsap';

const TAU = Math.PI * 2;

// ---------- utilidades ----------
function sorteio(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function ruido(x, y, z) {
  return (Math.sin(x * 2.1 + z * 1.3) * Math.cos(y * 1.7 - x * 0.9) + Math.sin(z * 3.3 - y * 2.2 + x * 0.6) * 0.5) / 1.5;
}
const materiais = new Map();
function M(cor, o = {}) {
  const chave = cor + JSON.stringify(o);
  if (!materiais.has(chave)) {
    materiais.set(chave, new MeshStandardMaterial({
      color: cor, roughness: o.r ?? 0.86, metalness: o.m ?? 0, flatShading: !!o.flat, vertexColors: !!o.vc,
      emissive: o.e ?? '#000000', emissiveIntensity: o.ei ?? 1, side: o.dupla ? DoubleSide : FrontSide,
      transparent: o.op !== undefined, opacity: o.op ?? 1, depthWrite: o.op === undefined,
    }));
  }
  return materiais.get(chave);
}
function malha(geo, mat, p = {}) {
  const m = new Mesh(geo, mat);
  if (p.pos) m.position.set(...p.pos);
  if (p.rot) m.rotation.set(...p.rot);
  if (p.esc !== undefined) typeof p.esc === 'number' ? m.scale.setScalar(p.esc) : m.scale.set(...p.esc);
  m.castShadow = p.sombra !== false;
  m.receiveShadow = true;
  return m;
}
// tira as costuras (uv, normal) para deformar sem rachar, e mexe cada ponto para fora com ruído
function rugoso(geo, amp, seed = 1) {
  geo.deleteAttribute('uv');
  geo.deleteAttribute('normal');
  const g = mergeVertices(geo);
  const p = g.attributes.position;
  const v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = ruido(v.x * 3 + seed, v.y * 3 - seed, v.z * 3 + seed * 0.7);
    const l = v.length() || 1;
    v.multiplyScalar(1 + (n * amp) / l);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
// uma cor por face, pela altura do meio do triângulo: as camadas de pedra e a neve saem em degraus, sem degradê
function pintaFaces(geo, fn) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position;
  const c = new Float32Array(p.count * 3);
  const cor = new Color();
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3;
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    const z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    fn(cor, x, y, z);
    for (let k = 0; k < 3; k++) c.set([cor.r, cor.g, cor.b], (i + k) * 3);
  }
  g.setAttribute('color', new BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}
function pinta(geo, fn) {
  const p = geo.attributes.position;
  const c = new Float32Array(p.count * 3);
  const cor = new Color();
  for (let i = 0; i < p.count; i++) {
    fn(cor, p.getX(i), p.getY(i), p.getZ(i));
    c.set([cor.r, cor.g, cor.b], i * 3);
  }
  geo.setAttribute('color', new BufferAttribute(c, 3));
  return geo;
}
function textura(desenha, w = 128, h = 128) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  desenha(cv.getContext('2d'), w, h);
  const t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  return t;
}
let _brilho;
const brilho = () => (_brilho ??= textura((c, w, h) => {
  const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}));
let _feixe;
const feixe = () => (_feixe ??= textura((c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.9)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const l = c.createLinearGradient(0, 0, w, 0);
  l.addColorStop(0, 'rgba(0,0,0,1)');
  l.addColorStop(0.5, 'rgba(0,0,0,0)');
  l.addColorStop(1, 'rgba(0,0,0,1)');
  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = l;
  c.fillRect(0, 0, w, h);
}, 64, 256));
let _sombra;
const sombraTex = () => (_sombra ??= textura((c, w, h) => {
  const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, 'rgba(43,31,22,0.5)');
  g.addColorStop(0.5, 'rgba(43,31,22,0.18)');
  g.addColorStop(1, 'rgba(43,31,22,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}));
function halo(cor, tam, op = 1) {
  const m = new Mesh(new PlaneGeometry(tam, tam), new MeshBasicMaterial({
    map: brilho(), color: cor, transparent: true, opacity: op, depthWrite: false, toneMapped: false,
  }));
  m.userData.olha = true;
  return m;
}

// ---------- a foto da camisa, com o fundo transparente ----------
const FUNDO = [232, 223, 203];
async function recorta(url) {
  const blob = await (await fetch(url)).blob();
  const bmp = await createImageBitmap(blob);
  const w = bmp.width, h = bmp.height, n = w * h;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bmp, 0, 0);
  const d = ctx.getImageData(0, 0, w, h).data;
  const bb = FUNDO[0] ** 2 + FUNDO[1] ** 2 + FUNDO[2] ** 2;
  // k: quanto o ponto é o bege mais claro ou mais escuro (sombra); res: quanto ele foge da cor do bege
  const k = new Float32Array(n);
  const parece = new Uint8Array(n);
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    const kk = (d[j] * FUNDO[0] + d[j + 1] * FUNDO[1] + d[j + 2] * FUNDO[2]) / bb;
    const r = d[j] - kk * FUNDO[0], g = d[j + 1] - kk * FUNDO[1], b = d[j + 2] - kk * FUNDO[2];
    k[i] = kk;
    parece[i] = kk > 0.74 && r * r + g * g + b * b < 49 ? 1 : 0;
  }
  // é fundo o que parece fundo e se liga à borda da foto (o bege que estiver dentro da estampa continua)
  const fundo = new Uint8Array(n);
  const pilha = new Int32Array(n);
  let topo = 0;
  const poe = (i) => { if (!fundo[i] && parece[i]) { fundo[i] = 1; pilha[topo++] = i; } };
  for (let x = 0; x < w; x++) { poe(x); poe((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { poe(y * w); poe(y * w + w - 1); }
  while (topo) {
    const i = pilha[--topo], x = i % w;
    if (x > 0) poe(i - 1);
    if (x < w - 1) poe(i + 1);
    if (i >= w) poe(i - w);
    if (i < n - w) poe(i + w);
  }
  // borda: os pontos da camisa encostados no fundo misturam a cor dela com o bege (davam um contorno claro). Nos dois
  // pontos mais de fora, a cor volta a ser a da camisa logo ao lado e a mistura vira transparência.
  const dist = new Uint8Array(n);
  for (let i = 0; i < n; i++) dist[i] = fundo[i] ? 0 : 3;
  for (let passo = 1; passo <= 2; passo++) {
    for (let i = 0; i < n; i++) {
      if (dist[i] !== 3) continue;
      const x = i % w;
      if ((x > 0 && dist[i - 1] === passo - 1) || (x < w - 1 && dist[i + 1] === passo - 1)
        || (i >= w && dist[i - w] === passo - 1) || (i < n - w && dist[i + w] === passo - 1)) dist[i] = passo;
    }
  }
  const alfaBorda = new Float32Array(n).fill(1);
  const corBorda = new Uint8Array(n * 3);
  for (let i = 0; i < n; i++) {
    if (dist[i] !== 1 && dist[i] !== 2) continue;
    const x = i % w, y = (i / w) | 0;
    let r = 0, g = 0, b = 0, c = 0;
    for (let yy = Math.max(0, y - 3); yy <= Math.min(h - 1, y + 3); yy++) {
      for (let xx = Math.max(0, x - 3); xx <= Math.min(w - 1, x + 3); xx++) {
        const j = yy * w + xx;
        if (dist[j] !== 3) continue;
        r += d[j * 4]; g += d[j * 4 + 1]; b += d[j * 4 + 2]; c++;
      }
    }
    if (!c) continue;
    r /= c; g /= c; b /= c;
    const fr = r - FUNDO[0], fg = g - FUNDO[1], fb = b - FUNDO[2];
    const L = fr * fr + fg * fg + fb * fb;
    if (L < 1200) continue; // camisa quase da cor do fundo (a branca): fica como está
    const s4 = i * 4;
    const al = ((d[s4] - FUNDO[0]) * fr + (d[s4 + 1] - FUNDO[1]) * fg + (d[s4 + 2] - FUNDO[2]) * fb) / L;
    alfaBorda[i] = Math.max(0, Math.min(1, al));
    corBorda[i * 3] = r; corBorda[i * 3 + 1] = g; corBorda[i * 3 + 2] = b;
  }
  // alfa: a camisa inteira; no fundo, a sombra vira preto transparente (sobre o bege, dá a mesma cor da foto)
  const a = new Uint8Array(n);
  let x0 = w, x1 = 0, y0 = h, y1 = 0;
  for (let i = 0; i < n; i++) {
    const v = fundo[i] ? Math.max(0, Math.min(1, (1 - k[i] - 0.014) * 1.02)) : alfaBorda[i];
    a[i] = Math.round(v * 255);
    if (a[i] > 6) {
      const x = i % w, y = (i / w) | 0;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  x0 = Math.max(0, x0 - 4); y0 = Math.max(0, y0 - 4); x1 = Math.min(w - 1, x1 + 4); y1 = Math.min(h - 1, y1 + 4);
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  const out = new Uint8Array(cw * ch * 4);
  // a linha de cima da foto vai para o fim (a textura começa por baixo)
  for (let y = 0; y < ch; y++) {
    const yo = ch - 1 - y;
    for (let x = 0; x < cw; x++) {
      const i = (y0 + y) * w + x0 + x, j = (yo * cw + x) * 4, s = i * 4;
      const f = fundo[i], bd = alfaBorda[i] < 1;
      out[j] = f ? 0 : bd ? corBorda[i * 3] : d[s];
      out[j + 1] = f ? 0 : bd ? corBorda[i * 3 + 1] : d[s + 1];
      out[j + 2] = f ? 0 : bd ? corBorda[i * 3 + 2] : d[s + 2];
      out[j + 3] = a[i];
    }
  }
  const t = new DataTexture(out, cw, ch, RGBAFormat);
  t.colorSpace = SRGBColorSpace;
  t.generateMipmaps = true;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  // onde fica a barra da camisa (sem a sombra), para assentar a camisa na ilha
  let barra = y1;
  for (let y = y1; y > y0; y--) {
    let tem = false;
    for (let x = x0; x <= x1 && !tem; x += 2) if (!fundo[y * w + x]) tem = true;
    if (tem) { barra = y; break; }
  }
  return { tex: t, aspecto: cw / ch, barra: (barra - y0) / ch };
}

// ---------- peças dos cenários ----------
// ilha flutuante: gramado com a borda arredondada e um penhasco em camadas embaixo
function ilha({ r = 1.8, grama = '#a9c46c', borda = '#93b35c', terra = '#86573c', rochas = ['#c98e67', '#b77a56', '#d39d76', '#a96d4f'], fundo = 1.5, seed = 1 } = {}) {
  const g = new Group();
  const onda = (a) => 1 + 0.045 * Math.sin(a * 3 + seed) + 0.03 * Math.sin(a * 5 + seed * 2.3) + 0.018 * Math.sin(a * 9 + seed * 0.7);
  const h = 0.2, b = 0.11;
  const perfil = [new Vector2(0.0001, h)];
  for (let i = 1; i <= 8; i++) perfil.push(new Vector2((r - b) * (i / 8), h));
  for (let i = 1; i <= 7; i++) { const t = (i / 7) * (Math.PI / 2); perfil.push(new Vector2(r - b + Math.sin(t) * b, h - b + Math.cos(t) * b)); }
  perfil.push(new Vector2(r, 0), new Vector2(r * 0.9, -0.04));
  let topo = new LatheGeometry(perfil.reverse(), 72);
  topo.deleteAttribute('uv');
  topo.deleteAttribute('normal');
  topo = mergeVertices(topo);
  const p = topo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const f = onda(Math.atan2(z, x)), rr = Math.hypot(x, z);
    const yy = y > h - 0.001 && rr < r - b ? y + ruido(x * 1.4, 0.3, z * 1.4) * 0.035 * Math.min(1, (r - b - rr) * 3) : y;
    p.setXYZ(i, x * f, yy, z * f);
  }
  topo.computeVertexNormals();
  const cg = new Color(grama), cb = new Color(borda);
  pinta(topo, (c, x, y) => c.copy(cg).lerp(cb, Math.min(1, Math.max(0, (h - 0.02 - y) / 0.1))));
  g.add(malha(topo, M('#ffffff', { vc: true, r: 0.92 }), { sombra: false }));

  // penhasco
  const prof = [];
  const n = 10;
  for (let i = n; i >= 0; i--) {
    const t = i / n;
    // começa por dentro da parede do gramado (sem fresta nem degrau para fora)
    const rad = r * 0.972 * (1 - Math.pow(t, 1.5)) * (1 + 0.04 * Math.sin(t * 11 + seed) * Math.min(1, t * 6));
    prof.push(new Vector2(Math.max(rad, 0.001), 0.025 - t * fundo));
  }
  let pen = new LatheGeometry(prof, 22);
  pen.deleteAttribute('uv');
  pen.deleteAttribute('normal');
  pen = mergeVertices(pen);
  const q = pen.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const x = q.getX(i), y = q.getY(i), z = q.getZ(i);
    const t = Math.min(1, -y / fundo), a = Math.atan2(z, x);
    const f = onda(a) * (1 + (t > 0.04 ? ruido(x * 2 + seed, y * 2.6, z * 2) * 0.16 * Math.sin(t * Math.PI) : 0));
    q.setXYZ(i, x * f, y + (t > 0.04 && t < 0.98 ? ruido(z * 3, x * 3, seed) * 0.05 : 0), z * f);
  }
  const ct = new Color(terra), cr = rochas.map((c) => new Color(c));
  pen = pintaFaces(pen, (c, x, y) => {
    const t = -y / fundo;
    if (t < 0.09) { c.copy(ct); return; }
    const camada = Math.floor((t - 0.09) * 7.5 + ruido(x * 2, 0, y) * 0.35);
    c.copy(cr[Math.abs(camada) % cr.length]);
  });
  g.add(malha(pen, M('#ffffff', { vc: true, flat: true, r: 0.95 }), { sombra: false }));

  // pedrinhas soltas embaixo
  const rnd = sorteio(seed * 97 + 3);
  const soltas = [];
  for (let i = 0; i < 3; i++) {
    const a = rnd() * TAU, rr = r * (0.35 + rnd() * 0.35);
    const s = new Mesh(new DodecahedronGeometry(0.07 + rnd() * 0.07, 0), M(rochas[i % rochas.length], { flat: true }));
    s.position.set(Math.cos(a) * rr, -fundo * (0.55 + rnd() * 0.5), Math.sin(a) * rr);
    s.userData.base = s.position.y;
    s.userData.fase = rnd() * TAU;
    soltas.push(s);
    g.add(s);
  }
  g.userData.soltas = soltas;
  g.userData.topo = h;
  g.userData.r = r;
  g.userData.onda = onda;
  return g;
}
// tufos de grama espalhados (uma malha só)
function tufos(ilhaG, { n = 60, cor = '#86ad55', seed = 2, livre = () => true } = {}) {
  const geo = new ConeGeometry(0.022, 0.13, 4);
  geo.translate(0, 0.065, 0);
  const im = new InstancedMesh(geo, M(cor, { flat: true }), n * 3);
  const o = new Object3D();
  const rnd = sorteio(seed);
  const r = ilhaG.userData.r, h = ilhaG.userData.topo;
  let k = 0;
  for (let i = 0; i < n && k < n * 3; i++) {
    const a = rnd() * TAU, rr = Math.sqrt(rnd()) * (r - 0.18);
    const x = Math.cos(a) * rr * ilhaG.userData.onda(a), z = Math.sin(a) * rr * ilhaG.userData.onda(a);
    if (!livre(x, z)) continue;
    for (let j = 0; j < 3; j++) {
      o.position.set(x + (rnd() - 0.5) * 0.06, h - 0.01, z + (rnd() - 0.5) * 0.06);
      o.rotation.set((rnd() - 0.5) * 0.7, rnd() * TAU, (rnd() - 0.5) * 0.7);
      o.scale.setScalar(0.7 + rnd() * 0.7);
      o.updateMatrix();
      im.setMatrixAt(k++, o.matrix);
    }
  }
  im.count = k;
  im.castShadow = false;
  im.receiveShadow = true;
  return im;
}
function nuvem(s = 1, seed = 1) {
  const g = new Group();
  const mt = M('#fffaf3', { r: 1, e: '#fff4e2', ei: 0.22 });
  const rnd = sorteio(seed);
  const bolas = [[0, 0, 0, 0.34], [0.36, -0.07, 0.03, 0.25], [-0.34, -0.08, 0, 0.24], [0.14, 0.17, -0.02, 0.25], [-0.15, 0.12, 0.05, 0.21], [0.6, -0.14, 0, 0.15], [-0.58, -0.15, 0.02, 0.14]];
  for (const [x, y, z, r] of bolas) {
    const b = new Mesh(new SphereGeometry(r * (0.92 + rnd() * 0.16), 20, 14), mt);
    b.position.set(x, y, z);
    b.scale.y = 0.86;
    b.receiveShadow = true;
    g.add(b);
  }
  g.scale.setScalar(s);
  return g;
}
function pedra(s = 0.18, cor = '#bdb3a4', seed = 1) {
  const m = malha(rugoso(new DodecahedronGeometry(s, 1), s * 0.25, seed), M(cor, { flat: true, r: 0.9 }));
  m.scale.y = 0.7;
  return m;
}
function arbusto(s = 0.25, cores = ['#7aa95a', '#8fbb64'], seed = 1) {
  const g = new Group();
  const rnd = sorteio(seed);
  for (let i = 0; i < 3; i++) {
    const b = malha(new IcosahedronGeometry(s * (0.7 + rnd() * 0.4), 1), M(cores[i % cores.length], { flat: true }));
    b.position.set((i - 1) * s * 0.75, s * (0.45 + rnd() * 0.25), (rnd() - 0.5) * s * 0.5);
    g.add(b);
  }
  return g;
}
function pinheiro(h = 0.8, cor = '#5f9150', seed = 1) {
  const g = new Group();
  g.add(malha(new CylinderGeometry(0.035, 0.05, h * 0.3, 6), M('#7c5135'), { pos: [0, h * 0.15, 0] }));
  for (let i = 0; i < 3; i++) {
    const r = h * (0.3 - i * 0.07), hh = h * (0.42 - i * 0.06);
    g.add(malha(new ConeGeometry(r, hh, 7), M(i % 2 ? '#6fa35a' : cor, { flat: true }), { pos: [0, h * 0.3 + i * h * 0.2 + hh / 2, 0], rot: [0, seed + i, 0] }));
  }
  return g;
}
function arvore({ h = 0.9, copa = 0.9, cores = ['#78ad5b', '#8cbf67', '#679d4f'], tronco = '#875a3b', seed = 1, blocos = 9 } = {}) {
  const g = new Group();
  const rnd = sorteio(seed);
  g.add(malha(new CylinderGeometry(copa * 0.09, copa * 0.15, h, 8), M(tronco), { pos: [0, h / 2, 0] }));
  for (const lado of [-1, 1]) {
    g.add(malha(new CylinderGeometry(copa * 0.035, copa * 0.06, h * 0.55, 6), M(tronco), { pos: [lado * copa * 0.16, h * 0.82, 0], rot: [0, 0, -lado * 0.7] }));
  }
  const copaG = new Group();
  copaG.position.y = h + copa * 0.45;
  for (let i = 0; i < blocos; i++) {
    const a = (i / blocos) * TAU + rnd() * 0.5, el = (rnd() - 0.35) * 1.1;
    const d = i === 0 ? 0 : copa * 0.55;
    const b = malha(new IcosahedronGeometry(copa * (0.42 + rnd() * 0.14), 1), M(cores[i % cores.length], { flat: true }));
    b.position.set(Math.cos(a) * Math.cos(el) * d, Math.sin(el) * d * 0.8, Math.sin(a) * Math.cos(el) * d * 0.8);
    copaG.add(b);
  }
  g.add(copaG);
  g.userData.copa = copaG;
  return g;
}
// as pétalas de uma flor numa malha só (uma chamada de desenho por flor, não seis)
const _petalas = new Map();
function petalas(n) {
  if (!_petalas.has(n)) {
    const o = new Object3D();
    const partes = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      o.scale.set(0.55, 0.3, 1.25);
      o.position.set(Math.cos(a) * 0.045, 0.012, Math.sin(a) * 0.045);
      o.rotation.set(-0.35, -a + Math.PI / 2, 0, 'YXZ');
      o.updateMatrix();
      partes.push(new SphereGeometry(0.04, 10, 8).applyMatrix4(o.matrix));
    }
    _petalas.set(n, mergeGeometries(partes));
  }
  return _petalas.get(n);
}
const _miolo = new SphereGeometry(0.022, 10, 8);
function flor({ h = 0.2, petala = '#ffffff', miolo = '#f2c24f', n = 6, s = 1 } = {}) {
  const g = new Group();
  g.add(malha(new CylinderGeometry(0.008, 0.011, h, 5), M('#6f9c4c'), { pos: [0, h / 2, 0], sombra: false }));
  const cab = new Group();
  cab.position.y = h;
  cab.add(new Mesh(petalas(n), M(petala, { r: 0.7 })));
  cab.add(new Mesh(_miolo, M(miolo)));
  g.add(cab);
  g.scale.setScalar(s);
  g.userData.cab = cab;
  return g;
}
function fruta(cor, r = 0.11) {
  const g = new Group();
  g.add(malha(new SphereGeometry(r, 18, 14), M(cor, { r: 0.55 })));
  g.add(malha(new CylinderGeometry(0.006, 0.008, r * 0.5, 5), M('#6b4a2f'), { pos: [0, r * 1.05, 0], sombra: false }));
  const folha = malha(new SphereGeometry(r * 0.32, 8, 6), M('#6aa34f'), { pos: [r * 0.25, r * 1.08, 0], rot: [0, 0, -0.6], esc: [1.4, 0.25, 0.7], sombra: false });
  g.add(folha);
  return g;
}
function sol({ r = 0.6, cor = '#ffd27e', raios = 14 } = {}) {
  const g = new Group();
  g.userData.olha = true;
  g.add(halo('#ffd892', r * 5.2, 0.75));
  const rg = new Group();
  const mt = new MeshBasicMaterial({ color: '#ffdf9e', transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false });
  for (let i = 0; i < raios; i++) {
    const s = new Shape();
    const l = i % 2 ? 0.55 : 0.8;
    s.moveTo(-0.07, r * 1.18);
    s.lineTo(0, r * (1.18 + l));
    s.lineTo(0.07, r * 1.18);
    s.lineTo(-0.07, r * 1.18);
    const m = new Mesh(new ShapeGeometry(s), mt);
    m.rotation.z = (i / raios) * TAU;
    rg.add(m);
  }
  g.add(rg);
  const disco = new Mesh(new CircleGeometry(r, 48), new MeshBasicMaterial({ color: cor, toneMapped: false }));
  disco.position.z = 0.01;
  g.add(disco);
  g.userData.raios = rg;
  return g;
}
function pomba() {
  const g = new Group();
  const mt = M('#fbfaf5', { r: 0.7 });
  g.add(malha(new SphereGeometry(0.12, 16, 12), mt, { esc: [0.78, 0.72, 1.45] }));
  g.add(malha(new SphereGeometry(0.075, 14, 10), mt, { pos: [0, 0.08, 0.15] }));
  g.add(malha(new ConeGeometry(0.018, 0.06, 6), M('#e59a52'), { pos: [0, 0.07, 0.24], rot: [Math.PI / 2, 0, 0] }));
  g.add(malha(new ConeGeometry(0.07, 0.18, 4), mt, { pos: [0, 0.02, -0.2], rot: [-Math.PI / 2 - 0.25, 0, 0], esc: [1.2, 1, 0.35] }));
  const s = new Shape();
  s.moveTo(0, 0.06);
  s.quadraticCurveTo(0.22, 0.09, 0.36, -0.02);
  s.quadraticCurveTo(0.2, -0.03, 0.14, -0.08);
  s.quadraticCurveTo(0.07, -0.05, 0, -0.07);
  const asaGeo = new ShapeGeometry(s);
  asaGeo.rotateX(-Math.PI / 2);
  const asas = [];
  for (const lado of [1, -1]) {
    const piv = new Group();
    piv.position.set(lado * 0.06, 0.05, 0.02);
    const a = new Mesh(asaGeo, M('#fbfaf5', { r: 0.7, dupla: true }));
    a.scale.x = lado;
    a.castShadow = true;
    piv.add(a);
    g.add(piv);
    asas.push(piv);
  }
  g.userData.asas = asas;
  return g;
}
function borboleta(cor = '#f19a4b') {
  const g = new Group();
  const s = new Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.05, 0.11, 0.16, 0.1, 0.13, 0.02);
  s.bezierCurveTo(0.16, -0.06, 0.06, -0.09, 0, 0);
  const geo = new ShapeGeometry(s);
  geo.rotateX(-Math.PI / 2);
  const asas = [];
  for (const lado of [1, -1]) {
    const a = new Mesh(geo, M(cor, { dupla: true, r: 0.6 }));
    a.scale.x = lado;
    g.add(a);
    asas.push(a);
  }
  g.add(new Mesh(new CylinderGeometry(0.008, 0.008, 0.07, 5).rotateX(Math.PI / 2), M('#4a3326')));
  g.userData.asas = asas;
  return g;
}
function cruz(cor = '#8b5d3b', h = 2.2) {
  const g = new Group();
  const mt = M(cor, { r: 0.8 });
  g.add(malha(new RoundedBoxGeometry(0.17, h, 0.15, 3, 0.035), mt, { pos: [0, h / 2, 0] }));
  g.add(malha(new RoundedBoxGeometry(h * 0.55, 0.17, 0.15, 3, 0.035), mt, { pos: [0, h * 0.72, 0.005] }));
  return g;
}
function monte(r = 1, h = 0.5, cor = '#9dbd63', seed = 1) {
  const geo = rugoso(new SphereGeometry(r, 28, 12, 0, TAU, 0, Math.PI / 2), 0.05, seed);
  const m = malha(geo, M(cor, { r: 0.92 }));
  m.scale.y = h / r;
  m.castShadow = false;
  return m;
}
function montanha({ r = 0.7, h = 1.5, cor = '#d98b78', base = '#b9695f', neve = '#fffaf3', seed = 1, segs = 7 } = {}) {
  let geo = new ConeGeometry(r, h, segs, 4);
  geo.translate(0, h / 2, 0);
  geo.deleteAttribute('uv');
  geo.deleteAttribute('normal');
  geo = mergeVertices(geo);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y > h - 0.001) continue;
    const f = 1 + ruido(x * 3 + seed, y * 2, z * 3) * 0.22;
    p.setXYZ(i, x * f, y + (y > 0.001 ? ruido(z * 4, x * 4, seed) * h * 0.04 : 0), z * f);
  }
  const cc = new Color(cor), cb = new Color(base), cn = new Color(neve);
  geo = pintaFaces(geo, (c, x, y, z) => {
    const t = y / h + ruido(x * 5, 1, z * 5) * 0.05;
    if (t > 0.7) c.copy(cn);
    else c.copy(cb).lerp(cc, Math.min(1, t * 1.6));
  });
  return malha(geo, M('#ffffff', { vc: true, flat: true }));
}
function coroa() {
  const g = new Group();
  const ouro = M('#e8b64a', { m: 0.85, r: 0.3 });
  const faixa = new Mesh(new CylinderGeometry(0.5, 0.46, 0.26, 40, 1, true), M('#e8b64a', { m: 0.85, r: 0.3, dupla: true }));
  faixa.castShadow = true;
  g.add(faixa);
  g.add(malha(new TorusGeometry(0.5, 0.03, 8, 40), ouro, { pos: [0, 0.13, 0], rot: [Math.PI / 2, 0, 0] }));
  g.add(malha(new TorusGeometry(0.46, 0.035, 8, 40), ouro, { pos: [0, -0.13, 0], rot: [Math.PI / 2, 0, 0] }));
  const pontas = 8;
  for (let i = 0; i < pontas; i++) {
    const a = (i / pontas) * TAU;
    const c = malha(new ConeGeometry(0.075, 0.32, 6), ouro, { pos: [Math.cos(a) * 0.5, 0.29, Math.sin(a) * 0.5], rot: [Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18] });
    g.add(c);
    g.add(malha(new SphereGeometry(0.04, 12, 10), M('#fff6e0', { r: 0.3 }), { pos: [Math.cos(a) * 0.53, 0.47, Math.sin(a) * 0.53] }));
    const joia = malha(new OctahedronGeometry(0.05, 0), M(i % 2 ? '#c2453f' : '#3f68b5', { r: 0.25, m: 0.2 }), { pos: [Math.cos(a + TAU / 16) * 0.49, 0, Math.sin(a + TAU / 16) * 0.49], rot: [0, -a, 0], esc: [1, 1.3, 0.6] });
    g.add(joia);
  }
  return g;
}
function feixes(n = 6, h = 3.2, cor = '#ffe7ad', op = 0.42) {
  const g = new Group();
  const mt = new MeshBasicMaterial({ map: feixe(), color: cor, transparent: true, opacity: op, depthWrite: false, side: DoubleSide, toneMapped: false });
  for (let i = 0; i < n; i++) {
    const w = 0.28 + (i % 3) * 0.12;
    const m = new Mesh(new PlaneGeometry(w, h), mt);
    const a = (i / n) * Math.PI;
    m.rotation.y = a;
    m.position.set(Math.cos(a) * 0.08, 0, Math.sin(a) * 0.08);
    m.rotation.z = (i % 2 ? 1 : -1) * 0.12;
    g.add(m);
  }
  return g;
}
function estrela(s = 0.07, cor = '#f3c75c') {
  const st = new Shape();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 ? s * 0.32 : s, a = (i / 8) * TAU + Math.PI / 2;
    if (i === 0) st.moveTo(Math.cos(a) * r, Math.sin(a) * r); else st.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const m = new Mesh(new ShapeGeometry(st), new MeshBasicMaterial({ color: cor, toneMapped: false, side: DoubleSide, transparent: true, depthWrite: false }));
  m.userData.olha = true;
  return m;
}
function ampulheta() {
  const g = new Group();
  const madeira = M('#8a5a3a', { r: 0.7 });
  g.add(malha(new CylinderGeometry(0.24, 0.24, 0.06, 20), madeira, { pos: [0, 0.03, 0] }));
  g.add(malha(new CylinderGeometry(0.24, 0.24, 0.06, 20), madeira, { pos: [0, 0.79, 0] }));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.5;
    g.add(malha(new CylinderGeometry(0.018, 0.018, 0.72, 6), madeira, { pos: [Math.cos(a) * 0.2, 0.41, Math.sin(a) * 0.2] }));
  }
  const vidroPerfil = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16, y = 0.06 + t * 0.7;
    vidroPerfil.push(new Vector2(0.025 + 0.15 * Math.pow(Math.abs(t - 0.5) * 2, 1.3), y));
  }
  g.add(new Mesh(new LatheGeometry(vidroPerfil, 24), M('#ffffff', { op: 0.3, r: 0.1, dupla: true })));
  const areia = M('#e9c27a', { r: 0.9 });
  g.add(malha(new ConeGeometry(0.1, 0.13, 20), areia, { pos: [0, 0.135, 0], sombra: false }));
  g.add(malha(new ConeGeometry(0.11, 0.16, 20), areia, { pos: [0, 0.55, 0], rot: [Math.PI, 0, 0], sombra: false }));
  g.add(malha(new CylinderGeometry(0.007, 0.007, 0.3, 5), areia, { pos: [0, 0.3, 0], sombra: false }));
  return g;
}
function coroaEspinhos() {
  const g = new Group();
  const galho = M('#6b4a33', { r: 0.85 });
  const R = 0.72;
  for (let s = 0; s < 3; s++) {
    const pts = [];
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * TAU, tw = a * 5 + s * 2.1;
      const rr = R + 0.065 * Math.cos(tw);
      pts.push(new Vector3(Math.cos(a) * rr, 0.065 * Math.sin(tw) + 0.025 * Math.sin(a * 3 + s), Math.sin(a) * rr));
    }
    g.add(malha(new TubeGeometry(new CatmullRomCurve3(pts, true), 200, 0.03, 6, true), galho));
  }
  const rnd = sorteio(7);
  // os espinhos numa malha só
  const o = new Object3D();
  const espinhos = [];
  for (let i = 0; i < 54; i++) {
    const a = rnd() * TAU, rr = R + (rnd() - 0.5) * 0.14;
    o.position.set(Math.cos(a) * rr, (rnd() - 0.5) * 0.12, Math.sin(a) * rr);
    const dir = new Vector3(Math.cos(a) * (rnd() - 0.2), (rnd() - 0.5) * 1.6, Math.sin(a) * (rnd() - 0.2)).normalize();
    o.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), dir);
    o.updateMatrix();
    espinhos.push(new ConeGeometry(0.016, 0.12, 5).translate(0, 0.06, 0).applyMatrix4(o.matrix));
  }
  g.add(malha(mergeGeometries(espinhos), M('#5a3c29', { r: 0.8 })));
  return g;
}
function tumulo() {
  const g = new Group();
  const rocha = malha(rugoso(new RoundedBoxGeometry(1.05, 0.78, 0.8, 4, 0.22), 0.05, 3), M('#cbbda9', { flat: true, r: 0.95 }));
  rocha.position.y = 0.36;
  g.add(rocha);
  g.add(malha(rugoso(new IcosahedronGeometry(0.42, 1), 0.06, 5), M('#bfb09b', { flat: true }), { pos: [0.18, 0.62, -0.12], esc: [1.3, 0.7, 1] }));
  const arco = new Shape();
  arco.moveTo(-0.17, 0);
  arco.lineTo(-0.17, 0.2);
  arco.absarc(0, 0.2, 0.17, Math.PI, 0, true);
  arco.lineTo(0.17, 0);
  arco.lineTo(-0.17, 0);
  const porta = new Mesh(new ShapeGeometry(arco, 16), M('#2f2219', { r: 1 }));
  porta.position.set(-0.12, 0.02, 0.425);
  g.add(porta);
  const pedraG = malha(rugoso(new CylinderGeometry(0.27, 0.27, 0.12, 18, 1), 0.02, 8), M('#b8aa95', { flat: true }));
  pedraG.rotation.set(Math.PI / 2, 0, 0.12);
  pedraG.position.set(0.3, 0.26, 0.5);
  g.add(pedraG);
  return g;
}

// ---------- os cenários ----------
// A camisa fica na frente da ilha, no meio: o que importa em cada cenário fica atrás dela, alto o bastante para
// aparecer acima dos ombros, e dos lados. Cada um devolve { raiz, base, pops (o que entra com um pulo), anima(t) }.
const GRAMA = { grama: '#86b153', borda: '#6d9a45' };
const CENAS = {
  // Jesus Vive: a cruz no monte com o sol nascendo atrás, o túmulo vazio com a pedra removida e os lírios
  ressurreicao() {
    const raiz = new Group();
    const base = ilha({ seed: 2, ...GRAMA });
    raiz.add(base);
    const H = base.userData.topo;
    const pops = [];
    const m = monte(1.15, 0.62, '#88b055', 4);
    m.position.set(-0.05, H - 0.03, -1.0);
    base.add(m);
    pops.push(m);
    const c = cruz('#8a5b3a', 2.45);
    c.position.set(-0.05, H + 0.5, -1.05);
    base.add(c);
    pops.push(c);
    const s = sol({ r: 0.62 });
    s.position.set(-0.05, 2.45, -2.3);
    raiz.add(s);
    pops.push(s);
    const t = tumulo();
    t.position.set(1.28, H, -0.25);
    t.rotation.y = -0.75;
    t.scale.setScalar(0.95);
    base.add(t);
    pops.push(t);
    const flores = [];
    for (const [x, z, h] of [[-1.35, 0.45, 0.26], [-1.15, 0.85, 0.2], [-1.55, 0.05, 0.3], [-0.95, 1.15, 0.17], [1.05, 0.95, 0.22], [1.4, 0.6, 0.27], [0.8, 1.3, 0.16]]) {
      const f = flor({ h, petala: '#ffffff', miolo: '#f2c24f', s: 1.35 });
      f.position.set(x, H, z);
      base.add(f);
      flores.push(f);
      pops.push(f);
    }
    for (const [x, z, sc, sd] of [[-1.3, -0.55, 0.2, 1], [-0.75, -0.25, 0.13, 2], [0.75, -0.6, 0.15, 3]]) {
      const p = pedra(sc, '#c9bca8', sd);
      p.position.set(x, H + sc * 0.3, z);
      base.add(p);
      pops.push(p);
    }
    const ab = arbusto(0.22, ['#6f9f50', '#86b35c'], 3);
    ab.position.set(-1.45, H, -0.2);
    base.add(ab);
    pops.push(ab);
    base.add(tufos(base, { seed: 5, n: 70, cor: '#7da54d' }));
    const n1 = nuvem(0.8, 2);
    n1.position.set(-1.85, 2.3, -1.2);
    raiz.add(n1);
    pops.push(n1);
    const n2 = nuvem(0.6, 5);
    n2.position.set(1.95, 1.75, -0.9);
    raiz.add(n2);
    pops.push(n2);
    return {
      raiz, base, pops,
      anima(t) {
        s.userData.raios.rotation.z = t * 0.12;
        n1.position.x = -1.85 + Math.sin(t * 0.3) * 0.15;
        n2.position.x = 1.95 + Math.sin(t * 0.25 + 1) * 0.12;
        flores.forEach((f, i) => { f.rotation.z = Math.sin(t * 1.3 + i) * 0.08; });
      },
    };
  },
  // Frutos do Espírito: uma árvore grande atrás da camisa, com os nove frutos na copa, a pomba e um cesto
  frutos() {
    const raiz = new Group();
    const base = ilha({ seed: 5, ...GRAMA });
    raiz.add(base);
    const H = base.userData.topo;
    const pops = [];
    const arv = arvore({ h: 1.2, copa: 1.15, seed: 4, blocos: 12, cores: ['#6a9f4f', '#7fb35c', '#5a9046'] });
    arv.position.set(0, H, -1.05);
    base.add(arv);
    pops.push(arv);
    const CORES = ['#e2483f', '#f39a3a', '#f4c84a', '#8a4fa3', '#e7708c', '#b8d14a', '#d9534f', '#f2b36a', '#7b3f8f'];
    const frutas = [];
    const copa = arv.userData.copa;
    for (let i = 0; i < 9; i++) {
      const a = -0.35 + (i / 8) * (Math.PI + 0.7);
      const rr = 1.05 + (i % 2) * 0.12;
      const f = fruta(CORES[i], 0.13);
      f.position.set(Math.cos(a) * rr, Math.sin(a) * rr * 0.82 + 0.05, 0.45 + (i % 3) * 0.12);
      copa.add(f);
      frutas.push(f);
      pops.push(f);
    }
    const p = pomba();
    p.scale.setScalar(1.25);
    raiz.add(p);
    pops.push(p);
    const cesto = new Group();
    const cp = [];
    for (let i = 0; i <= 6; i++) { const t = i / 6; cp.push(new Vector2(0.13 + t * 0.12, t * 0.2)); }
    cesto.add(malha(new LatheGeometry(cp, 18), M('#b9844f', { flat: true, dupla: true })));
    cesto.add(malha(new TorusGeometry(0.25, 0.022, 6, 24), M('#a6733f'), { pos: [0, 0.2, 0], rot: [Math.PI / 2, 0, 0] }));
    for (let i = 0; i < 4; i++) {
      const f = fruta(CORES[(i * 2) % 9], 0.085);
      f.position.set(Math.cos(i * 1.6) * 0.1, 0.2, Math.sin(i * 1.6) * 0.1);
      cesto.add(f);
    }
    cesto.position.set(1.35, H, 0.45);
    cesto.scale.setScalar(1.2);
    base.add(cesto);
    pops.push(cesto);
    for (const [x, z, i] of [[-1.2, 0.7, 0], [-0.95, 1.05, 4], [-1.45, 0.25, 2]]) {
      const f = fruta(CORES[i], 0.11);
      f.position.set(x, H + 0.1, z);
      f.rotation.z = 1.2;
      base.add(f);
      pops.push(f);
    }
    const ab = arbusto(0.22, ['#6f9f50', '#86b35c'], 6);
    ab.position.set(-1.35, H, -0.45);
    base.add(ab);
    pops.push(ab);
    const ab2 = arbusto(0.17, ['#6f9f50', '#86b35c'], 8);
    ab2.position.set(1.3, H, -0.55);
    base.add(ab2);
    pops.push(ab2);
    base.add(tufos(base, { seed: 9, n: 70, cor: '#7da54d' }));
    for (let i = 0; i < 6; i++) {
      const f = flor({ h: 0.13, petala: i % 2 ? '#f6d9e3' : '#ffffff', miolo: '#f2c24f', s: 1.15 });
      f.position.set((i % 2 ? 1 : -1) * (0.95 + (i % 3) * 0.2), H, 0.1 + (i % 3) * 0.35);
      base.add(f);
      pops.push(f);
    }
    return {
      raiz, base, pops,
      anima(t) {
        const a = t * 0.5;
        p.position.set(Math.cos(a) * 1.95, 2.3 + Math.sin(t * 1.7) * 0.15, Math.sin(a) * 0.9 - 0.7);
        p.rotation.y = -a + Math.PI;
        p.rotation.z = Math.sin(a) * 0.25;
        const bate = Math.sin(t * 11) * 0.75;
        p.userData.asas[0].rotation.z = bate;
        p.userData.asas[1].rotation.z = -bate;
        frutas.forEach((f, i) => { f.rotation.z = Math.sin(t * 1.6 + i * 0.7) * 0.12; });
        copa.rotation.z = Math.sin(t * 0.7) * 0.015;
      },
    };
  },
  // Faith: a fé do tamanho de um grão de mostarda, que move montanhas (uma delas sai do lugar e flutua)
  montanhas() {
    const raiz = new Group();
    const base = ilha({ seed: 8, grama: '#93b358', borda: '#7d9c4b', rochas: ['#d79c86', '#c4806f', '#e0ad94', '#b8705f'] });
    raiz.add(base);
    const H = base.userData.topo;
    const pops = [];
    for (const [x, z, r, h, sd] of [[-0.95, -0.85, 0.78, 1.95, 1], [0.3, -1.15, 0.92, 2.45, 2], [1.25, -0.6, 0.62, 1.7, 3], [-0.25, -0.45, 0.5, 1.2, 4]]) {
      const mt = montanha({ r, h, seed: sd, cor: sd % 2 ? '#e29784' : '#d9877a', base: '#b86a5e' });
      mt.position.set(x, H - 0.02, z);
      base.add(mt);
      pops.push(mt);
    }
    // a montanha que saiu do lugar
    const voa = new Group();
    voa.add(montanha({ r: 0.42, h: 0.95, seed: 9, cor: '#e8a08a', base: '#c27566' }));
    voa.add(malha(rugoso(new ConeGeometry(0.44, 0.5, 9, 3), 0.05, 4), M('#c98e67', { flat: true }), { pos: [0, -0.24, 0], rot: [Math.PI, 0, 0] }));
    voa.add(malha(new CylinderGeometry(0.44, 0.44, 0.06, 9), M('#93b358', { flat: true }), { pos: [0, 0, 0] }));
    raiz.add(voa);
    pops.push(voa);
    const caem = [];
    for (let i = 0; i < 4; i++) {
      const q = pedra(0.05 + i * 0.012, '#c98e67', i + 2);
      voa.add(q);
      q.userData.fase = i / 4;
      caem.push(q);
    }
    // o grão de mostarda que brotou
    const broto = new Group();
    broto.add(malha(new SphereGeometry(0.05, 12, 10), M('#e5b545', { r: 0.4 }), { pos: [0, 0.03, 0] }));
    broto.add(malha(new CylinderGeometry(0.012, 0.016, 0.22, 6), M('#6fa14b'), { pos: [0, 0.13, 0] }));
    for (const lado of [-1, 1]) broto.add(malha(new SphereGeometry(0.07, 12, 8), M('#86bd5a'), { pos: [lado * 0.06, 0.25, 0], rot: [0, 0, lado * -0.6], esc: [1.4, 0.3, 0.8] }));
    const brilhoB = halo('#ffe39c', 0.8, 0.85);
    brilhoB.position.y = 0.15;
    broto.add(brilhoB);
    broto.scale.setScalar(1.7);
    broto.position.set(1.3, H, 0.75);
    base.add(broto);
    pops.push(broto);
    for (const [x, z, h, sd] of [[-1.45, 0.2, 0.7, 1], [-1.2, 0.65, 0.5, 2], [1.55, 0.05, 0.6, 3], [-1.55, -0.35, 0.55, 4]]) {
      const pi = pinheiro(h, '#5a8a4b', sd);
      pi.position.set(x, H, z);
      base.add(pi);
      pops.push(pi);
    }
    base.add(tufos(base, { seed: 12, n: 55, cor: '#8aa653' }));
    const n1 = nuvem(0.6, 8);
    n1.position.set(1.95, 2.2, -1.2);
    raiz.add(n1);
    pops.push(n1);
    return {
      raiz, base, pops,
      anima(t) {
        voa.position.set(-1.8, 2.35 + Math.sin(t * 0.9) * 0.14, -0.7);
        voa.rotation.y = t * 0.25;
        voa.rotation.z = Math.sin(t * 0.6) * 0.08;
        caem.forEach((q, i) => {
          const f = (t * 0.35 + q.userData.fase) % 1;
          q.position.set(Math.cos(i * 2.1) * 0.2, -0.45 - f * 1.1, Math.sin(i * 2.1) * 0.2);
          q.scale.setScalar(Math.max(0.001, 1 - f));
        });
        broto.rotation.z = Math.sin(t * 1.4) * 0.06;
        n1.position.x = 1.9 + Math.sin(t * 0.3) * 0.12;
      },
    };
  },
  // Jesus está voltando: a coroa no céu, a luz descendo entre as nuvens e a ampulheta ("daquele dia e hora ninguém sabe")
  volta() {
    const raiz = new Group();
    const base = ilha({ seed: 11, grama: '#9cb865', borda: '#839f55', rochas: ['#cf9a74', '#bd855f', '#dcae88', '#ad7553'] });
    raiz.add(base);
    const H = base.userData.topo;
    const pops = [];
    const c = coroa();
    c.scale.setScalar(1.15);
    raiz.add(c);
    pops.push(c);
    const hc = halo('#ffe2a0', 3.0, 0.9);
    hc.position.set(0, 2.75, -1.5);
    raiz.add(hc);
    pops.push(hc);
    const fx = feixes(9, 3.6, '#ffe7ad', 0.5);
    fx.position.set(0, 1.35, -1.0);
    raiz.add(fx);
    pops.push(fx);
    const nuvens = [];
    for (const [x, y, z, s, sd] of [[-1.45, 2.35, -1.1, 0.85, 1], [1.5, 2.45, -1.2, 0.8, 2], [-2.0, 1.35, -0.6, 0.6, 3], [2.05, 1.4, -0.5, 0.55, 4], [-0.8, 3.05, -1.6, 0.45, 5], [0.9, 3.1, -1.7, 0.4, 6]]) {
      const n = nuvem(s, sd);
      n.position.set(x, y, z);
      n.userData.x = x;
      raiz.add(n);
      nuvens.push(n);
      pops.push(n);
    }
    const am = ampulheta();
    am.position.set(1.3, H, 0.25);
    am.scale.setScalar(1.25);
    base.add(am);
    pops.push(am);
    const estrelas = [];
    for (const [x, y, z, s] of [[-1.25, 3.2, -1.1, 0.1], [1.4, 3.25, -1.2, 0.08], [-2.1, 2.05, -0.8, 0.07], [2.15, 2.0, -0.6, 0.09], [0.05, 3.6, -1.3, 0.06]]) {
      const e = estrela(s);
      e.position.set(x, y, z);
      raiz.add(e);
      estrelas.push(e);
      pops.push(e);
    }
    for (const [x, z, sd] of [[-1.35, -0.1, 1], [-1.0, -0.75, 2], [1.0, -0.8, 3]]) {
      const ab = arbusto(0.18, ['#8fab5d', '#a3bd6a'], sd);
      ab.position.set(x, H, z);
      base.add(ab);
      pops.push(ab);
    }
    for (const [x, z] of [[-1.3, 0.55], [-1.05, 0.9], [-1.55, 0.3], [1.0, 0.95], [-0.8, 1.2]]) {
      const f = flor({ h: 0.15, petala: '#fff3c8', miolo: '#e9a93f', s: 1.25 });
      f.position.set(x, H, z);
      base.add(f);
      pops.push(f);
    }
    base.add(tufos(base, { seed: 14, n: 55, cor: '#93aa5f' }));
    return {
      raiz, base, pops,
      anima(t) {
        c.position.set(0, 2.75 + Math.sin(t * 1.1) * 0.08, -0.95);
        c.rotation.set(0.28, t * 0.45, 0);
        fx.rotation.y = t * 0.15;
        nuvens.forEach((n, i) => { n.position.x = n.userData.x + Math.sin(t * 0.3 + i) * 0.1; });
        estrelas.forEach((e, i) => { e.material.opacity = 0.6 + Math.sin(t * 2.2 + i * 1.7) * 0.4; e.rotation.z = t * 0.4 + i; });
        am.rotation.y = Math.sin(t * 0.5) * 0.2;
      },
    };
  },
  // Viver é Cristo: a coroa de espinhos da estampa, no alto, e um campo florido com oliveiras e borboletas (a vida)
  espinhos() {
    const raiz = new Group();
    const base = ilha({ seed: 14, ...GRAMA });
    raiz.add(base);
    const H = base.userData.topo;
    const pops = [];
    const ce = coroaEspinhos();
    ce.scale.setScalar(1.05);
    raiz.add(ce);
    pops.push(ce);
    const hl = halo('#ffe4a6', 3.1, 0.95);
    hl.position.set(0, 2.62, -1.6);
    raiz.add(hl);
    pops.push(hl);
    for (const [x, z, h, c, sd] of [[-1.2, -0.75, 1.05, 0.7, 3], [1.25, -0.8, 0.9, 0.62, 7]]) {
      const ol = arvore({ h, copa: c, seed: sd, blocos: 7, cores: ['#93a46c', '#a5b67a', '#849760'], tronco: '#7a5a42' });
      ol.position.set(x, H, z);
      base.add(ol);
      pops.push(ol);
    }
    const CORES = ['#ffffff', '#f4cf55', '#efa3b9', '#b9a2df', '#f39a5b'];
    const rnd = sorteio(21);
    const flores = [];
    for (let i = 0; i < 26; i++) {
      const a = rnd() * TAU, rr = 0.55 + Math.sqrt(rnd()) * 1.1;
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr * 0.9;
      if (Math.abs(x) < 0.75 && z > -0.3) continue;
      const f = flor({ h: 0.1 + rnd() * 0.16, petala: CORES[i % CORES.length], miolo: i % 5 === 1 ? '#c98a2e' : '#f2c24f', s: 1.25 });
      f.position.set(x, H, z);
      base.add(f);
      flores.push(f);
      pops.push(f);
    }
    const bs = [borboleta('#f29a4c'), borboleta('#7fa7e0'), borboleta('#f2c94c')];
    bs.forEach((b) => { b.scale.setScalar(1.4); raiz.add(b); pops.push(b); });
    for (const [x, z, s, sd] of [[1.45, 0.45, 0.17, 4], [-1.5, 0.35, 0.14, 5]]) {
      const p = pedra(s, '#c4b8a6', sd);
      p.position.set(x, H + s * 0.3, z);
      base.add(p);
      pops.push(p);
    }
    base.add(tufos(base, { seed: 17, n: 75, cor: '#7da54d' }));
    return {
      raiz, base, pops,
      anima(t) {
        ce.position.set(0, 2.62 + Math.sin(t * 0.9) * 0.07, -1.0);
        ce.rotation.set(1.25, t * 0.2, 0);
        bs.forEach((b, i) => {
          const k = t * (0.45 + i * 0.12) + i * 2.1;
          b.position.set(Math.sin(k) * (1.55 + i * 0.2), 0.7 + i * 0.55 + Math.sin(k * 2.3) * 0.2, Math.cos(k) * 0.9 - 0.3);
          b.rotation.y = -k;
          const bate = Math.sin(t * 16 + i) * 0.9;
          b.userData.asas[0].rotation.z = bate;
          b.userData.asas[1].rotation.z = -bate;
        });
        flores.forEach((f, i) => { f.rotation.z = Math.sin(t * 1.2 + i) * 0.07; });
      },
    };
  },
};

export function cenarios3d(el, { pecas = [], inicial = 0, reduced = false, lenis = null, onReady, onArrasta } = {}) {
  const teste = document.createElement('canvas');
  if (!(teste.getContext('webgl2') || teste.getContext('webgl'))) return null;
  let renderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    return null;
  }
  const estreito = el.clientWidth < 560;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, estreito ? 1.75 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  el.appendChild(renderer.domElement);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;
  scene.add(new HemisphereLight('#fff4e2', '#9c8a6c', 1.45));
  const sol0 = new DirectionalLight('#fff0d8', 2.3);
  sol0.position.set(2.6, 6.5, 4.5);
  sol0.target.position.set(0, -0.6, 0);
  sol0.castShadow = true;
  sol0.shadow.mapSize.set(estreito ? 1024 : 2048, estreito ? 1024 : 2048);
  Object.assign(sol0.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 1, far: 18 });
  sol0.shadow.bias = -0.0004;
  sol0.shadow.normalBias = 0.02;
  scene.add(sol0, sol0.target);
  const fill = new DirectionalLight('#e3ecff', 0.55);
  fill.position.set(-4, 2, 2);
  scene.add(fill);

  const camera = new PerspectiveCamera(30, 1, 0.1, 60);
  const ALVO = new Vector3(0, 0.62, 0);
  const ELEV = 0.27; // a câmera olha um pouco de cima: o fundo da ilha sobe na tela, acima da camisa
  const PALCO_Y = -0.75;

  // palco: as ilhas (gira com o arraste e balança); na frente, a camisa
  const palco = new Group();
  palco.position.y = PALCO_Y;
  scene.add(palco);
  const chao = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: sombraTex(), transparent: true, depthWrite: false, toneMapped: false }));
  chao.rotation.x = -Math.PI / 2;
  chao.position.y = PALCO_Y - 2.1;
  chao.scale.set(3.4, 2.0, 1);
  scene.add(chao);

  const vitrine = new Group();
  scene.add(vitrine);
  const CAM_Z = 1.15, CAM_H = 2.4;
  const camisas = [0, 1].map(() => {
    const m = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }));
    m.renderOrder = 10;
    m.visible = false;
    vitrine.add(m);
    return m;
  });
  let frente = 0;

  const cenas = [];
  const texturas = [];
  const cena = (i) => {
    if (!cenas[i]) {
      const c = CENAS[pecas[i].cena]();
      c.raiz.visible = false;
      c.olha = [];
      c.raiz.traverse((o) => {
        if (o.isMesh || o.isGroup) o.userData.s0 = o.scale.clone();
        if (o.userData.olha) c.olha.push(o);
      });
      palco.add(c.raiz);
      cenas[i] = c;
    }
    return cenas[i];
  };
  const foto = (i) => (texturas[i] ??= recorta(pecas[i].foto));

  const st = { t: 0, atual: -1, mx: 0, my: 0, mxS: 0, myS: 0, prog: 0, progS: 0, giro: 0, vel: 0, visivel: true, pronto: false, trocando: null };

  function poeCamisa(m, f) {
    m.material.map = f.tex;
    m.material.needsUpdate = true;
    const h = CAM_H, w = h * f.aspecto;
    m.scale.set(w, h, 1);
    // a barra da camisa fica um pouco acima do gramado
    // a barra da camisa logo acima do gramado, na frente da ilha
    m.userData.y = PALCO_Y + 0.3 - (0.5 - f.barra) * h;
    m.position.set(0, m.userData.y, CAM_Z);
    m.rotation.x = -ELEV * 0.8;
    m.visible = true;
  }

  async function mostra(i, { imediato = false } = {}) {
    if (i === st.atual) return;
    const ant = st.atual;
    st.atual = i;
    const f = await foto(i);
    if (st.atual !== i) return;
    const nova = cena(i);
    const velha = ant >= 0 ? cenas[ant] : null;
    st.trocando?.kill();
    st.trocando = null;
    cenas.forEach((c) => { if (c && c !== nova && c !== velha) c.raiz.visible = false; });
    const mA = camisas[frente], mN = camisas[1 - frente];
    frente = 1 - frente;
    poeCamisa(mN, f);
    if (imediato || reduced) {
      if (velha) velha.raiz.visible = false;
      nova.raiz.visible = true;
      nova.pops.forEach((o) => o.scale.copy(o.userData.s0));
      nova.raiz.position.y = 0;
      nova.raiz.scale.setScalar(1);
      nova.raiz.rotation.y = 0;
      mA.visible = false;
      mN.material.opacity = 1;
      desenhar(0);
      return;
    }
    const tl = gsap.timeline();
    st.trocando = tl;
    if (velha) {
      tl.to([...velha.pops].reverse().map((o) => o.scale), { x: 0.001, y: 0.001, z: 0.001, duration: 0.32, ease: 'power2.in', stagger: 0.012 }, 0);
      tl.to(velha.raiz.position, { y: -1.6, duration: 0.65, ease: 'power3.in' }, 0.08);
      tl.to(velha.raiz.scale, { x: 0.7, y: 0.7, z: 0.7, duration: 0.65, ease: 'power3.in' }, 0.08);
      tl.to(velha.raiz.rotation, { y: 0.7, duration: 0.65, ease: 'power3.in', onComplete: () => { velha.raiz.visible = false; } }, 0.08);
    }
    if (mA.visible) {
      tl.to(mA.material, { opacity: 0, duration: 0.45, ease: 'power2.in' }, 0);
      tl.to(mA.position, { y: mA.userData.y - 0.35, duration: 0.5, ease: 'power3.in', onComplete: () => { mA.visible = false; } }, 0);
    }
    const t0 = velha ? 0.6 : 0;
    tl.add(() => {
      nova.raiz.visible = true;
      nova.pops.forEach((o) => o.scale.set(0.001, 0.001, 0.001));
    }, t0);
    tl.fromTo(nova.raiz.position, { y: -1.8 }, { y: 0, duration: 1.4, ease: 'expo.out', immediateRender: false }, t0);
    tl.fromTo(nova.raiz.scale, { x: 0.72, y: 0.72, z: 0.72 }, { x: 1, y: 1, z: 1, duration: 1.4, ease: 'expo.out', immediateRender: false }, t0);
    tl.fromTo(nova.raiz.rotation, { y: -0.8 }, { y: 0, duration: 1.6, ease: 'expo.out', immediateRender: false }, t0);
    nova.pops.forEach((o, k) => {
      tl.to(o.scale, { x: o.userData.s0.x, y: o.userData.s0.y, z: o.userData.s0.z, duration: 0.85, ease: 'back.out(2.2)' }, t0 + 0.3 + k * 0.035);
    });
    tl.fromTo(mN.material, { opacity: 0 }, { opacity: 1, duration: 0.7, ease: 'power2.out', immediateRender: true }, t0 + 0.15);
    tl.fromTo(mN.position, { y: mN.userData.y - 0.45 }, { y: mN.userData.y, duration: 1.3, ease: 'expo.out', immediateRender: true }, t0 + 0.15);
    const s = mN.scale.clone();
    tl.fromTo(mN.scale, { x: s.x * 0.9, y: s.y * 0.9 }, { x: s.x, y: s.y, duration: 1.3, ease: 'elastic.out(1, 0.6)', immediateRender: true }, t0 + 0.15);
  }

  function medir() {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tg = Math.tan((camera.fov * Math.PI) / 360);
    // cabe a cena inteira: 4,9 de largura e 6,1 de altura
    const d = Math.max(3.05 / tg, 2.45 / (tg * camera.aspect));
    camera.userData.d = d;
    camera.updateProjectionMatrix();
    if ((reduced || !st.visivel) && st.pronto) desenhar(0);
  }
  new ResizeObserver(medir).observe(el);
  medir();

  // mouse: a câmera anda um pouco (a camisa e o cenário se descolam); arrastar gira a ilha
  if (!reduced) {
    if (matchMedia('(hover: hover)').matches) {
      addEventListener('pointermove', (e) => {
        st.mx = (e.clientX / innerWidth) * 2 - 1;
        st.my = (e.clientY / innerHeight) * 2 - 1;
      }, { passive: true });
    }
    let x0 = null, ult = 0, tU = 0, andou = 0, avisou = false;
    el.addEventListener('pointerdown', (e) => {
      x0 = e.clientX; ult = 0; tU = performance.now(); andou = 0; avisou = false;
      el.setPointerCapture?.(e.pointerId);
      el.classList.add('is-drag');
    });
    el.addEventListener('pointermove', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0, k = 5 / Math.max(320, el.clientWidth);
      x0 = e.clientX;
      andou += Math.abs(dx);
      if (andou > 10 && !avisou) { avisou = true; onArrasta?.(); }
      st.giro += dx * k;
      const agora = performance.now();
      ult = ((dx * k) / Math.max(8, agora - tU)) * 1000;
      tU = agora;
    });
    const solta = () => {
      if (x0 === null) return;
      x0 = null;
      st.vel = Math.max(-5, Math.min(5, ult));
      el.classList.remove('is-drag');
    };
    el.addEventListener('pointerup', solta);
    el.addEventListener('pointercancel', solta);
  }
  new IntersectionObserver(([e]) => { st.visivel = e.isIntersecting; }, { rootMargin: '80px' }).observe(el);

  const qPai = new Quaternion();
  function desenhar(dt) {
    const suave = (v, a, k) => v + (a - v) * Math.min(1, dt * k);
    st.t += dt;
    const t = st.t;
    st.mxS = suave(st.mxS, st.mx, 2.2);
    st.myS = suave(st.myS, st.my, 2.2);
    st.progS = suave(st.progS, st.prog, 6);
    st.vel *= Math.exp(-dt * 2.2);
    st.giro += st.vel * dt;
    // depois de girar, volta para a volta inteira mais perto
    const alvoGiro = Math.round(st.giro / TAU) * TAU;
    if (Math.abs(st.vel) < 0.25) st.giro = suave(st.giro, alvoGiro, 1.2);
    const v = lenis ? Math.max(-1, Math.min(1, lenis.velocity * 0.02)) : 0;
    palco.rotation.y = st.giro + (reduced ? -0.18 : Math.sin(t * 0.32) * 0.22 + v * 0.15);
    palco.position.y = PALCO_Y + (reduced ? 0 : Math.sin(t * 0.8) * 0.05) - st.progS * 0.6;
    const atual = cenas[st.atual];
    if (atual && !reduced) {
      atual.anima(t);
      for (const s of atual.base.userData.soltas) s.position.y = s.userData.base + Math.sin(t * 1.2 + s.userData.fase) * 0.06;
    } else if (atual) atual.anima(1.3);
    vitrine.position.y = (reduced ? 0 : Math.sin(t * 1.05) * 0.04) - st.progS * 0.25;
    vitrine.rotation.y = st.mxS * 0.06;
    vitrine.rotation.z = reduced ? 0 : Math.sin(t * 0.6) * 0.012;
    const d = camera.userData.d || 10;
    camera.position.set(ALVO.x + st.mxS * 0.55, ALVO.y + d * Math.sin(ELEV) - st.myS * 0.3 + st.progS * 0.6, d * Math.cos(ELEV));
    camera.lookAt(ALVO);
    // sóis, brilhos e estrelas olham sempre para a câmera
    for (const c of cenas) {
      if (!c?.raiz.visible) continue;
      for (const o of c.olha) {
        o.parent.updateWorldMatrix(true, false);
        o.quaternion.copy(camera.quaternion).premultiply(o.parent.getWorldQuaternion(qPai).invert());
      }
    }
    chao.material.opacity = 0.7 * (atual ? atual.raiz.scale.x : 0) * (1 - st.progS);
    renderer.render(scene, camera);
  }

  if (!reduced) {
    gsap.ticker.add((time, ms) => {
      if (!st.pronto || !st.visivel || document.hidden) return;
      desenhar(Math.min(0.05, ms / 1000));
    });
  }

  // a primeira camisa e o primeiro cenário, depois as outras fotos, já prontas para a troca
  foto(inicial).then(() => {
    st.pronto = true;
    mostra(inicial, { imediato: reduced });
    onReady?.();
    const resto = () => pecas.forEach((_, i) => { foto(i); });
    'requestIdleCallback' in window ? requestIdleCallback(resto, { timeout: 2500 }) : setTimeout(resto, 1200);
  }).catch(() => {});

  return {
    mostra: (i) => mostra(i),
    // 0 a 1: quanto a capa já saiu da tela
    setProgress(p) {
      st.prog = p;
      if (reduced && st.pronto) { st.progS = p; desenhar(0); }
    },
  };
}
