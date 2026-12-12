import * as T from "../../demo/assets/three.module.min.js";
import {criarCadeira, criarCasaco, criarComprovante} from "./pecas-cafe.js";
import {criarPersonagemAnimado} from "./personagens-animados.js";
import {povoarSalao} from "./salao-cafe.js";
import {criarXicaraPires} from "./mesa-v2.js";
import {ruaChuvosa} from "./rua-chuva.js";
import {PENDENTES, pendentes, pisoDoCafe, sombraDaCadeira, verniz, luzNoVertice, cafePassado, vidroDoCafe, arandelas} from "./luz-cafe.js";
import {croissant, detalhesDoBalcao} from "./balcao-cafe.js";

const P={ink:"#211b30",deep:"#33243f",plum:"#4a3457",wine:"#784658",violet:"#7659be",lilac:"#bda8ea",pale:"#e3d5ef",cream:"#ffe3aa",paper:"#f1dec9",coral:"#ff604a",coralShade:"#b6484e",wood:"#a6544e",gold:"#ffcf35",skin:"#bc7259",skinLight:"#e5a37f"};
const palettes=new Map(),box=new T.BoxGeometry(),unitCylinder=new T.CylinderGeometry(1,1,1,16),plane=new T.PlaneGeometry();
let fiber=null;
function paint(color) {
  if(!fiber)fiber=canvasTex(256,256,(g,w,h)=>{
    g.fillStyle="#faf8f6";g.fillRect(0,0,w,h);grain(g,w,h,15000,.065);
    g.strokeStyle="rgba(74,55,63,.09)";g.lineWidth=.65;
    for(let i=0;i<190;i++){const x=random()*w,y=random()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+random()*4,y+random()*3);g.stroke();}
  },[2,2]);
  if(!palettes.has(color))palettes.set(color,new T.MeshLambertMaterial({color,map:fiber,flatShading:true,side:T.DoubleSide}));
  return palettes.get(color);
}
function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
function mesh(parent,geom,color,x=0,y=0,z=0,sx=1,sy=1,sz=1){
  const m=new T.Mesh(geom,typeof color==="string"?paint(color):color);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;
}
const block=(p,c,x,y,z,w,h,d)=>mesh(p,box,c,x,y,z,w,h,d);
const drum=(p,c,x,y,z,r,h,d=r)=>mesh(p,unitCylinder,c,x,y,z,r,h,d);
const ellipsoid=new T.IcosahedronGeometry(1,1);
const lump=(p,c,x,y,z,w,h,d)=>mesh(p,ellipsoid,c,x,y,z,w,h,d);
function cut(parent,c,points,z=0,thickness=.017,bevel=0){
  const path=new T.Shape();points.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));path.closePath();
  return mesh(parent,new T.ExtrudeGeometry(path,{depth:thickness,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,curveSegments:3}),c,0,0,z);
}
const hasteFina=new T.CylinderGeometry(1,1,1,8);
function rod(p,c,a,b,r){
  const av=new T.Vector3(...a),bv=new T.Vector3(...b),dir=bv.clone().sub(av);
  const m=mesh(p,r<=.032?hasteFina:unitCylinder,c,0,0,0,r,dir.length(),r);
  m.position.copy(av.add(bv).multiplyScalar(.5));
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
  return m;
}
function canvasTex(w,h,paintIt,repeat){
  const c=document.createElement("canvas");c.width=w;c.height=h;const ctx=c.getContext("2d");paintIt(ctx,w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  if(repeat){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...repeat);}
  return t;
}
let seed=97;
function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
function grain(g,w,h,n,alpha=.08){
  for(let i=0;i<n;i++){g.fillStyle=i%2?"rgba(51,32,53,"+alpha+")":"rgba(255,244,213,"+alpha+")";g.fillRect(random()*w,random()*h,random()*2+.4,random()*1.6+.4);}
}
function face(p,t,x,y,z,w,h){return mesh(p,plane,new T.MeshBasicMaterial({map:t,side:T.DoubleSide}),x,y,z,w,h,1);}
function poly(g,points,c){g.fillStyle=c;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();}
function arch(g,x,y,w,h,r,c){g.beginPath();g.moveTo(x,y+h);g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.lineTo(x+w-r,y);g.quadraticCurveTo(x+w,y,x+w,y+r);g.lineTo(x+w,y+h);g.fillStyle=c;g.fill();}
function pageTexture(title,subtitle,bg,fg) {
  return canvasTex(768,256,(g,w,h)=>{
    g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=fg;g.lineWidth=2;g.strokeRect(12,12,w-24,h-24);g.strokeRect(17,17,w-34,h-34);
    g.fillStyle=fg;g.textAlign="center";g.font="italic bold 82px Georgia";g.fillText(title,w/2,133,w-70);
    g.font="bold 20px Consolas";g.fillText(subtitle,w/2,189,w-65);grain(g,w,h,9500,.12);
  });
}
function fachadaDaRua(p, x, z, w, h, cor, toldo) {
  const volume=group(p,x,0,z);
  block(volume,cor,0,h/2,1.35,w,h,2.7);
  block(volume,"#70607e",0,h-.08,.03,w+.12,.15,.21);
  block(volume,"#b19192",0,1.98,-.025,w-.09,.09,.14);
  const n=Math.max(2,Math.floor(w/1.15));
  for(let i=0;i<n;i++){
    const xx=(i-(n-1)/2)*(w/n);
    block(volume,"#d1b6a7",xx,h*.68,-.038,.57,1.05,.13);
    block(volume,"#695b78",xx,h*.68,-.115,.44,.91,.032);
    block(volume,"#9e8398",xx,h*.68,-.135,.027,.91,.025);
    block(volume,"#a2818f",xx,h*.68-.53,-.099,.66,.074,.27);
  }
  block(volume,"#695b78",-.10,.80,-.035,w-.53,1.59,.11);
  for(const xx of [-w*.38,w*.20,w*.41])block(volume,"#c5a499",xx,.80,-.112,.064,1.58,.10);
  block(volume,"#9e8398",-.10,.82,-.114,w-.58,.047,.10);
  const marquise=block(volume,toldo,0,1.81,-.26,w-.31,.078,.49);
  marquise.rotation.x=-.19;
  block(volume,toldo,0,1.71,-.47,w-.31,.14,.07);
  if(w>3.3){
    block(volume,"#70607e",w*.20,h+.11,.86,1.1,.22,1.42);
    drum(volume,"#8e7396",w*.20,h+.41,.95,.31,.39);
  }
}
function quadra(p,z,direcao) {
  const rua=group(p,0,0,z);
  rua.name="Rua volumétrica";
  if(direcao<0)rua.rotation.y=Math.PI;
  const passeio="#ba9fa4",guia="#d1b6a7",asfalto="#776881",tronco="#6b566b";
  block(rua,passeio,0,-.055,1.18,38,.11,2.36);
  block(rua,guia,0,-.045,2.32,38,.095,.14);
  block(rua,asfalto,0,-.18,4.45,38,.13,4.28);
  block(rua,guia,0,-.055,6.60,38,.11,.13);
  block(rua,passeio,0,-.055,7.65,38,.11,2.06);
  for(let i=-8;i<=8;i++){
    block(rua,"#a38196",i*2.18,.004,1.16,.018,.009,2.16);
    if(i%2===0)block(rua,"#d9ba9e",i*2.05,-.112,4.56,1.15,.006,.058);
  }
  const cores=["#a78094","#d4ab96","#bc8f9b","#b3a1b5"];
  const larguras=[3.75,4.45,3.22,4.00,3.38,4.30,3.55,4.2,3.78];
  let x=-17.7;
  for(let i=0;i<larguras.length;i++){
    const w=larguras[i];
    fachadaDaRua(rua,x+w/2,7.75+((i+direcao+1)%3)*.33,w,3.7+(i*7%5)*.37,
      cores[(i+(direcao>0?0:2))%cores.length],i%3?"#8e7396":"#ba8581");
    x+=w+.13;
  }
  for(let i=0;i<11;i++){
    const h=6.7+(i*11%7)*.85;
    block(rua,i%3?"#a492b1":"#8e7caa",i*3.45-17.25,h/2,14+(i*3%5)*.62,2.75,h,3.25);
    for(let j=0;j<4;j++)block(rua,i%4?"#b7a3bd":"#d9ba9e",i*3.45-17.25+(j%2-.5)*.95,
      h-.67-Math.floor(j/2)*.7,12.365+(i*3%5)*.62,.46,.18,.025);
  }
  for(const [xx,zz,altura,largura] of [[-7.2,1.82,2.5,.96],[-.85,6.96,2.9,.83],[4.28,1.86,2.23,.76],[7.9,6.97,2.57,1.05]]){
    rod(rua,tronco,[xx,0,zz],[xx-.12,altura,zz],.09);
    rod(rua,tronco,[xx-.06,altura*.55,zz],[xx+.46,altura*.91,zz+.15],.044);
    lump(rua,"#637779",xx-.21,altura+.12,zz,largura,.68,.61);
    lump(rua,"#879989",xx+.42,altura,zz+.15,largura*.7,.46,.44);
    lump(rua,"#879989",xx-.38,altura+.45,zz+.11,largura*.76,.53,.50);
    if(zz<3)block(rua,"#a1808d",xx,.04,zz,.72,.08,.72);
  }
  for(const xx of [-5.65,6.1]){
    drum(rua,tronco,xx,2.5,2.04,.067,5);
    rod(rua,tronco,[xx-.38,4.82,2.04],[xx+.38,4.82,2.04],.037);
  }
  for(const dz of [-.14,.17]){
    for(const [a,b] of [[-16,-5.65],[-5.65,6.1],[6.1,17]]){
      let prev=[a,4.83,2.04+dz];
      for(let i=1;i<=6;i++){
        const t=i/6,next=[T.MathUtils.lerp(a,b,t),4.83-.47*4*t*(1-t),2.04+dz];
        rod(rua,tronco,prev,next,.012);
        prev=next;
      }
    }
  }
  if(direcao>0){
    const travessia=group(rua,4.23,0,4.45);
    for(let i=0;i<6;i++)block(travessia,"#d9ba9e",(i-2.5)*.27,-.112,0,.17,.006,3.65);
  }
  ruaChuvosa(rua,direcao);
}
function poster(p,x,y,z){
  const t=canvasTex(288,390,(g,w,h)=>{g.fillStyle="#efcbb2";g.fillRect(0,0,w,h);g.fillStyle="#4a3557";g.fillRect(18,18,252,354);
    g.fillStyle="#ef7b68";g.beginPath();g.arc(148,180,96,0,Math.PI*2);g.fill();
    poly(g,[[60,210],[86,288],[198,288],[223,210]],"#e5d2d1");g.strokeStyle="#e5d2d1";g.lineWidth=14;g.beginPath();g.arc(209,229,29,-1.8,1.6);g.stroke();
    g.fillStyle="#fbdfc3";g.textAlign="center";g.font="bold 32px Georgia";g.fillText("COADO",144,68);g.font="15px Consolas";g.fillText("DA CASA",144,331);grain(g,w,h,8000,.18);});
  return face(p,t,x,y,z,.60,.84);
}
function stool(p,x,z,angle=0){
  const g=group(p,x,0,z);g.rotation.y=angle;
  for(const side of [-1,1])for(const end of [-1,1])rod(g,P.ink,[side*.30,.025,end*.28],[side*.22,.53,end*.20],.032);
  const seat=block(g,P.wood,0,.515,0,.59,.067,.48);block(g,P.coralShade,0,.56,-.002,.57,.044,.47);
  for(const s of [-1,1]){rod(g,P.plum,[s*.245,.49,-.20],[s*.245,1.14,-.29],.031);rod(g,P.ink,[s*.26,.21,.245],[s*.253,.22,-.235],.018);}
  const back=cut(g,P.wood,[[-.29,.99],[-.27,1.17],[-.24,1.20],[.24,1.20],[.275,1.17],[.29,.99],[.26,.97],[-.25,.97]],-.30,.055,.014);
  block(g,"#d18973",0,1.15,-.242,.49,.022,.012);
  return g;
}
const louca=perfil=>new T.LatheGeometry(perfil.map(([r,h])=>new T.Vector2(r,h)),16);
const xicaraDeBalcao=louca([[0,.016],[.048,.016],[.061,.029],[.080,.064],[.089,.117],[.089,.142],[.081,.144],[.077,.108],[0,.108]]);
const piresDeBalcao=louca([[0,0],[.080,0],[.102,.005],[.132,.021],[.131,.026],[.105,.019],[.08,.016],[0,.016]]);
function mug(p,x,y,z,s=1){
  const g=group(p,x,y,z);g.scale.setScalar(s);g.userData.pegavel={material:"ceramica",quebravel:true};
  mesh(g,piresDeBalcao,P.paper);mesh(g,xicaraDeBalcao,P.cream);
  drum(g,"#733c32",0,.133,0,.082,.003);
  const hoop=mesh(g,new T.TorusGeometry(.038,.010,5,12),P.cream,.091,.085,0);hoop.rotation.y=.20;
  drum(g,"#bf7948",-.005,.135,.002,.059,.002,.051);
  drum(g,"#8b452e",-.013,.1365,.011,.047,.002,.037);
}
const tampoRedondo=new T.CylinderGeometry(1,1,1,40);
const bordaDoTampo=new T.CylinderGeometry(.61,.61,.066,40,1,true);
function cafeTable(p,x,z,angle=0){
  const g=group(p,x,0,z);g.rotation.y=angle;
  drum(g,P.ink,0,.055,0,.33,.07);drum(g,P.plum,0,.42,0,.075,.76);
  mesh(g,tampoRedondo,P.ink,0,.784,0,.61,.058,.61);
  mesh(g,bordaDoTampo,P.coralShade,0,.846,0);
  verniz(g);
  const xicara=criarXicaraPires();xicara.position.set(-.18,.879,.08);g.add(xicara);xicara.userData.pegavel={material:"ceramica",quebravel:true,cafe:true};
  const menu=group(g,.21,.879,-.1);menu.userData.pegavel={material:"papel"};
  menu.name="Guardanapos da casa";
  block(menu,P.deep,0,.013,0,.15,.026,.087);
  block(menu,"#a6423e",0,.054,0,.134,.078,.066);
  for(const s of [-1,1]){
    block(menu,"#cf7660",0,.075,s*.034,.133,.016,.007);
    block(menu,"#ebbb8c",0,.051,s*.035,.029,.029,.002).rotation.z=Math.PI/4;
  }
  for(let i=0;i<6;i++){
    const papel=block(menu,i%2?"#f3d3ad":"#fff1ca",0,.109,(i-2.5)*.008,.107,.084+(i%3)*.006,.006);
    papel.rotation.x=(i-2.5)*.054;papel.rotation.z=(i%3-1)*.063;
  }
  return {xicara,menu};
}
function bakery(p){
  const acabamento=detalhesDoBalcao();
  // O lado da vitrine é mais fundo. O caixa deixa uma faixa de trabalho atrás.
  const corpo="#51394c", madeira="#754b55", borda="#422a3e", pedra="#d9c0ad", metal="#a67450";
  for(const [x,largura,z,fundo] of [[1.59,3.04,-3.46,1.18],[3.86,1.50,-3.23,.72]]){
    block(p,corpo,x,.56,z,largura,1.04,fundo);
    block(p,borda,x,.085,z,largura-.06,.17,fundo-.10);
    block(p,metal,x,1.15,z,largura+.015,.018,fundo+.04);
    block(p,pedra,x,1.20,z,largura+.028,.07,fundo+.05);
  }
  for(let i=0;i<4;i++){
    const x=.65+i*1.12;
    block(p,borda,x,.60,-2.861,1.01,.84,.04);
    block(p,madeira,x,.61,-2.834,.94,.76,.029);
    for(let j=-4;j<=4;j++)block(p,j%3?corpo:borda,x+j*.092,.61,-2.813,.018,.64,.013);
  }
  block(p,madeira,2.34,.191,-2.835,4.47,.044,.031);
  // A folded, sloped glass case with two trays of scored loaves.
  const x=.94,z=-3.52,w=1.65;block(p,P.deep,x,1.30,z,w,.13,.78);
  for(const side of [-1,1]){
    const xx=x+side*w*.5;rod(p,P.plum,[xx,1.34,z+.38],[xx,1.89,z+.22],.026);
    rod(p,P.plum,[xx,1.89,z+.22],[xx,1.89,z-.31],.026);
    rod(p,P.plum,[xx,1.34,z-.31],[xx,1.89,z-.31],.026);
  }
  for(const zz of [z+.22,z-.31])rod(p,P.plum,[x-w*.5,1.89,zz],[x+w*.5,1.89,zz],.022);
  block(p,P.coralShade,x,1.35,z,w-.10,.037,.61);block(p,P.lilac,x,1.61,z-.05,w-.10,.028,.49);
  const front=mesh(p,plane,acabamento.vidro,x,1.615,z+.30,w,.57,1);front.rotation.x=-.283;
  block(p,acabamento.fita,x,1.878,z+.18,w-.062,.012,.026);
  block(p,acabamento.fita,x,1.59,z+.169,w-.13,.009,.014);
  for(let j=0;j<2;j++){
    const tz=z+.088-j*.13,base=1.388+j*.26;
    block(p,"#ac6650",x,base,tz,1.44,.026,.36);
    block(p,"#e4ae79",x,base+.008,tz+.182,1.44,.019,.008);
    for(let i=0;i<4;i++)croissant(p,x-.535+i*.355,base+.013,tz,.90+(i+j)%3*.045,(i%2?1:-1)*.18+j*.13,acabamento.crosta);
  }
  block(p,metal,x,1.304,z+.396,.40,.094,.011);
  mesh(p,plane,acabamento.placa,x,1.304,z+.403,.382,.084,1);
  for(const sx of [-.72,-.55,.55,.72])block(p,metal,x+sx,1.304,z+.394,.012,.082,.006);
  const machine=group(p,2.69,1.23,-3.51);
  cut(machine,P.coralShade,[[-.47,.09],[-.47,.47],[-.37,.69],[.34,.69],[.46,.52],[.46,.41],[-.25,.41],[-.25,.10],[.44,.10],[.44,.045],[-.4,.045]],-.20,.35,.013);
  block(machine,P.coralShade,0,.56,.205,.86,.19,.07);block(machine,P.ink,-.03,.43,.18,.77,.074,.14);
  mesh(machine,plane,acabamento.esmalte,0,.56,.241,.86,.19,1);
  block(machine,acabamento.fita,0,.393,.222,.74,.006,.013);
  block(machine,"#514253",0,.245,-.042,.72,.28,.017);
  block(machine,P.ink,.01,.087,.22,.80,.045,.32);
  for(let i=0;i<9;i++)block(machine,"#a993a6",-.31+i*.082,.114,.225,.045,.008,.28);
  for(const i of [-1,1]){drum(machine,"#ae8e8d",i*.21,.35,.18,.083,.13);rod(machine,P.ink,[i*.21,.31,.21],[i*.21+.10,.29,.37],.024);mug(machine,i*.21+.012,.118,.20,.63);}
  for(const s of [-1,1]){
    drum(machine,"#bb9584",s*.21,.315,.18,.086,.025);
    drum(machine,"#5b3946",s*.21,.29,.18,.084,.012);
    drum(machine,metal,s*.21,.275,.18,.023,.033);
    block(machine,"#cf9d7f",s*.21,.358,.263,.08,.009,.002);
  }
  for(const xBotao of [-.33,-.26,.26,.33]){
    const seletor=drum(machine,P.deep,xBotao,.56,.248,.019,.017);
    seletor.rotation.x=Math.PI/2;
    block(machine,"#e6ad83",xBotao,.567,.257,.003,.013,.002);
  }
  for(let i=0;i<4;i++){mug(machine,-.29+i*.19,.703,-.04,.60);}
  // O moedor fica à esquerda da máquina e atrás do caixa. A diagonal
  // entre a cadeira, o rosto e a mão da barista precisa ficar livre.
  const moinho=group(p,1.988,1.235,-3.526);
  moinho.name="Moedor de café";
  drum(moinho,P.deep,0,.024,0,.117,.045,.15);
  block(moinho,P.plum,0,.172,-.032,.186,.30,.18);
  mesh(moinho,new T.CylinderGeometry(.103,.057,.145,16,1,true),acabamento.graos,0,.355,-.028);
  drum(moinho,"#b88469",0,.302,-.028,.071,.012);
  drum(moinho,"#825d55",0,.448,-.028,.047,.009);
  drum(moinho,P.ink,0,.435,-.028,.106,.024);
  rod(moinho,metal,[.081,.217,-.023],[.129,.236,.043],.009);
  drum(moinho,P.paper,0,.069,.087,.064,.064);
  block(moinho,P.ink,0,.245,.074,.088,.05,.057);
  block(moinho,metal,0,.245,.104,.068,.006,.004);
  for(let i=0;i<3;i++){
    const prato=group(p,4.43,1.235+i*.023,-3.08);
    const perfil=[new T.Vector2(0,0),new T.Vector2(.080,0),new T.Vector2(.105,.014),new T.Vector2(.111,.023),new T.Vector2(.105,.023),new T.Vector2(.081,.010),new T.Vector2(0,.011)];
    mesh(prato,new T.LatheGeometry(perfil,14),i===2?P.paper:"#b9a2a8");
    prato.userData.pegavel={material:"ceramica",quebravel:true};
  }
}
function plant(p,x,y,z,length,s=1){
  const g=group(p,x,y,z);g.scale.setScalar(s);drum(g,P.coralShade,0,0,0,.19,.29);drum(g,P.coral,0,.15,0,.20,.06);
  for(let i=0;i<4;i++){const a=i*.88;const stem=group(g,-.075+i*.055,.13,.04);
    for(let j=0;j<length;j++){const yy=-j*.11+.05,xx=Math.sin(j*.66+a)*.095+i*.019;
      rod(stem,P.plum,[xx,yy,0],[Math.sin((j+1)*.66+a)*.095+i*.019,yy-.11,.014],.010);
      const leaf=cut(stem,(i+j)%3?"#666747":"#91916a",[[0,0],[.06,.045],[.116,.043],[.13,.007],[.086,-.054],[.012,-.105]],0,.008);
      leaf.position.set(xx,yy,.02);leaf.rotation.z=(j%2?1:-1)*.6;leaf.scale.x=j%2?1:-1;
    }
  }
}
function mergeStill(scene) {
  scene.updateMatrixWorld(true);
  const batches = new Map();
  const tintaRua = new T.MeshLambertMaterial({map:fiber,vertexColors:true,flatShading:true,side:T.DoubleSide});
  const tintaSalao = tintaRua.clone();
  scene.traverse(mesh => {
    if (!mesh.isMesh || mesh.isSkinnedMesh || mesh.material?.transparent) return;
    let quadra = null;
    for (let o = mesh; o; o = o.parent) {
      if (o.userData.pegavel || o.userData.arteLivre) return;
      if (o.name === "Rua volumétrica") quadra = o;
    }
    const geometry = mesh.geometry;
    const {position, normal, uv} = geometry.attributes;
    if (!position || !normal || !uv) return;
    // Agrupa a pintura estática pela textura, preservando as cores por vértice.
    const pintura=mesh.material.map===fiber && mesh.material.isMeshLambertMaterial;
    const key = quadra ?? (pintura?tintaSalao:mesh.material);
    let batch = batches.get(key);
    if (!batch) {
      batch = {meshes: [], vertices: 0, corners: 0, indexed: false, material:quadra ? tintaRua : key};
      batches.set(key, batch);
    }
    batch.meshes.push(mesh);
    batch.vertices += position.count;
    batch.corners += geometry.index?.count ?? position.count;
    if (geometry.index) batch.indexed = true;
  });

  const vector = new T.Vector3();
  const normalMatrix = new T.Matrix3();
  for (const batch of batches.values()) {
    const material = batch.material;
    const positions = new Float32Array(batch.vertices * 3);
    const normals = new Float32Array(batch.vertices * 3);
    const uvs = new Float32Array(batch.vertices * 2);
    const colors = (material===tintaRua || material===tintaSalao) ? new Float32Array(batch.vertices * 3) : null;
    const IndexArray = batch.vertices > 65535 ? Uint32Array : Uint16Array;
    const indices = batch.indexed ? new IndexArray(batch.corners) : null;
    let vertexStart = 0;
    let cornerStart = 0;
    for (const mesh of batch.meshes) {
      const {position, normal, uv} = mesh.geometry.attributes;
      const index = mesh.geometry.index;
      normalMatrix.getNormalMatrix(mesh.matrixWorld);
      for (let i = 0; i < position.count; i++) {
        const dest = vertexStart + i;
        vector.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld).toArray(positions, dest * 3);
        vector.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix).toArray(normals, dest * 3);
        uvs[dest * 2] = uv.getX(i);
        uvs[dest * 2 + 1] = uv.getY(i);
        if(material===tintaSalao){
          const j=dest*3;
          luzNoVertice(mesh.material.color,positions[j],positions[j+1],positions[j+2],normals,j,colors,mesh.userData.azulejo);
        }else if(colors)mesh.material.color.toArray(colors,dest*3);
      }
      if (indices) {
        const count = index?.count ?? position.count;
        for (let i = 0; i < count; i++) indices[cornerStart++] = vertexStart + (index ? index.getX(i) : i);
      }
      vertexStart += position.count;
      mesh.removeFromParent();
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new T.BufferAttribute(normals, 3));
    geometry.setAttribute("uv", new T.BufferAttribute(uvs, 2));
    if (colors) geometry.setAttribute("color",new T.BufferAttribute(colors,3));
    if (indices) geometry.setIndex(new T.BufferAttribute(indices, 1));
    geometry.computeBoundingSphere();
    scene.add(new T.Mesh(geometry, material));
  }
}
// --- Room shell: closed corners, ceiling, finished side/entrance walls. ---
const ROOM={x0:-5.945,x1:6.015,z0:-4.66,z1:6.475,h:4.70};
const MESAS=[[-3.48,-2.64],[-1.63,-2.76],[-3.57,.40,.5],[3.9,-.72],[.075,-1.70]];
const CADEIRAS=[[-3.5,-1.84,Math.PI],[-1.62,-1.85,Math.PI],[-4.28,.50,1.71],[-3.46,1.25,Math.PI],[3.34,.05,Math.PI*.83],[4.54,-.49,-1.92]];
const JANELA_FUNDO={x0:-5.89,x1:.15,y0:1.23,y1:3.75};
const JANELA_ENTRADA={x0:-3.30,x1:2.20,y0:.65,y1:3.41};
const PORTA_ENTRADA={x0:3.55,x1:4.85,y0:0,y1:2.50};
function paredeComVaos(p,z,vaos,cor){
  const teto=ROOM.h+.12;
  const placa=(a,b,c,d)=>{
    if(b>a && d>c)mesh(p,new T.BoxGeometry(b-a,d-c,.16,Math.ceil(b-a),Math.ceil((d-c)*1.2),1),cor,(a+b)/2,(c+d)/2,z);
  };
  let x=ROOM.x0-.19;
  for(const vao of vaos){
    placa(x,vao.x0,0,teto);
    placa(vao.x0,vao.x1,0,vao.y0);
    placa(vao.x0,vao.x1,vao.y1,teto);
    x=vao.x1;
  }
  placa(x,ROOM.x1+.19,0,teto);
}
function chalkMenu(){return canvasTex(512,352,(g,w,h)=>{
  g.fillStyle="#2c2a33";g.fillRect(0,0,w,h);grain(g,w,h,9000,.10);
  g.fillStyle="#f1e6dc";g.textAlign="center";g.font="italic bold 46px Georgia";g.fillText("Cardápio",w/2,62);
  g.strokeStyle="rgba(241,230,220,.55)";g.lineWidth=2;g.beginPath();g.moveTo(120,80);g.lineTo(392,80);g.stroke();
  const items=[["Coado","7"],["Pingado","6"],["Pão na chapa","8"],["Croissant","9"],["Bolo de fubá","7"]];
  g.font="26px Consolas";items.forEach(([n,v],i)=>{g.textAlign="left";g.fillStyle=i%2?"#f3c7b4":"#e9dff0";g.fillText(n,58,128+i*42);g.textAlign="right";g.fillText("R$ "+v,454,128+i*42);});
  g.fillStyle="rgba(255,96,74,.8)";g.beginPath();g.arc(452,310,16,0,Math.PI*2);g.fill();
});}
function gravuraDaEstacao(){return canvasTex(256,400,(g,w,h)=>{
  g.fillStyle="#e8cfaf";g.fillRect(0,0,w,h);
  g.fillStyle="#aa6964";g.beginPath();g.arc(171,118,53,0,Math.PI*2);g.fill();
  poly(g,[[15,161],[156,104],[227,136],[91,170]],"#6c505d");
  poly(g,[[21,165],[92,174],[92,259],[21,283]],"#987a80");
  poly(g,[[92,174],[222,140],[222,208],[92,259]],"#b38e82");
  for(let i=0;i<5;i++){const x=102+24*i,y=177-6*i;poly(g,[[x,y],[x+12,y-3],[x+12,y+24],[x,y+28]],"#554356");}
  for(const x of [29,65,177,223])poly(g,[[x,302],[x+7,302],[235,207]],"#755760");
  g.fillStyle="#4a384c";g.textAlign="center";g.font="bold 27px Georgia";g.fillText("A ESTAÇÃO",128,352);
  grain(g,w,h,2200,.07);
});}
// Lambert wainscot + rail + baseboard on a side wall (x = wall face, s = inward sign), split around openings.
function sideWainscot(p,xFace,s,runs){
  for(const [a,b] of runs){const zc=(a+b)/2,d=b-a;
    block(p,P.plum,xFace+s*.055,.635,zc,.11,1.27,d);
    block(p,P.lilac,xFace+s*.12,1.29,zc,.06,.05,d-.12);
    block(p,P.ink,xFace+s*.13,.07,zc,.04,.14,d-.12);
  }
}
function roomShell(p){
  const {x0,x1,z0,z1,h}=ROOM,cx=(x0+x1)/2,W=x1-x0+.5,wallH=h+.12;
  // Espessura e vãos reais em ambas as fachadas.
  paredeComVaos(p,-4.74,[JANELA_FUNDO],"#c1abc4");
  mesh(p,new T.BoxGeometry(.17,wallH,11.6,1,6,13),"#b9a2be",-6.03,wallH/2-.02,.92);
  mesh(p,new T.BoxGeometry(.13,wallH,11.6,1,6,13),"#b9a2be",6.08,wallH/2-.02,.92);
  paredeComVaos(p,6.56,[JANELA_ENTRADA,PORTA_ENTRADA],"#bdacc8");
  // Ceiling slab (bottom at h), cross beams, crown trim and lamp roses.
  block(p,"#8a7095",cx,h+.06,.92,W,.12,11.8);
  for(const zz of [-3.85,-2.55,-.45,1.35,3.15,4.95])block(p,"#5c4468",cx,h-.08,zz,x1-x0+.06,.16,.2);
  block(p,"#5c4468",cx,h-.06,-1.63,x1-x0+.06,.12,.12);
  block(p,P.deep,cx,h-.05,z0+.05,x1-x0,.10,.10);block(p,P.deep,cx,h-.05,z1-.05,x1-x0,.10,.10);
  block(p,P.deep,x0+.05,h-.055,(z0+z1)/2,.10,.11,z1-z0);block(p,P.deep,x1-.05,h-.055,(z0+z1)/2,.10,.11,z1-z0);
  for(const xx of PENDENTES)drum(p,P.deep,xx,h-.14,-1.63,.11,.04);
  // Side walls: wainscot like the back wall; right wall opens for the kitchen door.
  sideWainscot(p,x0,1,[[-4.6,6.55]]);
  // Left wall art: two framed prints between the tables.
  for(const zz of [2.35,4.35]){block(p,P.deep,x0+.03,2.35,zz,.06,.98,.74);const art=poster(p,x0+.075,2.35,zz);art.rotation.y=Math.PI/2;}
  sideWainscot(p,x1,-1,[[-4.6,-4.18],[-2.92,6.55]]);
  // Entrance wall baseboard (split around the glass door).
  block(p,P.ink,(x0+3.40)/2,.07,z1-.02,3.40-x0,.14,.04);block(p,P.ink,(5.0+x1)/2,.07,z1-.02,x1-5.0,.14,.04);
}
function rightWallDecor(p){
  const xf=ROOM.x1,rot=-Math.PI/2;
  // Kitchen door behind the counter.
  const zd=-3.55;
  block(p,P.deep,xf-.03,1.25,zd-.62,.10,2.50,.12);block(p,P.deep,xf-.03,1.25,zd+.62,.10,2.50,.12);block(p,P.deep,xf-.03,2.52,zd,.10,.12,1.36);
  block(p,P.wine,xf-.02,1.22,zd,.04,2.44,1.12);
  block(p,P.coralShade,xf-.05,.32,zd,.03,.36,1.0);
  const port=drum(p,P.ink,xf-.05,1.72,zd,.20,.03);port.rotation.z=Math.PI/2;
  const portGlass=drum(p,P.lilac,xf-.06,1.72,zd,.15,.03);portGlass.rotation.z=Math.PI/2;
  rod(p,P.gold,[xf-.09,1.05,zd+.40],[xf-.09,1.35,zd+.40],.016);
  block(p,P.deep,xf-.015,2.78,zd,.03,.32,.86);const kit=face(p,pageTexture("Cozinha","SÓ FUNCIONÁRIOS",P.plum,P.cream),xf-.04,2.78,zd,.78,.26);kit.rotation.y=rot;
  // Chalkboard menu.
  block(p,P.wood,xf-.03,2.30,-1.05,.06,1.30,1.86);
  const menu=face(p,chalkMenu(),xf-.075,2.30,-1.05,1.70,1.17);menu.rotation.y=rot;
  block(p,P.wood,xf-.09,1.66,-1.05,.12,.04,1.7);
  // Gravura da estação ao lado do cardápio.
  block(p,P.gold,xf-.03,2.40,1.75,.06,2.06,1.36);block(p,P.coralShade,xf-.045,2.40,1.75,.06,1.96,1.26);
  const gravura=face(p,gravuraDaEstacao(),xf-.09,2.40,1.75,1.14,1.84);gravura.rotation.y=rot;
  // Shelves with jars, mugs and a trailing plant.
  for(const yy of [1.78,2.36]){block(p,P.wood,xf-.15,yy,4.10,.30,.045,1.5);
    for(const zz of [3.5,4.7])block(p,P.ink,xf-.06,yy-.09,zz,.12,.14,.035);}
  for(let i=0;i<4;i++){const jar=group(p,xf-.15,1.90+i%2*.02,3.58+i*.26);jar.userData.pegavel={material:"vidro",quebravel:true};drum(jar,[P.lilac,P.paper,P.coralShade][i%3],0,0,0,.07,.20+i%2*.04);drum(jar,P.ink,0,.12+i%2*.02,0,.075,.03);}
  mug(p,xf-.15,2.38,3.62,.9);mug(p,xf-.15,2.38,3.90,.9);mug(p,xf-.15,2.38,4.18,.9);
  plant(p,xf-.16,2.49,4.55,6,.7);
}
function entranceDecor(p,vidroJanela){
  const z1=ROOM.z1;
  const {x0,x1,y0:wy0,y1:wy1}=JANELA_ENTRADA,wx=(x0+x1)/2,ww=x1-x0;
  const win=mesh(p,plane,vidroJanela,wx,(wy0+wy1)/2,z1-.035,ww,wy1-wy0,1);win.rotation.y=Math.PI;
  for(const xx of [wx-ww/2,wx+ww/2])block(p,P.deep,xx,(wy0+wy1)/2,z1-.07,.12,wy1-wy0+.12,.15);
  for(const xx of [-1.47,.38])block(p,P.deep,xx,(wy0+wy1)/2,z1-.07,.07,wy1-wy0,.13);
  block(p,P.deep,wx,wy1,z1-.07,ww+.12,.10,.15);block(p,P.deep,wx,2.06,z1-.07,ww,.06,.13);
  block(p,P.wine,wx,wy0-.03,z1-.13,ww+.3,.08,.30);block(p,P.plum,wx,wy0-.10,z1-.06,ww+.2,.08,.14);
  // Glass entrance door.
  const dx=(PORTA_ENTRADA.x0+PORTA_ENTRADA.x1)/2,dw=PORTA_ENTRADA.x1-PORTA_ENTRADA.x0,dh=PORTA_ENTRADA.y1;
  block(p,P.deep,dx-dw/2-.06,(dh+.1)/2,z1-.06,.12,dh+.1,.16);block(p,P.deep,dx+dw/2+.06,(dh+.1)/2,z1-.06,.12,dh+.1,.16);
  block(p,P.deep,dx,dh+.08,z1-.06,dw+.24,.14,.16);
  for(const s of [-1,1])block(p,P.plum,dx+s*(dw/2-.07),dh/2,z1-.04,.14,dh,.06);
  block(p,P.plum,dx,.26,z1-.04,dw-.28,.52,.06);block(p,P.plum,dx,dh-.06,z1-.04,dw-.28,.12,.06);block(p,P.plum,dx,1.12,z1-.04,dw-.28,.08,.06);
  const vidroPorta=mesh(p,plane,vidroJanela,dx,1.49,z1-.022,dw-.28,1.9,1);
  vidroPorta.rotation.y=Math.PI;
  for(const yy of [.95,1.45])block(p,P.gold,dx-dw/2+.24,yy,z1-.09,.03,.03,.06);
  rod(p,P.gold,[dx-dw/2+.24,.93,z1-.12],[dx-dw/2+.24,1.47,z1-.12],.018);
  const open=face(p,pageTexture("Aberto","ENTRE, O CAFÉ ESTÁ PASSANDO",P.coral,P.cream),dx,1.95,z1-.08,.6,.2);open.rotation.y=Math.PI;
  block(p,P.wine,dx,.008,z1-.42,1.2,.016,.6);
  arandelas(p,z1,{block,drum});
  // Painéis recuados sob o vidro, fora da passagem e do vão da porta.
  for(const [a,b,h] of [[-5.94,x0,1.27],[x0,x1,.54],[x1,3.43,1.27],[4.97,6,1.27]]){
    const centro=(a+b)*.5;
    block(p,P.plum,centro,h*.5,z1-.022,b-a,h,.046);
    block(p,P.wine,centro,h,z1-.05,b-a,.05,.08);
    const paineis=Math.ceil((b-a)/.49);
    for(let j=1;j<paineis;j++)block(p,P.deep,a+(b-a)*j/paineis,h*.5,z1-.054,.017,h-.025,.018);
  }
}
function* montarSalao(scene) {
  palettes.clear();
  const p=group(scene),roomWidth=12.2,vidroJanela=vidroDoCafe();
  pisoDoCafe(p,ROOM,MESAS,CADEIRAS);
  yield;
  roomShell(p);
  block(p,P.plum,0,.64,-4.56,roomWidth,1.28,.11);block(p,P.lilac,0,1.28,-4.48,roomWidth,.055,.065);
  // O reboco atrás do balcão fecha a parede. Só a face interna precisa de
  // azulejos. A grade recebe as sombras do letreiro e da prateleira.
  mesh(p,new T.PlaneGeometry(5.68,2.13,26,10),"#b9979e",3.1,2.40,-4.49).userData.azulejo=true;
  for(let i=0;i<13;i++)block(p,"#d5b5ac",.28+i*.45,2.37,-4.482,.011,1.99,.006);
  for(let i=0;i<4;i++)block(p,"#d5b5ac",3.1,1.52+i*.44,-4.477,5.68,.010,.006);
  const janela=JANELA_FUNDO;
  mesh(p,plane,vidroJanela,(janela.x0+janela.x1)/2,(janela.y0+janela.y1)/2,-4.52,janela.x1-janela.x0,janela.y1-janela.y0);
  quadra(p,-4.83,-1);
  yield;
  for(let i=0;i<4;i++)block(p,P.plum,-5.88+i*1.98,2.41,-4.40,.088,2.86,.16);
  for(const yy of [1.10,3.75])block(p,P.deep,-2.88,yy,-4.36,6.13,.09,.21);
  block(p,P.wine,-2.88,1.16,-4.20,6.05,.105,.39);
  let x=-5.89;for(let i=0;i<18;i++,x+=.34){
    const c=i%2?P.pale:P.coral;const awning=block(p,c,x+.17,3.55,-4.00,.341,.052,.87);awning.rotation.x=.22;
    const tooth=cut(p,c,[[0,0],[.34,0],[.34,-.17],[.28,-.22],[.18,-.254],[.09,-.23],[0,-.16]],0,.028);
    tooth.position.set(x,3.48,-3.56);
  }
  block(p,P.ink,-2.83,3.81,-4.47,6.2,.055,.13);
  block(p,P.deep,-3.20,.124,-3.96,4.31,.25,.47);
  block(p,P.plum,-3.20,.40,-3.93,4.46,.31,.54);block(p,P.coralShade,-3.20,.57,-3.90,4.50,.14,.62);
  block(p,P.wine,-3.20,.85,-4.12,4.50,.46,.13);for(let i=0;i<15;i++)block(p,P.coralShade,-5.3+i*.30,.86,-4.041,.015,.42,.012);
  yield;
  bakery(p);
  // Uma única luz curta sem sombras para a pessoa no recuo do balcão.
  const luzAtendimento=new T.PointLight("#ffdfb9",1.45,1.74,2);
  luzAtendimento.name="Luz de atendimento";
  luzAtendimento.position.set(3.87,2.19,-3.21);
  p.add(luzAtendimento);
  yield;
  const sign=pageTexture("Café da Estação","PADARIA  •  SÃO PAULO",P.plum,P.cream);
  block(p,P.deep,2.20,3.0,-4.36,2.92,1.02,.12);face(p,sign,2.20,3.0,-4.29,2.83,.94);
  poster(p,.34,2.68,-4.39);poster(p,4.51,2.72,-4.39);
  block(p,P.deep,2.75,2.06,-4.18,1.71,.067,.32);
  for(let i=0;i<5;i++){
    const h=.22+i%2*.043;
    const jar=group(p,2.13+i*.29,2.094+h/2,-4.16);
    jar.userData.pegavel={material:"vidro",quebravel:true};
    drum(jar,[P.coralShade,"#a98780",P.paper][i%3],0,0,0,.089,h);
    drum(jar,P.ink,0,h/2+.009,0,.094,.023);
    block(jar,P.paper,0,-.019,.088,.093,.063,.003);
  }
  for(const [x,y,z,s] of [[.16,3.85,-4.04,1.15],[5.16,2.24,-4.10,.87]]){
    const apoio=y-.145*s,frente=z+.18*s;
    block(p,P.deep,x,apoio-.02,(frente-4.54)/2,.46*s,.04,frente+4.54);
    for(const lado of [-1,1]){
      const bx=x+lado*.15*s;
      rod(p,P.wine,[bx,apoio-.24,-4.49],[bx,apoio-.04,frente-.08],.014);
    }
    plant(p,x,y,z,8,s);
  }
  const mesas=MESAS.map(dados=>cafeTable(p,...dados));
  for(const dados of CADEIRAS)stool(p,...dados);
  yield;
  povoarSalao(p);
  yield;
  for(const xx of PENDENTES){
    rod(p,P.ink,[xx,4.72,-1.63],[xx,3.36,-1.63],.016);
    mesh(p,new T.LatheGeometry([new T.Vector2(.045,0),new T.Vector2(.085,-.035),new T.Vector2(.14,-.07),new T.Vector2(.31,-.166),new T.Vector2(.36,-.204),new T.Vector2(.35,-.216)],24),P.plum,xx,3.36,-1.63);
    drum(p,P.deep,xx,3.36,-1.63,.061,.08);
  }
  pendentes(p);
  const signSide=face(p,pageTexture("FEITO AQUI","CAFÉ • PÃO • BOLO",P.coralShade,P.cream),-5.91,2.27,-1.95,1.60,.83);signSide.rotation.y=Math.PI/2;
  // Style persists when turning to look towards the entrance.
  rightWallDecor(p);
  yield;
  entranceDecor(p,vidroJanela);
  quadra(p,6.65,1);
  mergeStill(scene);
  cafePassado(scene,mesas);
  // Kept outside the static batch: the chair travels during the recorded scrape.
  instalarCadeira(scene,-.70);
}

