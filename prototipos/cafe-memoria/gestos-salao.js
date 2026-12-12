import * as T from "../../demo/assets/three.module.min.js";
import { criarAlcance } from "./pegada-rapaz.js";

const suave=T.MathUtils.smoothstep;
const intervalo=(t,a,b,c,d)=>suave(t,a,b)*(1-suave(t,c,d));

// Uma toalha só, com a dobra central mais alta entre o polegar e a palma.
// Os dois frisos, a bainha e as sombras das pregas usam cores de vértice.
export function criarPano(){
  const pano=new T.Group(), pos=[],cor=[];
  pano.name="Pano de serviço dobrado";
  pano.userData.arteLivre=true;
  const tecido=new T.Color("#779f96"), fio=new T.Color("#ffe0ab"), bainha=new T.Color("#45635f");
  const largura=[-118,-111,-105,-98,-94,-90,-79,-64,-42,-23,-4,16,32,45,62,78,91,106,113,119];
  const perfil=[0,12,14,15,16,16,12,22,12,15,24,32,23,13,11,13,22,14,11,0];
  const secoes=[-85,-80,-64,-45,-22,-3,19,41,57,73,82,86];
  const ponto=(i,j)=>{
    const x=largura[i],z=secoes[j];
    const curva=Math.sin(i*.62+z*.039), borda=Math.abs(z)/86;
    const h=perfil[i]*Math.max(0,1-borda**4)*(.91+.09*curva);
    return [(x+curva*3-z*.063)*.001,.0006+h*.001,(z+4*Math.cos(i*1.1)+x*.045)*.001];
  };
  for(let i=0;i<largura.length-1;i++)for(let j=0;j<secoes.length-1;j++){
    const a=ponto(i,j), b=ponto(i+1,j), c=ponto(i,j+1), d=ponto(i+1,j+1);
    const mat=i===2||i===4?fio:i===0||i===largura.length-2||j===0||j===secoes.length-2?bainha:tecido;
    for(const p of [a,c,b,b,c,d]){
      pos.push(...p);
      const luz=.67+.33*suave(p[1],.002,.019);
      cor.push(mat.r*luz,mat.g*luz,mat.b*luz);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  g.setAttribute("color",new T.Float32BufferAttribute(cor,3));
  g.computeVertexNormals();
  pano.add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide})));
  return pano;
}

