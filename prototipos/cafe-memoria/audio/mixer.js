// Coordinates use the same X/Z axes as padaria.js. Interface cues stay centered.
const tracks = {
  salao:    { gain: .40, position: [-3.48, -2.64], radius: 5, loop: true },
  rua:      { gain: .29, position: [-2.87, -4.44], radius: 4, loop: true },
  maquina:  { gain: .42, position: [2.69, -3.51], radius: 2.3 },
  louca:    { gain: .40, position: [2.93, -3.48], radius: 2.3 },
  arrasto:  { gain: .91, position: [0, -.70], radius: 6 },
  passos:   { gain: .48, position: [-.82, -.70], radius: 3 },
  tecido:   { gain: .64, position: [0, -.38], radius: 5 },
  papel:    { gain: .71, position: [0, -.38], radius: 5 },
  janela:   { gain: .30 },
  retorno:  { gain: .28 },
  correcao: { gain: .32 }
};
export const sonsDoCafe = Object.keys(tracks);

export function createCafeMixer() {
  let context, master, room, startup, active = false, generation = 0;
  let listener = { x: -1.12, z: 2.53, yaw: 0 };
  let speaking = false, quietUntil = 0, quietTimer;
  const clips = new Map(), voices = new Set(), timers = new Set();

  function load(id) {
    if (!clips.has(id)) {
      const path = new URL(`./clipes/${id}.wav`, import.meta.url);
      const loading = fetch(path).then(response => {
        if (!response.ok) throw Error(`Áudio ${id} indisponível (${response.status})`);
        return response.arrayBuffer();
      }).then(bytes => context.decodeAudioData(bytes));
      clips.set(id, loading);
      loading.catch(() => clips.delete(id));
    }
    return clips.get(id);
  }
  function positionVoice(voice) {
    const t = tracks[voice.id];
    if (!t.position) return;
    const dx = t.position[0] - listener.x, dz = t.position[1] - listener.z;
    const distance = Math.hypot(dx, dz);
    // The camera initially looks toward -Z. Rotating the head rotates both channels.
    const lateral = dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw);
    const pan = Math.max(-.72, Math.min(.72, lateral / Math.max(distance, 1)));
    voice.pan.pan.setTargetAtTime(pan, context.currentTime, .055);
    voice.level.gain.setTargetAtTime(t.gain / Math.sqrt(1 + (distance / t.radius) ** 2), context.currentTime, .065);
  }
  function updateRoom() {
    if (!room) return;
    const quiet = speaking || context.currentTime < quietUntil;
    room.gain.setTargetAtTime(quiet ? .26 : 1, context.currentTime, quiet ? .07 : .25);
  }
  async function play(id) {
    if (!active && startup) await startup;
    if (!active || !Object.hasOwn(tracks, id)) return false;
    const turn = generation;
    try {
      const buffer = await load(id);
      if (!active || turn !== generation) return false;
      const t = tracks[id], source = context.createBufferSource(), level = context.createGain();
      const pan = context.createStereoPanner();
      source.buffer = buffer; source.loop = !!t.loop;
      if (t.loop && [...voices].some(v => v.id === id)) return true;
      if (id === "arrasto") {
        quietUntil = context.currentTime + buffer.duration + .14;
        updateRoom(); clearTimeout(quietTimer);
        quietTimer = setTimeout(updateRoom, 1000 * (buffer.duration + .22));
      }
      level.gain.value = t.gain;
      const background = t.loop || id === "maquina" || id === "louca";
      source.connect(pan).connect(level).connect(background ? room : master);
      const voice = { id, source, level, pan };
      voices.add(voice); positionVoice(voice);
      source.onended = () => { voices.delete(voice); source.disconnect(); pan.disconnect(); level.disconnect(); };
      source.start();
      return true;
    } catch { return false; }
  }
  function schedule(id, firstDelay, nextDelay) {
    const timer = setTimeout(() => {
      timers.delete(timer);
      if (!active) return;
      void play(id);
      schedule(id, nextDelay + Math.random() * 5500, nextDelay);
    }, firstDelay);
    timers.add(timer);
  }
  async function start() {
    if (active) return true;
    if (startup) return startup;
    const turn = generation;
    startup = (async () => {
      try {
        if (!context) {
          context = new AudioContext(); master = context.createGain(); room = context.createGain();
          master.gain.value = .88; room.connect(master); master.connect(context.destination);
        }
        // Resume directly inside the original click. Decoding can happen afterwards.
        await context.resume();
        if (turn !== generation) return false;
        active = true; updateRoom();
        for (const id of sonsDoCafe) load(id).catch(() => {});
        void play("salao"); void play("rua");
        schedule("maquina", 2800, 17000); schedule("louca", 7800, 10500);
        return true;
      } catch { return false; }
      finally { startup = undefined; }
    })();
    return startup;
  }
  function setListener(x, z, yaw = 0) {
    if (![x, z, yaw].every(Number.isFinite)) return;
    listener = { x, z, yaw };
    for (const voice of voices) positionVoice(voice);
  }
  function setVoiceActive(on) { speaking = !!on; updateRoom(); }
  function stop() {
    active = false; generation++; speaking = false; quietUntil = 0;
    clearTimeout(quietTimer); for (const timer of timers) clearTimeout(timer); timers.clear();
    for (const { source } of voices) { try { source.stop(); } catch {} }
    voices.clear(); updateRoom();
  }
  return { start, play, stop, setListener, setVoiceActive };
}
