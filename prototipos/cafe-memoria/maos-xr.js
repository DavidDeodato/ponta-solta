import * as T from "../../demo/assets/three.module.min.js";
import { createGlove, indexTip, joints, poses } from "./luva-xr.js";
import { criarMao, POSES } from "../maos/mao-xr.js";
import { criarPegador } from "../maos/pegada.js";

const sides = ["left", "right"];
// O gripSpace fica no cabo do controle; a origem da malha é o pulso (mesmo ajuste do hospital).
const PULSO_NO_GRIP = new T.Vector3(0, -.006, .069);

// Mãos dos controles. Usa a mão anatômica do lab (maos/mao-xr.js); a luva antiga só
// aparece enquanto a malha carrega ou se ela falhar. Pegar/arremessar fica em fisica.js,
// que lê estados() e marca hand.ocupada. Objetos com pegada do lab (caderno, lupa) usam
// hand.segurarObjeto(obj, def) / hand.soltarObjeto(): a mão encaixa e o objeto segue o pulso.
export function createHandInteraction(rig, _cup, _table, canvas) {
  const hands = sides.map(side => ({
    side,
    glove: createGlove(rig, side),
    modelo: null,
    points: joints.map(() => new T.Vector3()),
    midpoint: new T.Vector3(),
    tip: new T.Vector3(),
    quat: new T.Quaternion(),
    pulso: new T.Vector3(),
    pulsoQ: new T.Quaternion(),
    palma: new T.Vector3(),       // origem do gripSpace (centro da palma), mundo
    mira: new T.Quaternion(),     // targetRaySpace: -Z = para onde o controle aponta, mundo
    alinhar: null,                // fn(hand, obj): pose do objeto na mão vinda do CONTROLE (não do lab)
    closed: false,
    ocupada: false,
    source: null,
    frameReady: false,
    lastSeen: -Infinity,
    segurarObjeto(obj, def, alinhar = null) {
      this.alinhar = alinhar;
      if (!this.modelo) { this.objetoLab = obj; return; }
      if (this.modelo.peg.objeto === obj) return;
      this.modelo.peg.segurar(obj, def, obj.userData.formas);
    },
    soltarObjeto(obj) {
      if (!this.modelo) { if (!obj || this.objetoLab === obj) this.objetoLab = null; return; }
      if (obj && this.modelo.peg.objeto !== obj) return;
      this.alinhar = null;
      if (this.modelo.peg.objeto) this.modelo.peg.soltar();
    },
    objetoNaMao() { return this.modelo?.peg.objeto ?? null; },
  }));
  const rotacao = new T.Quaternion(), pulsoLocal = new T.Vector3(), v = new T.Vector3();
  let ultimo = performance.now();

  Promise.all(sides.map(lado => criarMao(lado))).then(maos => {
    maos.forEach((mao, i) => {
      const h = hands[i];
      mao.grupo.visible = false;
      rig.add(mao.grupo);
      h.modelo = { mao, peg: criarPegador(mao), pose: null };
      h.glove.group.visible = false;
    });
    canvas.dataset.modeloMaos = "lab";
  }).catch(e => { console.warn("[maos] usando luvas", e); canvas.dataset.modeloMaos = "luvas"; });

  function read(hand, source, frame, space, dt) {
    const pose = frame.getPose(source.gripSpace ?? source.targetRaySpace, space);
    if (!pose) return false;
    rotacao.copy(pose.transform.orientation);
    hand.quat.copy(rig.quaternion).multiply(rotacao);
    hand.midpoint.set(0,-.02,-.065).applyQuaternion(rotacao).add(pose.transform.position).applyQuaternion(rig.quaternion).add(rig.position);
    const grip = source.gamepad?.buttons[1];
    hand.closed = !!(grip?.pressed || grip?.value > (hand.closed ? .25 : .48));
    pulsoLocal.copy(PULSO_NO_GRIP).applyQuaternion(rotacao).add(pose.transform.position);
    hand.pulso.copy(pulsoLocal).applyQuaternion(rig.quaternion).add(rig.position);
    hand.pulsoQ.copy(hand.quat);
    hand.palma.copy(pose.transform.position).applyQuaternion(rig.quaternion).add(rig.position);
    const raio = source.targetRaySpace && frame.getPose(source.targetRaySpace, space);
    if (raio) hand.mira.copy(rig.quaternion).multiply(rotacao.clone().copy(raio.transform.orientation));
    else hand.mira.copy(hand.quat);
    const m = hand.modelo;
    if (m) {
      m.mao.grupo.visible = true;
      if (m.peg.objeto) {
        // A pose do objeto vem do controle (frente = para onde ele aponta; caderno = virado
        // para você). A mão visual se encaixa no objeto com os dedos da pegada do lab.
        if (hand.alinhar) hand.alinhar(hand, m.peg.objeto);
        else m.peg.objetoNaMao(hand.pulso, hand.pulsoQ);
        m.peg.objeto.updateMatrixWorld(true);
        m.peg.atualizar(dt);
        m.pose = null;
      } else {
        m.mao.posicionar(pulsoLocal, rotacao);
        const alvo = hand.closed ? POSES.punho : POSES.repouso;
        if (m.pose !== alvo) { m.pose = alvo; m.mao.pose(alvo, 16); }
        m.mao.atualizar(dt);
      }
      m.mao.grupo.updateMatrixWorld(true);
      m.mao.junta("index-finger-tip", hand.tip);
    } else {
      hand.glove.fromController(pose.transform, hand.closed ? poses.grab : poses.relaxed, hand.points);
    }
    return true;
  }

  function update(frame, space) {
    let visible = 0;
    const now = performance.now(), dt = Math.min(.05, (now - ultimo) / 1000); ultimo = now;
    const sources = Array.from(frame.session.inputSources);
    for (const [i, hand] of hands.entries()) {
      const source = sources.find(input => input.handedness === sides[i] && !input.hand && input.gamepad);
      if (source !== hand.source) {
        hand.source = source;
        hand.closed = hand.frameReady = false;
        hand.lastSeen = -Infinity;
      }
      hand.frameReady = Boolean(source && frame.session.visibilityState === "visible" && read(hand, source, frame, space, dt));
      if (hand.modelo) { if (!hand.frameReady) hand.modelo.mao.grupo.visible = false; }
      else hand.glove.group.visible = hand.frameReady;
      if (!hand.frameReady) {
        if (now - hand.lastSeen > 180) hand.closed = false;
        continue;
      }
      hand.lastSeen = now;
      visible++;
      if (!hand.modelo) {
        hand.glove.draw(hand.points);
        hand.tip.copy(hand.points[indexTip]).applyQuaternion(rig.quaternion).add(rig.position);
      }
    }
    canvas.dataset.maos = visible;
    canvas.dataset.maosRastreadas = 0;
  }

  return {
    update,
    // Estado das duas mãos: midpoint/tip/quat/pulso em coordenadas do mundo.
    estados() { return hands; },
    seguraXicara() { return false; },
    pontasLivres() {
      return hands.filter(hand => hand.frameReady && !hand.closed && !hand.ocupada).map(hand => hand.tip);
    },
    reset() {
      for (const hand of hands) {
        hand.glove.group.visible = hand.closed = hand.frameReady = false;
        if (hand.modelo) { hand.modelo.mao.grupo.visible = false; if (hand.modelo.peg.objeto) hand.modelo.peg.soltar(); }
        hand.source = null;
        hand.lastSeen = -Infinity;
      }
      canvas.dataset.maos = 0;
      canvas.dataset.maosRastreadas = 0;
    },
  };
}
