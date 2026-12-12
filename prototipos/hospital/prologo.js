import * as T from "../../demo/assets/three.module.min.js";

export function criarPrologo(canvas, despertar){
  const video=document.querySelector("#filme"), cinema=document.querySelector("#cinema");
  const pular=document.querySelector("#pular-prologo");
  const sala=new T.Scene(), suporte=new T.Group();
  sala.background=new T.Color(0x100d16);
  sala.add(suporte);
  const rumo=new T.Vector3();
  let ativo=false, terminou=false, suspenso=false, centralizar=true, botaoAnterior=null;
  let tela, aviso;

  function montarTela(){
    const filme=new T.VideoTexture(video);
    filme.colorSpace=T.SRGBColorSpace;
    tela=new T.Mesh(new T.PlaneGeometry(4.2,2.3625),new T.MeshBasicMaterial({map:filme,toneMapped:false}));
    tela.position.z=-2.8;
    const etiqueta=document.createElement("canvas");
    etiqueta.width=512;etiqueta.height=80;
    const g=etiqueta.getContext("2d");
    g.font="500 38px system-ui";g.fillStyle="#e7d8bd";g.textAlign="center";
    g.fillText("A ou X  ·  Pular abertura",256,53);
    const mapa=new T.CanvasTexture(etiqueta);mapa.colorSpace=T.SRGBColorSpace;
    aviso=new T.Mesh(new T.PlaneGeometry(1.1,.172),
      new T.MeshBasicMaterial({map:mapa,transparent:true,depthWrite:false,toneMapped:false}));
    aviso.position.set(1.38,-1.31,-2.8);
    suporte.add(tela,aviso);
  }
  function finalizar(motivo){
    if(!ativo||terminou)return;
    ativo=false;terminou=true;
    window.removeEventListener("keydown",pularComTecla);
    canvas.dataset.prologo=motivo;
    video.onended=video.onerror=null;
    video.pause();video.removeAttribute("src");video.load();
    cinema.hidden=true;
    for(const mesh of [tela,aviso]){
      if(!mesh)continue;
      mesh.material.map.dispose();mesh.material.dispose();mesh.geometry.dispose();
      mesh.removeFromParent();
    }
    if(!suspenso)despertar();
  }
  pular.onclick=()=>finalizar("pulado");
  function pularComTecla(evento){
    if(ativo&&!suspenso&&!cinema.hidden&&evento.code==="Escape"&&!evento.repeat){
      evento.preventDefault();finalizar("pulado");
    }
  }
  function reproduzir(xr){
    ativo=true;suspenso=false;centralizar=true;botaoAnterior=null;
    cinema.hidden=xr;
    window.addEventListener("keydown",pularComTecla);
    if(!video.hasAttribute("src")){
      video.src="../abertura-memoria/jantar-quest.mp4";
      video.onended=()=>finalizar("concluido");
      video.onerror=()=>finalizar("indisponivel");
    }
    if(xr&&!tela)montarTela();
    canvas.dataset.prologo="filme";
    video.play().catch(e=>{
      if(e.name!=="AbortError"&&ativo&&!suspenso)finalizar("indisponivel");
    });
    if(!xr)pular.focus();
  }
  return {
    get ativo(){return ativo},
    get terminou(){return terminou},
    reproduzir,
    pausar(){suspenso=true;video.pause();cinema.hidden=true},
    quadro(renderer,camera,frame,vista){
      if(!frame)return;
      if(centralizar&&vista){
        suporte.position.copy(vista.position);
        vista.getWorldDirection(rumo);
        suporte.rotation.y=Math.atan2(-rumo.x,-rumo.z);
        centralizar=false;
      }
      const pressionado=Array.from(frame.session.inputSources).some(s=>
        (s.handedness==="right"||s.handedness==="left")&&s.gamepad?.buttons[4]?.pressed);
      if(pressionado && botaoAnterior===false){finalizar("pulado");return}
      botaoAnterior=pressionado;
      renderer.render(sala,camera);
    }
  };
}
