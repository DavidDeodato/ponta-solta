import * as T from "../../demo/assets/three.module.min.js";
import { buildShop, buildWitness } from "./padaria.js";
import { criarCadeira, criarCasaco, criarComprovante } from "./pecas-cafe.js";
import { criarCliente, criarConjuntoMesa } from "./salao-cafe.js";

const canvas = document.querySelector("#modelo");
const palco = canvas.parentElement;
const list = document.querySelector("#modelos");
const local = document.querySelector("#local");
const nome = document.querySelector("#nome");
const funcao = document.querySelector("#funcao");
const rever = document.querySelector("#rever");
const mapa = document.querySelector("#mapa");
const planta = document.querySelector("#planta");
const controle = document.querySelector("#controle");

const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
const scene = new T.Scene();
scene.background = new T.Color("#3c304b");
const camera = new T.PerspectiveCamera(39, 1, .015, 100);
const focus = new T.Vector3();
const key = new T.DirectionalLight("#ffe4c0", 1.9);
key.position.set(-3, 6, 4);
scene.add(new T.HemisphereLight("#fff0df", "#a58bcb", 1.55), key);
let object, witness, playedAt, yaw, pitch, distance, baseDistance;
const floor = new T.Mesh(new T.CircleGeometry(9, 56),
  new T.MeshLambertMaterial({ color: "#52435e" }));
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

function buildCafe() {
  const model = new T.Group();
  buildShop(model);
  buildWitness(model, -.70).pose(0, false, false);
  return model;
}

function buildActor() {
  const actor = new T.Group();
  witness = buildWitness(actor, -.70);
  witness.pose(0, false, false);
  return actor;
}

const models = [
  ["salao", "Salão", "Entrada · balcão · mesas", "A circulação começa na entrada e abre a visão das mesas e do balcão.", buildCafe],
  ["cadeira", "Cadeira", "Mesa principal", "O encosto sustenta o casaco. O arrasto marca o instante do replay.", criarCadeira],
  ["casaco", "Casaco", "Rapaz e encosto · duas versões", "A faixa amarela permite acompanhar o mesmo detalhe nos dois recortes.", criarCasaco],
  ["comprovante", "Comprovante", "Bolso do casaco", "A primeira pista encontrada depois de corrigir a montagem.", criarComprovante],
  ["rapaz", "Protagonista", "Mesa principal", "Levanta e se afasta. O movimento revela se a faixa acompanhou o rapaz ou permaneceu atrás.", buildActor],
  ["cliente", "Cliente", "Mesa lateral", "Silhueta e roupa próprias dão vida ao salão e ajudam a reconhecer a posição da mesa.", () => criarCliente("cliente")],
  ["leitora", "Leitora", "Mesa da janela", "A leitura diferencia a mesa da janela da área em que o rapaz estava sentado.", () => criarCliente("leitora")],
  ["barista", "Barista", "Balcão", "O atendente trabalha entre a máquina de café e a prateleira.", () => criarCliente("barista")],
  ["cardapio", "Cardápio e mesa", "Mesas laterais", "O cardápio dobrado e os pequenos objetos dão escala e continuidade visual ao café.", () => criarConjuntoMesa("cardapio")],
  ["leitura", "Livro e mesa", "Mesa da janela", "Os pertences da leitora identificam a mesa à esquerda.", () => criarConjuntoMesa("leitura")],
  ["pedido", "Pedido e mesa", "Mesa lateral", "Louça e acessórios acompanham a atividade dos clientes.", () => criarConjuntoMesa("pedido")],
];

function placeCamera() {
  const horizontal = distance * Math.cos(pitch);
  camera.position.set(focus.x + horizontal * Math.sin(yaw),
    focus.y + distance * Math.sin(pitch), focus.z + horizontal * Math.cos(yaw));
  camera.lookAt(focus);
}

function resize() {
  camera.aspect = palco.clientWidth / palco.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(palco.clientWidth, palco.clientHeight, false);
}

function changeMap(open) {
  mapa.hidden = !open;
  planta.setAttribute("aria-expanded", String(open));
  planta.textContent = open ? "Voltar aos modelos" : "Ver planta";
  controle.hidden = open;
  rever.hidden = open || !witness;
}

const buttons = models.map(([id, title, position, description, create], index) => {
  const button = document.createElement("button");
  button.textContent = title;
  button.dataset.model = id;
  button.addEventListener("click", () => {
    if (object) scene.remove(object);
    witness = undefined;
    playedAt = undefined;
    object = create();
    scene.add(object);
    const bounds = new T.Box3().setFromObject(object);
    const size = bounds.getSize(new T.Vector3());
    bounds.getCenter(focus);
    floor.visible = index !== 0 && index !== 3;
    floor.position.y = bounds.min.y - .015;
    yaw = index === 0 ? .29 : index === 3 ? .10 : .35;
    pitch = index === 0 ? .88 : index >= 7 ? .44 : index === 3 ? .02 : .22;
    baseDistance = Math.max(size.x, size.y, size.z) * (index === 0 ? 1.27 : 1.77);
    distance = baseDistance;
    if (index === 0) focus.set(0, 1.1, -.45);
    if (witness) { focus.x -= .35; baseDistance *= 1.3; distance = baseDistance; }
    placeCamera();
    local.textContent = position;
    nome.textContent = title;
    funcao.textContent = description;
    buttons.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    changeMap(false);
  });
  list.append(button);
  return button;
});

let lastPointer;
canvas.addEventListener("pointerdown", event => {
  canvas.setPointerCapture(event.pointerId);
  lastPointer = [event.clientX, event.clientY];
});
canvas.addEventListener("pointermove", event => {
  if (!lastPointer) return;
  yaw -= (event.clientX - lastPointer[0]) * .009;
  pitch = T.MathUtils.clamp(pitch + (event.clientY - lastPointer[1]) * .009, -.25, 1.5);
  lastPointer = [event.clientX, event.clientY];
  placeCamera();
});
for (const event of ["pointerup", "pointercancel"]) {
  canvas.addEventListener(event, () => { lastPointer = undefined; });
}
canvas.addEventListener("wheel", event => {
  event.preventDefault();
  distance = T.MathUtils.clamp(distance * Math.exp(event.deltaY * .0015), baseDistance * .45, baseDistance * 2.5);
  placeCamera();
}, { passive: false });
rever.addEventListener("click", () => { playedAt = performance.now(); });
planta.addEventListener("click", () => changeMap(mapa.hidden));
new ResizeObserver(resize).observe(palco);
resize();
const chosen = models.findIndex(([id]) => id === location.hash.slice(1));
buttons[Math.max(0, chosen)].click();
renderer.setAnimationLoop(() => {
  if (witness && playedAt !== undefined) {
    const time = Math.min(4, (performance.now() - playedAt) / 1000);
    witness.pose(time, false, false);
    if (time === 4) playedAt = undefined;
  }
  if (mapa.hidden) renderer.render(scene, camera);
});
