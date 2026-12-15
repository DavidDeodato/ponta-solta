// Música original de Ponta Solta. No Café usa o barramento da sala.
// As demais etapas têm vida independente. Nenhum timer fora do quadro do jogo.
const partitura = {
  // Centro da harmonia, primeiro compasso, andamento, ganho
  cafe:     [50,0,1,1],
  poscafe:  [50,4,1.18,.93],
  galeria:  [50,2,1.03,.84],
  corredor: [47,5,1.15,.82],
  escada:   [47,3,1.09,.87],
  fim:      [50,6,1.22,1.1],
};
// O mesmo desenho aparece no salão e volta invertido nas memórias seguintes.
// Cada voz tem seu próprio espaço. Não há acento em forma de toque ou alarme.
const compassos = [
  [0,7,14,17,21], [-4,3,12,15,19], [-2,5,14,17,19], [-5,2,9,14,17],
  [-7,0,10,14,17], [-4,3,10,15,17], [0,7,14,16,21], [-2,5,12,14,19],
];
const frases = [
  [[0,3,.88],[1.16,2,.66],[3.45,4,.76],[5.2,1,.52]],
  [[.6,2,.78],[2.45,3,.85],[5.69,2,.53]],
  [[.26,1,.70],[.83,2,.64],[3.07,4,.68],[4.1,3,.70],[6.24,2,.48]],
  [[1.65,3,.76],[4.94,1,.59]],
  [[0,2,.70],[2.18,1,.56],[2.89,3,.76],[5.96,4,.58]],
];
const amostras = [52,64,50,62]; // duas regiões de piano e duas de arco, 6 s cada
const limitar = (x,a=0,b=1) => Math.min(b,Math.max(a,x));
const curva=x=>{x=limitar(x);return x*x*(3-2*x);};
// Células de oito colcheias. Os vazios deixam respirar o tema de cada lugar.
const celulas={
  cafe:     [0,-1,1,2,-1,1,-1,2],
  galeria:  [0,2,-1,1,3,-1,2,-1],
  corredor: [0,-1,0,1,-1,2,1,-1],
  escada:   [0,1,2,-1,3,2,-1,1],
};
const urlTeclas = new URL('./teclas.wav',import.meta.url);
const urlRua = new URL('../cafe-memoria/audio/clipes/rua.wav',import.meta.url);
const urlAgua = new URL('../escada/audio/chuva.mp3',import.meta.url);

