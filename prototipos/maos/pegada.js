import * as T from "../../demo/assets/three.module.min.js";
import { DEDOS, POSES, RAIO_DEDO, juntasDoDedo } from "./mao-xr.js";

/*
  Pegada = onde o pulso fica em relação ao objeto + como os dedos fecham.

  Cada objeto declara (no espaço LOCAL do objeto, metros):
    formas: [ {tipo:"caixa", centro:[x,y,z], meio:[hx,hy,hz]},
              {tipo:"cilindro", centro:[x,y,z], raio:r, meiaAltura:h, eixo:"x"|"y"|"z"},
              {tipo:"esfera", centro:[x,y,z], raio:r} ]           -> contato dos dedos
    pegadas: { nome: { pos:[x,y,z], rot:[x,y,z,w],               -> pulso da mão DIREITA no objeto
                       base:"cilindro", fechar:"punho",            -> pose inicial e pose limite
                       auto:true,                                  -> dedos fecham até encostar
                       pose:{...} } }                              -> (opcional) pose fixa em vez de auto
  A mão esquerda usa a mesma pegada espelhada no X do objeto (ou declare `esquerda:{pos,rot}`).
  Monte as pegadas no laboratório (index.html) e cole o JSON aqui.
*/

const _v = new T.Vector3(), _v2 = new T.Vector3(), _q = new T.Quaternion(), _m = new T.Matrix4();
const _inv = new T.Matrix4();

function sdfForma(f, p) {
  const c = f.centro || [0, 0, 0];
  const x = p.x - c[0], y = p.y - c[1], z = p.z - c[2];
  if (f.tipo === "esfera") return Math.hypot(x, y, z) - f.raio;
  if (f.tipo === "caixa") {
    const r = f.arredondado || 0;
    const qx = Math.abs(x) - f.meio[0] + r, qy = Math.abs(y) - f.meio[1] + r, qz = Math.abs(z) - f.meio[2] + r;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
  }
  if (f.tipo === "cilindro") {
    const e = f.eixo || "y";
    if (e === "y" && f.lados === 8) {
      // Rebater o ponto no primeiro oitavo da seção. Verificar a face
      // ou o vértice mais próximo, inclusive nas duas tampas do cabo.
      const h = f.meiaAltura, t = T.MathUtils.clamp(.5 + y / (2 * h), 0, 1);
      const r = T.MathUtils.lerp(f.raioBase ?? f.raio, f.raioTopo ?? f.raio, t);
      const a = Math.cos(Math.PI / 8), b = Math.sin(Math.PI / 8);
      const u = Math.max(Math.abs(x), Math.abs(z)), v = Math.min(Math.abs(x), Math.abs(z));
      const face = a * (u - r) + b * v;
      const ponta = Math.abs(a * v - b * u) - b * r;
      const lado = ponta > 0 ? Math.hypot(face, ponta) : face;
      const altura = Math.abs(y) - h;
      return Math.min(Math.max(lado, altura), 0) + Math.hypot(Math.max(lado, 0), Math.max(altura, 0));
    }
    const ax = e === "x" ? x : e === "y" ? y : z;
    const rad = e === "x" ? Math.hypot(y, z) : e === "y" ? Math.hypot(x, z) : Math.hypot(x, y);
    const dx = rad - f.raio, dy = Math.abs(ax) - f.meiaAltura;
    return Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  }
  return Infinity;
}
export function distanciaFormas(formas, pLocal) {
  let d = Infinity;
  for (const f of formas) d = Math.min(d, sdfForma(f, pLocal));
  return d;
}

