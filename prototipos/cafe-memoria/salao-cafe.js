import * as THREE from "../../demo/assets/three.module.min.js";
import { criarPersonagemAnimado } from "./personagens-animados.js";
import {
  criarAcucareiro, criarCadernoLapis, criarCelular, criarLivroAberto,
  criarLivroFechado, criarPortaGuardanapos,
} from "./mesa-v2.js";

const C = {
  ink: "#272033", deep: "#3a2946", plum: "#60466d", mauve: "#987aae",
  wine: "#773d60", berry: "#9a4969", coral: "#ca665b", paper: "#f4dfbc",
  peach: "#e5ad84", cinnamon: "#a76d52", teal: "#597e80", brass: "#be9458",
};
const materials = new Map();
const cube = new THREE.BoxGeometry(1, 1, 1);
const facet = new THREE.IcosahedronGeometry(1, 1);

export const LOCAIS_SALAO = {
  barista: { x: 4.30, z: -4.25, rotacao: -.15 },
  leitora: { x: -3.5, z: -1.84, rotacao: Math.PI },
  cliente: { x: 3.34, z: .05, rotacao: Math.PI * .83 },
  leitura: { x: -3.60, z: -2.52, rotacao: Math.PI },
  pedido: { x: 3.91, z: -.80, rotacao: Math.PI * .83 },
  cardapio: { x: -3.40, z: .58, rotacao: -.42 },
};

const TABLE_TOP = .879;

function material(color) {
  if (!materials.has(color)) {
    materials.set(color, new THREE.MeshLambertMaterial({ color, flatShading: true }));
  }
  return materials.get(color);
}

function shape(parent, geometry, color, x, y, z, sx = 1, sy = 1, sz = 1) {
  const object = new THREE.Mesh(geometry, typeof color === "string" ? material(color) : color);
  object.position.set(x, y, z);
  object.scale.set(sx, sy, sz);
  parent.add(object);
  return object;
}

function box(parent, color, x, y, z, width, height, depth) {
  return shape(parent, cube, color, x, y, z, width, height, depth);
}

function ellipsoid(parent, color, x, y, z, sx, sy, sz) {
  return shape(parent, facet, color, x, y, z, sx, sy, sz);
}

function cylinder(parent, color, x, y, z, radius, height, bottom = radius, sides = 12) {
  return shape(parent, new THREE.CylinderGeometry(radius, bottom, height, sides), color, x, y, z);
}

function segment(parent, color, a, b, start, end) {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const axis = to.clone().sub(from);
  const middle = from.addScaledVector(axis, .5);
  const object = cylinder(parent, color, middle.x, middle.y, middle.z, end, axis.length(), start, 7);
  object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize());
}

function chest(parent, color) {
  const rings = [
    [.59, .177, .104], [.72, .185, .112], [.9, .205, .112],
    [1.01, .224, .104], [1.07, .165, .079], [1.10, .079, .062],
  ];
  const sides = 10;
  const vertices = [];
  const faces = [];
  for (const [y, width, depth] of rings) {
    for (let side = 0; side < sides; side++) {
      const angle = side * 2 * Math.PI / sides;
      vertices.push(Math.sin(angle) * width, y, Math.cos(angle) * depth);
    }
  }
  for (let ring = 0; ring < rings.length - 1; ring++) {
    for (let side = 0; side < sides; side++) {
      const a = ring * sides + side;
      const b = ring * sides + (side + 1) % sides;
      faces.push(a, b, b + sides, a, b + sides, a + sides);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  shape(parent, geometry, color, 0, 0, 0);
}

function face(parent, design) {
  const head = new THREE.Group();
  head.position.set(0, 1.23, .025);
  head.rotation.y = design.turn;
  head.rotation.x = design.nod;
  parent.add(head);

  ellipsoid(head, design.skin, 0, 0, 0, .124, .154, .114);
  ellipsoid(head, design.light, 0, -.059, .079, .088, .084, .047);
  for (const side of [-1, 1]) {
    ellipsoid(head, design.skin, side * .121, -.018, 0, .027, .044, .026);
    segment(head, design.hair, [side * .021, .050, .104], [side * .069, .053, .091], .006, .004);
    ellipsoid(head, C.ink, side * .046, .026, .105, .010, .011, .004);
  }
  const nose = shape(head, new THREE.TetrahedronGeometry(.030), design.light, 0, -.005, .113, .82, 1.23, 1.35);
  nose.rotation.y = .38;
  segment(head, C.wine, [-.027, -.065, .107], [.025, -.062, .107], .004, .003);

  const crown = ellipsoid(head, design.hair, .002, .078, -.025, .134, .094, .115);
  crown.rotation.z = -.12;
  if (design.reading) {
    ellipsoid(head, design.hair, .034, .071, -.097, .139, .15, .068);
    ellipsoid(head, design.hair, .066, -.003, -.116, .057, .122, .047).rotation.z = .38;
    ellipsoid(head, "#5d3859", -.044, .124, .041, .10, .052, .061).rotation.z = .33;
    for (const side of [-1, 1]) {
      const rim = new THREE.TorusGeometry(.034, .004, 5, 8);
      shape(head, rim, C.brass, side * .049, .024, .114, 1.08, .92, 1);
    }
    segment(head, C.brass, [-.014, .026, .123], [.014, .026, .123], .003, .003);
  } else {
    ellipsoid(head, "#4e303e", -.048, .112, .041, .091, .067, .082).rotation.z = -.32;
    ellipsoid(head, design.hair, .088, .027, -.048, .045, .095, .063);
    ellipsoid(head, "#5d3947", .032, .132, .027, .076, .041, .068);
  }
}

function readableTexture(title, lines, width, height) {
  const sheet = document.createElement("canvas");
  sheet.width = width;
  sheet.height = height;
  const ctx = sheet.getContext("2d");
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = C.wine;
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, width - 16, height - 16);
  ctx.fillStyle = C.wine;
  ctx.textAlign = "center";
  ctx.font = "italic bold 32px Georgia";
  ctx.fillText(title, width / 2, 49, width - 35);
  ctx.fillRect(25, 64, width - 50, 2);
  ctx.font = "bold 17px Georgia";
  lines.forEach((line, index) => ctx.fillText(line, width / 2, 94 + index * 29, width - 34));
  const map = new THREE.CanvasTexture(sheet);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide });
}

