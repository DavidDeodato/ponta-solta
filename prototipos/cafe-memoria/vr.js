import * as T from "../../demo/assets/three.module.min.js";
import { buildShop, buildWitness } from "./padaria.js";
export { prepararSalaoEntreQuadros } from "./padaria.js";
import { moverNoCafe } from "./percurso.js";
import { criarXicaraPires } from "./mesa-v2.js";
import { createHandInteraction } from "./maos-xr.js";
import { criarInvestigacao } from "./investigacao.js";
import { criarTestemunha } from "./testemunha.js";
import { animarSalao } from "./salao-cafe.js";
import { criarFisica } from "./fisica.js";
import { criarSons } from "./sons-memoria.js";
import { criarCenaCafe } from "./cena-cafe.js";

import { criarTransicaoDeMemoria } from "../hospital/transicao-memoria.js";
import { criarGiroXR } from "../giro-xr.js";

export function prepararCafe(rendererCompartilhado,{
  revelarMemoria=false,interfaceCafe=document,canvasCafe=interfaceCafe.querySelector("#cafe"),medicaoXR=null,salao=null
}={}) {
const canvas = canvasCafe;
const enter = interfaceCafe.querySelector("#enter");
const status = interfaceCafe.querySelector("#status");
const replay = interfaceCafe.querySelector("#replay");
const buttons = [...interfaceCafe.querySelectorAll("[data-spot]")];
const renderer = rendererCompartilhado ?? new T.WebGLRenderer({ canvas, antialias: true });
if (!rendererCompartilhado) {
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType("local-floor");
renderer.xr.setFramebufferScaleFactor(.85);
}

const scene = salao ?? new T.Scene();
const transicao=revelarMemoria?criarTransicaoDeMemoria(scene,1):null;
const olhosDaTransicao=new T.Vector3();
let revelando=revelarMemoria;
scene.background = new T.Color(0xc7afc6);
scene.fog = new T.FogExp2(0xbfa7bf, .019);
if (!salao) buildShop(scene);
const witness = criarTestemunha(scene, -.70);
const sun = new T.DirectionalLight(0xffe1c7, 1.45);
sun.position.set(-4.5, 7, 4);
scene.add(sun, new T.HemisphereLight(0xffede4, 0xb89cc8, 1.65));

const rig = new T.Group();
rig.name = "Jogador do café";
const giro = criarGiroXR(rig);
const camera = new T.PerspectiveCamera(63, 1, .05, 70);
rig.add(camera);
scene.add(rig);
const spots = [
  { name: "Entrada", x: -1.05, z: 4.65, yaw: -.21 },
  { name: "Mesas", x: -2.64, z: .58, yaw: .85 },
  { name: "Cadeira", x: .96, z: 1.08, yaw: .52 },
];
let active = 0;
let replayStart = null;
let replayTime = 0;
let lastFrame = null;
let posicionarNaEntrada = true;
let alturaHerdada = false;
const trackedHead = new T.Vector3();
const orientacao = new T.Quaternion();
const frente = new T.Vector3();
const destino = new T.Vector3();
const handTable = { x: -3.57, z: .40, y: .879, radius: .50 };
const handCup = criarXicaraPires({ comPires: false });
handCup.position.set(-3.10, handTable.y, .50);
handCup.scale.setScalar(1.25);
handCup.rotation.y = -.4;
scene.add(handCup);
const hands = createHandInteraction(rig, handCup, handTable, canvas);

function andar(session, pose, dt) {
  if (session.visibilityState !== "visible") return;
  for (const source of session.inputSources) {
    if (source.handedness !== "left" || source.gamepad?.mapping !== "xr-standard") continue;
    const side = source.gamepad.axes[2] ?? 0;
    const advance = -(source.gamepad.axes[3] ?? 0);
    const magnitude = Math.hypot(side, advance);
    if (magnitude <= .18) return;

    orientacao.copy(pose.transform.orientation);
    frente.set(0, 0, -1).applyQuaternion(orientacao).applyQuaternion(rig.quaternion);
    frente.y = 0;
    if (frente.lengthSq() < .001) return;
    frente.normalize();
    const speed = 1.25 * dt * (Math.min(1, magnitude) - .18) / (.82 * magnitude);
    const x = rig.position.x + trackedHead.x;
    const z = rig.position.z + trackedHead.z;
    moverNoCafe(x, z, (frente.x * advance - frente.z * side) * speed,
      (frente.z * advance + frente.x * side) * speed, destino);
    rig.position.set(destino.x - trackedHead.x, rig.position.y, destino.z - trackedHead.z);
    canvas.dataset.posicaoX = destino.x.toFixed(3);
    canvas.dataset.posicaoZ = destino.z.toFixed(3);
    return;
  }
}

function sign(text, width) {
  const image = document.createElement("canvas");
  image.width = 512;
  image.height = 140;
  const ctx = image.getContext("2d");
  ctx.fillStyle = "#2a2039";
  ctx.fillRect(0, 0, 512, 140);
  ctx.strokeStyle = "#ffc974";
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 6, 500, 128);
  ctx.fillStyle = "#ffe5ae";
  ctx.font = "bold 50px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 70);
  const texture = new T.CanvasTexture(image);
  texture.colorSpace = T.SRGBColorSpace;
  const sprite = new T.Sprite(new T.SpriteMaterial({ map: texture }));
  sprite.scale.set(width, width * 140 / 512, 1);
  return sprite;
}

