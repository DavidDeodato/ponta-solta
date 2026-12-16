import { criarInstabilidade } from "../efeitos-memoria/instabilidade.js";
import { criarEntrada } from "../efeitos-memoria/entrada.js";
import { criarFinale } from "../efeitos-memoria/finale.js";
import { criarDetalhes } from "../efeitos-memoria/detalhes.js";
import { completa } from "../efeitos-memoria/conclusao.js";
import { criarMarcador } from "../efeitos-memoria/colapso/marcador.js";
import { criarCostura } from "../efeitos-memoria/colapso/costura.js";
import * as T from "../../demo/assets/three.module.min.js";
import { buildShop, buildWitness } from "./padaria.js";
export { prepararSalaoEntreQuadros } from "./padaria.js";
import { criarCaminhadaCafe } from "./percurso.js";
import { criarPortaRua } from "./porta-rua.js";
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
import { criarArquivo } from "../memoria/arquivo.js";

export function prepararCafe(rendererCompartilhado,{
  revelarMemoria=false,interfaceCafe=document,canvasCafe=interfaceCafe.querySelector("#cafe"),medicaoXR=null,salao=null,perfis=null
}={}) {
const canvas = canvasCafe;
const enter = interfaceCafe.querySelector("#enter");
const inicio = interfaceCafe.querySelector("#menu-cafe");
if(inicio)inicio.href = new URL("../../index.html",import.meta.url);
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
const envelope=transicao ? scene.children.at(-1) : null;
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
const sons = criarSons();
const portaRua = criarPortaRua({scene,canvas,sons});
const caminhada = criarCaminhadaCafe(rig,camera,canvas,witness.chair,portaRua);
const eventos = new AbortController();
const ouvir = (alvo,tipo,fn)=>alvo.addEventListener(tipo,fn,{signal:eventos.signal});
const handTable = { x: -3.57, z: .40, y: .879, radius: .50 };
const handCup = criarXicaraPires({ comPires: false });
handCup.position.set(-3.10, handTable.y, .50);
handCup.scale.setScalar(1.25);
handCup.rotation.y = -.4;
scene.add(handCup);
const hands = createHandInteraction(rig, handCup, handTable, canvas);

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
  ctx.fillText(text, 256, 70, 466);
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

const cena = criarCenaCafe(scene);
const fisica = criarFisica({ scene, rig, hands, canvas, sons });
const investigacao = criarInvestigacao({ scene, rig, camera, witness, hands, canvas, renderer, fisica, cena, sons });
const marcador=criarMarcador({scene,investigacao});
const costura=criarCostura({witness,investigacao});
const detalhes = criarDetalhes({scene,investigacao,witness,lote:3});
const arquivo = criarArquivo(perfis);
let tempoInvestigado=0;
const finale = criarFinale({interfaceCafe,scene,rig,camera,renderer,canvas,investigacao,hands,sons,sign,
  tempoAtivo:()=>tempoInvestigado,
  aoReconstruir:()=>{
    if(completa(investigacao.estado)) arquivo.registrar("cafe",investigacao.notas());
    perfis?.avancar("poscafe");
  }, aoRetornar:continuarNaBancada});
const entrada = criarEntrada({scene,ignorar:obj=>obj===rig || obj===envelope});
const emEnsaio=new URLSearchParams(location.search).get("ensaio")==="1";
const pedido=Number(new URLSearchParams(location.search).get("tensao") ?? 480);
const limite=Number.isFinite(pedido) && pedido>=0 ? pedido : 480;
const situacao={pistas:0,falhas:0,maos:hands.estados()};
let instabilidade=null, interrompida=false, encerrado=false;
if(limite>0){
    instabilidade=criarInstabilidade({scene,camera,renderer,rig,canvas,
      duracao:T.MathUtils.clamp(limite,12,3600),aoColapsar(){
        interrompida=true;
        document.body.classList.add("colapso");
        investigacao.suspender();
        fisica.soltarPC();
        caminhada.limpar();
        sons.volume(.13);
        canvas.dataset.tensao="colapso";
      }});
    canvas.dataset.duracaoMemoria=String(T.MathUtils.clamp(limite,12,3600));
    canvas.dataset.tensao="espera";
}
function tempoNaMemoria(dt,cabeca,direcao){
  if(entrada.ativo || revelando || document.hidden)return;
  const e=investigacao.estado;
  if(e.introAberta)return;
  if(!interrompida && !finale.ativo && !completa(e))tempoInvestigado+=dt;
  if(!instabilidade)return;
  if(finale.ativo || completa(e)){
    instabilidade.encerrar();
    instabilidade=null;
    canvas.dataset.tensao="concluida";
    return;
  }
  situacao.pistas=e.pistas.size;
  situacao.falhas=e.falhas.size;
  instabilidade.atualizar(interrompida?0:dt,cabeca,direcao,situacao);
  const valor=String(Math.ceil(instabilidade.restante));
  if(canvas.dataset.segundos!==valor)canvas.dataset.segundos=valor;
  if(instabilidade.colapsou)return;
  if(interrompida){
    interrompida=false;
    investigacao.retomar();
    document.body.classList.remove("colapso");
    caminhada.limpar();
    sons.volume(1);
  }
  if(canvas.dataset.tensao!=="ativa")canvas.dataset.tensao="ativa";
}
const reverEntrada=interfaceCafe.querySelector("#reverEntrada");
const placaEntrada=sign("Rever entrada",.23);
placaEntrada.name="Rever entrada";
placaEntrada.position.set(.54,1.10,-.45);
placaEntrada.visible=false;
scene.add(placaEntrada);
const pesEntrada=new T.Vector3(), frenteEntrada=new T.Vector3();
const cartoesEntrada=scene.children.filter(o=>o.material?.map?.image?.width===1024 && o.material.map.image.height===480);
const visiveisEntrada=new Set();
const escuroXR=new T.Scene();
escuroXR.background=new T.Color(0x100e18);
let esperaPose=true, primeiroQuadro=true, tocavaEntrada=false;
function iniciarEntrada(olhos,rotacao){
  if(finale.ativo||interrompida)return;
  for(const o of cartoesEntrada){if(o.visible)visiveisEntrada.add(o);o.visible=false}
  placaEntrada.visible=false;reverEntrada.hidden=true;
  frenteEntrada.set(0,0,-1).applyQuaternion(rotacao);frenteEntrada.y=0;
  if(frenteEntrada.lengthSq()<.0001)frenteEntrada.set(0,0,-1);
  const alturaOlhos=olhos.y;frenteEntrada.normalize();pesEntrada.set(olhos.x,0,olhos.z);
  entrada.iniciar(pesEntrada,frenteEntrada,alturaOlhos);
  primeiroQuadro=true;
  canvas.dataset.entrada="formando";document.body.classList.add("formando");
}
function atualizarEntrada(dt){
  if(!entrada.ativo)return;
  entrada.atualizar(primeiroQuadro?0:dt);primeiroQuadro=false;
  if(!entrada.ativo){
    for(const o of visiveisEntrada)o.visible=true;
    visiveisEntrada.clear();
    canvas.dataset.entrada="pronta";document.body.classList.remove("formando");
    placaEntrada.visible=emEnsaio;reverEntrada.hidden=!emEnsaio;
  }
}
function iniciarEntradaPC(){
  iniciarEntrada(camera.getWorldPosition(pesEntrada),camera.getWorldQuaternion(orientacao));
}
reverEntrada.onclick=iniciarEntradaPC;
fisica.registrar(handCup, { material: "ceramica", quebravel: true, cafe: true });
window.__cafe = { investigacao, fisica, cena, camera, rig, scene, witness, finale, entrada, renderer, portaRua };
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
ouvir(window,"resize",resize);
goTo(0);
if(!renderer.xr.isPresenting)iniciarEntradaPC();

let dragStart;
ouvir(canvas,"pointerdown", event => {
  investigacao.destravarAudio();
  let consumido = null;
  if (!renderer.xr.isPresenting) {
    mouse.set(event.clientX * 2 / innerWidth - 1, 1 - event.clientY * 2 / innerHeight);
    ray.setFromCamera(mouse, camera);
    if(interrompida){
      instabilidade?.clicar(ray);
      dragStart=null;
      return;
    }
    if(!entrada.ativo && !finale.ativo) consumido = portaRua.clicar(ray) || investigacao.cliquePC(ray) || (fisica.cliquePC(ray, camera) ? "consumido" : null);
  }
  dragStart = { x: event.clientX, y: event.clientY, moved: false, consumido };
  canvas.setPointerCapture(event.pointerId);
});
ouvir(canvas,"pointermove", event => {
  if (!dragStart || renderer.xr.isPresenting || interrompida) return;
  const dx = event.clientX - dragStart.x;
  const dy = event.clientY - dragStart.y;
  if (dragStart.consumido === "alca") { investigacao.arrastePC(dx); dragStart = { ...dragStart, x: event.clientX, y: event.clientY, moved: true }; return; }
  if (dragStart.consumido) return;
  if (!dragStart.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
  camera.rotation.y -= dx * .005;
  camera.rotation.x = T.MathUtils.clamp(camera.rotation.x - dy * .005, -1.48, 1.48);
  dragStart = { x: event.clientX, y: event.clientY, moved: true };
});
ouvir(canvas,"pointerup", event => {
  investigacao.soltarPC();
  if (dragStart && !dragStart.moved && !dragStart.consumido && !renderer.xr.isPresenting) {
    mouse.set(event.clientX * 2 / innerWidth - 1, 1 - event.clientY * 2 / innerHeight);
    ray.setFromCamera(mouse, camera);
    select(pick());
  }
  dragStart = null;
});
ouvir(canvas,"pointercancel", () => { dragStart = null; investigacao.soltarPC(); fisica.soltarPC(); });
buttons.forEach((button, index) => button.addEventListener("click", () => {if(!interrompida && !entrada.ativo && !finale.ativo && !renderer.xr.isPresenting)goTo(index)}));
replay.addEventListener("click",()=>{if(!interrompida && !entrada.ativo && !finale.ativo && !renderer.xr.isPresenting)play()});

async function checkVR() {
  try {
    const supported = isSecureContext && await navigator.xr?.isSessionSupported("immersive-vr");
    enter.disabled = !supported;
    enter.hidden = !supported;
    status.textContent = supported ? "Pronto para entrar." : "WASD para andar. Arraste para olhar e clique para investigar.";
  } catch {
    status.textContent = "O navegador não conseguiu verificar o modo VR.";
  }
}
checkVR();

function iniciarXR(){esperaPose=true;caminhada.limpar()}
function encerrarXR(){
  caminhada.limpar();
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
}
renderer.xr.addEventListener("sessionstart",iniciarXR);
renderer.xr.addEventListener("sessionend",encerrarXR);
eventos.signal.addEventListener("abort",()=>{
  renderer.xr.removeEventListener("sessionstart",iniciarXR);
  renderer.xr.removeEventListener("sessionend",encerrarXR);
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
let anteriorEfeito=null;
// Cada figurante conserva a pose que tinha no instante em que a frente o atingiu.
const figurantes=["Cliente lendo","Cliente à mesa","Barista do balcão"].map(nome=>scene.getObjectByName(nome)).filter(Boolean);
const posesFixadas=new Map();
function animarFigurantes(t) {
  if(!finale.ativo){animarSalao(t);return}
  for(const ator of figurantes){
    if(!finale.congelou(ator)){posesFixadas.delete(ator);continue}
    if(!posesFixadas.has(ator)){
      const pose=[];
      ator.traverse(no=>{if(no.children.length || no.isBone)pose.push([no,no.position.clone(),no.quaternion.clone()])});
      posesFixadas.set(ator,pose);
    }
  }
  if(figurantes.length && posesFixadas.size===figurantes.length)return;
  animarSalao(t);
  for(const pose of posesFixadas.values())for(const [no,pos,rot] of pose){no.position.copy(pos);no.quaternion.copy(rot)}
}
renderer.setAnimationLoop((time, frame) => {
  // A sessão vem do hospital. Religar o loop com o XR já ativo também
  // pode acordar o RAF da janela. Só a vista em uso deve avançar a memória.
  if(encerrado || renderer.xr.isPresenting!==Boolean(frame))return;
  const deltaEfeito=anteriorEfeito===null?0:T.MathUtils.clamp((time-anteriorEfeito)/1000,0,.25);
  anteriorEfeito=time;
  if(!entrada.ativo)finale.quadro(deltaEfeito);
  detalhes(deltaEfeito,!entrada.ativo && !finale.ativo && !interrompida);
  if(finale.ativo)placaEntrada.visible=false;
  if (frame && renderer.xr.isPresenting) {
    const space = renderer.xr.getReferenceSpace();
    const pose = frame.session.visibilityState === "visible" ? frame.getViewerPose(space) : null;
    medicaoXR?.quadro(time,frame,revelando||esperaPose||entrada.ativo?"Entrada na memória":finale.ativo?"Onda do café":"Café",!!pose);
    const dt = lastFrame === null ? 0 : T.MathUtils.clamp((time - lastFrame) / 1000, 0, .05);
    giro.atualizar(frame, pose?.transform, !revelando&&!entrada.ativo&&!finale.ativo&&!interrompida);
    if (pose) {
      trackedHead.copy(pose.transform.position).applyQuaternion(rig.quaternion);
      if (posicionarNaEntrada) {
        if (!alturaHerdada) rig.position.y = Math.max(0, 1.48 - trackedHead.y);
        goTo(active);
        posicionarNaEntrada = false;
      } else {
        if(!revelando && !entrada.ativo && !finale.ativo && !interrompida)caminhada.xr(frame.session,pose,trackedHead,dt);
      }
      lastFrame = time;
    } else {
      if(esperaPose){renderer.render(escuroXR,camera);return}
      hands.update(frame,null);
      fisica.atualizar(0);
      if(hands.estados().every(h=>!h.closed))investigacao.soltarControles();
      lastFrame = null;
    }
    if (pose) {
      hands.update(frame, space, dt);
      const o = pose.transform.orientation;
      cabecaXR.copy(trackedHead).add(rig.position);
      cabecaXRQ.copy(rig.quaternion).multiply(quatXR.set(o.x, o.y, o.z, o.w));
      if(esperaPose){esperaPose=false;iniciarEntrada(cabecaXR,cabecaXRQ)}
      if(placaEntrada.visible){
        const tocando=hands.estados().some(h=>h.frameReady && h.tip.distanceToSquared(placaEntrada.position)<.0064);
        if(tocando && !tocavaEntrada)iniciarEntrada(cabecaXR,cabecaXRQ);
        tocavaEntrada=tocando;
      }
      atualizarEntrada(deltaEfeito);
      if(!entrada.ativo && !interrompida){
        if(!finale.ativo)portaRua.atualizar(dt,cabecaXR,hands.estados());
        if(!finale.congelou(witness.actor)) investigacao.quadro(dt, { frame, space, headPos: cabecaXR, headQuat: cabecaXRQ });
        if(!finale.congelou(handCup)) fisica.atualizar(dt);
        if(!finale.congelou(cena.pistas.relogio)) cena.atualizar(dt, cabecaXR);
      }
      tempoNaMemoria(deltaEfeito,cabecaXR,cabecaXRQ);
    }
  } else {
    const agora = performance.now();
    const dtPC = Math.min(.05, (agora - ultimoPC) / 1000);
    atualizarEntrada(deltaEfeito);
    if(!entrada.ativo && !interrompida){
      if(!finale.ativo){
        caminhada.pc(dtPC);
        portaRua.atualizar(dtPC,camera.getWorldPosition(cabecaXR));
      }
      if(!finale.congelou(witness.actor)) investigacao.quadro(dtPC);
      if(!finale.congelou(handCup)) fisica.atualizar(dtPC);
      if(!finale.congelou(cena.pistas.relogio)) cena.atualizar(dtPC, camera.getWorldPosition(cabecaXR));
    }
    tempoNaMemoria(deltaEfeito,camera.getWorldPosition(cabecaXR),camera.getWorldQuaternion(cabecaXRQ));
    ultimoPC = agora;
  }
  if(!frame)camera.getWorldPosition(cabecaXR);
  sons.atualizar?.(deltaEfeito,{cabeca:cabecaXR,pausa:!investigacao.estado.loop,
    revelacao:investigacao.estado.corrigido||finale.ativo,canvas});
  marcador.atualizar(deltaEfeito,!entrada.ativo && !finale.ativo && !interrompida);
  costura.atualizar(deltaEfeito,!entrada.ativo && !finale.ativo && !interrompida);
  if(!entrada.ativo && !interrompida)animarFigurantes(time / 1000);
  if(transicao){
    if(frame)olhosDaTransicao.copy(trackedHead).add(rig.position);
    else camera.getWorldPosition(olhosDaTransicao);
    transicao.atualizar(time,olhosDaTransicao);
    canvas.dataset.revelandoMemoria=revelando?"sim":"nao";
  }
  renderer.render(scene, camera);
});

}
async function continuarNaBancada(){
  const { iniciarCampanha, liberarCena } = await import("../campanha.js");
  await iniciarCampanha({etapa:"poscafe",canvas,renderer,perfis,arquivo,medicaoXR,antesDeEntrar(){
    renderer.setAnimationLoop(null);
    encerrado=true;
    instabilidade?.encerrar();
    marcador.encerrar();
    costura.encerrar();
    eventos.abort();
    caminhada.encerrar();
    portaRua.encerrar();
    finale.encerrar();
    investigacao.suspender();
    hands.reset();
    sons.ambiente(false);
    sons.fragmento(false);
    sons.encerrar();
    liberarCena(scene);
    delete window.__cafe;
    document.querySelector('link[href$="vr.css"]')?.remove();
  }});
}
return {aquecer,renderizarPrevia,iniciar};
}
if (document.querySelector("#cafe")) prepararCafe().iniciar();
