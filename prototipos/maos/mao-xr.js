import * as T from "../../demo/assets/three.module.min.js";

/*
  Mão do Téo com esqueleto no padrão WebXR Hand (25 juntas, mesmos nomes do hand-tracking).
  Malha gerada por ferramentas/gerar_mao.py -> mao-direita.json (a esquerda é espelhada aqui).

  Convenção de cada osso (igual ao WebXR): -Z aponta ao longo do osso (para a ponta),
  +Y aponta para o dorso (unha), X completa. Pose = rotações locais sobre a pose de repouso.

  const mao = await criarMao("right");
  cena.add(mao.grupo);
  mao.seguirXR(frame, source.hand, refSpace, rig)   // hand-tracking direto nos ossos
  mao.posicionar(pos, quat)                         // pulso (controle / modo desktop)
  mao.pose(POSES.pinca)                             // pose alvo (mistura suave em atualizar)
  mao.atualizar(dt)
*/

export const DEDOS = ["thumb", "index-finger", "middle-finger", "ring-finger", "pinky-finger"];
const FAL = {
  thumb: ["metacarpal", "phalanx-proximal", "phalanx-distal"],
  outros: ["phalanx-proximal", "phalanx-intermediate", "phalanx-distal"],
};
export const juntasDoDedo = d => (d === "thumb" ? ["metacarpal", "phalanx-proximal", "phalanx-distal", "tip"]
  : ["metacarpal", "phalanx-proximal", "phalanx-intermediate", "phalanx-distal", "tip"]).map(n => `${d}-${n}`);
const flexoras = d => (d === "thumb" ? FAL.thumb : FAL.outros).map(n => `${d}-${n}`);

// raios (m) usados no contato com objetos: [base, ponta]
export const RAIO_DEDO = { thumb: [.0118, .0088], "index-finger": [.0098, .0078], "middle-finger": [.0102, .008],
  "ring-finger": [.0095, .0074], "pinky-finger": [.0082, .0064] };

/*
  Pose: por dedo, { f: [flexão junta1, junta2, junta3] (rad, + fecha para a palma),
                    a: abertura lateral (rad, + afasta do dedo médio), g: giro (só polegar) }
  Valores omitidos = 0 (repouso do modelo, já levemente curvado).
*/
const P = (f, a = 0, g = 0) => ({ f, a, g });
export const POSES = {
  repouso: { thumb: P([0, .05, .08]), "index-finger": P([.02, .05, .04]), "middle-finger": P([.05, .08, .05]),
    "ring-finger": P([.09, .11, .07]), "pinky-finger": P([.14, .15, .09], .04) },
  aberta: { thumb: P([-.15, -.05, 0], .25), "index-finger": P([-.05, 0, 0], .06), "middle-finger": P([-.05, 0, 0]),
    "ring-finger": P([-.05, 0, 0], .06), "pinky-finger": P([-.05, 0, 0], .14) },
  punho: { thumb: P([.15, .4, .4], -.15, .25), "index-finger": P([1.3, 1.45, .75]), "middle-finger": P([1.35, 1.45, .75]),
    "ring-finger": P([1.35, 1.45, .75]), "pinky-finger": P([1.3, 1.4, .75]) },
  pinca: { thumb: P([.42, .35, .38], -.05, .55), "index-finger": P([.62, .78, .45]), "middle-finger": P([.5, .7, .4]),
    "ring-finger": P([.62, .8, .45]), "pinky-finger": P([.75, .9, .5]) },
  apontar: { thumb: P([.15, .4, .4], -.15, .25), "index-finger": P([-.05, -.05, 0]), "middle-finger": P([1.3, 1.45, .75]),
    "ring-finger": P([1.3, 1.45, .75]), "pinky-finger": P([1.25, 1.4, .75]) },
  // pontos de partida para "fechar até tocar"
  cilindro: { thumb: P([.3, .2, .15], -.05, .6), "index-finger": P([.2, .2, .1]), "middle-finger": P([.2, .2, .1]),
    "ring-finger": P([.2, .2, .1]), "pinky-finger": P([.2, .2, .1]) },
  chapa: { thumb: P([.15, .1, .1], -.1, .7), "index-finger": P([.1, .05, .05]), "middle-finger": P([.1, .05, .05]),
    "ring-finger": P([.1, .05, .05]), "pinky-finger": P([.1, .05, .05]) },
};