export function buildShop(scene) {
  const etapas=montarSalao(scene);
  while(!etapas.next().done){ /* A entrada desktop monta a sala de uma vez. */ }
}
export async function prepararSalaoEntreQuadros(aposQuadro){
  const scene=new T.Scene(), etapas=montarSalao(scene);
  let terminou=false;
  while(!terminou)terminou=await aposQuadro(()=>etapas.next().done);
  return scene;
}

const cadeiras = new WeakMap();
function instalarCadeira(scene,focusZ) {
  const chair=criarCadeira();
  chair.position.z=focusZ;
  chair.rotation.y=Math.PI;
  sombraDaCadeira(chair);
  scene.add(chair); cadeiras.set(scene,chair);
  return chair;
}

// Usada pela versão VR (testemunha.js), que troca o casaco pela maleta.
export function cadeiraDoSalao(scene,focusZ=-.70){return cadeiras.get(scene)||instalarCadeira(scene,focusZ);}
export function buildWitness(scene,focusZ=-.70) {
  const rig=criarPersonagemAnimado(globalThis.PersonagemCafe,{altura:1.73});
  const actor=rig.root, chair=cadeiras.get(scene)||instalarCadeira(scene,focusZ);
  actor.name="Rapaz da mesa";
  const coat=criarCasaco(), receipt=criarComprovante();
  receipt.position.set(.122,-.153,.134);
  receipt.rotation.z=.15;
  receipt.scale.setScalar(.80);
  receipt.visible=false;
  coat.add(receipt);scene.add(actor,coat);
  const palm=new T.Vector3(), chairCoat=new T.Vector3(), carried=new T.Vector3();
  const clothPosition=new T.Vector3(), clothScale=new T.Vector3(), grip=new T.Vector3();
  const heldScale=new T.Vector3(.62,.83,.26), hungScale=new T.Vector3(.95,.88,.32);
  const foldedScale=new T.Vector3(.50,.70,.24);
  const qHang=new T.Quaternion().setFromEuler(new T.Euler(-.065,0,0));
  const qCarry=new T.Quaternion(),clothRotation=new T.Quaternion();
  let lastTime=NaN, motion;
  function placeActor(time) {
    if(time===lastTime)return;
    motion=rig.posarInvestigacao(time);
    actor.position.set(motion.x,0,focusZ+motion.z);
    actor.rotation.y=motion.yaw;
    chair.position.z=focusZ+motion.chair;
    chairCoat.set(0,.958,chair.position.z+.399);
    const slip=T.MathUtils.smoothstep(time,1.40,1.97);
    const release=T.MathUtils.smoothstep(time,1.97,2.46);
    const grab=T.MathUtils.smoothstep(time,.88,1.38)*(1-release);
    // The cloth first slides along the outside of the rail, then folds around its
    // left tip. A straight interpolation from rail to hand cuts through the wood.
    clothPosition.copy(chairCoat);
    clothPosition.x-=.55*slip;
    clothPosition.y+=.075*slip;
    clothScale.copy(hungScale).lerp(foldedScale,slip).lerp(heldScale,release);
    qCarry.setFromEuler(new T.Euler(.035,-.28+.20*Math.sin(motion.yaw),-.13));
    clothRotation.copy(qHang).slerp(qCarry,release);
    if(grab>0) {
      grip.set(-.425*(1-slip)-.07*slip,.190,.04).multiply(clothScale).applyQuaternion(clothRotation).add(clothPosition);
      rig.segurar("esquerda",scene.localToWorld(grip),grab);
    }
    rig.pontoMao("esquerda",palm);
    scene.worldToLocal(palm);
    carried.set(palm.x-.026,palm.y-.210,palm.z+.036);
    // Keep the folded garment outside the rail until its trailing sleeve clears it.
    carried.x=Math.min(carried.x,-.525*(1-T.MathUtils.smoothstep(time,2.35,2.7)));
    clothPosition.lerp(carried,release);
    lastTime=time;
  }
  function coatTransform(time,original) {
    placeActor(time);
    coat.position.copy(original?chairCoat:clothPosition);
    coat.scale.copy(original?hungScale:clothScale);
    coat.quaternion.copy(original?qHang:clothRotation);
  }
  function pose(time,original=false,corrected=false) {
    coatTransform(time,original||corrected);
    receipt.visible=corrected;
  }
  function getBand(time) {
    const p=coat.position.clone(),q=coat.quaternion.clone(),s=coat.scale.clone();
    const previousTime=lastTime;
    coatTransform(time,false);
    const band=coat.localToWorld(new T.Vector3(0,.075,.15));
    if(Number.isFinite(previousTime))placeActor(previousTime);
    coat.position.copy(p); coat.quaternion.copy(q); coat.scale.copy(s);
    return band;
  }
  pose(0);
  return {actor,chair,coat,receipt,pose,getBand,ready:rig.ready};
}
