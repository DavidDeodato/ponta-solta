// fisica.js — props pegáveis, arremessáveis e quebráveis do café (three r160, sem addons).
// Simulação propositalmente simples: cada corpo é um "cilindro" (raio horizontal r, meia-altura h)
// centrado no centro da caixa do objeto, contra chão, paredes, caixas e cilindros estáticos.
// Corpos começam dormindo; só corpos acordados (soltos/arremessados) custam CPU.
import * as T from "../../demo/assets/three.module.min.js";
import { criarSons, vibrar } from "./sons-memoria.js";
import { segurarPista } from "./pegadas-cafe.js";
import { prepararMesa, vincularApoios, seguirApoios } from "./objetos-cafe.js";

const G = 9.81;
const LIMIAR_QUEBRA = 3.2;      // m/s de impacto normal
const ALCANCE = .10;            // palma até a esfera do objeto
const MAX_CORPOS = 80, MAX_CACOS = 80;
const MATERIAIS = {
  ceramica: { e: .22, mu: .45 },
  vidro: { e: .28, mu: .35 },
  papel: { e: .04, mu: .9 },
  pao: { e: .12, mu: .8 },
  madeira: { e: .30, mu: .55 },
};
const SALA = { x0: -5.9, x1: 5.95, z0: -4.6, z1: 6.4, teto: 4.6 };
const MESAS = [[-3.48, -2.64], [-1.63, -2.76], [-3.57, .40], [3.90, -.72], [.075, -1.70]];
const CILINDROS = MESAS.flatMap(([x, z]) => [
  { x, z, r: .61, y0: .755, y1: .879 },  // tampo
  { x, z, r: .08, y0: 0, y1: .76 },      // coluna
]);
const CAIXAS = [
  { x0: .056, x1: 3.124, y0: 0, y1: 1.235, z0: -4.075, z1: -2.845 },   // tampo da vitrine
  { x0: 3.096, x1: 4.624, y0: 0, y1: 1.235, z0: -3.615, z1: -2.845 },  // tampo recuado do caixa
  { x0: .115, x1: 1.765, y0: 1.235, y1: 1.3685, z0: -3.91, z1: -3.13 }, // vitrine: base + bandeja
  { x0: .165, x1: 1.715, y0: 1.596, y1: 1.624, z0: -3.815, z1: -3.325 },// vitrine: bandeja de cima
  { x0: 2.22, x1: 3.15, y0: 1.235, y1: 1.92, z0: -3.71, z1: -3.36 },    // máquina de café
  { x0: 2.22, x1: 3.15, y0: 1.235, y1: 1.33, z0: -3.71, z1: -3.22 },    // pingadeira
  { x0: 1.895, x1: 3.605, y0: 2.0265, y1: 2.0935, z0: -4.34, z1: -4.02 },// prateleira do fundo
  { x0: 5.715, x1: 6.1, y0: 1.7575, y1: 1.8025, z0: 3.35, z1: 4.85 },   // prateleiras da parede direita
  { x0: 5.715, x1: 6.1, y0: 2.3375, y1: 2.3825, z0: 3.35, z1: 4.85 },
  { x0: -5.45, x1: -.95, y0: 0, y1: .64, z0: -4.21, z1: -3.59 },       // banco do fundo
  { x0: -5.45, x1: -.95, y0: .62, y1: 1.08, z0: -4.19, z1: -4.05 },     // encosto
];

const CIMA = new T.Vector3(0, 1, 0);
const _v = new T.Vector3(), _v2 = new T.Vector3(), _n = new T.Vector3();
const _q = new T.Quaternion(), _q2 = new T.Quaternion(), _e = new T.Euler();
const _m = new T.Matrix4(), _caixa = new T.Box3();

function guinada(q, out) {
  _e.setFromQuaternion(q, "YXZ");
  return out.setFromAxisAngle(CIMA, _e.y);
}

