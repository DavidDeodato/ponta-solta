import { Quaternion, Vector3 } from "../../demo/assets/three.module.min.js";
import { criarPasso } from "../giro-xr.js";
import { limitarRua } from "./porta-rua.js";

// Raios já incluem folga para o corpo. A última cadeira desliza na gravação.
const mobilia = [
  [-3.48,-2.64,.81],[-1.63,-2.76,.81],[-3.57,.40,.81],[3.90,-.72,.81],[.075,-1.70,.81],
  [-3.5,-1.84,.46],[-1.62,-1.85,.46],[-4.28,.50,.46],[-3.46,1.25,.46],
  [3.34,.05,.46],[4.54,-.49,.46],[0,-.55,.48],
];

// Cada contato guarda uma normal unitária no piso e a distância livre.
// O buffer é reutilizado entre passos, inclusive nos cantos de dois móveis.
const contatos = new Float64Array(3 * (mobilia.length + 12));

export function moverNoCafe(x, z, dx, dz, destino, cadeiraZ = -.55, portaRua = null) {
  // Subpassos impedem atravessar móveis em quadros espaçados.
  const distancia = Math.hypot(dx, dz);
  if (!Number.isFinite(distancia) || !distancia) {
    destino.x = x; destino.z = z; return;
  }
  const n = Math.ceil(distancia / .025);
  const passo = distancia / n, ux = dx / n, uz = dz / n;
  let vx, vz, total;
  function limitar(nx, nz, folga) {
    if (folga >= passo) return;
    // A inclinação física pode pôr os olhos sobre o móvel. Bloqueie só a
    // entrada mais profunda, sem empurrar a câmera para fora do corpo.
    folga = Math.max(0, folga);
    if (vx * nx + vz * nz < -folga) {
      // Deslize pela tangente. Em uma quina, recorte o trecho permitido
      // pelos contatos anteriores para não entrar no móvel vizinho.
      let t = -nz * ux + nx * uz;
      for (let k = 0; k < total; k += 3) {
        const a = contatos[k], b = contatos[k + 1];
        const tangente = nx * b - nz * a;
        if (Math.abs(tangente) < 1e-9) continue;
        const limite = ((nx * a + nz * b) * folga - contatos[k + 2]) / tangente;
        t = tangente > 0 ? Math.max(t, limite) : Math.min(t, limite);
      }
      vx = -nx * folga - nz * t;
      vz = -nz * folga + nx * t;
    }
    contatos[total++] = nx;
    contatos[total++] = nz;
    contatos[total++] = folga;
  }
  for (let i = 0; i < n; i++) {
    total = 0; vx = ux; vz = uz;
    limitar(0, 1, z + 3.48);
    if (portaRua) limitarRua(x, z, portaRua.angulo, limitar);
    else {
      limitar(1, 0, x + 5.5); limitar(-1, 0, 5.56 - x);
      limitar(0, -1, 5.72 - z);
    }
    // Tampo do balcão e do caixa em padaria.js com a margem do jogador.
    const esquerda = -.14 - x, direita = x - 4.82, frente = z + 2.59;
    if (frente >= Math.max(esquerda, direita)) limitar(0, 1, frente);
    else if (esquerda > direita) limitar(-1, 0, esquerda);
    else limitar(1, 0, direita);
    let sobreposto = -1;
    for (let j = 0; j < mobilia.length; j++) {
      const [cx, centro, raio] = mobilia[j];
      const cz = j === mobilia.length - 1 ? cadeiraZ : centro;
      const ox = x - cx, oz = z - cz;
      const quadrado = ox * ox + oz * oz;
      if (quadrado >= (raio + passo) ** 2 || quadrado < 1e-12) continue;
      const d = Math.sqrt(quadrado);
      const nx = ox / d, nz = oz / d;
      if (d < raio - 1e-6) {
        // Ao inclinar-se entre o tampo e a cadeira, as duas normais podem
        // apontar em sentidos quase opostos. Use a tangente do tampo para
        // permitir o recuo lateral para qualquer lado dessa faixa já ocupada.
        if (sobreposto >= 0 && nx * contatos[sobreposto] + nz * contatos[sobreposto + 1] < -.98) {
          limitar(-contatos[sobreposto], -contatos[sobreposto + 1], 0);
          continue;
        }
        sobreposto = total;
      }
      limitar(nx, nz, d - raio);
    }
    x += vx;
    z += vz;
  }
  destino.x = x;
  destino.z = z;
}

export function criarCaminhadaCafe(rig, camera, canvas, cadeira, portaRua) {
  const passo = criarPasso(1.25);
  const olhar = new Quaternion(), posicao = new Vector3(), destino = new Vector3();
  function andar(sessao, dt) {
    const delta = passo.ler(sessao, olhar, dt);
    if (!delta) return;
    moverNoCafe(posicao.x, posicao.z, delta.x, delta.z, destino, cadeira?.position.z, portaRua);
    rig.position.x += destino.x - posicao.x;
    rig.position.z += destino.z - posicao.z;
    canvas.dataset.posicaoX = destino.x.toFixed(3);
    canvas.dataset.posicaoZ = destino.z.toFixed(3);
  }
  return {
    xr(sessao, pose, cabeca, dt) {
      if (!pose || !sessao) return;
      posicao.copy(cabeca).add(rig.position);
      olhar.copy(pose.transform.orientation).premultiply(rig.quaternion);
      andar(sessao, dt);
    },
    pc(dt) {
      camera.getWorldPosition(posicao);
      camera.getWorldQuaternion(olhar);
      andar(null, dt);
    },
    limpar: passo.limpar,
    encerrar: passo.encerrar,
  };
}
