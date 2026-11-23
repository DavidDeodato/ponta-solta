import {createCreatures,species} from "./creatures.js";

const $=id=>document.getElementById(id);
const video=document.querySelector("video"), tile=document.querySelector(".self");
const actors=$("actors"), echo=$("echo"), frames=[];
let stream,engine,session=0,swapTimer,clockTimer,echoTimer,trackerTimer,current=0,paused=false,started=0;
let face=null,manual=null,echoPlaying=false,faceHistory;
const maskInput=document.createElement("canvas");maskInput.width=256;
const maskCtx=maskInput.getContext("2d");let segmenter,maskBusy=false,maskSession=-1,maskTimer;
function startMask(run){
  if(!window.SelfieSegmentation)return;
  if(!segmenter){
    segmenter=new SelfieSegmentation({locateFile:name=>new URL("assets/segmentation/"+name,location.href).href});
    segmenter.setOptions({modelSelection:1,selfieMode:false});
    segmenter.onResults(result=>{if(stream&&maskSession===session)engine.mask(result.segmentationMask);});
  }
  async function update(){
    if(run!==session||!stream||maskBusy||!species[current].sceneAnchor||video.readyState<2)return;
    maskBusy=true;maskSession=run;
    try{
      const h=Math.max(48,Math.round(maskInput.width*tile.clientHeight/tile.clientWidth));
      if(maskInput.height!==h)maskInput.height=h;
      drawCover(maskCtx,video,0,0,maskInput.width,h,true);
      await segmenter.send({image:maskInput});
    }catch(error){if(run===session){clearInterval(maskTimer);console.warn("Recorte de primeiro plano indisponível.",error);}}
    finally{maskBusy=false;}
  }
  maskTimer=setInterval(update,110);update();
}
const probe=document.createElement("canvas");probe.width=200;
const probeCtx=probe.getContext("2d",{willReadFrequently:true});
const cascade=fetch("assets/facefinder").then(r=>{if(!r.ok)throw Error("cascade");return r.arrayBuffer();}).then(b=>pico.unpack_cascade(new Int8Array(b))).catch(()=>null);
function drawCover(ctx,source,x,y,w,h,mirror=false){
  const sw=source.videoWidth||source.naturalWidth||source.width,sh=source.videoHeight||source.naturalHeight||source.height;
  const ratio=Math.max(w/sw,h/sh),cw=w/ratio,ch=h/ratio;
  ctx.save();ctx.translate(x+(mirror?w:0),y);if(mirror)ctx.scale(-1,1);
  ctx.drawImage(source,(sw-cw)/2,(sh-ch)/2,cw,ch,0,0,w,h);ctx.restore();
}
function place(){
  if(!engine)return;
  const fixed=species[current].sceneAnchor;
  if(manual){engine.anchor(manual.x,manual.y,fixed?fixed[2]:.37);return;}
  if(fixed){engine.anchor(...fixed);return;}
  const f=face||{x:.5,y:.42,s:.36};
  const flight=species[current].flying,aspect=tile.clientHeight/Math.max(1,tile.clientWidth);
  const dx=(species[current].left?-.89:.88)*f.s*aspect;
  const x=Math.max(.19,Math.min(.81,f.x+dx));
  const y=Math.max(.22,Math.min(.78,f.y+(flight?-.25:.65)*f.s));
  engine.anchor(x,y,Math.max(.26,Math.min(.48,f.s*(flight?.96:1.08))));
}
function detect(detector){
  if(!stream||!detector||video.readyState<2)return;
  const w=probe.width,h=Math.max(50,Math.round(w*tile.clientHeight/Math.max(tile.clientWidth,1)));
  if(h!==probe.height)probe.height=h;
  drawCover(probeCtx,video,0,0,w,h,true);
  const data=probeCtx.getImageData(0,0,w,h).data, pixels=new Uint8Array(w*h);
  for(let j=0;j<pixels.length;j++){const i=j*4;pixels[j]=(data[i]+2*data[i+1]+data[i+2])/4;}
  const boxes=pico.run_cascade({pixels,nrows:h,ncols:w,ldim:w},detector,{shiftfactor:.12,minsize:24,maxsize:Math.min(h,w)*.92,scalefactor:1.15});
  const best=pico.cluster_detections(faceHistory(boxes),.25).sort((a,b)=>b[3]-a[3])[0];
  if(best&&best[3]>35)face={x:best[1]/w,y:best[0]/h,s:best[2]/h};
  place();
}
actors.addEventListener("pointerdown",e=>{const r=actors.getBoundingClientRect();manual={x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};place();});
function setLine(v){$("line").textContent=v;}
function show(i){
  current=i;engine.select(i);manual=null;place();$("species").textContent=species[i].name+" · "+species[i].type;
  if(!echoTimer&&!echoPlaying)setLine(species[i].line);
}
function schedule(){clearInterval(swapTimer);if(!paused)swapTimer=setInterval(()=>show((current+1)%species.length),5000);}
function updatePause(){const btn=$("pause");btn.setAttribute("aria-pressed",String(paused));btn.querySelector("span").textContent=paused?"Retomar troca":"Pausar troca";btn.querySelector("b").textContent=paused?"▷":"Ⅱ";}
$("pause").onclick=()=>{paused=!paused;updatePause();schedule();};
$("next").onclick=()=>{show((current+1)%species.length);schedule();};
function clock(){const t=Math.floor((performance.now()-started)/1000);$("elapsed").textContent=[Math.floor(t/60),t%60].map(n=>String(n).padStart(2,"0")).join(":");}
function endEcho(){
  clearInterval(echoTimer);echoTimer=null;echo.hidden=true;echoPlaying=false;frames.length=0;
  $("gesture").disabled=false;$("gesture").querySelector("span").textContent="Testar eco";
  document.querySelector(".meter").classList.remove("attention");
}
function stopCall(){
  session++;clearInterval(maskTimer);clearInterval(trackerTimer);clearInterval(clockTimer);clearInterval(swapTimer);engine?.stop();endEcho();
  stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;face=null;manual=null;
  $("call").hidden=true;$("lobby").hidden=false;$("enter").disabled=false;$("notice").textContent="Chamada encerrada. Você pode entrar novamente.";
}
$("enter").onclick=async()=>{
  const run=++session;$("enter").disabled=true;$("notice").textContent="Abrindo a webcam…";
  try{
    if(!engine)engine=createCreatures(actors);
    const capture=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:{ideal:1280},height:{ideal:720}},audio:false});
    if(run!==session){capture.getTracks().forEach(t=>t.stop());return;}
    stream=capture;video.srcObject=capture;await video.play();if(run!==session)return;
    $("lobby").hidden=true;$("call").hidden=false;paused=new URLSearchParams(location.search).get("cena")==="portal";updatePause();faceHistory=pico.instantiate_detection_memory(4);
    show(0);engine.start();started=performance.now();clock();clockTimer=setInterval(clock,500);schedule();startMask(run);
    stream.getVideoTracks()[0].onended=()=>{stopCall();$("notice").textContent="Webcam desconectada. Conecte e entre novamente.";};
    const detector=await cascade;if(run===session&&detector)trackerTimer=setInterval(()=>detect(detector),180);
  }catch(e){if(run!==session)return;stopCall();$("notice").textContent=e.name==="NotAllowedError"?"Libere a webcam no navegador e entre novamente.":e.name==="NotFoundError"?"Conecte uma webcam para entrar.":"Confira se a webcam está disponível e se a aceleração gráfica do navegador está ativa.";}
};
$("gesture").onclick=()=>{
  if(echoPlaying){endEcho();setLine(species[current].line);return;}
  $("gesture").disabled=true;setLine("Acene agora e abaixe a mão.");
  echoTimer=setInterval(()=>{
    if(video.readyState<2)return;
    const frame=document.createElement("canvas");frame.width=320;frame.height=240;drawCover(frame.getContext("2d"),video,0,0,320,240,true);frames.push(frame);
    if(frames.length<25)return;clearInterval(echoTimer);
    echoTimer=setTimeout(()=>{echo.hidden=false;echoPlaying=true;const ctx=echo.getContext("2d");let k=0;
      const replay=()=>{ctx.drawImage(frames[k],0,0);ctx.fillStyle="rgba(237,72,46,.27)";ctx.fillRect(0,0,320,240);k=(k+1)%frames.length;};
      replay();echoTimer=setInterval(replay,90);$("gesture").disabled=false;$("gesture").querySelector("span").textContent="Fechar eco";
      document.querySelector(".meter").classList.add("attention");setLine("Espera. Você abaixou a mão. Quem acabou de acenar?");
    },2750);
  },90);
};
$("photo").onclick=()=>{
  const c=document.createElement("canvas");c.width=1600;c.height=900;const ctx=c.getContext("2d");
  ctx.fillStyle="#121b1b";ctx.fillRect(0,0,1600,900);ctx.drawImage(document.querySelector(".wordmark img"),28,9,225,73);
  const label=(v,x,y,size,color="#fff0ce")=>{ctx.fillStyle=color;ctx.font="600 "+size+"px Segoe UI, Arial";ctx.fillText(v,x,y);};
  label("Sala de entrevista",268,59,28);label("SIMULAÇÃO",1394,53,20,"#8ee0c9");
  const y=109,h=605,w1=655,x2=705,w2=860;
  function clipped(x,w,paint){ctx.save();ctx.beginPath();ctx.roundRect(x,y,w,h,20);ctx.clip();paint();ctx.restore();}
  clipped(35,w1,()=>drawCover(ctx,$("lia"),35,y,w1,h));
  clipped(x2,w2,()=>{
    // Crop the composited live tile uniformly so the person and creature keep their proportions.
    const tw=tile.clientWidth,th=tile.clientHeight;
    const ratio=Math.max(w2/tw,h/th);
    ctx.save();ctx.translate(x2+(w2-tw*ratio)/2,y+(h-th*ratio)/2);ctx.scale(ratio,ratio);drawCover(ctx,video,0,0,tw,th,true);ctx.drawImage(actors,0,0,tw,th);
    if(!echo.hidden){const r=echo.getBoundingClientRect(),b=tile.getBoundingClientRect();ctx.drawImage(echo,r.left-b.left,r.top-b.top,r.width,r.height);}ctx.restore();
  });
  function tag(v,x,yy){ctx.font="600 24px Segoe UI,Arial";const w=ctx.measureText(v).width+28;ctx.fillStyle="#152322ee";ctx.fillRect(x,yy-30,w,41);label(v,x+14,yy,24);}
  tag("Lia · Entrevistadora",50,688);tag("Você",x2+18,688);tag(species[current].name,x2+w2-175,688);
  label("LIA",38,787,22,"#8ee0c9");label($("line").textContent,105,787,33);label("Ponta Solta  /  Protótipo atual",38,855,22,"#a4b6ac");
  const filename="ponta-solta-"+species[current].name.toLowerCase()+".png";
  c.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);},"image/png");
};
$("leave").onclick=stopCall;window.addEventListener("pagehide",stopCall);
