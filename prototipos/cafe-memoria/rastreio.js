import { createCapture } from "./capture.js";
import { createGloves } from "./luvas.js";

const get = id => document.getElementById(id);
const video = get("feed");
const camera = get("camera");
const start = get("start");
const summary = get("summary");
const progress = get("progress");
const duration = 10000;
let sample = null;
let frameTimes = [];
let measurementTimer;
let gloves;
const gloveIdle = get("gloveIdle");
const gloveStatus = get("gloveStatus");
try {
  gloves = createGloves(get("gloves"));
} catch {
  gloveIdle.textContent = "WebGL indisponível para mostrar a luva.";
}

function onFrame({hands,width,height,visible,now}) {
  if (gloves) {
    get("glovePreview").style.setProperty("--camera-aspect",width+"/"+height);
    gloves.draw(hands,width,height);
    gloveIdle.hidden = !!hands.length;
    gloveStatus.hidden = !hands.length;
    gloveStatus.textContent = hands.length === 2 ? "2 mãos" : "1 mão";
  }
  const full = visible === 21;
  get("joints").textContent = visible;
  get("tracking").dataset.full = String(full);
  get("tracking").textContent = full ? "Mão inteira · 21 pontos" : visible ? "Mão parcial no quadro" : "Mão fora do rastreio";
  start.disabled = !full || !!sample;
  frameTimes.push(now);
  while (now-frameTimes[0] > 1000) frameTimes.shift();
  get("rate").textContent = frameTimes.length > 1
    ? Math.round(1000*(frameTimes.length-1)/(now-frameTimes[0])) : "—";
  if (!sample) return;
  sample.frames++;
  if (!full) { sample.missing++; return; }
  sample.longest = Math.max(sample.longest,now-sample.lastComplete);
  sample.lastComplete = now;
}

function report(message) {
  const active = !!video.srcObject;
  get("idle").hidden = active;
  camera.textContent = active ? "Desligar webcam" : "Ativar webcam";
  if (!active) {
    if (gloves) {
      gloves.draw([],video.videoWidth || 4,video.videoHeight || 3);
      gloveIdle.hidden = false;
      gloveStatus.hidden = true;
    }
    if (sample) {
      clearInterval(measurementTimer);
      sample = null;
      summary.textContent = "Teste interrompido. Ligue a webcam e comece de novo.";
    }
    frameTimes = [];
    get("tracking").dataset.full = "false";
    get("joints").textContent = "0";
    get("rate").textContent = "—";
    start.disabled = true;
  }
  get("tracking").textContent = message;
}

const capture = createCapture(video,get("skeleton"),() => {},report,{onFrame,syncPreview:true,maxHands:2});
camera.onclick = async () => {
  camera.disabled = true;
  await capture.start();
  camera.disabled = false;
};
start.onclick = () => {
  const now = performance.now();
  sample = {start:now,lastComplete:now,longest:0,frames:0,missing:0};
  progress.value = 0;
  start.disabled = true;
  summary.textContent = "Medindo…";
  measurementTimer = setInterval(() => {
    const end = performance.now(), elapsed = end-sample.start;
    progress.value = elapsed/1000;
    if (elapsed < duration) return;
    clearInterval(measurementTimer);
    const {frames,missing,longest,lastComplete} = sample;
    const gap = Math.round(Math.max(longest,end-lastComplete));
    const fps = (1000*frames/elapsed).toFixed(1).replace(".",",");
    summary.textContent = `${frames-missing}/${frames} quadros com a mão inteira · ${missing} perdas · ${fps} FPS · maior intervalo entre quadros completos: ${gap} ms.`;
    summary.dataset.complete = "true";
    sample = null;
    start.disabled = get("tracking").dataset.full !== "true";
  },100);
  delete summary.dataset.complete;
};
addEventListener("pagehide",() => capture.stop());
