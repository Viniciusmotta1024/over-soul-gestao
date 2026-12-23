// Vitrine 3D do Vista o seu Ministério (three.js). Cada camisa é uma placa de pano com a foto das costas de um lado e
// a da frente do outro (as fotos de grade/, sem mudar nada nelas). O fundo bege das fotos é o mesmo da página
// (#E8DFCB): o shader só o torna transparente, para uma camisa poder passar na frente da outra, e a sombra da foto
// continua como sombra.
//
//   'anel': as camisas num anel que gira devagar. O scroll acelera o giro e curva o pano, o mouse inclina o anel,
//           e dá para arrastar para os lados. Ao sair da tela, o anel fica para trás (parallax).
//   'giro': uma camisa sozinha que vira com o scroll da seção (setProgress), mostrando costas e frente.
//
// Com movimento reduzido, desenha um quadro parado. Sem WebGL, devolve null (a página mostra as fotos).
import {
  WebGLRenderer, Scene, PerspectiveCamera, PlaneGeometry, ShaderMaterial, Mesh, Group, Texture,
  LinearFilter, LinearMipmapLinearFilter, DoubleSide, Vector3,
} from 'three';
import { gsap } from 'gsap';

const TAU = Math.PI * 2;
const BG = new Vector3(232 / 255, 223 / 255, 203 / 255);
// a camisa e a sombra ocupam esta parte da foto 720 × 900 (medido nas 24 fotos de grade/): só ela vai para a textura
const CORTE = { x: 0.17, y: 0.2, w: 0.66, h: 0.64 };
const ASPECTO = (CORTE.h * 900) / (CORTE.w * 720); // altura da placa para 1 de largura

const VERT = /* glsl */ `
  uniform float uTime, uPhase, uBend, uWave, uDNear, uDFar, uMinA;
  varying vec2 vUv;
  varying float vFade;
  void main() {
    vUv = uv;
    vec3 p = position;
    // pano: ondas lentas, mais soltas na barra do que nos ombros
    float solto = 0.3 + 0.7 * (1.0 - uv.y);
    p.z += (sin(p.y * 2.4 + uTime * 1.05 + uPhase) * 0.032 + sin(p.x * 3.2 - uTime * 0.8 + uPhase * 1.7) * 0.018) * uWave * solto;
    // curva: acompanha o anel (ou o corpo, no giro) e aumenta com a velocidade
    p.z -= uBend * p.x * p.x;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vFade = mix(1.0, uMinA, smoothstep(uDNear, uDFar, -mv.z));
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAG = /* glsl */ `
  uniform sampler2D uCostas, uFrente;
  uniform vec3 uBg;
  uniform float uAlpha;
  varying vec2 vUv;
  varying float vFade;
  void main() {
    // de um lado as costas; do outro a frente, espelhada de volta para ler direito
    vec3 c = gl_FrontFacing ? texture2D(uCostas, vUv).rgb : texture2D(uFrente, vec2(1.0 - vUv.x, vUv.y)).rgb;
    // o quanto o pixel é o bege (k: claro/escuro; r: o quanto foge da cor do bege)
    float k = dot(c, uBg) / dot(uBg, uBg);
    float r = length(c - k * uBg);
    float camisa = max(smoothstep(0.022, 0.06, r), smoothstep(0.62, 0.45, k));
    // bege mais escuro que o fundo é a sombra da foto: vira sombra de verdade (preto translúcido)
    float sombra = clamp((1.0 - k) * 1.15, 0.0, 1.0) * (1.0 - camisa);
    float a = camisa + sombra;
    vec3 col = camisa * c / max(a, 1e-4);
    a *= vFade * uAlpha;
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, a);
  }
