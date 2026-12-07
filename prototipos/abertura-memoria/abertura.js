(() => {
  "use strict";
  const scenes = [
    { start: 0, end: 6.5, place: "Hospital", speaker: "Você", line: "Acordei no hospital sem lembrar daquele dia. Minha irmã guardou o último áudio que mandei." },
    { start: 6.5, end: 13.5, place: "Mensagem de voz", speaker: "Seu último áudio", line: "“Mano, acho que o cara do café veio atrás de mim. Depois eu te ligo.”" },
    { start: 13.5, end: 20, place: "O café", speaker: "Central", line: "Consegui reconstruir o salão. A mesa onde o rapaz estava é um bom lugar pra começar." }
  ];
  const duration = scenes[scenes.length - 1].end;
  const voiceStart = 7;
  const voice = document.getElementById("recado");
  const player = document.querySelector(".cinema");
  const frames = [...document.querySelectorAll(".picture")];
  const playPause = document.getElementById("playpause");
  const ending = document.querySelector(".ending");
  const enter = document.getElementById("enter");
  const listen = document.getElementById("listen");
  const replay = document.getElementById("replay");
  const reviewCaption = document.getElementById("review-caption");
  const clock = document.getElementById("time");
  const sound = document.getElementById("sound");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const tracks = [];
  let elapsed = 0;
  let beforeFrame = 0;
  let request = 0;
  let sceneIndex = -1;
  let playing = false;
  let started = false;
  let soundOn = true;
  let soundBlocked = false;
  let playAttempt = false;

  if (location.protocol !== "file:") enter.href = "../cafe-memoria/";
  scenes.forEach((scene, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "track";
    button.ariaLabel = "Ir para " + scene.place;
    button.title = scene.place;
    button.style.flexGrow = String(scene.end - scene.start);
    button.addEventListener("click", () => jump(index));
    document.getElementById("tracks").append(button);
    tracks.push(button);
  });

  function syncVoice() {
    if (elapsed >= duration) return;
    const timeInAudio = elapsed - voiceStart;
    const inClip = timeInAudio >= 0 && timeInAudio < (voice.duration || 4.88);
    if (!playing || !soundOn || !inClip) {
      if (!voice.paused) voice.pause();
      return;
    }
    if (voice.readyState >= 1 && Math.abs(voice.currentTime - timeInAudio) > 0.35) {
      voice.currentTime = timeInAudio;
    }
    if (voice.paused && !playAttempt && !soundBlocked) {
      playAttempt = true;
      voice.play().catch(() => {
        soundBlocked = true;
        sound.textContent = "Ativar som";
      }).finally(() => { playAttempt = false; });
    }
  }

  function render() {
    const ended = elapsed >= duration;
    const index = scenes.findIndex(scene => elapsed < scene.end);
    const current = index === -1 ? scenes.length - 1 : index;
    const scene = scenes[current];
    if (sceneIndex !== current) {
      sceneIndex = current;
      frames.forEach((frame, i) => frame.classList.toggle("current", i === current));
      document.getElementById("place").textContent = scene.place;
      document.getElementById("speaker").textContent = scene.speaker;
      document.getElementById("line").textContent = scene.line;
      listen.hidden = current !== 0;
    }
    const offset = (elapsed - scene.start) / (scene.end - scene.start);
    const scale = 1.025 + offset * 0.052;
    const slide = (current === 1 ? 1 : -1) * offset * 0.65;
    if (!motion.matches) frames[current].firstElementChild.style.transform = "scale(" + scale + ") translateX(" + slide + "%)";
    tracks.forEach((button, i) => {
      const progress = (elapsed - scenes[i].start) / (scenes[i].end - scenes[i].start);
      button.style.setProperty("--played", Math.min(1, Math.max(0, progress)));
    });
    player.dataset.state = ended ? "ended" : playing ? "playing" : started ? "paused" : "ready";
    if (ended && ending.hidden) {
      voice.pause();
      voice.currentTime = 0;
      reviewCaption.hidden = true;
      replay.textContent = "▶ Reouvir meu recado";
    }
    ending.hidden = !ended;
    playPause.textContent = playing ? "Pausar" : "Continuar";
    clock.textContent = "00:" + String(Math.floor(elapsed)).padStart(2, "0") + " / 00:20";
    syncVoice();
  }

  function tick(now) {
    if (!playing) return;
    elapsed = Math.min(duration, elapsed + (now - beforeFrame) / 1000);
    beforeFrame = now;
    if (elapsed === duration) playing = false;
    render();
    if (playing) request = requestAnimationFrame(tick);
  }

  function play() {
    cancelAnimationFrame(request);
    if (elapsed >= duration) elapsed = 0;
    started = true;
    playing = true;
    beforeFrame = performance.now();
    render();
    request = requestAnimationFrame(tick);
  }

  function pause() {
    playing = false;
    cancelAnimationFrame(request);
    render();
  }

  function jump(index) {
    elapsed = index < scenes.length ? scenes[index].start : duration;
    if (elapsed < duration) play();
    else pause();
  }

  function toggleSound() {
    soundOn = soundBlocked ? true : !soundOn;
    soundBlocked = false;
    voice.muted = !soundOn;
    if (!soundOn && !ending.hidden) voice.pause();
    sound.textContent = soundOn ? "Som ligado" : "Som desligado";
    sound.setAttribute("aria-pressed", String(soundOn));
    syncVoice();
  }

  document.getElementById("start").addEventListener("click", play);
  listen.addEventListener("click", () => {
    if (!soundOn || soundBlocked) toggleSound();
    elapsed = voiceStart;
    play();
  });
  replay.addEventListener("click", () => {
    if (!voice.paused) {
      voice.pause();
      return;
    }
    if (!soundOn || soundBlocked) toggleSound();
    if (voice.ended) voice.currentTime = 0;
    reviewCaption.textContent = scenes[1].line;
    reviewCaption.hidden = false;
    voice.play().catch(() => { replay.textContent = "Tentar ouvir de novo"; });
  });
  voice.addEventListener("play", () => { if (!ending.hidden) replay.textContent = "Ⅱ Pausar recado"; });
  voice.addEventListener("pause", () => {
    if (!ending.hidden) replay.textContent = voice.ended ? "▶ Reouvir meu recado" : "▶ Continuar recado";
  });
  voice.addEventListener("ended", () => { if (!ending.hidden) replay.textContent = "▶ Reouvir meu recado"; });
  playPause.addEventListener("click", () => playing ? pause() : play());
  document.getElementById("next").addEventListener("click", () => jump(sceneIndex + 1));
  document.getElementById("rewind").addEventListener("click", () => jump(0));
  sound.addEventListener("click", toggleSound);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (playing) pause();
      else voice.pause();
    }
  });
  document.addEventListener("keydown", event => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.repeat) return;
    if (event.code === "Space" && !event.target.closest("a,button")) {
      event.preventDefault();
      playing ? pause() : play();
    } else if (event.code === "ArrowRight") {
      event.preventDefault();
      jump(Math.min(scenes.length, sceneIndex + 1));
    } else if (event.code === "ArrowLeft") {
      event.preventDefault();
      jump(Math.max(0, sceneIndex - 1));
    }
  });
  render();
  if (new URLSearchParams(location.search).get("origem") === "titulo") {
    play();
  }
})();