let menuTexture;

function card(parent, x, y, z) {
  menuTexture ??= readableTexture("Cardápio", ["CAFÉ DA ESTAÇÃO", "Coado da casa", "Croissant de manteiga", "Bolo de laranja"], 256, 224);
  const cover = new THREE.Group();
  cover.position.set(x, y, z);
  cover.rotation.y = -.17;
  cover.userData.pegavel = { material: "papel" };
  parent.add(cover);
  const geometry = new THREE.PlaneGeometry(.20, .175);
  shape(cover, geometry, menuTexture, 0, .085, .04).rotation.x = -.38;
  shape(cover, geometry, material(C.wine), 0, .085, -.020).rotation.x = .33;
  box(cover, C.plum, 0, .011, .016, .216, .022, .14);
}

function setOnTable(parent, object, x, z, rotation = 0, pegavel = { material: "madeira" }) {
  object.userData.pegavel = pegavel;
  object.position.set(x, 0, z);
  object.rotation.y = rotation;
  parent.add(object);
}

function tray(parent, x, z) {
  const tray = new THREE.Group();
  tray.position.set(x, 0, z);
  tray.userData.pegavel = { material: "madeira" };
  parent.add(tray);
  box(tray, "#9b675d", 0, .017, 0, .36, .034, .24);
  for (const side of [-1, 1]) {
    box(tray, "#b98675", 0, .04, side * .12, .36, .031, .017);
    box(tray, "#b98675", side * .18, .04, 0, .017, .031, .224);
  }
  box(tray, "#eecaa6", -.054, .041, .002, .19, .013, .167).rotation.y = .18;
  for (let i = 0; i < 5; i++) {
    const angle = -.92 + i * .46;
    const section = ellipsoid(tray, i % 2 ? "#bf754e" : "#e3a267",
      -.05 + Math.sin(angle) * .092, .073, -.063 + Math.cos(angle) * .073,
      .049 - Math.abs(i - 2) * .004, .035, .038);
    section.rotation.y = angle;
  }
  box(tray, "#a7a0a9", .12, .048, -.013, .017, .006, .146).rotation.y = .14;
}

const NOMES_PESSOAS = {leitora:"Cliente lendo", cliente:"Cliente à mesa", barista:"Barista do balcão"};
const ALTURAS = {leitora:1.65, cliente:1.76, barista:1.78};