// amostras ao longo do dedo (pontos + raio) a partir da pose atual dos ossos
export function amostrasDedo(mao, dedo, saida = []) {
  const nomes = juntasDoDedo(dedo).slice(1); // a partir da 1ª falange (polegar: do metacarpo)
  if (dedo === "thumb") nomes.unshift("thumb-metacarpal");
  const [r0, r1] = RAIO_DEDO[dedo];
  const pts = [...new Set(nomes)].map(n => mao.junta(n, new T.Vector3()));
  saida.length = 0;
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    for (let s = (i === 0 ? 1 : 0); s < 3; s++) {
      const t = s / 3;
      const u = (i + t) / n;
      saida.push([pts[i].clone().lerp(pts[i + 1], t), r0 + (r1 - r0) * u]);
    }
  }
  saida.push([pts[n], r1 * .9]);
  return saida;
}

export function colide(mao, dedo, objeto, formas, folga = .92) {
  const am = amostrasDedo(mao, dedo, []);
  _inv.copy(objeto.matrixWorld).invert();
  // O raio anatômico está em metros. As formas do café usam unidades
  // locais, inclusive quando a pista recebeu escala uniforme na cena.
  const escala = objeto.matrixWorld.getMaxScaleOnAxis() || 1;
  for (const [p, r] of am) {
    _v.copy(p).applyMatrix4(_inv);
    if (distanciaFormas(formas, _v) * escala < r * folga) return true;
  }
  return false;
}

export function misturar(a, b, t, saida = {}) {
  for (const d of DEDOS) {
    const A = a[d] || { f: [0, 0, 0] }, B = b[d] || { f: [0, 0, 0] };
    saida[d] = {
      f: [0, 1, 2].map(i => (A.f?.[i] || 0) * (1 - t) + (B.f?.[i] || 0) * t),
      a: (A.a || 0) * (1 - t) + (B.a || 0) * t,
      g: (A.g || 0) * (1 - t) + (B.g || 0) * t,
    };
  }
  return saida;
}

/*
  Fecha cada dedo da pose `base` em direção a `fechado` até encostar nas formas do objeto.
  Duas fases: (1) o dedo inteiro fecha até o primeiro contato; (2) as falanges da ponta
  continuam dobrando (enrolar) até encostar também. Retorna a pose final (objeto simples).
  A mão precisa já estar posicionada na pegada (pulso no lugar) antes de chamar.
*/
export function fecharAteTocar(mao, objeto, formas, { base = "cilindro", fechado = "punho", folga = .92, dedos = DEDOS } = {}) {
  const B = typeof base === "string" ? POSES[base] : base;
  const F = typeof fechado === "string" ? POSES[fechado] : fechado;
  objeto.updateWorldMatrix(true, false);
  const pose = misturar(B, B, 0, {});
  mao.poseImediata(pose);
  mao.grupo.updateMatrixWorld(true);
  const contato = {};
  for (const d of dedos) {
    const tentar = (t, enrolar = 0) => {
      const p = misturar(B, F, t, {})[d];
      if (enrolar) { // fase 2: só as duas últimas falanges continuam
        const fe = F[d] || { f: [0, 0, 0] };
        p.f[1] += (fe.f[1] - p.f[1]) * enrolar;
        p.f[2] += (fe.f[2] - p.f[2]) * enrolar;
      }
      pose[d] = p;
      mao.poseImediata(pose);
      mao.grupo.updateMatrixWorld(true);
      return colide(mao, d, objeto, formas, folga);
    };
    if (tentar(0)) { pose[d] = misturar(B, B, 0, {})[d]; contato[d] = 0; tentar(0); continue; }
    let lo = 0, hi = 1;
    if (!tentar(1)) { lo = 1; } else {
      for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (tentar(m)) hi = m; else lo = m; }
    }
    // fase 2
    let lo2 = 0, hi2 = 1;
    if (lo < 1) {
      if (!tentar(lo, 1)) lo2 = 1;
      else for (let i = 0; i < 7; i++) { const m = (lo2 + hi2) / 2; if (tentar(lo, m)) hi2 = m; else lo2 = m; }
    }
    tentar(lo, lo < 1 ? lo2 : 0);
    contato[d] = lo;
  }
  return { pose, contato };
}

