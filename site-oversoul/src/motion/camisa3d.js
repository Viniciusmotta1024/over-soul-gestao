// Camisa 3D do Vista o seu Ministério (three.js): uma camiseta oversize lisa, com volume, que balança devagar, segue
// o mouse, dá para girar arrastando e troca de cor (setCor) entre as cores que a OverSoul tem.
//
// Não há modelo 3D: a camisa sai da silhueta (frente e costas, com decotes diferentes), "inflada" pela distância até a
// borda (o tronco fica mais cheio que as mangas, como num corpo), com uma gola por cima e um tecido com brilho de
// algodão (sheen). Sem WebGL, devolve null e a página mostra uma foto.
import {
  WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, BufferAttribute, Mesh, Group, Color,
  MeshPhysicalMaterial, MeshBasicMaterial, PMREMGenerator, NeutralToneMapping, CanvasTexture, RepeatWrapping,
  FrontSide, BackSide, DirectionalLight, TubeGeometry, CatmullRomCurve3, Vector3, PlaneGeometry,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { gsap } from 'gsap';
import Delaunator from 'delaunator';

// ---------- silhueta ----------
// metade direita, do centro do decote até o centro da barra; a esquerda é o espelho. A camisa vai de y -1 a 1.
const NECK = 0.3; // meia largura da gola
function curva(a, c, b, n, out) {
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
  }
}
function decote(fundo, n = 16) {
  const d = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * (Math.PI / 2);
    d.push([NECK * Math.sin(t), 0.97 - fundo * Math.cos(t)]);
  }
  return d;
}
// cada ponto leva [x, y, aberto]: aberto = 1 na boca da manga e na barra, que ficam abertas (dá para ver o avesso)
function silhueta(fundo) {
  const d = decote(fundo);
  const N = [NECK, 0.97], S = [0.7, 0.875], SO = [1.04, 0.5], SE = [0.865, 0.285], A = [0.665, 0.455];
  const H = [0.675, -0.965], B = [0, -0.995];
  const abre = () => { d[d.length - 1][2] = 1; };
  const marca = (de) => { for (let i = de; i < d.length; i++) d[i][2] = 1; };
  curva(N, [0.5, 0.945], S, 10, d);
  curva(S, [0.9, 0.715], SO, 12, d);
  abre();
  let de = d.length;
  curva(SO, [0.955, 0.39], SE, 6, d);
  marca(de);
  curva(SE, [0.7, 0.36], A, 10, d);
  curva(A, [0.668, -0.25], H, 30, d);
  abre();
  de = d.length;
  curva(H, [0.36, -1.002], B, 16, d);
  marca(de);
  for (const p of d) p[2] = p[2] || 0;
  const esq = d.slice(1, -1).reverse().map(([x, y, a]) => [-x, y, a]);
  return d.concat(esq);
}

function dentro(poly, x, y) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
// distância até a borda, o ponto da borda mais perto e se ali a camisa é aberta
function borda(poly, x, y, out) {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay, aa] = poly[j], [bx, by, ba] = poly[i];
    const vx = bx - ax, vy = by - ay;
    let t = ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qx = ax + vx * t, qy = ay + vy * t, d = (x - qx) ** 2 + (y - qy) ** 2;
    if (d < best) { best = d; out[0] = qx; out[1] = qy; out[2] = aa && ba ? 1 : 0; }
  }
  return Math.sqrt(best);
}

// dobras leves do pano (sem nada na borda)
function dobra(x, y, lado) {
  const ax = Math.sqrt(x * x + 0.02); // |x| sem quina no meio
  return (
    0.014 * Math.sin(7.5 * y + 5.0 * ax + 0.6 * lado) * Math.sin(3.1 * x - 1.3 * y) +
    0.007 * Math.sin(13 * y - 9 * ax + 1.7) * Math.max(0, 0.55 - y) +
    0.006 * Math.sin(18 * ax + 4 * y) * Math.max(0, y - 0.25)
  );
}

