import * as T from '../../demo/assets/three.module.min.js';
import {v,grupo,caixa,face,oval,solido,tela,halo} from './formas.js';

// Une as peças estáticas depois da montagem. A louça e os dois lugares não
// precisam de uma chamada por talher, rodapé ou lâmina da planta no headset.
function assentar(mesa) {
  mesa.updateWorldMatrix(true,true);
  const origem=mesa.matrixWorld.clone().invert(),p=v(),n=v();
  const verts=[],normais=[],cores=[],triangulos=[],pecas=[];
  mesa.traverse(m=>{
    if(!m.isMesh || m.material.transparent || m.material.map || m.material.vertexColors)return;
    pecas.push(m);
    const g=m.geometry,cor=m.material.color, offset=verts.length/3;
    const mat=new T.Matrix4().multiplyMatrices(origem,m.matrixWorld),inversa=new T.Matrix3().getNormalMatrix(mat);
    for(let i=0;i<g.attributes.position.count;i++) {
      p.fromBufferAttribute(g.attributes.position,i).applyMatrix4(mat);
      n.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(inversa);
      verts.push(p.x,p.y,p.z);normais.push(n.x,n.y,n.z);cores.push(cor.r,cor.g,cor.b);
    }
    if(g.index)for(const i of g.index.array)triangulos.push(offset+i);
    else for(let i=0;i<g.attributes.position.count;i++)triangulos.push(offset+i);
  });
  for(const m of pecas){m.removeFromParent();m.geometry.dispose();m.material.dispose();}
  const geo=new T.BufferGeometry();
  for(const [nome,lista] of [['position',verts],['normal',normais],['color',cores]]) geo.setAttribute(nome,new T.Float32BufferAttribute(lista,3));
  geo.setIndex(triangulos);
  solido(mesa,geo,new T.MeshLambertMaterial({vertexColors:true}),0,0,0);
}

function escondidinho(p,maior,rand) {
  const porcao=grupo(p,maior?'O pedaço maior':'Escondidinho',0,.021,0);
  porcao.rotation.y=maior?.13:-.08;
  porcao.scale.set(maior?1.21:.86,maior?1.08:.98,maior?1.10:.83);
  const g=new T.BoxGeometry(.17,.069,.135,24,11,19);
  const pos=g.attributes.position, cores=[], cor=new T.Color();
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i),y=pos.getY(i)+.0345,z=pos.getZ(i);
    const borda=Math.min(.085-Math.abs(x),.0675-Math.abs(z));
    const dourado=.5+.5*Math.cos(393*x+Math.sin(27*z));
    const quente=.5+.25*Math.cos(x*110+z*170)+.25*Math.cos(x*135-z*95);
    const curva=Math.max(0,Math.abs(x)+Math.abs(z)-.131)*.40;
    const topo=T.MathUtils.smoothstep(y,.051,.069);
    const altura=y+topo*(.003*dourado+.004*quente+.003*rand()-.005*(borda<.002));
    const variacao=.0015*Math.sin(200*x+113*y+218*z);
    pos.setXYZ(i,x-Math.sign(x)*(curva+variacao),altura,z-Math.sign(z)*(curva+variacao));
    if(topo>.65) {
      cor.setHex(0xffd15c).lerp(new T.Color(0x963609),Math.min(1,.5*dourado*quente+.6*rand()**4));
    } else if(y>.011 && y<.038+.005*Math.sin(200*x+130*z)) {
      cor.setHex(rand()<.08?0xcb752e:0x8b3c16).multiplyScalar(.56+.96*rand());
    } else cor.setHex(0xffdc91).multiplyScalar(.69+.3*rand());
    cores.push(cor.r,cor.g,cor.b);
  }
  g.computeVertexNormals();g.setAttribute('color',new T.Float32BufferAttribute(cores,3));
  solido(porcao,g,new T.MeshLambertMaterial({vertexColors:true}),0,0,0);
  for(let i=0;i<16;i++){
    const a=rand()*6.28,raio=.013+.031*rand();
    const folha=oval(porcao,i%2?0x4f8128:0x788e28,Math.cos(a)*raio,.079,Math.sin(a)*raio,.003,.0014,.008);
    folha.rotation.y=a;
  }
}

