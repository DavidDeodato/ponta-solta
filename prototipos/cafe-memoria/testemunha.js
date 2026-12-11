// Rafael e a maleta (versão VR). A Central monta a cena com ele levando a maleta;
// no fragmento original ela fica na mesa — e quem a leva, por engano, é o próprio Téo
// (fantasma ciano, só visível no original, a partir de ~4.2 s).
import * as T from "../../demo/assets/three.module.min.js";
import { criarMaleta, criarComprovante } from "./pecas-cafe.js";
import { criarPersonagemAnimado } from "./personagens-animados.js";
import { cadeiraDoSalao } from "./padaria.js";

export const DURACAO = 6.0;
const sm = (t, a, b) => T.MathUtils.smoothstep(t, a, b);
const lerp = T.MathUtils.lerp;
function lerpAng(a, b, u) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
  return a + d * u;
}

// Trajeto do fantasma do Téo: banquinho da mesa 7 → ao lado da mesa 4 → saída (+z).
const BANCO7 = new T.Vector3(-1.62, 0, -1.85);
const PEGA = new T.Vector3(-.47, 0, -.96);
const SAIDA = new T.Vector3(-.95, 0, .3);   // contorna a cadeira do Rafael (x∈[-.3,.3])
const T_LEVANTA = 4.3, T_CHEGA = 5.0, T_PEGA = 5.2, T_SAI = 5.38;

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
  const alcaLocal = new T.Vector3(0, .03, .215);   // topo da alça
  const alcaMundo = new T.Vector3().copy(alcaLocal).applyQuaternion(qMesa).add(naMesa);
  const palm = new T.Vector3(), carregada = new T.Vector3();
  const qCarrega = new T.Quaternion(), qTmp = new T.Quaternion(), eTmp = new T.Euler();
  const qPendura = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0));
  let ultimo = "", mostrar = true, ultimoArgs = [0, false, false];

  // Pendura a maleta pela alça na mão indicada do rig (frente da maleta para cima).
  function pendurar(r, lado, yaw, peso) {
    r.pontoMao(lado, palm);
    qCarrega.setFromEuler(eTmp.set(0, yaw + Math.PI / 2, 0)).multiply(qPendura);
    carregada.copy(alcaLocal).applyQuaternion(qCarrega).negate().add(palm);
    carregada.y = Math.max(carregada.y, .02);
    maleta.position.lerpVectors(naMesa, carregada, peso);
    maleta.quaternion.slerpQuaternions(qMesa, qCarrega, peso);
  }

  // Rafael: 0–4 s trajetória gravada; depois continua andando, curvando para +z.
  function posarRafael(time) {
    const m = rig.posarInvestigacao(time);
    let x = m.x, z = focusZ + m.z, yaw = m.yaw;
    if (time > 4) {
      const fim = rig.posarInvestigacao(4);
      x = fim.x; z = focusZ + fim.z; yaw = fim.yaw;
      const yaw0 = yaw, yaw1 = Math.PI * 2 - .28;
      let dist = 0;
      const passo = .02;
      for (let s = 4; s < time - 1e-6; s += passo) {
        const h = Math.min(passo, time - s), u = s + h / 2;
        const v = 1.25 * sm(u, 4.0, 4.35);
        yaw = lerpAng(yaw0, yaw1, sm(u, 4.1, 5.0));
        x += Math.sin(yaw) * v * h; z += Math.cos(yaw) * v * h; dist += v * h;
      }
      rig.posarCaminhando(dist + .3, sm(time, 4.0, 4.3), time);
    }
    actor.position.set(x, 0, z);
    actor.rotation.y = yaw;
    chair.position.z = focusZ + m.chair;
    actor.updateMatrixWorld(true);
    return { x, z, yaw };
  }

  // Fantasma: sentado → anda até a mesa 4 → pega pela alça → sai para +z.
  function posarTeo(time) {
    let x, z, yaw;
    if (time < T_LEVANTA) {
      teo.posarSentado(time, "leitura");
      x = BANCO7.x; z = BANCO7.z; yaw = Math.PI;
    } else if (time < T_SAI) {
      const u = sm(time, T_LEVANTA, T_CHEGA);
      x = lerp(BANCO7.x, PEGA.x, u); z = lerp(BANCO7.z, PEGA.z, u);
      const dir = Math.atan2(PEGA.x - BANCO7.x, PEGA.z - BANCO7.z);
      const paraMaleta = Math.atan2(alcaMundo.x - PEGA.x, alcaMundo.z - PEGA.z);
      yaw = lerpAng(lerpAng(Math.PI, dir, sm(time, T_LEVANTA - .05, T_LEVANTA + .2)), paraMaleta, sm(time, 4.8, 5.05));
      const d = Math.hypot(PEGA.x - BANCO7.x, PEGA.z - BANCO7.z) * u;
      teo.posarCaminhando(d, 1 - sm(time, 4.85, 5.05), time);
    } else {
      const u = sm(time, T_SAI, 6.4);
      x = lerp(PEGA.x, SAIDA.x, u); z = lerp(PEGA.z, SAIDA.z, u);
      const paraMaleta = Math.atan2(alcaMundo.x - PEGA.x, alcaMundo.z - PEGA.z);
      const dir = Math.atan2(SAIDA.x - PEGA.x, SAIDA.z - PEGA.z);
      yaw = lerpAng(paraMaleta, dir, sm(time, T_SAI - .1, T_SAI + .3));
      const d = Math.hypot(SAIDA.x - PEGA.x, SAIDA.z - PEGA.z) * u;
      teo.posarCaminhando(d, sm(time, T_SAI, T_SAI + .2), time);
    }
    fantasmaTeo.position.set(x, 0, z);
    fantasmaTeo.rotation.y = yaw;
    fantasmaTeo.updateMatrixWorld(true);
    return yaw;
  }

  function pose(time, original = false, corrigido = false) {
    ultimoArgs = [time, original, corrigido];
    const comTeo = original && mostrar && time > 4.1;
    const chave = time.toFixed(4) + (original ? "o" : corrigido ? "k" : "c") + (comTeo ? "t" : "");
    if (chave === ultimo) return;
    ultimo = chave;
    const r = posarRafael(time);
    maleta.position.copy(naMesa); maleta.quaternion.copy(qMesa);
    fantasmaTeo.visible = comTeo;

    if (original) {
      if (!comTeo) return;
      // Original: quem pega a maleta é o Téo.
      const yaw = posarTeo(time);
      const alcanca = sm(time, 4.92, T_PEGA), levanta = sm(time, T_PEGA, T_PEGA + .25);
      const soltaIK = sm(time, T_PEGA + .2, T_SAI + .25);
      if (alcanca > 0 && soltaIK < 1) teo.segurar("esquerda", scene.localToWorld(alcaMundo.clone()), alcanca * (1 - soltaIK));
      if (levanta > 0) pendurar(teo, "esquerda", yaw, levanta);
      return;
    }
    if (corrigido) return; // a maleta não sai da mesa

    // Montagem da Central: Rafael estica a mão, pega pela alça e leva.
    const alcanca = sm(time, .85, 1.35);
    const levanta = sm(time, 1.35, 1.75);
    const soltaIK = sm(time, 1.75, 2.1);
    if (alcanca > 0 && soltaIK < 1) rig.segurar("esquerda", scene.localToWorld(alcaMundo.clone()), alcanca * (1 - soltaIK));
    if (levanta > 0) pendurar(rig, "esquerda", r.yaw, levanta);
  }

  function mostrarFantasma(v) {
    mostrar = !!v;
    ultimo = "";
    pose(...ultimoArgs);
  }

  pose(0);
  return {
    actor, chair, maleta, coat: maleta, receipt: recibo, pose, ready: rig.ready, naMesa, qMesa,
    fantasmaTeo, mostrarFantasma, duracao: DURACAO, DURACAO,
  };
}
