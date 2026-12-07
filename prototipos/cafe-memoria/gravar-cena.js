export function setupSceneRecording({world,gloves,video,stage,lens,state,zoomGuide}) {
  const button = document.getElementById("recordGif");
  const exploreButton = document.getElementById("recordExplore");
  const buttons = [button, exploreButton];
  const panel = document.getElementById("recordStatus");
  const message = document.getElementById("recordMessage");
  const canvas = document.createElement("canvas");
  canvas.width=1200;canvas.height=675;
  const pen = canvas.getContext("2d");
  const output = document.createElement("canvas");
  output.width=840;output.height=472;
  const pixels=output.getContext("2d",{willReadFrequently:true});
  const sceneW = 892, bottom=615;
  let writer, recordingStart, lastFrame, frames=0;
  const normalLabels=["Gravar tela","Gravar exploração"];
  function updateButtons(recording,disabled=false) {
    buttons.forEach((control,index)=>{
      control.textContent=recording?"Parar gravação":normalLabels[index];
      control.disabled=disabled;
      control.hidden=false;
    });
  }
  updateButtons(false);
  function notice(text) { panel.hidden=false; message.textContent=text; }
  function copiarQuadro(delay) {
    pixels.drawImage(canvas,0,0,output.width,output.height);
    writer.frame(pixels.getImageData(0,0,output.width,output.height).data,delay);
    frames++;
  }
  function frame(now) {
    if (!writer || now-lastFrame<150) return;
    const delay=frames ? Math.min(100,Math.round((now-lastFrame)/10)) : 15;
    lastFrame=now;
    pen.fillStyle="#1d1525";pen.fillRect(0,0,1200,675);
    if(!state().reconstruct) {
      if(!world.width || !world.height)return;
      const scale=Math.min(1200/world.width,675/world.height);
      const w=world.width*scale,h=world.height*scale;
      pen.drawImage(world,(1200-w)/2,(675-h)/2,w,h);
      pen.fillStyle="#201627d9";pen.fillRect(0,0,1200,60);
      pen.fillStyle="#ffdf9f";pen.font="bold 27px sans-serif";
      pen.fillText("CAFÉ DA ESTAÇÃO",23,38);
      pen.fillStyle="#e8c7f0";pen.font="bold 13px sans-serif";
      pen.fillText("EXPLORAÇÃO",1045,34);
      copiarQuadro(delay);
      notice("Gravando · "+Math.floor((now-recordingStart)/1000)+" s");
      return;
    }
    pen.drawImage(world,0,0,sceneW,bottom);
    if (gloves.dataset.hands>0) pen.drawImage(gloves,0,0,sceneW,bottom);
    if (lens() && state().lens) {
      const {left,top,w,h}=state().lens;
      pen.strokeStyle="#d8b6ff";pen.lineWidth=2;
      pen.strokeRect(left*sceneW,top*bottom,w*sceneW,h*bottom);
      pen.fillStyle="#d8b6ff";pen.fillRect(left*sceneW,top*bottom-20,132,20);
      pen.fillStyle="#1d1525";pen.font="bold 12px sans-serif";
      pen.fillText("ORIGINAL FIXADO",left*sceneW+5,top*bottom-6);
    }
    if (!zoomGuide.hasAttribute("hidden")) {
      const line=zoomGuide.firstElementChild;
      const point=i=>[+line.getAttribute("x"+i)*sceneW/stage.clientWidth,+line.getAttribute("y"+i)*bottom/stage.clientHeight];
      const a=point(1),b=point(2);
      pen.strokeStyle="#ffe5a1";pen.lineWidth=3;
      pen.setLineDash([6,7]);pen.beginPath();pen.moveTo(...a);pen.lineTo(...b);pen.stroke();pen.setLineDash([]);
      for (const p of [a,b]) {pen.beginPath();pen.arc(...p,7,0,Math.PI*2);pen.stroke();}
    }
    pen.fillStyle="#281b31";pen.fillRect(sceneW,0,1200-sceneW,675);
    pen.fillStyle="#160e23c9";pen.fillRect(0,0,sceneW,64);
    pen.font="bold 27px sans-serif";pen.fillStyle="#ffdf9f";pen.fillText("CAFÉ DA ESTAÇÃO",23,42);
    pen.font="bold 22px sans-serif";pen.fillText("Sua câmera",sceneW+20,46);
    if (video.readyState>=2 && video.videoWidth) {
      const w=268,h=Math.min(275,w*video.videoHeight/video.videoWidth);
      pen.save();pen.translate(sceneW+20+w,64);pen.scale(-1,1);
      pen.drawImage(video,0,0,w,h);pen.restore();
    }
    pen.font="bold 15px sans-serif";pen.fillStyle="#e2bdf8";pen.fillText("CONTROLE DA LEMBRANÇA",sceneW+20,365);
    pen.font="16px sans-serif";pen.fillStyle="#fff0d4";
    pen.fillText(document.getElementById("gestureState").textContent,sceneW+20,398,270);
    pen.fillStyle="#312039";pen.fillRect(0,bottom,sceneW,60);
    pen.fillStyle="#705c7d";pen.fillRect(22,bottom+26,505,5);
    const progress=state().time/4*505;
    const backward=state().rewind;
    pen.fillStyle=backward?"#d8b6ff":"#ff8a71";pen.fillRect(22,bottom+26,progress,5);
    pen.beginPath();pen.arc(22+progress,bottom+28.5,5,0,2*Math.PI);pen.fill();
    pen.fillStyle="#fff0d4";pen.font="bold 20px sans-serif";
    pen.fillText(state().time.toFixed(1).replace(".",",")+" s",551,bottom+36);
    pen.fillText("Zoom  "+document.getElementById("zoomReset").textContent,678,bottom+36);
    if (!document.getElementById("commandLog").hidden) {
      const label=document.getElementById("commandLabel").textContent;
      const command=document.getElementById("lastCommand").textContent.trim();
      pen.fillStyle="#21182beb";pen.fillRect(16,72,sceneW-32,60);
      pen.fillStyle="#e2bdf8";pen.font="bold 14px sans-serif";pen.fillText(label,30,94);
      pen.fillStyle="#fff0d4";pen.font="bold 23px sans-serif";
      pen.fillText("“"+command+"”",30,120,sceneW-60);
      if(backward){
        pen.fillStyle="#281b31ed";pen.fillRect(17,bottom-54,sceneW-34,41);
        pen.fillStyle="#dcb7ff";pen.font="bold 22px sans-serif";
        pen.fillText("⏪  Voltando a "+backward.label.toLowerCase(),31,bottom-26,sceneW-65);
      }
    }
    copiarQuadro(delay);
    notice("Gravando · "+Math.floor((now-recordingStart)/1000)+" s");
  }
  async function stop() {
    if (!writer) return;
    const clip=frames ? writer.finish() : null;
    const nome=gravandoMemoria?"ponta-solta-reconstrucao.gif":"ponta-solta-exploracao.gif";
    writer=null;
    updateButtons(false);
    if (!clip) {notice("Nenhum quadro gravado. Mantenha a aba aberta ao gravar.");return;}
    updateButtons(false,true);notice("Salvando gravação…");
    try {
      const base=location.port==="8739"?"": "http://127.0.0.1:8739";
      const endpoint=`${base}/gravacao?tipo=${gravandoMemoria?"reconstrucao":"exploracao"}`;
      const saved=await fetch(endpoint,{method:"POST",body:clip});
      if (!saved.ok) throw Error(String(saved.status));
      notice("Salvo no projeto · "+await saved.text());
    } catch {
      const url=URL.createObjectURL(clip), link=document.createElement("a");
      link.href=url;link.download=nome;link.click();
      setTimeout(()=>URL.revokeObjectURL(url),10000);
      notice("Gravação salva nos Downloads.");
    } finally {updateButtons(false);}
  }
  let gravandoMemoria=false;
  function toggle() {
    if (writer) {stop();return;}
    gravandoMemoria=state().reconstruct;
    writer=gifWriter(output.width,output.height);
    lastFrame=-Infinity;frames=0;
    recordingStart=performance.now();
    notice("Gravando · 0 s");
    updateButtons(true);
  }
  buttons.forEach(control=>{control.onclick=toggle;});
  addEventListener("pagehide",stop);
  return frame;
}
import { gifWriter } from "./gravar-gif.js";
