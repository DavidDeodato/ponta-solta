// Os contatos são definidos no espaço local das peças, antes da escala da cena.
// O lab usa a mesma pega de lupa. Uma edição salva continua tendo precedência.
import * as T from "../../demo/assets/three.module.min.js";
import { pegadaDoLado } from "../maos/pegada.js";
import { PEGADA_CARTUCHO } from "../maos/mao-xr.js";
import { unirVersoDoRecibo } from "./pecas-cafe.js";

export const CABO_LUPA = {
  tipo: "cilindro", centro: [0, -.125, 0], raio: .013, meiaAltura: .055, eixo: "y",
  lados: 8, raioTopo: .012, raioBase: .014,
};

export const LUPA_CAFE = {
  pos: [.045652, -.134594, .070693], rot: [.062071, -.029971, .725521, -.68474],
  // Na falange distal do indicador o raio até a pele em contato com o
  // cabo mede 6,58 mm. A esfera do editor tem raio de 8,02 mm.
  base: "cilindro", fechar: "punho", folga: .81,
  pose: {
    thumb: { f: [.36715, .46863, .1092], a: -.0768, g: .5402 },
    "index-finger": { f: [1.04217, 1.08684, .58667], a: -.0011 },
    "middle-finger": { f: [1.15368, 1.23206, .60188] },
    "ring-finger": { f: [.98545, 1.24985, .52169], a: .0005 },
    "pinky-finger": { f: [.51927, 1.12429, .37996], a: -.0745 },
  },
};

// Pressão das polpas em lados opostos do papel. Mantém o horário longe
// do polegar e deixa os três dedos livres em flexão progressiva.
function pinca(pos, rot, polegar, indicador) {
  return { pos, rot, base: "pinca", pose: {
    thumb: { f: [.257, polegar, .214], a: -.1, g: .382 },
    "index-finger": { f: [.672, indicador, .612], a: .017 },
    "middle-finger": { f: [.744, 1.134, .444] },
    "ring-finger": { f: [.78, 1.15, .5], a: .03 },
    "pinky-finger": { f: [.86, 1.23, .5], a: .06 },
  } };
}
const inclinar = angulo => new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), angulo);

const PADRAO = {
  caderno: {
    formas: [{ tipo: "caixa", centro: [0, 0, 0], meio: [.085, .11, .006], arredondado: .002 }],
    // ajustada no lab em 11/12
    pegadas: { lendo: {"pos":[-0.0002,-0.1149,-0.0488],"rot":[0,-0.7071,0.7071,0],"base":"chapa","fechar":"punho","esquerda":{"pos":[-0.0032,-0.1178,-0.0555],"rot":[0,-0.7071,0.7071,0]}} },
    usar: "lendo",
  },
  lupa: {
    formas: [CABO_LUPA],
    pegadas: { punho: LUPA_CAFE },
    usar: "punho",
  },
  comanda: {
    formas: [
      { tipo: "caixa", centro: [0, -.06, -.0003], meio: [.04, .06, .0003] },
      { tipo: "caixa", centro: [0, -.004, .003], meio: [.015, .007, .003] },
    ],
    pegadas: { pinca: pinca([.102857, -.187962, .054114], [.233125, .243856, -.656429, .67475], .383, 1.152) },
    usar: "pinca", giro: inclinar(-.23),
  },
  cracha: {
    // O cartão no chão tem a inscrição em +Y e está em escala 1,20.
    formas: [{ tipo: "caixa", centro: [0, .002, 0], meio: [.054, .002, .0355] }],
    pegadas: { pinca: pinca([.098778, .04909, .094094], [-.295505, -.308438, -.644554, .634108], .385, .9044) },
    usar: "pinca", giro: inclinar(Math.PI / 2 - .23),
  },
  recibo: {
    formas: [{ tipo: "caixa", centro: [0, 0, .005], meio: [.08, .1265, .005] }],
    pegadas: { pinca: pinca([.127129, -.184353, .061424], [.237345, .23975, -.668106, .663191], .4803, 1.18) },
    usar: "pinca", giro: inclinar(-.23),
  },
  xicara: {
    // A xícara do Téo e o pires formam um único corpo de 1,25x.
    // Apoiar por baixo, polegar na borda. O nome está na face -X da xícara,
    // logo a outra mão troca o lado Z do pires, sem trocar o lado da asa.
    formas: [
      { tipo: "cilindro", centro: [0, .009, 0], raio: .0774, meiaAltura: .008, eixo: "y" },
      { tipo: "cilindro", centro: [0, .04, 0], raio: .045, meiaAltura: .034, eixo: "y" },
    ],
    pegadas: { pires: {
      pos: [-.106146, -.023306, .09031], rot: [-.435049, .031914, .899448, -.026576],
      esquerda: { pos: [-.106146, -.023306, -.09031], rot: [-.899448, -.026576, .435049, .031914] },
      pose: {
        thumb: { f: [.304, .16, .14], a: -.1, g: .58 },
        "index-finger": { f: [.078, .15, .11], a: .06 },
        "middle-finger": { f: [.095, .12, .11] },
        "ring-finger": { f: [.098, .17, .11], a: .06 },
        "pinky-finger": { f: [.18, .25, .15], a: .13 },
      },
    } },
    usar: "pires", giro: new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2),
  },
};

