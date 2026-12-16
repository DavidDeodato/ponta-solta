import { Vector3 } from "../demo/assets/three.module.min.js";

function controleDaSessao(sessao, lado) {
  if (sessao?.visibilityState !== "visible") return null;
  for (const fonte of sessao.inputSources) {
    if (fonte.handedness === lado && !fonte.hand && fonte.gamepad?.mapping === "xr-standard"
      && fonte.gamepad.axes.length >= 4) return fonte;
  }
  return null;
}

// O deslocamento usa o olhar no mundo, nunca a inclinação do controle.
// Mantém o mesmo sentido de WASD e do analógico nas duas cenas.
export function criarPasso(velocidade) {
  const teclas = new Set();
  const frente = new Vector3(), passo = new Vector3();
  function pressionar(e) {
    if (!e.altKey && !e.ctrlKey && !e.metaKey && !e.target?.isContentEditable &&
      !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) && /^Key[WASD]$/.test(e.code)) teclas.add(e.code);
  }
  function soltar(e) { teclas.delete(e.code); }
  function limpar() { teclas.clear(); }
  window.addEventListener("keydown", pressionar);
  window.addEventListener("keyup", soltar);
  window.addEventListener("blur", limpar);

  function ler(sessao, olhar, dt) {
    let lado, avanco;
    if (sessao) {
      const eixos = controleDaSessao(sessao, "left")?.gamepad.axes;
      if (!eixos) return null;
      lado = eixos[2];
      avanco = -eixos[3];
    } else {
      lado = Number(teclas.has("KeyD")) - Number(teclas.has("KeyA"));
      avanco = Number(teclas.has("KeyW")) - Number(teclas.has("KeyS"));
    }
    const modulo = Math.hypot(lado, avanco);
    if (!Number.isFinite(modulo) || modulo <= .18 || !(dt > 0)) return null;
    frente.set(0, 0, -1).applyQuaternion(olhar);
    // Ao olhar para os pés o vetor frontal fica vertical. O eixo entre os
    // olhos continua horizontal e fornece o rumo sem perder o comando.
    // Além da vertical, projetar o olhar no chão inverteria o analógico.
    const acima = 1 - 2 * (olhar.x ** 2 + olhar.z ** 2);
    if (frente.x ** 2 + frente.z ** 2 < .01 || (sessao && acima < 0)) {
      frente.set(1, 0, 0).applyQuaternion(olhar);
      frente.set(frente.z, 0, -frente.x);
    }
    frente.y = 0;
    frente.normalize();
    const fator = velocidade * Math.min(dt, .075) * (Math.min(1, modulo) - .18) / (.82 * modulo);
    return passo.set(frente.x * avanco - frente.z * lado, 0,
      frente.z * avanco + frente.x * lado).multiplyScalar(fator);
  }
  function encerrar() {
    limpar();
    window.removeEventListener("keydown", pressionar);
    window.removeEventListener("keyup", soltar);
    window.removeEventListener("blur", limpar);
  }
  return { ler, limpar, encerrar };
}

export function criarGiroXR(rig) {
  const antes = new Vector3();
  const depois = new Vector3();
  let armado = false, anterior = null;

  function reset() {
    armado = false;
    anterior = null;
  }

  function atualizar(frame, transform, permitido) {
    const controle = permitido && transform && controleDaSessao(frame?.session, "right");
    if (!controle) {
      reset();
      return;
    }
    if (controle !== anterior) armado = false;
    anterior = controle;
    const eixos = controle.gamepad.axes;
    const x = eixos[2], y = eixos[3];
    if (Math.hypot(x, y) < .32) {
      armado = true;
    } else if (armado && Math.abs(x) >= .72 && Math.abs(x) > Math.abs(y)) {
      armado = false;
      // Compensa a distância entre a cabeça e a origem física do headset.
      antes.copy(transform.position).applyQuaternion(rig.quaternion);
      rig.rotation.y -= Math.sign(x) * Math.PI / 6;
      depois.copy(transform.position).applyQuaternion(rig.quaternion);
      rig.position.add(antes.sub(depois));
    }
  }

  return { atualizar, reset };
}
