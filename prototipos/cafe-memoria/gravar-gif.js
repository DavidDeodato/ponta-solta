// GIF89a com uma paleta global; cada quadro é comprimido e o RGBA é descartado.
export function gifWriter(width, height) {
  const chunks = [];
  const bytes = (...values) => chunks.push(Uint8Array.from(values));
  const word = value => [value & 255, value >> 8];
  const text = value => chunks.push(new TextEncoder().encode(value));
  text("GIF89a"); bytes(...word(width), ...word(height), 247, 0, 0);
  const palette = new Uint8Array(768);
  for (let r=0; r<6; r++) for (let g=0; g<7; g++) for (let b=0; b<6; b++) {
    palette.set([r*51, Math.round(g*255/6), b*51], ((r*7+g)*6+b)*3);
  }
  chunks.push(palette);
  bytes(33,255,11); text("NETSCAPE2.0"); bytes(3,1,0,0,0);
  function frame(rgba, delay) {
    bytes(33,249,4,4,...word(delay),0,0,44,0,0,0,0,...word(width),...word(height),0,8);
    const packed = [];
    const dict = new Map();
    let bits=9, next=258, accumulator=0, count=0, prefix=-1;
    function code(value) {
      accumulator |= value << count; count += bits;
      while (count >= 8) { packed.push(accumulator & 255); accumulator >>>= 8; count-=8; }
    }
    code(256);
    for (let i=0; i<rgba.length; i+=4) {
      const r=Math.round(rgba[i]/51), g=Math.round(rgba[i+1]*6/255), b=Math.round(rgba[i+2]/51);
      const pixel=(r*7+g)*6+b;
      if (prefix<0) { prefix=pixel; continue; }
      const pair=prefix*256+pixel, known=dict.get(pair);
      if (known!==undefined) { prefix=known; continue; }
      code(prefix);
      if (next<4096) {
        dict.set(pair,next++);
        if (bits<12 && next>(1<<bits)) bits++;
      } else { code(256); dict.clear(); bits=9; next=258; }
      prefix=pixel;
    }
    if (prefix>=0) code(prefix);
    code(257);
    if (count) packed.push(accumulator & 255);
    for (let i=0;i<packed.length;i+=255) {
      const part=packed.slice(i,i+255); bytes(part.length,...part);
    }
    bytes(0);
  }
  return {frame, finish() { bytes(59); return new Blob(chunks,{type:"image/gif"}); }};
}

export function setupGifRecording() {
  const button=document.getElementById("recordGif"), stop=document.getElementById("finishGif");
  const status=document.getElementById("recordStatus"), message=document.getElementById("recordMessage");
  button.hidden=false;
  let recording=null, hideTimer;
  function notice(value) { clearTimeout(hideTimer); status.hidden=false; message.textContent=value; }
  function release() { recording?.stream.getTracks().forEach(track=>track.stop()); }
  function finish() {
    if (!recording) return;
    const {writer, timer, frames} = recording;
    clearInterval(timer); release(); recording=null; stop.hidden=true; button.disabled=false;
    if (frames) {
      const url=URL.createObjectURL(writer.finish()), link=document.createElement("a");
      link.href=url;link.download="ponta-solta-cafe.gif";link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
      notice("GIF salvo nos downloads.");
    } else { notice("Gravação encerrada antes do primeiro quadro."); }
    hideTimer=setTimeout(()=>{status.hidden=true;},3500);
  }
  stop.onclick=finish;
  button.onclick=async()=>{
    if (recording) return;
    if (!navigator.mediaDevices?.getDisplayMedia) {
      notice("Para gravar, abra este endereço no Chrome e escolha a guia do jogo.");
      hideTimer=setTimeout(()=>{status.hidden=true;},6000); return;
    }
    button.disabled=true;
    let stream;
    try {
      stream=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:"browser"},audio:false,preferCurrentTab:true,selfBrowserSurface:"include",monitorTypeSurfaces:"exclude"});
      const track=stream.getVideoTracks()[0];
      if (track.getSettings().displaySurface!=="browser") throw Error("Escolha a guia do jogo para gravar o GIF.");
      const video=document.createElement("video");video.muted=true;video.srcObject=stream;await video.play();
      const canvas=document.createElement("canvas");
      canvas.width=Math.min(800,video.videoWidth);canvas.height=Math.max(1,Math.round(canvas.width*video.videoHeight/video.videoWidth));
      const ctx=canvas.getContext("2d",{willReadFrequently:true}), writer=gifWriter(canvas.width,canvas.height);
      const start=performance.now(), interval=160;
      recording={stream,writer,frames:0,timer:null}; stop.hidden=false;
      function capture() {
        if (!recording) return;
        const elapsed=(performance.now()-start)/1000;
        if (elapsed>=25) { finish(); return; }
        notice("Gravando · "+Math.floor(elapsed)+" s");
        ctx.drawImage(video,0,0,canvas.width,canvas.height);
        writer.frame(ctx.getImageData(0,0,canvas.width,canvas.height).data,interval/10);
        recording.frames++;
      }
      track.addEventListener("ended",finish,{once:true});capture();
      recording.timer=setInterval(capture,interval);
    } catch (error) {
      stream?.getTracks().forEach(track=>track.stop());button.disabled=false;
      notice(error.name==="NotAllowedError"?"Gravação cancelada.":(error.message||"Abra no Chrome para gravar esta guia."));
      hideTimer=setTimeout(()=>{status.hidden=true;},5500);
    }
  };
  addEventListener("pagehide",release);
}
