import * as THREE from "../../demo/assets/three.module.min.js";
import { criarVia, etiqueta } from "./armario-via.js";

// O trinco responde ao giro da porta. O papel reaproveita o foley do café.
function criarSons() {
  let audio, papel;
  const pedido=new AbortController();
  function ativar() {
    if(!audio) {
      try { audio=new AudioContext(); } catch { return; }
      const url=new URL("../cafe-memoria/audio/clipes/papel.wav",import.meta.url);
      fetch(url,{signal:pedido.signal}).then(r=>r.arrayBuffer())
        .then(d=>audio.decodeAudioData(d)).then(som=>{ papel=som; }).catch(()=>{});
    }
    if(audio.state==="suspended") audio.resume().catch(()=>{});
  }
  function trinco() {
    if(audio?.state!=="running") return;
    const agora=audio.currentTime;
    for(const [hz,pico,cauda,atraso] of [[347,.11,.1,0],[2384,.047,.085,0],[178,.12,.24,.072],[971,.06,.17,.076]]) {
      const osc=audio.createOscillator(), ganho=audio.createGain(), t=agora+atraso;
      osc.frequency.value=hz;
      ganho.gain.setValueAtTime(0,t);
      ganho.gain.linearRampToValueAtTime(pico,t+.002);
      ganho.gain.exponentialRampToValueAtTime(.0001,t+cauda);
      osc.connect(ganho).connect(audio.destination);
      osc.start(t); osc.stop(t+cauda);
    }
  }
  function retirar() {
    if(!papel||audio?.state!=="running") return;
    const fonte=audio.createBufferSource(), ganho=audio.createGain();
    fonte.buffer=papel; ganho.gain.value=.57;
    fonte.connect(ganho).connect(audio.destination);
    fonte.start();
  }
  function encerrar() {
    pedido.abort();
    if(audio&&audio.state!=="closed") audio.close().catch(()=>{});
  }
  return {ativar,trinco,retirar,encerrar};
}

