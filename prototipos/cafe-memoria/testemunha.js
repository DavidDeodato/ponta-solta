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

import { criarPegadaRafael, criarAlcance, criarArticulacao, punhoNaAlca } from "./pegada-rapaz.js";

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
  const fecharMao = criarPegadaRafael(rig);
  const livreRafael = criarAlcance(rig, "E");
  const direitaRafael = criarAlcance(rig, "D");
  const maleta = criarMaleta();
  const recibo = criarComprovante();
  recibo.scale.setScalar(.75);
  recibo.rotation.set(-Math.PI / 2, 0, .35);
  recibo.position.set(.09, .07, .03);
  maleta.add(recibo);
  maleta.userData.recibo = recibo;
  scene.add(actor, maleta);

  // O ciano recebe a luz do salão. A profundidade separa os dedos do braço
  // sem somar a parte de trás do corpo ao rosto, mesmo em frente à janela.
  const dadosTeo = globalThis.PersonagemProtagonista ?? globalThis.PersonagemCafe;
  const teo = criarPersonagemAnimado(dadosTeo, { altura: 1.75 });
  const fecharTeo = criarPegadaRafael(teo);
  const esquerdaTeo = criarAlcance(teo, "E");
  const direitaTeo = criarAlcance(teo, "D");
  const fantasmaTeo = teo.root;
  fantasmaTeo.name = "Fantasma do Téo";
  // A mão em primeiro plano precisa se separar da alça também na lupa,
  // onde os dois são ciano. O gradiente acompanha a pele e não requer
  // outra malha. Só este material lê a cor dos vértices compartilhados.
  const geo = teo.mesh.geometry;
  if (!geo.hasAttribute("color")) {
    const p = geo.attributes.position, rgba = new Uint8Array(4*p.count);
    for (let i=0; i<p.count; i++) {
      const x = Math.abs(p.getX(i)), y = p.getY(i);
      const mao = sm(x,.158,.19)*sm(y,.34,.376)*(1-sm(y,.436,.492));
      const rosto = sm(y,.79,.83)*(1-sm(y,.885,.916));
      rgba[4*i] = 35 + 129*mao + 19*rosto;
      rgba[4*i+1] = 211 + 44*mao;
      rgba[4*i+2] = 255;
      rgba[4*i+3] = 186 + 66*mao + 23*rosto;
    }
    geo.setAttribute("color", new T.BufferAttribute(rgba,4,true));
  }
  teo.mesh.material = new T.MeshLambertMaterial({
    color: 0xc7ffff, emissive: 0x0c4b59, transparent: true, vertexColors: true, fog: false,
  });
  teo.mesh.renderOrder = 3;
  fantasmaTeo.visible = false;
  scene.add(fantasmaTeo);

  // Na mesa, à esquerda dele, com a alça virada para a cadeira.
  const naMesa = new T.Vector3(-.2, .879, -1.34);
  const qMesa = new T.Quaternion().setFromEuler(new T.Euler(0, .18, 0));
  const alcaMundo = new T.Vector3().copy(ALCA).applyQuaternion(qMesa).add(naMesa);
  const palm = new T.Vector3(), alvo = new T.Vector3();
  const pulso = new T.Vector3(), contato = new T.Vector3();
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

  // O cotovelo acompanha o avanço da mão, sem abrir o punho para o lado.
  function alinharPunho(t) {
    const aproximar = sm(t,.79,1.16)*(1-sm(t,1.405,R_ERGUE[0]+.22));
    livreRafael(scene.localToWorld(pulso),1,.66-.34*aproximar,-.58,-.70);
  }

  // Coloca a maleta pendurada pela alça na palma do rig.
  function pendurar(r, sim, beta, t) {
    const [phi, psi] = lerSim(sim, t);    r.pontoMao("esquerda", palm);
    qYaw.setFromAxisAngle(yUp, beta);
    qTilt.setFromAxisAngle(eixoX, -phi);
    eixo.set(Math.cos(beta), 0, -Math.sin(beta)).cross(yUp).normalize();
    qSwing.setFromAxisAngle(eixo, psi * sm(phi, .6, 1.3));
    maleta.quaternion.copy(qSwing).multiply(qYaw).multiply(qTilt);
    if (r === rig) {
      fecharMao(1, maleta, palm);
      // A mão gravada guia o centro da palma, mas os dedos agora abraçam a
      // alça. Transferir a carga aos poucos evita um salto na saída da mesa.
      if (t < R_ERGUE[0]+.22) {
        caminhoRafael(t,contato).lerp(palm,sm(t,R_ERGUE[0],R_ERGUE[0]+.22));
        punhoNaAlca(rig,maleta,contato,pulso);
        alinharPunho(t);
        fecharMao(1,maleta,palm);
      }
    }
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

  const joelhoRafael = criarArticulacao(rig.bones.coxaE,rig.bones.canelaE,rig.bones.peE);
  const sola = new T.Quaternion(), apoioEsquerdo = new T.Vector3();
  // O olhar sai da mesa antes da cadeira recuar. No original a esquerda
  // recolhe pelo colo, longe da caixa. A direita se solta por último.
  function partidaRafael(t, livre) {
    const b = rig.bones, pressa = sm(t,.12,.53) * (1-sm(t,.83,1.21));
    const giro = sm(t,1.15,1.87) * (1-sm(t,1.87,2.61));
    const foco = sm(t,.52,.96) * (1-sm(t,1.24,1.68));
    b.cabeca.rotation.y += .57*pressa + .36*giro + (livre ? .16 : .29)*foco;
    b.cabeca.rotation.x += -.13*pressa + (livre ? .11 : .34)*foco - .18*giro;
    b.cabeca.rotation.z = -.068*pressa + .035*giro;
    if (!livre) {
      const espaco=.22*sm(t,.63,.95)*(1-sm(t,1.12,1.31));
      b.torso.rotation.x -= espaco;
      b.cabeca.rotation.x += espaco;
    }
    // Na primeira passada com a caixa o pé planta sob o quadril. O joelho
    // passa pelo lado de dentro, sem empurrar a maleta nem girar a sola.
    if (!livre && t>2.86 && t<3.87) {
      const planta = sm(t,2.86,3.105)*(1-sm(t,3.635,3.87));
      b.peE.getWorldQuaternion(sola);
      b.peE.getWorldPosition(apoioEsquerdo);
      apoioEsquerdo.z = lerp(apoioEsquerdo.z,-.816,planta);
      joelhoRafael(apoioEsquerdo,planta,-.14,0,1);
      b.peE.quaternion.copy(b.canelaE.getWorldQuaternion(qYaw).invert()).multiply(sola);
    }
    const apoio = 1-sm(t,2.64,3.02);
    if (apoio > 0) {
      const recuo = sm(t,.54,1.23);
      // Manter o punho do lado de cá da borda durante toda a virada.
      const contornar = sm(t,1.54,2.15);
      pulso.set(-.19-.048*recuo-.033*contornar,.81-.12*recuo+.218*contornar,.08-.092*recuo+.255*contornar);
      // A mão livre sobe antes de passar sobre a mesa e o fecho da maleta.
      const borda = sm(t,1.45,1.86)*(1-sm(t,2.53,2.95));
      pulso.y += .249*borda;
      actor.localToWorld(pulso);
      pulso.z = Math.max(pulso.z,-.954-.182*borda);
      // O cotovelo guia a volta pelo lado de fora da costela.
      direitaRafael(pulso,apoio,-.64-.36*contornar,-.8,-.88);
      if (livre) {
        pulso.set(.18+.087*recuo,.805-.143*recuo,.106-.154*recuo);
        livreRafael(actor.localToWorld(pulso),1-sm(t,1.19,1.81),.68,-.75,-.9);
      }
    }
  }
  // Marcas do tornozelo no chão do salão. Cada fileira indica saída, pouso,
  // X, Z e direção do sapato. Entre dois passos a sola fica no mesmo lugar,
  // mesmo durante a virada no banquinho ou o arranque com a maleta.
  function apoioTeo(lado, marcas) {
    const b = teo.bones, coxa = b["coxa"+lado], canela = b["canela"+lado], pe = b["pe"+lado];
    const resolver = criarArticulacao(coxa,canela,pe);
    const alvoPe = new T.Vector3(), quadril = new T.Vector3();
    const giroPe = new T.Quaternion(), giroCanela = new T.Quaternion();
    const escala = teo.mesh.scale.x;
    const comprimento = (canela.position.length()+pe.position.length())*escala-.001;
    const alturaPe = .059*escala;
    function preparar(t) {
      let i=1;
      while(i<marcas.length-1 && t>marcas[i][1]) i++;
      const a=marcas[i-1], m=marcas[i];
      const fase=T.MathUtils.clamp((t-m[0])/(m[1]-m[0]),0,1);
      const passo=sm(fase,0,1), arco=Math.sin(Math.PI*fase)**2;
      alvoPe.set(lerp(a[2],m[2],passo),alturaPe+m[5]*arco,lerp(a[3],m[3],passo));
      giroPe.setFromAxisAngle(yUp,lerpAng(a[4],m[4],passo));
      giroPe.multiply(giroCanela.setFromAxisAngle(eixoX,.16*Math.sin(2*Math.PI*fase)*arco));
      coxa.getWorldPosition(quadril);
      const r2=(quadril.x-alvoPe.x)**2+(quadril.z-alvoPe.z)**2;
      return quadril.y-alvoPe.y-Math.sqrt(Math.max(0,comprimento*comprimento-r2));
    }
    function aplicar() {
      resolver(alvoPe,1,lado==="D" ? -.08 : .08,0,1);
      pe.quaternion.copy(canela.getWorldQuaternion(giroCanela).invert()).multiply(giroPe);
    }
    return { preparar, aplicar };
  }
  const passoD=apoioTeo("D",[
    [0,0,-1.536,-2.115,Math.PI],
    [4.17,4.43,-1.162,-1.813,1.27,.072],
    [4.63,4.90,-.647,-.897,.81,.099],
    [5.30,5.53,-.784,-.831,-.24,.06],
    [5.8,6.06,-1.175,-.05,-.53,.091],
  ]);
  const passoE=apoioTeo("E",[
    [0,0,-1.706,-2.172,Math.PI],
    [4.43,4.63,-.85,-1.585,1.08,.101],
    [4.90,5.09,-.59,-1.135,1.31,.059],
    [5.53,5.80,-.711,-.338,-.29,.107],
  ]);
  const rumoSaida=Math.atan2(SAIDA.x-PEGA.x,SAIDA.z-PEGA.z);
  function assentarTeo(t) {
    // Sair pelo vão lateral entre os montantes do banco. A seguir o quadril
    // contorna a mesa, deixando o espaço da maleta livre durante o giro.
    const banco = 1-sm(t,4.46,4.75);
    const mesa = sm(t,4.72,5.02)*(1-sm(t,5.53,5.85));
    const recuo = sm(t,5.22,5.49)*(1-sm(t,5.57,5.78));
    const contornar = sm(t,4.32,4.5)*(1-sm(t,4.52,4.75));
    fantasmaTeo.position.x += .155*sm(t,4.23,4.48)*banco + .125*contornar - .043*mesa - .128*recuo;
    fantasmaTeo.position.z += .123*mesa + .09*recuo - (.097+.09*sm(t,4.19,4.46))*banco;
    // A curva gravada muda de ramo já no meio da rotação. Antecipar a
    // rotação do corpo sem alterar a orientação usada no pêndulo da alça.
    if (t<T_LEVANTA) fantasmaTeo.rotation.y=lerpAng(Math.PI,DIR_TEO,sm(t,T_LEVANTA-.05,T_LEVANTA+.3));
    if (t>T_SAI-.1 && t<T_SAI) fantasmaTeo.rotation.y=lerpAng(YAW_PEGA,rumoSaida,sm(t,T_SAI-.1,T_SAI+.55));
    const flexao = .052*sm(t,4.79,5.06)*(1-sm(t,5.32,5.57));
    const abaixar = Math.max(flexao,passoD.preparar(t),passoE.preparar(t));
    teo.bones.pelvis.position.y -= abaixar/teo.mesh.scale.x;
    passoD.aplicar();
    passoE.aplicar();
  }

  // Primeiro se vira para a alça, depois transfere peso. O caminho original
  // da caixa já foi resolvido. Só o corpo segue a carga, inclusive ao rebobinar.
  function encontroTeo(t) {
    const b = teo.bones;
    assentarTeo(t);
    const levantar = sm(t,4.1,4.31) * (1-sm(t,4.34,4.66));
    const alcance = sm(t,4.64,5.12) * (1-sm(t,5.27,5.62));
    const vigiar = sm(t,4.25,4.9) * (1-sm(t,5.26,5.58));
    const virar = sm(t,5.24,5.54) * (1-sm(t,5.55,5.91));
    b.torso.rotation.x += .2*levantar + .31*alcance;
    b.peito.rotation.y -= .19*alcance + .18*virar;
    b.peito.rotation.z += .09*alcance - .066*virar;
    b.cabeca.rotation.x += -.13*levantar + .493*vigiar - .055*virar;
    b.cabeca.rotation.y -= .67*levantar - .49*vigiar + .55*virar;
    b.cabeca.rotation.z = -.06*alcance;
    b.bracoD.rotation.x -= .17*alcance;
    const soltar = sm(t,4.15,4.42);
    if (t<4.61) {
      const apoio = 1-sm(t,4.41,4.61);
      pulso.set(-.115-.014*soltar,1.025-.093*soltar,.196-.046*soltar);
      direitaTeo(fantasmaTeo.localToWorld(pulso),apoio,-.46,-.7,-.65);
      pulso.set(.129+.032*soltar,1.03-.082*soltar,.198-.128*soltar);
      esquerdaTeo(fantasmaTeo.localToWorld(pulso),apoio,.62,-.75,-.62);
    }
    const antecipar = sm(t,4.415,4.79);
    if (antecipar <= 0) { fecharTeo(0,maleta); return; }
    const descer = 1-sm(t,4.91,T_PEGA);
    contato.copy(ALCA).applyQuaternion(maleta.quaternion).add(maleta.position);
    punhoNaAlca(teo,maleta,contato,pulso);
    pulso.x -= .218*descer + .34*(1-sm(t,4.66,4.98));
    pulso.y += .195*descer;
    pulso.z += .035*descer;
    // Guia lateral no espaço da alça. O cotovelo passa por fora da tampa
    // e o punho permanece em linha com o antebraço mesmo com a caixa em pé.
    const guiar = sm(t,4.77,5.09)*(1-sm(t,5.61,5.82));
    alvo.set(-.33,-.075,.365).applyQuaternion(maleta.quaternion).add(maleta.position);
    b.peito.worldToLocal(scene.localToWorld(alvo)).sub(b.bracoE.position).normalize();
    esquerdaTeo(scene.localToWorld(pulso),antecipar,lerp(.66,alvo.x,guiar),
      lerp(-.65,alvo.y,guiar),lerp(-.77,alvo.z,guiar));
    fecharTeo(sm(t,4.97,T_PEGA),maleta);
  }

  function pose(time, original = false, corrigido = false) {
    const chave = time.toFixed(4) + (original ? "o" : corrigido ? "k" : "c");
    if (chave === ultimo) return;
    ultimo = chave;
    posarRafael(time);
    partidaRafael(time,original || corrigido);
    maleta.position.copy(naMesa); maleta.quaternion.copy(qMesa);

    fecharMao(0, maleta);
    if (original) {
      // Original: Rafael sai de mãos vazias; quem pega a maleta é o Téo.
      tempoTeo = time;
      fantasmaTeo.visible = mostrar && time > 4.1;
      if (time <= 4.1) return;
      posarTeo(time);
      if (time > T_PEGA) {
        guiarMao(teo, time, [4.92, T_PEGA], caminhoTeo);
        pendurar(teo, simTeo, betaTeo(time), time);
      }
      encontroTeo(time);
      return;
    }
    if (corrigido) return; // a maleta não sai da mesa

    // Antes do contato, a mão passa pela frente da borda e desce até a pega.
    if (time <= R_ERGUE[0]) {
      const preparar = sm(time,.23,.81), descer = sm(time, R_ALCANCA[0], R_ALCANCA[1]);
      const orientar = sm(time,.60,.915), fechar = sm(time,1.15,R_ERGUE[0]);
      // Encaixar pela frente. Primeiro alinhar o polegar por baixo, depois
      // envolver o couro com os outros dedos, antes de aplicar a carga.
      punhoNaAlca(rig,maleta,alcaMundo,pulso);
      pulso.x -= (.042 + .061*preparar)*(1-sm(time,.72,.985));
      pulso.y += .147*(1-sm(time,.72,.995)) - .251*(1-preparar);
      pulso.z += .143*(1-descer);
      alinharPunho(time);
      fecharMao(fechar,maleta,null,orientar);
      return;
    }
    // A montagem leva a maleta; a mão vazia do fragmento é independente.
    guiarMao(rig, time, R_ALCANCA, caminhoRafael);
    pendurar(rig, simRafael, betaRafael(time), time);
    // A carga já está resolvida. O cotovelo abre para dar passagem à alça.
    const abrir = sm(time,1.53,1.68)*(1-sm(time,1.76,1.97));
    if (abrir>0) {
      rig.bones.maoE.getWorldPosition(pulso);
      livreRafael(pulso,1,.66+.34*abrir,-.58-.25*abrir,-.70+.82*abrir);
      fecharMao(1,maleta);
    }
  }

  // Só o fragmento original mostra o fantasma; pose(t, false) não mexe nele.
  function mostrarFantasma(v) {
    mostrar = !!v;
    fantasmaTeo.visible = mostrar && tempoTeo > 4.1;
  }

  pose(0);
  return {
    actor, chair, maleta, coat: maleta, receipt: recibo, pose, ready: rig.ready, naMesa, qMesa,
    fantasmaTeo, focosTeo: [teo.bones.cabeca, teo.bones.peito, teo.bones.pelvis], mostrarFantasma, duracao: DURACAO, DURACAO,
  };
}