// Junta as malhas de um prop (coordenadas locais do prop): materiais que só diferem na cor
// viram UMA malha com cor por vértice — em geral 1–3 draw calls por prop.
const materiaisVC = new Map();
function familia(mat) {
  return [mat.type, mat.map?.uuid, mat.side, mat.flatShading, mat.transparent, mat.opacity, mat.roughness, mat.metalness,
    mat.emissive?.getHex(), mat.vertexColors, mat.alphaTest].join("|");
}
function mesclarLocal(obj) {
  obj.updateMatrixWorld(true);
  const inv = new T.Matrix4().copy(obj.matrixWorld).invert();
  const lotes = new Map();
  obj.traverse(m => {
    if (!m.isMesh || m.isSkinnedMesh || Array.isArray(m.material) || m.morphTargetInfluences) return;
    const a = m.geometry.attributes;
    if (!a.position || !a.normal || a.position.isInterleavedBufferAttribute || a.color) return;
    const chave = m.material.color && !m.material.vertexColors ? familia(m.material) : m.material.uuid;
    if (!lotes.has(chave)) lotes.set(chave, []);
    lotes.get(chave).push(m);
  });
  const M = new T.Matrix4(), N = new T.Matrix3(), v = new T.Vector3();
  for (const [chave, lista] of lotes) {
    if (lista.length < 2) continue;
    const variasCores = new Set(lista.map(m => m.material)).size > 1;
    let material = lista[0].material;
    if (variasCores) {
      if (!materiaisVC.has(chave)) {
        const vc = material.clone();
        vc.color.set(0xffffff); vc.vertexColors = true;
        materiaisVC.set(chave, vc);
      }
      material = materiaisVC.get(chave);
    }
    const comUV = lista.every(m => m.geometry.attributes.uv);
    let nv = 0, ni = 0;
    for (const m of lista) { const g = m.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = comUV ? new Float32Array(nv * 2) : null;
    const cor = variasCores ? new Float32Array(nv * 3) : null;
    const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let v0 = 0, i0 = 0;
    for (const m of lista) {
      const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
      M.multiplyMatrices(inv, m.matrixWorld); N.getNormalMatrix(M);
      const c = m.material.color;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(pos, (v0 + i) * 3);
        v.fromBufferAttribute(n, i).applyNormalMatrix(N).toArray(nor, (v0 + i) * 3);
        if (uv) { uv[(v0 + i) * 2] = u.getX(i); uv[(v0 + i) * 2 + 1] = u.getY(i); }
        if (cor) { cor[(v0 + i) * 3] = c.r; cor[(v0 + i) * 3 + 1] = c.g; cor[(v0 + i) * 3 + 2] = c.b; }
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx[i0++] = v0 + g.index.getX(i);
      else for (let i = 0; i < p.count; i++) idx[i0++] = v0 + i;
      v0 += p.count;
      m.removeFromParent();
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(pos, 3));
    geo.setAttribute("normal", new T.BufferAttribute(nor, 3));
    if (uv) geo.setAttribute("uv", new T.BufferAttribute(uv, 2));
    if (cor) geo.setAttribute("color", new T.BufferAttribute(cor, 3));
    geo.setIndex(new T.BufferAttribute(idx, 1));
    geo.computeBoundingSphere(); geo.computeBoundingBox();
    const malha = new T.Mesh(geo, material);
    malha.name = obj.name ? obj.name + " (mesclado)" : "prop mesclado";
    obj.add(malha);
  }
}

function corDominante(obj) {
  let melhor = null, n = -1;
  obj.traverse(m => {
    if (!m.isMesh || !m.material?.color) return;
    const c = m.geometry.attributes.position.count;
    if (c > n) { n = c; melhor = m.material.color; }
  });
  return melhor ? melhor.clone() : new T.Color("#d9c2a8");
}

// Prisma triangular achatado (caco), centrado, fino em y.
function geometriaCaco() {
  const s = new T.Shape();
  s.moveTo(-.5, -.35); s.lineTo(.55, -.3); s.lineTo(-.05, .6); s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: .18, bevelEnabled: false });
  g.rotateX(-Math.PI / 2); g.center();
  return g;
}

