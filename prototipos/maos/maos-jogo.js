import * as T from "../../demo/assets/three.module.min.js";
import { criarMao, POSES } from "./mao-xr.js";
import { criarPegador } from "./pegada.js";

/*
  Adaptador para trocar a luva antiga (cafe-memoria/luva-xr.js) pelas mãos novas no jogo.

  const maos = await criarMaosDoJogador(rig);          // rig = grupo do jogador (o mesmo da luva)
  // a cada quadro XR, para cada inputSource com handedness:
  const m = maos[source.handedness];
  m.atualizar(frame, source, refSpace, dt);            // hand-tracking ou controle
  m.pontas.indicador / m.pontas.polegar               // Vector3 de mundo (pinça, toque em tela)
  m.pulso.position / m.pulso.quaternion               // pose de mundo do pulso (para pegar objetos)
  m.apertando                                          // pinça (mãos) ou gatilho/grip (controle)
  m.segurar(objeto, "lendo") / m.soltar()              // mão encaixa na pegada do objeto
  // enquanto segura, o OBJETO vai para a mão real e a mão visual fica na pose da pegada.

  `points` (25 Vector3, mesma ordem de `joints` da luva antiga) continua disponível em m.points,
  então o código de pinça/toque que já existe pode ser mantido.
*/

export async function criarMaosDoJogador(rig, opcoes = {}) {
  const lados = {};
  for (const lado of ["left", "right"]) {
    const mao = await criarMao(lado, opcoes);
    mao.grupo.visible = false;
    rig.add(mao.grupo);
    const peg = criarPegador(mao);
    const points = mao.juntas.map(() => new T.Vector3());
    const real = { p: new T.Vector3(), q: new T.Quaternion() }; // pulso rastreado (antes do encaixe)
    const _m = new T.Matrix4(), _q = new T.Quaternion(), _p = new T.Vector3();
    // pulso em relação ao gripSpace do controle (mesmo ponto que a luva antiga usava)
    const OFFSET_CONTROLE = new T.Vector3(0, -.006, .069);
    let apertando = false;

    function atualizar(frame, source, space, dt = 1 / 72) {
      mao.grupo.visible = false;
      if (!source) return false;
      rig.updateWorldMatrix(true, false);
      if (source.hand) {
        // pinça com histerese (mesmos limiares do hospital)
        const a = frame.getJointPose(source.hand.get("thumb-tip"), space);
        const b = frame.getJointPose(source.hand.get("index-finger-tip"), space);
        if (!a || !b) return false;
        const d = Math.hypot(a.transform.position.x - b.transform.position.x, a.transform.position.y - b.transform.position.y, a.transform.position.z - b.transform.position.z);
        apertando = d < (apertando ? .041 : .025);
        if (peg.objeto) {
          // segue só o pulso; dedos ficam na pose da pegada
          const w = frame.getJointPose(source.hand.get("wrist"), space);
          if (!w) return false;
          lerPose(w.transform, real);
        } else {
          // a mão é filha do rig: coordenadas do refSpace já são locais do rig
          if (!mao.seguirXR(frame, source.hand, space)) return false;
          real.p.copy(mao.pulso.position).applyMatrix4(rig.matrixWorld);
          real.q.copy(mao.pulso.quaternion).premultiply(rig.getWorldQuaternion(_q));
        }
      } else {
        const pose = frame.getPose(source.gripSpace || source.targetRaySpace, space);
        if (!pose) return false;
        lerPose(pose.transform, real);
        real.p.add(_p.copy(OFFSET_CONTROLE).applyQuaternion(real.q));
        const bt = source.gamepad?.buttons;
        apertando = !!(bt?.[1]?.pressed || bt?.[0]?.pressed);
        if (!peg.objeto) {
          mao.posicionar(real.p, real.q);
          mao.pose(apertando ? POSES.punho : POSES.repouso, 16);
        }
      }
      if (peg.objeto) {
        peg.objetoNaMao(real.p, real.q);
        peg.atualizar(dt);
      } else mao.atualizar(dt);
      mao.grupo.visible = true;
      mao.grupo.updateMatrixWorld(true);
      for (const [i, n] of mao.juntas.entries()) mao.junta(n, points[i]);
      return true;
    }
    function lerPose(t, alvo) {
      alvo.p.set(t.position.x, t.position.y, t.position.z);
      alvo.q.set(t.orientation.x, t.orientation.y, t.orientation.z, t.orientation.w);
      // espaço de referência -> mundo (o rig pode ter andado)
      alvo.p.applyMatrix4(rig.matrixWorld);
      alvo.q.premultiply(rig.getWorldQuaternion(_q));
    }
    // pulso em coordenadas do pai da mão (o rig): converte mundo -> rig
    const _inv = new T.Matrix4();
    const posicionarOriginal = mao.posicionar;
    mao.posicionar = (p, q) => {
      _inv.copy(rig.matrixWorld).invert();
      _m.compose(p, q, new T.Vector3(1, 1, 1)).premultiply(_inv);
      const pp = new T.Vector3(), qq = new T.Quaternion();
      _m.decompose(pp, qq, new T.Vector3());
      posicionarOriginal(pp, qq);
    };

    lados[lado] = {
      lado, mao, peg, points,
      atualizar,
      get apertando() { return apertando; },
      get pulso() { return { position: real.p, quaternion: real.q }; },
      get pontas() { return { polegar: points[mao.juntas.indexOf("thumb-tip")], indicador: points[mao.juntas.indexOf("index-finger-tip")] }; },
      segurar(objeto, nomeOuDef) {
        const def = typeof nomeOuDef === "string" ? objeto.userData.pegadas?.[nomeOuDef] : nomeOuDef;
        if (!def) throw new Error(`pegada "${nomeOuDef}" não existe em ${objeto.name}`);
        return peg.segurar(objeto, def, objeto.userData.formas);
      },
      soltar() { peg.soltar(); },
      get segurando() { return peg.objeto; },
    };
  }
  return lados;
}