// Os volumes do adereço acompanham as mãos. Só as duas páginas impressas
// e a tela usam materiais individuais. O restante forma uma única malha.
function separarDoCenario(item){
  item.userData.arteLivre=true;
  const pos=[],cor=[],nor=[],idx=[];
  const v=new T.Vector3(),normais=new T.Matrix3();
  for(const o of [...item.children]){
    if(!o.isMesh || o.material.map)continue;
    o.updateMatrix();normais.getNormalMatrix(o.matrix);
    const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color;
    const base=pos.length/3, tom=o.material.color;
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(o.matrix);pos.push(v.x,v.y,v.z);
      v.fromBufferAttribute(n,i).applyNormalMatrix(normais);nor.push(v.x,v.y,v.z);
      if(c)cor.push(c.getX(i),c.getY(i),c.getZ(i));
      else cor.push(tom.r,tom.g,tom.b);
    }
    const invertida=o.matrix.determinant()<0;
    const indice=i=>base+(g.index?g.index.getX(i):i);
    for(let i=0;i<(g.index?.count??p.count);i+=3)
      idx.push(indice(i),indice(i+(invertida?2:1)),indice(i+(invertida?1:2)));
    item.remove(o);
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  g.setAttribute("color",new T.Float32BufferAttribute(cor,3));
  g.setAttribute("normal",new T.Float32BufferAttribute(nor,3));
  g.setIndex(idx);
  item.add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
}
function telaAcesa(item){
  const c=document.createElement("canvas");c.width=96;c.height=192;
  const g=c.getContext("2d");
  g.fillStyle="#373658";g.fillRect(0,0,96,192);
  g.fillStyle="#60878d";g.fillRect(0,0,96,25);
  for(let j=0;j<5;j++){
    g.fillStyle=j%2?"#8da9a1":"#d3bfa7";
    const x=j%2?29:6,y=34+27*j;
    g.fillRect(x,y,61,21);
    g.fillStyle="#514567";g.fillRect(x+6,y+6,45,2);g.fillRect(x+6,y+12,32,2);
  }
  const mapa=new T.CanvasTexture(c);mapa.colorSpace=T.SRGBColorSpace;
  const tela=new T.Mesh(new T.PlaneGeometry(.064,.131),new T.MeshBasicMaterial({map:mapa}));
  tela.position.y=-.0008;tela.rotation.x=Math.PI/2;
  item.add(tela);
}
export function prepararCliente(rig,item,livro){
  separarDoCenario(item);
  if(!livro){item.name="Celular de uso pessoal";telaAcesa(item);}
  rig.root.add(item);
  const b=rig.bones;
  const alcances=["D","E"].map(lado=>criarAlcance(rig,lado));
  const destino=new T.Vector3();
  const palma=new T.Quaternion(),cotovelo=new T.Quaternion();
  const apoios=["D","E"].map((lado,i)=>{
    const s=i===0?-1:1;
    const pulso=new T.Vector3(livro?-s*.200:s*.127,livro?-.065:.079,livro?.065:.085);
    const giro=new T.Quaternion().setFromEuler(new T.Euler(
      livro?-Math.PI/2:Math.PI/2,livro?Math.PI-s*.28:s*.21,0,"YXZ"));
    return {s,pulso,giro,mao:b["mao"+lado],braco:b["antebraco"+lado]};
  });
  return (tempo,aviso)=>{
    const u=tempo%(livro?16.8:19.3);
    const olhar=livro?intervalo(u,1.45,2.23,3.75,4.71):intervalo(u,3.68,4.55,5.62,6.49);
    const volta=livro?olhar:Math.max(olhar,aviso*.72);
    const inclinar=intervalo(u,7.3,8.16,9.07,10.23);
    const levantar=intervalo(u,10.94,11.85,13.25,14.68);
    const respirar=Math.sin(tempo*1.59);
    const ler=1-volta;
    // A leitora ouve a rua à sua esquerda e acompanha a vitrine com o rosto.
    // O outro cliente descansa o telefone para conferir o balcão.
    const lado=livro?-.35:.42;
    b.peito.rotation.x+=.018*respirar+.043*inclinar-.065*volta;
    b.peito.rotation.y=lado*.32*volta;
    b.cabeca.rotation.set(
      (livro?.495:.434)*ler-(livro?.168:.116)*volta+.037*inclinar-.068*levantar,
      lado*.68*volta+ler*(livro?.101*Math.sin(tempo*2.28):-.026),
      (livro?-.067:.052)*volta+.037*inclinar,"YXZ");
    const y=(livro?1.047:1.086)-volta*(livro?.045:.067)+.004*respirar+.057*levantar;
    const z=(livro?.364:.355)-.02*levantar+.015*volta;
    const x=lado*.074*volta;
    item.position.set(x,y,z);
    item.rotation.set(livro?-.57+.248*volta-.078*levantar:Math.PI-1.132+.338*volta-.106*levantar,
      (livro?Math.PI:0)+.084*volta,.028*inclinar+.014*respirar);
    for(let i=0;i<2;i++){
      const {s,pulso,giro,mao,braco}=apoios[i];
      alcances[i](item.localToWorld(destino.copy(pulso)),1,s*.67,-.61,-.66);
      item.getWorldQuaternion(palma).multiply(giro);
      braco.getWorldQuaternion(cotovelo);
      mao.quaternion.copy(cotovelo.invert()).multiply(palma);
    }
  };
}
