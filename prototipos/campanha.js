import * as T from "../demo/assets/three.module.min.js";
import { criarGiroXR, criarPasso } from "./giro-xr.js";
import { createHandInteraction } from "./cafe-memoria/maos-xr.js";
import { criarInstabilidade } from "./efeitos-memoria/instabilidade.js";
import { criarPassagem } from "./galeria/passagem.js";
import { desenharBalanco } from "./memoria/ajuda.js";
import { criarKit } from "./memoria/kit.js";
import { criarArquivo } from "./memoria/arquivo.js";
import { criarTrilha } from "./trilha/index.js";

const fases = {
  poscafe: ["Sala de reconstrução", () => import("./galeria/bancada.js").then(m => m.criarBancada)],
  galeria: ["Galeria da Estação", () => import("./galeria/index.js").then(m => m.criarGaleria)],
  corredor: ["Corredor de serviço", () => import("./corredor/index.js").then(m => m.criarCorredor)],
  escada: ["Escada de serviço", () => import("./escada/index.js").then(m => m.criarEscada)],
  fim: ["Depois da última memória", () => import("./galeria/bancada.js").then(m => m.criarBancada)],
};
const ordem = Object.keys(fases);
const inicio = new URL("../index.html", import.meta.url);

export function liberarCena(scene) {
  const recursos = new Set();
  scene.traverse(obj => {
    if (obj.geometry) recursos.add(obj.geometry);
    if (obj.skeleton) recursos.add(obj.skeleton);
    for (const mat of [].concat(obj.material || [])) {
      recursos.add(mat);
      for (const v of Object.values(mat)) if (v?.isTexture) recursos.add(v);
    }
  });
  for (const recurso of recursos) recurso.dispose?.();
  scene.clear();
}

function montarTela(canvas) {
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = new URL("./galeria/partida.css", import.meta.url);
  document.head.append(css);
  const painel = document.createElement("div");
  painel.id = "trajeto";
  painel.innerHTML = '<div class="local"><a aria-label="Voltar ao início" title="Voltar ao início">‹</a><h1></h1></div>' +
    '<button id="enter" type="button" hidden>Entrar em VR ↗</button>' +
    '<aside role="status" hidden></aside><details class="controles"><summary>Controles</summary><div><b>WASD</b> para andar<br>Arraste para olhar<br>Clique para interagir</div></details>';
  painel.querySelector("a").href = inicio;
  document.body.classList.remove("encerrando", "formando", "colapso");
  document.body.classList.add("lembranca");
  document.body.replaceChildren(canvas, painel);
  return {painel, titulo:painel.querySelector("h1"), aviso:painel.querySelector("aside"), enter:painel.querySelector("#enter")};
}

