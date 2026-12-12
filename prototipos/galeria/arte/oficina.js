import * as T from "../../../demo/assets/three.module.min.js";

// As peças de um mesmo corpo rígido são soldadas no fim da montagem.
// A iluminação dos volumes fixos vai para as cores dos vértices. Sem shadow maps.
const caixa = new T.BoxGeometry(), plano = new T.PlaneGeometry(), eY = new T.Vector3(0,1,0);
const cilindros = new Map();
export const meiaVolta=Math.PI/2;

export function semente(inicio) {
  return () => ((inicio = (Math.imul(inicio,1664525)+1013904223)>>>0)/4294967296);
}
export function tela(w,h,desenho) {
  const c=document.createElement("canvas");
  c.width=w; c.height=h;
  desenho(c.getContext("2d"),w,h);
  return c;
}
export function mapa(c) {
  const t = new T.CanvasTexture(c);
  t.colorSpace=T.SRGBColorSpace;
  t.anisotropy=4;
  return t;
}
// A mesma matriz de pontos se repete fora do foco. Mantém a impressão
// granulada sem emitir dezenas de milhares de operações de desenho por placa.
export function grao(g,w,h,alpha=1) {
  const sortear=semente(167);
  const trama=tela(113,97,(t,a,b)=>{
    for(const cor of ["#ffdead23","#30153727"]){
      t.fillStyle=cor;
      for(let i=0;i<248;i++)t.fillRect(sortear()*a,sortear()*b,.75+sortear()*1.75,.7+sortear()*1.46);
    }
  });
  g.save();g.globalAlpha=alpha;
  g.fillStyle=g.createPattern(trama,"repeat");g.fillRect(0,0,w,h);g.restore();
}
export function grupo(p,n,x=0,y=0,z=0,ry=0) {
  const g=new T.Group();
  g.name=n;
  g.position.set(x,y,z);
  g.rotation.y=ry;
  p.add(g);
  return g;
}
export function oficina(){
  const sorteio=semente(1209);
  const fibra=mapa(tela(128,128,(g,w,h)=>{
    g.fillStyle="#faf8f9";g.fillRect(0,0,w,h);
    g.fillStyle="#271c3a";
    for(let i=0;i<2600;i++){
      g.globalAlpha=sorteio()*.11;
      g.fillRect(sorteio()*128,sorteio()*128,1.6,1.6);
    }
  }));
  fibra.wrapS=fibra.wrapT=T.RepeatWrapping;
  const fosco=new T.MeshBasicMaterial({map:fibra,vertexColors:true});
  const liso=new T.MeshBasicMaterial({vertexColors:true});
  const lote=(raiz,nome,material=fosco)=>{
    const pos=[],cor=[],uv=[],indices=[];
    const m=new T.Matrix4(), r=new T.Euler(), q=new T.Quaternion(), p=new T.Vector3(), s=new T.Vector3();
    const a=new T.Vector3(), n=new T.Vector3(), b=new T.Vector3(), base=new T.Color();
    const suave=material===fosco;
    function forma(geometria,c,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0,recorte){
      p.set(x,y,z);
      if(rx?.isQuaternion) q.copy(rx);
      else q.setFromEuler(r.set(rx,ry,rz,"YXZ"));
      m.compose(p,q,s.set(w,h,d));
      const {position,normal,uv:tex}=geometria.attributes;
      const ini=pos.length/3;
      base.set(c);
      for(let i=0;i<position.count;i++){
        a.fromBufferAttribute(position,i).applyMatrix4(m);
        pos.push(a.x,a.y,a.z);
        if(suave) {
          n.fromBufferAttribute(normal,i).applyQuaternion(q);
          const luz=.705+.31*n.y+.108*n.z-.17*n.x;
          const janela=Math.max(0,n.x)*.234+Math.max(0,Math.abs(a.x)-2.25)*.064;
          const rodape=.51+.49*Math.min(1,Math.max(0,a.y)*1.18);
          const v=luz*rodape;
          const abajur=a.x<-.52 && a.z<.08 && a.z>-1.81 ?
            Math.max(0,1-(a.x+1.41)**2*.62-(a.y-1.58)**2*.54-(a.z+.57)**2*.39) : 0;
          cor.push(base.r*(v+.045+.57*abajur),base.g*(v+janela+.24*abajur),base.b*(v+janela*1.62+.07));
          uv.push((a.x+.73*a.z)*2,(a.y+.83*a.z)*2);
        } else {
          cor.push(base.r,base.g,base.b);
          if(recorte){
            const [u,v,du,dv]=recorte;
            uv.push(u+tex.getX(i)*du,v+tex.getY(i)*dv);
          } else uv.push(tex.getX(i),tex.getY(i));
        }
      }
      const idx=geometria.index;
      if(idx)for(let i=0;i<idx.count;i++) indices.push(ini+idx.getX(i));
      else for(let i=0;i<position.count;i++) indices.push(ini+i);
    }
    function bloco(c,...args){forma(caixa,c,...args);}
    function placa(c,x,y,z,w,h,ry=0,rx=0,rz=0,recorte){
      forma(plano,c,x,y,z,w,h,1,rx,ry,rz,recorte);
    }
    function tubo(c,x,y,z,raio,h,n=12,rx=0,ry=0,rz=0,topo=1){
      const id=n+"/"+topo;
      if(!cilindros.has(id))cilindros.set(id,new T.CylinderGeometry(topo,1,1,n));
      forma(cilindros.get(id),c,x,y,z,raio,h,raio,rx,ry,rz);
    }
    function haste(c,de,ate,raio,n=8){
      a.fromArray(de); b.fromArray(ate);
      const altura=a.distanceTo(b);
      q.setFromUnitVectors(eY,b.sub(a).normalize());
      tubo(c,(de[0]+ate[0])/2,(de[1]+ate[1])/2,(de[2]+ate[2])/2,raio,altura,n,q);
    }
    function fechar(){
      if(!pos.length)return;
      const geo=new T.BufferGeometry();
      geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
      if(material.vertexColors)geo.setAttribute("color",new T.Float32BufferAttribute(cor,3));
      if(material.map)geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
      geo.setIndex(indices);
      const obj=new T.Mesh(geo,material);
      obj.name=nome;
      raiz.add(obj);
      return obj;
    }
    return {bloco,placa,tubo,haste,forma,fechar};
  };
  return {lote, liso};
}

export function vinheta(g,x,y,w,h,c){
  g.save();g.translate(x,y);g.scale(w,h);
  const grad=g.createRadialGradient(0,0,0,0,0,1);
  grad.addColorStop(0,c);grad.addColorStop(1,"transparent");
  g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
}
