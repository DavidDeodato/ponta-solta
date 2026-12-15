import { agora as instante } from "./relogio.js";
import * as T from "../../demo/assets/three.module.min.js";
import {criarBalao} from "./balao.js";
import {falasMedica, duracoesMedica, vozDeTeo} from "./falas-medica.js";
import {trechosDoRecado} from "./celular.js";
import { criarArDaSala, grelhaDaSala } from "./ambientacao-clinica.js";
const despedidaDoRecado=trechosDoRecado[1].inicio;

// A pista só aparece se o jogador ficar parado. Na bandeja aponta para o
// aparelho. Durante a inspeção no PC acompanha o verso até o primeiro giro.
function criarPistaDoLeito(scene,canvas){
  const c=document.createElement("canvas");c.width=640;c.height=132;
  const g=c.getContext("2d"),mapa=new T.CanvasTexture(c);
  mapa.colorSpace=T.SRGBColorSpace;
  const placa=new T.Sprite(new T.SpriteMaterial({map:mapa,depthWrite:false}));
  const deslocamento=new T.Vector3(0,.064,-.084);
  placa.name="Gesto do celular";placa.visible=false;scene.add(placa);
  let anterior="";
  return function indicar(gesto,vista,aparelho){
    if(gesto!==anterior){
      anterior=gesto;placa.visible=!!gesto;
      if(!gesto){delete canvas.dataset.gestoLeito;return}
      canvas.dataset.gestoLeito=gesto;
      g.clearRect(0,0,640,132);
      g.fillStyle="#2c2337";g.strokeStyle="#ebbc98";g.lineWidth=5;
      g.beginPath();g.roundRect(5,5,630,96,25);g.fill();g.stroke();
      g.fillStyle="#ebbc98";g.beginPath();g.moveTo(294,101);g.lineTo(320,130);g.lineTo(346,101);g.fill();
      g.textBaseline="middle";g.textAlign="center";g.font="650 47px system-ui";g.fillStyle="#fff2dc";
      g.fillText(gesto==="pegar"?"Segure o botão lateral":gesto==="virar"?"Arraste para virar":"Clique no celular",320,51,582);
      mapa.needsUpdate=true;
    }
    if(!gesto)return;
    const virar=gesto==="virar";
    const largura=virar?Math.min(.159,.30/vista.projectionMatrix.elements[0]):.238;
    placa.scale.set(largura,largura*c.height/c.width,1);
    if(virar)vista.localToWorld(placa.position.set(0,.044,-.25));
    else placa.position.copy(aparelho).add(deslocamento);
  };
}

