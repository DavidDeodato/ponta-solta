import * as T from "../../demo/assets/three.module.min.js";

// A transição acompanha os dois olhos sem alterar a pose nem recarregar a sessão.
export function criarTransicaoDeMemoria(scene, opacidade=0) {
  const material=new T.MeshBasicMaterial({
    color:0x120e20,transparent:true,opacity:opacidade,side:T.BackSide,
    depthTest:false,depthWrite:false,toneMapped:false
  });
  const envelope=new T.Mesh(new T.SphereGeometry(.62,18,12),material);
  envelope.renderOrder=300;
  envelope.visible=opacidade>0;
  envelope.frustumCulled=false;
  scene.add(envelope);
  let movimento=null;
  function para(destino,duracao){
    if(movimento)return movimento.espera;
    const troca={de:material.opacity,destino,duracao,comeco:null,completo:false};
    troca.espera=new Promise(ok=>{troca.finalizar=ok});
    movimento=troca;
    return troca.espera;
  }
  function atualizar(tempo,olhos){
    envelope.position.copy(olhos);
    if(!movimento)return;
    if(movimento.completo){
      const {finalizar}=movimento;
      movimento=null;
      finalizar();
      return;
    }
    movimento.comeco??=tempo;
    const k=T.MathUtils.smoothstep(tempo-movimento.comeco,0,movimento.duracao);
    material.opacity=T.MathUtils.lerp(movimento.de,movimento.destino,k);
    envelope.visible=material.opacity>.001;
    movimento.completo=k===1;
  }
  return {para,atualizar,get opacidade(){return material.opacity}};
}