export function criarMesa(raiz) {
  const mesa=grupo(raiz,'Mesa para dois',0,-.305,-1.04);
  const madeira=0x6d382e, louca=0xffebbd, linho=0x438581;
  let seed=878;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  caixa(mesa,madeira,0,-.053,0,1.97,.084,1.15);
  for(const x of [-.9,.9])for(const z of [-.506,.506])caixa(mesa,madeira,x,-.428,z,.07,.68,.07);
  const tecido=tela(1024,768),c=tecido.g;
  c.fillStyle='#f7d4a3';c.fillRect(0,0,1024,768);
  for(let i=0;i<17;i++) {
    c.fillStyle='rgba(153,45,36,.49)';
    c.fillRect(i*64,0,32,768);c.fillRect(0,i*64,1024,32);
    c.fillStyle='rgba(73,31,45,.37)';c.fillRect(i*64+28,0,2,768);c.fillRect(0,i*64+28,1024,2);
  }
  for(let i=0;i<1024;i+=3) {
    c.fillStyle=rand()<.6?'#41141c1a':'#ffecd42d';
    c.fillRect(i,0,1,768);c.fillRect(0,i,1024,1);
  }
  const pano=face(mesa,new T.MeshLambertMaterial({map:tecido.map}),0,-.01,0,1.98,1.16);
  pano.rotation.x=-Math.PI/2;
  const sombra=halo();
  const oclusao=(p,x,z,w,h,y=-.007)=>{face(p,sombra,x,y,z,w,h).rotation.x=-Math.PI/2;};
  function volume(p,x,y,z,r1,r2,h,cor){
    return solido(p,new T.CylinderGeometry(r1,r2,h,28),cor,x,y,z);
  }
  function anel(p,x,y,z,r,t,cor) {
    const a=solido(p,new T.TorusGeometry(r,t,6,32),cor,x,y,z);
    a.rotation.x=-Math.PI/2;return a;
  }
  const fumaca=[];
  for(const lado of [-1,1]) {
    const p=grupo(mesa,lado<0?'Lugar da irmã':'Lugar de Téo',lado*.321,0,.05);
    p.rotation.y=lado*-.26;
    oclusao(p,0,.015,.52,.45);
    const perfil=[[0,0],[.1,0],[.15,.014],[.16,.027],[.156,.032],[.121,.019],[.101,.015],[0,.015]];
    solido(p,new T.LatheGeometry(perfil.map(x=>new T.Vector2(...x)),50),louca,0,0,0);
    anel(p,0,.031,0,.154,.0043,linho);
    anel(p,0,.024,0,.131,.0021,linho);
    oclusao(p,0,0,.281,.217,.019);
    escondidinho(p,lado===1,rand);
    for(let j=0;j<4;j++) {
      const vapor=face(p,sombra.clone(),0,.12,0,.027,.105);
      vapor.material.color.setHex(0xfff8e3);vapor.material.blending=T.AdditiveBlending;
      fumaca.push(vapor);
    }
    const inox=0xcacbc3;
    caixa(p,inox,.186,.001,.045,.012,.007,.172);
    oval(p,inox,.186,.001,.112,.009,.004,.035);
    caixa(p,inox,.186,.005,-.045,.031,.006,.032);
    for(let i=0;i<4;i++)caixa(p,inox,.174+i*.008,.005,-.076,.004,.006,.043);
    caixa(p,linho,-.2,-.003,.012,.063,.009,.242);
    for(const y of [.07,.08,.119])caixa(p,louca,-.2,.002,y,.061,.001,.004);
    const copo=grupo(p,'Suco de laranja',.109,0,-.218);
    oclusao(p,.118,-.201,.19,.18);
    const cristal=new T.MeshPhongMaterial({color:0xfffcde,transparent:true,opacity:.27,depthWrite:false,shininess:73});
    volume(copo,0,.066,0,.043,.035,.146,cristal);
    volume(copo,0,.048,0,.038,.032,.096,0xe68925);
    volume(copo,0,.095,0,.038,.038,.004,0xffc647);
    anel(copo,0,.139,0,.043,.0025,louca);
    anel(copo,0,.001,0,.035,.003,0xa49479);
    const cadeira=grupo(mesa,'Cadeira',lado*.37,-.24,-.64);
    for(let i=-2;i<=2;i++)caixa(cadeira,madeira,i*.092,.23,0,.032,.59,.036);
    caixa(cadeira,madeira,0,.51,0,.455,.077,.06);
    caixa(cadeira,madeira,0,-.055,.17,.42,.046,.415);
    for(const x of [-.176,.176])for(const z of [0,.33])caixa(cadeira,madeira,x,-.308,z,.031,.46,.031);
  }
  const vaso=grupo(mesa,'Manjericão',0,0,-.25);
  oclusao(mesa,0,-.25,.28,.25);
  volume(vaso,0,.056,0,.069,.052,.126,0xb9492b);
  volume(vaso,0,.11,0,.077,.077,.023,0xc65b30);
  volume(vaso,0,.122,0,.067,.067,.002,0x3a2520);
  for(let i=0;i<25;i++) {
    const a=2.4*i,h=.154+.102*rand(),r=.032+(.26-h)*.45;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    const haste=volume(vaso,x*.5,.116+(h-.116)*.5,z*.5,.002,.003,Math.hypot(r,h-.116),0x6a792a);
    haste.quaternion.setFromUnitVectors(v(0,1,0),v(x,h-.116,z).normalize());
    const folha=oval(vaso,i%2?0x69873f:0x869b3b,x,h,z,.019,.047,.006);
    folha.rotation.set(.51+rand()*.64,Math.PI*.5-a,.13,'YXZ');
  }
  assentar(mesa);
  return t=>{
    for(const [i,f] of fumaca.entries()) {
      const a=(t*.39+i*.27)%1;
      f.position.set(.043*Math.sin(5*a+i*2),.11+a*.155,.036*Math.cos(i));
      f.material.opacity=.22*Math.sin(a*Math.PI);
      f.rotation.z=.39*Math.sin(i+7*a);
    }
  };
}
