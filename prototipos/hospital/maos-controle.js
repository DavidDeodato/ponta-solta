import * as T from "../../demo/assets/three.module.min.js";
import { animarMaoLivre, criarMao } from "../maos/mao-xr.js";
import { encaixeDoCelular } from "./pegada-celular.js";

// O gripSpace fica no cabo do controle. A origem da malha é o pulso.
const deslocamentoPulso = new T.Vector3(0, -.006, .069);

export async function carregarMaosControle() {
  return Promise.all(["left", "right"].map(async lado => {
    const mao = await criarMao(lado);
    const pulso = new T.Vector3(), orientacao = new T.Quaternion();
    const celular = encaixeDoCelular(lado);
    const maoLivre = animarMaoLivre(mao, lado);
    mao.grupo.visible = false;
    return {
      lado, grupo: mao.grupo, celular,
      pulsoNoMundo(destino) { return mao.pulso.getWorldPosition(destino); },
      atualizar(transform, pressao, dt, pontaLocal, comCelular) {
        orientacao.copy(transform.orientation);
        pulso.copy(deslocamentoPulso).applyQuaternion(orientacao).add(transform.position);
        if (comCelular) {
          mao.posicionar(pulso, orientacao);
          mao.pose(celular.pose, 16);
          mao.atualizar(dt);
        } else {
          maoLivre(pulso, orientacao, pressao, dt);
        }
        mao.junta("index-finger-tip", pontaLocal);
        mao.grupo.parent.worldToLocal(pontaLocal);
      }
    };
  }));
}