// um lado da camisa (1 frente, -1 costas). O volume sai de uma grade: a "pressão" dentro da silhueta (equação de
// Poisson) dá uma superfície lisa, sem vinco. Na borda fechada (ombro, lados, gola) ela vai a zero e frente e costas se
// encontram; na boca da manga e na barra ela continua (Neumann), e a camisa termina aberta, com espessura. A malha é
// outra: pontos iguais ao longo da borda e a grade por dentro, triangulados (Delaunay), para a borda sair lisa.
function painel(poly, passo, lado) {
  const X0 = -1.12, X1 = 1.12, Y0 = -1.06, Y1 = 1.01;
  const nx = Math.ceil((X1 - X0) / passo) + 1, ny = Math.ceil((Y1 - Y0) / passo) + 1;
  const n = nx * ny;
  const den = new Uint8Array(n), abre = new Uint8Array(n), bd = new Float32Array(n);
  const q = [0, 0, 0];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, x = X0 + i * passo, y = Y0 + j * passo;
    den[k] = dentro(poly, x, y) ? 1 : 0;
    bd[k] = borda(poly, x, y, q);
    if (!den[k] && bd[k] < passo * 1.5) abre[k] = q[2];
  }
  const u = new Float32Array(n);
  const h2 = passo * passo;
  const viz = (m, k) => (den[m] ? u[m] : abre[m] ? u[k] : 0);
  for (let it = 0; it < 460; it++) {
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const k = j * nx + i;
      if (!den[k]) continue;
      const g = (viz(k - 1, k) + viz(k + 1, k) + viz(k - nx, k) + viz(k + nx, k) + h2) * 0.25;
      u[k] += 1.9 * (g - u[k]);
    }
  }
  // fora da silhueta: zero na borda fechada, o valor de dentro na aberta (para interpolar até a borda)
  for (let k = 0; k < n; k++) {
    if (den[k]) continue;
    if (abre[k]) {
      let s = 0, c = 0;
      for (const m of [k - 1, k + 1, k - nx, k + nx, k - nx - 1, k - nx + 1, k + nx - 1, k + nx + 1]) {
        if (m >= 0 && m < n && den[m]) { s += u[m]; c++; }
      }
      u[k] = c ? s / c : 0;
    }
  }
  const U = (x, y) => {
    const fx = (x - X0) / passo, fy = (y - Y0) / passo;
    const i = Math.max(0, Math.min(nx - 2, Math.floor(fx))), j = Math.max(0, Math.min(ny - 2, Math.floor(fy)));
    const tx = fx - i, ty = fy - j, k = j * nx + i;
    return (u[k] * (1 - tx) + u[k + 1] * tx) * (1 - ty) + (u[k + nx] * (1 - tx) + u[k + nx + 1] * tx) * ty;
  };

  // pontos: a borda reamostrada com o mesmo passo, e a grade de dentro longe dela
  const px = [], py = [], tipo = [], nbx = [], nby = []; // tipo: 0 dentro, 1 borda fechada, 2 borda aberta
  const L = poly.length;
  for (let i = 0; i < L; i++) {
    const [ax, ay, aa] = poly[i], [bx, by, ba] = poly[(i + 1) % L];
    const len = Math.hypot(bx - ax, by - ay);
    const m = Math.max(1, Math.round(len / (passo * 0.9)));
    let ox = by - ay, oy = -(bx - ax);
    const l = Math.hypot(ox, oy) || 1;
    ox /= l; oy /= l;
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    if (dentro(poly, mx + ox * 1e-3, my + oy * 1e-3)) { ox = -ox; oy = -oy; }
    for (let t = 0; t < m; t++) {
      const f = t / m;
      px.push(ax + (bx - ax) * f); py.push(ay + (by - ay) * f);
      tipo.push(aa && ba ? 2 : 1); nbx.push(ox); nby.push(oy);
    }
  }
  for (let k = 0; k < n; k++) {
    if (den[k] && bd[k] > passo * 0.55) {
      px.push(X0 + (k % nx) * passo); py.push(Y0 + Math.floor(k / nx) * passo);
      tipo.push(0); nbx.push(0); nby.push(0);
    }
  }
  const N = px.length;
  const coords = new Float64Array(N * 2);
  for (let i = 0; i < N; i++) { coords[2 * i] = px[i]; coords[2 * i + 1] = py[i]; }
  const tri = new Delaunator(coords).triangles;

  // a normal de borda é a média das duas arestas vizinhas (suaviza os cantos)
  const pos = new Float32Array(N * 3), uv = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    const x = px[i], y = py[i];
    const d = tipo[i] === 1 ? 0 : Math.max(0, U(x, y));
    const zc = 0.3;
    const cheio = zc * Math.tanh((1.38 * Math.sqrt(d)) / zc) * (1 + 0.05 * Math.max(0, y));
    const z = d > 0 ? cheio + dobra(x, y, lado) * Math.min(1, cheio / 0.12) : 0;
    pos[3 * i] = x; pos[3 * i + 1] = y; pos[3 * i + 2] = z * lado;
    uv[2 * i] = (x - X0) / (X1 - X0); uv[2 * i + 1] = (y - Y0) / (Y1 - Y0);
  }
  const ind = [];
  for (let t = 0; t < tri.length; t += 3) {
    let a = tri[t], b = tri[t + 1], c = tri[t + 2];
    const cx = (px[a] + px[b] + px[c]) / 3, cy = (py[a] + py[b] + py[c]) / 3;
    if (!dentro(poly, cx, cy)) continue;
    const area = (px[b] - px[a]) * (py[c] - py[a]) - (px[c] - px[a]) * (py[b] - py[a]);
    if (Math.abs(area) < 1e-12) continue;
    if ((area > 0) !== (lado > 0)) { const s = b; b = c; c = s; }
    ind.push(a, b, c);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  g.setIndex(ind);
  g.computeVertexNormals();
  // na borda fechada, a normal deita para fora: frente e costas se encontram sem quina
  const nor = g.attributes.normal;
  const borda0 = [];
  for (let i = 0; i < N; i++) if (tipo[i]) borda0.push(i);
  for (let j = 0; j < borda0.length; j++) {
    const i = borda0[j];
    if (tipo[i] !== 1) continue;
    const p = borda0[(j - 1 + borda0.length) % borda0.length];
    let ox = nbx[i] + nbx[p], oy = nby[i] + nby[p];
    const l = Math.hypot(ox, oy) || 1;
    nor.setXYZ(i, ox / l, oy / l, 0);
  }
  return g;
}

