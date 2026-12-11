// Rafael e a maleta (versão VR). A Central monta a cena com ele levando a maleta;
// no fragmento original ela fica na mesa — e quem a leva, por engano, é o próprio Téo
// (fantasma ciano, só visível no original, a partir de ~4.2 s).
//
// A maleta é sempre presa pela alça à palma (rig.pontoMao). A mão é guiada por IK
// (rig.segurar) num caminho contínuo: alcança a alça na mesa → ergue puxando para o
// corpo → leva para o lado. A inclinação da maleta é um pêndulo amortecido pré-calculado
// (determinístico, dá para rebobinar), com o tampo da mesa como restrição: ela arrasta
// a borda na mesa enquanto sobe e só cai na vertical quando passa da beirada.
import * as T from "../../demo/assets/three.module.min.js";
import { criarMaleta, criarComprovante } from "./pecas-cafe.js";
import { criarPersonagemAnimado, trajetoInvestigacao } from "./personagens-animados.js";
import { cadeiraDoSalao } from "./padaria.js";

export const DURACAO = 6.0;
const sm = (t, a, b) => T.MathUtils.smoothstep(t, a, b);
const lerp = T.MathUtils.lerp;
function lerpAng(a, b, u) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
  return a + d * u;
}

// Tampo redondo da mesa 4 (medido na cena) e medidas da maleta.
const MESA = { x: .05, z: -1.70, r: .585, topo: .879 };
const ALCA = new T.Vector3(0, .03, .215);   // topo da alça, no espaço da maleta
const FUNDO = .43;                          // da alça até a borda oposta
const LC = .22, G = 9.8, AMORT = 6, PUNHO = 160;   // pêndulo: alça → centro de massa
const HZ = 120, TFIM = 6.6;
const PASSADA = 1.18;                       // a mesma de posarCaminhando

// Trajeto do fantasma do Téo: banquinho da mesa 7 → ao lado da mesa 4 → saída (+z).
const BANCO7 = new T.Vector3(-1.62, 0, -1.85);
const PEGA = new T.Vector3(-.52, 0, -1.12);  // a alça fica à frente-esquerda dele
const SAIDA = new T.Vector3(-1.22, 0, .3);   // longe da cadeira do Rafael (x∈[-.33,.25])
const T_LEVANTA = 4.3, T_CHEGA = 5.0, T_PEGA = 5.2, T_SAI = 5.38;

// Rafael na montagem da Central.
const R_ALCANCA = [.72, 1.15];   // estica a mão até a alça (ainda sentado, inclinado)
const R_ERGUE = [1.32, 2.05];    // ergue enquanto se levanta
const T_ANDA = 3.12;             // dali em diante a caminhada é procedural (sem parar)
const YAW_SAIDA = Math.PI * 2 - .28;

const yUp = new T.Vector3(0, 1, 0);