export async function iniciarCampanha({etapa="galeria", canvas, renderer, perfis, arquivo=criarArquivo(perfis), antesDeEntrar, medicaoXR}={}) {
  if (!ordem.includes(etapa)) etapa="galeria";
  if (!renderer) {
    renderer = new T.WebGLRenderer({canvas,antialias:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
    renderer.xr.enabled=true;
    renderer.xr.setReferenceSpaceType("local-floor");
    renderer.xr.setFramebufferScaleFactor(.85);
  }
  const rig = new T.Group(), camera = new T.PerspectiveCamera(63,1,.035,75);
  rig.name = "Téo";
  rig.add(camera);
  const maos=createHandInteraction(rig,null,null,canvas);
  const giro=criarGiroXR(rig);
  const passo=criarPasso(1.25);
  const eventos=new AbortController();
  const ouvir=(alvo,tipo,fn)=>alvo.addEventListener(tipo,fn,{signal:eventos.signal});
  const cabeca=new T.Vector3(), direcao=new T.Vector3(), olhar=new T.Quaternion();
  const local=new T.Vector3(), destino=new T.Vector3(), ray=new T.Raycaster(), uv=new T.Vector2();
  const fundo=new T.Scene();
  const semMaos=[];
  const pedido=Number(new URLSearchParams(location.search).get("tensao") ?? 480);
  const duracao=pedido===0?0:Number.isFinite(pedido)&&pedido>0?T.MathUtils.clamp(pedido,12,3600):480;
  const situacao={maos:semMaos,pistas:0,falhas:0};
  fundo.background=new T.Color(0x130e1d);
  let tela, atual, alterando=false, marca=null, ancorar=true, arraste, toqueAudio=false, fim=false;
  let sequencia=0, anterior=0;

  function ajustar() {
    if (renderer.xr.isPresenting) return;
    camera.aspect=innerWidth/Math.max(1,innerHeight);
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth,innerHeight,false);
  }
  function limparEntrada(){
    arraste=null;
    anterior=0;
    passo.limpar();
    giro.reset();
    maos.reset();
  }
  function prepararVista(){
    limparEntrada();
    ancorar=true;
    rig.position.set(0,0,1.75);
    rig.rotation.set(0,0,0);
    const xr=renderer.xr.isPresenting;
    camera.position.set(0,xr?0:1.6,0);
    const bancada=atual.etapa==="poscafe" || atual.etapa==="fim";
    const epilogo=!xr && atual.etapa==="fim" && innerWidth>1.45*innerHeight;
    camera.rotation.set(xr?0:epilogo?-.19:bancada?-.24:-.1,epilogo?-.145:0,0,"YXZ");
    rig.updateMatrixWorld(true);
    ajustar();
  }
  function som() {
    toqueAudio=true;
    atual?.controle.ativarAudio?.();
    atual?.trilha.ativarAudio();
  }
  function passagem(scene,etapa){
    return criarPassagem({scene,etapa,rig,camera,renderer});
  }
  function bloqueada(){
    return alterando || Boolean(atual.balanco) || atual.relogio?.colapsou || atual.passagem.fechando || atual.passagem.recriando;
  }
  function mostrarFerramentas(visivel){
    if(atual.visivel===visivel)return;
    atual.visivel=visivel;
    atual.kit?.visivel?.(visivel);
    if(!visivel)arraste=null;
  }
  function mudarModo(){
    prepararVista();
    atual.relogio?.suspender();
    if(!atual.balanco&&!atual.passagem.fechando){
      atual.passagem.encerrar();
      atual.passagem=passagem(atual.scene,atual.etapa);
    }
    mostrarFerramentas(!bloqueada());
    tela.painel.hidden=renderer.xr.isPresenting;
    tela.enter.disabled=false;
    if (renderer.xr.isPresenting) som();
  }
  function removerAnterior(){
    atual?.relogio?.encerrar();
    atual?.kit?.encerrar();
    atual?.trilha.encerrar();
    atual?.passagem?.encerrar();
    atual?.controle.encerrar?.();
    maos.reset();
    rig.removeFromParent();
    if(atual) liberarCena(atual.scene);
  }
  async function voltar(){
    if(fim)return;
    fim=true;
    renderer.setAnimationLoop(null);
    renderer.xr.removeEventListener("sessionend",mudarModo);
    renderer.xr.removeEventListener("sessionstart",mudarModo);
    eventos.abort();
    passo.encerrar();
    removerAnterior();
    try {await renderer.xr.getSession()?.end()} finally {location.assign(inicio.href)}
  }
  async function abrir(nome,preparada){
    if(alterando||fim)return;
    if(!nome)return voltar();
    alterando=true;
    try {
      const fabrica = (await preparada) ?? await fases[nome][1]();
      const scene = new T.Scene();
      scene.background=new T.Color(0x251a32);
      const indice=sequencia+1;
      const aoConcluir=()=>{
        if(indice!==sequencia||alterando||fim||atual.passagem.fechando)return;
        som();
        atual.relogio?.encerrar();
        atual.relogio=null;
        delete canvas.dataset.segundos;
        delete canvas.dataset.tensao;
        if(controle.memoria)arquivo.registrar(nome,controle.memoria.estado().notas);
        const proxima=ordem[ordem.indexOf(nome)+1];
        // A rede pode adiantar os módulos durante a onda. Só depois dela
        // montamos a cena e trocamos a câmera e as mãos de ambiente.
        const preparando=proxima ? fases[proxima][1]().catch(()=>null) : null;
        const continuar=()=>{if(indice===sequencia)abrir(proxima,preparando)};
        mostrarFerramentas(false);
        function exibirBalanco(){
          const papel=document.createElement("canvas");
          const n=controle.memoria.estado().notas.length;
          desenharBalanco(papel,canvas,{titulo:fases[nome][0],segundos:atual.tempoAtivo,
            evidencias:n+(n===1?" registro no caderno":" registros no caderno")});
          const map=new T.CanvasTexture(papel);map.colorSpace=T.SRGBColorSpace;
          const placa=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false,fog:false,toneMapped:false}));
          placa.name="Resumo da memória";placa.renderOrder=140;
          scene.add(placa);
          atual.balanco={placa,restante:4,continuar};
        }
        if(!atual.passagem.fechar?.(controle.memoria?exibirBalanco:continuar))continuar();
      };
      const controle=fabrica({scene,camera,renderer,rig,canvas,aoConcluir,etapa:nome});
      if(!controle?.atualizar) throw new Error("Cena incompleta: "+nome);
      if (!tela) {
        toqueAudio=Boolean(antesDeEntrar);
        antesDeEntrar?.();
        antesDeEntrar=null;
        tela=montarTela(canvas);
      }
      removerAnterior();
      scene.add(rig);
      delete canvas.dataset.balanco;
      delete canvas.dataset.errosHipotese;
      delete canvas.dataset.tempoMemoria;
      atual={tempoAtivo:0,etapa:nome,scene,controle,passagem:passagem(scene,nome),trilha:criarTrilha({etapa:nome,canvas})};
      sequencia=indice;
      prepararVista();
      delete canvas.dataset.segundos;
      delete canvas.dataset.tensao;
      delete canvas.dataset.duracaoMemoria;
      if(controle.memoria){
        if(duracao){
          canvas.dataset.duracaoMemoria=String(duracao);
          canvas.dataset.tensao="espera";
          atual.relogio=criarInstabilidade({scene,camera,renderer,duracao,campanha:true,aoColapsar(){
            passo.limpar();
            mostrarFerramentas(false);
          }});
        }
        const memoria=controle.memoria;
        memoria.historico=()=>arquivo.anteriores(nome);
        atual.kit=criarKit({scene,rig,camera,renderer,canvas,etapa:nome,memoria});
        mostrarFerramentas(!bloqueada());
      }
      document.title="Ponta Solta · "+fases[nome][0];
      tela.titulo.textContent=fases[nome][0];
      tela.painel.querySelector("details").open=false;
      tela.painel.classList.add("passagem");
      tela.aviso.hidden=true;
      tela.aviso.replaceChildren();
      delete canvas.dataset.erroFase;
      delete canvas.dataset.posicaoX;
      delete canvas.dataset.posicaoZ;
      canvas.dataset.fase=nome;
      canvas.setAttribute("aria-label",fases[nome][0]);
      perfis?.avancar(nome);
      if(toqueAudio||renderer.xr.isPresenting) som();
      marca=null;
    } catch (erro) {
      if(!atual){passo.encerrar();throw erro}
      console.error(erro);
      tela.aviso.replaceChildren("O próximo trecho não carregou. ");
      const tentar=document.createElement("button");
      tentar.textContent="Tentar novamente";
      tentar.onclick=()=>abrir(nome);
      tela.aviso.append(tentar);
      tela.aviso.hidden=false;
      canvas.dataset.erroFase=nome;
    } finally {alterando=false}
  }

  await abrir(etapa);
  ouvir(document,"pointerdown",e=>{
    if(!toqueAudio && e.target.closest?.("#kit-memoria"))som();
  });
  ouvir(window,"resize",ajustar);
  ouvir(window,"blur",()=>{arraste=null;passo.limpar()});
  ouvir(document,"visibilitychange",()=>{anterior=0;passo.limpar()});
  ouvir(canvas,"pointerdown",e=>{
    if(renderer.xr.isPresenting||e.button!==0)return;
    if(atual.relogio?.colapsou && !atual.passagem.ativa){
      const r=canvas.getBoundingClientRect();
      uv.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);
      camera.updateWorldMatrix(true,false);
      ray.setFromCamera(uv,camera);
      if(atual.relogio.clicar(ray))passo.limpar();
      return;
    }
    if(bloqueada())return;
    som();
    arraste={x:e.clientX,y:e.clientY,id:e.pointerId,movido:false};
    canvas.setPointerCapture(e.pointerId);
  });
  ouvir(canvas,"pointermove",e=>{
    if(!arraste||e.pointerId!==arraste.id||renderer.xr.isPresenting)return;
    const dx=e.clientX-arraste.x,dy=e.clientY-arraste.y;
    if(!arraste.movido&&Math.abs(dx)+Math.abs(dy)<5)return;
    camera.rotation.y-=dx*.004;
    camera.rotation.x=T.MathUtils.clamp(camera.rotation.x-dy*.004,-1.46,1.46);
    arraste.x=e.clientX;arraste.y=e.clientY;arraste.movido=true;
  });
  ouvir(canvas,"pointerup",e=>{
    if(!arraste||arraste.id!==e.pointerId)return;
    const clicar=!arraste.movido&&!renderer.xr.isPresenting&&!bloqueada();
    arraste=null;
    if(!clicar)return;
    const r=canvas.getBoundingClientRect();
    uv.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);
    camera.updateWorldMatrix(true,false);
    ray.setFromCamera(uv,camera);
    if(!atual.kit?.clicar(ray))atual.controle.clicar?.(ray);
  });
  ouvir(canvas,"pointercancel",()=>{arraste=null});
  renderer.xr.addEventListener("sessionstart",mudarModo);
  renderer.xr.addEventListener("sessionend",mudarModo);
  tela.painel.hidden=renderer.xr.isPresenting;
  navigator.xr?.isSessionSupported("immersive-vr").then(ok=>{tela.enter.hidden=!ok}).catch(()=>{});
  tela.enter.onclick=async()=>{
    if(renderer.xr.isPresenting)return;
    tela.enter.disabled=true;
    som();
    let sessao;
    try {
      sessao=await navigator.xr.requestSession("immersive-vr",{requiredFeatures:["local-floor"]});
      await renderer.xr.setSession(sessao);
    } catch (erro) {
      await sessao?.end().catch(()=>{});
      tela.enter.disabled=false;
      tela.aviso.hidden=false;
      tela.aviso.textContent="Não deu para entrar em VR. Tente de novo.";
    }
  };

  function mover(sessao,dt) {
    const delta=passo.ler(sessao,olhar,dt);
    if(!delta||!atual.controle.mover)return;
    destino.copy(cabeca);
    atual.controle.mover(cabeca.x,cabeca.z,delta.x,delta.z,destino);
    if(!Number.isFinite(destino.x+destino.z))return;
    rig.position.x+=destino.x-cabeca.x;
    rig.position.z+=destino.z-cabeca.z;
    cabeca.x=destino.x;cabeca.z=destino.z;
    rig.updateMatrixWorld(true);
    canvas.dataset.posicaoX=destino.x.toFixed(3);
    canvas.dataset.posicaoZ=destino.z.toFixed(3);
  }
  function quadro(time, frame){
    if(fim || renderer.xr.isPresenting!==Boolean(frame))return;
    // Uma queda de quadros durante a materialização não deve prolongar a
    // tela cinza. O passo físico continua curto para respeitar as colisões.
    const dtEfeito=anterior?T.MathUtils.clamp((time-anterior)/1000,0,.25):0;
    const dt=Math.min(dtEfeito,.065);
    anterior=time;
    const xr=renderer.xr.isPresenting;
    if(xr){
      const espaco=renderer.xr.getReferenceSpace();
      const pose=espaco&&frame.session.visibilityState==="visible"&&frame.getViewerPose(espaco);
      medicaoXR?.quadro(time,frame,fases[atual.etapa][0],!!pose);
      if(!pose){
        maos.update(frame,null);
        anterior=0;
        renderer.render(fundo,camera);
        return;
      }
      if(ancorar) {
        // A posição física no cômodo pode ter mudado desde a primeira lembrança.
        direcao.set(0,0,-1).applyQuaternion(olhar.copy(pose.transform.orientation));
        rig.rotation.y=Math.atan2(direcao.x,-direcao.z);
        local.copy(pose.transform.position).applyQuaternion(rig.quaternion);
        rig.position.set(-local.x, Math.max(0,1.48-local.y), 1.75-local.z);
        ancorar=false;
      }
      giro.atualizar(frame,pose.transform,!bloqueada());
      cabeca.copy(pose.transform.position).applyQuaternion(rig.quaternion).add(rig.position);
      olhar.copy(pose.transform.orientation).premultiply(rig.quaternion);
      rig.updateMatrixWorld(true);
    }else{
      camera.getWorldPosition(cabeca);
      camera.getWorldQuaternion(olhar);
    }
    if(!bloqueada())mover(frame?.session,dt);
    if(xr)maos.update(frame,renderer.xr.getReferenceSpace(),dt);
    direcao.set(0,0,-1).applyQuaternion(olhar);
    const relogio=atual.relogio;
    if(relogio && !alterando && !document.hidden && !atual.passagem.ativa){
      situacao.maos=xr?maos.estados():semMaos;
      if(relogio.restante<=dtEfeito || relogio.colapsou)
        situacao.pistas=atual.controle.memoria.estado().notas.length;
      const pausado=relogio.colapsou;
      relogio.atualizar(dtEfeito,cabeca,direcao,situacao);
      if(pausado && !relogio.colapsou)passo.limpar();
      const segundos=String(Math.ceil(relogio.restante));
      const tensao=relogio.colapsou?"colapso":"ativa";
      if(canvas.dataset.segundos!==segundos)canvas.dataset.segundos=segundos;
      if(canvas.dataset.tensao!==tensao)canvas.dataset.tensao=tensao;
    }
    const livre=!bloqueada();
    mostrarFerramentas(livre);
    if(livre){
      if(!document.hidden&&!atual.passagem.ativa)atual.tempoAtivo+=dtEfeito;
      const entrada=xr?maos.estados():semMaos;
      const usando=atual.kit?.atualizar(dt,cabeca,direcao,entrada);
      atual.controle.atualizar(dt,cabeca,direcao,usando?semMaos:entrada);
    }
    if(fim)return;
    atual.trilha.atualizar(dt,{memoria:atual.controle.memoria,transicao:!livre});
    atual.passagem?.atualizar(dtEfeito,cabeca,direcao);
    if(atual.balanco){
      const b=atual.balanco;
      const w=xr?.79:Math.min(.79,1.05*camera.aspect);
      b.placa.scale.set(w,w*.375,1);
      b.placa.position.copy(cabeca).addScaledVector(direcao,1.1);
      if(!document.hidden&&b.restante>0){
        b.restante-=dtEfeito;
        if(b.restante<=0)b.continuar();
      }
    }
    if(!atual.passagem.ativa && tela.painel.classList.contains("passagem"))tela.painel.classList.remove("passagem");
    renderer.render(atual.scene,camera);
    if(marca!==atual.etapa){
      marca=atual.etapa;
      canvas.dataset.exibindo=marca;
    }
  }
  renderer.setAnimationLoop(quadro);
  return {get etapa(){return atual.etapa},voltar};
}