// gola: um cordão que passa pelo decote da frente e pelo das costas
function gola(fundoF, fundoC) {
  const f = decote(fundoF, 20), c = decote(fundoC, 20);
  const pts = [];
  // esquerda → frente → direita → costas → esquerda
  for (let i = f.length - 1; i > 0; i--) pts.push(new Vector3(-f[i][0], f[i][1], 0.018 * (1 - i / f.length) + 0.006));
  for (let i = 0; i < f.length; i++) pts.push(new Vector3(f[i][0], f[i][1], 0.018 * (1 - i / f.length) + 0.006));
  for (let i = c.length - 2; i > 0; i--) pts.push(new Vector3(c[i][0], c[i][1], -0.012 * (1 - i / c.length) - 0.004));
  for (let i = 0; i < c.length - 1; i++) pts.push(new Vector3(-c[i][0], c[i][1], -0.012 * (1 - i / c.length) - 0.004));
  return new TubeGeometry(new CatmullRomCurve3(pts, true, 'centripetal'), 160, 0.024, 10, true);
}

// textura miúda do algodão (relevo), para a luz não ficar de plástico
function malha() {
  const S = 256, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(S, S);
  const h = new Float32Array(S * S);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const ruido = new Float32Array(S * S).map(() => rnd());
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const col = Math.abs(Math.sin((Math.PI * x) / 3));
    const v = 0.55 * col * (0.6 + 0.4 * Math.sin((Math.PI * (y + (x % 3))) / 2.5)) + 0.45 * ruido[y * S + x];
    h[y * S + x] = v;
  }
  const at = (x, y) => h[((y + S) % S) * S + ((x + S) % S)];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = at(x + 1, y) - at(x - 1, y), dy = at(x, y + 1) - at(x, y - 1);
    const l = Math.hypot(dx, dy, 1);
    const i = (y * S + x) * 4;
    img.data[i] = ((-dx / l) * 0.5 + 0.5) * 255;
    img.data[i + 1] = ((dy / l) * 0.5 + 0.5) * 255;
    img.data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new CanvasTexture(cv);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(9, 9);
  return t;
}