export function criarFisica({ scene, rig = null, hands = null, sons = null, canvas = null } = {}) {
  if (!sons) {
    sons = criarSons();
    const destravar = () => sons.destravar();
    addEventListener("pointerdown", destravar, { capture: true });
    addEventListener("keydown", destravar, { capture: true });
  }
  const dados = canvas?.dataset ?? {};
  const corpos = [];
  const apoios = [];
  const pratos = [];
  const puxaveis = [], obstaculos = [];
  const ray = new T.Raycaster(), impactos = [];
  const direcaoDaMao = new T.Vector3(), ateObjeto = new T.Vector3();
  const cacos = [];
  const maos = new Map();
  const geoCaco = geometriaCaco();
  const geoMancha = new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
  const ouro = new T.MeshBasicMaterial({ color: 0xffc55a, transparent: true, opacity: .45, blending: T.AdditiveBlending, side: T.BackSide, depthWrite: false });
  let quebrados = 0;
  let pc = null, cameraPC = null;
  const pcOffQ = new T.Quaternion(), pcAlvo = new T.Vector3();
  dados.objetosQuebrados = "0";

  // ---------------- registro ----------------
  function registrar(obj, opts = {}) {
    if (!obj || corpos.some(c => c.obj === obj)) return corpos.find(c => c.obj === obj) ?? null;
    if (corpos.length >= MAX_CORPOS) { console.warn("[fisica] limite de corpos", obj.name); return null; }
    obj.updateWorldMatrix(true, true);
    scene.attach(obj);
    const cor = corDominante(obj);
    if (opts.mesclar !== false) mesclarLocal(obj);
    obj.updateMatrixWorld(true);
    _caixa.setFromObject(obj);
    if (_caixa.isEmpty()) return null;
    const centro = _caixa.getCenter(new T.Vector3());
    const tam = _caixa.getSize(new T.Vector3());
    const nomeMat = MATERIAIS[opts.material] ? opts.material : "ceramica";
    const c = {
      obj, opts, material: nomeMat, ...MATERIAIS[nomeMat],
      quebravel: !!opts.quebravel,
      centro,
      centroLocal: centro.clone().sub(obj.position).applyQuaternion(_q.copy(obj.quaternion).invert()),
      h: Math.max(.006, tam.y / 2),
      r: Math.max(.01, Math.max(tam.x, tam.z) / 2 * .85),
      raio: tam.length() / 2,
      q: obj.quaternion,
      v: new T.Vector3(), w: new T.Vector3(),
      inclinacao: guinada(obj.quaternion, new T.Quaternion()).invert().multiply(obj.quaternion),
      casa: { p: obj.position.clone(), q: obj.quaternion.clone() },
      dormindo: true, parado: 0, dono: null, quebrado: false, apoio: false,
      cor, casca: null, ultimaMao: null,
    };
    obj.userData.corpoFisica = c;
    corpos.push(c);
    if (opts.pegada === "prato") pratos.push(c);
    if (opts.alcanceDePuxada) puxaveis.push(c);
    dados.corposFisica = String(corpos.length);
    return c;
  }

  // Varre a cena atrás de objetos marcados com userData.pegavel (padaria.js / salao-cafe.js).
  function varrer(raiz = scene) {
    const marcados = prepararMesa(raiz, scene, apoios);
    for (const o of marcados) registrar(o, o.userData.pegavel);
    vincularApoios(apoios);
    return marcados.length;
  }

  function sincronizar(c) {
    c.obj.position.copy(c.centro).sub(_v.copy(c.centroLocal).applyQuaternion(c.q));
  }
  function atualizarCentro(c) {
    c.centro.copy(c.obj.position).add(_v.copy(c.centroLocal).applyQuaternion(c.q));
  }

  // ---------------- colisões ----------------
  // b: {centro, v, w, q, h, r, e, mu}. Devolve impacto normal máximo; marca b.apoio/b.ySuperficie.
  let impactoMax = 0;
  function contato(b, nx, ny, nz, pen) {
    b.centro.x += nx * pen; b.centro.y += ny * pen; b.centro.z += nz * pen;
    const vn = b.v.x * nx + b.v.y * ny + b.v.z * nz;
    if (ny > .7) { b.apoio = true; b.ySuperficie = b.centro.y - b.h; }
    if (vn >= 0) return;
    const imp = -vn;
    if (imp > impactoMax) { impactoMax = imp; b.normal?.set(nx, ny, nz); }
    const jn = (1 + b.e) * imp;
    b.v.x += jn * nx; b.v.y += jn * ny; b.v.z += jn * nz;
    // atrito de Coulomb no impulso tangencial
    const vn2 = b.v.x * nx + b.v.y * ny + b.v.z * nz;
    _v2.set(b.v.x - vn2 * nx, b.v.y - vn2 * ny, b.v.z - vn2 * nz);
    const vt = _v2.length();
    if (vt > 1e-5) {
      const k = Math.min(1, b.mu * jn / vt);
      b.v.addScaledVector(_v2, -k);
      // o atrito também gira o objeto (rolar/tombar)
      _n.set(nx, ny, nz).cross(_v2).multiplyScalar(k * .6 / Math.max(b.r, .02));
      b.w.multiplyScalar(.65).add(_n);
    }
  }
  function mesmoEixo(a, b) {
    return a !== b && b.dormindo && !b.quebrado && !b.dono &&
      (a.centro.x - b.centro.x) ** 2 + (a.centro.z - b.centro.z) ** 2 < .068 ** 2;
  }
  function coberto(c) {
    if (c.opts.pegada !== "prato") return false;
    return pratos.some(p => mesmoEixo(c, p) && p.centro.y > c.centro.y &&
      p.centro.y - c.centro.y <= c.h + p.h + .002);
  }
  function colidir(b, alturaAnterior) {
    impactoMax = 0; b.apoio = false;
    const { h, r } = b, c = b.centro;
    // Uma peça por vez, de cima para baixo. Ao devolver o prato, apoiar
    // sobre o mais alto da pilha que sua base atravessou no subpasso.
    if (b.opts?.pegada === "prato" && b.v.y <= 0) {
      let topo = -Infinity;
      for (const p of pratos) {
        const y = p.centro.y + p.h;
        if (mesmoEixo(b, p) && alturaAnterior - h >= y - .003 && y > topo) topo = y;
      }
      if (c.y - h < topo) contato(b, 0, 1, 0, topo - c.y + h);
    }
    if (c.y - h < 0) contato(b, 0, 1, 0, h - c.y);
    if (c.y + h > SALA.teto) contato(b, 0, -1, 0, c.y + h - SALA.teto);
    if (c.x - r < SALA.x0) contato(b, 1, 0, 0, SALA.x0 - (c.x - r));
    if (c.x + r > SALA.x1) contato(b, -1, 0, 0, c.x + r - SALA.x1);
    if (c.z - r < SALA.z0) contato(b, 0, 0, 1, SALA.z0 - (c.z - r));
    if (c.z + r > SALA.z1) contato(b, 0, 0, -1, c.z + r - SALA.z1);
    for (const k of CAIXAS) {
      if (c.x + r <= k.x0 || c.x - r >= k.x1 || c.y + h <= k.y0 || c.y - h >= k.y1 || c.z + r <= k.z0 || c.z - r >= k.z1) continue;
      // menor penetração; o topo leva leve preferência (objetos pousam em vez de escorregar pela lateral)
      let best = (k.y1 - (c.y - h)) * .7, nx = 0, ny = 1, nz = 0, pen = k.y1 - (c.y - h);
      const opcoes = [
        [(c.y + h) - k.y0, 0, -1, 0], [(c.x + r) - k.x0, -1, 0, 0], [k.x1 - (c.x - r), 1, 0, 0],
        [(c.z + r) - k.z0, 0, 0, -1], [k.z1 - (c.z - r), 0, 0, 1],
      ];
      for (const [p, ax, ay, az] of opcoes) if (p < best) { best = p; pen = p; nx = ax; ny = ay; nz = az; }
      contato(b, nx, ny, nz, pen);
    }
    for (const k of CILINDROS) {
      const dx = c.x - k.x, dz = c.z - k.z, d = Math.hypot(dx, dz);
      if (d >= k.r + r || c.y + h <= k.y0 || c.y - h >= k.y1) continue;
      const topo = k.y1 - (c.y - h), baixo = (c.y + h) - k.y0, lado = k.r + r - d;
      if (topo * .7 <= baixo && topo * .7 <= lado) contato(b, 0, 1, 0, topo);
      else if (baixo <= lado) contato(b, 0, -1, 0, baixo);
      else if (d > 1e-6) contato(b, dx / d, 0, dz / d, lado);
      else contato(b, 1, 0, 0, lado);
    }
    return impactoMax;
  }

  function integrar(b, dt, alvoQ) {
    const alturaAnterior = b.centro.y;
    b.v.y -= G * dt;
    b.centro.addScaledVector(b.v, dt);
    const ang = b.w.length();
    if (ang > 1e-5) {
      _q.setFromAxisAngle(_v.copy(b.w).divideScalar(ang), ang * dt);
      b.q.premultiply(_q).normalize();
    }
    b.w.multiplyScalar(Math.exp(-.4 * dt));
    const imp = colidir(b, alturaAnterior);
    if (b.apoio) {
      // apoiado: rola até parar e se endireita (mantém a guinada)
      const f = Math.exp(-1.2 * dt); // o atrito de Coulomb (contato) faz o grosso da frenagem
      b.v.x *= f; b.v.z *= f;
      b.w.multiplyScalar(Math.exp(-9 * dt));
      guinada(b.q, alvoQ).multiply(b.inclinacao);
      b.q.slerp(alvoQ, 1 - Math.exp(-9 * dt));
    }
    return imp;
  }

  // ---------------- corpos ----------------
  const _alvo = new T.Quaternion();
  function simular(c, dt) {
    const n = Math.min(5, Math.max(1, Math.ceil(dt * 100)));
    const h = dt / n;
    let somou = false;
    for (let i = 0; i < n; i++) {
      const imp = integrar(c, h, _alvo);
      if (c.quebravel && imp > LIMIAR_QUEBRA) { quebrar(c, imp); return; }
      if (imp > .45 && !somou) { sons.bater?.(imp, c.material); somou = true; }
    }
    if (!Number.isFinite(c.centro.x + c.centro.y + c.centro.z)) { restaurar(c); return; }
    sincronizar(c);
    const devagar = c.apoio && c.v.lengthSq() < .0025 && c.w.lengthSq() < .09 && c.q.angleTo(_alvo) < .03;
    c.parado = devagar ? c.parado + dt : 0;
    if (c.parado > .3) {
      c.dormindo = true; c.v.set(0, 0, 0); c.w.set(0, 0, 0);
      c.q.copy(_alvo); sincronizar(c);
    }
  }

  function restaurar(c) {
    if (c.noSuporte !== undefined) c.noSuporte = true;
    c.obj.position.copy(c.casa.p); c.obj.quaternion.copy(c.casa.q);
    c.obj.visible = true; c.quebrado = false; c.dormindo = true; c.parado = 0;
    c.v.set(0, 0, 0); c.w.set(0, 0, 0);
    atualizarCentro(c);
  }

  // ---------------- quebra ----------------
  function quebrar(c, impacto) {
    c.quebrado = true; c.dormindo = true;
    c.obj.visible = false;
    destacar(c, false);
    const vidro = c.material === "vidro";
    const qtd = (vidro ? 8 : 6) + Math.floor(Math.random() * 3);
    const tam = T.MathUtils.clamp(c.raio * .38, .014, .06);
    const mat = new T.MeshLambertMaterial({ color: c.cor, transparent: true, opacity: 1, side: T.DoubleSide });
    const grupo = { mat, pecas: [], t: 0, mancha: null };
    const vel = Math.min(impacto, 6);
    for (let i = 0; i < qtd; i++) {
      const m = new T.Mesh(geoCaco, mat);
      const s = tam * (.55 + Math.random() * .8);
      m.scale.set(s, s, s);
      m.position.copy(c.centro).add(_v.set((Math.random() - .5) * c.r, (Math.random() - .3) * c.h, (Math.random() - .5) * c.r));
      m.quaternion.setFromEuler(_e.set(Math.random() * 6.3, Math.random() * 6.3, Math.random() * 6.3));
      m.raycast = () => {};
      scene.add(m);
      const a = Math.random() * Math.PI * 2, esp = (.5 + Math.random()) * (.35 + vel * .22);
      grupo.pecas.push({
        mesh: m, centro: m.position, q: m.quaternion, h: s * .09 + .002, r: s * .35, e: .18, mu: .7,
        v: new T.Vector3(Math.cos(a) * esp + c.v.x * .25, (.6 + Math.random() * 1.2) * (.4 + vel * .15), Math.sin(a) * esp + c.v.z * .25),
        w: new T.Vector3((Math.random() - .5) * 30, (Math.random() - .5) * 30, (Math.random() - .5) * 30),
        inclinacao: new T.Quaternion(), dormindo: false, parado: 0, apoio: false,
      });
    }
    if (c.opts.cafe && c.apoio !== undefined) {
      const mancha = new T.Mesh(geoMancha, new T.MeshBasicMaterial({ color: 0x3b2116, transparent: true, opacity: .82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      const y = (c.apoio && c.ySuperficie !== undefined ? c.ySuperficie : 0) + .003;
      mancha.position.set(c.centro.x, y, c.centro.z);
      mancha.scale.set(.10 + Math.random() * .05, 1, .07 + Math.random() * .05);
      mancha.rotation.y = Math.random() * 6.3;
      mancha.raycast = () => {};
      scene.add(mancha);
      grupo.mancha = mancha;
    }
    cacos.push(grupo);
    let total = cacos.reduce((n, g) => n + g.pecas.length, 0);
    while (total > MAX_CACOS && cacos.length > 1) { total -= cacos[0].pecas.length; removerCacos(cacos.shift()); }
    sons.quebrar?.(c.material);
    if (c.ultimaMao?.source) vibrar(c.ultimaMao.source, .8, 110);
    quebrados++;
    dados.objetosQuebrados = String(quebrados);
    try { c.opts.aoQuebrar?.(); } catch (e) { console.warn("[fisica] aoQuebrar", e); }
  }
  function removerCacos(g) {
    for (const p of g.pecas) p.mesh.removeFromParent();
    if (g.mancha) { g.mancha.removeFromParent(); g.mancha.material.dispose(); }
    g.mat.dispose();
  }
  function atualizarCacos(dt) {
    for (let i = cacos.length - 1; i >= 0; i--) {
      const g = cacos[i];
      g.t += dt;
      for (const p of g.pecas) {
        if (p.dormindo) continue;
        const n = Math.min(4, Math.max(1, Math.ceil(dt * 100)));
        for (let k = 0; k < n; k++) integrar(p, dt / n, _alvo);
        const devagar = p.apoio && p.v.lengthSq() < .004;
        p.parado = devagar ? p.parado + dt : 0;
        if (p.parado > .25) { p.dormindo = true; p.q.copy(_alvo); }
      }
      if (g.t > 6) {
        const a = Math.max(0, 1 - (g.t - 6));
        g.mat.opacity = a;
        if (g.mancha) g.mancha.material.opacity = .82 * a;
        if (a <= 0) { removerCacos(g); cacos.splice(i, 1); }
      }
    }
  }

  // ---------------- destaque ----------------
  function destacar(c, ligado) {
    if (ligado && !c.casca) {
      c.obj.updateMatrixWorld(true);
      const inv = new T.Matrix4().copy(c.obj.matrixWorld).invert();
      const casca = new T.Group();
      const malhas = [];
      c.obj.traverse(m => { if (m.isMesh) malhas.push(m); });
      for (const m of malhas) {
        const s = new T.Mesh(m.geometry, ouro);
        s.matrixAutoUpdate = false;
        s.matrix.multiplyMatrices(inv, m.matrixWorld);
        s.raycast = () => {};
        casca.add(s);
      }
      const k = 1 + T.MathUtils.clamp(.006 / Math.max(c.raio, .01), .035, .14);
      casca.scale.setScalar(k);
      casca.position.copy(c.centroLocal).divide(c.obj.scale).multiplyScalar(1 - k);
      if (c.obj.name === "Crachá caído") {
        const anel = new T.Mesh(
          new T.RingGeometry(.075, .081, 32).rotateX(-Math.PI / 2),
          new T.MeshBasicMaterial({ color: 0xffc55a, side: T.DoubleSide, depthWrite: false }),
        );
        anel.position.y = .01;
        anel.raycast = () => {};
        casca.add(anel);
      }
      casca.visible = false;
      c.obj.add(casca);
      c.casca = casca;
    }
    if (c.casca) c.casca.visible = ligado;
  }

  // ---------------- mãos XR ----------------
  function estadoMao(h) {
    let m = maos.get(h);
    if (!m) {
      m = { antes: false, corpo: null, foco: null, offP: new T.Vector3(), offQ: new T.Quaternion(),
        hist: Array.from({ length: 6 }, () => ({ p: new T.Vector3(), q: new T.Quaternion(), dt: 0 })), n: 0, i: 0 };
      maos.set(h, m);
    }
    return m;
  }
  function maisProximo(p) {
    let melhor = null, dm = Infinity;
    for (const c of corpos) {
      if (c.quebrado || c.dono || !c.obj.parent || !c.obj.visible) continue;
      const distancia = p.distanceTo(c.centro);
      if (distancia > ALCANCE + c.raio * .8 || coberto(c)) continue;
      // A esfera da bandeja também envolve os alimentos. Decidir pelo
      // centro mais próximo permite apontar o dedo para uma peça por vez.
      const d = distancia - Math.min(.014, c.raio * .2);
      if (d < dm) { dm = d; melhor = c; }
    }
    return melhor;
  }
  function trajetoLivre(origem, destino, corpo) {
    ateObjeto.copy(destino).sub(origem);
    ray.far = ateObjeto.length() - .015;
    if (ray.far <= .02) return true;
    ray.set(origem, ateObjeto.normalize());
    impactos.length = 0;
    ray.intersectObjects(obstaculos, false, impactos);
    return !impactos.some(({ object, face }) => {
      const material = Array.isArray(object.material) ? object.material[face.materialIndex] : object.material;
      if (!material?.visible || material.transparent) return false;
      for (let o = object; o; o = o.parent) {
        if (!o.visible || o === corpo.obj || o === rig) return false;
        if (o === scene) return true;
      }
      return false;
    });
  }
  function alvoParaPuxar(h) {
    direcaoDaMao.set(0, 0, -1).applyQuaternion(h.mira ?? h.quat);
    let melhor = null, nota = Infinity;
    for (const c of puxaveis) {
      if (c.dono || c.quebrado || !c.obj.parent || !c.obj.visible) continue;
      ateObjeto.copy(c.centro).sub(h.midpoint);
      if (ateObjeto.lengthSq() > c.opts.alcanceDePuxada ** 2) continue;
      const profundidade = ateObjeto.dot(direcaoDaMao);
      // Margem lateral de 10 cm em torno da mira, medida no plano do crachá.
      if (profundidade <= 0) continue;
      const lateral = ateObjeto.addScaledVector(direcaoDaMao, -profundidade).lengthSq();
      if (lateral > .10 ** 2 || coberto(c)) continue;
      const d = lateral + profundidade * .0008;
      if (d < nota) { melhor = c; nota = d; }
    }
    return melhor && trajetoLivre(h.midpoint, melhor.centro, melhor) ? melhor : null;
  }
  function pegar(c, h, m, puxando = false) {
    if (c.noSuporte) c.noSuporte = false;
    if (c.dono === "pc") pc = null;
    c.dono = h; c.dormindo = false; c.parado = 0;
    m.corpo = c; h.ocupada = true;
    m.n = 1; // O movimento anterior à pegada não conta como arremesso.
    m.offQ.copy(h.quat).invert().multiply(c.q);
    m.offP.copy(c.obj.position).sub(h.midpoint).applyQuaternion(_q.copy(h.quat).invert());
    if (puxando) {
      m.puxada = { origem: c.obj.position.clone(), tempo: 0 };
      m.offP.set(0, -.012, -.025);
    }
    destacar(c, false);
    sons.destravar?.(); sons.pegar?.();
    vibrar(h.source, .55, 40);
    try { c.opts.aoPegar?.(h); } catch (e) { console.warn("[fisica] aoPegar", e); }
  }
  function soltarDaMao(h, m, interrompida = false) {
    const c = m.corpo;
    const puxadaIncompleta = Boolean(m.puxada);
    m.puxada = null;
    m.corpo = null; h.ocupada = false;
    if (!c) return;
    h.soltarObjeto?.(c.obj);
    c.dono = null; c.dormindo = false; c.parado = 0; c.ultimaMao = h;
    // velocidade média dos últimos ~4 quadros
    const N = Math.min(4, m.n - 1);
    c.v.set(0, 0, 0); c.w.set(0, 0, 0);
    if (interrompida) {
      // Deixar cair do último ponto ainda quebraria um copo. Devolva ao
      // apoio registrado, sem velocidade nem vibração para outro controle.
      c.ultimaMao = null;
      restaurar(c);
    } else if (N >= 1 && !puxadaIncompleta) {
      const atual = m.hist[(m.i + 5) % 6];
      const velho = m.hist[(m.i + 5 - N) % 6];
      let soma = 0;
      for (let k = 0; k < N; k++) soma += m.hist[(m.i + 5 - k) % 6].dt;
      if (soma > 1e-3) {
        c.v.copy(atual.p).sub(velho.p).divideScalar(soma);
        _q.copy(velho.q).invert().premultiply(atual.q); // atual * velho^-1
        if (_q.w < 0) { _q.x *= -1; _q.y *= -1; _q.z *= -1; _q.w *= -1; }
        const ang = 2 * Math.acos(Math.min(1, _q.w)), s = Math.sqrt(Math.max(0, 1 - _q.w * _q.w));
        if (s > 1e-4) c.w.set(_q.x / s, _q.y / s, _q.z / s).multiplyScalar(ang / soma);
        c.w.clampLength(0, 25);
        c.v.add(_v.copy(c.w).cross(_v2.copy(c.centro).sub(atual.p)));
        c.v.clampLength(0, 14);
      }
    }
    sons.soltar?.();
    try { c.opts.aoSoltar?.(h); } catch (e) { console.warn("[fisica] aoSoltar", e); }
  }
  function atualizarMaos(dt) {
    const lista = hands?.estados?.() ?? [];
    const focados = new Set();
    for (const h of lista) {
      const m = estadoMao(h);
      if (!h.frameReady || h.aguardaSoltura || h.pegadaInterrompida || (m.corpo && !h.ocupada)) {
        // Durante a tolerância, o dono continua com grip fechado. Pare a
        // puxada e descarte velocidades que atravessariam a falha de pose.
        if (m.corpo && (!h.closed || !h.ocupada)) soltarDaMao(h, m, true);
        m.n = 0; m.antes = h.closed; m.foco = null;
        continue;
      }
      const apertou = h.closed && !m.antes;
      m.antes = h.closed;
      // soltar usa o histórico ANTES deste quadro (o quadro da soltura costuma frear a mão)
      if (m.corpo && (!h.closed || m.corpo.quebrado)) soltarDaMao(h, m);
      const reg = m.hist[m.i];
      reg.p.copy(h.midpoint); reg.q.copy(h.quat); reg.dt = dt;
      m.i = (m.i + 1) % 6; m.n = Math.min(6, m.n + 1);
      if (m.corpo) {
        const c = m.corpo;
        const puxada = m.puxada;
        if (puxada && !trajetoLivre(h.midpoint, c.centro, c)) {
          soltarDaMao(h, m);
          continue;
        }
        // A pinça só assume a peça quando termina a viagem até a mão.
        if (!puxada && segurarPista(h, c.obj)) {
          atualizarCentro(c);
          continue;
        }
        c.q.copy(h.quat).multiply(m.offQ);
        c.obj.position.copy(m.offP).applyQuaternion(h.quat).add(h.midpoint);
        if (puxada) {
          puxada.tempo += dt;
          const t = T.MathUtils.smoothstep(puxada.tempo, 0, .24);
          c.obj.position.lerp(puxada.origem, 1 - t);
          if (t === 1) m.puxada = null;
        }
        atualizarCentro(c);
        continue;
      }
      const perto = h.ocupada ? null : maisProximo(h.midpoint);
      const longe = !perto && !h.ocupada && (!h.closed || apertou) ? alvoParaPuxar(h) : null;
      const alvo = perto ?? longe;
      if (apertou && (perto || (longe && longe === m.foco))) {
        pegar(alvo, h, m, !perto);
        m.foco = null;
        continue;
      }
      const foco = h.closed ? null : alvo;
      if (foco && foco !== m.foco) { sons.foco?.(); vibrar(h.source, .15, 14); }
      m.foco = foco;
      if (foco) focados.add(foco);
    }
    for (const c of corpos) if (c.casca || focados.has(c)) destacar(c, !c.dono && focados.has(c));
  }

  // ---------------- desktop ----------------
  function cliquePC(raycaster, camera) {
    if (camera) cameraPC = camera;
    if (pc) {
      const c = pc;
      pc = null; c.dono = null; c.dormindo = false; c.parado = 0;
      cameraPC.getWorldDirection(_v);
      c.v.copy(_v).multiplyScalar(6.5).add(_v2.set(0, 1.2, 0));
      c.w.set((Math.random() - .5) * 8, (Math.random() - .5) * 4, (Math.random() - .5) * 8);
      c.ultimaMao = null;
      sons.soltar?.();
      try { c.opts.aoSoltar?.("pc"); } catch (e) { console.warn(e); }
      return true;
    }
    if (!cameraPC) return false;
    const alvos = corpos.filter(c => !c.quebrado && !c.dono && c.obj.parent && !coberto(c)).map(c => c.obj);
    const hit = raycaster.intersectObjects(alvos, true)[0];
    if (!hit || hit.distance > 4.5) return false;
    let o = hit.object;
    while (o && !o.userData.corpoFisica) o = o.parent;
    const c = o?.userData.corpoFisica;
    if (!c || c.quebrado || c.dono) return false;
    if (c.noSuporte) c.noSuporte = false;
    pc = c; c.dono = "pc"; c.dormindo = false; c.parado = 0;
    cameraPC.getWorldQuaternion(_q);
    guinada(_q, _q2);
    pcOffQ.copy(_q2).invert().multiply(c.q);
    destacar(c, false);
    sons.destravar?.(); sons.pegar?.();
    try { c.opts.aoPegar?.("pc"); } catch (e) { console.warn(e); }
    return true;
  }
  function soltarPC() {
    if (!pc) return;
    const c = pc;
    pc = null; c.dono = null; c.dormindo = false; c.parado = 0;
    c.v.set(0, 0, 0); c.w.set(0, 0, 0);
    try { c.opts.aoSoltar?.("pc"); } catch (e) { console.warn(e); }
  }
  function seguirPC(dt) {
    if (!pc || !cameraPC) return;
    const c = pc;
    cameraPC.updateWorldMatrix(true, false);
    cameraPC.getWorldQuaternion(_q);
    cameraPC.getWorldPosition(pcAlvo);
    pcAlvo.add(_v.set(0, -.10, -.45).applyQuaternion(_q));
    guinada(_q, _q2).multiply(pcOffQ);
    const k = 1 - Math.exp(-20 * dt);
    c.centro.lerp(pcAlvo, k);
    c.q.slerp(_q2, k);
    sincronizar(c);
  }

  // ---------------- laço ----------------
  function atualizar(dt) {
    dt = Math.min(Math.max(dt || 0, 0), .05);
    atualizarMaos(dt);
    seguirPC(dt);
    if (dt <= 0) return;
    let acordados = 0;
    for (const c of corpos) {
      if (c.dormindo || c.dono || c.quebrado) continue;
      acordados++;
      simular(c, dt);
    }
    seguirApoios(apoios);
    if (cacos.length) atualizarCacos(dt);
    dados.corposAcordados = String(acordados);
  }

  function segurando(obj) {
    const c = obj?.userData?.corpoFisica;
    return c?.dono ?? null;
  }

  function reset() {
    for (const [h, m] of maos) {
      if (m.corpo) {
        h.soltarObjeto?.(m.corpo.obj);
        m.corpo.dono = null;
        h.ocupada = false;
      }
      m.corpo = null; m.foco = null; m.puxada = null; m.n = 0; m.antes = false;
    }
    pc = null;
    for (const c of corpos) { c.dono = null; destacar(c, false); restaurar(c); }
    while (cacos.length) removerCacos(cacos.pop());
    quebrados = 0;
    dados.objetosQuebrados = "0";
  }

  varrer();
  // O salão e a cadeira já existem aqui. A mira consulta os móveis renderizados,
  // inclusive a cadeira móvel, sem colocar uma malha de laser na cena.
  scene.traverse(obj => { if (obj.isMesh) obstaculos.push(obj); });
  function voltarCasa(obj) { const c = obj?.userData?.corpoFisica; if (!c || c.dono) return false; destacar(c, false); restaurar(c); return true; }
  return { registrar, varrer, atualizar, cliquePC, soltarPC, segurando, reset, corpos, voltarCasa };
}