function doLab(nome) {
  try { return JSON.parse(localStorage.getItem("pontaSolta.maos.pegadas." + nome) || "null"); } catch { return null; }
}

// A lateral direita do preset antigo punha a manga na frente do cabo. Reconhece
// cópias desse ajuste no lab sem substituir dedos editados nem outras poses.
function corrigirPulsoAntigoDaLupa(pegada, padrao) {
  const posAntiga = [-.0437, -.135, -.072];
  const rotAntiga = [-.7374, .6686, .0873, -.0372];
  const perto = (a, b, sinal = 1) => Array.isArray(a) && a.length === b.length
    && b.every((valor, i) => Math.abs(a[i] - sinal * valor) < .0002);
  const pulsoAntigo = perto(pegada.pos, posAntiga)
    && (perto(pegada.rot, rotAntiga) || perto(pegada.rot, rotAntiga, -1));
  if (!pulsoAntigo) return pegada;
  const esquerda = pegada.esquerda ?? pegadaDoLado(pegada, "left");
  return { ...pegada, pos: padrao.pos, rot: padrao.rot, esquerda };
}

export const PEGADAS = {};
for (const [nome, d] of Object.entries(PADRAO)) {
  const lab = doLab(nome);
  const padrao = d.pegadas[d.usar];
  const pegada = lab?.[d.usar] || padrao;
  PEGADAS[nome] = nome === "lupa" && pegada !== padrao ? corrigirPulsoAntigoDaLupa(pegada, padrao) : pegada;
}

export function prepararObjetoLab(obj, nome) {
  obj.userData.formas = PADRAO[nome].formas;
  return obj;
}

// A física continua sendo dona da posse e do lançamento. Encaixar só ao
// término da puxada, com a mão articulada pronta. Seguir o controle permite
// virar o recibo. A posição se resolve ao redor do pulso, sem orientar pelo rosto.
const desvio = new T.Vector3();
const apoios = new WeakMap();
function alinharPista(h, obj) {
  const { giro, pulso } = apoios.get(obj);
  obj.quaternion.copy(h.mira ?? h.quat).multiply(giro);
  obj.position.copy(h.pulso).sub(desvio.copy(pulso).applyQuaternion(obj.quaternion));
}

