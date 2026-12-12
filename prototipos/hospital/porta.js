import * as T from "../../demo/assets/three.module.min.js";

const altura=2.14, largura=1.145;
const giroMaximo=1.49;

export function criarPortaHospital(scene,canvas,targets){
  const pivot=new T.Group();
  pivot.position.set(-2.815,.003,-3.165);
  scene.add(pivot);
  const coral=new T.MeshStandardMaterial({color:0xc16e61,roughness:.76});
  const metal=new T.MeshStandardMaterial({color:0x615669,roughness:.49,metalness:.20});
  const gola=new T.MeshStandardMaterial({color:0x725465,roughness:.77});
  const borracha=new T.MeshStandardMaterial({color:0xa88487,roughness:.82});
  const vidro=new T.MeshStandardMaterial({color:0x957784,roughness:.4,transparent:true,opacity:.65,depthWrite:false});
  function caixa(pai,material,x,y,z,w,h,d){
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);
    mesh.position.set(x,y,z);pai.add(mesh);return mesh;
  }
  function juntar(pai,pecas){
    const xyz=[],normais=[],cores=[];
    const v=new T.Vector3(),m=new T.Vector3(),normal=new T.Matrix3();
    for(const peca of pecas){
      peca.updateMatrix();normal.getNormalMatrix(peca.matrix);
      const {index,attributes:g}=peca.geometry;
      const n=index?index.count:g.position.count;
      const cor=peca.material.color;
      for(let i=0;i<n;i++){
        const k=index?index.getX(i):i;
        v.fromBufferAttribute(g.position,k).applyMatrix4(peca.matrix);
        m.fromBufferAttribute(g.normal,k).applyNormalMatrix(normal);
        xyz.push(v.x,v.y,v.z);normais.push(m.x,m.y,m.z);cores.push(cor.r,cor.g,cor.b);
      }
      peca.removeFromParent();peca.geometry.dispose();
    }
    const malha=new T.BufferGeometry();
    malha.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
    malha.setAttribute("normal",new T.Float32BufferAttribute(normais,3));
    malha.setAttribute("color",new T.Float32BufferAttribute(cores,3));
    pai.add(new T.Mesh(malha,new T.MeshStandardMaterial({vertexColors:true,roughness:.67})));
  }
  // Perfis em milímetros de folga: o caixilho abraça o vidro e a guarnição
  // acompanha o recorte nas duas faces da porta.
  const salvia=new T.MeshStandardMaterial({color:0xb9b5ab});
  const inox=new T.MeshStandardMaterial({color:0xc2b9b3});
  const vinil=new T.MeshStandardMaterial({color:0xa95b55});
  function perfil(path,x,y,w,h,r){
    const a=x-w/2,b=y-h/2,c=x+w/2,d=y+h/2;
    path.moveTo(a+r,b);path.lineTo(c-r,b);path.quadraticCurveTo(c,b,c,b+r);
    path.lineTo(c,d-r);path.quadraticCurveTo(c,d,c-r,d);
    path.lineTo(a+r,d);path.quadraticCurveTo(a,d,a,d-r);
    path.lineTo(a,b+r);path.quadraticCurveTo(a,b,a+r,b);path.closePath();
    return path;
  }
  function placa(pai,mat,x,y,w,h,r,z,d,abertura=null){
    const forma=perfil(new T.Shape(),x,y,w,h,r);
    if(abertura)forma.holes.push(perfil(new T.Path(),...abertura));
    const geo=new T.ExtrudeGeometry(forma,{depth:d,bevelEnabled:false,curveSegments:3});
    const p=new T.Mesh(geo,mat);p.position.z=z-d/2;pai.add(p);return p;
  }
  function haste(pai,mat,a,b,raio){
    const v=new T.Vector3(...a), delta=new T.Vector3(...b).sub(v);
    const p=new T.Mesh(new T.CylinderGeometry(raio,raio,delta.length(),8),mat);
    p.position.copy(v).addScaledVector(delta,.5);
    p.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
    pai.add(p);return p;
  }
  const janelaLivre=[.52,1.58,.294,.605,.067];
  placa(pivot,coral,largura/2,altura/2,largura,altura,.012,0,.059,janelaLivre);
  for(const lado of [-1,1]){
    placa(pivot,inox,.52,1.58,.343,.655,.086,lado*.033,.008,janelaLivre);
    placa(pivot,gola,.52,1.58,.301,.612,.070,lado*.037,.007,[.52,1.58,.271,.582,.057]);
    placa(pivot,salvia,largura/2,.188,largura-.068,.30,.018,lado*.032,.005);
    placa(pivot,vinil,.52,.777,.94,.084,.031,lado*.035,.012);
    placa(pivot,borracha,.52,.781,.90,.041,.017,lado*.042,.003);
    for(const x of [.082,largura-.082])for(const y of [.084,.292]){
      haste(pivot,metal,[x,y,lado*.034],[x,y,lado*.037],.006);
    }
  }
  vidro.color.setHex(0xc0d4d0);vidro.opacity=.20;
  const janela=placa(pivot,vidro,.52,1.58,.285,.596,.064,0,.005);
  for(const y of [.24,1.00,1.92]){
    for(const dy of [-.037,0,.037])
      haste(pivot,dy===0?inox:metal,[-.008,y+dy-.017,.031],[-.008,y+dy+.017,.031],.016);
  }
  const alvos=[];
  const manivelas=[-1,1].map(lado=>{
    placa(pivot,inox,1.024,1.015,.069,.190,.027,lado*.033,.008);
    for(const y of [.948,1.084])haste(pivot,metal,[1.024,y,lado*.035],[1.024,y,lado*.039],.005);
    const grupo=new T.Group();
    grupo.position.set(1.024,1.02,lado*.062);grupo.userData.action="porta-hospital";pivot.add(grupo);
    const trava=new T.Mesh(new T.CylinderGeometry(.027,.027,.048,12),metal);
    trava.rotation.x=Math.PI/2;grupo.add(trava);
    const percurso=[[0,0,0],[0,0,lado*.031],[-.012,0,lado*.048],
      [-.098,-.005,lado*.048],[-.111,-.006,lado*.038],[-.111,-.006,lado*.022]];
    for(let i=1;i<percurso.length;i++)haste(grupo,inox,percurso[i-1],percurso[i],.013);
    juntar(grupo,[...grupo.children]);
    const alvo=caixa(grupo,new T.MeshBasicMaterial({visible:false}),-.04,0,0,.19,.106,.105);
    alvos.push(alvo);targets.push(alvo);
    return grupo;
  });

  juntar(pivot,pivot.children.filter(el=>el.isMesh&&el!==janela));
  for(const material of [coral,metal,gola,borracha,salvia,inox,vinil])material.dispose();
  const local=new T.Vector3();
  const trafego=new T.Vector3(-1.94,1.01,-3.10);
  let inicio=Infinity, ultimo="fechada", origem="", sinal;
  function publicar(estado){
    if(estado===ultimo && canvas.dataset.portaHospital)return;
    ultimo=estado;canvas.dataset.portaHospital=estado;
    if(estado==="abrindo")sinal?.(trafego);
  }
  publicar("fechada");
  function abrir(tempo,por){
    if(ultimo!=="fechada")return false;
    inicio=tempo;origem=por;publicar("destravando");
    canvas.dataset.portaOrigem=por;
    return true;
  }
  function atualizar(tempo){
    if(!Number.isFinite(inicio))return;
    const t=(tempo-inicio)/1000;
    const alvo=1.0*T.MathUtils.smoothstep(t,0,.22);
    const volta=T.MathUtils.smoothstep(t,.35,.62);
    for(const g of manivelas)g.rotation.z=alvo*.27*(1-volta);
    const k=T.MathUtils.smoothstep(t,.19,1.24);
    pivot.rotation.y=giroMaximo*k;
    if(k>0 && k<1)publicar("abrindo");
    if(k===1){publicar("aberta");inicio=Infinity}
  }
  function impede(x,z){
    // Colisão segue o estado da folha e mantém margem à volta do batente.
    if(ultimo!=="aberta" && x> -2.89 && x< -1.58 && z < -2.945 && z > -3.48)return true;
    const dx=x-pivot.position.x,dz=z-pivot.position.z;
    const seno=Math.sin(pivot.rotation.y),cosseno=Math.cos(pivot.rotation.y);
    return dx*cosseno-dz*seno>-.15 && dx*cosseno-dz*seno<largura+.15 &&
      Math.abs(dx*seno+dz*cosseno)<.155;
  }
  function acionar(alvo,ponto,tempo){
    if(!alvos.includes(alvo) || alvo.getWorldPosition(local).distanceToSquared(ponto)>.90**2)return false;
    return abrir(tempo,"jogador");
  }
  return {
    alvos,abrir,atualizar,impede,acionar,
    ouvirAbertura(fn){sinal=fn},
    mao(out){return manivelas[1].localToWorld(out.set(-.048,-.003,.047))},
    get estado(){return ultimo},get origem(){return origem},
    get passagemLivre(){return ultimo==="aberta"}
  };
}
