import * as T from "../../demo/assets/three.module.min.js";
import { criarRasgos } from "./colapso/parede.js";
import { criarAtraso } from "./colapso/atraso.js";
import { criarTempo } from "./colapso/tempo.js";
import { criarMateria } from "./colapso/materia.js";

// Os gestos de fundo engasgam como um trecho curto de fita. Uma amostra
// guarda ossos, livro e telefone juntos. A simulação, o relato do barista e
// o rapaz da maleta continuam no instante real da investigação.
function criarRepeticao(scene){
  const clientes=[];
  for(const nome of ["Cliente lendo","Cliente à mesa"]){
    const ator=scene.getObjectByName(nome);
    if(!ator?.getObjectByProperty("isSkinnedMesh",true))continue;
    const nos=[];
    ator.traverse(o=>{if(o.isBone||o.isMesh)nos.push(o.matrixWorld)});
    const copiar=destino=>{for(let i=0;i<nos.length;i++)nos[i].toArray(destino,16*i)};
    const aplicar=origem=>{for(let i=0;i<nos.length;i++)nos[i].fromArray(origem,16*i)};
    const poses=Array.from({length:12},()=>new Float32Array(nos.length*16));
    const atual=new Float64Array(nos.length*16);
    let n=0,ultima=-1,trocada=false;
    clientes.push({
      quadro(t,lapso){
        if(t-ultima>=.04){
          copiar(poses[n%poses.length]);n++;ultima=t;
        }
        if(n<poses.length||lapso<1)return;
        copiar(atual);
        aplicar(poses[(n-1-lapso)%poses.length]);
        trocada=true;
      },
      devolver(){if(trocada){aplicar(atual);trocada=false}},
      zerar(){this.devolver();n=0;ultima=-1}
    });
  }
  let inicio=-1,agora=0,forca=0,antes,depois;
  function preparar(...args){
    antes.apply(this,args);
    // Em cinco segundos cada cliente repete um gesto em momentos distintos.
    // Atraso em dois pulsos, seguido de uma recuperação até o presente.
    for(let i=0;i<clientes.length;i++){
      const fase=(agora-inicio+5-i*2.5)%5;
      const u=fase-.65;
      const atraso=u<0||u>1.45?0:u<.35?.33:u<.7?.33+.24*forca:.57*(1-(u-.7)/.75);
      clientes[i].quadro(agora,Math.min(10,Math.round(atraso*18*forca)));
    }
  }
  function devolver(...args){
    for(const c of clientes)c.devolver();
    depois.apply(this,args);
  }
  function limpar(){
    if(inicio<0)return;
    if(scene.onBeforeRender===preparar)scene.onBeforeRender=antes;
    if(scene.onAfterRender===devolver)scene.onAfterRender=depois;
    for(const c of clientes)c.zerar();
    inicio=-1;
  }
  return {limpar,atualizar(t,p){
    if(p<.62||!clientes.length)return;
    if(p>=1){limpar();return}
    if(inicio<0){
      inicio=t;
      antes=scene.onBeforeRender;depois=scene.onAfterRender;
      scene.onBeforeRender=preparar;scene.onAfterRender=devolver;
    }
    agora=t;forca=.38+.62*T.MathUtils.smoothstep(p,.62,.96);
  }};
}

// As peças têm raiz própria. O revestimento usa cópias temporárias e
// devolve as referências exatas antes da onda. Só o dt recebido avança.
export function criarInstabilidade({scene,camera,renderer,duracao,aoColapsar,campanha=false}) {
  const total=Number(duracao);
  if(!Number.isFinite(total) || total<=0)throw new RangeError("Duração em segundos deve ser positiva");
  const reduzido=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const raiz=new T.Group();
  raiz.name="Instabilidade da memória";raiz.userData.imuneOnda=true;
  const tempo=criarTempo(raiz,camera,renderer);
  const rasgos=campanha?()=>{}:criarRasgos(raiz,reduzido);
  const materia=criarMateria(scene,campanha);
  const atraso=campanha||reduzido?null:criarAtraso(scene,raiz);
  const repeticao=campanha||reduzido?null:criarRepeticao(scene);
  const olhos=new T.Vector3(),dir=new T.Vector3();
  let decorrido=0,colapsou=false,encerrado=false;

  function atualizar(dt,cabeca,direcao,estado={}) {
    if(encerrado)return;
    const avanco=Number.isFinite(dt) && dt>0 ? dt : 0;
    if(!colapsou && !avanco)return;
    if(cabeca)olhos.copy(cabeca);
    else camera.getWorldPosition(olhos);
    if(direcao?.isQuaternion)dir.set(0,0,-1).applyQuaternion(direcao);
    else if(direcao?.lengthSq?.()>.00001)dir.copy(direcao).normalize();
    else camera.getWorldDirection(dir);
    if(!raiz.parent)scene.add(raiz);
    if(colapsou){
      // O jogo suspende a investigação, mas ainda entrega mãos com dt zero.
      tempo.oferecer(olhos,dir,estado);
      if(tempo.toque(estado.maos))restaurar();
      return;
    }
    decorrido=Math.min(total,decorrido+avanco);
    if(total-decorrido<1e-10*total)decorrido=total;
    const p=decorrido/total;
    materia.atualizar(p);rasgos(p);atraso?.atualizar(decorrido,p);
    repeticao?.atualizar(decorrido,p);
    if(decorrido<total){
      tempo.contar(olhos,dir,total-decorrido,total);
      return;
    }
    colapsou=true;
    tempo.oferecer(olhos,dir,estado);
    tempo.toque(estado.maos);
    aoColapsar?.();
  }

  function suspender(){
    tempo.limpar();rasgos(0);atraso?.limpar();repeticao?.limpar();materia.limpar();
    raiz.removeFromParent();
  }
  function restaurar() {
    if(encerrado)return false;
    decorrido=0;colapsou=false;
    suspender();
    return true;
  }

  function clicar(raio) {
    return !encerrado && colapsou && tempo.clicou(raio) && restaurar();
  }

  function encerrar() {
    if(encerrado)return;
    encerrado=true;colapsou=false;
    repeticao?.limpar();
    materia.encerrar();
    raiz.removeFromParent();
    raiz.traverse(obj=>{
      obj.geometry?.dispose();
      obj.material?.map?.dispose();
      obj.material?.dispose();
    });
  }

  return {atualizar,suspender,restaurar,encerrar,clicar,
    get restante(){return total-decorrido},
    get colapsou(){return colapsou}
  };
}