// Posições em metros a partir do centro do objeto. O pulso segue o
// controle. Só a peça troca de referencial para chegar à ponta dos dedos.
function pegadaDeMesa(obj) {
  const c = obj.userData.corpoFisica;
  const tipo = c?.opts.pegada;
  if (!tipo) return null;
  let def, giro, forma;
  if (tipo === "folha") {
    def = pinca([.116, -.118, .054], [.233125, .243856, -.656429, .67475], .38, 1.15);
    giro = inclinar(-.23);
    forma = { tipo: "caixa", meio: [.059, .05, .001] };
  } else if (tipo === "haste" || tipo === "telefone") {
    const fina = obj.name === "Lápis sextavado";
    const larga = tipo === "telefone";
    const x = larga ? .103 : fina ? .069 : .075;
    const talher = !larga && !fina;
    def = pinca([x, .055, .108], [-.31228, -.29173, -.6366, .64193],
      talher ? .285 : .249, talher ? .913 : fina ? .895 : .884);
    giro = inclinar(Math.PI / 2 - .22);
    forma = { tipo: "caixa", meio: larga ? [.037, .005, .074] : fina ? [.004, .004, .081] : [.0085, .003, .073] };
  } else if (tipo === "livro" || tipo === "caderneta" || tipo === "bandeja") {
    const x = tipo === "bandeja" ? .188 : tipo === "livro" ? .071 : .0525;
    const z = tipo === "bandeja" ? .128 : tipo === "livro" ? .1005 : .0765;
    def = { ...PEGADA_CARTUCHO, pos: [x + (c.h > .015 ? .034 : .029), -.0315 - c.h, z + .041] };
    giro = inclinar(-.04);
    forma = { tipo: "caixa", meio: [x, c.h, z] };
  } else {
    const apoio = PADRAO.xicara.pegadas.pires;
    const raio = tipo === "prato" ? .111 : tipo === "tampa" ? .048
      : tipo === "louca" ? .132 * obj.scale.x : tipo === "vitrine" ? .099 : .079;
    const pao = tipo === "pao" || tipo === "vitrine";
    const z = raio + (pao ? .008 : tipo === "tampa" ? .0165 : .0198);
    const y = (pao ? -.033 : -.0316) - c.h;
    // A borda plana exige menos flexão do mindinho que o pires curvo.
    const pose = pao ? apoio.pose : { ...apoio.pose, "pinky-finger": { f: [.119, .25, .15], a: .13 } };
    def = { ...apoio, pose, pos: [-.133, y, z], esquerda: { ...apoio.esquerda, pos: [-.133, y, -z] } };
    giro = PADRAO.xicara.giro;
    forma = { tipo: "cilindro", raio, meiaAltura: c.h, eixo: "y" };
  }
  const local = p => new T.Vector3(...p).add(c.centroLocal).divide(obj.scale).toArray();
  const lado = pegadaDoLado(def, "left");
  def = { ...def, pos: local(def.pos), esquerda: { ...lado, pos: local(lado.pos) } };
  if (forma.raio) {
    forma.raio /= obj.scale.x;
    forma.meiaAltura /= obj.scale.y;
  }
  obj.userData.formas = [{ ...forma, centro: local([0, 0, 0]) }];
  return { def, giro };
}

export function segurarPista(h, obj, nome) {
  if (!h.modelo?.peg || !h.segurarObjeto || !h.pulso) return false;
  if (h.objetoNaMao?.() === obj) return true;
  nome ??= obj.name === "Crachá caído" ? "cracha" : obj.name === "Xícara do Téo" ? "xicara"
    : obj.name.startsWith("Comanda ") ? "comanda" : null;
  const mesa = nome ? null : pegadaDeMesa(obj);
  if (!mesa && !PADRAO[nome]?.giro) return false;
  if (nome === "recibo") unirVersoDoRecibo(obj);
  const def = mesa?.def ?? PEGADAS[nome];
  const pulso = new T.Vector3(...pegadaDoLado(def, h.side).pos).multiply(obj.scale);
  apoios.set(obj, { giro: mesa?.giro ?? PADRAO[nome].giro, pulso });
  if (!mesa) prepararObjetoLab(obj, nome);
  alinharPista(h, obj);
  h.segurarObjeto(obj, def, alinharPista);
  return true;
}