// sombra no chão: um borrão redondo
function sombra() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(43,31,22,0.55)');
  g.addColorStop(0.45, 'rgba(43,31,22,0.22)');
  g.addColorStop(1, 'rgba(43,31,22,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const m = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: new CanvasTexture(cv), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

export function camisa3d(el, { cor = '#4b5b32', reduced = false, lenis = null, onReady } = {}) {
  const teste = document.createElement('canvas');
  if (!(teste.getContext('webgl2') || teste.getContext('webgl'))) return null;
  let renderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    return null;
  }
  const estreito = () => el.clientWidth < 560;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 0.9;
  el.appendChild(renderer.domElement);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;
  const luz = new DirectionalLight(0xfff4e6, 1.35);
  luz.position.set(-3.2, 3.0, 2.6);
  scene.add(luz);
  const contra = new DirectionalLight(0xffffff, 0.7);
  contra.position.set(2.6, 1.2, -3);
  scene.add(contra);

  const camera = new PerspectiveCamera(24, 1, 0.1, 50);

  const corAtual = new Color(cor);
  const normal = malha();
  const tecido = new MeshPhysicalMaterial({
    color: corAtual, roughness: 0.86, metalness: 0, sheen: 0.7, sheenRoughness: 0.6, sheenColor: new Color(0xffffff),
    normalMap: normal, side: FrontSide,
  });
  tecido.normalScale.set(0.18, 0.18);
  // o avesso (o que se vê pela gola, pelas mangas e pela barra) é outro material, mais escuro e empurrado um pouco
  // para trás na profundidade: na borda, onde frente e costas se encostam, o lado de fora sempre ganha
  const avesso = new MeshPhysicalMaterial({
    color: corAtual, roughness: 0.9, metalness: 0, normalMap: normal, side: BackSide,
    polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 6,
  });
  avesso.normalScale.set(0.18, 0.18);
  avesso.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\n  diffuseColor.rgb *= 0.42;',
    );
  };
  const ribana = new MeshPhysicalMaterial({ color: corAtual, roughness: 0.92, sheen: 1, sheenRoughness: 0.5, sheenColor: new Color(0xffffff) });
  const sheenDe = (c) => new Color().copy(c).lerp(new Color(0xffffff), 0.3);
  tecido.sheenColor = sheenDe(corAtual);
  ribana.sheenColor = sheenDe(corAtual);

  const camisa = new Group();
  const giro = new Group();
  giro.add(camisa);
  scene.add(giro);
  const chao = sombra();
  scene.add(chao);

  const st = { t: 0, ang: -0.35, drag: 0, mx: 0, my: 0, mxS: 0, myS: 0, prog: 0, progS: 0, entra: reduced ? 1 : 0, visivel: true, pronto: false, solto: 0 };

  // monta depois do primeiro quadro da página
  requestAnimationFrame(() => {
    const passo = estreito() ? 0.017 : 0.0125;
    const FUNDO_F = 0.18, FUNDO_C = 0.06;
    for (const g of [painel(silhueta(FUNDO_F), passo, 1), painel(silhueta(FUNDO_C), passo, -1)]) {
      camisa.add(new Mesh(g, tecido), new Mesh(g, avesso));
    }
    camisa.add(new Mesh(gola(FUNDO_F, FUNDO_C), ribana));
    st.pronto = true;
    medir();
    if (reduced) desenhar(0);
    else gsap.to(st, { entra: 1, duration: 2.2, ease: 'expo.out' });
    onReady?.();
  });

  function medir() {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tg = Math.tan((camera.fov * Math.PI) / 360);
    const d = Math.max(1.42 / tg, 1.3 / (tg * camera.aspect));
    camera.position.set(0, 0.42, d);
    camera.lookAt(0, -0.06, 0);
    camera.updateProjectionMatrix();
    if (reduced && st.pronto) desenhar(0);
  }
  new ResizeObserver(medir).observe(el);
  medir();

  // mouse inclina; arrastar gira com inércia (na vertical, a página rola)
  if (!reduced) {
    if (matchMedia('(hover: hover)').matches) {
      addEventListener('pointermove', (e) => {
        st.mx = (e.clientX / innerWidth) * 2 - 1;
        st.my = (e.clientY / innerHeight) * 2 - 1;
      }, { passive: true });
    }
    const cv = renderer.domElement;
    let x0 = null, ult = 0, tU = 0;
    cv.addEventListener('pointerdown', (e) => {
      x0 = e.clientX; ult = 0; tU = performance.now();
      cv.setPointerCapture?.(e.pointerId);
      el.classList.add('is-drag');
    });
    cv.addEventListener('pointermove', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0, k = 5.5 / Math.max(320, el.clientWidth);
      x0 = e.clientX;
      st.ang += dx * k;
      const agora = performance.now();
      ult = ((dx * k) / Math.max(8, agora - tU)) * 1000;
      tU = agora;
      st.solto = 0;
    });
    const solta = () => {
      if (x0 === null) return;
      x0 = null;
      st.drag = Math.max(-6, Math.min(6, ult));
      el.classList.remove('is-drag');
    };
    cv.addEventListener('pointerup', solta);
    cv.addEventListener('pointercancel', solta);
  }

  new IntersectionObserver(([e]) => { st.visivel = e.isIntersecting; }, { rootMargin: '60px' }).observe(el);

  function desenhar(dt) {
    const suave = (v, a, k) => v + (a - v) * Math.min(1, dt * k);
    st.t += dt;
    st.mxS = suave(st.mxS, st.mx, 2.4);
    st.myS = suave(st.myS, st.my, 2.4);
    st.progS = suave(st.progS, st.prog, 6);
    // balanço: vai e volta devagar; depois de arrastar, volta ao balanço aos poucos
    st.drag *= Math.exp(-dt * 2.4);
    st.ang += st.drag * dt;
    st.solto = Math.min(1, st.solto + dt * 0.25);
    const v = lenis ? Math.max(-1, Math.min(1, lenis.velocity * 0.02)) : 0;
    const balanco = reduced ? 0 : Math.sin(st.t * 0.55) * 0.36 - 0.14 + v * 0.3;
    // o ângulo livre (do arraste) volta ao mais perto do balanço
    const alvo = Math.round(st.ang / (Math.PI * 2)) * Math.PI * 2;
    if (Math.abs(st.drag) < 0.2) st.ang = suave(st.ang, alvo, 0.8 * st.solto);
    const chegada = (1 - st.entra) * -2.4;
    giro.rotation.y = st.ang + balanco + chegada + st.mxS * 0.25 - (reduced ? 0.35 : 0);
    giro.rotation.x = st.myS * 0.06 + st.progS * 0.15;
    giro.rotation.z = Math.sin(st.t * 0.43) * 0.02 - st.mxS * 0.02;
    const flutua = reduced ? 0 : Math.sin(st.t * 0.9) * 0.035;
    giro.position.y = flutua - (1 - st.entra) * 0.25 - st.progS * 0.35;
    chao.position.y = -1.28;
    const s = 1 - flutua * 1.5;
    chao.scale.set(1.75 * s, 0.62 * s, 1);
    chao.material.opacity = (0.85 - flutua * 2) * st.entra;
    renderer.render(scene, camera);
  }

  if (!reduced) {
    gsap.ticker.add((time, ms) => {
      if (!st.pronto || !st.visivel || document.hidden) return;
      desenhar(Math.min(0.05, ms / 1000));
    });
  }

  return {
    // troca a cor do pano, com transição
    setCor(hex) {
      const alvo = new Color(hex);
      const de = corAtual.clone();
      const o = { k: 0 };
      const aplica = () => {
        corAtual.copy(de).lerp(alvo, o.k);
        tecido.color.copy(corAtual);
        avesso.color.copy(corAtual);
        ribana.color.copy(corAtual);
        tecido.sheenColor.copy(sheenDe(corAtual));
        ribana.sheenColor.copy(tecido.sheenColor);
      };
      if (reduced) { o.k = 1; aplica(); desenhar(0); return; }
      gsap.to(o, { k: 1, duration: 0.7, ease: 'power2.out', onUpdate: aplica });
      gsap.fromTo(camisa.scale, { x: 0.965, y: 0.965, z: 0.965 }, { x: 1, y: 1, z: 1, duration: 1.1, ease: 'elastic.out(1, 0.5)' });
    },
    // 0 a 1: quanto a capa já saiu da tela
    setProgress(p) {
      st.prog = p;
      if (reduced && st.pronto) { st.progS = p; desenhar(0); }
    },
  };
}