export function criarArmario({scene,camera,renderer,canvas,aoConcluir},{porta12,envelope}) {
  const som=criarSons();
  const abrir=etiqueta(scene,"Abrir o 12",.53);
  const pegar=etiqueta(scene,"Pegar o envelope",.685);
  const bloqueado=etiqueta(scene,"Alinhe os sons da prensa",.98);
  const conferir=etiqueta(scene,"Confira a ordem no visor",.98);
  const indicacao=etiqueta(scene,"Armário 12 à direita   →",.945,false);
  indicacao.visible=false;
  indicacao.position.set(0,1.506,.389);
  indicacao.rotation.x=-.19;
  indicacao.scale.setScalar(.49);
  const placas=[abrir,pegar,bloqueado,conferir];
  for(const p of placas) p.visible=false;
  const posicaoInicial=envelope.position.clone();
  const local=new THREE.Vector3(), final=new THREE.Vector3();
  const orientacao=new THREE.Quaternion(), alvo=new THREE.Object3D();
  const maosAnteriores=new Map();
  const dados=canvas?.dataset||{};
  const ponto=new THREE.Vector3(1.35,1.25,-1.35);
  let tempo=0, aviso=0, via, fase, abertura=0;
  envelope.visible=false;

  function mudar(s) {
    fase=s;
    dados.galeria=s;
    tempo=0;
    abrir.visible=s==="destravado";
    pegar.visible=s==="envelope";
    bloqueado.visible=conferir.visible=false;
    aviso=0;
  }
  mudar("enigma");

  function acionar(mao) {
    const vibracao=mao?.source?.gamepad?.hapticActuators?.[0];
    vibracao?.pulse?.(.32,42)?.catch(()=>{});
    switch(fase) {
      case "enigma":
        aviso=3.4;
        break;
      case "destravado":
        som.trinco();
        mudar("abrindo");
        break;
      case "envelope":
        som.retirar();
        orientacao.copy(envelope.quaternion);
        mudar("leitura");
        break;
      case "leitura":
        mudar("concluida");
        aoConcluir?.();
        break;
    }
  }

  function clicar(raio) {
    if(fase==="leitura") {
      if(!via?.clica(raio)) return false;
    } else {
      if(fase==="abrindo"||fase==="concluida"||raio.ray.origin.z < -1.3) return false;
      const objeto=fase==="envelope" ? envelope : porta12;
      objeto.updateWorldMatrix(true,true);
      const placa=placas.find(p=>p.visible);
      const impacto=raio.intersectObject(objeto,true)[0]||(placa&&raio.intersectObject(placa,false)[0]);
      if(!impacto) return false;
      const painel=scene.getObjectByName("Sincronizador da prensa");
      if(painel&&raio.intersectObject(painel,true)[0]?.distance<impacto.distance) return false;
    }
    acionar();
    return true;
  }

  function encosta(p,aperto) {
    if(!p) return false;
    if(fase==="leitura") return via?.toca(p)??false;
    const folga=aperto ? .085 : .026;
    if(fase==="envelope"||(fase==="abrindo"&&tempo>.59)) {
      envelope.worldToLocal(local.copy(p));
      return Math.abs(local.x)<.186+folga&&Math.abs(local.y)<.119+folga&&Math.abs(local.z)<.043+folga;
    }
    return Math.abs(p.x-1.35)<.261+folga&&Math.abs(p.y-1.25)<.291+folga&&Math.abs(p.z+1.319)<.052+folga;
  }

  function interagir(maos) {
    let ativar;
    for(const mao of maos) {
      let antes=maosAnteriores.get(mao.side);
      if(!antes) {
        antes={perto:false,fechada:false,semPose:false};
        maosAnteriores.set(mao.side,antes);
      }
      if(!mao.frameReady||mao.aguardaSoltura||mao.ocupada) {
        antes.semPose=true;
        continue;
      }
      const perto=encosta(mao.tip,false)||mao.closed&&(encosta(mao.midpoint,true)||encosta(mao.palma,true));
      // Retomar o rastreio sobre uma peça ou continuar parado não conta como outro toque.
      const novo=perto&&!antes.semPose&&(!antes.perto||mao.closed&&!antes.fechada);
      antes.perto=perto; antes.fechada=mao.closed; antes.semPose=false;
      if(novo&&fase!=="abrindo"&&(fase!=="leitura"||via?.pronta)) ativar=mao;
    }
    if(ativar) acionar(ativar);
  }

  function retirar(dt,cabeca,rumo) {
    if(!via) {
      // Primeiro a pasta sai da prateleira. Só então a via se abre para leitura.
      const u=THREE.MathUtils.smoothstep(tempo,0,.39);
      final.copy(cabeca).addScaledVector(rumo,.46);
      alvo.position.copy(final); alvo.lookAt(cabeca);
      envelope.position.set(1.35,1.169,-1.204).lerp(final,u);
      envelope.position.y+=Math.sin(u*Math.PI)*.075;
      envelope.quaternion.copy(orientacao).slerp(alvo.quaternion,u);
      if(u<1) return;
      envelope.visible=false;
      via=criarVia(scene,camera,renderer);
    }
    via.atualizar(dt,cabeca,rumo);
    if(via.pronta&&dados.viaPronta!=="sim") dados.viaPronta="sim";
    if(!via.pronta&&dados.viaPronta) delete dados.viaPronta;
  }

  function atualizar(dt,cabeca,rumo,maos) {
    tempo+=dt;
    if(fase==="abrindo") {
      abertura=THREE.MathUtils.smoothstep(tempo,.066,.66);
      envelope.visible=abertura>.025;
      const v=THREE.MathUtils.smoothstep(tempo,.59,.99);
      envelope.position.copy(posicaoInicial);
      envelope.position.z+=.32*v;
      envelope.position.y+=.086*v;
      envelope.rotation.x=-.24-.15*v;
      if(v>=1) mudar("envelope");
    }
    if(fase==="leitura") retirar(dt,cabeca,rumo);
    // O indicador do aparelho só escolhe a dica. Só aoResolver libera a porta.
    if(aviso>0) {
      aviso-=dt;
      const alinhadas=dados.enigmaDesvio==="0";
      bloqueado.visible=aviso>0&&!alinhadas;
      conferir.visible=aviso>0&&alinhadas;
    }
    // Sentado e junto do disco, o próprio visor encobre a fechadura.
    indicacao.visible=fase==="destravado"&&cabeca.z<1.39&&cabeca.z>.53&&Math.abs(cabeca.x)<.58;
    abrir.visible=fase==="destravado"&&!indicacao.visible;
    for(const placa of placas) {
      if(!placa.visible) continue;
      const k=THREE.MathUtils.clamp(cabeca.distanceTo(ponto)*.48,.48,1.28);
      placa.scale.setScalar(k);
      // Paralela à fachada para não atravessar as folhas vizinhas quando vista de lado.
      placa.position.set(1.35,1.56+.07*k+.009*Math.sin(tempo*3.3),-1.255);
      placa.updateMatrixWorld(true);
    }
    if(fase!=="concluida") interagir(maos);
    return abertura;
  }
  return {
    atualizar, clicar, ativarAudio:som.ativar,
    resolver(){ if(fase==="enigma") mudar("destravado"); },
    get fase(){return fase;},
    encerrar(){ som.encerrar(); maosAnteriores.clear(); delete dados.galeria; delete dados.viaPronta; }
  };
}