let ASSET = null;
async function carregarAsset() {
  if (!ASSET) ASSET = fetch(new URL("./mao-direita.json", import.meta.url)).then(r => {
    if (!r.ok) throw new Error("mao-direita.json não carregou");
    return r.json();
  });
  return ASSET;
}

const _q = new T.Quaternion(), _q2 = new T.Quaternion(), _v = new T.Vector3(), _m = new T.Matrix4();
const _e = new T.Euler();
const EIXO_X = new T.Vector3(1, 0, 0), EIXO_Y = new T.Vector3(0, 1, 0), EIXO_Z = new T.Vector3(0, 0, 1);

// Pose da mão livre. A inclinação é local à malha e espelhada entre as mãos.
// O gripSpace original segue sendo a referência de mira e de encaixe.
const REPOUSO_CONTROLE = {
  thumb: P([.06, .14, .14], -.03, .12),
  "index-finger": POSES.repouso["index-finger"],
  "middle-finger": P([.14, .20, .10]),
  "ring-finger": P([.21, .30, .14]),
  "pinky-finger": P([.30, .39, .19], .04),
};

export function animarMaoLivre(mao, lado) {
  const sinal = lado === "left" ? 1 : -1;
  const rolagem = T.MathUtils.degToRad(18) * sinal;
  const desvio = T.MathUtils.degToRad(-10) * sinal;
  const orientacao = new T.Quaternion(), inclinada = new T.Quaternion();
  const dedos = Object.fromEntries(DEDOS.map(d => [d, P([0, 0, 0])]));
  let abertura = 1;

  return (pulso, gripQ, pressao, dt) => {
    abertura = T.MathUtils.lerp(abertura, 1 - pressao, 1 - Math.exp(-22 * dt));
    inclinada.setFromAxisAngle(EIXO_Z, rolagem * abertura);
    orientacao.copy(gripQ).multiply(inclinada);
    inclinada.setFromAxisAngle(EIXO_Y, desvio * abertura);
    orientacao.multiply(inclinada);
    mao.posicionar(pulso, orientacao);
    for (const dedo of DEDOS) {
      const de = REPOUSO_CONTROLE[dedo], para = POSES.punho[dedo], pose = dedos[dedo];
      for (let i = 0; i < 3; i++) pose.f[i] = T.MathUtils.lerp(de.f[i], para.f[i], pressao);
      pose.a = T.MathUtils.lerp(de.a, para.a, pressao);
      pose.g = T.MathUtils.lerp(de.g, para.g, pressao);
    }
    mao.pose(dedos, 22);
    mao.atualizar(dt);
  };
}

const apoioCartucho = {
  thumb: { f: [.27782, .16, .14], a: -.1, g: .58 },
  "index-finger": { f: [.07476, .15, .11], a: .06 },
  "middle-finger": { f: [.09317, .12, .11] },
  "ring-finger": { f: [.09565, .17, .11], a: .06 },
  "pinky-finger": { f: [.11842, .25, .15], a: .13 },
};

export const PEGADA_CARTUCHO = {
  pos: [.085, -.041, .102], rot: [.32838, .003775, .943632, -.041359],
  base: "chapa", fechar: "punho", pose: apoioCartucho,
};