const targets = spots.map((spot, index) => {
  const ring = new T.Mesh(new T.RingGeometry(.29, .37, 32),
    new T.MeshBasicMaterial({ color: 0xffcf78, side: T.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(spot.x, .015, spot.z);
  const pad = new T.Mesh(new T.CircleGeometry(.38, 32),
    new T.MeshBasicMaterial({ color: 0x7659be, opacity: .38, transparent: true, side: T.DoubleSide }));
  pad.rotation.copy(ring.rotation);
  pad.position.set(spot.x, .012, spot.z);
  const title = sign(spot.name, .85);
  title.position.set(spot.x, .27, spot.z);
  for (const target of [pad, title]) target.userData.spot = index;
  // Sem marcadores de teleporte no chão: o jogador anda pelo café.
  spot.indicators = [];
  return [];
}).flat();

const sons = criarSons();
const cena = criarCenaCafe(scene);
const fisica = criarFisica({ scene, hands, canvas, sons });
const investigacao = criarInvestigacao({ scene, rig, camera, witness, hands, canvas, renderer, fisica, cena, sons });
fisica.registrar(handCup, { material: "ceramica", quebravel: true, cafe: true });
window.__cafe = { investigacao, fisica, cena, camera, rig, scene, witness };
let ultimoPC = performance.now();

function goTo(index) {
  active = index;
  const spot = spots[index];
  if (renderer.xr.isPresenting) {
    rig.position.set(spot.x - trackedHead.x, rig.position.y, spot.z - trackedHead.z);
  } else {
    rig.rotation.y = 0;
    rig.position.set(spot.x, 0, spot.z);
    camera.position.set(0, 1.62, 0);
    camera.rotation.set(-.10, spot.yaw, 0, "YXZ");
  }
  spots.forEach((item, number) => {
    for (const indicator of item.indicators) indicator.visible = !renderer.xr.isPresenting && number !== index;
    buttons[number].setAttribute("aria-pressed", String(number === index));
  });
  canvas.dataset.ponto = spot.name;
  canvas.dataset.posicaoX = String(spot.x);
  canvas.dataset.posicaoZ = String(spot.z);
}

function play() {
  investigacao.reproduzir();
  canvas.dataset.replay = "playing";
}

const ray = new T.Raycaster();
const mouse = new T.Vector2();

function pick() {
  const candidates = targets.filter(object => object.visible);
  return ray.intersectObjects(candidates, false)[0];
}

function select(hit) {
  if (!hit) return;
  goTo(hit.object.userData.spot);
}

function resize() {
  if (renderer.xr.isPresenting) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false);
}
let alvoDePrevia;
async function aquecer(aposQuadro) {
  const entrada=spots[0];
  camera.position.set(0,1.62,0);
  camera.rotation.y=entrada.yaw;
  rig.position.set(entrada.x,0,entrada.z);
  const usadas=new Set();
  scene.traverse(obj=>{
    if(!obj.isMesh&&!obj.isSprite)return;
    for(const mat of [].concat(obj.material||[])){
      for(const valor of Object.values(mat))if(valor?.isTexture)usadas.add(valor);
    }
  });
  let inicioLote=performance.now();
  for(const tex of usadas){
    renderer.initTexture(tex);
    if(performance.now()-inicioLote>=3){
      await aposQuadro();
      inicioLote=performance.now();
    }
  }
  await renderer.compileAsync(scene,camera);
  // O alvo de 96 px e o dos olhos usam programas diferentes de cor. Preparar
  // ambos permite continuar desenhando o hospital enquanto o driver compila.
  await aposQuadro(()=>{
    const destino=renderer.getRenderTarget();
    alvoDePrevia=new T.WebGLRenderTarget(96,96);
    try{
      renderer.setRenderTarget(alvoDePrevia);
      return renderer.compileAsync(scene,camera);
    }finally{
      renderer.setRenderTarget(destino);
    }
  });
}
function renderizarPrevia() {
  const previa = alvoDePrevia;
  const destino = renderer.getRenderTarget();
  const xrAtivo = renderer.xr.enabled;
  try {
    renderer.xr.enabled = false;
    renderer.setRenderTarget(previa);
    witness.pose(0, false, false);
    renderer.render(scene, camera);
  } finally {
    renderer.setRenderTarget(destino);
    renderer.xr.enabled = xrAtivo;
    previa.dispose();
  }
}
function iniciar(referenciaXR) {
alturaHerdada = referenciaXR !== undefined;
if(transicao){
  transicao.para(0,matchMedia("(prefers-reduced-motion: reduce)").matches?0:560).then(()=>{revelando=false});
}
if(renderer.xr.isPresenting){
  rig.rotation.y = referenciaXR?.yaw ?? 0;
  rig.position.y = referenciaXR?.altura ?? 0;
  camera.position.set(0,0,0);
  camera.rotation.set(0,0,0);
}
resize();
addEventListener("resize", resize);
goTo(0);

let dragStart;
canvas.addEventListener("pointerdown", event => {
  investigacao.destravarAudio();
  let consumido = null;
  if (!renderer.xr.isPresenting) {
    mouse.set(event.clientX * 2 / innerWidth - 1, 1 - event.clientY * 2 / innerHeight);
    ray.setFromCamera(mouse, camera);
    consumido = investigacao.cliquePC(ray) || (fisica.cliquePC(ray, camera) ? "consumido" : null);
  }
  dragStart = { x: event.clientX, y: event.clientY, moved: false, consumido };
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove", event => {
  if (!dragStart || renderer.xr.isPresenting) return;
  const dx = event.clientX - dragStart.x;
  const dy = event.clientY - dragStart.y;
  if (dragStart.consumido === "alca") { investigacao.arrastePC(dx); dragStart = { ...dragStart, x: event.clientX, y: event.clientY, moved: true }; return; }
  if (dragStart.consumido) return;
  if (!dragStart.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
  camera.rotation.y -= dx * .005;
  camera.rotation.x = T.MathUtils.clamp(camera.rotation.x - dy * .005, -1.48, 1.48);
  dragStart = { x: event.clientX, y: event.clientY, moved: true };
});
canvas.addEventListener("pointerup", event => {
  investigacao.soltarPC();
  if (dragStart && !dragStart.moved && !dragStart.consumido && !renderer.xr.isPresenting) {
    mouse.set(event.clientX * 2 / innerWidth - 1, 1 - event.clientY * 2 / innerHeight);
    ray.setFromCamera(mouse, camera);
    select(pick());
  }
  dragStart = null;
});
canvas.addEventListener("pointercancel", () => { dragStart = null; investigacao.soltarPC(); fisica.soltarPC(); });
buttons.forEach((button, index) => button.addEventListener("click", () => {if(!renderer.xr.isPresenting)goTo(index)}));
replay.addEventListener("click",()=>{if(!renderer.xr.isPresenting)play()});

async function checkVR() {
  try {
    const supported = isSecureContext && await navigator.xr?.isSessionSupported("immersive-vr");
    enter.disabled = !supported;
    status.textContent = supported ? "Pronto para entrar." : "Use os botões abaixo pra explorar no PC.";
  } catch {
    status.textContent = "O navegador não conseguiu verificar o modo VR.";
  }
}
checkVR();

renderer.xr.addEventListener("sessionend", () => {
  lastFrame = null;
  posicionarNaEntrada = true;
  alturaHerdada = false;
  giro.reset();
  hands.reset();
  investigacao.soltarControles();
  resize();
  goTo(active);
  enter.disabled = false;
  status.textContent = "Sessão VR encerrada.";
  if(medicaoXR){
    const link=document.createElement("a");
    link.href=new URL("../hospital/medicao.html",import.meta.url);
    link.textContent="Ver medição desta sessão";
    link.style.color="inherit";
    status.append(" ",link);
  }
});

enter.addEventListener("click", async () => {
  enter.disabled = true;
  investigacao.destravarAudio();
  let session;
  try {
    session = await navigator.xr.requestSession("immersive-vr", {
      requiredFeatures: ["local-floor"],
    });
    camera.position.set(0, 0, 0);
    camera.rotation.set(0, 0, 0);
    await renderer.xr.setSession(session);
    lastFrame = null;
    status.textContent = "Sessão VR ativa.";
  } catch (error) {
    if (session) await session.end().catch(() => {});
    goTo(active);
    enter.disabled = false;
    status.textContent = "Não deu pra entrar em VR (" + error.name + ").";
  }
});

const cabecaXR = new T.Vector3(), cabecaXRQ = new T.Quaternion(), quatXR = new T.Quaternion();
renderer.setAnimationLoop((time, frame) => {
  if (frame && renderer.xr.isPresenting) {
    const space = renderer.xr.getReferenceSpace();
    const pose = frame.session.visibilityState === "visible" ? frame.getViewerPose(space) : null;
    medicaoXR?.quadro(time,frame,revelando?"Entrada na memória":"Café",!!pose);
    const dt = lastFrame === null ? 0 : T.MathUtils.clamp((time - lastFrame) / 1000, 0, .05);
    giro.atualizar(frame, pose?.transform, !revelando);
    if (pose) {
      trackedHead.copy(pose.transform.position).applyQuaternion(rig.quaternion);
      if (posicionarNaEntrada) {
        if (!alturaHerdada) rig.position.y = Math.max(0, 1.48 - trackedHead.y);
        goTo(active);
        posicionarNaEntrada = false;
      } else {
        if(!revelando)andar(frame.session, pose, dt);
      }
      lastFrame = time;
    } else {
      lastFrame = null;
    }
    if (pose) {
      hands.update(frame, space, dt);
      const o = pose.transform.orientation;
      cabecaXR.copy(trackedHead).add(rig.position);
      cabecaXRQ.copy(rig.quaternion).multiply(quatXR.set(o.x, o.y, o.z, o.w));
      investigacao.quadro(dt, { frame, space, headPos: cabecaXR, headQuat: cabecaXRQ });
      fisica.atualizar(dt); cena.atualizar(dt, cabecaXR);
    }
  } else {
    const agora = performance.now();
    const dtPC = Math.min(.05, (agora - ultimoPC) / 1000);
    investigacao.quadro(dtPC); fisica.atualizar(dtPC);
    cena.atualizar(dtPC, camera.getWorldPosition(cabecaXR));
    ultimoPC = agora;
  }
  animarSalao(time / 1000);
  if(transicao){
    if(frame)olhosDaTransicao.copy(trackedHead).add(rig.position);
    else camera.getWorldPosition(olhosDaTransicao);
    transicao.atualizar(time,olhosDaTransicao);
    canvas.dataset.revelandoMemoria=revelando?"sim":"nao";
  }
  renderer.render(scene, camera);
});

}
return {aquecer,renderizarPrevia,iniciar};
}
if (document.querySelector("#cafe")) prepararCafe().iniciar();
