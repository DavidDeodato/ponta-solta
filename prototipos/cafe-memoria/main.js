import { createCafe } from "./cafe.js";
import { createCapture } from "./capture.js";
import { createGloves } from "./luvas.js";
import { statusService, interpret, transcribe, voiceResponse, localCommand } from "./central-service.js";
import { setupGifRecording } from "./gravar-gif.js";
import { setupSceneRecording } from "./gravar-cena.js";

const $ = id => document.getElementById(id);
const body = document.body;
const room = $("stage");
const world = $("world");
const view = createCafe(world, room);
const params = new URLSearchParams(location.search);
const guided = params.get("apresentar") === "1";
let replayed = false;
const state = { reconstruct:false, time:0, playing:false, lens:null, isolated:false, seen:false, corrected:false, done:false };
const recordScene = params.get("gravar")==="1" ? setupSceneRecording({
  world,stage:room,gloves:$("sceneGloves"),video:$("selfie"),zoomGuide:$("zoomGuide"),
  state:()=>state,lens:()=>!$("lens").hidden,
}) : null;
if (guided && !recordScene) setupGifRecording();
const fragments = ["faixa", "arrasto", "levantar"];
const moments = { arrasto:1.12, levantar:2.0 };
let stationary = null, mouseStart = null, lastFrame = performance.now(), keyboardPoint = {x:.5,y:.52};
let gripDrag = null, previousPinches = [], waitForRelease = false;
let releasedAt = null, zoom = 1, zoomAnchor, gloves;
let mixer, recorder, stream, recordingTimer, recognition, openVoice, speaking, task = 0, flow = 0, service = null;
const capture = createCapture($("selfie"), $("person"), setHand, message => {
  $("device").textContent = message;
  $("cameraIdle").hidden = !!$("selfie").srcObject;
  $("camera").textContent = $("selfie").srcObject ? "Desligar webcam" : "Ativar webcam";
},{maxHands:2});
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const say = message => { $("status").textContent = message; };
const serviceLabel = label => { $("service").textContent = label; };