// Seguir a carcaça montada pelo leitor, inclusive o batente e a rotação
// relativa da coleta. O leitor continua responsável por posse e encaixe.
const posicaoCartucho = new T.Vector3(), giroCartucho = new T.Quaternion();
const baseCartucho = new T.Matrix4(), ordemCartucho = new T.Quaternion();
export function encaixarCartucho(mao, objeto, dt) {
  const sinal = mao.lado === "left" ? -1 : 1;
  objeto.updateWorldMatrix(true, false);
  const pai = mao.grupo.parent;
  if (pai) {
    pai.updateWorldMatrix(true, false);
    baseCartucho.copy(pai.matrixWorld).invert().multiply(objeto.matrixWorld);
  } else baseCartucho.copy(objeto.matrixWorld);
  const { pos, rot } = PEGADA_CARTUCHO;
  posicaoCartucho.set(pos[0] * sinal, pos[1], pos[2]).applyMatrix4(baseCartucho);
  giroCartucho.setFromRotationMatrix(baseCartucho)
    .multiply(ordemCartucho.set(rot[0], rot[1] * sinal, rot[2] * sinal, rot[3])).normalize();
  mao.posicionar(posicaoCartucho, giroCartucho);
  mao.pose(apoioCartucho, 24);
  mao.atualizar(dt);
}

