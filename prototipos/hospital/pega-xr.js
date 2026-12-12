import * as T from "../../demo/assets/three.module.min.js";

// Cada objeto informa sua pose de repouso e, quando houver, o encaixe aceito.
export function criarPega(objeto, {
  repouso, orientacao, alcance=.145, montar, offset, limitar, mudou=()=>{}
}) {
  const inicial=new T.Vector3(), inicialRot=new T.Quaternion();
  const relativo=new T.Quaternion(), destino=new T.Vector3();
  const rotacaoFinal=new T.Quaternion(), posicaoFinal=new T.Vector3();
  const toque=new T.Vector3(), lente=new T.Quaternion();
  let estado="apoio", dono=null, inicio=0, final="apoio";
  let giroX=0,giroY=0;

  function mudar(nome){
    estado=nome;
    mudou(nome);
  }
  function registrarInicio(tempo){
    inicio=tempo;
    inicial.copy(objeto.position);
    inicialRot.copy(objeto.quaternion);
  }
  function pegar(lado,posicao,rotacao,tempo){
    if(estado!=="apoio" && estado!=="encaixado")return false;
    if(objeto.position.distanceToSquared(posicao)>alcance*alcance)return false;
    registrarInicio(tempo);dono=lado;
    relativo.copy(rotacao).invert().multiply(inicialRot);
    mudar("mao");
    return true;
  }
  function seguir(lado,posicao,rotacao,tempo,encaixe){
    if(lado!==dono)return;
    const k=T.MathUtils.smoothstep(tempo-inicio,0,.15);
    if(encaixe){
      rotacaoFinal.copy(rotacao).multiply(encaixe.celularNoPulso);
      destino.copy(encaixe.pulsoNoCelular).negate().applyQuaternion(rotacaoFinal).add(posicao);
      objeto.quaternion.slerpQuaternions(inicialRot,rotacaoFinal,k);
    }else{
      objeto.quaternion.copy(rotacao).multiply(relativo);
      offset(lado,destino);
      destino.applyQuaternion(objeto.quaternion).add(posicao);
    }
    limitar?.(destino,objeto.quaternion);
    objeto.position.lerpVectors(inicial,destino,k);
  }
  function devolver(tempo,encaixeDireto){
    if(estado!=="mao" && estado!=="exame")return false;
    const encaixe=encaixeDireto===undefined ? montar?.(objeto.position,objeto.quaternion) : encaixeDireto;
    registrarInicio(tempo);dono=null;
    final=encaixe?"encaixado":"apoio";
    posicaoFinal.copy(encaixe?.position || repouso);
    rotacaoFinal.copy(encaixe?.quaternion || orientacao);
    mudar("transicao");
    return true;
  }
  function examinar(tempo,verso=0,inclinacao=0){
    if(estado!=="apoio" && estado!=="encaixado")return false;
    registrarInicio(tempo);giroX=inclinacao;giroY=verso;
    mudar("exame");
    return true;
  }
  function girar(dx,dy){giroY+=dx*.012;giroX+=dy*.009}
  const euler=new T.Euler(0,0,0,"YXZ");
  function atualizar(tempo,camera,distancia=.24){
    if(estado==="transicao"){
      const acoplando=final==="encaixado";
      const k=T.MathUtils.smoothstep(tempo-inicio,0,acoplando?.18:.39);
      objeto.position.lerpVectors(inicial,posicaoFinal,k);
      if(!acoplando)objeto.position.y+=Math.sin(k*Math.PI)*.032;
      objeto.quaternion.slerpQuaternions(inicialRot,rotacaoFinal,k);
      if(k===1)mudar(final);
    } else if(estado==="exame"){
      const k=T.MathUtils.smoothstep(tempo-inicio,0,.36);
      toque.set(0,-.065,-distancia);
      camera.localToWorld(toque);
      objeto.position.lerpVectors(inicial,toque,k);
      camera.getWorldQuaternion(lente);
      const q=rotacaoFinal.setFromEuler(euler.set(giroX,giroY,0));
      objeto.quaternion.slerpQuaternions(inicialRot,lente.multiply(q),k);
    }
  }
  objeto.position.copy(repouso);objeto.quaternion.copy(orientacao);mudou(estado);
  return {pegar,seguir,devolver,examinar,girar,atualizar,
    get acoplando(){return estado==="transicao"&&final==="encaixado"},
    get estado(){return estado},get dono(){return dono}};
}
