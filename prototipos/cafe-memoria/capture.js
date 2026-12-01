import { drawSkeleton } from "./desenhar-mao.js";

const scripts = new Map();
function handControls(hand,w,h) {
  const palm = {x:1-(hand[0].x+hand[9].x)/2,y:(hand[0].y+hand[9].y)/2};
  const distance = (a,b) => Math.hypot((hand[a].x-hand[b].x)*w,(hand[a].y-hand[b].y)*h);
  const palmSize = Math.max(distance(5,17),distance(0,9),1);
  const grip = {x:1-(hand[4].x+hand[8].x)/2,y:(hand[4].y+hand[8].y)/2,gap:distance(4,8)/palmSize};
  const extended = [8,12,16,20].filter(tip => distance(0,tip) > 1.16*distance(0,tip-2));
  return {...palm,grip,open:extended.length >= 3};
}
function loadScript(url) {
  if (!scripts.has(url)) {
    scripts.set(url, new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = url;
      script.onload = resolve;
      script.onerror = () => { scripts.delete(url); script.remove(); reject(Error("Modelo indisponível")); };
      document.head.append(script);
    }));
  }
  return scripts.get(url);
}

export function createCapture(video, overlay, updateHand, report, {onFrame, syncPreview=false, maxHands=1}={}) {
  const base = new URL("./hands/", location.href);
  const pen = overlay.getContext("2d");
  let stream, hands, cancelFrame, activeInference, session = 0, busy = false, loading = false;
  let previous = "";

  function status(text) {
    if (previous !== text) report(text);
    previous = text;
  }
  function reset() {
    session++;
    cancelFrame?.();
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
    video.srcObject = null;
    pen.clearRect(0, 0, overlay.width, overlay.height);
    overlay.dataset.frames = "0";
    updateHand([],[]);
    status("Câmera desligada");
  }
  function drawHand(result) {
    if (!stream || activeInference !== session) return;
    const w = video.videoWidth, h = video.videoHeight;
    if (!w || !h) return;
    if (overlay.width !== w || overlay.height !== h) {
      overlay.width = w; overlay.height = h;
    }
    video.parentElement.style.setProperty("--camera-aspect", w + "/" + h);
    pen.clearRect(0, 0, w, h);
    overlay.dataset.frames = String(Number(overlay.dataset.frames || 0) + 1);
    if (syncPreview && result.image) {
      pen.save();
      pen.translate(w,0);
      pen.scale(-1,1);
      pen.drawImage(result.image,0,0,w,h);
      pen.restore();
    }
    const trackedHands = (result.multiHandLandmarks ?? []).filter(points =>
      points.length === 21 && points.every(({x,y}) => Number.isFinite(x) && Number.isFinite(y))
    );
    const hand = trackedHands[0];
    const visible = hand?.filter(({x,y}) => x>=0 && x<=1 && y>=0 && y<=1).length ?? 0;
    onFrame?.({visible,hands:trackedHands,width:w,height:h,now:performance.now()});
    for (const tracked of trackedHands) drawSkeleton(pen,tracked,w,h);
    updateHand(trackedHands.map(tracked=>handControls(tracked,w,h)),trackedHands);
    status(hand ? "Webcam ativa · " + (trackedHands.length === 2 ? "duas mãos" : "mão rastreada") : "Webcam ativa · mostre a palma");
  }
  async function pump(id) {
    if (session !== id || !stream) return;
    if (!busy && video.readyState >= 2) {
      busy = true; activeInference = id;
      try { await hands.send({image:video}); }
      catch { if (session === id) { reset(); status("Rastreio interrompido. Reative a webcam."); } }
      finally { busy = false; }
    }
    if (session !== id) return;
    if (video.requestVideoFrameCallback) {
      const token = video.requestVideoFrameCallback(() => pump(id));
      cancelFrame = () => video.cancelVideoFrameCallback(token);
    } else {
      const token = setTimeout(() => pump(id),33);
      cancelFrame = () => clearTimeout(token);
    }
  }
  async function start() {
    if (stream) { reset(); return false; }
    if (loading) return false;
    loading = true;
    const id = ++session;
    try {
      const input = await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},facingMode:"user"},audio:false});
      if (session !== id) { input.getTracks().forEach(track => track.stop()); return false; }
      stream = input;
      for (const track of input.getVideoTracks()) {
        track.addEventListener("ended", () => {
          if (session !== id) return;
          reset();
          status("Câmera desconectada · reative a webcam");
        });
      }
      video.srcObject = input;
      await video.play();
      if (session !== id) return false;
      status("Iniciando rastreio da mão…");
      await loadScript(new URL("hands.js", base).href);
      if (session !== id) return false;
      if (!hands) {
        hands = new window.Hands({locateFile:name => new URL(name, base).href});
        hands.setOptions({maxNumHands:maxHands,modelComplexity:1,minDetectionConfidence:.55,minTrackingConfidence:.55});
        hands.onResults(drawHand);
      }
      status("Webcam ativa · mostre a palma");
      pump(id);
      return true;
    } catch (error) {
      if (session === id) { reset(); status(error.name === "NotAllowedError" ? "Permissão negada · use o clique" : "Webcam indisponível · use o clique"); }
      return false;
    } finally { loading = false; }
  }
  return {start, stop:reset, get active() { return Boolean(stream); }};
}