export async function criarMao(lado = "right", {
  pele = null, manga = 0x3a3466, punho = 0x2b2650, sombreamento = "facetado",
} = {}) {
  const a = await carregarAsset();
  const esq = lado === "left";
  const sx = esq ? -1 : 1;

  // ---------------- geometria (espelha x na esquerda e inverte a ordem dos triângulos)
  const pos = new Float32Array(a.pos);
  if (esq) for (let i = 0; i < pos.length; i += 3) pos[i] *= -1;
  const ind = a.ind.slice();
  if (esq) for (let i = 0; i < ind.length; i += 3) [ind[i + 1], ind[i + 2]] = [ind[i + 2], ind[i + 1]];
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(pos, 3));
  const cor = new Float32Array(a.cor);
  if (pele) { // retinge preservando a diferença dorso/palma/unha
    const base = new T.Color(.70, .45, .33), alvo = new T.Color(pele);
    for (let i = 0; i < cor.length; i += 3) {
      cor[i] *= alvo.r / base.r; cor[i + 1] *= alvo.g / base.g; cor[i + 2] *= alvo.b / base.b;
    }
  }
  // as cores do arquivo são sRGB
  for (let i = 0; i < cor.length; i++) cor[i] = T.MathUtils.clamp(srgbParaLinear(cor[i]), 0, 1);
  g.setAttribute("color", new T.BufferAttribute(cor, 3));
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(a.skinIndex, 4));
  g.setAttribute("skinWeight", new T.Float32BufferAttribute(a.skinWeight, 4));
  g.setIndex(ind);
  g.computeVertexNormals();

  // ---------------- ossos
  const ossos = [], porNome = {}, mundo = {};
  for (const o of a.ossos) {
    const p = new T.Vector3(o.pos[0] * sx, o.pos[1], o.pos[2]);
    const q = new T.Quaternion(o.rot[0], o.rot[1], o.rot[2], o.rot[3]);
    if (esq) q.set(q.x, -q.y, -q.z, q.w); // espelho de rotação em X: M R M
    mundo[o.nome] = { p, q };
  }
  for (const o of a.ossos) {
    const b = new T.Bone();
    b.name = o.nome;
    const w = mundo[o.nome];
    if (o.pai) {
      const pw = mundo[o.pai];
      const inv = _q.copy(pw.q).invert();
      b.position.copy(w.p).sub(pw.p).applyQuaternion(inv);
      b.quaternion.copy(inv).multiply(w.q);
      porNome[o.pai].add(b);
    } else {
      b.position.copy(w.p);
      b.quaternion.copy(w.q);
    }
    ossos.push(b);
    porNome[o.nome] = b;
  }
  const raiz = porNome.wrist;
  const repouso = {};
  for (const b of ossos) repouso[b.name] = b.quaternion.clone();
  const repousoPos = {};
  for (const b of ossos) repousoPos[b.name] = b.position.clone();

  const material = new T.MeshStandardMaterial({
    vertexColors: true, roughness: .78, metalness: 0, flatShading: sombreamento === "facetado",
  });
  const malha = new T.SkinnedMesh(g, material);
  malha.name = `Mão ${esq ? "esquerda" : "direita"}`;
  malha.frustumCulled = false;
  malha.castShadow = true;
  // o pulso fica dentro de um grupo "pulso" que é quem você posiciona no mundo
  const pulso = new T.Group();
  pulso.name = "pulso";
  // o osso raiz carrega a rotação de repouso do pulso; o grupo "pulso" é o quadro WebXR do pulso
  const ajuste = new T.Group();
  ajuste.quaternion.copy(mundo.wrist.q).invert();
  pulso.add(ajuste);
  ajuste.add(raiz);
  ajuste.add(malha);
  ajuste.updateMatrixWorld(true);
  malha.bind(new T.Skeleton(ossos)); // modo "attached": a malha anda junto com os ossos

  // Jaqueta no quadro local do pulso. O punho cobre a união com a pele
  // e a manga perde opacidade antes do limite do antebraço virtual.
  if (manga !== null) {
    function costurar(perfil, cor, suave) {
      const pontos = perfil.map(([raio, z]) => new T.Vector2(raio, z));
      const geo = new T.LatheGeometry(pontos, 14);
      geo.rotateX(Math.PI / 2);
      // O punho acompanha o dorso sem afinar a costura junto ao pulso.
      geo.scale(1, suave ? .78 : .9, 1);
      const mat = new T.MeshStandardMaterial({ color: cor, roughness: .92, flatShading: true });
      if (suave) {
        const pos = geo.attributes.position, cores = [];
        for (let i = 0; i < pos.count; i++) {
          const z = pos.getZ(i);
          const opacidade = 1 - T.MathUtils.smoothstep(z, .112, .327);
          cores.push(1, 1, 1, opacidade);
        }
        geo.setAttribute("color", new T.Float32BufferAttribute(cores, 4));
        mat.vertexColors = mat.transparent = true;
        mat.depthWrite = false;
        mat.side = T.DoubleSide;
        mat.forceSinglePass = true;
      }
      const parte = new T.Mesh(geo, mat);
      parte.position.set(.003 * sx, -.002, 0);
      pulso.add(parte);
    }
    costurar([[0, .002], [.034, .002], [.035, .006], [.035, .014],
      [.034, .016], [.034, .028], [.035, .03], [.035, .034], [0, .034]], punho, false);
    costurar([[.033, .029], [.037, .033], [.0395, .04], [.038, .047], [.039, .056],
      [.04, .084], [.042, .12], [.043, .159], [.045, .208], [.046, .25], [.045, .29], [.042, .327]], manga, true);
  }

  const grupo = new T.Group();
  grupo.name = `Mão ${lado}`;
  grupo.add(pulso);

  // ---------------- poses
  const atual = {}, alvo = {};
  const vazia = () => Object.fromEntries(DEDOS.map(d => [d, { f: [0, 0, 0], a: 0, g: 0 }]));
  Object.assign(atual, vazia());
  Object.assign(alvo, vazia());
  copiarPose(POSES.repouso, atual);
  copiarPose(POSES.repouso, alvo);
  let velocidade = 14; // 1/s
  let modoXR = false;

  function copiarPose(src, dst) {
    for (const d of DEDOS) {
      const s = src[d] || { f: [0, 0, 0] };
      dst[d].f[0] = s.f?.[0] || 0; dst[d].f[1] = s.f?.[1] || 0; dst[d].f[2] = s.f?.[2] || 0;
      dst[d].a = s.a || 0; dst[d].g = s.g || 0;
    }
  }

  function aplicarPose(p) {
    for (const d of DEDOS) {
      const nomes = flexoras(d);
      const s = p[d];
      for (let i = 0; i < 3; i++) {
        const b = porNome[nomes[i]];
        const q = b.quaternion.copy(repouso[b.name]);
        if (i === 0) {
          // abertura lateral em Y (sinal: afastar do dedo médio)
          // +Y local gira a ponta para o lado do polegar (mão direita); "a" = afastar do dedo médio
          const lat = d === "thumb" || d === "index-finger" ? s.a : d === "middle-finger" ? 0 : -s.a;
          q.multiply(_q.setFromAxisAngle(EIXO_Y, lat * sx));
          if (d === "thumb" && s.g) q.multiply(_q.setFromAxisAngle(EIXO_Z, -s.g * sx));
        }
        q.multiply(_q.setFromAxisAngle(EIXO_X, -s.f[i]));
      }
      if (d !== "thumb") porNome[`${d}-metacarpal`].quaternion.copy(repouso[`${d}-metacarpal`]);
    }
  }
  aplicarPose(atual);

  function pose(p, vel = 14) {
    copiarPose(typeof p === "string" ? POSES[p] : p, alvo);
    velocidade = vel;
  }
  function poseImediata(p) {
    copiarPose(typeof p === "string" ? POSES[p] : p, alvo);
    copiarPose(alvo, atual);
    aplicarPose(atual);
  }

  function atualizar(dt = 1 / 72) {
    if (modoXR) return;
    const k = 1 - Math.exp(-velocidade * dt);
    for (const d of DEDOS) {
      const A = atual[d], B = alvo[d];
      for (let i = 0; i < 3; i++) A.f[i] += (B.f[i] - A.f[i]) * k;
      A.a += (B.a - A.a) * k; A.g += (B.g - A.g) * k;
    }
    aplicarPose(atual);
  }

  function posicionar(p, q) {
    modoXR = false;
    pulso.position.copy(p);
    pulso.quaternion.copy(q);
    restaurarComprimentos();
  }

  function restaurarComprimentos() {
    for (const b of ossos) if (b !== raiz) b.position.copy(repousoPos[b.name]);
  }

  // ---------------- hand-tracking: cada junta WebXR vira a pose do osso
  const juntaPose = {};
  function seguirXR(frame, hand, space, rig = null, { proporcoesReais = true } = {}) {
    const pw = frame.getJointPose(hand.get("wrist"), space);
    if (!pw) return false;
    for (const b of ossos) {
      const jp = frame.getJointPose(hand.get(b.name), space);
      if (!jp) return false;
      juntaPose[b.name] = jp.transform;
    }
    modoXR = true;
    const tw = juntaPose.wrist;
    pulso.position.set(tw.position.x, tw.position.y, tw.position.z);
    pulso.quaternion.set(tw.orientation.x, tw.orientation.y, tw.orientation.z, tw.orientation.w);
    if (rig) { pulso.position.applyMatrix4(rig.matrixWorld); pulso.quaternion.premultiply(rig.getWorldQuaternion(_q2)); }
    // rotação de cada osso = rotação da junta, relativa ao pai (ambas no espaço de referência)
    for (const b of ossos) {
      if (b === raiz) continue;
      const t = juntaPose[b.name], tp = juntaPose[b.parent.name];
      const qp = _q.set(tp.orientation.x, tp.orientation.y, tp.orientation.z, tp.orientation.w).invert();
      b.quaternion.set(t.orientation.x, t.orientation.y, t.orientation.z, t.orientation.w).premultiply(qp);
      if (proporcoesReais) {
        b.position.set(t.position.x - tp.position.x, t.position.y - tp.position.y, t.position.z - tp.position.z).applyQuaternion(qp);
      }
    }
    if (!proporcoesReais) restaurarComprimentos();
    return true;
  }

  // posição de mundo de uma junta (ex.: "index-finger-tip")
  function junta(nome, alvoV = new T.Vector3()) {
    porNome[nome].updateWorldMatrix(true, false);
    return alvoV.setFromMatrixPosition(porNome[nome].matrixWorld);
  }

  return {
    lado, grupo, pulso, malha, material, ossos: porNome, juntas: ossos.map(b => b.name),
    pose, poseImediata, atualizar, posicionar, seguirXR, junta,
    get poseAtual() { return atual; },
    set facetado(v) { material.flatShading = v; material.needsUpdate = true; },
    _aplicar: aplicarPose, _copiar: copiarPose,
  };
}

function srgbParaLinear(c) {
  return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
}