// Café extras stay alive with a few bone rotations per frame (no clips, Quest-cheap).
const vivos = [];
const alvoPano = new THREE.Vector3();
function olhada(t, periodo, duracao) {
  const u = ((t % periodo) + periodo) % periodo;
  return THREE.MathUtils.smoothstep(u, 0, .7) * (1 - THREE.MathUtils.smoothstep(u, duracao - .7, duracao));
}
// Olhar do barista (cena-cafe.js): alvo em coordenadas de mundo, misturado com a animação parada.
let alvoOlhar = null, pesoOlhar = 0, olharYaw = 0, olharPitch = 0, ultimoTempoSalao = null;
const _olhar = new THREE.Vector3();
export function olharBarista(posMundo) {
  if (!posMundo) { alvoOlhar = null; return; }
  (alvoOlhar ??= new THREE.Vector3()).copy(posMundo);
}
export function cabecaBarista(destino = new THREE.Vector3()) {
  const v = vivos.find(p => p.tipo === "barista");
  return v ? v.rig.bones.cabeca.getWorldPosition(destino) : null;
}
export function animarSalao(tempo) {
  const dtSalao = ultimoTempoSalao === null ? 0 : THREE.MathUtils.clamp(tempo - ultimoTempoSalao, 0, .1);
  ultimoTempoSalao = tempo;
  pesoOlhar += ((alvoOlhar ? 1 : 0) - pesoOlhar) * Math.min(1, dtSalao * 4);
  for (const { rig, tipo, fase } of vivos) {
    const t = tempo + fase, b = rig.bones;
    if (tipo === "barista") {
      rig.posarEmPe(t);
      b.peito.rotation.x += .012 * Math.sin(t * 1.6);
      const pausa = Math.max(olhada(t, 9, 3), pesoOlhar), trabalho = 1 - pausa, w = t * 2.4;
      b.cabeca.rotation.x += .26 * trabalho;
      b.cabeca.rotation.y = -.10 * trabalho + .38 * pausa * Math.sin(t * .5 + 1);
      rig.root.updateMatrixWorld(true);
      alvoPano.set(-.16 + .08 * Math.cos(w), 1.08, .46 + .05 * Math.sin(w));
      rig.segurar("direita", rig.root.localToWorld(alvoPano), .92 * trabalho);
      if (pesoOlhar > .001) {
        if (alvoOlhar) {
          b.peito.worldToLocal(_olhar.copy(alvoOlhar)).sub(b.cabeca.position);
          const yaw = THREE.MathUtils.clamp(Math.atan2(_olhar.x, _olhar.z), -1.15, 1.15);
          const pitch = THREE.MathUtils.clamp(-Math.atan2(_olhar.y, Math.hypot(_olhar.x, _olhar.z)), -.5, .55);
          const k = Math.min(1, dtSalao * 6);
          olharYaw += (yaw - olharYaw) * k; olharPitch += (pitch - olharPitch) * k;
        }
        b.cabeca.rotation.y = THREE.MathUtils.lerp(b.cabeca.rotation.y, olharYaw, pesoOlhar);
        b.cabeca.rotation.x = THREE.MathUtils.lerp(b.cabeca.rotation.x, olharPitch, pesoOlhar);
      } else { olharYaw = b.cabeca.rotation.y; olharPitch = b.cabeca.rotation.x; }
      continue;
    }
    const leitura = tipo === "leitora";
    rig.posarSentado(t, leitura ? "leitura" : "celular");
    b.peito.rotation.x += .014 * Math.sin(t * 1.5);
    if (leitura) {
      const ergue = olhada(t, 12, 3.4);
      b.cabeca.rotation.y = .08 * Math.sin(t * .9) * (1 - ergue) + .40 * ergue;
      b.cabeca.rotation.x += .025 * Math.sin(t * 1.8) * (1 - ergue) - .20 * ergue;
    } else {
      const ergue = olhada(t, 8, 2.6), lado = Math.floor(t / 8) % 2 ? 1 : -1;
      b.cabeca.rotation.y = lado * .45 * ergue + .03 * Math.sin(t * .6);
      b.cabeca.rotation.x -= .30 * ergue;
    }
  }
}

function criarPessoaDaCena(tipo, dados) {
  const rig = criarPersonagemAnimado(dados, {altura:ALTURAS[tipo]});
  const root = rig.root;
  root.name = NOMES_PESSOAS[tipo];
  root.userData.texturasProntas = rig.ready;
  vivos.push({ rig, tipo, fase: vivos.length * 2.37 });
  if (tipo === "barista") {
    rig.posarEmPe(0);
    return root;
  }
  rig.posarSentado(0,tipo === "leitora" ? "leitura" : "celular");
  root.updateMatrixWorld(true);
  const esquerda = root.worldToLocal(rig.pontoMao("esquerda"));
  const direita = root.worldToLocal(rig.pontoMao("direita"));
  const leitura = tipo === "leitora";
  const item = leitura ? criarLivroAberto() : criarCelular();
  if (leitura) {
    item.position.copy(esquerda).lerp(direita,.5);
    item.position.y += .014;
    item.rotation.x = .44;
  } else {
    item.position.copy(direita);
    item.position.y += .013;
    item.rotation.x = .80;
    item.rotation.z = Math.PI;
  }
  root.add(item);
  return root;
}

