(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const stage = byId("stage");
  const dialog = byId("panel");
  const inspect = byId("inspect");
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const get = key => { try { return localStorage.getItem("ponta.menu."+key); } catch { return null; } };
  const save = (key,value) => { try { localStorage.setItem("ponta.menu."+key,String(value)); } catch {} };
  let quiet = get("quiet") === null ? reduced.matches : get("quiet") === "true";
  let sound = get("sound") === "true";
  let holding = false, value = 0, announced = false, frame = 0, last = 0;
  const voice = new Audio("./prototipos/abertura-memoria/audio/recado.mp3");
  voice.volume = 0.43;
  let context;
  function tickSound(note = 260) {
    if (!sound) return;
    try {
      context ||= new (window.AudioContext || window.webkitAudioContext)();
      context.resume().catch(()=>{});
      const osc = context.createOscillator(), gain = context.createGain(), now = context.currentTime;
      osc.type = "triangle"; osc.frequency.setValueAtTime(note,now); osc.frequency.exponentialRampToValueAtTime(note*.7,now+.08);
      gain.gain.setValueAtTime(.042,now); gain.gain.exponentialRampToValueAtTime(.001,now+.09);
      osc.connect(gain); gain.connect(context.destination); osc.start(now); osc.stop(now+.1);
    } catch {}
  }
  function preferences() {
    root.classList.toggle("quiet", quiet);
    byId("sound").setAttribute("aria-pressed",String(sound));
    byId("sound").querySelector("span").textContent=sound?"Som ligado":"Som desligado";
    byId("audio-check").checked=sound;
    byId("motion-check").checked=quiet;
    if (!sound) voice.pause();
  }
  const paper = byId("dust");
  const ink = paper.getContext("2d");
  let paperFrame = 0;
  function drawPaper(time) {
    paperFrame = 0;
    const w = stage.clientWidth, h = stage.clientHeight;
    if (paper.width !== w || paper.height !== h) { paper.width = w; paper.height = h; }
    ink.clearRect(0,0,w,h);
    if (quiet || document.hidden) return;
    for (let i = 0; i < 9; i++) {
      const t = (time / (8700 + i*771) + i*.317) % 1;
      const x = w * (.42 + .59*t), y = h * (.12 + (i%5)*.12 + t*.17 + .026*Math.sin(t*10+i));
      const radius = Math.max(1.3,w*.0018) * (1 + i%3*.34);
      ink.save();ink.translate(x,y);ink.rotate(t*5+i);
      ink.globalAlpha = Math.sin(Math.PI*t)*.63;
      ink.fillStyle = i%3 ? "#ffe3aa" : "#ff604a";
      ink.beginPath();ink.moveTo(-radius*2,0);ink.lineTo(radius,-radius*.48);ink.lineTo(radius*.3,radius*.5);ink.fill();ink.restore();
    }
    paperFrame=requestAnimationFrame(drawPaper);
  }
  function runPaper(){if(!paperFrame)paperFrame=requestAnimationFrame(drawPaper);}
  runPaper();
  byId("motion-check").addEventListener("change",runPaper);
  document.addEventListener("visibilitychange",runPaper);
  function setSound(on) { sound=on;save("sound",sound);preferences();tickSound(390); }
  byId("sound").onclick=()=>setSound(!sound);
  byId("audio-check").onchange=e=>setSound(e.target.checked);
  byId("motion-check").onchange=e=>{quiet=e.target.checked;save("quiet",quiet);preferences();};
  preferences();
  function showPanel(kind) {
    endHold();
    byId("control-list").hidden = kind !== "controls";
    byId("setting-list").hidden = kind !== "settings";
    byId("slice-list").hidden = kind !== "vertical-slice";
    byId("panel-title").textContent = byId(kind).textContent;
    dialog.showModal();
    const first = kind === "vertical-slice" ? byId("slice-list").querySelector("a") : byId("close");
    first.focus();
    tickSound();
  }
  byId("vertical-slice").onclick=()=>showPanel("vertical-slice");
  byId("controls").onclick=()=>showPanel("controls");
  byId("settings").onclick=()=>showPanel("settings");
  byId("close").onclick=()=>dialog.close();
  dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close();});
  byId("fullscreen").hidden = !document.fullscreenEnabled;
  byId("fullscreen").onclick=async()=>{
    try {if(document.fullscreenElement) await document.exitFullscreen();else await root.requestFullscreen();}
    catch {byId("fullscreen").textContent="Tela cheia indisponível nesta janela";}
  };
  function animate(time) {
    const dt = Math.min(55,time-last)/1000;
    last=time;
    value=Math.max(0,Math.min(1,value+(holding?dt*1.5:-dt*2.4)));
    stage.style.setProperty("--reveal",String(value));
    if(value===1&&!announced){announced=true;byId("feedback").textContent="Outra lembrança: a cadeira vazia no café.";if(sound){voice.currentTime=0;voice.play().catch(()=>{});}}
    if(value===0){announced=false;byId("feedback").textContent="";}
    frame=(holding?value<1:value>0)?requestAnimationFrame(animate):0;
  }
  function animateIfNeeded() {if(!frame){last=performance.now();frame=requestAnimationFrame(animate);}}
  function beginHold(){if(dialog.open||holding)return;holding=true;tickSound(185);animateIfNeeded();}
  function endHold(){if(!holding)return;holding=false;voice.pause();animateIfNeeded();}
  inspect.onpointerdown=e=>{inspect.setPointerCapture(e.pointerId);beginHold();};
  inspect.onpointerup=endHold;inspect.onpointercancel=endHold;inspect.onlostpointercapture=endHold;
  window.addEventListener("blur",endHold);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)endHold();});
  stage.onpointermove=e=>{
    if(quiet||e.pointerType==="touch")return;
    stage.style.setProperty("--px",String(e.clientX/stage.clientWidth*2-1));
    stage.style.setProperty("--py",String(e.clientY/stage.clientHeight*2-1));
  };
  document.addEventListener("keydown",e=>{
    if(dialog.open||e.altKey||e.ctrlKey||e.metaKey)return;
    const items=[...document.querySelectorAll("nav .entry")], pos=items.indexOf(document.activeElement);
    if(e.code==="ArrowDown"||e.code==="ArrowUp"){
      e.preventDefault();items[pos<0?0:(pos+(e.code==="ArrowDown"?1:-1)+items.length)%items.length].focus();tickSound(235);
    } else if(e.code==="Space" && (!document.activeElement.matches("button,a")||document.activeElement===inspect)){
      e.preventDefault();beginHold();
    } else if(e.code==="Enter" && document.activeElement===inspect){e.preventDefault();beginHold();}
    else if(e.code==="Enter"&&document.activeElement===document.body){byId("play").click();}
  });
  document.addEventListener("keyup",e=>{if(e.code==="Space"||e.code==="Enter")endHold();});
})();
