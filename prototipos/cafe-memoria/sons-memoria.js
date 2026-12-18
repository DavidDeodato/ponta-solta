// sons-memoria.js — feedback sonoro procedural (WebAudio puro) para o Café da Estação.
// Uso: import { criarSons, vibrar } from './sons-memoria.js'; const sons = criarSons(); sons.destravar();
// Todos os métodos são no-op antes de destravar() e nunca lançam exceção.

import { criarTrilha } from '../trilha/index.js';
const URL_AMBIENTE = new URL('./audio/salao-distante.ogg', import.meta.url).href;

export function vibrar(source, intensidade = 0.5, ms = 40) {
  try {
    const gp = source && source.gamepad;
    if (!gp) return;
    const h = gp.hapticActuators && gp.hapticActuators[0];
    if (h && h.pulse) { h.pulse(intensidade, ms); return; }
    const v = gp.vibrationActuator;
    if (v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: intensidade, weakMagnitude: intensidade });
  } catch (e) { /* sem háptico */ }
}

export function criarSons(opcoes = {}) {
  const vida = new AbortController();
  let ctx = null, master, comp, rev, revIn, ruido = null;
  let vol = opcoes.volume ?? 0.8;
  // estado contínuo
  let amb = null, ambQuer = false, ambCarregando = false;
  let reb = null, lens = null, lensQuer = false;
  let ultimoFoco = 0, amostraCadeira = null;
  let trilha, portaAberta=false, painel, prioridade=-1, ultimoNivel=-1, ultimaRua=-1;

  const seguro = (fn) => (...a) => { try { if (ctx && ctx.state !== 'closed') return fn(...a); } catch (e) { console.warn('[sons]', e); } };

  function montar() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC({ latencyHint: 'interactive' });
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 4;
    comp.attack.value = 0.004; comp.release.value = 0.2;
    master = ctx.createGain(); master.gain.value = vol;
    master.connect(comp); comp.connect(ctx.destination);
    trilha=criarTrilha({etapa:'cafe',contexto:ctx,destino:master});
    trilha.portaRua(portaAberta);
    trilha.ambiente(ambQuer);
    trilha.ativarAudio();

    // reverb curto: convolver com IR de ruído decaindo (1.6 s, mono->estéreo)
    const sr = ctx.sampleRate, len = Math.floor(sr * 1.6);
    const ir = ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) { const t = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 3) * (t < 0.01 ? t / 0.01 : 1); }
    }
    rev = ctx.createConvolver(); rev.buffer = ir;
    const revLp = ctx.createBiquadFilter(); revLp.type = 'lowpass'; revLp.frequency.value = 4500;
    const revOut = ctx.createGain(); revOut.gain.value = 0.35;
    revIn = ctx.createGain(); revIn.gain.value = 1;
    revIn.connect(rev); rev.connect(revLp); revLp.connect(revOut); revOut.connect(master);

    // buffer de ruído branco (2 s) reutilizado
    ruido = ctx.createBuffer(1, sr * 2, sr);
    const n = ruido.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
  }

  // ---------- utilitários ----------
  const agora = () => ctx.currentTime;
  // saída com mix seco + envio para reverb
  function saida(seco = 1, molhado = 0.3) {
    const g = ctx.createGain(); g.gain.value = seco; g.connect(master);
    if (molhado > 0) { const s = ctx.createGain(); s.gain.value = molhado; g.connect(s); s.connect(revIn); }
    return g;
  }
  // envelope AD exponencial; desconecta nós no fim
  function env(param, t0, pico, ataque, decaimento) {
    param.cancelScheduledValues(t0);
    param.setValueAtTime(0.0001, t0);
    param.linearRampToValueAtTime(pico, t0 + ataque);
    param.exponentialRampToValueAtTime(0.0001, t0 + ataque + decaimento);
  }
  function tom({ freq, tipo = 'sine', pico = 0.2, at = 0.005, dec = 0.3, t0 = agora(), dest, detune = 0, glide = 0 }) {
    const o = ctx.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(freq, t0); o.detune.value = detune;
    if (glide) o.frequency.exponentialRampToValueAtTime(freq * glide, t0 + at + dec);
    const g = ctx.createGain(); env(g.gain, t0, pico, at, dec);
    o.connect(g); g.connect(dest);
    o.start(t0); o.stop(t0 + at + dec + 0.05);
    o.onended = () => { try { g.disconnect(); } catch (e) {} };
    return o;
  }
  function sopro({ pico = 0.2, at = 0.003, dec = 0.08, t0 = agora(), dest, tipo = 'bandpass', f = 1000, q = 1, fFim = 0 }) {
    const s = ctx.createBufferSource(); s.buffer = ruido;
    s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const fl = ctx.createBiquadFilter(); fl.type = tipo; fl.frequency.setValueAtTime(f, t0); fl.Q.value = q;
    if (fFim) fl.frequency.exponentialRampToValueAtTime(fFim, t0 + at + dec);
    const g = ctx.createGain(); env(g.gain, t0, pico, at, dec);
    s.connect(fl); fl.connect(g); g.connect(dest);
    const off = Math.random() * Math.max(0, 1.4 - at - dec);
    s.start(t0, off); s.stop(t0 + at + dec + 0.05);
    s.onended = () => { try { g.disconnect(); } catch (e) {} };
  }
  const nota = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // ---------- ambiente ----------
  async function carregarAmbiente() {
    if (amb || ambCarregando) return;
    ambCarregando = true;
    try {
      const resp = await fetch(URL_AMBIENTE,{signal:vida.signal});
      if (!resp.ok) throw new Error('Ambiente indisponível');
      const buf = await ctx.decodeAudioData(await resp.arrayBuffer());
      if(vida.signal.aborted)return;
      // crossfade do fim sobre o início (1.2 s) para loop sem emenda
      const sr = buf.sampleRate, X = Math.min(Math.floor(sr * 1.2), Math.floor(buf.length / 3));
      const N = buf.length - X;
      const lb = ctx.createBuffer(buf.numberOfChannels, N, sr);
      for (let c = 0; c < buf.numberOfChannels; c++) {
        const src = buf.getChannelData(c), dst = lb.getChannelData(c);
        for (let i = 0; i < N; i++) dst[i] = src[i];
        for (let i = 0; i < X; i++) { const t = i / X; dst[i] = src[i] * Math.sqrt(t) + src[N + i] * Math.sqrt(1 - t); }
      }
      const s = ctx.createBufferSource(); s.buffer = lb; s.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; lp.Q.value = 0.5;
      const g = ctx.createGain(); g.gain.value = 0;
      const env2 = ctx.createGain(); env2.gain.value = 0.08; // leve envio p/ reverb = "lembrança"
      // Afasta a fala do salão sem abafar o depoimento nem as pistas sonoras.
      const fundo = ctx.createBiquadFilter();
      fundo.type = 'peaking'; fundo.frequency.value = 1550;
      fundo.Q.value = .68; fundo.gain.value = -8;
      s.connect(fundo); fundo.connect(lp); lp.connect(g);
      g.connect(master); g.connect(env2); env2.connect(revIn);
      s.start(agora());
      amb = { s, g, lp };
      aplicarAmbiente();
    } catch (e) { if(!vida.signal.aborted)console.warn('[sons] ambiente indisponível', e); }
    ambCarregando = false;
  }
  function aplicarAmbiente() {
    if (!amb) return;
    const t = agora(), p = amb.g.gain;
    const rua=trilha?.rua||0;
    const nivel=ambQuer ? .30*(1-rua*(portaAberta?.53:.90))*(t<prioridade?.26:1) : 0;
    if(Math.abs(nivel-ultimoNivel)<.002 && Math.abs(rua-ultimaRua)<.02)return;
    ultimoNivel=nivel; ultimaRua=rua;
    p.setTargetAtTime(nivel,t,t<prioridade?.028:.34);
    amb.lp.frequency.setTargetAtTime(2400-rua*(portaAberta?850:1710),t,.24);
  }
  function proteger(duracao) {
    prioridade=Math.max(prioridade,agora()+duracao);
    trilha?.destacar(duracao);
    aplicarAmbiente();
  }
  function portaRua(abriu) {
    if(vida.signal.aborted || portaAberta===!!abriu)return;
    portaAberta=!!abriu;
    trilha?.portaRua(portaAberta);
    if(ctx?.state!=='running')return;
    // Fecho de madeira abafado, sem sinal afinado que pareça uma descoberta.
    const out=saida(.68,.035), t=agora()+(portaAberta?0:.31);
    sopro({pico:.28,at:.014,dec:.22,t0:t,dest:out,tipo:'lowpass',f:710,q:.7,fFim:240});
    tom({freq:portaAberta?148:104,pico:.071,at:.009,dec:.13,t0:t,dest:out,glide:.59});
    aplicarAmbiente();
  }

  // ---------- rebobinar (contínuo) ----------
  function montarRebobinar() {
    const out = saida(1, 0.12);
    const s = ctx.createBufferSource(); s.buffer = ruido; s.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 800; bp.Q.value = 1.4;
    const gN = ctx.createGain(); gN.gain.value = 0.5;
    s.connect(bp); bp.connect(gN);
    // warble: dente-de-serra filtrado com vibrato (wow/flutter)
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 120;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 7;
    const lfoG = ctx.createGain(); lfoG.gain.value = 12;
    lfo.connect(lfoG); lfoG.connect(o.frequency);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 3;
    const gO = ctx.createGain(); gO.gain.value = 0.18;
    o.connect(lp); lp.connect(gO);
    const g = ctx.createGain(); g.gain.value = 0;
    gN.connect(g); gO.connect(g); g.connect(out);
    s.start(); o.start(); lfo.start();
    reb = { g, bp, o, lp, lfo, lfoG, alvo: 0 };
  }
  function rebobinar(v) {
    v = Number(v) || 0;
    const a = Math.min(Math.abs(v), 30);
    if (!reb) { if (a < 0.01) return; montarRebobinar(); }
    const t = agora(), k = a / 30; // 0..1
    const ganho = a < 0.05 ? 0 : 0.06 + 0.12 * Math.sqrt(k);
    reb.g.gain.setTargetAtTime(ganho, t, 0.06);
    const base = v < 0 ? 140 : 190; // voltar no tempo soa mais grave
    reb.o.frequency.setTargetAtTime(base * .7 + 220 * k, t, 0.08);
    reb.lp.frequency.setTargetAtTime(500 + 900 * k, t, 0.08);
    reb.bp.frequency.setTargetAtTime(400 + 1400 * k, t, 0.08);
    reb.lfo.frequency.setTargetAtTime(5 + 9 * k, t, 0.1);
    reb.lfoG.gain.setTargetAtTime(8 + 30 * k, t, 0.1);
  }

  // ---------- lente da verdade (contínuo) ----------
  function montarLente() {
    const out = saida(0.8, 0.6);
    const g = ctx.createGain(); g.gain.value = 0;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1600;
    g.connect(lp); lp.connect(out);
    const oscs = [];
    // acorde aberto (Mi maior add9 em registro alto), triângulos levemente desafinados
    [[64, -6], [71, 5], [76, -3], [78, 7], [83, 0]].forEach(([m, d], i) => {
      const o = ctx.createOscillator(); o.type = i < 2 ? 'triangle' : 'sine';
      o.frequency.value = nota(m); o.detune.value = d;
      const og = ctx.createGain(); og.gain.value = [0.09, 0.07, 0.06, 0.045, 0.03][i];
      // tremolo lento independente
      const l = ctx.createOscillator(); l.frequency.value = 0.15 + i * 0.07;
      const lg = ctx.createGain(); lg.gain.value = og.gain.value * 0.5;
      l.connect(lg); lg.connect(og.gain);
      o.connect(og); og.connect(g); o.start(); l.start();
      oscs.push(o, l);
    });
    // sopro de ar
    const s = ctx.createBufferSource(); s.buffer = ruido; s.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 2500; hp.Q.value = 0.8;
    const sg = ctx.createGain(); sg.gain.value = 0.015;
    s.connect(hp); hp.connect(sg); sg.connect(g); s.start(); oscs.push(s);
    lens = { g, oscs, timer: 0 };
  }
  function fragmento(ligado) {
    if (lens && !!ligado === lensQuer && lens.iniciado) return;  // chamado todo quadro: só age na mudança
    lensQuer = !!ligado;
    if (!lens) { if (!lensQuer) return; montarLente(); }
    clearTimeout(lens.timer);
    const t = agora(), p = lens.g.gain;
    p.cancelScheduledValues(t); p.setValueAtTime(p.value, t);
    p.linearRampToValueAtTime(lensQuer ? .55 : 0, t + (lensQuer ? 0.8 : 1.0));
    lens.iniciado = true;
    if (!lensQuer) {
      // desliga osciladores depois do fade para poupar CPU
      lens.timer = setTimeout(() => {
        if (lensQuer || !lens) return;
        lens.oscs.forEach((o) => { try { o.stop(); } catch (e) {} });
        try { lens.g.disconnect(); } catch (e) {}
        lens = null;
      }, 1300);
    }
  }

  // ---------- one-shots ----------
  function foco() {
    const t = agora();
    if (t - ultimoFoco < 0.25) return;
    ultimoFoco = t;
    const out = saida(1, 0.5);
    const f = nota(88 + [0, 2, 4][Math.floor(Math.random() * 3)]); // dourado: brilho alto e suave
    tom({ freq: f, pico: 0.045, at: 0.012, dec: 0.35, dest: out });
    tom({ freq: f * 2.01, pico: 0.015, at: 0.01, dec: 0.2, dest: out });
  }
  function pegar() {
    const t = agora(), out = saida(1, 0.2);
    tom({ freq: 130, pico: 0.35, at: 0.004, dec: 0.12, dest: out, glide: 0.6 });
    sopro({ f: 900, q: 0.8, pico: 0.12, dec: 0.05, dest: out, tipo: 'lowpass' });
    tom({ freq: nota(83), pico: 0.03, at: 0.01, dec: 0.25, t0: t + 0.03, dest: saida(1, 0.6) });
    tom({ freq: nota(88), pico: 0.022, at: 0.01, dec: 0.3, t0: t + 0.07, dest: saida(1, 0.6) });
  }
  function soltar() {
    const t = agora(), out = saida(1, 0.2);
    tom({ freq: 110, pico: 0.25, at: 0.004, dec: 0.1, dest: out, glide: 0.7 });
    sopro({ f: 700, q: 0.8, pico: 0.08, dec: 0.04, dest: out, tipo: 'lowpass' });
    tom({ freq: nota(88), pico: 0.02, at: 0.01, dec: 0.22, t0: t + 0.02, dest: saida(1, 0.6) });
    tom({ freq: nota(83), pico: 0.016, at: 0.01, dec: 0.25, t0: t + 0.06, dest: saida(1, 0.6) });
  }
  function tique() {
    const out = saida(1, 0.1);
    tom({ freq: 1800, tipo: 'triangle', pico: 0.06, at: 0.001, dec: 0.03, dest: out });
    sopro({ f: 4000, q: 2, pico: 0.05, at: 0.001, dec: 0.015, dest: out });
  }
  function glitch() {
    const t = agora(), out = saida(1, 0.25);
    // rajadas curtas, alternando chiado e pulso quadrado em tons "lilás" desafinados
    for (let i = 0; i < 7; i++) {
      const ti = t + i * 0.025 + Math.random() * 0.015;
      if (Math.random() < 0.55) sopro({ t0: ti, f: 1500 + Math.random() * 5000, q: 4, pico: 0.12, at: 0.001, dec: 0.02 + Math.random() * 0.02, dest: out });
      else tom({ t0: ti, freq: 300 + Math.random() * 900, tipo: 'square', pico: 0.035, at: 0.001, dec: 0.03, dest: out, glide: 0.5 + Math.random() });
    }
    tom({ t0: t, freq: nota(61), tipo: 'sawtooth', pico: 0.03, at: 0.005, dec: 0.25, dest: out, detune: 40, glide: 0.94 });
  }
  function pista() {
    const t = agora(), out = saida(1, 0.55);
    [[76, 0], [81, 0.12], [88, 0.24]].forEach(([m, d], i) => {
      tom({ freq: nota(m), pico: 0.12 - i * 0.015, at: 0.006, dec: 0.9 - i * 0.05, t0: t + d, dest: out });
      tom({ freq: nota(m) * 3, pico: 0.02, at: 0.004, dec: 0.3, t0: t + d, dest: out }); // brilho de sino
    });
    sopro({ t0: t + 0.24, f: 7000, q: 1, pico: 0.025, at: 0.05, dec: 0.6, dest: out, tipo: 'highpass' });
  }
  function central() {
    const t = agora(), out = saida(1, 0.45);
    tom({ freq: nota(81), pico: 0.07, at: 0.01, dec: 0.22, t0: t, dest: out, detune: -8 });
    tom({ freq: nota(85), pico: 0.06, at: 0.01, dec: 0.32, t0: t + 0.09, dest: out, detune: 8 });
  }
  function erro() {
    const t = agora(), out = saida(1, 0.25);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.connect(out);
    tom({ freq: nota(52), tipo: 'triangle', pico: 0.16, at: 0.02, dec: 0.3, t0: t, dest: lp });
    tom({ freq: nota(49), tipo: 'triangle', pico: 0.14, at: 0.02, dec: 0.4, t0: t + 0.13, dest: lp });
  }
  function concluir() {
    const t = agora(), out = saida(0.9, 0.7);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t);
    lp.frequency.linearRampToValueAtTime(3500, t + 1.2); lp.connect(out);
    // Ré maior 9 -> resolução quente, notas em arpejo lento
    [50, 57, 62, 66, 69, 76].forEach((m, i) => {
      const d = i * 0.07;
      tom({ freq: nota(m), tipo: 'triangle', pico: 0.07, at: 0.25, dec: 2.3, t0: t + d, dest: lp, detune: -4 });
      tom({ freq: nota(m), tipo: 'sine', pico: 0.05, at: 0.3, dec: 2.2, t0: t + d, dest: lp, detune: 5 });
    });
    [81, 86].forEach((m, i) => tom({ freq: nota(m), pico: 0.04, at: 0.01, dec: 1.4, t0: t + 0.5 + i * 0.15, dest: out }));
  }

  // ---------- física de objetos (fisica.js) ----------
  let ultimaBatida = 0, batidasJanela = 0;
  function quebrar(material = 'ceramica') {
    const t = agora(), out = saida(1, 0.35);
    const vidro = material === 'vidro';
    // estalo inicial + chuva de cacos agudos
    sopro({ t0: t, f: vidro ? 5200 : 3000, q: 0.9, pico: 0.42, at: 0.001, dec: 0.06, dest: out, tipo: 'highpass' });
    tom({ t0: t, freq: vidro ? 210 : 160, tipo: 'triangle', pico: 0.22, at: 0.001, dec: 0.09, dest: out, glide: 0.5 });
    const n = vidro ? 14 : 10;
    for (let i = 0; i < n; i++) {
      const ti = t + 0.012 + Math.pow(Math.random(), 1.6) * 0.42;
      const f = (vidro ? 3200 : 1900) + Math.random() * (vidro ? 5200 : 3200);
      tom({ t0: ti, freq: f, tipo: 'sine', pico: (0.05 + Math.random() * 0.05) * (1 - i / n * 0.6), at: 0.001, dec: 0.03 + Math.random() * (vidro ? 0.12 : 0.06), dest: out });
      if (Math.random() < 0.5) sopro({ t0: ti, f: f * 0.8, q: 6, pico: 0.06, at: 0.001, dec: 0.025, dest: out });
    }
  }
  function bater(v = 1, material = 'ceramica') {
    const t = agora();
    if (t - ultimaBatida > 0.5) batidasJanela = 0;
    if (t - ultimaBatida < 0.045 || batidasJanela > 8) return;
    ultimaBatida = t; batidasJanela++;
    const k = Math.max(0, Math.min(1, (Number(v) || 0) / 5));
    if (k < 0.03) return;
    const out = saida(1, 0.15);
    const macio = material === 'papel' || material === 'pao';
    const madeira = material === 'madeira';
    const f = macio ? 180 : madeira ? 420 : 900 + Math.random() * 500;
    tom({ freq: f, tipo: macio ? 'sine' : 'triangle', pico: 0.18 * k, at: 0.001, dec: macio ? 0.05 : madeira ? 0.07 : 0.11, dest: out, glide: 0.8 });
    sopro({ f: macio ? 700 : 2400, q: 1.2, pico: 0.14 * k, at: 0.001, dec: macio ? 0.04 : 0.025, dest: out, tipo: macio ? 'lowpass' : 'bandpass' });
    if (!macio && !madeira) tom({ freq: f * 2.7, pico: 0.04 * k, at: 0.001, dec: 0.08, dest: out });
  }

  return {
    quebrar: seguro(quebrar),
    bater: seguro(bater),
    destravar() {
      if (vida.signal.aborted) return;
      try {
        if (!ctx) {
          montar();
          if (ctx) {
            fetch(new URL('./audio/clipes/arrasto.wav', import.meta.url),{signal:vida.signal})
              .then(r => r.ok ? r.arrayBuffer() : Promise.reject())
              .then(data => ctx.decodeAudioData(data)).then(buf => { if(!vida.signal.aborted)amostraCadeira = buf; }).catch(() => {});
            document.addEventListener('visibilitychange', () => {
              if (document.hidden) ctx.suspend().catch(() => {});
              else ctx.resume().catch(() => {});
            }, {signal: vida.signal});
          }
        }
        if (!ctx) return;
        if (ctx.state === 'suspended') ctx.resume();
        if (ambQuer) carregarAmbiente();
        if (lensQuer && !lens) fragmento(true);
      } catch (e) { console.warn('[sons]', e); }
    },
    ambiente(ligado) {
      ambQuer = !!ligado;
      trilha?.ambiente(ambQuer);
      try { if (!ctx) return; if (!amb) { if (ambQuer) carregarAmbiente(); } else aplicarAmbiente(); } catch (e) {}
    },
    portaRua,
    atualizar: seguro((dt,estado={})=>{
      if(vida.signal.aborted)return;
      if(estado.canvas)painel=estado.canvas;
      trilha.atualizar(dt,estado);
      aplicarAmbiente();
    }),
    cadeira: seguro(() => {
      if (!amostraCadeira || document.hidden) return;
      proteger(amostraCadeira.duration+.18);
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = amostraCadeira; g.gain.value = .25;
      s.connect(g); g.connect(master); s.onended = () => g.disconnect(); s.start(agora());
    }),
    foco: seguro(foco),
    pegar: seguro(pegar),
    soltar: seguro(soltar),
    tique: seguro(tique),
    rebobinar: seguro(rebobinar),
    fragmento(l) {
      if (!ctx) { lensQuer = !!l; return; }
      try { fragmento(l); } catch (e) { console.warn('[sons]', e); }
    },
    glitch: seguro(glitch),
    pista: seguro(()=>{proteger(1.2);pista();}),
    central: seguro((texto) => {proteger(1);central(texto);}),
    erro: seguro(erro),
    concluir: seguro(()=>{proteger(2.7);concluir();}),
    volume(v) {
      vol = Math.max(0, Math.min(1, Number(v) || 0));
      try { if (ctx) { const t = ctx.currentTime; master.gain.setTargetAtTime(vol, t, 0.05); } } catch (e) {}
    },
    encerrar() {
      if (vida.signal.aborted) return;
      vida.abort();
      trilha?.encerrar();
      if(painel?.dataset)delete painel.dataset.trilha;
      if(lens?.timer)clearTimeout(lens.timer);
      ambQuer = lensQuer = false;
      if (ctx && ctx.state !== "closed") ctx.close().catch(() => {});
      amostraCadeira = ruido = null;
    },
    get contexto() { return ctx; },
  };
}
