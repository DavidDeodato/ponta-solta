import * as T from "../../demo/assets/three.module.min.js";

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
  mug(g,-.18,.88,.08,.9);block(g,P.paper,.21,1.02,-.10,.105,.22,.036).rotation.z=-.14;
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
  scene.traverse(m=>{if(!m.isMesh||m.material?.transparent)return;const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry;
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
  stool(p,0,-.70,Math.PI);cafeTable(p,.075,-1.70);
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
}

export function buildWitness(scene,focusZ){
  const actor=group(scene,0,0,focusZ),body=group(actor),head=group(body,0,.72,0);
  // The folded volumes have a broad back silhouette and a readable three-quarter profile.
  const coat=group(scene),garment=[[-.36,.125],[-.31,.296],[-.14,.34],[.10,.35],[.31,.27],[.37,.12],[.315,-.25],[.24,-.35],[-.24,-.37],[-.34,-.24]];
  cut(coat,P.ink,garment,-.14,.25,.018);
  cut(coat,"#45354e",[[-.335,.14],[-.293,.28],[-.111,.32],[.05,.22],[.028,-.245],[-.21,-.36],[-.28,-.23]],.116,.012);
  cut(coat,"#392940",[[.066,.22],[.143,.315],[.298,.24],[.339,.12],[.29,-.24],[.246,-.314],[.05,-.246]],.116,.012);
  cut(coat,"#614960",[[-.30,.277],[-.14,.343],[.078,.346],[.165,.31],[.075,.221],[-.03,.237],[-.129,.284]],.132,.008);
  cut(coat,"#806279",[[-.28,.28],[-.15,.322],[-.051,.303],[-.167,.295]],.145,.008);
  const band=cut(coat,P.gold,[[-.341,.111],[-.18,.117],[.078,.119],[.327,.103],[.324,.027],[.079,.046],[-.178,.044],[-.335,.036]],.139,.009);
  cut(coat,"#9c713e",[[.124,.114],[.143,.114],[.141,.044],[.124,.046]],.151,.003);
  cut(coat,P.deep,[[-.18,-.07],[-.09,-.092],[-.238,-.21],[-.21,-.13]],.141,.004);
  cut(coat,"#795c70",[[-.245,-.19],[-.19,-.13],[-.105,-.087],[-.218,-.166]],.147,.003);
  cut(coat,P.deep,[[.114,-.13],[.25,-.06],[.288,-.097],[.145,-.176]],.141,.004);
  cut(body,"#725d78",[[-.22,.03],[-.28,.44],[-.21,.61],[-.08,.67],[.11,.67],[.256,.60],[.28,.45],[.23,.02]],-.16,.30,.018);
  cut(body,P.deep,[[-.205,.024],[-.22,.084],[.23,.075],[.231,.004]],.152,.012);
  cut(body,P.skin,[[-.088,.59],[-.083,.809],[.08,.84],[.097,.634],[.045,.59]],-.072,.12,.008);
  cut(body,P.plum,[[-.165,.655],[-.08,.70],[.055,.653],[.123,.708],[.218,.648],[.113,.566],[-.044,.572]],.10,.035);
  const arms=[],forearms=[];
  for(const side of [-1,1]){
    const arm=group(body,side*.245,.56,-.01);arms.push(arm);
    const s=group(arm);s.scale.x=side;
    cut(s,"#4b3a56",[[-.06,.026],[.07,.025],[.136,-.042],[.156,-.239],[.087,-.308],[-.018,-.245],[-.07,-.12]],-.10,.19,.008);
    cut(s,"#6a506c",[[.074,.006],[.133,-.053],[.151,-.21],[.106,-.153]],.096,.007);
    cut(s,P.deep,[[-.019,-.224],[.09,-.288],[.157,-.243],[.163,-.28],[.10,-.33],[-.012,-.275]],.10,.012);
    const lower=group(s,.10,-.282,.01);forearms.push(lower);
    cut(lower,"#4e3b55",[[-.067,.012],[.057,.021],[.068,-.13],[.049,-.259],[-.048,-.254],[-.066,-.11]],-.065,.12,.008);
    cut(lower,P.deep,[[-.047,-.231],[.052,-.241],[.045,-.278],[-.046,-.272]],.058,.01);
    cut(lower,P.skinLight,[[-.036,-.270],[.045,-.274],[.065,-.298],[.065,-.335],[.042,-.362],[.004,-.38],[-.031,-.356],[-.048,-.315]],-.015,.084,.006);
    cut(lower,P.skin,[[-.019,-.321],[.033,-.347],[.062,-.329],[.041,-.357],[.003,-.369]],.073,.003);
  }
  cut(head,P.skin,[[-.112,.006],[-.146,.103],[-.132,.255],[-.058,.31],[.087,.31],[.17,.248],[.176,.184],[.228,.121],[.183,.113],[.182,.060],[.111,.012],[.058,-.012]],-.106,.18,.01);
  cut(head,P.skinLight,[[.033,.262],[.116,.251],[.16,.217],[.155,.183],[.209,.128],[.16,.113],[.165,.078],[.096,.048],[.039,.094]],.081,.008);
  cut(head,"#8b4e52",[[.127,.075],[.178,.079],[.171,.066],[.139,.061]],.093,.004);
  cut(head,P.ink,[[.091,.194],[.151,.197],[.158,.183],[.111,.181]],.10,.005);
  cut(head,P.deep,[[-.16,.24],[-.13,.324],[.03,.35],[.13,.306],[.174,.26],[.133,.245],[.150,.223],[.087,.238],[.052,.19],[.012,.207],[-.004,.153],[-.032,.183],[-.047,.117],[-.091,.101],[-.107,.055],[-.140,.084],[-.191,.065],[-.173,.133],[-.213,.143],[-.159,.179],[-.192,.196]],.084,.022);
  cut(head,P.skinLight,[[-.025,.155],[.005,.17],[.027,.151],[.028,.118],[-.002,.087],[-.028,.108]],.115,.01);
  cut(head,P.coralShade,[[-.014,.142],[.001,.15],[.013,.14],[.002,.119],[-.01,.117]],.127,.004);
  cut(head,P.ink,[[-.172,.236],[-.193,.349],[-.121,.417],[.054,.432],[.137,.382],[.153,.295],[.114,.277],[-.008,.297],[-.118,.254]],-.134,.265,.008);
  cut(head,P.violet,[[-.17,.242],[-.181,.34],[-.115,.40],[.052,.415],[.13,.372],[.14,.30],[.112,.282],[-.003,.298],[-.116,.265]],.141,.008);
  cut(head,P.lilac,[[-.163,.337],[-.11,.391],[.043,.405],[-.008,.353],[-.116,.313]],.151,.005);
  cut(head,"#8c71c7",[[-.112,.31],[-.005,.349],[.041,.405],[.11,.369],[.125,.309],[-.006,.301]],.153,.005);
  cut(head,P.deep,[[.056,.310],[.127,.334],[.237,.34],[.287,.31],[.275,.291],[.151,.282],[.089,.27]],.153,.017);
  cut(head,P.lilac,[[.057,.314],[.14,.34],[.226,.35],[.287,.317],[.206,.313],[.123,.294]],.174,.009);
  const legs=[];
  for(const side of [-1,1]){
    const thigh=group(body,side*.135,-.005,-.010),shin=group(thigh,0,-.36,0),shoe=group(shin,0,-.305,0);
    legs.push({thigh,shin,shoe});
    cut(thigh,"#483a52",[[-.095,.018],[.094,.018],[.085,-.20],[.067,-.348],[.025,-.38],[-.067,-.345],[-.092,-.18]],-.084,.16,.011);
    cut(shin,P.plum,[[-.071,0],[.075,0],[.072,-.175],[.064,-.29],[-.065,-.29],[-.073,-.16]],-.066,.135,.006);
    cut(shin,"#7a6175",[[.048,-.04],[.063,-.037],[.055,-.242],[.040,-.242]],.079,.005);
    block(shoe,P.paper,0,-.006,-.048,.160,.042,.27);
    cut(shoe,P.ink,[[-.08,.008],[-.077,.074],[-.058,.116],[.024,.125],[.069,.075],[.088,.021],[.076,.007]],-.17,.238,.009);
    for(let j=0;j<2;j++)block(shoe,P.lilac,0,.066,-.071-j*.035,.097,.012,.011);
  }
  function positions(time){
    const rise=T.MathUtils.smoothstep(time,1.20,2),step=T.MathUtils.smoothstep(time,2,3.6);
    const hipY=.593+.17*rise,rot=step*.40;
    return {rise,step,hipY,rot,x:-1.23*step,z:focusZ-.22*step};
  }
  function getBand(time){const a=positions(time),offset=.315-.095*a.rise;
    return new T.Vector3(a.x+Math.sin(a.rot)*(offset+.15),a.hipY+.354+.078,a.z+Math.cos(a.rot)*(offset+.15));}
  function pose(time,original,corrected){
    const {rise,step,hipY,rot,x,z}=positions(time);actor.position.set(x,0,z);actor.rotation.y=rot;body.position.y=hipY;
    head.rotation.y=-.08+step*.28;head.rotation.z=.035*Math.sin(time*1.3);
    arms[1].rotation.x=.09*(1-rise);arms[1].rotation.z=.21*(1-rise);arms[0].rotation.x=.07;
    forearms[1].rotation.z=-2.62*(1-rise)-.18*rise;forearms[0].rotation.z=-.34*(1-rise);
    for(const [i,leg] of legs.entries()){const walk=Math.sin(step*6.28+i*Math.PI)*.29;leg.thigh.rotation.x=1.32*(1-rise)+walk;leg.shin.rotation.x=-1.35*(1-rise)-Math.max(0,walk)*.9;leg.shoe.rotation.x=-(leg.thigh.rotation.x+leg.shin.rotation.x);}
    if(original||corrected){coat.position.set(0,.947,focusZ+.315);coat.rotation.y=0;}
    else{const offset=.315-.095*rise;coat.position.set(x+Math.sin(rot)*offset,hipY+.354,z+Math.cos(rot)*offset);coat.rotation.y=rot;}
  }
  return {pose,getBand};
}