// pegada da mão esquerda a partir da direita (espelho no X local do objeto)
export function pegadaDoLado(def, lado) {
  if (lado !== "left") return def;
  if (def.esquerda) return { ...def, ...def.esquerda };
  const [x, y, z] = def.pos, [qx, qy, qz, qw] = def.rot;
  return { ...def, pos: [-x, y, z], rot: [qx, -qy, -qz, qw] };
}

/*
  Parte da pegada que pertence a cada mão. Direita = a própria def. Esquerda = def.esquerda,
  criada na primeira edição a partir do espelho da direita; depois as duas são independentes.
*/
export function ladoEditavel(def, lado) {
  if (lado !== "left") return def;
  if (!def.esquerda) {
    const m = pegadaDoLado({ pos: def.pos, rot: def.rot }, "left");
    def.esquerda = { pos: m.pos, rot: m.rot, ...(def.pose ? { pose: structuredClone(def.pose) } : {}) };
  }
  return def.esquerda;
}

/*
  Pegador: liga uma mão a um objeto.
    const peg = criarPegador(mao);
    peg.segurar(objeto, objeto.userData.pegadas.lateral, objeto.userData.formas);
    // por quadro (XR): coloca o OBJETO onde a mão real está, com a mão visual na pegada
    peg.objetoNaMao(pulsoPos, pulsoQuat);   // move objeto
    peg.atualizar(dt);                       // mão visual presa ao objeto
    peg.soltar();
*/
export function criarPegador(mao) {
  let objeto = null, def = null, formas = null, poseFinal = null;
  const rel = new T.Matrix4(), relInv = new T.Matrix4();

  function segurar(obj, definicao, formasObj = obj.userData.formas) {
    objeto = obj; formas = formasObj || [];
    def = pegadaDoLado(definicao, mao.lado);
    rel.compose(new T.Vector3(...def.pos), new T.Quaternion(...def.rot).normalize(), new T.Vector3(1, 1, 1));
    // A escala altera a distância do apoio ao pulso, nunca o tamanho da mão.
    // Usar a mesma distância na inversa evita um salto ao mover a pista.
    _v.setFromMatrixPosition(rel).multiply(objeto.getWorldScale(_v2));
    relInv.copy(rel).setPosition(_v).invert();
    colocarMao();
    if (def.pose) poseFinal = def.pose;
    else if (def.auto !== false && formas.length) poseFinal = fecharAteTocar(mao, objeto, formas, def).pose;
    else poseFinal = POSES[def.base || "punho"];
    mao.pose(poseFinal, 18);
    return poseFinal;
  }
  function colocarMao() {
    objeto.updateWorldMatrix(true, false);
    _m.multiplyMatrices(objeto.matrixWorld, rel);
    const pai = mao.grupo.parent;
    if (pai) { pai.updateWorldMatrix(true, false); _m.premultiply(_inv.copy(pai.matrixWorld).invert()); }
    _m.decompose(mao.pulso.position, mao.pulso.quaternion, _v2);
  }
  // pose de mundo do objeto para que a pegada coincida com o pulso rastreado
  function objetoNaMao(pulsoPos, pulsoQuat, saidaPos = null, saidaQuat = null) {
    if (!objeto) return;
    _m.compose(pulsoPos, pulsoQuat, _v2.set(1, 1, 1)).multiply(relInv);
    const pai = objeto.parent;
    if (pai) { pai.updateWorldMatrix(true, false); _m.premultiply(_inv.copy(pai.matrixWorld).invert()); }
    const p = saidaPos || objeto.position, q = saidaQuat || objeto.quaternion;
    _m.decompose(p, q, _v2);
  }
  function atualizar(dt) {
    if (objeto) colocarMao();
    mao.atualizar(dt);
  }
  function soltar(pose = "repouso") {
    objeto = null; def = null;
    mao.pose(pose, 10);
  }
  return {
    segurar, soltar, atualizar, objetoNaMao,
    get objeto() { return objeto; }, get pose() { return poseFinal; },
  };
}