`;

// carrega a foto e guarda só o recorte da camisa, na largura pedida
function textura(src, largura, aniso) {
  return new Promise((ok, falha) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const sw = img.naturalWidth * CORTE.w, sh = img.naturalHeight * CORTE.h;
      const w = Math.round(largura), h = Math.round(largura * sh / sw);
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      const ctx = cv.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, img.naturalWidth * CORTE.x, img.naturalHeight * CORTE.y, sw, sh, 0, 0, w, h);
      const t = new Texture(cv);
      t.minFilter = LinearMipmapLinearFilter;
      t.magFilter = LinearFilter;
      t.anisotropy = aniso;
      t.needsUpdate = true;
      ok(t);
    };
    img.onerror = falha;
    img.src = src;
  });
}

// area: () => ({ top, bottom }), em px dentro de el, a faixa livre onde o anel tem que caber (abaixo do texto)
export function vitrine(el, { modo = 'anel', pecas, reduced = false, lenis = null, onReady, area } = {}) {
  // sem WebGL, nem tenta (o three.js reclamaria no console): a página fica com as fotos
  const teste = document.createElement('canvas');
  if (!(teste.getContext('webgl2') || teste.getContext('webgl'))) return null;
  let renderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    return null;
  }
  const estreito = () => el.clientWidth < 760;
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, estreito() ? 1.75 : 2));
  el.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(28, 1, 0.1, 60);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  // uniformes que todas as camisas dividem
  const U = {
    uTime: { value: 0 }, uBend: { value: 0 }, uWave: { value: 1 }, uAlpha: { value: 0 }, uBg: { value: BG },
    uDNear: { value: 1 }, uDFar: { value: 2 }, uMinA: { value: 1 },
  };
  const material = (costas, frente, phase) => new ShaderMaterial({
    uniforms: { ...U, uCostas: { value: costas }, uFrente: { value: frente }, uPhase: { value: phase } },
    vertexShader: VERT, fragmentShader: FRAG,
    transparent: true, depthWrite: modo === 'giro', side: DoubleSide,
  });

  const st = {
    t: 0, ang: 0, spin: 0, drag: 0, prog: 0, progS: 0, mx: 0, my: 0, mxS: 0, myS: 0, entra: 0, visivel: true, pronto: false,
  };
  const base = new Group(); // inclinação (mouse) e parallax
  const anel = new Group(); // giro
  base.add(anel);
  scene.add(base);

  // ---------- montagem ----------
  const R = modo === 'anel' ? 2.35 : 0;
  const geo = new PlaneGeometry(1, ASPECTO, 24, 30);
  const largura = modo === 'anel' ? (estreito() ? 300 : 420) : 640;
  const carregar = Promise.all(pecas.map((p) => Promise.all([
    textura(`/img/grade/${p}-costas.webp`, largura, aniso),
    textura(`/img/grade/${p}-frente.webp`, largura, aniso),
  ])));

  carregar.then((texs) => {
    texs.forEach(([costas, frente], i) => {
      const m = new Mesh(geo, material(costas, frente, i * 1.7));
      if (modo === 'anel') {
        const a = (i / texs.length) * TAU;
        m.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
        m.rotation.y = a;
      }
      anel.add(m);
    });
    st.pronto = true;
    medir();
    if (reduced) {
      U.uAlpha.value = 1;
      st.entra = 1;
      desenhar(0);
    } else {
      // entrada: o anel chega girando rápido e assenta; a camisa do giro sai do nada
      gsap.to(U.uAlpha, { value: 1, duration: 1.4, ease: 'power2.out' });
      gsap.fromTo(st, { entra: 0 }, { entra: 1, duration: 2.6, ease: 'expo.out' });
    }
    onReady?.();
  }).catch(() => {});

  // ---------- câmera e tamanho ----------
  // cantos das placas em todas as posições do giro: o anel inteiro tem que caber na faixa livre, qualquer que seja o
  // ângulo em que ele estiver
  const amostras = [];
  if (modo === 'anel') {
    for (let k = 0; k < 48; k++) {
      const a = (k / 48) * TAU, c = Math.cos(a), s = Math.sin(a);
      for (const px of [-0.5, 0.5]) for (const py of [-ASPECTO / 2, ASPECTO / 2]) {
        amostras.push(new Vector3(s * R + c * px, py, c * R - s * px));
      }
    }
  }
  const ELEV = 0.15; // a câmera olha o anel um pouco de cima
  const v = new Vector3();
  function caixa(D) {
    camera.position.set(0, Math.sin(ELEV) * D, Math.cos(ELEV) * D);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const p of amostras) {
      v.copy(p).project(camera);
      x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
    }
    return { x0, x1, y0, y1 };
  }

  function medir() {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.clearViewOffset();
    if (modo === 'anel') {
      // a menor distância em que o anel cabe na faixa livre (na altura; na largura, até 90% da tela, e no celular
      // pode passar das bordas)
      const faixa = area?.() || { top: 0, bottom: h };
      const top = Math.max(0, faixa.top), bottom = Math.min(h, Math.max(top + 120, faixa.bottom));
      const alto = ((bottom - top) / h) * 2;
      const largo = estreito() ? 4.4 : 1.8;
      let lo = R + 1.5, hi = 60;
      for (let i = 0; i < 30; i++) {
        const D = (lo + hi) / 2, b = caixa(D);
        if (b.y1 - b.y0 <= alto && b.x1 - b.x0 <= largo) hi = D; else lo = D;
      }
      const b = caixa(hi);
      // desloca a imagem (sem girar a câmera) para o meio do anel cair no meio da faixa
      const alvo = 1 - ((top + bottom) / h);
      camera.setViewOffset(w, h, 0, ((alvo - (b.y0 + b.y1) / 2) * h) / 2, w, h);
      U.uDNear.value = hi - R + 0.3;
      U.uDFar.value = hi + R - 0.4;
      U.uMinA.value = 0.3;
      U.uBend.value = 1 / (2 * R);
    } else {
      const d = (ASPECTO / 2) / Math.tan((camera.fov * Math.PI) / 360) * 1.32 / Math.min(1, camera.aspect * 1.25);
      camera.position.set(0, 0, d);
      camera.lookAt(0, 0, 0);
      U.uBend.value = 0.2;
    }
    camera.updateProjectionMatrix();
    if (reduced && st.pronto) desenhar(0);
  }
  new ResizeObserver(medir).observe(el);
  medir();

  // ---------- interação ----------
  if (!reduced && matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', (e) => {
      st.mx = (e.clientX / innerWidth) * 2 - 1;
      st.my = (e.clientY / innerHeight) * 2 - 1;
    }, { passive: true });
  }
  if (!reduced && modo === 'anel') {
    // arrastar para os lados gira o anel, com inércia; na vertical, a página rola normalmente (touch-action: pan-y)
    let x0 = null, ultimo = 0, tUlt = 0;
    const cv = renderer.domElement;
    cv.addEventListener('pointerdown', (e) => {
      x0 = e.clientX; ultimo = 0; tUlt = performance.now();
      cv.setPointerCapture?.(e.pointerId);
      el.classList.add('is-drag');
    });
    cv.addEventListener('pointermove', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      x0 = e.clientX;
      const k = 3.2 / el.clientWidth;
      st.ang += dx * k;
      const agora = performance.now();
      ultimo = (dx * k) / Math.max(8, agora - tUlt) * 1000;
      tUlt = agora;
    });
    const solta = () => {
      if (x0 === null) return;
      x0 = null;
      st.drag = Math.max(-4, Math.min(4, ultimo));
      el.classList.remove('is-drag');
    };
    cv.addEventListener('pointerup', solta);
    cv.addEventListener('pointercancel', solta);
  }

  new IntersectionObserver(([e]) => { st.visivel = e.isIntersecting; }, { rootMargin: '80px' }).observe(el);

  // ---------- quadro ----------
  function desenhar(dt) {
    const suave = (v, alvo, vel) => v + (alvo - v) * Math.min(1, dt * vel);
    st.t += dt;
    U.uTime.value = st.t;

    st.mxS = suave(st.mxS, st.mx, 2.2);
    st.myS = suave(st.myS, st.my, 2.2);
    st.progS = suave(st.progS, st.prog, 5);

    if (modo === 'anel') {
      // velocidade: devagar parado; o scroll acelera (nos dois sentidos) e solta aos poucos
      const v = lenis ? lenis.velocity : 0;
      const alvo = 0.11 + Math.max(-0.9, Math.min(0.9, v * 0.012));
      st.spin = suave(st.spin, alvo, 2.5);
      st.drag *= Math.exp(-dt * 2.2);
      const chegada = (1 - st.entra) * 3.2; // entra girando rápido
      st.ang += (st.spin + st.drag + chegada) * dt;
      anel.rotation.y = st.ang;
      U.uBend.value = 1 / (2 * R) + Math.min(0.22, Math.abs(st.spin - 0.11) * 0.25 + Math.abs(st.drag) * 0.05);
      // mouse inclina; ao sair da tela, o anel desce e inclina (fica para trás)
      const p = st.progS;
      base.rotation.x = st.myS * 0.06 + p * 0.22 + (1 - st.entra) * 0.35;
      base.rotation.z = -st.mxS * 0.035;
      base.position.y = -p * 1.1 - (1 - st.entra) * 0.6;
      camera.position.x = st.mxS * 0.35;
    } else {
      // giro: meia volta e mais um pouco ao longo da seção, com um respiro parado
      const alvo = st.progS * TAU * 1.0 + Math.sin(st.t * 0.5) * 0.12;
      st.ang = reduced ? 0.35 : suave(st.ang, alvo, 4);
      anel.rotation.y = st.ang + (1 - st.entra) * -1.2;
      anel.position.y = Math.sin(st.t * 0.9) * 0.02;
      base.rotation.x = st.myS * 0.05;
      base.rotation.z = -st.mxS * 0.02;
    }
    renderer.render(scene, camera);
  }

  if (!reduced) {
    gsap.ticker.add((time, deltaMs) => {
      if (!st.pronto || !st.visivel || document.hidden) return;
      desenhar(Math.min(0.05, deltaMs / 1000));
    });
  }

  return {
    medir,
    // 0 a 1: no anel, quanto o hero já saiu da tela; no giro, o caminho da seção
    setProgress(p) {
      st.prog = p;
      if (reduced && st.pronto) { st.progS = p; desenhar(0); }
    },
    ready: carregar,
  };
}
