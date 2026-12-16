import { agora, pausarRelogio, retomarRelogio } from "./relogio.js";
import * as T from "../../demo/assets/three.module.min.js";
import { criarQuarto } from "./quarto.js";
import { criarMedica } from "./medica.js";
import { createGlove, indexTip, joints, poses } from "../cafe-memoria/luva-xr.js";

import { criarDirecaoNPC } from "./direcao-npc.js";
import { dirigirDespertar } from "./despertar.js";
import { montarTelefone } from "./telefone-interacao.js";
import { criarPercurso } from "./percurso.js";
import { criarAlaExperimental } from "./ala-experimental.js";

import { criarPortaHospital } from "./porta.js";


import { criarTransicaoDeMemoria } from "./transicao-memoria.js";
import { criarTreino } from "./treino.js";
import { criarPrologo } from "./prologo.js";
import { criarPerfis } from "./perfis.js";

const canvas = document.querySelector("#hospital");
const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType("local-floor");
renderer.xr.setFramebufferScaleFactor(.85);
let medicaoXR;
if(new URLSearchParams(location.search).get("medir")==="1"){
  try{
    const {criarMedicaoXR}=await import("./medicao-xr.js");
    medicaoXR=criarMedicaoXR(renderer);
  }catch(erro){
    const aviso=document.createElement("p");
    aviso.textContent="A medição não carregou. Recarregue para medir ou entre para jogar.";
    document.querySelector(".entrada-conteudo").append(aviso);
    console.warn("Medição XR indisponível.",erro);
  }
}
const scene = new T.Scene();
scene.background = new T.Color(0x9584ab);
const rig = new T.Group();
const camera = new T.PerspectiveCamera(65, 1, .035, 65);
scene.add(rig);
scene.add(new T.HemisphereLight(0xffeddb,0xad91ae,1.7));
const key = new T.DirectionalLight(0xffdebf,1.15);
key.position.set(-2,4,2);scene.add(key);
rig.add(camera);
// Pose central só para interação e direção: as matrizes dos olhos pertencem ao WebXR.
const observadorXR = new T.PerspectiveCamera(75,1,.035,65);
criarQuarto(scene);
const transicao=criarTransicaoDeMemoria(scene);
const olhosDaTransicao=new T.Vector3();
const targets = [];
const porta=criarPortaHospital(scene,canvas,targets);
const percurso=criarPercurso(scene,rig,camera,canvas,porta);
const ala=criarAlaExperimental(scene,targets,canvas,percurso,porta,begin);
const leitor=ala.leitor;
const ajudaCartucho=document.querySelector("#ajuda-cartucho");
const relogio=()=>agora()/1000;
const disponivel=target=>target.parent.visible && target.parent.userData.habilitado!==false;
const clicaveis=()=>targets.filter(t=>disponivel(t) && (!percurso.andando || t!==rosto));

