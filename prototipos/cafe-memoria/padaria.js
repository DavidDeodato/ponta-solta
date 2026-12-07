import * as T from "../../demo/assets/three.module.min.js";
import {criarCadeira, criarCasaco, criarComprovante} from "./pecas-cafe.js";
import {criarPersonagemAnimado} from "./personagens-animados.js";
import {povoarSalao} from "./salao-cafe.js";
import {criarXicaraPires} from "./mesa-v2.js";

const P={ink:"#211b30",deep:"#33243f",plum:"#4a3457",wine:"#784658",violet:"#7659be",lilac:"#bda8ea",pale:"#e3d5ef",cream:"#ffe3aa",paper:"#f1dec9",coral:"#ff604a",coralShade:"#b6484e",wood:"#a6544e",gold:"#ffcf35",skin:"#bc7259",skinLight:"#e5a37f"};
const palettes=new Map(),box=new T.BoxGeometry(),unitCylinder=new T.CylinderGeometry(1,1,1,24),plane=new T.PlaneGeometry();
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
function rod(p,c,a,b,r){const av=new T.Vector3(...a),bv=new T.Vector3(...b),dir=bv.clone().sub(av);const m=drum(p,c,0,0,0,r,dir.length());m.position.copy(av.add(bv).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return m;}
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
function tiles(){return canvasTex(256,256,(g,w,h)=>{
  g.fillStyle="#d9c0b8";g.fillRect(0,0,w,h);
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
    const x=i*128,y=j*128;g.fillStyle=(i+j)%2?"#e7cbb3":"#b39eaf";g.fillRect(x+2,y+2,124,124);
    if((i+j)%2===0){poly(g,[[x+64,y+3],[x+124,y+64],[x+64,y+125],[x+4,y+64]],"#a591a4");poly(g,[[x+64,y+46],[x+81,y+64],[x+64,y+82],[x+47,y+64]],"#cfb6aa");}
    else for(const [dx,dy] of [[0,0],[128,0],[0,128],[128,128]]){const ax=x+dx,ay=y+dy;poly(g,[[ax,ay],[ax+(dx?-18:18),ay],[ax,ay+(dy?-18:18)]],"#a9879b");}
  }
  grain(g,w,h,3900,.19);
},[10,10]);}
function street(){return canvasTex(1536,512,(g,w,h)=>{
  const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,"#a596ce");sky.addColorStop(1,"#f4c9b1");g.fillStyle=sky;g.fillRect(0,0,w,h);
  g.fillStyle="#f9ddc1";g.beginPath();g.arc(290,74,36,0,Math.PI*2);g.fill();
  for(let i=0;i<15;i++){const x=i*117-35,top=58+random()*150,ww=56+random()*86;
    g.fillStyle=i%3?"#b3a0c1":"#9e8aaa";g.fillRect(x,top,ww,380-top);
    g.fillStyle="#cbbcd2";g.fillRect(x+ww*.72,top,ww*.28,380-top);
    for(let row=0;row<10;row++)for(let col=0;col<3;col++){g.fillStyle=(row+col)%4?"#938298":"#e9cabb";g.fillRect(x+10+col*13,top+12+row*12,6,5);}
    if(i%3===0){g.fillStyle="#8c778f";g.fillRect(x+ww*.4,top-15,ww*.25,15);g.fillRect(x+ww*.45,top-31,2,18);}
  }
  let x=-20;let i=0;while(x<w){const ww=120+random()*90,top=220+random()*32;
    g.fillStyle=["#bf8898","#d9a498","#ae92aa","#c7a8a8"][i%4];g.fillRect(x,top,ww,195);
    g.fillStyle="#705f83";g.fillRect(x,top,ww,7);g.fillRect(x-5,top+10,ww+10,4);g.fillRect(x+6,top+78,ww-12,5);
    for(let j=0;j<3;j++){const xx=x+16+j*(ww-28)/3;arch(g,xx,top+20,23,43,10,"#6f607f");g.fillStyle="#c3b6c9";g.fillRect(xx+10,top+21,2,40);}
    g.fillStyle="#6e5e7d";g.fillRect(x+12,top+94,ww-24,55);g.fillStyle="#9b748c";g.fillRect(x+16,top+99,ww-32,7);
    x+=ww+5;i++;
  }
  g.fillStyle="#a093aa";g.fillRect(0,414,w,100);poly(g,[[0,440],[w,399],[w,433],[0,495]],"#d8bbb2");
  for(const cx of [90,880,1420]){
    poly(g,[[cx-7,424],[cx+4,424],[cx+4,343],[cx+23,310],[cx+13,306],[cx-2,333],[cx-20,311],[cx-23,321],[cx-7,347]],"#53495e");
    for(let a=0;a<21;a++){const dx=(random()-.5)*102,dy=(random()-.5)*50;g.fillStyle=["#837790","#ac90a7","#b3a3b3","#6d677a"][a%4];g.beginPath();g.arc(cx+dx,300+dy,14+random()*14,0,Math.PI*2);g.fill();}
  }
  for(const xx of [190,950]){g.fillStyle="#5b516b";g.fillRect(xx,103,5,309);g.fillRect(xx-16,139,38,3);}
  g.lineWidth=2;g.strokeStyle="#675875";for(let k=0;k<3;k++){g.beginPath();g.moveTo(-10,102+k*8);g.quadraticCurveTo(440,188+k*9,950,126+k*8);g.quadraticCurveTo(1260,168+k*10,1540,135+k*6);g.stroke();}
  grain(g,w,h,38000,.11);
});}
function poster(p,x,y,z){
  const t=canvasTex(288,390,(g,w,h)=>{g.fillStyle="#efcbb2";g.fillRect(0,0,w,h);g.fillStyle="#4a3557";g.fillRect(18,18,252,354);
    g.fillStyle="#ef7b68";g.beginPath();g.arc(148,180,96,0,Math.PI*2);g.fill();
    poly(g,[[60,210],[86,288],[198,288],[223,210]],"#e5d2d1");g.strokeStyle="#e5d2d1";g.lineWidth=14;g.beginPath();g.arc(209,229,29,-1.8,1.6);g.stroke();
    g.fillStyle="#fbdfc3";g.textAlign="center";g.font="bold 32px Georgia";g.fillText("COADO",144,68);g.font="15px Consolas";g.fillText("DA CASA",144,331);grain(g,w,h,8000,.18);});
  face(p,t,x,y,z,.60,.84);
}
function shadow(p,x,z,w,d){const m=drum(p,"#998593",x,.004,z,w,.002,d);m.rotation.y=.07;}
function stool(p,x,z,angle=0){
  const g=group(p,x,0,z);g.rotation.y=angle;
  for(const side of [-1,1])for(const end of [-1,1])rod(g,P.ink,[side*.30,.025,end*.28],[side*.22,.53,end*.20],.032);
  const seat=block(g,P.wood,0,.515,0,.59,.067,.48);block(g,P.coralShade,0,.56,-.002,.57,.044,.47);
  for(const s of [-1,1]){rod(g,P.plum,[s*.245,.49,-.20],[s*.245,1.14,-.29],.031);rod(g,P.ink,[s*.26,.21,.245],[s*.253,.22,-.235],.018);}
  const back=cut(g,P.wood,[[-.29,.99],[-.27,1.17],[-.24,1.20],[.24,1.20],[.275,1.17],[.29,.99],[.26,.97],[-.25,.97]],-.30,.055,.014);
  block(g,"#d18973",0,1.15,-.242,.49,.022,.012);
  shadow(p,x,z,.55,.40);return g;
}
function croissant(p,x,y,z,s=1,rot=0){
  const g=group(p,x,y,z);g.scale.setScalar(s);g.rotation.y=rot;
  const pts=[[-.18,0,-.03],[-.12,.03,.035],[-.052,.055,.075],[.024,.06,.09],[.102,.035,.058],[.175,.006,-.007]];
  pts.forEach(([xx,yy,zz],i)=>{const r=1-Math.abs(i-2.45)/5;const flake=lump(g,i%2?"#cc8065":"#e6a179",xx,yy,zz,.082*r,.085*r,.115*r);flake.rotation.z=(i-2.5)*.17;});
}
function mug(p,x,y,z,s=1){
  const g=group(p,x,y,z);g.scale.setScalar(s);
  drum(g,P.pale,0,.012,0,.132,.019);drum(g,P.cream,0,.082,0,.09,.115);drum(g,P.wine,0,.142,0,.077,.003);
  const hoop=mesh(g,new T.TorusGeometry(.044,.012,5,12),P.cream,.091,.087,0);hoop.rotation.y=.20;
  drum(g,"#c58c71",-.009,.144,.002,.047,.002);
}
function cafeTable(p,x,z,angle=0){
  const g=group(p,x,0,z);g.rotation.y=angle;shadow(p,x,z,.83,.57);
  drum(g,P.ink,0,.055,0,.33,.07);drum(g,P.plum,0,.42,0,.075,.76);
  drum(g,P.ink,0,.795,0,.61,.081);drum(g,P.coralShade,0,.84,0,.61,.055);drum(g,"#d59485",0,.872,0,.58,.012);
  const xicara=criarXicaraPires();xicara.position.set(-.18,.879,.08);g.add(xicara);
  block(g,P.paper,.21,1.02,-.10,.105,.22,.036).rotation.z=-.14;
  block(g,P.deep,.21,.906,-.1,.15,.04,.087);
}
function bakery(p){
  block(p,P.plum,2.37,.58,-3.45,4.5,1.15,1.15);block(p,P.ink,2.37,1.15,-3.45,4.6,.07,1.21);
  for(let i=0;i<32;i++)block(p,i%3?P.violet:P.plum,.16+i*.14,.56,-2.85,.055,.96,.031);
  block(p,P.pale,2.34,1.20,-3.49,4.63,.07,1.24);
  // A folded, sloped glass case with two trays of scored loaves.
  const x=.94,z=-3.52,w=1.65;block(p,P.deep,x,1.30,z,w,.13,.78);
  for(const side of [-1,1]){
    const xx=x+side*w*.5;rod(p,P.plum,[xx,1.34,z+.38],[xx,1.89,z+.22],.026);
    rod(p,P.plum,[xx,1.89,z+.22],[xx,1.89,z-.31],.026);
    rod(p,P.plum,[xx,1.34,z-.31],[xx,1.89,z-.31],.026);
  }
  for(const zz of [z+.22,z-.31])rod(p,P.plum,[x-w*.5,1.89,zz],[x+w*.5,1.89,zz],.022);
  block(p,P.coralShade,x,1.35,z,w-.10,.037,.61);block(p,P.lilac,x,1.61,z-.05,w-.10,.028,.49);
  const glass=new T.MeshBasicMaterial({color:0xc9ade5,transparent:true,opacity:.14,side:T.DoubleSide,depthWrite:false});
  const front=mesh(p,plane,glass,x,1.61,z+.30,w,.55,1);front.rotation.x=-.28;
  const glint=rod(p,P.pale,[x-.51,1.80,z+.262],[x-.23,1.40,z+.37],.006);
  for(let i=0;i<4;i++)for(let j=0;j<2;j++)croissant(p,x-.57+i*.37,1.405+j*.26,z+.14-j*.09,.81,(i%2?1:-1)*.27);
  for(let i=0;i<3;i++){const label=block(p,P.paper,x-.53+i*.48,1.335,z+.405,.15,.068,.008);label.rotation.z=(i-1)*.02;}
  const machine=group(p,2.69,1.23,-3.51);
  cut(machine,P.coralShade,[[-.47,.09],[-.47,.47],[-.37,.69],[.34,.69],[.46,.52],[.46,.41],[-.25,.41],[-.25,.10],[.44,.10],[.44,.045],[-.4,.045]],-.20,.35,.013);
  block(machine,P.coral,0,.56,.205,.86,.19,.07);block(machine,P.ink,-.03,.43,.18,.77,.074,.14);
  for(const i of [-1,1]){drum(machine,P.lilac,i*.21,.35,.18,.083,.13);rod(machine,P.ink,[i*.21,.31,.21],[i*.21+.10,.29,.37],.024);mug(machine,i*.21+.012,.12,.20,.63);}
  const gauge=drum(machine,P.paper,0,.56,.25,.047,.01);gauge.rotation.x=Math.PI/2;
  for(let i=0;i<4;i++){mug(machine,-.29+i*.19,.68,-.04,.60);}
  drum(p,P.deep,3.62,1.40,-3.42,.18,.34);drum(p,P.lilac,3.62,1.67,-3.42,.13,.21);drum(p,P.ink,3.62,1.79,-3.42,.15,.025);
  for(let i=0;i<3;i++){drum(p,P.lilac,4.00,1.26+i*.075,-3.40,.12,.03);}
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
  scene.updateMatrixWorld(true);const batches=new Map(),remove=[];
  scene.traverse(m=>{if(!m.isMesh||m.isSkinnedMesh||m.material?.transparent)return;const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry;
    const pos=g.getAttribute("position"),norm=g.getAttribute("normal"),uv=g.getAttribute("uv");
    if(!pos||!norm||!uv)return;
    const items=batches.get(m.material)||{p:[],n:[],u:[]};batches.set(m.material,items);
    const normalMatrix=new T.Matrix3().getNormalMatrix(m.matrixWorld),v=new T.Vector3();
    for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld);items.p.push(v.x,v.y,v.z);v.fromBufferAttribute(norm,i).applyMatrix3(normalMatrix).normalize();items.n.push(v.x,v.y,v.z);items.u.push(uv.getX(i),uv.getY(i));}
    remove.push(m);if(g!==m.geometry)g.dispose();
  });
  for(const m of remove)m.removeFromParent();
  for(const [material,data] of batches){const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(data.p,3));g.setAttribute("normal",new T.Float32BufferAttribute(data.n,3));g.setAttribute("uv",new T.Float32BufferAttribute(data.u,2));g.computeBoundingSphere();scene.add(new T.Mesh(g,material));}
}
export function buildShop(scene) {
  const p=group(scene),roomWidth=12.2;
  const floor=mesh(p,plane,new T.MeshLambertMaterial({map:tiles()}),0,-.008,0,16,16,1);floor.rotation.x=-Math.PI*.5;
  block(p,"#c1abc4",0,2.24,-4.74,roomWidth,4.5,.16);block(p,"#b9a2be",-6.03,2.24,.3,.17,4.5,10);
  block(p,P.plum,0,.64,-4.56,roomWidth,1.28,.11);block(p,P.lilac,0,1.28,-4.48,roomWidth,.055,.065);
  block(p,"#b99caa",3.1,2.40,-4.55,5.68,2.13,.12);
  for(let i=0;i<13;i++)block(p,"#c8aeb8",.28+i*.45,2.37,-4.474,.018,1.99,.009);
  for(let i=0;i<4;i++)block(p,"#c8aeb8",3.1,1.52+i*.44,-4.467,5.68,.018,.01);
  face(p,street(),-2.87,2.37,-4.435,6.02,2.72);
  for(let i=0;i<4;i++)block(p,P.plum,-5.88+i*1.98,2.41,-4.37,.088,2.86,.10);
  for(const yy of [1.10,3.75])block(p,P.deep,-2.88,yy,-4.33,6.13,.09,.15);
  block(p,P.wine,-2.88,1.16,-4.20,6.05,.105,.39);
  let x=-5.89;for(let i=0;i<18;i++,x+=.34){
    const c=i%2?P.pale:P.coral;const awning=block(p,c,x+.17,3.55,-4.00,.341,.052,.87);awning.rotation.x=.22;
    const tooth=cut(p,c,[[0,0],[.34,0],[.34,-.17],[.28,-.22],[.18,-.254],[.09,-.23],[0,-.16]],0,.028);
    tooth.position.set(x,3.48,-3.56);
  }
  block(p,P.ink,-2.83,3.81,-4.47,6.2,.055,.13);
  for(let i=0;i<11;i++){const xx=-5+i*.50,gg=group(p,xx,.001,-3);gg.rotation.x=-Math.PI/2;
    cut(gg,i%2?"#d7bdaf":"#cbb5ae",[[0,0],[.19,0],[1.11,-1.72],[.90,-1.72]],0,.0005);}
  block(p,P.plum,-3.20,.40,-3.93,4.46,.31,.54);block(p,P.coralShade,-3.20,.57,-3.90,4.50,.14,.62);
  block(p,P.wine,-3.20,.85,-4.12,4.50,.46,.13);for(let i=0;i<15;i++)block(p,P.coralShade,-5.3+i*.30,.86,-4.041,.015,.42,.012);
  bakery(p);
  const sign=pageTexture("Café da Estação","PADARIA  •  SÃO PAULO",P.plum,P.cream);
  block(p,P.deep,2.20,3.0,-4.36,2.92,1.02,.12);face(p,sign,2.20,3.0,-4.29,2.83,.94);
  poster(p,.34,2.68,-4.39);poster(p,4.51,2.72,-4.39);
  block(p,P.deep,3.12,2.06,-4.18,2.21,.067,.32);
  for(let i=0;i<6;i++){drum(p,[P.coralShade,P.lilac,P.paper][i%3],2.27+i*.29,2.23,-4.16,.095,.26+i%2*.05);drum(p,P.ink,2.27+i*.29,2.37+i%2*.025,-4.16,.102,.038);}
  plant(p,.16,3.85,-4.04,8,1.15);plant(p,5.16,2.24,-4.10,8,.87);
  cafeTable(p,-3.48,-2.64);cafeTable(p,-1.63,-2.76);stool(p,-3.5,-1.84,Math.PI);stool(p,-1.62,-1.85,Math.PI);
  cafeTable(p,-3.57,.40,.5);stool(p,-4.28,.50,-1.45);stool(p,-3.46,1.25,Math.PI);
  cafeTable(p,3.9,-.72);stool(p,3.34,.05,Math.PI*.83);stool(p,4.54,-.49,1.6);
  cafeTable(p,.075,-1.70);
  povoarSalao(p);
  for(const xx of [-3.73,-.72,3.65]){
    rod(p,P.ink,[xx,4.72,-1.63],[xx,3.36,-1.63],.016);
    const lampshade=mesh(p,new T.LatheGeometry([new T.Vector2(.045,0),new T.Vector2(.085,-.035),new T.Vector2(.14,-.07),new T.Vector2(.31,-.166),new T.Vector2(.36,-.204),new T.Vector2(.35,-.216)],20),P.plum,xx,3.36,-1.63);
    drum(p,P.cream,xx,3.145,-1.63,.346,.015);
  }
  const signSide=face(p,pageTexture("FEITO AQUI","CAFÉ • PÃO • BOLO",P.coralShade,P.cream),-5.91,2.27,-1.95,1.60,.83);signSide.rotation.y=Math.PI/2;
  // Style persists when turning to look towards the entrance.
  block(p,P.plum,6.08,2.18,.12,.13,4.38,9.81);block(p,"#bdacc8",0,2.12,6.56,12.25,4.40,.17);
  const back=face(p,street(),-.55,2.03,6.44,5.50,2.76);back.rotation.y=Math.PI;
  for(let i=0;i<4;i++)block(p,P.deep,-3.32+i*1.85,2.07,6.32,.075,2.82,.09);
  for(let i=0;i<3;i++)block(p,P.deep,-.51,.72+i*1.34,6.33,5.68,.064,.09);
  mergeStill(scene);
  // Kept outside the static batch: the chair travels during the recorded scrape.
  instalarCadeira(scene,-.70);
}

const cadeiras = new WeakMap();
function instalarCadeira(scene,focusZ) {
  const chair=criarCadeira();
  chair.position.z=focusZ;
  chair.rotation.y=Math.PI;
  const sombra=group(chair);
  shadow(sombra,0,0,.47,.34);
  scene.add(chair); cadeiras.set(scene,chair);
  return chair;
}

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