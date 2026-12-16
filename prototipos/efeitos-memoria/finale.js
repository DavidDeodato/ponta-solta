import { desenharBalanco } from "../memoria/ajuda.js";
import * as T from "../../demo/assets/three.module.min.js";
import { completa } from "./conclusao.js";
import { criarOnda } from "./onda.js";

export function criarFinale({interfaceCafe=document,scene,rig,camera,renderer,canvas,investigacao,hands,sons,sign,tempoAtivo=()=>0,aoReconstruir,aoRetornar}) {
  const ensaio = new URLSearchParams(location.search).get("ensaio")==="1";
  const ensaiar=interfaceCafe.querySelector("#ensaiar"), voltar=interfaceCafe.querySelector("#voltarSala");
  const status=interfaceCafe.querySelector("#status");
  const fase=valor=>{canvas.dataset.efeito=valor};
  const titulo=sign("Memória reconstruída",.40);
  const botao=sign("Voltar à sala",.26);
  const repetir=sign("Rever efeito",.23);
  const papel=document.createElement("canvas");
  const mapa=new T.CanvasTexture(papel);mapa.colorSpace=T.SRGBColorSpace;
  botao.name="Retorno à bancada";repetir.name="Rever onda";
  const bancada=new URL("../hospital/index.html?slice=antes-do-cafe&maos=lab",import.meta.url);
  const origem=new T.Vector3(), direcao=new T.Vector3(), toque=new T.Vector3();
  let ativo=false, ocorrido=false, tocava=false, tempo=0, saiu=false;
  const caderno=scene.getObjectByName("Caderno do Téo");
  const recibo=scene.getObjectByName("Recibo na mão");
  const cartoes=[];
  scene.traverse(o=>{
    const img=o.material?.map?.image;
    if(img?.width===1024 && img?.height===480)cartoes.push(o);
  });
  for(const p of [titulo,botao,repetir]){
    p.userData.imuneOnda=true;scene.add(p);p.visible=false;
    p.material.depthTest=false;p.renderOrder=120;
  }
  repetir.position.set(.84,1.10,-.45);
  const onda=criarOnda({scene,rig,camera,renderer});
  fase("repouso");
  ensaiar.hidden=!ensaio;repetir.visible=ensaio;

  const rotacao=new T.Quaternion(), localXR=new T.Quaternion();
  const ateBotao=new T.Vector3(), normal=new T.Vector3(), lateral=new T.Vector3(), cima=new T.Vector3();
  const inicioRaio=new T.Vector3(), rumoRaio=new T.Vector3(), impacto=new T.Vector3();
  let foraDeVista=0;
  // A posição do visor é local ao espaço XR. O rig contém o deslocamento do jogador no café.
  function lerOlhar(){
    const xr=renderer.xr;
    if(xr.isPresenting){
      const frame=xr.getFrame?.(), space=xr.getReferenceSpace();
      let pose;
      // Eventos de seleção também podem acontecer fora do callback de animação.
      try { pose=frame && space && frame.getViewerPose(space); } catch {}
      if(pose){
        rig.localToWorld(origem.copy(pose.transform.position));
        rig.getWorldQuaternion(rotacao).multiply(localXR.copy(pose.transform.orientation));
        direcao.set(0,0,-1).applyQuaternion(rotacao);
        return;
      }
      const olho=xr.getCamera().cameras[0];
      if(olho){
        origem.setFromMatrixPosition(olho.matrixWorld);
        direcao.set(0,0,-1).transformDirection(olho.matrixWorld);
        return;
      }
    }
    camera.getWorldPosition(origem);camera.getWorldDirection(direcao);
  }
  function iniciar(){
    if(ativo && !onda.terminou)return;
    if(onda.terminou)onda.reiniciar();
    document.body.classList.add("encerrando");
    if(recibo)recibo.visible=false;
    lerOlhar();origem.y=0;
    titulo.visible=botao.visible=repetir.visible=false;
    voltar.hidden=true;ensaiar.disabled=true;
    tempo=0;ativo=true;fase("onda");
    sons.destravar();sons.ambiente(true);sons.volume(.8);sons.fragmento(false);
    onda.iniciar(origem);
  }
  async function retornar(){
    if(saiu||!botao.visible)return;saiu=true;
    if(ocorrido && aoRetornar && !ensaio){
      try{await aoRetornar()}
      catch(erro){
        console.error(erro);
        saiu=false;voltar.disabled=false;
        voltar.textContent="Tentar voltar à bancada";
      }
      return;
    }
    try{await renderer.xr.getSession()?.end()}finally{location.assign(bancada.href)}
  }
  function posicionarPlaca(){
    lerOlhar();
    // O botão HTML oferece foco e teclado no PC. O mesmo ponto no espaço
    // recebe a ponta do dedo na sessão XR.
    const xr=renderer.xr.isPresenting;
    botao.material.visible=xr;
    if(!xr){
      const eixo=cima.set(0,1,0).applyQuaternion(camera.getWorldQuaternion(rotacao));
      botao.position.copy(origem).addScaledVector(direcao,.51).addScaledVector(eixo,-.067);
      titulo.position.copy(botao.position).addScaledVector(eixo,.145);
      repetir.position.copy(botao.position).addScaledVector(eixo,-.125);
      if(ocorrido&&!ensaio){
        const w=Math.min(.48,.91*camera.aspect*Math.tan(camera.fov*Math.PI/360));
        titulo.scale.set(w,w*.375,1);
      }
      voltar.style.top="60.7%";
      return;
    }
    // Conservar a placa ao alcance mesmo ao terminar com a cabeça sobre a maleta.
    direcao.y=T.MathUtils.clamp(direcao.y,-.34,.34);
    if(direcao.x**2+direcao.z**2<.02)direcao.z=-1;
    direcao.normalize();
    botao.position.copy(origem).addScaledVector(direcao,.47);
    botao.position.y=Math.max(.19,botao.position.y-.065);
    titulo.position.copy(botao.position);titulo.position.y+=.135;
    repetir.position.copy(botao.position);repetir.position.y-=.125;
    foraDeVista=0;
  }
  function manterAoAlcance(dt){
    lerOlhar();
    ateBotao.subVectors(botao.position,origem);
    const distancia=ateBotao.length();
    const visivel=distancia>.16 && distancia<.77 && ateBotao.normalize().dot(direcao)>.48;
    foraDeVista=visivel ? 0 : foraDeVista+dt;
    if(foraDeVista>.65)posicionarPlaca();
  }
  function selecionarXR(ev){
    if(!botao.visible)return;
    const space=renderer.xr.getReferenceSpace();
    const pose=space && ev.frame.getPose(ev.inputSource.targetRaySpace,space);
    if(!pose)return;
    rig.localToWorld(inicioRaio.copy(pose.transform.position));
    rig.getWorldQuaternion(rotacao).multiply(localXR.copy(pose.transform.orientation));
    rumoRaio.set(0,0,-1).applyQuaternion(rotacao);
    lerOlhar();normal.subVectors(origem,botao.position).normalize();
    const den=normal.dot(rumoRaio);
    if(den>=-.001)return;
    const d=ateBotao.subVectors(botao.position,inicioRaio).dot(normal)/den;
    if(d<0||d>1.3)return;
    impacto.copy(inicioRaio).addScaledVector(rumoRaio,d).sub(botao.position);
    lateral.set(normal.z,0,-normal.x).normalize();cima.crossVectors(normal,lateral);
    if(Math.abs(impacto.dot(lateral))<=botao.scale.x*.53 &&
       Math.abs(impacto.dot(cima))<=botao.scale.y*.65)retornar();
  }
  function conectarSelecao(){
    renderer.xr.getSession()?.addEventListener("select",selecionarXR);
  }
  renderer.xr.addEventListener("sessionstart",conectarSelecao);
  if(renderer.xr.isPresenting)conectarSelecao();
  function confirmar(){
    fase("concluida");
    if(ocorrido&&!ensaio){
      const {pistas,falhas}=investigacao.estado;
      desenharBalanco(papel,canvas,{
        titulo:"Galeria da Estação  ·  Armário 12  ·  17h",
        segundos:tempoAtivo(),evidencias:pistas.size+" pistas   ·   "+falhas.size+" falhas",
        erros:canvas.dataset.errosHipotese==null?null:Number(canvas.dataset.errosHipotese)
      });
      mapa.needsUpdate=true;
      titulo.material.map=mapa;
      titulo.material.needsUpdate=true;
      titulo.scale.set(.48,.18,1);
      voltar.textContent="Voltar à sala de reconstrução";
      aoReconstruir?.();
    }
    posicionarPlaca();
    titulo.visible=botao.visible=true;repetir.visible=ensaio&&renderer.xr.isPresenting;
    voltar.hidden=false;ensaiar.disabled=false;
    status.textContent="Memória reconstruída";
  }
  function tocou(p){
    return p.visible && hands.estados().some(h=>{
      if(!h.frameReady)return false;
      toque.copy(h.tip).sub(p.position);
      return Math.abs(toque.y)<Math.max(.055,p.scale.y/2) && Math.hypot(toque.x,toque.z)<p.scale.x*.48;
    });
  }
  function quadro(dt){
    const e=investigacao.estado;
    if(!ocorrido && completa(e)){ocorrido=true;if(!ativo)iniciar()}
    if(ativo){
      for(const c of cartoes)c.visible=false;
      if(caderno)caderno.visible=false;
      if(!onda.terminou){
        tempo+=dt;sons.volume(.8*Math.max(0,1-tempo/3.8));onda.atualizar(dt);
        if(onda.terminou){sons.ambiente(false);confirmar()}
      }
    }
    if(botao.visible && (botao.material.visible!==renderer.xr.isPresenting || !renderer.xr.isPresenting))posicionarPlaca();
    if(renderer.xr.isPresenting){
      if(botao.visible)manterAoAlcance(dt);
      const volta=tocou(botao), rep=tocou(repetir);
      if(!tocava){if(volta)retornar();else if(rep)iniciar()}
      tocava=volta||rep;
    }
  }
  voltar.onclick=retornar;if(ensaio)ensaiar.onclick=iniciar;
  function encerrar(){
    renderer.xr.removeEventListener("sessionstart",conectarSelecao);
    renderer.xr.getSession()?.removeEventListener("select",selecionarXR);
    voltar.onclick=ensaiar.onclick=null;
    mapa.dispose();
  }
  return {quadro,congelou:onda.atingiu,encerrar,get ativo(){return ativo}};
}