export function criarTestemunha(scene, focusZ = -.70) {
  const rig = criarPersonagemAnimado(globalThis.PersonagemCafe, { altura: 1.73 });
  const actor = rig.root, chair = cadeiraDoSalao(scene, focusZ);
  actor.name = "Rafael";
  const maleta = criarMaleta();
  const recibo = criarComprovante();
  recibo.scale.setScalar(.75);
  recibo.rotation.set(-Math.PI / 2, 0, .35);
  recibo.position.set(.09, .07, .03);
  maleta.add(recibo);
  maleta.userData.recibo = recibo;
  scene.add(actor, maleta);

  // Fantasma do Téo (malha do protagonista, ciano aditivo).
  const dadosTeo = globalThis.PersonagemProtagonista ?? globalThis.PersonagemCafe;
  const teo = criarPersonagemAnimado(dadosTeo, { altura: 1.75 });
  const fantasmaTeo = teo.root;
  fantasmaTeo.name = "Fantasma do Téo";
  teo.mesh.material = new T.MeshBasicMaterial({
    color: 0x48e8ff, transparent: true, opacity: .45, blending: T.AdditiveBlending, depthWrite: false, fog: false,
  });
  teo.mesh.renderOrder = 3;
  fantasmaTeo.visible = false;
  scene.add(fantasmaTeo);

  // Na mesa, à esquerda dele, com a alça virada para a cadeira.
  const naMesa = new T.Vector3(-.2, .879, -1.34);
  const qMesa = new T.Quaternion().setFromEuler(new T.Euler(0, .18, 0));
  const alcaMundo = new T.Vector3().copy(ALCA).applyQuaternion(qMesa).add(naMesa);
  const palm = new T.Vector3(), alvo = new T.Vector3();
  const qYaw = new T.Quaternion(), qTilt = new T.Quaternion(), qSwing = new T.Quaternion();
  const eixoX = new T.Vector3(1, 0, 0), eixo = new T.Vector3();
  let ultimo = "", mostrar = true, tempoTeo = -1;

  // ---------- raiz do Rafael: trajetória gravada até T_ANDA, depois caminhada contínua ----------
  const N = Math.ceil(TFIM * HZ) + 2;
  const raizR = new Float32Array(N * 4);   // x, z, yaw, distância andada desde T_ANDA
  {
    const a = trajetoInvestigacao(T_ANDA - .01), b = trajetoInvestigacao(T_ANDA);
    const v0 = Math.hypot(b.x - a.x, b.z - a.z) / .01;
    let x = 0, z = 0, yaw = 0, dist = 0;
    for (let i = 0; i < N; i++) {
      const t = i / HZ;
      if (t <= T_ANDA) {
        const p = trajetoInvestigacao(t);
        x = p.x; z = focusZ + p.z; yaw = p.yaw;
      } else {
        const u = t - .5 / HZ;
        const v = lerp(v0, 1.12, sm(u, T_ANDA, T_ANDA + .7));
        yaw = lerpAng(b.yaw, YAW_SAIDA, sm(u, 3.45, 4.9));
        x += Math.sin(yaw) * v / HZ; z += Math.cos(yaw) * v / HZ; dist += v / HZ;
      }
      raizR.set([x, z, yaw, dist], i * 4);
    }
  }
  function amostra(tab, t, out) {
    const f = T.MathUtils.clamp(t, 0, TFIM) * HZ, i = Math.min(Math.floor(f), N - 2), u = f - i;
    out.x = lerp(tab[i * 4], tab[i * 4 + 4], u); out.z = lerp(tab[i * 4 + 1], tab[i * 4 + 5], u);
    out.yaw = lerp(tab[i * 4 + 2], tab[i * 4 + 6], u); out.dist = lerp(tab[i * 4 + 3], tab[i * 4 + 7], u);
    return out;
  }
  const rzR = {}, rzT = {};
  // Fase inicial da caminhada: o pé esquerdo (apoiado no último passo gravado) fica no mesmo
  // lugar e o direito já está no ar — a troca não arrasta pé nenhum.
  const D0 = .689 * PASSADA;

  // ---------- raiz do Téo ----------
  // Chega andando com a maleta à frente-esquerda, vira um pouco para ela, pega e sai.
  const DIR_TEO = Math.atan2(PEGA.x - BANCO7.x, PEGA.z - BANCO7.z);
  const YAW_PEGA = lerpAng(DIR_TEO, Math.atan2(alcaMundo.x - PEGA.x, alcaMundo.z - PEGA.z), .5);
  function raizTeo(time, out) {
    let x, z, yaw, d = 0, ritmo = 0;
    if (time < T_LEVANTA) {
      x = BANCO7.x; z = BANCO7.z; yaw = Math.PI;
    } else if (time < T_SAI) {
      const u = sm(time, T_LEVANTA, T_CHEGA);
      x = lerp(BANCO7.x, PEGA.x, u); z = lerp(BANCO7.z, PEGA.z, u);
      yaw = lerpAng(lerpAng(Math.PI, DIR_TEO, sm(time, T_LEVANTA - .05, T_LEVANTA + .3)), YAW_PEGA, sm(time, 4.75, 5.1));
      d = Math.hypot(PEGA.x - BANCO7.x, PEGA.z - BANCO7.z) * u;
      ritmo = sm(time, T_LEVANTA, T_LEVANTA + .3) * (1 - sm(time, 4.85, 5.05));
    } else {
      const u = sm(time, T_SAI, 6.4);
      x = lerp(PEGA.x, SAIDA.x, u); z = lerp(PEGA.z, SAIDA.z, u);
      const dir = Math.atan2(SAIDA.x - PEGA.x, SAIDA.z - PEGA.z);
      yaw = lerpAng(YAW_PEGA, dir, sm(time, T_SAI - .1, T_SAI + .55));
      d = Math.hypot(SAIDA.x - PEGA.x, SAIDA.z - PEGA.z) * u;
      ritmo = sm(time, T_SAI, T_SAI + .2);
    }
    out.x = x; out.z = z; out.yaw = yaw; out.dist = d; out.ritmo = ritmo;
    return out;
  }

  // Ponto no espaço do corpo (x = esquerda, z = frente) → mundo.
  function doCorpo(r, lx, y, lz, out) {
    const c = Math.cos(r.yaw), s = Math.sin(r.yaw);
    return out.set(r.x + c * lx + s * lz, y, r.z - s * lx + c * lz);
  }

  // Onde a mão esquerda leva a maleta (alça), em coordenadas do corpo.
  // Junto ao corpo e um pouco à frente enquanto ele gira ao lado da cadeira; depois ao lado
  // da perna, com um balanço pequeno (braço com peso balança bem menos que o livre).
  function carregaRafael(t, out) {
    const r = amostra(raizR, t, rzR);
    const lado = sm(t, 2.8, 3.45);
    let lx = lerp(.27, .265, lado), y = lerp(.86, .725, lado), lz = lerp(.24, .03, lado);
    if (t > T_ANDA) {
      const k = sm(t, T_ANDA, T_ANDA + .4), fase = (D0 + r.dist) / PASSADA, cicloE = (fase + .5) % 1;
      lz -= .04 * k * Math.cos(2 * Math.PI * (cicloE - .1));
      y -= .012 * k * (1 + Math.cos(4 * Math.PI * fase));
    }
    return doCorpo(r, lx, y, lz, out);
  }
  function carregaTeo(t, out) {
    const r = raizTeo(t, rzT), k = r.ritmo, fase = r.dist / PASSADA, cicloE = (fase + .5) % 1;
    return doCorpo(r, .265, .74 - .012 * k * (1 + Math.cos(4 * Math.PI * fase)),
      .04 - .04 * k * Math.cos(2 * Math.PI * (cicloE - .1)), out);
  }

  // Caminho da alça (Bézier cúbica): na mesa → B1 → B2 → ponto de carregar (que anda com o corpo).
  const Cc = new T.Vector3();
  function caminho(t, ergue, carrega, B1, B2, out) {
    const u = sm(t, ergue[0], ergue[1]);
    if (u <= 0) return out.copy(alcaMundo);
    carrega(t, Cc);
    if (u >= 1) return out.copy(Cc);
    const v = 1 - u, a = v * v * v, b = 3 * u * v * v, c = 3 * u * u * v, d = u * u * u;
    return out.set(a * alcaMundo.x + b * B1.x + c * B2.x + d * Cc.x,
      a * alcaMundo.y + b * B1.y + c * B2.y + d * Cc.y,
      a * alcaMundo.z + b * B1.z + c * B2.z + d * Cc.z);
  }
  // Rafael (sentado de frente para a alça): sobe 20 cm puxando um pouco para si.
  const rz0 = amostra(raizR, R_ERGUE[0], {});
  const paraRafael = new T.Vector3(rz0.x - alcaMundo.x, 0, rz0.z - alcaMundo.z).normalize();
  const B1R = alcaMundo.clone().addScaledVector(paraRafael, .08).add(new T.Vector3(0, .2, 0));
  const caminhoRafael = (t, out) => caminho(t, R_ERGUE, carregaRafael, B1R, B1R, out);
  // Téo (de pé, de lado para a maleta): ergue bem a alça — a maleta gira apoiada na borda
  // de trás até ficar quase pendurada — puxa para fora da mesa e então a leva ao lado do
  // corpo, por fora da cadeira do Rafael.
  // Catmull-Rom pelas chaves (a última anda com o corpo); nós em u.
  const ergueTeo = [T_PEGA, T_PEGA + .65];
  const chavesTeo = [alcaMundo, alcaMundo.clone().add(new T.Vector3(-.03, .45, .1)), new T.Vector3(-.34, 1.2, -.84), Cc];
  const nosTeo = [0, .45, .72, 1];
  function caminhoTeo(t, out) {
    const u = sm(t, ergueTeo[0], ergueTeo[1]);
    if (u <= 0) return out.copy(alcaMundo);
    carregaTeo(t, Cc);
    if (u >= 1) return out.copy(Cc);
    let i = 0; while (i < 2 && u > nosTeo[i + 1]) i++;
    const f = (u - nosTeo[i]) / (nosTeo[i + 1] - nosTeo[i]);
    const p0 = chavesTeo[Math.max(0, i - 1)], p1 = chavesTeo[i], p2 = chavesTeo[i + 1], p3 = chavesTeo[Math.min(3, i + 2)];
    // Catmull-Rom uniforme do segmento p1→p2
    const f2 = f * f, f3 = f2 * f;
    for (const k of ["x", "y", "z"]) {
      out[k] = .5 * (2 * p1[k] + (-p0[k] + p2[k]) * f + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * f2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * f3);
    }
    return out;
  }

  // Giro da maleta em torno da vertical: deitada na mesa (yaw .18) → pendurada com a lateral
  // comprida no sentido da caminhada e o tampo para fora (yaw do corpo − 90°).
  const REL0 = .18 - Math.PI;
  const betaRafael = t => amostra(raizR, t, rzR).yaw + lerp(REL0, -Math.PI / 2, sm(t, 1.5, 2.55));
  // Téo gira bastante depois de pegar: a maleta só acompanha o corpo quando sai da mesa.
  const betaTeo = t => lerpAng(.18, raizTeo(t, rzT).yaw - Math.PI / 2, sm(t, T_PEGA + .2, T_PEGA + .65));

  // ---------- pêndulo pré-calculado (inclinação φ e balanço ψ) ----------
  // Pontos da caixa (relativos à alça: [vertical local, ao longo do fundo]) testados contra o
  // tampo. Varre φ a partir do valor atual: a maleta não pode girar atravessando o tampo.
  const AMOSTRAS = [];
  for (const x of [-.245, 0, .245]) for (const y of [0, .1]) for (const z of [-.215, -.1, 0, .1, .215]) AMOSTRAS.push([x, y - ALCA.y, z - ALCA.z]);
  function bate(P, hx, hz, phi) {
    const c = Math.cos(phi), s = Math.sin(phi);
    for (const [x, y, z] of AMOSTRAS) {
      const v = y * c + z * s, h = -(-y * s + z * c);   // h: ao longo da direção alça → fundo
      // lateral comprida = (−hz, 0, hx) (perpendicular a h)
      const px = P.x + hx * h - hz * x, pz = P.z + hz * h + hx * x, py = P.y + v;
      if (py < MESA.topo - .003 && py > MESA.topo - .07 && Math.hypot(px - MESA.x, pz - MESA.z) < MESA.r + .01) return true;
    }
    return false;
  }
  function phiMax(P, hx, hz, de) {
    if (bate(P, hx, hz, de)) {          // o caminho empurrou a caixa contra o tampo: desce φ
      for (let phi = de; phi > 0; phi -= .02) if (!bate(P, hx, hz, phi)) return phi;
      return 0;
    }
    for (let phi = de; phi < Math.PI / 2 + .5; phi += .02) if (bate(P, hx, hz, phi + .02)) return phi;
    return 9;
  }
  function simular(t0, caminhoFn, betaFn) {
    const n = Math.ceil((TFIM - t0) * HZ) + 2, phi = new Float32Array(n), psi = new Float32Array(n);
    const P = [0, 1, 2].map(() => new T.Vector3());
    let f = 0, vf = 0, p = 0, vp = 0;
    for (let i = 0; i < n; i++) {
      const t = t0 + i / HZ;
      caminhoFn(t - 1 / HZ, P[0]); caminhoFn(t, P[1]); caminhoFn(t + 1 / HZ, P[2]);
      const ax = (P[2].x - 2 * P[1].x + P[0].x) * HZ * HZ;
      const ay = Math.max(-.6 * G, (P[2].y - 2 * P[1].y + P[0].y) * HZ * HZ);   // a mão não "arremessa" a maleta
      const az = (P[2].z - 2 * P[1].z + P[0].z) * HZ * HZ;
      const b = betaFn(t), hx = -Math.sin(b), hz = -Math.cos(b);   // direção alça → borda oposta
      const wx = Math.cos(b), wz = -Math.sin(b);                  // lateral comprida
      const lim = phiMax(P[1], hx, hz, f);
      const sub = 4, dt = 1 / HZ / sub;
      for (let k = 0; k < sub; k++) {
        const af = ((G + ay) * Math.cos(f) + (ax * hx + az * hz) * Math.sin(f)) / LC
          - .25 * PUNHO * (f - Math.PI / 2) - AMORT * vf;
        vf += af * dt; f += vf * dt;
        // a mão firme na alça segura o balanço no plano da maleta (mola do punho)
        const ap = (-(G + ay) * Math.sin(p) - (ax * wx + az * wz) * Math.cos(p)) / LC - PUNHO * p - 2 * AMORT * vp;
        vp += ap * dt; p += vp * dt;
      }
      if (f > lim) { f = lim; vf = Math.min(vf, 0); }
      if (f < 0) { f = 0; vf = Math.max(vf, 0); }
      phi[i] = f; psi[i] = p;
    }
    return { t0, phi, psi };
  }
  const simRafael = simular(R_ERGUE[0], caminhoRafael, betaRafael);
  const simTeo = simular(T_PEGA, caminhoTeo, betaTeo);
  function lerSim(sim, t) {
    const f = Math.max(0, (t - sim.t0) * HZ), i = Math.min(Math.floor(f), sim.phi.length - 2), u = f - i;
    return [lerp(sim.phi[i], sim.phi[i + 1], u), lerp(sim.psi[i], sim.psi[i + 1], u)];
  }

  // Coloca a maleta pendurada pela alça na palma do rig.
  function pendurar(r, sim, beta, t) {
    const [phi, psi] = lerSim(sim, t);    r.pontoMao("esquerda", palm);
    qYaw.setFromAxisAngle(yUp, beta);
    qTilt.setFromAxisAngle(eixoX, -phi);
    eixo.set(Math.cos(beta), 0, -Math.sin(beta)).cross(yUp).normalize();
    qSwing.setFromAxisAngle(eixo, psi * sm(phi, .6, 1.3));
    maleta.quaternion.copy(qSwing).multiply(qYaw).multiply(qTilt);
    maleta.position.copy(ALCA).applyQuaternion(maleta.quaternion).negate().add(palm);
  }

  // Mão esquerda: alcança a alça (chegando por cima) e daí segue o caminho.
  function guiarMao(r, t, alcanca, caminhoFn) {
    const w = sm(t, alcanca[0], alcanca[1]);
    if (w <= 0) return;
    caminhoFn(t, alvo);
    alvo.y += .07 * (1 - w);
    r.segurar("esquerda", scene.localToWorld(alvo), w);
  }

  // ---------- poses ----------
  const ossos = Object.values(rig.bones), salvos = ossos.map(() => new T.Quaternion()), pelve = new T.Vector3();
  function posarRafael(time) {
    const r = amostra(raizR, time, rzR);
    if (time <= T_ANDA + .4) rig.posarInvestigacao(time, { maosLivres: true });
    if (time > T_ANDA) {
      // Caminhada contínua: entra na fase do último passo gravado e funde em 0.4 s
      // (enquanto a perna direita está no ar).
      const w = sm(time, T_ANDA, T_ANDA + .4);
      if (w < 1) { ossos.forEach((b, i) => salvos[i].copy(b.quaternion)); pelve.copy(rig.bones.pelvis.position); }
      rig.posarCaminhando(D0 + r.dist, 1, time);
      if (w < 1) {
        ossos.forEach((b, i) => b.quaternion.slerp(salvos[i], 1 - w));
        rig.bones.pelvis.position.lerp(pelve, 1 - w);
      }
    }
    actor.position.set(r.x, 0, r.z);
    actor.rotation.y = r.yaw;
    chair.position.z = focusZ + trajetoInvestigacao(time).chair;
    actor.updateMatrixWorld(true);
    return r;
  }

  const ossosTeo = Object.values(teo.bones), salvosTeo = ossosTeo.map(() => new T.Quaternion()), pelveTeo = new T.Vector3();
  function posarTeo(time) {
    const r = raizTeo(time, rzT);
    // levanta do banquinho fundindo sentado → andando (sem estalo de pose)
    const w = sm(time, T_LEVANTA - .1, T_LEVANTA + .35);
    if (w < 1) teo.posarSentado(time, "leitura");
    if (w > 0) {
      if (w < 1) { ossosTeo.forEach((b, i) => salvosTeo[i].copy(b.quaternion)); pelveTeo.copy(teo.bones.pelvis.position); }
      teo.posarCaminhando(r.dist, r.ritmo, time);
      if (w < 1) {
        ossosTeo.forEach((b, i) => b.quaternion.slerp(salvosTeo[i], 1 - w));
        teo.bones.pelvis.position.lerp(pelveTeo, 1 - w);
      }
    }
    fantasmaTeo.position.set(r.x, 0, r.z);
    fantasmaTeo.rotation.y = r.yaw;
    fantasmaTeo.updateMatrixWorld(true);
  }

  function pose(time, original = false, corrigido = false) {
    const chave = time.toFixed(4) + (original ? "o" : corrigido ? "k" : "c");
    if (chave === ultimo) return;
    ultimo = chave;
    posarRafael(time);
    maleta.position.copy(naMesa); maleta.quaternion.copy(qMesa);

    if (original) {
      // Original: Rafael sai de mãos vazias; quem pega a maleta é o Téo.
      tempoTeo = time;
      fantasmaTeo.visible = mostrar && time > 4.1;
      if (time <= 4.1) return;
      posarTeo(time);
      guiarMao(teo, time, [4.92, T_PEGA], caminhoTeo);
      if (time > T_PEGA) pendurar(teo, simTeo, betaTeo(time), time);
      return;
    }
    if (corrigido) return; // a maleta não sai da mesa

    // Montagem da Central: Rafael estica a mão, pega pela alça e leva.
    guiarMao(rig, time, R_ALCANCA, caminhoRafael);
    if (time > R_ERGUE[0]) pendurar(rig, simRafael, betaRafael(time), time);
  }

  // Só o fragmento original mostra o fantasma; pose(t, false) não mexe nele.
  function mostrarFantasma(v) {
    mostrar = !!v;
    fantasmaTeo.visible = mostrar && tempoTeo > 4.1;
  }

  pose(0);
  return {
    actor, chair, maleta, coat: maleta, receipt: recibo, pose, ready: rig.ready, naMesa, qMesa,
    fantasmaTeo, mostrarFantasma, duracao: DURACAO, DURACAO,
  };
}
