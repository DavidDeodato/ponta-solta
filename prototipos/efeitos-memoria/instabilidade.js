import * as T from "../../demo/assets/three.module.min.js";
import { criarRasgos } from "./colapso/parede.js";
import { criarAtraso } from "./colapso/atraso.js";
import { criarTempo } from "./colapso/tempo.js";
import { criarMateria } from "./colapso/materia.js";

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
    tempo.limpar();rasgos(0);atraso?.limpar();materia.limpar();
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
