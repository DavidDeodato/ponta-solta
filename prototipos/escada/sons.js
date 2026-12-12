// A chuva e as duas vozes são os mesmos takes da abertura do jogo.
const amostras = ['chuva.mp3', 'passos.wav', 'tecido.wav', 'papel.wav', 'louca.wav', 'oito.mp3', 'prometo.mp3'];
export function criarSons() {
  let ctx, mix, chuva, fonteChuva, ruido, fechado = false, jantar = false;
  const dados = {}, fontes = new Set();
  const abortar = new AbortController();
  const agendar = (fonte, volume, pan, atraso = 0, duracao = 0) => {
    const ganho = ctx.createGain(), lado = ctx.createStereoPanner();
    lado.pan.value = pan;
    const t = ctx.currentTime + atraso;
    ganho.gain.setValueAtTime(volume, t);
    if (duracao) ganho.gain.exponentialRampToValueAtTime(.0001, t + duracao);
    fonte.connect(ganho).connect(lado).connect(mix);
    fontes.add(fonte);
    fonte.onended = () => {
      fonte.disconnect(); ganho.disconnect(); lado.disconnect(); fontes.delete(fonte);
    };
    fonte.start(t);
    if (duracao) fonte.stop(t + duracao + .015);
    return ganho;
  };
  function tocar(nome, volume = .6, pan = 0, velocidade = 1) {
    if (!dados[nome] || fechado) return;
    const fonte = ctx.createBufferSource();
    fonte.buffer = dados[nome];
    fonte.playbackRate.value = velocidade;
    fonte.loop = nome === 'chuva';
    if (fonte.loop) fonteChuva = fonte;
    return agendar(fonte, volume, pan);
  }
  function nota(f, fim, volume, duracao, pan, atraso = 0, tipo = 'sine') {
    const fonte = ctx.createOscillator();
    fonte.type = tipo;
    const t = ctx.currentTime + atraso;
    fonte.frequency.setValueAtTime(f, t);
    fonte.frequency.exponentialRampToValueAtTime(fim, t + duracao);
    agendar(fonte, volume, pan, atraso, duracao);
  }
  function atrito(volume, duracao, pan, atraso = 0) {
    const fonte = ctx.createBufferSource();
    fonte.buffer = ruido;
    agendar(fonte, volume, pan, atraso, duracao);
  }
  function ativar() {
    if (fechado || !window.AudioContext) return;
    if (!ctx) {
      ctx = new AudioContext();
      mix = ctx.createGain(); mix.gain.value = .79; mix.connect(ctx.destination);
      ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const canal = ruido.getChannelData(0);
      let v = 0;
      for (let i = 0; i < canal.length; i++) {
        v = .73 * v + .27 * (Math.random() * 2 - 1);
        canal[i] = v;
      }
      for (const nome of amostras) {
        const url = new URL('./audio/' + nome, import.meta.url);
        fetch(url, {signal: abortar.signal}).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(b => {
          if (fechado) return;
          const chave = nome.split('.')[0];
          dados[chave] = b;
          if (chave === 'chuva' && !jantar) chuva = tocar(chave, .25, .2);
        }).catch(() => {}); // Toda pista sonora também está na cena e nas legendas.
      }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }
  function efeito(id) {
    if (!ctx || fechado) return;
    switch (id) {
      case 'chave':
        atrito(.42,.075,-.3); nota(980,215,.26,.07,-.26,0,'triangle'); nota(358,129,.1,.13,-.28,.04); break;
      case 'radio':
        atrito(.16,.54,.2);
        // Mesma chamada curta-longa do rádio no vidro do corredor.
        for(const [d,f,tempo] of [[.21,937,.13],[.48,1250,.14],[.78,937,.26]])
          nota(f,f,.085,tempo*1.75,.2,d,'triangle');
        break;
      case 'impacto':
        nota(140,34,.57,.52,.13); nota(81,42,.19,.55,.08,.12);
        atrito(.44,.24,.14); tocar('tecido',.52,.1,.86); break;
      case 'vidro':
        [0,.11,.21].forEach((d,i) => {
          atrito(.39/(i+1),.105,.44,d); nota(1820,1080,.18/(i+1),.115,.42,d,'triangle');
          nota(427,214,.16/(i+1),.13,.41,d);
        }); break;
      case 'passos': tocar('passos',.58,-.34,.94); break;
      case 'busca': tocar('tecido',.6,.09,.95); break;
      case 'papel': tocar('papel',.7); break;
      case 'erro': nota(277,207,.10,.5,0); nota(185,174,.079,.62,0,.11); break;
      case 'escuro': nota(170,52,.12,.59,.2); atrito(.13,.11,.16); break;
      case 'acerto': [392,587,784].forEach((f,i) => nota(f,f,.075,1.45,0,.16*i)); break;
      case 'jantar':
        jantar = true;
        if (chuva) chuva.gain.setTargetAtTime(.035,ctx.currentTime,.6);
        tocar('louca',.36,.08);
        [196,293.66,369.99,493.88].forEach((f,i) => nota(f,f,.055,4.2,.13,.2*i)); break;
      case 'irma': tocar('oito',.93,-.08); break;
      case 'teo': tocar('prometo',.93,.07); break;
    }
  }
  function encerrar() {
    fechado = true;
    abortar.abort();
    for (const f of fontes) f.stop();
    fontes.clear();
    if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {});
  }
  function interromperTrecho() {
    if(fechado)return;
    for(const f of fontes)if(f!==fonteChuva)f.stop();
  }
  return {ativar, efeito, interromperTrecho, encerrar};
}