const cream = "#ffdfad";
function screen(name, width, height, x, y, z, pitch, yaw) {
  const group = new T.Group();
  group.position.set(x,y,z);
  group.rotation.set(pitch,yaw,0,"YXZ");
  const frame = new T.Mesh(new T.BoxGeometry(width+.018,height+.018,.026),new T.MeshStandardMaterial({color:name==="telefone"?0xf07964:0x4b3658}));
  group.add(frame);
  const art = document.createElement("canvas");
  art.width = 768; art.height = Math.round(768*height/width);
  const texture = new T.CanvasTexture(art);
  texture.colorSpace = T.SRGBColorSpace;
  const face = new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:texture}));
  face.position.z=.014;
  group.add(face);
  scene.add(group);
  group.userData.action=name;
  targets.push(frame);

  let ultimo;
  function desenhar(modo) {
    if(modo===ultimo)return;
    ultimo=modo;
    const c=art.getContext("2d"),w=art.width,h=art.height;
    c.fillStyle="#203038";c.fillRect(0,0,w,h);
    c.lineCap="round";c.lineJoin="round";
    if(modo==="fragmentos" || modo==="hipotese"){
      const completar=modo==="hipotese";
      c.fillStyle=completar?"#ffba91":"#aee6cf";c.font="bold 66px system-ui";
      c.fillText(completar?"Hipótese":"Fragmentos",49,92);
      // Dois trechos do mesmo movimento. A curva intermediária é só uma leitura possível.
      c.strokeStyle="#aee6cf";c.lineWidth=17;
      c.beginPath();c.moveTo(54,306);c.bezierCurveTo(120,306,144,193,237,202);c.stroke();
      c.beginPath();c.moveTo(492,295);c.bezierCurveTo(555,321,620,179,710,207);c.stroke();
      c.strokeStyle=completar?"#ffad88":"#637878";c.lineWidth=completar?12:5;
      c.setLineDash(completar?[17,16]:[2,20]);
      c.beginPath();c.moveTo(252,205);
      if(completar)c.bezierCurveTo(352,208,352,253,477,290);
      else{c.moveTo(252,350);c.lineTo(477,350)}
      c.stroke();c.setLineDash([]);
    }else{
      c.fillStyle="#aee6cf";c.font="bold 34px system-ui";
      c.fillText("SANTA LUZIA   /   OBSERVAÇÃO 04",42,61);
      c.fillStyle="#fff0d3";c.font="bold 57px system-ui";
      c.fillText("Téo · Após agressão",42,146);
      c.font="49px system-ui";
      c.fillText("Sem memória da chegada",42,221);
      c.strokeStyle="#567170";c.lineWidth=7;
      c.beginPath();c.moveTo(42,h*.86);c.lineTo(186,h*.86);c.lineTo(202,h*.83);c.lineTo(216,h*.91);c.lineTo(233,h*.74);c.lineTo(250,h*.90);c.lineTo(267,h*.86);c.lineTo(w-42,h*.86);c.stroke();
    }
    canvas.dataset.monitorLeito=modo||"repouso";
    texture.needsUpdate=true;
  }
  return {frame,desenhar};
}
const telefone=montarTelefone(scene,canvas,camera,document.querySelector("#recado"),
  comando=>cena.agir(comando),()=>cena.vibrar());
targets.push(telefone.alvo);
const monitor = screen("monitor",.52,.31,.65,1.34,-.05,-.06,-.37);
const enter=document.querySelector("#entrar-vr"), acordar=document.querySelector("#acordar"), entrada=document.querySelector("#entrada");
let loading=false,returned=false;
telefone.mostrar(false);monitor.desenhar(false);
const pessoa=new T.Group();
pessoa.userData.action="medica";
const rosto=new T.Mesh(new T.BoxGeometry(.29,.32,.20),new T.MeshBasicMaterial());
rosto.visible=false;
pessoa.position.set(.32,1.48,-.85);
pessoa.add(rosto);scene.add(pessoa);targets.push(rosto);
let modeloMedica;
function carregarMedica(){
  modeloMedica??=criarMedica(scene).then(mesh=>{
    const atriz=criarDirecaoNPC(mesh);
    canvas.dataset.medica="pronta";
    return atriz;
  }).catch(erro=>{
    modeloMedica=null;
    throw erro;
  });
  return modeloMedica;
}
// Aproveita a abertura. Uma falha antecipada pode ser recuperada ao entrar no leito.
carregarMedica().catch(()=>{});
const cena=dirigirDespertar({scene,camera,renderer,canvas,carregarMedica,telefone,monitorLeito:monitor,ala});
const parametros=new URLSearchParams(location.search);
const antesDoCafe=parametros.get("slice")==="antes-do-cafe";
const prologo=!antesDoCafe && parametros.get("historia")==="1"
  ? criarPrologo(canvas,despertarNoLeito) : null;