function showGesture(name, label) {
  room.dataset.gesture = name;
  if ($("gestureState").textContent !== label) $("gestureState").textContent = label;
}
function changeZoom(value, pivot) {
  const next = clamp(value, 1, 2.2);
  if (next === zoom) return;
  const l = state.lens;
  if (zoom === 1) zoomAnchor = l ? {x:l.left+l.w/2,y:l.top+l.h/2} : pivot || view.focus();
  zoom = next;
  view.zoomAt(zoom, zoomAnchor);
  $("zoomReset").textContent = Math.round(zoom*100) + "%";
  $("zoomOut").disabled = zoom === 1;
  $("zoomIn").disabled = zoom === 2.2;
}
function moveTimeline(grip) {
  if (gripDrag?.type !== "time") {
    gripDrag = {type:"time",x:grip.x,time:state.time,moved:false};
    play(false);
    showGesture("held","Pinça ativa · arraste pros lados");
    return;
  }
  const dx = grip.x-gripDrag.x;
  if (!gripDrag.moved && Math.abs(dx)<.035) return;
  gripDrag.moved = true;
  replayed = true;
  seek(gripDrag.time+dx*9.5);
  showGesture("time","Movendo o tempo · "+state.time.toFixed(1).replace(".",",")+" s");
}
function moveZoom(a,b) {
  const w=room.clientWidth,h=room.clientHeight;
  const span=Math.max(.08,Math.hypot(a.x-b.x,(a.y-b.y)*h/w));
  const pivot={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
  if (gripDrag?.type !== "zoom") {
    gripDrag={type:"zoom",span,zoom,pivot};
    play(false);
  }
  const [line,first,second]=$("zoomGuide").children;
  for (const [index,grip] of [a,b].entries()) {
    const dot=index===0?first:second;
    dot.setAttribute("cx",grip.x*w);dot.setAttribute("cy",grip.y*h);
    line.setAttribute("x"+(index+1),grip.x*w);line.setAttribute("y"+(index+1),grip.y*h);
  }
  if (Math.abs(span-gripDrag.span)>.012 || gripDrag.moved) {
    gripDrag.moved=true;
    changeZoom(gripDrag.zoom*Math.pow(span/gripDrag.span,1.35),gripDrag.pivot);
  }
  showGesture("zoom","Zoom com duas mãos · "+Math.round(zoom*100)+"%");
}
function setHand(points,landmarks) {
  if (state.reconstruct && landmarks.length && gloves===undefined) {
    try { gloves=createGloves($("sceneGloves"),{mapToStage:true}); }
    catch { gloves=null; }
  }
  if (room.clientWidth && room.clientHeight) gloves?.draw(state.reconstruct?landmarks:[]);
  const pinches=points.map(point=>point.grip).filter(grip =>
    grip.gap < (previousPinches.some(last=>distance(last,grip)<.18) ? .42 : .29)
  );
  const point=points.find(hand=>hand.grip===pinches[0]) ?? points[0] ?? null;
  document.dispatchEvent(new CustomEvent("cafe:hand", {detail:point}));
  $("zoomGuide").toggleAttribute("hidden",!state.reconstruct || pinches.length!==2 || waitForRelease);
  $("hand").hidden = !point || !state.reconstruct || pinches.length===2;
  room.dataset.tracking = String(!!point);
  previousPinches=pinches;
  if (!point || !state.reconstruct) {
    showGesture("", "Mostre a mão para explorar");
    gripDrag = stationary = releasedAt = null;
    waitForRelease=false;
    return;
  }
  const now = performance.now();
  const cursor = pinches[0] ?? point;
  $("hand").style.left = cursor.x * 100 + "%";
  $("hand").style.top = cursor.y * 100 + "%";
  if (pinches.length) {
    stationary = null;
    room.style.setProperty("--rest","0%");
    if (gripDrag?.type==="zoom" && pinches.length===1) {
      gripDrag=null;
      waitForRelease=true;
    }
    if (waitForRelease) showGesture("","Solte as duas pinças pra trocar de gesto");
    else if (pinches.length===2) moveZoom(...pinches);
    else moveTimeline(pinches[0]);
    return;
  }
  if (gripDrag || waitForRelease) {
    gripDrag = null;
    waitForRelease=false;
    releasedAt = point;
  }
  showGesture("", releasedAt ? "Ajuste mantido · faça outra pinça" : "Mão detectada");
  if (releasedAt && Math.hypot(point.x-releasedAt.x,point.y-releasedAt.y) < .075) return;
  releasedAt = null;
  if (!point.open) {
    stationary = null;
    room.style.setProperty("--rest","0%");
    return;
  }
  if (!stationary || Math.hypot(point.x - stationary.x,point.y - stationary.y) > .052) {
    stationary = {...point, since:now, fixed:false};
  } else if (!stationary.fixed && now - stationary.since > 650 && !(guided && state.lens)) {
    pin(point.x,point.y);stationary.fixed = true;
  }
  room.style.setProperty("--rest", clamp((now - stationary.since) / 6.5,0,100) + "%");
}
function pin(x,y) {
  if (!state.reconstruct) return;
  // No ensaio, o encosto é a referência fixa durante o replay e a hipótese.
  if (guided && state.lens) return;
  const focus = view.focus();
  if (guided && !state.lens && Math.hypot(x-focus.x,y-focus.y)<.17) { x=focus.x; y=focus.y; }
  const w = room.clientWidth < 650 ? .44 : .30, h = .37;
  const left = clamp(x-w/2,0,1-w), top = clamp(y-h/2,0,1-h);
  if (guided && !(focus.x>=left && focus.x<=left+w && focus.y>=top && focus.y<=top+h)) {
    say("Aproxime o círculo do encosto da cadeira e segure a palma por um instante.");
    return;
  }
  state.lens = {left,top,w,h};
  body.dataset.pinned = "true";
  const p = n => (n * 100).toFixed(3) + "%";
  Object.assign($("lens").style,{left:p(left),top:p(top),width:p(w),height:p(h)});
  for (const [name,v] of Object.entries({l:left,r:left+w,t:top,b:top+h})) room.style.setProperty("--lens-"+name,p(v));
  $("lens").hidden = state.isolated;
  $("target").hidden = true;
  $("chairCue").hidden = true;
  $("markChair").hidden = true;
  guide("OUÇA E COMPARE","Peça para voltar ao barulho da cadeira.");
  say("Janela presa. Dentro dela, você vê o fragmento original.");
}
function guide(step, text) { $("guideStep").textContent=step; $("guideText").textContent=text; }
function logCommand(text, label) {
  $("commandLabel").textContent=label; $("lastCommand").textContent=text; $("commandLog").hidden=false;
}
function play(on) {
  state.playing = on;
  if (on && state.time >= 3.99) state.time = 0;
  $("play").textContent = on ? "Ⅱ" : "▶";
  $("play").ariaLabel = on ? "Pausar trecho" : "Reproduzir trecho";
}
function seek(t) {state.time = clamp(t,0,4);play(false);}
function wake() {
  try {mixer ??= new AudioContext();if (mixer.state === "suspended") mixer.resume().catch(()=>{});} catch {}
}
function scratch() {
  if (mixer?.state !== "running") return;
  const buf = mixer.createBuffer(1, Math.floor(mixer.sampleRate*.28),mixer.sampleRate);
  const data = buf.getChannelData(0);
  for(let i=0;i<data.length;i++) data[i]=(Math.random()*2-1)*(1-i/data.length)*.28;
  const src=mixer.createBufferSource(), filter=mixer.createBiquadFilter();
  src.buffer=buf;filter.type="bandpass";filter.frequency.value=760;
  src.connect(filter).connect(mixer.destination);src.start();
}
function showConsole(open) {
  $("console").hidden=!open;body.dataset.chat=String(open);
  $("ask").setAttribute("aria-expanded",String(open));
  if(open) $("request").focus();
}
function isolate(on) {
  state.isolated=on;body.dataset.isolated=String(on);
  $("isolate").setAttribute("aria-pressed",String(on));
  $("isolate").textContent=on?"Retomar montagem":"Isolar original";
  $("lens").hidden=on || !state.lens || !state.reconstruct;
  view.isolate?.(on);
}
function stopVoice() {
  if (recorder?.state==="recording") recorder.stop();
  clearTimeout(recordingTimer);stream?.getTracks().forEach(t=>t.stop());recognition?.abort();
  openVoice?.abort();speaking?.pause();body.dataset.speaking="false";
}
function mode(reconstruct) {
  changeZoom(1);
  flow++;task++;body.dataset.thinking="false"; stopVoice();state.reconstruct=reconstruct;view.mode(reconstruct);
  body.dataset.mode=reconstruct?"reconstruir":"explorar";
  $("mode").textContent=reconstruct?"Reconstrução":"Exploração 3D";
  $("investigate").hidden=$("timeline").hidden=!reconstruct;
  $("workstation").hidden=!reconstruct;
  $("example").hidden=!guided;
  $("markChair").hidden=$("chairCue").hidden=!reconstruct||!guided||!!state.lens;
  $("open").hidden=reconstruct||state.corrected||state.done;
  $("pocket").hidden=reconstruct||!state.corrected||state.done;
  $("choice").hidden=!reconstruct||!state.seen||state.corrected;
  $("sources").hidden=true;showConsole(false);isolate(false);play(false);
  $("lens").hidden=!reconstruct||!state.lens;
  body.dataset.pinned=String(reconstruct&&!!state.lens);
  if (reconstruct) {
    if (guided && !state.lens) seek(3.8);
    if (!state.lens) guide("GESTO","Sobreponha o círculo ao encosto. Mantenha a palma parada até a janela fixar.");
    $("objective").textContent = state.corrected?"Examine o bolso do casaco no café.":"Compare a faixa com o que você lembra.";
    say(guided ? "Estamos no fim do trecho. Marque o encosto e me peça para voltar." : "Marque um detalhe com a palma ou um clique. Depois reproduza o trecho.");
  } else {
    capture.stop();$("camera").textContent="Ativar webcam";
    $("objective").textContent=state.corrected?"Examine o bolso do casaco.":"Por que eu achei que alguém estava me seguindo?";
    say(state.corrected?"Sua correção ficou no café. Examine o bolso na cadeira.":"Você mandou um áudio à sua irmã logo depois de sair daqui.");
  }
}
function correct(chair) {
  if (!state.reconstruct || !state.seen || state.corrected) return;
  if (!chair) {say("Essa hipótese faz a faixa sair com o rapaz. Confira o encosto depois do arrasto.");return;}
  state.corrected=true;body.dataset.corrected="true";$("choice").hidden=true;
  guide("PISTA RECUPERADA","Volte ao 3D e examine o bolso do casaco.");
  $("objective").textContent="Volte ao café e examine o bolso da jaqueta.";
  say("O casaco ficou na cadeira. A correção já está no café.");seek(3.78);
}
document.addEventListener("cafe:associar",()=>correct(true));
function inconclusive(text) {say(text||"Os fragmentos recuperados não mostram isso. Você pode comparar a faixa, ouvir o arrasto ou rever o momento em que ele levanta.");}
function applyAction(result) {
  const {acao,alvo="nenhum",mensagem,origem="local"}=result;
  body.dataset.action=acao;body.dataset.origin=origem;
  if(acao==="inconclusivo" || (alvo!=="nenhum"&&!fragments.includes(alvo))) {inconclusive(mensagem);return;}
  if(acao==="origem"){
    $("sources").hidden=false;$("sourceText").textContent="O recorte mostra uma faixa amarela à altura do encosto. O áudio registra a cadeira arrastando. A Central associou a faixa ao rapaz.";
    say(mensagem||"Posso mostrar de onde veio a faixa. A associação ao rapaz foi minha.");return;
  }
  if(acao==="isolar"){isolate(!state.isolated);say(state.isolated?"Só a área recuperada aparece. Mova o tempo para inspecionar o fragmento.":"A montagem inteira voltou.");return;}
  if(acao==="comparar"){
    if(!state.lens){say("Escolha o detalhe. Segure a palma ou toque no cenário para prender a janela.");return;}
    isolate(false);play(true);say(mensagem||"Janela original presa. Compare o mesmo instante na montagem, do lado de fora.");return;
  }
  if(!(acao==="voltar"||acao==="avancar"||acao==="pausar"||acao==="reproduzir")){inconclusive();return;}
  if (acao==="voltar"||acao==="reproduzir") replayed=true;
  if(moments[alvo]!==undefined)seek(moments[alvo]);
  else if(acao==="voltar")seek(0);else if(acao==="avancar")seek(state.time+1);
  play(acao==="reproduzir"||acao==="voltar");
  say(mensagem||({voltar:"Voltando ao trecho.",avancar:"Avancei o trecho.",pausar:"Pausado.",reproduzir:"Rodando."}[acao]));
}
async function refreshService() {
  try {service=await statusService();serviceLabel(service.ok?"Central conectada · "+service.modelo:"Central local · comandos do café");}
  catch {service=null;serviceLabel("Central local · comandos do café");}
}
async function handle(text, aloud=false) {
  if(!text.trim()||!state.reconstruct)return;
  logCommand(text,aloud?"VOCÊ DISSE":"VOCÊ ESCREVEU");
  const ticket=++task;
  body.dataset.thinking="true";
  say("Consultando os fragmentos…");
  let result;
  try {
    if(!service?.ok) await refreshService();
    if(!service?.ok) throw Error("offline");
    result=await interpret(text,{desbloqueados:fragments,janelaFixada:!!state.lens});
    serviceLabel("Central conectada · "+service.modelo);
  } catch {
    result=localCommand(text);serviceLabel("Comando local · serviço de linguagem indisponível");
  }
  if(ticket!==task||!state.reconstruct)return;
  body.dataset.thinking="false";applyAction(result);
  if(aloud&&service?.voz&&result.origem==="modelo"){
    try{
      const blob=await voiceResponse($("status").textContent);
      if(ticket!==task||!state.reconstruct)return;
      const url=URL.createObjectURL(blob);speaking?.pause();speaking=new Audio(url);
      const release=()=>{URL.revokeObjectURL(url);body.dataset.speaking="false";};
      speaking.onended=release;speaking.onpause=release;body.dataset.speaking="true";
      await speaking.play().catch(release);
    }catch{body.dataset.speaking="false";}
  }
}
function nativeVoice() {
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Recognition){say("O microfone está indisponível. Escreva sua pergunta à Central.");showConsole(true);return;}
  recognition=new Recognition();recognition.lang="pt-BR";
  recognition.onresult=e=>{if(state.reconstruct)handle(e.results[0][0].transcript,true);};
  recognition.onerror=()=>{if(state.reconstruct){say("O navegador não reconheceu a voz. Você pode escrever sua pergunta.");showConsole(true);}};
  recognition.onend=()=>{recognition=null;$("voice").textContent="Microfone";};
  try{recognition.start();$("voice").textContent="Ouvindo…";}catch{recognition=null;showConsole(true);}
}
async function voice() {
  if(recorder?.state==="recording"){recorder.stop();return;}
  if(recognition){recognition.stop();return;}
  if($("voice").disabled)return;
  const session=flow;
  if(!service?.ok||!window.MediaRecorder){nativeVoice();return;}
  $("voice").disabled=true;
  try{
    const source=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
    if(session!==flow){source.getTracks().forEach(t=>t.stop());return;}
    stream=source;const chunks=[];recorder=new MediaRecorder(stream);
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    recorder.onstop=async()=>{
      clearTimeout(recordingTimer);source.getTracks().forEach(t=>t.stop());
      const type=recorder.mimeType;recorder=null;$("voice").textContent="Microfone";
      if(session!==flow||!state.reconstruct)return;
      say("Transcrevendo sua pergunta…");
      try{
        const payload=await transcribe(new Blob(chunks,{type}));
        if(session!==flow||!state.reconstruct)return;
        if(!payload.texto?.trim()){say("Não ouvi a pergunta. Você pode repetir ou escrever.");return;}
        $("request").value=payload.texto;await handle(payload.texto,true);
      }catch{if(session===flow){say("A transcrição ficou indisponível. Escreva sua pergunta.");showConsole(true);}}
    };
    recorder.start();$("voice").textContent="Enviar voz ■";say("Estou ouvindo. Toque em Enviar voz quando terminar.");
    recordingTimer=setTimeout(()=>{if(recorder?.state==="recording")recorder.stop();},18000);
  }catch{say("Microfone sem acesso. Você pode digitar sua pergunta.");showConsole(true);}
  finally{$("voice").disabled=false;}
}
$("open").onclick=()=>{wake();mode(true);};
$("return").onclick=()=>mode(false);
$("camera").onclick=async()=>{$("camera").disabled=true;await capture.start();$("camera").disabled=false;};
$("voice").onclick=voice;
$("play").onclick=()=>{wake();replayed=true;play(!state.playing);};
$("rewind").onclick=()=>{wake();replayed=true;seek(moments.arrasto);play(true);};
$("scrub").oninput=e=>{replayed=true;seek(Number(e.target.value));};
$("zoomIn").onclick=()=>changeZoom(zoom * 1.2);
$("zoomOut").onclick=()=>changeZoom(zoom / 1.2);
$("zoomReset").onclick=()=>changeZoom(1);
$("markChair").onclick=()=>{const p=view.focus();pin(p.x,p.y);};
$("example").onclick=()=>{
  wake();
  logCommand("Volta até a cadeira fazer barulho.","FRASE SELECIONADA");
  applyAction({acao:"voltar",alvo:"arrasto",origem:"atalho",mensagem:"Voltei ao arrasto. Observe a faixa quando ele levantar."});
};
$("why").onclick=()=>applyAction({acao:"origem",alvo:"faixa"});
$("closeSources").onclick=()=>{$("sources").hidden=true;};
$("isolate").onclick=()=>applyAction({acao:"isolar"});
$("ask").onclick=()=>showConsole($("console").hidden);
$("console").onsubmit=e=>{e.preventDefault();wake();handle($("request").value);};
$("chair").onclick=()=>correct(true);$("worn").onclick=()=>correct(false);
$("pocket").onclick=()=>{
  if(!state.corrected||state.reconstruct)return;
  state.done=true;body.dataset.result="bolso";$("pocket").hidden=true;$("outcome").hidden=false;
  $("note").textContent="Seus dedos reconhecem o recibo dobrado dentro do bolso. Você saiu do café com a jaqueta da cadeira.";
  $("objective").textContent="Descubra de quem era o casaco.";say("O casaco que você vestiu quando saiu já estava aqui.");
};
world.addEventListener("pointerdown",e=>{mouseStart={x:e.clientX,y:e.clientY};});
world.addEventListener("pointerup",e=>{
  if(!mouseStart||Math.hypot(e.clientX-mouseStart.x,e.clientY-mouseStart.y)>12)return;
  const bounds=room.getBoundingClientRect();pin((e.clientX-bounds.left)/bounds.width,(e.clientY-bounds.top)/bounds.height);
});
world.addEventListener("keydown",e=>{
  if(!state.reconstruct)return;
  const moves={ArrowLeft:[-.05,0],ArrowRight:[.05,0],ArrowUp:[0,-.05],ArrowDown:[0,.05]};
  if(moves[e.key]){e.preventDefault();const [dx,dy]=moves[e.key];keyboardPoint={x:clamp(keyboardPoint.x+dx,0,1),y:clamp(keyboardPoint.y+dy,0,1)};$("target").hidden=false;$("target").style.left=keyboardPoint.x*100+"%";$("target").style.top=keyboardPoint.y*100+"%";}
  if(e.key==="Enter"){e.preventDefault();pin(keyboardPoint.x,keyboardPoint.y);}
});
document.querySelectorAll("[data-key]").forEach(button=>{
  const fire=down=>dispatchEvent(new KeyboardEvent(down?"keydown":"keyup",{key:button.dataset.key}));
  button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);fire(true);};
  button.onpointerup=button.onpointercancel=()=>fire(false);
});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&!$("console").hidden){showConsole(false);$("ask").focus();return;}
  if(e.target.tagName==="INPUT"||e.repeat||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.code==="KeyE"){wake();mode(!state.reconstruct);}
  if(e.code==="Space"&&state.reconstruct&&e.target.tagName!=="BUTTON"){e.preventDefault();wake();replayed=true;play(!state.playing);}
});
addEventListener("pagehide",()=>{flow++;task++;capture.stop();stopVoice();});
function frame(now){
  const dt=Math.min(.12,(now-lastFrame)/1000);lastFrame=now;
  if(state.playing){const previous=state.time;state.time=Math.min(4,state.time+dt);if(previous<1.2&&state.time>=1.2)scratch();if(state.time>=4)play(false);}
  $("clock").textContent=state.time.toFixed(1).replace(".",",")+" s";$("scrub").value=state.time;
  const lens=state.reconstruct?(state.isolated?{left:0,top:0,w:1,h:1}:state.lens):null;
  view.draw(state.time,state.corrected,lens,dt);
  const p=view.focus();
  world.dataset.focusX=p.x.toFixed(4);world.dataset.focusY=p.y.toFixed(4);
  room.style.setProperty("--focus-x",p.x*100+"%");room.style.setProperty("--focus-y",p.y*100+"%");
  if(!state.seen&&state.reconstruct&&state.lens&&!state.isolated&&state.time>=2.4&&(!guided||replayed)){
    const l=state.lens;
    if(p.x>=l.left&&p.x<=l.left+l.w&&p.y>=l.top&&p.y<=l.top+l.h){
      state.seen=true;body.dataset.seen="true";$("choice").hidden=false;$("objective").textContent="Teste sua hipótese sobre o casaco.";
      guide("SUA HIPÓTESE","Compare o encosto com o rapaz. Onde ficou o casaco?");
      say("Ele levantou. A faixa saiu com ele ou ficou no encosto?");
    }
  }
  recordScene?.(now);
  requestAnimationFrame(frame);
}
mode(params.get("reconstrucao")==="1");refreshService();requestAnimationFrame(frame);