export function criarCliente(tipo) {
  const dados = globalThis.PersonagensCafe?.[tipo];
  if (dados) return criarPessoaDaCena(tipo,dados);
  const reading = tipo === "leitora";
  const root = new THREE.Group();
  root.name = reading ? "Cliente lendo" : "Cliente à mesa";
  const skin = reading ? "#b67b66" : "#925644";
  const light = reading ? "#d89978" : "#b87555";
  const coat = reading ? C.wine : C.teal;
  const sleeve = reading ? "#985b79" : "#6f9290";
  const pants = reading ? C.deep : C.plum;
  chest(root, coat);
  cylinder(root, skin, 0, 1.104, .015, .067, .094, .081, 9);
  for (const side of [-1, 1]) {
    segment(root, C.paper, [side * .06, 1.077, .059], [side * .106, .993, .102], .013, .021);
    segment(root, pants, [side * .092, .552, .01], [side * .109, .509, .31], .082, .067);
    segment(root, pants, [side * .109, .509, .31], [side * .128, .109, .31 + side * .035], .063, .042);
    ellipsoid(root, C.ink, side * .128, .071, .39 + side * .035, .071, .057, .123);
    const shoulder = [side * .186, .991, .015];
    const elbow = [side * .209, .779, .14];
    const hand = reading
      ? [side * .114, .923, .247]
      : [side * .15, side > 0 ? .988 : .76, side > 0 ? .29 : .272];
    segment(root, sleeve, shoulder, elbow, .071, .058);
    segment(root, coat, elbow, hand, .055, .041);
    ellipsoid(root, light, hand[0], hand[1], hand[2] + .036, .043, .052, .039);
  }
  face(root, { reading, skin, light, hair: reading ? C.deep : "#3a2734", turn: reading ? -.095 : .21, nod: reading ? .27 : .06 });
  if (reading) {
    const book = criarLivroAberto();
    book.position.set(0, .914, .285);
    book.rotation.x = .38;
    root.add(book);
  } else {
    const phone = box(root, C.ink, .15, 1.011, .328, .075, .115, .014);
    phone.rotation.x = -.40;
    const screen = box(root, C.mauve, .15, 1.011, .317, .061, .099, .004);
    screen.rotation.x = -.40;
  }
  return root;
}

export function criarConjuntoMesa(tipo) {
  const root = new THREE.Group();
  if (tipo === "leitura") {
    root.name = "Mesa de leitura";
    setOnTable(root, criarLivroFechado(), -.18, -.13, .30);
    setOnTable(root, criarCadernoLapis(), .14, -.17, -.18);
    setOnTable(root, criarPortaGuardanapos(), .23, .14, .17);
  } else if (tipo === "pedido") {
    root.name = "Bandeja e croissant";
    tray(root, -.035, -.015);
    setOnTable(root, criarAcucareiro(), .25, .04, 0, { material: "ceramica", quebravel: true });
    setOnTable(root, criarCelular(), -.30, -.05, .22);
  } else {
    root.name = "Cardápio e guardanapos";
    card(root, -.11, 0, .13);
    setOnTable(root, criarPortaGuardanapos(), .13, .026);
  }
  return root;
}

export function povoarSalao(scene) {
  const group = new THREE.Group();
  group.name = "Clientes e objetos de mesa";
  scene.add(group);
  for (const tipo of ["leitora", "cliente", "barista", "cardapio", "leitura", "pedido"]) {
    const person = Object.hasOwn(NOMES_PESSOAS,tipo);
    if (tipo === "barista" && !globalThis.PersonagensCafe?.barista) continue;
    const asset = person ? criarCliente(tipo) : criarConjuntoMesa(tipo);
    const placement = LOCAIS_SALAO[tipo];
    asset.position.set(placement.x, person ? 0 : TABLE_TOP, placement.z);
    asset.rotation.y = placement.rotacao;
    if (globalThis.PersonagensCafe?.[tipo] && (tipo === "leitora" || tipo === "cliente")) asset.translateZ(.10);
    if (tipo === "barista") {
      // The 1.24 m counter hid the barista's hands: stand him on a duckboard behind it.
      asset.position.y = .20;
      box(group, C.ink, 3.0, .10, -4.28, 3.1, .20, .44);
    }
    group.add(asset);
  }
  return group;
}