export function dirigirDespertar({scene, camera, renderer, canvas, carregarMedica, telefone, monitorLeito, ala}) {
  const {alvo:fonteDoRecado,mostrar:mostrarTelefone}=telefone;
  const balao=criarBalao(scene), boca=new T.Vector3();
  const falaTeo=criarBalao(scene,false,true);
  const legendaTeo=scene.getObjectByName("Legenda de Téo");
  const falaMedica=scene.getObjectByName("Fala da médica");
  const altoDaVista=new T.Vector3();
  const pontaDaFala=new T.Vector3();
  // Ao baixar os olhos para o cartucho, a boca pode ficar acima da tela.
  // Reserve a faixa de cima para o balão sem encobrir a etiqueta ou as teclas.
  function enquadrarNaBancada(vista){
    if(!falaMedica?.visible)return;
    const p=pontaDaFala.copy(falaMedica.position).applyMatrix4(vista.matrixWorldInverse);
    if(p.z>=-.1)return;
    const mw=-p.z/vista.projectionMatrix.elements[0],mh=-p.z/vista.projectionMatrix.elements[5];
    const {scale,center}=falaMedica;
    scale.multiplyScalar(Math.min(1,1.73*mw/scale.x,.51*mh/scale.y));
    p.x=T.MathUtils.clamp(p.x,scale.x*center.x-.94*mw,.94*mw-scale.x*(1-center.x));
    p.y=T.MathUtils.clamp(p.y,scale.y*center.y-.94*mh,.94*mh-scale.y*(1-center.y));
    falaMedica.position.copy(p).applyMatrix4(vista.matrixWorld);
  }
  const falaGravada=criarBalao(scene,true), posicaoCelular=new T.Vector3();
  let ultimaLegenda="";
  let manuseandoDesde=null, proximaIndicacao=Infinity, indicarAte=0;
  const direcaoCelular=new T.Vector3();
  const indicarGesto=criarPistaDoLeito(scene,canvas);
  const posicaoMonitor=new T.Vector3(),bordaMonitor=new T.Vector3();
  let esperaCelular=null;
  function legendarRecado(frase){
    if(frase===ultimaLegenda)return;
    ultimaLegenda=frase;
    falaGravada.falar(frase);legenda.textContent=frase;
  }
  const material=new T.MeshBasicMaterial({color:0x090710,side:T.BackSide,transparent:true,depthTest:false,depthWrite:false,toneMapped:false});
  const palpebras=new T.Mesh(new T.SphereGeometry(.65,12,8),material);
  palpebras.renderOrder=100;
  scene.add(palpebras);
  const voz=document.createElement("audio");
  voz.id="voz-medica";voz.preload="auto";voz.src="voz/n-pergunta.mp3";document.body.append(voz);
  const recado=document.querySelector("#recado");
  let sonsEmPausa=[];
  const legenda=document.querySelector("#legenda");
  const relogio=()=>instante()/1000;
  let inicio, atriz, falando=false, foco="paciente", ativo=true, estado="aguardando", etapa=0;
  let faixa="",frase=-1,marca=0;
  // Uma requisição pendente pode ficar sem erro, sem pausa e sem avançar.
  // Medir pelo relógio do jogo preserva as pausas quando o visor sai de foco.
  const toleranciaSemAudio=3.2;
  let posicaoVoz=0,avancoVoz=0,posicaoRecado=0,avancoRecado=0;
  let proximas=[], depoisDoDialogo=null, responderEm=0;
  const emPrimeiraPessoa=()=>vozDeTeo.has(faixa);
  let contexto,analisador,amostras,vozNoQuarto,telefoneNoQuarto;
  let somDoCorredor, volumeDoCorredor, ambienteEmPausa=false, ultimoVolume=-1;
  let ventilacao, volumeDaSala, ultimoVolumeDaSala=-1;
  const pontoDoCorredor=new T.Vector3(-2.28,1.65,-4.48);
  const inversaDaCabeca=new T.Quaternion(), somRelativo=new T.Vector3();
  function fontePosicional(){
    const fonte=contexto.createPanner();
    fonte.panningModel="HRTF";
    fonte.distanceModel="inverse";
    fonte.refDistance=1;
    fonte.maxDistance=4;
    fonte.rolloffFactor=.4;
    fonte.connect(contexto.destination);
    return fonte;
  }
  function posicionarSom(fonte,ponto){
    somRelativo.subVectors(ponto,olhos).applyQuaternion(inversaDaCabeca);
    fonte.positionX.value=somRelativo.x;
    fonte.positionY.value=somRelativo.y;
    fonte.positionZ.value=somRelativo.z;
  }
  async function abrirAmbiente(){
    if(!contexto)return;
    ventilacao=fontePosicional();
    ventilacao.refDistance=1.4;
    volumeDaSala=contexto.createGain();volumeDaSala.gain.value=0;
    volumeDaSala.connect(ventilacao);
    // A fonte se encerra junto com o AudioContext ao sair do hospital.
    const ar=criarArDaSala(contexto);
    ar.connect(volumeDaSala);ar.start();
    try{
      const url=new URL("../abertura-memoria/intro-v3/audio/s/amb_hospital.mp3",import.meta.url);
      const resposta=await fetch(url);
      if(!resposta.ok || !ativo)return;
      const buffer=await contexto.decodeAudioData(await resposta.arrayBuffer());
      if(!ativo)return;
      somDoCorredor=fontePosicional();
      somDoCorredor.refDistance=3;
      somDoCorredor.maxDistance=12;
      somDoCorredor.rolloffFactor=.7;
      volumeDoCorredor=contexto.createGain();
      volumeDoCorredor.gain.value=0;
      const fonte=contexto.createBufferSource();
      fonte.buffer=buffer;fonte.loop=true;
      fonte.connect(volumeDoCorredor).connect(somDoCorredor);
      fonte.start();
    }catch{ /* O despertar também pode ser jogado sem o ambiente. */ }
  }
  function ajustarAmbiente(ouvindoFala){
    if(!volumeDoCorredor)return;
    const volume=ambienteEmPausa ? 0 : (ouvindoFala ? .65 : 1.2);
    if(volume===ultimoVolume)return;
    ultimoVolume=volume;
    volumeDoCorredor.gain.setTargetAtTime(volume,contexto.currentTime,ambienteEmPausa ? .018 : .24);
  }
  function ajustarArDaSala(ouvindoFala){
    if(!volumeDaSala)return;
    const naSala=olhos.x < -4.15 && olhos.z < -2.67;
    const volume=ambienteEmPausa || !naSala ? 0 : ouvindoFala ? .12 : .28;
    if(volume!==ultimoVolumeDaSala){
      ultimoVolumeDaSala=volume;
      volumeDaSala.gain.setTargetAtTime(volume,contexto.currentTime,ambienteEmPausa?.018:.34);
      canvas.dataset.ventilacao=volume===0?"inaudivel":ouvindoFala?"suave":"ativa";
    }
    if(volume>0)posicionarSom(ventilacao,grelhaDaSala);
  }
  const olhar=new T.Vector3(), paraMedica=new T.Vector3(), olhos=new T.Vector3();
  let contato=0,ultimoFrame=0,recadoRevisto=false,explicarDepois=false,jaExplicou=false;
  let acenou=false, inclinacaoInicial=null, comecouAceno=null;
  function notarAceno(vista,t){
    atriz.boca(boca);vista.getWorldPosition(olhos);vista.getWorldDirection(olhar);
    paraMedica.subVectors(boca,olhos).normalize();
    // O jogador primeiro encara a médica. Só uma descida e uma volta breves
    // contam como resposta; baixar a cabeça para procurar o celular não conta.
    const alinhamento=olhar.dot(paraMedica), pitch=Math.asin(T.MathUtils.clamp(olhar.y,-1,1));
    if(alinhamento<.75 || (comecouAceno!==null && t-comecouAceno>1.35)){
      inclinacaoInicial=comecouAceno=null;
      return false;
    }
    if(inclinacaoInicial===null){
      if(alinhamento>.94)inclinacaoInicial=pitch;
    }else if(comecouAceno===null){
      if(alinhamento>.94)inclinacaoInicial=Math.max(inclinacaoInicial,pitch);
      if(inclinacaoInicial-pitch>.17)comecouAceno=t;
    }else if(alinhamento>.92 && pitch>=inclinacaoInicial-.075){
      const valido=t-comecouAceno>=.075;
      inclinacaoInicial=comecouAceno=null;
      return valido;
    }
    return false;
  }
  function reconhecer(){
    if(etapa!==2)return;
    foco="resposta";etapa=5;marca=relogio();
  }
  function estadoPara(s){estado=s;canvas.dataset.estado=s}
  estadoPara(estado);
  function texto(t){
    const teo=emPrimeiraPessoa();
    balao.falar(teo?"":t);falaTeo.falar(teo?t:"");
    legenda.textContent=teo&&t?"Téo: "+t:t;
  }
  function pararDialogo(){
    proximas=[];depoisDoDialogo=null;voz.pause();faixa="";frase=-1;
    falando=false;foco="paciente";texto("");delete canvas.dataset.interlocutorHospital;delete canvas.dataset.falaHospital;
  }
  function dialogo(linhas,aoFim){
    pararDialogo();proximas=[...linhas];depoisDoDialogo=aoFim;proximaFala();
  }
  function proximaFala(){
    if(proximas.length){falar(proximas.shift(),"paciente");return}
    const fim=depoisDoDialogo;depoisDoDialogo=null;fim?.();
  }
  function liberarTelefone(){
    etapa=0;estadoPara("telefone");mostrarTelefone(true);proximaIndicacao=relogio()+6;
  }
  function convidar(){
    estadoPara("convite");ala.pronto();mostrarTelefone(true);
  }
  function retornoAoPaciente(){
    dialogo(["estranha","pista","pergunta-exame","central"],convidar);
  }
  function varrer(){pararDialogo();explicarDepois=false;jaExplicou=true}
  function apresentarCartuchos(){
    dialogo(["cartuchos","voltar"]);
  }
  canvas.addEventListener("hospital:varredura",varrer);
  canvas.addEventListener("hospital:fragmentos",apresentarCartuchos);
  canvas.addEventListener("hospital:reescuta",pararDialogo);
  function prepararAudio(aquecerVoz=true){
    if(contexto){contexto.resume().catch(()=>{});return}
    try {
      contexto=new AudioContext();
      analisador=contexto.createAnalyser();analisador.fftSize=256;amostras=new Uint8Array(analisador.fftSize);
      vozNoQuarto=fontePosicional();telefoneNoQuarto=fontePosicional();
      contexto.createMediaElementSource(voz).connect(analisador).connect(vozNoQuarto);
      contexto.createMediaElementSource(recado).connect(telefoneNoQuarto);
      contexto.resume().catch(()=>{});
      if(!aquecerVoz)return;
      // Desbloqueia o mesmo elemento no gesto que inicia a partida.
      voz.muted=true;const play=voz.play();
      play?.then(()=>{if(!faixa){voz.pause();voz.currentTime=0}voz.muted=false}).catch(()=>{voz.muted=false});
    } catch {voz.muted=false}
  }
  function falar(id,alvo){
    faixa=id;frase=-1;foco=alvo;falando=true;
    marca=avancoVoz=relogio();posicaoVoz=0;canvas.dataset.falaHospital=id;
    canvas.dataset.interlocutorHospital=emPrimeiraPessoa()?"teo":"medica";
    voz.muted=false;voz.src="voz/n-"+id+".mp3";
    voz.play().catch(()=>{});
    sincronizar();
  }
  function sincronizar(){
    const linhas=falasMedica[faixa];if(!linhas)return;
    const agora=relogio();
    let comSom=!voz.paused && !voz.error;
    if(comSom && voz.currentTime>posicaoVoz){
      posicaoVoz=voz.currentTime;avancoVoz=agora;
    }else if(comSom && !voz.ended && agora-avancoVoz>toleranciaSemAudio){
      voz.pause();marca=agora-posicaoVoz;comSom=false;
    }
    const tempo=comSom ? voz.currentTime : agora-marca;
    let indice=0;
    while(indice+1<linhas.length && linhas[indice+1].inicio<=tempo)indice++;
    if(indice!==frase){
      frase=indice;texto(linhas[indice].texto);
      if(faixa==="central" && linhas[indice].foco)monitorLeito.desenhar(linhas[indice].foco);
    }
    if(voz.ended || (!comSom && tempo>=duracoesMedica[faixa]+.15)) {
      faixa="";falando=false;texto("");foco="paciente";marca=relogio();
      delete canvas.dataset.interlocutorHospital;delete canvas.dataset.falaHospital;
      responderEm=marca+.25;
    }
  }
  function abrirTranscricao(){
    if(!["telefone","convite","recado"].includes(estado))return;
    if(estado!=="recado")recadoRevisto=estado==="convite";
    estadoPara("transcricao");recado.pause();legendarRecado("");mostrarTelefone(false);
  }
  function aposRecado(){
    if(estado!=="recado" && estado!=="transcricao")return;
    if(estado==="transcricao")telefone.confirmarLeitura();
    legendarRecado("");
    if(recadoRevisto){estadoPara("convite");mostrarTelefone(true);return}
    estadoPara("conversa");etapa=3;marca=relogio();
  }
  recado.onended=()=>{if(estado==="recado")aposRecado()};
  function falhaNoRecado(){
    if(ativo && estado==="recado")abrirTranscricao();
  }
  recado.onerror=falhaNoRecado;
  function tocarRecado(){
    if(recado.error){falhaNoRecado();return}
    posicaoRecado=recado.currentTime;avancoRecado=relogio();
    recado.play().catch(erro=>{if(erro.name!=="AbortError")falhaNoRecado()});
  }
  const efeitos=new Map();
  const emissores=new Map();
  let vibracaoAte=0,efeitoAte=0;
  function construirEfeito(nome){
    const duracao=nome==="chamado"?.41:nome==="porta"?.59:.145;
    const buffer=contexto.createBuffer(1,Math.ceil(duracao*contexto.sampleRate),contexto.sampleRate);
    const dados=buffer.getChannelData(0);
    let ruido=0;
    for(let i=0;i<dados.length;i++){
      const t=i/contexto.sampleRate;
      if(nome==="chamado"){
        const segundo=t>=.17, fase=segundo?t-.17:t;
        const hz=segundo?622.25:466.16;
        const onda=2*Math.PI*hz*fase;
        const envelope=Math.min(1,fase/.012)*Math.exp(-fase*19)*Math.min(1,(duracao-t)/.02);
        dados[i]=(.61*Math.sin(onda)+.12*Math.sin(2*onda))*envelope*
          (segundo?1:Math.min(1,(.17-t)/.018));
        continue;
      }
      ruido=.82*ruido+(Math.random()*2-1)*.18;
      if(nome==="porta"){
        const chaveta=ruido*Math.exp(-55*t);
        const amortecedor=Math.sin(t*2*Math.PI*110)*Math.exp(-12*t)*.11;
        const atrito=ruido*.29*Math.sin(Math.PI*t/duracao)**2;
        dados[i]=chaveta*.54+amortecedor+atrito;
      } else {
        dados[i]=(ruido*.33+Math.sin(t*2*Math.PI*80)*.11)*Math.exp(-28*t);
      }
    }
    return buffer;
  }
  function somNoMundo(nome,fonte,vista){
    if(contexto?.state!=="running")return;
    if(!efeitos.has(nome))efeitos.set(nome,construirEfeito(nome));
    let emissor=emissores.get(nome);
    if(!emissor){
      emissor={panner:fontePosicional(),ponto:new T.Vector3(),ate:0};
      emissores.set(nome,emissor);
    }
    vista.getWorldPosition(olhos);vista.getWorldQuaternion(inversaDaCabeca).invert();
    emissor.ponto.copy(fonte);
    posicionarSom(emissor.panner,emissor.ponto);
    const sinal=contexto.createBufferSource(),ganho=contexto.createGain();
    sinal.buffer=efeitos.get(nome);
    emissor.ate=contexto.currentTime+sinal.buffer.duration;
    efeitoAte=Math.max(efeitoAte,emissor.ate);
    ganho.gain.value=nome==="porta"?.22:nome==="chamado"?.20:.13;
    sinal.connect(ganho).connect(emissor.panner);
    sinal.start();
    sinal.onended=()=>{sinal.disconnect();ganho.disconnect()};
  }
  return {
    posicionarAlvoDaMedica(alvo){if(atriz)alvo.copy(boca)},
    desbloquear:prepararAudio,somNoMundo,
    pausar(){
      ala.pausarReescuta?.();ambienteEmPausa=true;ajustarAmbiente(false);ajustarArDaSala(false);
      inclinacaoInicial=comecouAceno=null;
      sonsEmPausa=[voz,recado].filter(som=>!som.paused && !som.ended);
      for(const som of sonsEmPausa)som.pause();
    },
    retomar(){
      ambienteEmPausa=false;
      if(sonsEmPausa.length)prepararAudio();
      for(const som of sonsEmPausa){
        if(som===recado)tocarRecado();
        else {avancoVoz=relogio();som.play().catch(()=>{})}
      }
      sonsEmPausa=[];
    },
    vibrar(){
      if(contexto?.state!=="running" || !telefoneNoQuarto)return;
      const t=contexto.currentTime;
      vibracaoAte=t+.50;
      for(const atraso of [0,.32]){
        const osc=contexto.createOscillator(),vol=contexto.createGain();
        osc.type="triangle";osc.frequency.setValueAtTime(132,t+atraso);osc.frequency.exponentialRampToValueAtTime(95,t+atraso+.14);
        vol.gain.setValueAtTime(.0001,t+atraso);vol.gain.exponentialRampToValueAtTime(.028,t+atraso+.035);
        vol.gain.exponentialRampToValueAtTime(.0001,t+atraso+.16);
        osc.connect(vol).connect(telefoneNoQuarto);osc.start(t+atraso);osc.stop(t+atraso+.17);
        osc.onended=()=>{osc.disconnect();vol.disconnect()};
      }
    },
    async comecar({retomarLaboratorio=false,antesDoCafe=false}={}){
      if(estado!=="aguardando")return;
      atriz=await carregarMedica();
      estadoPara("despertar");
      abrirAmbiente();
      let retomou=retomarLaboratorio;
      ala.ligarNPC(atriz,()=>{
        dialogo(retomou?["retomar","teste"]:["teste"]);retomou=false;
      },()=>{if(!jaExplicou)explicarDepois=true});
      if(retomarLaboratorio || antesDoCafe){
        inicio=relogio()-3;etapa=0;
        mostrarTelefone(false);estadoPara("percurso");ala.retomarLaboratorio(antesDoCafe);
      }else{inicio=relogio();etapa=1}
    },
    agir(nome){
      if(nome==="ler-recado"){
        if(estado==="transcricao")aposRecado();else abrirTranscricao();
        return;
      }
      if(nome==="telefone" && estado==="recado"){
        if(recado.paused)tocarRecado();else recado.pause();
        return;
      }
      if(etapa===2 && nome==="medica"){reconhecer();return}
      if((estado==="telefone" || estado==="convite") && nome==="telefone"){
        recadoRevisto=estado==="convite";
        mostrarTelefone(false);estadoPara("recado");recado.currentTime=0;
        tocarRecado();
      }
    },
    atualizar(vista){
      if(!ativo)return;
      const xr=renderer.xr.isPresenting;
      vista.getWorldPosition(palpebras.position);
      if(inicio===undefined)return;
      const t=relogio()-inicio;
      if((ala.levantou || canvas.dataset.percursoHospital==="levantando") &&
         (estado==="convite" || ((estado==="recado" || estado==="transcricao")&&recadoRevisto))){
        recado.pause();legendarRecado("");telefone.recolher();estadoPara("percurso");
        indicarGesto("");
      }
      if(estado==="recado" && !recado.paused && !recado.ended){
        if(recado.currentTime>posicaoRecado){
          posicaoRecado=recado.currentTime;avancoRecado=relogio();
        }else if(relogio()-avancoRecado>toleranciaSemAudio)falhaNoRecado();
      }
      if(estado==="recado"){
        const trecho=trechosDoRecado[recado.currentTime<despedidaDoRecado?0:1];
        legendarRecado(recado.paused?"":trecho.texto);
        fonteDoRecado.localToWorld(posicaoCelular.set(0,.068,.008));
        falaGravada.acompanhar(posicaoCelular,vista,xr);
      }
      material.opacity=1-T.MathUtils.smoothstep(t,.12,2.1);
      palpebras.visible=material.opacity>.002;
      if(xr&&!acenou&&((faixa==="pergunta"&&voz.currentTime>.7)||etapa===2)&&notarAceno(vista,t)){
        acenou=true;foco="resposta";
        canvas.dataset.respostaAoDespertar="aceno";
        if(etapa===2)reconhecer();
      }
      if(etapa===1 && t>2.5){
        etapa=0;dialogo(["pergunta"],()=>{etapa=acenou?5:2;marca=relogio()});
      }else if(etapa===2){
        atriz.boca(boca);vista.getWorldPosition(olhos);vista.getWorldDirection(olhar);
        paraMedica.subVectors(boca,olhos).normalize();
        contato=olhar.dot(paraMedica)>.966?contato+Math.min(.1,t-ultimoFrame):0;
        if(contato>.45 || relogio()-marca>1.1)reconhecer();
      }else if(etapa===5 && relogio()-marca>.35){
        etapa=0;dialogo(["ultima","telefone"],liberarTelefone);
      }else if(etapa===3 && relogio()-marca>.55){
        etapa=0;retornoAoPaciente();
      }
      ultimoFrame=t;
      if((faixa==="teste"||faixa==="retomar") && canvas.dataset.percursoHospital!=="laboratorio"){
        pararDialogo();
      }
      if(explicarDepois){
        explicarDepois=false;jaExplicou=true;dialogo(["resultado","duvida","consentir"]);
      }
      if(faixa)sincronizar();
      else if((proximas.length||depoisDoDialogo) && relogio()>=responderEm)proximaFala();
      let volume=0;
      if(falando && !emPrimeiraPessoa() && analisador && !voz.paused){
        analisador.getByteTimeDomainData(amostras);
        volume=Math.min(1,Math.sqrt(amostras.reduce((sum,n)=>sum+((n-128)/128)**2,0)/amostras.length)*7);
      }
      let olharDaMedica=foco, focoFisico=ala.alvoDoGesto;
      const noLeito=!ala.levantou;
      if(noLeito){
        const segurando=telefone.estado==="mao" || telefone.estado==="leitura";
        if(segurando){
          manuseandoDesde??=t;
          indicarAte=0;
        }else if(manuseandoDesde!==null){
          manuseandoDesde=null;
          if(estado==="telefone")proximaIndicacao=relogio()+6;
        }
        const paciente=vista.getWorldPosition(olhos);
        const aparelho=fonteDoRecado.getWorldPosition(posicaoCelular);
        const pendente=estado==="telefone"||estado==="transcricao"||(estado==="recado"&&recado.paused);
        const pousado=pendente&&telefone.estado==="mesa";
        if(pousado)esperaCelular??=t;
        else esperaCelular=null;
        const virar=!xr&&telefone.estado==="leitura"&&t-manuseandoDesde>.42&&canvas.dataset.faceCelular==="verso";
        indicarGesto(virar?"virar":pousado&&t-esperaCelular>4.2?(xr?"pegar":"clicar"):"",vista,aparelho);
        if(estado==="telefone" && telefone.estado==="mesa" && relogio()>=proximaIndicacao){
          vista.getWorldDirection(olhar);
          if(olhar.dot(direcaoCelular.subVectors(aparelho,paciente).normalize())<.88){
            indicarAte=t+1.7;proximaIndicacao=Infinity;
          }
        }
        const pegouAgora=segurando && t-manuseandoDesde<1.25 && (estado==="telefone" || estado==="convite");
        const ouvindo=estado==="recado" && !recado.paused && recado.currentTime<despedidaDoRecado;
        if(faixa==="telefone" && falasMedica.telefone[frase]?.foco==="telefone"){
          olharDaMedica=segurando?"escutando":"telefone";focoFisico=aparelho;
        }else if(pegouAgora || ouvindo){
          olharDaMedica="escutando";focoFisico=aparelho;
        }else if(estado==="telefone" && !segurando && t<indicarAte){
          olharDaMedica="telefone";focoFisico=aparelho;
        }else if(!focoFisico && (foco==="paciente" || foco==="resposta" || (faixa==="central" && !falasMedica[faixa][frase]?.foco))){
          focoFisico=paciente;
        }
      }
      if(faixa==="central"){
        // Indica a borda mais próxima sem pôr a mão sobre a linha pontilhada.
        // O braço relaxa antes da pergunta final e volta a apontar para a grade só no convite.
        if(falasMedica.central[frase]?.foco){
          focoFisico=monitorLeito.frame.getWorldPosition(posicaoMonitor);
          const s=voz.paused||voz.error?relogio()-marca:voz.currentTime;
          const trechos=falasMedica.central;
          const inicio=trechos[frase-1]?.foco ? trechos[frase-1].inicio : trechos[frase].inicio;
          const fim=trechos[frase+1]?.foco ? trechos[frase+2].inicio : trechos[frase+1].inicio;
          const peso=T.MathUtils.smoothstep(s,inicio,inicio+.85)*(1-T.MathUtils.smoothstep(s,fim-1,fim));
          const borda=monitorLeito.frame.localToWorld(bordaMonitor.set(.228,-.125,.078));
          atriz.alcancar(borda,.85*peso,-1);
        }else atriz.alcancar(null,0);
      }
      if(faixa==="teste"){
        if(falasMedica[faixa][frase]?.foco==="bandeja")olharDaMedica=ala.leitor.nivel==="apoio"?"bandeja":"paciente";
        else olharDaMedica="leitor";
      }
      if(faixa==="resultado" || (faixa==="cartuchos" && frase<=1)){
        olharDaMedica="resultado-visor";focoFisico=ala.monitor.position;
      }else if(faixa==="cartuchos" || emPrimeiraPessoa()){
        olharDaMedica="ouvindo-paciente";focoFisico=vista.getWorldPosition(olhos);
      }
      if(ala.luzDoCorredor){olharDaMedica="chamado";focoFisico=ala.luzDoCorredor;}
      const passoNaChegada=atriz.update(t,volume,olharDaMedica,focoFisico);
      if(passoNaChegada)somNoMundo("passo",atriz.posicao,vista);
      atriz.boca(boca);
      let painelEmUso=null;
      if(faixa==="central" && falasMedica[faixa][frase]?.foco)painelEmUso=monitorLeito.frame;
      if(faixa==="teste" || ["resultado","consentir","cartuchos"].includes(faixa))painelEmUso=ala.monitor;
      balao.acompanhar(boca,vista,xr,painelEmUso,faixa==="teste");
      if(!xr && painelEmUso && painelEmUso===ala.monitor)enquadrarNaBancada(vista);
      falaTeo.acompanhar(boca,vista,xr);
      // A faixa de baixo contém os comandos da bancada e a transcrição do
      // aparelho. Nas respostas a esses objetos Téo fala acima deles.
      if(legendaTeo?.visible && (faixa==="duvida"||faixa==="voltar"||
          (faixa==="estranha" && (telefone.estado==="mao"||telefone.estado==="leitura")))){
        const metade=1/vista.projectionMatrix.elements[5];
        const altura=Math.min(.46,metade*.69);
        altoDaVista.setFromMatrixColumn(vista.matrixWorld,1);
        legendaTeo.position.addScaledVector(altoDaVista,Math.min(.34,metade*.63)+altura);
      }
      if(contexto?.state==="running" && (ventilacao || somDoCorredor || falando || estado==="recado" || contexto.currentTime<Math.max(vibracaoAte,efeitoAte))){
        vista.getWorldPosition(olhos);
        vista.getWorldQuaternion(inversaDaCabeca).invert();
        const ouvindoFala=(falando&&!voz.paused)||(estado==="recado"&&!recado.paused);
        ajustarArDaSala(ouvindoFala);
        if(somDoCorredor){
          posicionarSom(somDoCorredor,pontoDoCorredor);
          ajustarAmbiente(ouvindoFala);
        }
        if(falando&&vozNoQuarto){
          if(emPrimeiraPessoa()){
            vozNoQuarto.positionX.value=0;vozNoQuarto.positionY.value=0;vozNoQuarto.positionZ.value=-.1;
          }else posicionarSom(vozNoQuarto,boca);
        }
        if((estado==="recado"||contexto.currentTime<vibracaoAte)&&telefoneNoQuarto)
          posicionarSom(telefoneNoQuarto,fonteDoRecado.getWorldPosition(posicaoCelular));
        if(contexto.currentTime<efeitoAte)for(const emissor of emissores.values()){
          if(contexto.currentTime<emissor.ate)posicionarSom(emissor.panner,emissor.ponto);
        }
      }
    },
    pararDialogo,
    parar(){ativo=false;ala.pausarReescuta?.();pararDialogo();canvas.removeEventListener("hospital:reescuta",pararDialogo);canvas.removeEventListener("hospital:varredura",varrer);canvas.removeEventListener("hospital:fragmentos",apresentarCartuchos);recado.pause();recado.onended=recado.onerror=null;contexto?.close().catch(()=>{})}
  }
}
