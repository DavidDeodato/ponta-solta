export function setupSceneRecording({world,gloves,video,stage,lens,state,zoomGuide}) {
  const button = document.getElementById("recordGif");
  const panel = document.getElementById("recordStatus");
  const message = document.getElementById("recordMessage");
  const canvas = document.createElement("canvas");
  canvas.width=1200;canvas.height=675;
  const pen = canvas.getContext("2d");
  const output = document.createElement("canvas");
  output.width=840;output.height=472;
  const pixels=output.getContext("2d",{willReadFrequently:true});
  const sceneW = 892, bottom=615;
  const maxMs=25000;
  let writer, recordingStart, finishTimer, lastFrame, frames=0;
  button.hidden=false;
  button.textContent="Gravar tela";
  function notice(text) { panel.hidden=false; message.textContent=text; }
  function frame(now) {
    if (!writer || now-lastFrame<150) return;
    const delay=frames ? Math.min(100,Math.round((now-lastFrame)/10)) : 15;
    lastFrame=now;
    pen.fillStyle="#1d1525";pen.fillRect(0,0,1200,675);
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
    pen.fillStyle="#ff8a71";pen.fillRect(22,bottom+26,state().time/4*505,5);
    pen.fillStyle="#fff0d4";pen.font="bold 20px sans-serif";
    pen.fillText(state().time.toFixed(1).replace(".",",")+" s",551,bottom+36);
    pen.fillText("Zoom  "+document.getElementById("zoomReset").textContent,678,bottom+36);
    pixels.drawImage(canvas,0,0,output.width,output.height);
    writer.frame(pixels.getImageData(0,0,output.width,output.height).data,delay);
    frames++;
    notice("Gravando · "+Math.floor((now-recordingStart)/1000)+" s");
  }
  async function stop() {
    if (!writer) return;
    const clip=frames ? writer.finish() : null;
    writer=null;
    clearTimeout(finishTimer);
    button.textContent="Gravar tela";
    if (!clip) {notice("Nenhum quadro gravado. Mantenha a aba aberta ao gravar.");return;}
    button.disabled=true;notice("Salvando gravação…");
    try {
      const endpoint=location.port==="8739" ? "/gravacao" : "http://127.0.0.1:8739/gravacao";
      const saved=await fetch(endpoint,{method:"POST",body:clip});
      if (!saved.ok) throw Error(String(saved.status));
      notice("Gravação salva no projeto.");
    } catch {
      const url=URL.createObjectURL(clip), link=document.createElement("a");
      link.href=url;link.download="ponta-solta-gestos.gif";link.click();
      setTimeout(()=>URL.revokeObjectURL(url),10000);
      notice("Gravação salva nos Downloads.");
    } finally {button.disabled=false;}
  }
  button.onclick=()=>{
    if (writer) {stop();return;}
    if (!video.srcObject) {notice("Ative a webcam primeiro.");return;}
    writer=gifWriter(output.width,output.height);
    lastFrame=-Infinity;frames=0;
    recordingStart=performance.now();
    notice("Gravando · 0 s");
    finishTimer=setTimeout(stop,maxMs);
    button.textContent="Parar gravação";
  };
  addEventListener("pagehide",stop);
  return frame;
}
import { gifWriter } from "./gravar-gif.js";