const perfis=prologo ? criarPerfis() : null;
let partidaIniciada=false, treino=null, abrirTreino=false;
canvas.addEventListener("hospital:treino",()=>{abrirTreino=true});
function calibrar(vista){
  abrirTreino=false;
  drag=null;percurso.limparTeclas();cena.pararDialogo();cena.pausar();
  treino=criarTreino({scene,rig,camera,canvas,renderer,vista,aoSair(ok){
    treino=null;drag=null;percurso.limparTeclas();
    for(const h of gloves){h.touch=null;h.podeConfirmar=false}
    cena.retomar();ala.voltarTreino(ok);
  }});
}
function prepararElencoXR(){
  return import("../cafe-memoria/personagens-xr/carregar.js").then(m=>m.carregarPersonagensXR());
}
canvas.addEventListener("hospital:laboratorio",()=>{
  perfis?.avancar("sala");
  // A calibração já dá tempo de baixar o elenco. Um erro transitório pode
  // ser tentado de novo quando o paciente confirmar a sessão.
  if(renderer.xr.isPresenting)prepararElencoXR().catch(()=>{});
});
if(prologo){
  entrada.querySelector("h1").textContent="A noite do jantar";
  acordar.textContent="Começar na tela";
}else if(antesDoCafe){
  entrada.querySelector("h1").textContent="Sala de reconstrução";
  acordar.textContent="Entrar na bancada";
  canvas.setAttribute("aria-label","Bancada com o cartucho do Café da Estação");
}
porta.ouvirAbertura(pos=>cena.somNoMundo("porta",pos,renderer.xr.isPresenting?observadorXR:camera));
ala.ouvirAmbiente(cena.somNoMundo);
let renderAntesDaTransicao;
function aposRenderizarHospital(trabalho) {
  return new Promise((resolve,reject)=>{
    renderAntesDaTransicao=()=>{
      try{resolve(trabalho?.())}catch(erro){reject(erro)}
    };
  });
}
async function begin() {
  if(loading)return;
  loading=true;

  monitor.desenhar(false);
  canvas.dataset.estado="iniciar";
  try {
    const base=new URL("../cafe-memoria/",location.href);
    const [html,module]=await Promise.all([
      fetch(new URL("vr.html",base)).then(r=>{if(!r.ok)throw Error();return r.text()}),
      import("../cafe-memoria/vr.js"),
      renderer.xr.isPresenting ? prepararElencoXR() :
        Promise.all(["protagonista","leitora","cliente","barista"].map(name=>import(new URL("personagens/"+name+".js",base)))),
    ]);
    const page=new DOMParser().parseFromString(html,"text/html");
    page.querySelectorAll("script").forEach(el=>el.remove());
    const salao=renderer.xr.isPresenting ? await module.prepararSalaoEntreQuadros(aposRenderizarHospital) : null;
    const cafe=module.prepararCafe(renderer,{
      revelarMemoria:true,interfaceCafe:page,canvasCafe:canvas,medicaoXR,salao,perfis
    });
    const inicioAquecimento=performance.now();
    await cafe.aquecer(aposRenderizarHospital);
    await aposRenderizarHospital(()=>cafe.renderizarPrevia());
    canvas.dataset.carregamentoCafeMs=String(Math.round(performance.now()-inicioAquecimento));
    const style=document.createElement("link");style.rel="stylesheet";style.href=new URL("vr.css",base);
    await transicao.para(1,duracaoDoFechamento());
    canvas.dataset.memoriaFechou=transicao.opacidade.toFixed(2);
    encerrarHospital();
    document.head.append(style);
    const telaCafe=page.querySelector("canvas");
    canvas.setAttribute("aria-label",telaCafe.getAttribute("aria-label"));
    canvas.id=telaCafe.id;
    telaCafe.replaceWith(canvas);
    document.title=page.title;
    document.body.replaceChildren(...Array.from(page.body.children));
    const referenciaXR = renderer.xr.isPresenting && !retomandoCafe
      ? {yaw:rig.rotation.y, altura:rig.position.y} : undefined;
    cafe.iniciar(referenciaXR);
    perfis?.avancar("cafe");
  } catch(err) {
    console.error(err);loading=false;
    if(retomandoCafe && !returned){
      entrada.hidden=false;
      if(renderer.xr.isPresenting)await renderer.xr.getSession()?.end().catch(()=>{});
      entrada.querySelector("h1").textContent="Café da Estação";
      document.querySelector("#erro").textContent="O café não carregou. Tente entrar de novo.";
      return;
    }
    canvas.dataset.estado="pronto";
    ala.repetirEntrada();
  }
}
function encerrarHospital(){
  returned=true;cena.parar();percurso.encerrar();
  canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=null;
  renderer.setAnimationLoop(null);
  renderer.xr.removeEventListener("sessionend",sairDoHeadset);
  sessaoAtual?.removeEventListener("visibilitychange",visibilidade);
  window.removeEventListener("resize",resize);window.removeEventListener("keydown",tecla);
  scene.traverse(obj=>{
    obj.geometry?.dispose();
    for(const mat of [].concat(obj.material||[])){mat.map?.dispose();mat.dispose()}
  });
  document.querySelector('link[href="hospital.css"]')?.remove();
}
async function retomarCapitulo(etapa){
  if(loading)return;
  loading=true;
  try {
    const {iniciarCampanha}=await import("../campanha.js");
    await iniciarCampanha({etapa,canvas,renderer,perfis,medicaoXR,antesDeEntrar:encerrarHospital});
  } catch(erro) {
    console.error(erro);
    loading=false;
    if(returned)return;
    if(renderer.xr.isPresenting)await renderer.xr.getSession()?.end().catch(()=>{});
    entrada.hidden=false;
    partidaIniciada=false;
    perfis?.destravar();
    document.querySelector("#erro").textContent="A lembrança não carregou. Seu progresso está salvo. Tente de novo.";
  }
}
function duracaoDoFechamento(){return matchMedia("(prefers-reduced-motion: reduce)").matches?0:410}
const ray=new T.Raycaster(),cursor=new T.Vector2();
function act(hit){
 if(!hit || pausado || loading || canvas.dataset.estado==="aguardando")return;
 if(hit.object===telefone.alvo){
   if(!hit.origem){if(telefone.estado==="mesa")telefone.inspecionar();else telefone.tocar(hit.point)}
   return;
 }
 if(hit.object===leitor.alvo || hit.object===leitor.mira){
   if(!hit.origem){
     if(hit.object===leitor.mira)leitor.inserirPC(relogio(),camera);
     else leitor.examinar(relogio(),Math.PI/2);
   }
   return;
 }
 const nome=hit.object.parent.userData.action;
 if(nome==="porta-hospital"){
   if(!percurso.andando)return;
   const origem=hit.origem || camera.getWorldPosition(contactPoint);
   porta.acionar(hit.object,origem,agora());
   return;
 }
 if(!ala.agir(nome))cena.agir(nome);
}
const gloves=["left","right"].map(side=>({
  side,glove:createGlove(rig,side),points:joints.map(()=>new T.Vector3()),
  touch:null,aperto:false,pontaNaTela:false,pos:new T.Vector3(),rot:new T.Quaternion()
}));
if(new URLSearchParams(location.search).get("maos")!=="luvas"){
  import("./maos-controle.js").then(m=>m.carregarMaosControle()).then(modelos=>{
    if(returned)return;
    for(const modelo of modelos){
      const hand=gloves.find(h=>h.side===modelo.lado);
      hand.glove.group.visible=false;
      hand.modelo=modelo;
      rig.add(modelo.grupo);
    }
    canvas.dataset.modeloMaos="lab";
  }).catch(()=>{canvas.dataset.modeloMaos="luvas"});
}
function grupoDaMao(hand){return hand.modelo?.grupo ?? hand.glove.group}
const contactPoint=new T.Vector3();
function tocaVolume(target,ponta,folga=0){
  rig.localToWorld(contactPoint.copy(ponta));
  target.worldToLocal(contactPoint);
  const {width,height,depth}=target.geometry.parameters;
  return Math.abs(contactPoint.x)<width*.5+folga &&
    Math.abs(contactPoint.y)<height*.5+folga &&
    Math.abs(contactPoint.z)<depth*.5+.025+folga;
}
function touchedScreen(ponta){
  return targets.find(target=>target.parent.visible&&target!==rosto&&target!==telefone.alvo&&
    target!==leitor.alvo&&target!==leitor.mira&&tocaVolume(target,ponta));
}
let anchor=true, pausado=false, conectando=false, sessaoAtual=null;
const destinoXR=new T.Vector3(0,1.35,1.4);
let giroDaSessao=0;
function reset(){telefone.devolver();leitor.cancelar(relogio());anchor=true;rig.position.set(0,0,0);camera.position.set(0,1.35,1.4);camera.rotation.set(-.08,0,0,"YXZ");gloves.forEach(h=>grupoDaMao(h).visible=false);resize()}
function resize(){if(renderer.xr.isPresenting)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false)}
reset();
window.addEventListener("resize",resize);
function pausarHospital(){
  if(pausado || returned)return;
  medicaoXR?.pausar();
  pausado=true;pausarRelogio();cena.pausar();treino?.pausar();percurso.limparTeclas();drag=null;
  if(prologo?.ativo)prologo.pausar();
  telefone.devolver();leitor.cancelar(relogio());
  for(const h of gloves){h.touch=null;h.aperto=false;h.pontaNaTela=false;grupoDaMao(h).visible=false}
}
function retomarHospital(){
  if(!pausado)return;
  retomarRelogio();percurso.limparTeclas();quadroAnterior=0;pausado=false;cena.retomar();
}
function visibilidade(){
  if(!sessaoAtual || returned)return;
  if(sessaoAtual.visibilityState==="visible"){
    if(pausado)iniciarCena();
  }
  else pausarHospital();
}
function sairDoHeadset(){
  sessaoAtual?.removeEventListener("visibilitychange",visibilidade);
  sessaoAtual=null;
  pausarHospital();
  if(!anchor)destinoXR.copy(observadorXR.position);
  giroDaSessao=rig.rotation.y;
  rig.rotation.y=0;
  rig.position.set(0,0,0);
  camera.position.copy(destinoXR);
  if(!anchor)camera.quaternion.copy(observadorXR.quaternion);
  camera.updateMatrixWorld();resize();
  entrada.querySelector("h1").textContent=prologo?.ativo?"Continuar a abertura":"Continuar no hospital";
  enter.textContent="Voltar ao VR";acordar.textContent="Continuar na tela";
  if(medicaoXR && !entrada.querySelector("[data-resultado-xr]")){
    const link=document.createElement("a");
    link.dataset.resultadoXr="";
    link.href=new URL("./medicao.html",import.meta.url);
    link.textContent="Ver medição desta sessão";
    link.style.color="inherit";
    entrada.querySelector(".entrada-conteudo").append(link);
  }
  entrada.hidden=false;enter.focus();
}
renderer.xr.addEventListener("sessionend",sairDoHeadset);
let drag=null;
canvas.onpointerdown=e=>{if(renderer.xr.isPresenting)return;drag={x:e.clientX,y:e.clientY,yaw:camera.rotation.y,pitch:camera.rotation.x,ox:e.clientX,oy:e.clientY};canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(!drag||renderer.xr.isPresenting)return;if(telefone.estado==="leitura"){telefone.rodar(e.clientX-drag.ox,e.clientY-drag.oy);drag.ox=e.clientX;drag.oy=e.clientY;return}if(leitor.nivel==="exame"){leitor.girar(e.clientX-drag.ox,e.clientY-drag.oy);drag.ox=e.clientX;drag.oy=e.clientY;return}camera.rotation.set(T.MathUtils.clamp(drag.pitch+(e.clientY-drag.y)*.003,-.95,.95),drag.yaw+(e.clientX-drag.x)*.003,0,"YXZ")};
canvas.onpointerup=e=>{
  if(!drag)return;
  const click=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6;
  drag=null;
  if(!click||renderer.xr.isPresenting)return;
  cursor.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight);
  ray.setFromCamera(cursor,camera);
  const hit=ray.intersectObjects(clicaveis(),false)[0];
  if(telefone.estado==="leitura" && hit?.object!==telefone.alvo){
    telefone.devolver();
    // Uma ação explícita no comando da cama também encerra a leitura.
    if(hit?.object.parent.userData.action!=="levantar")return;
  }
  act(hit);
};
canvas.onpointercancel=()=>{drag=null};
function tecla(e){
  if(pausado||treino)return;
  if(e.key==="Escape"){
    if(telefone.estado==="leitura")telefone.devolver();
    if(leitor.nivel==="exame")leitor.devolver(relogio());
  }
  if(e.code==="KeyE" && leitor.nivel==="exame")leitor.inserirPC(relogio(),camera);
}
window.addEventListener("keydown",tecla);
let entradaHospitalEmCurso=false, destinoLaboratorio=false;
async function despertarNoLeito(retomarLaboratorio=destinoLaboratorio){
  if(entradaHospitalEmCurso)return;
  entradaHospitalEmCurso=true;
  destinoLaboratorio=retomarLaboratorio===true;
  try{
    await cena.comecar({retomarLaboratorio:destinoLaboratorio,antesDoCafe});
    perfis?.avancar("leito");
  }catch{
    if(renderer.xr.isPresenting)await renderer.xr.getSession()?.end().catch(()=>{});
    entrada.hidden=false;
    entrada.querySelector("h1").textContent=destinoLaboratorio?"Sala de reconstrução":"Despertar no hospital";
    document.querySelector("#erro").textContent="O hospital não carregou. Tente entrar de novo para continuar daqui.";
    acordar.focus();
  }finally{entradaHospitalEmCurso=false}
}
let retomandoCafe=false;
function iniciarCena(){
  retomarHospital();
  entrada.hidden=true;
  document.querySelector("#erro").textContent="";
  if(treino){treino.retomar();return}
  if(!partidaIniciada){
    perfis?.travar();
    partidaIniciada=true;
    if(parametros.get("slice")==="treino"){despertarNoLeito(true);return}
    const salvo=perfis?.marco() ?? "inicio";
    if(["poscafe","galeria","corredor","escada","fim"].includes(salvo)){retomarCapitulo(salvo);return}
    if(salvo==="cafe")retomandoCafe=true;
    else if(salvo==="sala"||salvo==="leito"){despertarNoLeito(salvo==="sala");return}
    else if(prologo){prologo.reproduzir(renderer.xr.isPresenting);return}
  }
  if(retomandoCafe){begin();return}
  if(prologo?.ativo)prologo.reproduzir(renderer.xr.isPresenting);
  else despertarNoLeito();
}
acordar.onclick=()=>{cena.desbloquear(!antesDoCafe);iniciarCena()};
acordar.disabled=false;
navigator.xr?.isSessionSupported("immersive-vr").then(ok=>{
  document.querySelector("#controles-quest").hidden=!ok;
  enter.hidden=!ok;if(ok)acordar.textContent="Jogar na tela";
}).catch(()=>{});
enter.onclick=async()=>{
  if(conectando)return;
  conectando=true;enter.disabled=true;acordar.disabled=true;
  if(!partidaIniciada)perfis?.travar();
  let tentativa;
  const posicaoAnterior=camera.position.clone(),rotacaoAnterior=camera.quaternion.clone();
  try{
    cena.desbloquear(!antesDoCafe);
    tentativa=await navigator.xr.requestSession("immersive-vr",{requiredFeatures:["local-floor"]});
    camera.position.set(0,0,0);camera.quaternion.identity();
    await renderer.xr.setSession(tentativa);
    rig.rotation.y=giroDaSessao;
    sessaoAtual=tentativa;anchor=true;
    sessaoAtual.addEventListener("visibilitychange",visibilidade);
    iniciarCena();
    if(sessaoAtual.visibilityState && sessaoAtual.visibilityState!=="visible")pausarHospital();
  }catch{
    if(tentativa)await tentativa.end().catch(()=>{});
    camera.position.copy(posicaoAnterior);camera.quaternion.copy(rotacaoAnterior);
    if(!partidaIniciada)perfis?.destravar();
    document.querySelector("#erro").textContent="O headset não abriu. Tente de novo ou continue na tela.";
  }finally{conectando=false;enter.disabled=false;acordar.disabled=false}
};
let quadroAnterior=0;
renderer.setAnimationLoop((timestamp,frame)=>{
 if(pausado || returned)return;
 const time=agora();
 const dt=quadroAnterior?Math.min((time-quadroAnterior)/1000,.06):0;
 quadroAnterior=time;let poseAtual;
 if(returned)return;
 if(frame){
  const space=renderer.xr.getReferenceSpace(),pose=frame.getViewerPose(space);
  medicaoXR?.quadro(timestamp,frame,loading?"Entrada na memória":prologo?.ativo?"Abertura":canvas.dataset.percursoHospital,!!pose);
  if(pose&&anchor){rig.position.copy(pose.transform.position).applyQuaternion(rig.quaternion).negate().add(destinoXR);anchor=false}
  percurso.orientarXR(frame,pose?.transform,!loading && !prologo?.ativo && !treino);
  if(pose){
   poseAtual=pose.transform;
   rig.localToWorld(observadorXR.position.copy(poseAtual.position));
   observadorXR.quaternion.copy(poseAtual.orientation).premultiply(rig.quaternion);observadorXR.updateMatrixWorld();
   if(!prologo?.ativo && !treino){
     percurso.atualizar(observadorXR,frame,poseAtual,time,loading?0:dt,ala.posicaoNPC);
     rig.localToWorld(observadorXR.position.copy(poseAtual.position));
     observadorXR.updateMatrixWorld();
   }
  }
  if(prologo?.ativo){
    rig.updateMatrixWorld(true);
    prologo.quadro(renderer,camera,frame,pose?observadorXR:null);
    return;
  }
  let conectados=0;
  for(const hand of gloves){
    const {glove,side,points}=hand;
    const source=Array.from(frame.session.inputSources).find(s=>s.handedness===side&&!s.hand&&s.gamepad);
    const transform=pose&&source&&frame.getPose(source.gripSpace||source.targetRaySpace,space)?.transform;
    grupoDaMao(hand).visible=!!transform;
    const rastreio=percurso.rastrearMao(hand,source,transform,time);
    if(treino&&rastreio==="cancelar")treino.perderMao(side);
    if(rastreio==="pausa")continue;
    if(rastreio==="cancelar"){
      if(telefone.dono===side)telefone.devolver();
      if(leitor.dono===side)leitor.cancelar(relogio());
      hand.touch=null;hand.aperto=!!(source?.gamepad?.buttons[1]?.pressed || source?.gamepad?.buttons[1]?.value>.25);
      hand.pontaNaTela=false;hand.podeConfirmar=false;
      continue;
    }
    conectados++;
    hand.rot.copy(transform.orientation).premultiply(rig.quaternion);
    rig.localToWorld(hand.pos.copy(transform.position));
    const grip=source.gamepad.buttons[1];
    const pressionado=!!(grip?.pressed || grip?.value>(hand.aperto?.25:.52));
    if(!treino&&pressionado&&!hand.aperto&&!loading){
      const pegouCartucho=leitor.objeto.visible && leitor.pegar(side,hand.pos,hand.rot,relogio());
      if(!pegouCartucho)telefone.pegar(side,hand.pos,hand.rot);
    }
    if(!pressionado&&hand.aperto){
      if(telefone.dono===side)telefone.devolver();
      if(leitor.dono===side){
        const instanteSoltura=relogio();
        leitor.seguir(side,hand.pos,hand.rot,instanteSoltura);
        leitor.devolver(instanteSoltura);
      }
    }
    hand.aperto=pressionado;
    const comCelular=telefone.dono===side;
    const pressao=leitor.dono===side ? 1 : grip?.value ?? Number(pressionado);
    if(hand.modelo)hand.modelo.atualizar(transform,pressao,dt,points[indexTip],comCelular);
    else{
      glove.fromController(transform,pressionado?poses.grab:poses.relaxed,points);
      glove.draw(points);
    }
    if(treino){
      treino.mao(side,hand.pos,rig.localToWorld(contactPoint.copy(points[indexTip])),pressionado);
      continue;
    }
    leitor.seguir(side,hand.pos,hand.rot,relogio());
    if(comCelular){
      const pulso=hand.modelo?hand.modelo.pulsoNoMundo(contactPoint):hand.pos;
      telefone.mover(side,pulso,hand.rot,hand.modelo?.celular);
    }
    const ponta=rig.localToWorld(contactPoint.copy(points[indexTip]));
    const livre=!pressionado&&telefone.dono!==side&&leitor.dono!==side;
    const naTela=livre&&telefone.tocarComDedo(side,ponta,hand.pontaNaTela);
    if(naTela&&!hand.pontaNaTela)telefone.tocar(ponta);
    hand.pontaNaTela=naTela;
    // A mão que acabou de soltar o cartucho pode estar sobre o comando.
    // Exigir uma aproximação separada para iniciar a reconstrução.
    const comando=ala.botaoDaSessao;
    if(!livre || !disponivel(comando))hand.podeConfirmar=false;
    else if(!tocaVolume(comando,points[indexTip],.065))hand.podeConfirmar=true;
    if(hand.touch && !tocaVolume(hand.touch,points[indexTip],.035))hand.touch=null;
    if(livre&&!hand.touch){
      const target=touchedScreen(points[indexTip]);
      if(target){
        hand.touch=target;
        if(disponivel(target) && (target!==comando || hand.podeConfirmar))act({object:target,origem:hand.pos});
      }
    }
  }
  canvas.dataset.maosControle=String(conectados);
 }
 if(prologo?.ativo)return;
 const observador=frame?observadorXR:camera;
 if(abrirTreino)calibrar(observador);
 if(treino){
   treino.quadro(dt,observador);
   renderer.render(scene,camera);
   return;
 }
 porta.atualizar(time);
 if(!frame)percurso.atualizar(observador,null,null,time,loading?0:dt,ala.posicaoNPC);
 ala.atualizar(observador,dt,time,frame?renderer.xr.getCamera().cameras:null);
 telefone.atualizar(observador);
 leitor.atualizar(relogio(),observador);
 ajudaCartucho.hidden=!!frame || leitor.nivel!=="exame";
 if(!ajudaCartucho.hidden){
   ajudaCartucho.textContent=leitor.alcancePC(camera)
      ?"Arraste para girar · E encaixa · Esc devolve"
      :"WASD aproxima do leitor · Esc devolve";
 }
 cena.atualizar(observador);
 if(!percurso.andando)cena.posicionarAlvoDaMedica(pessoa.position);
 observador.getWorldPosition(olhosDaTransicao);transicao.atualizar(time,olhosDaTransicao);
 if(loading)canvas.dataset.transicaoMemoria=transicao.opacidade.toFixed(2);
 renderer.render(scene,camera);
 if(!canvas.dataset.calls || time%500<20){canvas.dataset.calls=renderer.info.render.calls;canvas.dataset.triangulos=renderer.info.render.triangles}
 if(renderAntesDaTransicao){
   const renderizar=renderAntesDaTransicao;
   renderAntesDaTransicao=null;
   renderizar();
 }
});