export function criarTrilha({etapa='cafe',canvas,contexto,destino}={}) {
  const [raiz,entrada,pulso,nivel]=partitura[etapa] || partitura.cafe;
  const cafe=etapa==='cafe', vida=new AbortController(), vozes=new Set();
  let ctx=contexto, fim=false, saida, musica, arco, piano, exterior, vidro, pos, banco;
  let ativo=!cafe, aberto=false, rua=0, pausa=false, transicao=false, ouvindo=false;
  let alvoRua=0, lado=0, ultimaConsulta=-1, proximo=0, compasso=0, cenaAnterior="";
  let notas=0, revelada=false, abrirAte=-1, prioridade=-1, rever=false;
  let pressao=0, final=0, colapso=false, proximaBatida=0, batida=0, painel=canvas;
  let acorde=0, inicioAcorde=0, anterior=0, cordas, madeira, estalo;
  const instrumentais=new Set();
  let semente=1937+entrada*131;
  const acaso=()=>((semente=(Math.imul(semente,1664525)+1013904223)>>>0)/4294967296);

  // Os parâmetros abaixo são exclusivos deste barramento. Repetir o mesmo
  // alvo exponencial a cada quadro apenas acumula automação no Quest.
  const alvos = new WeakMap();
  function suavizar(parametro,valor,t,tempo) {
    const anterior=alvos.get(parametro);
    if(anterior && anterior.valor===valor && anterior.tempo===tempo)return;
    parametro.setTargetAtTime(valor,t,tempo);
    alvos.set(parametro,{valor,tempo});
  }
  function ganho(valor,alvo) {
    const no=ctx.createGain();
    no.gain.value=valor;
    no.connect(alvo);
    return no;
  }
  function conectar(fonte,ultimo,instrumento=false) {
    vozes.add(fonte);
    if(instrumento)instrumentais.add(fonte);
    fonte.onended=()=>{
      vozes.delete(fonte);
      instrumentais.delete(fonte);
      fonte.disconnect();
      ultimo.disconnect();
    };
  }
  async function carregar(url,usar) {
    try {
      const r=await fetch(url,{signal:vida.signal});
      if(!r.ok || fim)return;
      const audio=await ctx.decodeAudioData(await r.arrayBuffer());
      if(!fim)usar(audio);
    } catch { /* A falta de uma camada nunca impede uma pista. */ }
  }
  function fundo(audio,chuva) {
    // Pedaços longos com sobreposição, sem recortar a mesma passagem em ciclo.
    // O fim da chuva tem um impacto seco. Fica fora de todas as janelas.
    const limite=Math.min(audio.duration,chuva?16.7:12);
    if(limite<7)return;
    const filtro=ctx.createBiquadFilter();
    filtro.type='lowpass';
    filtro.frequency.value=chuva?2250:1300;
    filtro.Q.value=.35;
    filtro.connect(vidro);
    let inicio=ctx.currentTime+.02;
    const costura=()=>{
      if(fim)return;
      const fonte=ctx.createBufferSource();
      fonte.buffer=audio;
      const ritmo=(chuva?.92:.84)+acaso()*.17;
      fonte.playbackRate.value=ritmo;
      const n=(limite-1-acaso()*2.1)/ritmo;
      const recorte=acaso()*(limite-n*ritmo);
      const pan=ctx.createStereoPanner();
      pan.pan.value=(acaso()-.5)*.64;
      const volume=(chuva?.14:.83)*(.84+acaso()*.24);
      const g=ganho(0,pan);
      pan.connect(filtro);
      fonte.connect(g);
      const t=Math.max(ctx.currentTime,inicio);
      g.gain.setValueAtTime(0,t);
      g.gain.linearRampToValueAtTime(volume,t+1.55);
      g.gain.setValueAtTime(volume,t+n-1.55);
      g.gain.linearRampToValueAtTime(0,t+n);
      conectar(fonte,pan);
      fonte.start(t,recorte);
      fonte.stop(t+n);
      inicio=t+n-1.55;
    };
    paisagem.push(()=>{if(inicio<ctx.currentTime+.36)costura();});
    costura();
  }
  const paisagem=[];
  function montar() {
    saida=ganho(0,destino||ctx.destination);
    musica=ganho(nivel,saida);
    piano=ganho(.92,musica);
    arco=ganho(1,musica);
    cordas=ganho(0,musica);
    madeira=ganho(0,musica);
    if(celulas[etapa]){
      // Dois pequenos impactos numa caixa de madeira, sem os agudos de um bip.
      const sr=ctx.sampleRate;
      estalo=ctx.createBuffer(1,Math.ceil(.083*sr),sr);
      const amostra=estalo.getChannelData(0);
      let ruido=0, s=743;
      for(let i=0;i<amostra.length;i++){
        const x=i/sr, a=2*Math.PI*x;
        s=(Math.imul(s,1664525)+1013904223)>>>0;
        ruido+=(s/2147483648-1-ruido)*(1-Math.exp(-15000/sr));
        amostra[i]=(1-Math.exp(-x*5200))*(.42*Math.sin(a*920)*Math.exp(-x*190)
          +(.25*Math.sin(a*2191)+ruido)*Math.exp(-x*235)+.31*Math.sin(a*415)*Math.exp(-x*134));
      }
    }
    // Reflexões assimétricas e escuras. Sem realimentação ou cauda infinita.
    for(const [tempo,pan,amp] of [[.041,-.72,.20],[.068,.73,.17],[.153,.21,.11]]) {
      const eco=ctx.createDelay(.2),lado=ctx.createStereoPanner();
      lado.pan.value=pan;
      eco.delayTime.value=tempo;
      const lp=ctx.createBiquadFilter();
      lp.type='lowpass'; lp.frequency.value=1480;
      musica.connect(eco).connect(lp).connect(lado).connect(ganho(amp,saida));
    }
    carregar(urlTeclas,buf=>{banco=buf;});
    if(cafe) {
      exterior=ganho(0,saida);
      pos=ctx.createStereoPanner();
      pos.connect(exterior);
      vidro=ctx.createBiquadFilter();
      vidro.type='lowpass'; vidro.Q.value=.38; vidro.frequency.value=570;
      vidro.connect(pos);
      carregar(urlRua,b=>fundo(b,false));
      carregar(urlAgua,b=>fundo(b,true));
    }
  }
  function ativarAudio() {
    if(fim)return;
    try {
      if(!ctx){
        const AC=globalThis.AudioContext||globalThis.webkitAudioContext;
        if(!AC)return;
        ctx=new AC({latencyHint:'interactive'});
        document.addEventListener('visibilitychange',()=>{
          if(fim)return;
          if(document.hidden)ctx.suspend().catch(()=>{});
          else ctx.resume().catch(()=>{});
        },{signal:vida.signal});
      }
      if(!saida)montar();
      if(ctx.state==='suspended' && !document.hidden)ctx.resume().catch(()=>{});
    } catch { /* Em leitores sem áudio, o relógio da cena segue. */ }
  }
  function nota(midi,t,volume,pan,sustentar=false) {
    const faixa=(sustentar?2:0)+(midi>=(sustentar?56:58)?1:0);
    const fonte=ctx.createBufferSource(), lado=ctx.createStereoPanner();
    fonte.buffer=banco;
    const razao=2**((midi-amostras[faixa]+(acaso()-.5)*.045)/12);
    fonte.playbackRate.value=razao;
    lado.pan.value=pan;
    const g=ganho(volume,lado);
    lado.connect(sustentar?arco:piano);
    fonte.connect(g);
    conectar(fonte,lado,true);
    fonte.start(t,faixa*6,5.99);
  }
  function toque(buffer,t,offset,razao,volume,duracao,pan,bus) {
    const fonte=ctx.createBufferSource(), lado=ctx.createStereoPanner();
    const g=ganho(0,lado);
    fonte.buffer=buffer;
    fonte.playbackRate.value=razao;
    lado.pan.value=pan;
    lado.connect(bus);
    fonte.connect(g);
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(volume,t+(buffer===estalo?.0008:.014));
    g.gain.exponentialRampToValueAtTime(.00001,t+duracao);
    conectar(fonte,lado,true);
    fonte.start(t,offset);
    fonte.stop(t+duracao);
  }
  function pulsar(t) {
    if(!banco || !ativo || transicao || pressao<=.01 || t+.105<proximaBatida)return;
    const inicio=Math.max(t+.012,proximaBatida);
    const posicao=batida%8;
    const intervalo=(.57-.30*pressao)*pulso;
    const grau=compassos[inicio<inicioAcorde?anterior:acorde];
    const indice=celulas[etapa][posicao];
    // Ataque abafado do piano em registro grave, dobrado só no clímax.
    if(indice>=0 && (posicao%2===0 || pressao>.57)){
      const midi=raiz+grau[indice]-(indice>1 || posicao===0?12:0);
      const vol=(posicao===0?.106:.063)*(.88+.22*acaso());
      toque(banco,inicio,.012,2**((midi-52)/12),vol,intervalo*2.85,(indice-1)*.22,cordas);
      if(pressao>.84 && posicao===0)
        toque(banco,inicio+.025,6.012,2**((raiz+grau[2]-64)/12),.037,.84,.21,cordas);
    }
    if(final>0 && (posicao%2===0 || (final>.73 && posicao===7))){
      const par=posicao%4===0;
      toque(estalo,inicio,0,(par?1:.90)+acaso()*.038,par?.088:.061,.075,par?-.15:.15,madeira);
    }
    batida++;
    proximaBatida=inicio+intervalo;
  }
  function lerRelogio(dados,t) {
    if(!celulas[etapa])return;
    const bloqueada=dados?.tensao==='colapso';
    const segundos=Number(dados?.segundos), duracao=Number(dados?.duracaoMemoria)||480;
    const progresso=dados?.tensao==='ativa' && Number.isFinite(segundos)
      ? limitar(1-segundos/duracao) : 0;
    pressao=curva((progresso-.22)/.78);
    final=curva((progresso-.87)/.13);
    if(!pressao){proximaBatida=0;batida=0;}
    if(bloqueada!==colapso){
      colapso=bloqueada;
      if(colapso){
        // Libera até as notas futuras do compasso. A rua tem outro barramento.
        for(const fonte of instrumentais)fonte.stop(t+.19);
        rever=false; abrirAte=prioridade=-1;
        proximo=0; compasso=0;
      }
    }
    if(dados){
      const valor=String(Math.round(100*pressao));
      if(dados.trilhaPressao!==valor)dados.trilhaPressao=valor;
    }
  }
  function compor(t) {
    const i=(entrada+compasso)%compassos.length;
    anterior=acorde; acorde=i; inicioAcorde=t;
    const grau=compassos[i];
    const frase=frases[(compasso+entrada)%frases.length];
    const passo=pulso*(.95+acaso()*.10)*(1-.23*pressao);
    // Tempo e vozes variam independentemente da fita do jogador.
    nota(raiz+grau[0],t,.029,-.20,true);
    if(compasso%3!==1)nota(raiz+grau[1],t+2.6*passo,.018,.32,true);
    for(const [delta,k,v] of frase){
      const balanco=(k-2)*.16+(acaso()-.5)*.21;
      nota(raiz+grau[k],t+delta*passo+acaso()*.067,v*(.132+acaso()*.016),balanco);
    }
    proximo=t+(7.36+(compasso%3)*.64+acaso()*.7)*passo;
    compasso++;
  }
  function destacar(segundos=1.4) {
    if(!ctx||fim)return;
    prioridade=Math.max(prioridade,ctx.currentTime+segundos);
    if(musica)suavizar(musica.gain,nivel*.12,ctx.currentTime,.021);
  }
  function revelar() {
    if(!ctx || fim)return;
    const t=ctx.currentTime;
    if(t<abrirAte)return;
    // A terça só se abre depois da ação. Não há campainha de "acerto".
    abrirAte=t+5.5;
    rever=true;
  }
  function lerEstado(e,t) {
    painel=e.canvas||canvas;
    const dados=painel?.dataset;
    lerRelogio(dados,t);
    const m=e.memoria?.estado?.();
    const total=m?.notas?.length||0;
    if(etapa==="escada" && cenaAnterior==="Ao reacender" && !m?.duracao)destacar(14);
    cenaAnterior=m?.titulo||"";
    if(total>notas || (e.revelacao && !revelada))revelar();
    notas=Math.max(notas,total);
    revelada=!!e.revelacao;
    transicao=!!e.transicao;
    pausa=e.pausa??(m?.tocando===false && m.tempo>.02 && m.tempo<m.duracao-.04);
    ouvindo=!!(e.voz || m?.tocando || dados?.enigma==='ouvindo' ||
      dados?.enigma==='erro' || dados?.bancada==='lendo' || dados?.bancada==='resposta');
    if(cafe && e.cabeca) {
      // A porta está em x=4,2 e a soleira em z=6,6.
      const x=e.cabeca.x,z=e.cabeca.z;
      if(Number.isFinite(x)&&Number.isFinite(z)){
        rua=limitar((z-5.92)/1.53);
        const perto=limitar(1-Math.hypot(x-4.2,z-6.55)/5);
        alvoRua=Math.max(rua,(aberto?.77:.13)*perto);
        lado=limitar((4.2-x)*.19,-.68,.68)*(1-rua);
      }
    }
    ultimaConsulta=t;
  }
  function atualizar(dt,estado={}) {
    if(fim || !saida || ctx.state!=='running')return;
    const t=ctx.currentTime;
    if(t-ultimaConsulta<.035)return;
    lerEstado(estado,t);
    for(const agendar of paisagem)agendar();
    if(!colapso && banco && ativo && t+.24>=proximo)compor(Math.max(t+.045,proximo));
    pulsar(t);
    if(!colapso && banco && rever && ativo && !ouvindo && t>=prioridade) {
      abrirAte=t+5.5;
      rever=false;
      nota(raiz+4,t+.13,.036,.10,true);
      nota(raiz+11,t+.82,.025,-.32,true);
    }
    const baixo=ouvindo || t<prioridade;
    const alvo=baixo?.15:(pausa?.62:1);
    const ganhoGeral=ativo && !transicao ? 1 : 0;
    suavizar(saida.gain,ganhoGeral,t,transicao?.065:.34);
    suavizar(musica.gain,colapso?0:nivel*alvo*(1-.32*rua),t,baixo||colapso?.024:.41);
    suavizar(cordas.gain,pressao,t,pressao?.31:.052);
    suavizar(madeira.gain,baixo?0:final,t,baixo||!final?.025:.15);
    suavizar(piano.gain,pausa?.065:(t<abrirAte?.51:.92),t,.21);
    suavizar(arco.gain,pausa?.83:1,t,.6);
    if(cafe) {
      suavizar(exterior.gain,(.022+alvoRua*1.04)*(baixo?.30:1),t,.23);
      suavizar(vidro.frequency,520+alvoRua*5800,t,.24);
      suavizar(pos.pan,lado,t,.19);
    }
    if((estado.canvas||canvas)?.dataset) {
      const dados=(estado.canvas||canvas).dataset;
      const modo=colapso?'colapso':!ativo?'espera':!banco?'carregando':transicao?'saindo':baixo?'escuta':t<abrirAte?'revelacao':pausa?'pausa':rua>.5?'rua':'tema';
      if(dados.trilha!==modo)dados.trilha=modo;
    }
  }
  function encerrar() {
    if(fim)return;
    fim=true;
    vida.abort();
    for(const fonte of vozes){try{fonte.stop();}catch{}}
    vozes.clear();
    instrumentais.clear();
    paisagem.length=0;
    banco=null;
    saida?.disconnect();
    if(!contexto && ctx && ctx.state!=='closed')ctx.close().catch(()=>{});
    if(painel?.dataset){delete painel.dataset.trilha;delete painel.dataset.trilhaPressao;}
  }
  return {ativarAudio,atualizar,encerrar,destacar,revelar,
    ambiente(ligado){ativo=!!ligado;},
    portaRua(abriu){aberto=!!abriu;},
    get rua(){return rua;}};
}
