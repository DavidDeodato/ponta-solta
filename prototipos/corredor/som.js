// Material de sala, passos e papel vêm do acervo do próprio jogo, em mono.
// A mesma sequência temporal alimenta os bipes e o LED físico do rádio.
const pulsos=[[.24,.13,937],[.51,.14,1250],[.81,.26,937]];
export const sinalAceso=t=>pulsos.some(([inicio,duracao])=>t>=inicio&&t<inicio+duracao);

export function criarSom(){
  let ctx,master,reverb,ambiente,ruido,fechado=false;
  const clipes={},abortar=new AbortController();
  let pan=0,passosPendentes=false,canalAtual=null,emitindo=false;
  function interromperChamada(){
    if(!canalAtual)return;
    // A pausa da fita deve cortar inclusive as notas agendadas para o futuro.
    // A curta rampa tira o estalo sem silenciar chuva, passos e papel.
    canalAtual.gain.setTargetAtTime(0,ctx.currentTime,.003);
    canalAtual=null;
  }
  function saida(v,p=0){
    const g=ctx.createGain(),s=ctx.createStereoPanner();
    s.pan.value=p;g.gain.value=v;g.connect(s);
    if(emitindo)s.connect(canalAtual);
    else {s.connect(master);s.connect(reverb);}
    return g;
  }
  function amostra(nome,v,tom=1,p=0,atraso=0,loop=false){
    if(!clipes[nome])return;
    const som=ctx.createBufferSource();
    som.buffer=clipes[nome];som.playbackRate.value=tom;
    som.loop=loop;som.connect(saida(v,p));som.start(ctx.currentTime+atraso);
    return som;
  }
  function nota(freq,nivel,duracao,atraso=0,p=pan,radio=false){
    const hora=ctx.currentTime+atraso;
    const os=ctx.createOscillator(),g=saida(.0001,p);
    os.type=radio?"triangle":"sine";
    os.frequency.value=freq;os.connect(g);
    g.gain.setValueAtTime(.0001,hora);
    g.gain.linearRampToValueAtTime(nivel,hora+.006);
    if(radio)g.gain.setValueAtTime(nivel*.9,hora+duracao-.018);
    g.gain.exponentialRampToValueAtTime(.0001,hora+duracao);
    os.start(hora);os.stop(hora+duracao+.02);
  }
  function sopro(nivel,hz,duracao,atraso,p=pan){
    const hora=ctx.currentTime+atraso;
    const som=ctx.createBufferSource(),filtro=ctx.createBiquadFilter(),g=saida(.0001,p);
    filtro.type="bandpass";filtro.frequency.value=hz;filtro.Q.value=.8;
    som.buffer=ruido;som.connect(filtro);filtro.connect(g);
    g.gain.setValueAtTime(.0001,hora);
    g.gain.linearRampToValueAtTime(nivel,hora+.008);
    g.gain.exponentialRampToValueAtTime(.0001,hora+duracao);
    som.start(hora,Math.random()*.35);som.stop(hora+duracao);
  }
  function metal(volume,tom=1,atraso=0){
    const modos=[161,282,504,743,1273,2090];
    for(let j=0;j<modos.length;j++)nota(modos[j]*tom,volume/(j+1),.66-j*.081,atraso);
    sopro(volume*1.8,1790,.17,atraso);
  }
  function tocar(acao,desde=0){
    if(!ctx||fechado)return;
    emitindo=acao==="canal1"||acao==="canal2";
    if(emitindo){
      interromperChamada();
      canalAtual=ctx.createGain();
      canalAtual.connect(master);canalAtual.connect(reverb);
    }
    switch(acao){
      case "abrir":
        metal(.096,1.26);sopro(.072,524,.65,.05);metal(.11,.76,.61);break;
      case "folha":amostra("papel",.92,.96);sopro(.044,3312,.42,0);break;
      case "passos":
        if(!clipes.passos){passosPendentes=true;break;}
        passosPendentes=false;
        amostra("tecido",.47,.76,0);
        // Preservar os ataques curtos do calcanhar sem saturar o canal esquerdo.
        amostra("passos",1.54,.98,-.65,.46);
        amostra("passos",2.09,.92,-.36,1.98);
        nota(78,.059,1.95,.53,-.47);
        break;
      case "vidro":
        amostra("tecido",.91,.87,-.18);sopro(.091,2820,.35,.08);sopro(.062,1850,.35,.45);break;
      case "canal1":
        metal(.024,2.4);sopro(.183,1760,.38,.11);
        nota(530,.076,.13,.24,pan,true);
        sopro(.063,900,.5,.82);break;
      case "canal2":
        if(desde===0)metal(.024,2.4);
        if(desde<=.09)sopro(.16,2040,.39,.09-desde);
        for(const [inicio,duracao,freq] of pulsos){
          const restante=Math.min(duracao,inicio+duracao-desde);
          if(restante>.024)nota(freq,.083,restante,Math.max(0,inicio-desde),-.33,true);
        }
        if(desde<=1.11)sopro(.13,2320,.29,1.11-desde,-.32);
        break;
      case "erro":nota(283,.055,.3);nota(212,.051,.51,.15);break;
      case "descoberta":
        nota(522,.067,.64);nota(783,.052,.82,.125);nota(1044,.038,.94,.246);break;
      case "placa":metal(.066,1.53);sopro(.06,1013,.51,.021);metal(.062,1.03,.41);break;
      case "guardar":amostra("papel",1,.86,pan);metal(.061,1.09,.87);break;
      case "porta":metal(.092,.56);break;
    }
    emitindo=false;
  }
  function ativar(){
    if(fechado)return;
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return;
    if(!ctx){
      try{ctx=new AC({latencyHint:"interactive"});}catch{return;}
      const comp=ctx.createDynamicsCompressor();
      comp.threshold.value=-18;comp.ratio.value=3.5;comp.attack.value=.0018;
      master=ctx.createGain();master.gain.value=.83;master.connect(comp);comp.connect(ctx.destination);
      const sr=ctx.sampleRate;
      reverb=ctx.createConvolver();
      const ir=ctx.createBuffer(2,Math.floor(sr*.79),sr);
      for(let canal=0;canal<2;canal++){
        const d=ir.getChannelData(canal);
        for(let i=0;i<d.length;i++)d[i]=(2*Math.random()-1)*(1-i/d.length)**3;
      }
      reverb.buffer=ir;const eco=ctx.createGain();eco.gain.value=.23;
      reverb.connect(eco);eco.connect(master);
      ruido=ctx.createBuffer(1,sr*2,sr);
      const n=ruido.getChannelData(0);
      for(let i=0;i<n.length;i++)n[i]=Math.random()*2-1;
      for(const id of ["rua","passos","tecido","papel"]){
        fetch(new URL("./audio/"+id+".wav",import.meta.url),{signal:abortar.signal})
          .then(res=>res.ok?res.arrayBuffer():null)
          .then(data=>data&&!fechado?ctx.decodeAudioData(data):null)
          .then(buffer=>{
            if(fechado||!buffer)return;
            clipes[id]=buffer;
            if(id==="passos"&&passosPendentes)tocar("passos");
            if(id==="rua")ambiente=amostra("rua",.47,.89,.41,0,true);
          }).catch(()=>{}); // A cena e as alternativas visuais funcionam sem som.
      }
    }
    if(ctx.state==="suspended")ctx.resume().catch(()=>{});
  }
  return {ativar,tocar,interromperChamada,localizar(cabeca,direcao,alvo){
    const x=alvo.x-cabeca.x,z=alvo.z-cabeca.z;
    pan=.8*(-direcao.z*x+direcao.x*z)/Math.max(.15,Math.hypot(x,z));
  },encerrar(){
    fechado=true;abortar.abort();
    if(ambiente)ambiente.stop();
    if(ctx&&ctx.state!=="closed")ctx.close().catch(()=>{});
  }};
}
