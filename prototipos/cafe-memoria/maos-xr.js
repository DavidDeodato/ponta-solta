import * as T from "../../demo/assets/three.module.min.js";
import { createGlove, indexTip, joints, poses } from "./luva-xr.js";

const sides = ["left", "right"];

// Luvas dos controles. Pegar/arremessar objetos fica em fisica.js, que lê estados()
// e marca hand.ocupada enquanto segura algo. `cup`/`table` ficaram sem uso (API antiga).
export function createHandInteraction(rig, _cup, _table, canvas) {
  const hands = sides.map(side => ({
    side,
    glove: createGlove(rig, side),
    points: joints.map(() => new T.Vector3()),
    midpoint: new T.Vector3(),
    tip: new T.Vector3(),
    quat: new T.Quaternion(),
    closed: false,
    ocupada: false,
    source: null,
    frameReady: false,
    lastSeen: -Infinity,
  }));
  const rotacao = new T.Quaternion();

  function read(hand, source, frame, space) {
    const pose = frame.getPose(source.gripSpace ?? source.targetRaySpace, space);
    if (!pose) return false;
    rotacao.copy(pose.transform.orientation);
    hand.quat.copy(rig.quaternion).multiply(rotacao);
    hand.midpoint.set(0,-.02,-.065).applyQuaternion(rotacao).add(pose.transform.position).applyQuaternion(rig.quaternion).add(rig.position);
    const grip = source.gamepad?.buttons[1];
    hand.closed = !!(grip?.pressed || grip?.value > (hand.closed ? .25 : .48));
    hand.glove.fromController(pose.transform, hand.closed ? poses.grab : poses.relaxed, hand.points);
    return true;
  }

  function update(frame, space) {
    let visible = 0;
    const now = performance.now();
    const sources = Array.from(frame.session.inputSources);
    for (const [i, hand] of hands.entries()) {
      const source = sources.find(input => input.handedness === sides[i] && !input.hand && input.gamepad);
      if (source !== hand.source) {
        hand.source = source;
        hand.closed = hand.frameReady = false;
        hand.lastSeen = -Infinity;
      }
      hand.frameReady = Boolean(source && frame.session.visibilityState === "visible" && read(hand, source, frame, space));
      hand.glove.group.visible = hand.frameReady;
      if (!hand.frameReady) {
        if (now - hand.lastSeen > 180) hand.closed = false;
        continue;
      }
      hand.lastSeen = now;
      visible++;
      hand.glove.draw(hand.points);
      hand.tip.copy(hand.points[indexTip]).applyQuaternion(rig.quaternion).add(rig.position);
    }
    canvas.dataset.maos = visible;
    canvas.dataset.maosRastreadas = 0;
  }

  return {
    update,
    // Estado das duas mãos: midpoint/tip/quat em coordenadas do mundo.
    estados() { return hands; },
    seguraXicara() { return false; },
    pontasLivres() {
      return hands.filter(hand => hand.frameReady && !hand.closed && !hand.ocupada).map(hand => hand.tip);
    },
    reset() {
      for (const hand of hands) {
        hand.glove.group.visible = hand.closed = hand.frameReady = false;
        hand.source = null;
        hand.lastSeen = -Infinity;
      }
      canvas.dataset.maos = 0;
      canvas.dataset.maosRastreadas = 0;
    },
  };
}
