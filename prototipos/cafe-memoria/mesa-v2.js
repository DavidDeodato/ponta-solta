import * as T from "../../demo/assets/three.module.min.js";

const materials = new Map();
function matte(color) {
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({color, roughness:.88, side:T.DoubleSide}));
  return materials.get(color);
}

function mesh(group, geometry, material, name) {
  const part = new T.Mesh(geometry, typeof material === "string" ? matte(material) : material);
  part.name = name;
  part.castShadow = part.receiveShadow = true;
  group.add(part);
  return part;
}

// Uniform grids keep the curl continuous under the grazing light of the café.
function surface(rows, cols, point) {
  const vertices = [], uv = [], triangles = [];
  for (let j=0; j<=rows; j++) {
    for (let i=0; i<=cols; i++) {
      vertices.push(...point(i/cols,j/rows)); uv.push(i/cols, 1-j/rows);
      if (j<rows && i<cols) {
        const a = j*(cols+1)+i, b = a+cols+1;
        triangles.push(a,b,a+1,a+1,b,b+1);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setIndex(triangles); g.computeVertexNormals(); return g;
}

function paintedPage(left) {
  const id = left ? "page-left" : "page-right";
  if (materials.has(id)) return materials.get(id);
  const canvas = document.createElement("canvas"); canvas.width=384; canvas.height=512;
  const ctx=canvas.getContext("2d");
  ctx.fillStyle="#ebcfaa"; ctx.fillRect(0,0,384,512);
  let seed=8321;
  function rand() { seed=(1664525*seed+1013904223)>>>0;return seed/4294967296; }
  for(let i=0;i<6000;i++){
    ctx.fillStyle=rand()>.5?"rgba(111,70,51,.075)":"rgba(255,250,216,.14)";
    ctx.fillRect(rand()*384,rand()*512,1+rand()*4,1);
  }
  const gradient=ctx.createLinearGradient(0,0,384,0);
  gradient.addColorStop(0,"rgba(77,42,38,.23)"); gradient.addColorStop(.16,"rgba(77,42,38,0)");
  gradient.addColorStop(.90,"rgba(117,68,43,0)"); gradient.addColorStop(1,"rgba(117,68,43,.08)");
  ctx.fillStyle=gradient;ctx.fillRect(0,0,384,512);
  if(left) {ctx.translate(384,0);ctx.scale(-1,1);}
  ctx.fillStyle="#a08772";ctx.textAlign="center";ctx.font="italic 14px Georgia";
  ctx.fillText(left?"Caderno de viagem":"Pelo caminho",192,58);
  const paragraphs=[
    "Na volta, a rua parecia menor. O vidro da estação ainda guardava um pouco de sol. No banco de madeira repousava o jornal da manhã.",
    "Parei na esquina e escutei o rumor da cidade. Primeiro a chaleira, depois os passos de alguém junto à porta. As xícaras tilintavam baixinho.",
    "Uma folha de plátano pousou no passeio. Guardei o bilhete entre as páginas e continuei a pé, devagar."
  ];
  ctx.textAlign="left";ctx.font="13px Georgia";ctx.fillStyle="#ad9480";
  let y=103;
  for(let p=0;p<3;p++){
    let line="";
    for(const word of paragraphs[(p+(left?0:1))%3].split(" ")){
      if(ctx.measureText(line+" "+word).width>276){ctx.fillText(line,55,y);y+=20;line="";}
      line+=(line?" ":"")+word;
    }
    ctx.fillText(line,55,y);y+=34;
  }
  ctx.textAlign="center";ctx.fillText(left?"42":"43",192,470);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const mat=new T.MeshStandardMaterial({map,roughness:.97,side:T.DoubleSide});materials.set(id,mat);return mat;
}

function leafPoint(side,t,v,level,loose=false) {
  const depth=.0995;
  const corners=Math.max(0,1-Math.min(v,1-v)*36)**2;
  const width=.1445-.0045*level-.0016*level*level-.0012*corners;
  const flip=side===1?.0012:-.0006;
  const x=side*(.0013 + t*width);
  const arch=(1-Math.exp(-7*t))*(1-.74*t*t);
  const y=.0055 + .0035*Math.sin(Math.PI*t) + level*(.003 + (.035+flip)*arch)
    + (loose ? .0035*(1-Math.exp(-10*t))+.0078*t**3*(.6+.4*Math.sin(v*4.3)) : 0);
  const z=(2*v-1)*(depth-.0015*level-.0013*t**10)+.001*level*t*Math.sin(v*3.8);
  return [x,y,z];
}

function board(group,side) {
  const width=.15, depth=.105, radius=.0045;
  const shape=new T.Shape();
  shape.moveTo(0,-depth);shape.lineTo(width-radius,-depth);
  shape.quadraticCurveTo(width,-depth,width,-depth+radius);shape.lineTo(width,depth-radius);
  shape.quadraticCurveTo(width,depth,width-radius,depth);shape.lineTo(0,depth);shape.closePath();
  const geom=new T.ExtrudeGeometry(shape,{depth:.0027,bevelEnabled:true,bevelSegments:2,bevelThickness:.001,bevelSize:.0011,curveSegments:5});
  const part=mesh(group,geom,"#6e3b43","Capa de tecido");part.rotation.x=-Math.PI/2;part.scale.x=side;part.position.set(side*.003,.0013,0);
}

export function criarLivroAberto() {
  const root=new T.Group();root.name="Livro aberto — Caderno de viagem";
  for(const side of [-1,1]){
    board(root,side);
    // A solid signature closes the block; its stepped edge exposes several gatherings.
    const outline=[];
    for(let k=0;k<=28;k++) outline.push([k/28,0]);
    for(let k=1;k<=8;k++) outline.push([1,k/8]);
    for(let k=1;k<=28;k++) outline.push([1-k/28,1]);
    outline.push([0,0]);
    const shells=[];
    for(let l=0;l<14;l++){
      const edgeLevel=i=>i/14+.013*Math.sin(i*Math.PI/7*3);
      const f=edgeLevel(l);
      for(let k=0;k<outline.length-1;k++){
        const [t,v]=outline[k], [s,w]=outline[k+1];
        const a=leafPoint(side,t,v,f),b=leafPoint(side,s,w,f);
        const c=leafPoint(side,s,w,edgeLevel(l+1)),d=leafPoint(side,t,v,edgeLevel(l+1));
        shells.push(...a,...b,...c,...a,...c,...d);
      }
    }
    const edge=new T.BufferGeometry();edge.setAttribute("position",new T.Float32BufferAttribute(shells,3));
    const colors=[];
    for(let j=0;j<14;j++){
      const hue=new T.Color(["#debd94","#e5c59f","#dbba91","#e8cba5","#dfc098","#e4c7a0"][j%6]);
      for(let i=0;i<(outline.length-1)*6;i++)colors.push(hue.r,hue.g,hue.b);
    }
    edge.setAttribute("color",new T.Float32BufferAttribute(colors,3));edge.computeVertexNormals();
    let edgeMat=materials.get("cut");if(!edgeMat){edgeMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.97,side:T.DoubleSide});materials.set("cut",edgeMat);}
    mesh(root,edge,edgeMat,"Corte estratificado");
    // A few separate ridges interrupt the otherwise smooth trimmed edge.
    for(const level of [.17,.43,.71,.85]){
      const ridge=surface(1,32,(t,v)=>{
        const point=leafPoint(side,t,1,level+.008*v);
        point[2]+=.00038*(.4+.6*Math.sin(t*11+level*6)**2);
        return point;
      });
      mesh(root,ridge,"#efd4b1","Folha no corte");
    }
    for(const [level,lift,color] of [[.92,false,"#e7c89d"],[1,false,"#f1d7af"],[1,true,paintedPage(side<0)]]){
      const sheet=surface(8,28,(t,v)=>leafPoint(side,t,v,level,lift));mesh(root,sheet,color,"Folha arqueada");
    }
  }
  const spine=surface(1,16,(t,v)=>[(t-.5)*.013,.0043-.003*Math.sin(Math.PI*t),(v-.5)*.211]);
  mesh(root,spine,"#7f4948","Lombada flexível");
  return root;
}

function roundedPanel(group, width, depth, height, radius, color, x=0,y=0,z=0) {
  const w=width/2,d=depth/2,r=radius;
  const s=new T.Shape();
  s.moveTo(-w+r,-d);s.lineTo(w-r,-d);s.quadraticCurveTo(w,-d,w,-d+r);
  s.lineTo(w,d-r);s.quadraticCurveTo(w,d,w-r,d);s.lineTo(-w+r,d);s.quadraticCurveTo(-w,d,-w,d-r);
  s.lineTo(-w,-d+r);s.quadraticCurveTo(-w,-d,-w+r,-d);
  const bevel=Math.min(.0009,height*.25);
  const g=new T.ExtrudeGeometry(s,{depth:height-2*bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:6});
  const m=mesh(group,g,color,"Placa arredondada");m.rotation.x=-Math.PI/2;m.position.set(x,y+bevel,z);return m;
}

function inkTexture(key, width, height, draw) {
  if(materials.has(key))return materials.get(key);
  const c=document.createElement("canvas");c.width=width;c.height=height;
  draw(c.getContext("2d"),width,height);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
  const m=new T.MeshStandardMaterial({map:texture,side:T.DoubleSide,roughness:.83});materials.set(key,m);return m;
}

function bookCloth(notebook) {
  return inkTexture(notebook?"toile-prune":"toile-vine",384,512,(ctx,w,h)=>{
    ctx.fillStyle=notebook?"#503c4e":"#804451";ctx.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=2){ctx.fillStyle=x%6?"#ffe5b807":"#1308160e";ctx.fillRect(x,0,1,h);}
    for(let y=0;y<h;y+=3){ctx.fillStyle=y%9?"#ffe5b809":"#1308160d";ctx.fillRect(0,y,w,1);}
    ctx.strokeStyle=notebook?"#ae8470":"#b58769";ctx.lineWidth=1.6;
    if(notebook){ctx.setLineDash([7,7]);ctx.strokeRect(11,9,w-22,h-18);return;}
    ctx.globalAlpha=.72;ctx.strokeRect(20,20,w-40,h-40);ctx.strokeRect(26,26,w-52,h-52);
    ctx.textAlign="center";ctx.font="italic 27px Georgia";ctx.fillStyle="#dfbf94";ctx.fillText("Caderno de viagem",w/2,174);
    ctx.beginPath();ctx.moveTo(145,192);ctx.lineTo(239,192);ctx.stroke();
    ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(192,267);ctx.bezierCurveTo(175,244,185,244,184,228);ctx.bezierCurveTo(199,237,202,250,192,267);ctx.stroke();
  });
}

function printedTop(group,w,d,y,mat,x=0) {
  return mesh(group,surface(1,1,(u,v)=>[(u-.5)*w+x,y,(v-.5)*d]),mat,"Acabamento impresso");
}

function boundBook(notebook) {
  const g=new T.Group();g.name=notebook?"Caderno de bolso e lápis":"Livro encadernado";
  const width=notebook?.105:.142, depth=notebook?.153:.201, h=notebook?.016:.032;
  const cloth=notebook?"#503c4e":"#804451";
  roundedPanel(g,width,depth,.003,.0035,cloth,0,0,0);
  roundedPanel(g,width-.006,depth-.005,h-.004,.0018,"#e0c099",0,.003,0);
  for(let i=0;i<8;i++){
    const y=.004+(h-.006)*(i+.14*Math.sin(i*4))/8;
    roundedPanel(g,width-.0058,depth-.0048,.00032,.0015,i%3?"#e4c6a3":"#d1af8a",0,y,0);
  }
  roundedPanel(g,width,depth,.003,.0035,cloth,0,h,0);
  printedTop(g,width-.003,depth-.003,h+.00306,bookCloth(notebook));
  // The outer cloth turns around the crescent back, then disappears under each board.
  const spine=(u,v)=>[-width/2-.0004-.005*Math.sin(Math.PI*u),.0015+(h+.001)*u,(v-.5)*depth];
  mesh(g,surface(1,20,spine),cloth,"Dorso convexo");
  for(const pos of notebook?[]:[.11,.145,.85]){
    mesh(g,surface(1,20,(t,v)=>{const p=spine(t,pos+v*.013);p[0]-=.0003;return p;}),"#b48755","Friso de lombada");
  }
  if(notebook){
    const band=roundedPanel(g,.008,depth+.002,h+.004,.002,"#bc8b47",width*.29,.0003,0);band.name="Elástico de tecido";
    for(const dx of [-.002,0,.002]){
      printedTop(g,.0006,depth,h+.0045,matte("#d6a25a"),width*.29+dx);
    }
  }
  return g;
}

export function criarLivroFechado(){return boundBook(false);}

function vertical(group,geometry,color,x,y,z,name) {
  const part=mesh(group,geometry,color,name);part.position.set(x,y,z);return part;
}
export function criarCadernoLapis(){
  const group=boundBook(true), pencil=new T.Group();group.add(pencil);pencil.name="Lápis sextavado";
  pencil.position.set(.064,.005,-.004);pencil.rotation.set(Math.PI/2,0,-.075,"YXZ");
  vertical(pencil,new T.CylinderGeometry(.0037,.0037,.133,6),"#51695d",0,0,0,"Corpo laqueado");
  vertical(pencil,new T.CylinderGeometry(.0037,.0011,.010,6),"#d5a579",0,-.0715,0,"Cedro apontado");
  vertical(pencil,new T.ConeGeometry(.00115,.0038,6),"#37303c",0,-.0784,0,"Grafite").rotation.z=Math.PI;
  vertical(pencil,new T.CylinderGeometry(.004,.004,.009,12),"#aa8053",0,.071,0,"Virola");
  for(const y of [.068,.073])vertical(pencil,new T.TorusGeometry(.004,.00045,4,12),"#d6b783",0,y,0,"Anel").rotation.x=Math.PI/2;
  vertical(pencil,new T.CylinderGeometry(.0036,.0038,.006,12),"#bc7970",0,.078,0,"Borracha");
  return group;
}

function lathe(group,outline,color,name,sides=48){
  return mesh(group,new T.LatheGeometry(outline.map(([r,y])=>new T.Vector2(r,y)),sides),color,name);
}

function coffeeSurface(){
  return inkTexture("coffee",256,256,(ctx,w,h)=>{
    const disk=ctx.createRadialGradient(115,138,2,128,128,127);
    disk.addColorStop(0,"#613724");disk.addColorStop(.68,"#784529");disk.addColorStop(.93,"#a2673b");disk.addColorStop(1,"#c48e52");
    ctx.fillStyle=disk;ctx.fillRect(0,0,w,h);
    let seed=9193;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
    for(let i=0;i<800;i++){
      const a=rand()*Math.PI*2, r=125-rand()**2*(8+19*(1+Math.sin(3*a))/2);
      const x=128+r*Math.cos(a),y=128+r*Math.sin(a),s=.3+rand()**2*2.7;
      ctx.fillStyle=rand()<.76?"#d3a46c":"#804a2b";ctx.beginPath();ctx.ellipse(x,y,s,s*.79,a,0,Math.PI*2);ctx.fill();
    }
  });
}

export function criarXicaraPires({comPires=true}={}){
  const group=new T.Group();group.name="Xícara de cerâmica e pires";
  if(comPires){
    lathe(group,[[.001,.002],[.037,.002],[.041,.001],[.044,.001],[.047,.003],[.072,.009],[.077,.014],[.0774,.016],[.076,.017],[.072,.016],[.059,.011],[.039,.007],[.001,.006]],"#ad6259","Pires de grés");
    lathe(group,[[.0758,.0158],[.077,.0152],[.0771,.0162],[.0755,.017]],"#e0b68b","Filete do pires");
  }
  const cup=new T.Group();cup.position.y=comPires ? .006 : 0;group.add(cup);
  lathe(cup,[[.001,.002],[.020,.002],[.022,.0007],[.026,.0007],[.028,.003],[.028,.006],[.033,.011],[.038,.023],[.043,.044],[.045,.061],[.0448,.066],[.044,.067],[.042,.0665],[.0415,.061],[.039,.045],[.033,.023],[.025,.013],[.001,.011]],"#b76150","Corpo cerâmico");
  lathe(cup,[[.0446,.0655],[.0447,.067],[.0436,.068],[.042,.0678],[.0415,.066],[.041,.057]],"#e4bd91","Esmalte na borda");
  const curve=new T.CatmullRomCurve3([[.0435,.051,0],[.051,.056,0],[.063,.057,0],[.069,.048,0],[.067,.037,0],[.059,.027,0],[.048,.023,0],[.037,.026,0]].map(a=>new T.Vector3(...a)));
  const handle=mesh(cup,new T.TubeGeometry(curve,34,.0056,10,false),"#af5b4e","Asa fundida");
  handle.scale.z=1.2;
  const disk=vertical(cup,new T.CircleGeometry(.0416,56),coffeeSurface(),0,.059,0,"Café e crema");disk.rotation.x=-Math.PI/2;
  return group;
}

export function criarPortaGuardanapos(){
  const group=new T.Group();group.name="Porta-guardanapos de balcão";
  roundedPanel(group,.137,.081,.012,.004,"#483a47",0,.002,0);
  const metal=new T.MeshStandardMaterial({color:"#9c8585",metalness:.32,roughness:.44,side:T.DoubleSide});
  // A single bent sheet leaves both dispensing faces open.
  const section=new T.Shape();
  section.moveTo(-.067,.009);section.lineTo(-.067,.109);
  section.quadraticCurveTo(-.067,.126,-.050,.126);section.lineTo(.050,.126);
  section.quadraticCurveTo(.067,.126,.067,.109);section.lineTo(.067,.009);section.lineTo(.063,.009);
  section.lineTo(.063,.108);section.quadraticCurveTo(.063,.122,.049,.122);
  section.lineTo(-.049,.122);section.quadraticCurveTo(-.063,.122,-.063,.108);section.lineTo(-.063,.009);section.closePath();
  const casing=mesh(group,new T.ExtrudeGeometry(section,{depth:.076,bevelEnabled:true,bevelThickness:.0009,bevelSize:.0009,bevelSegments:3,curveSegments:8}),metal,"Chapa dobrada");casing.position.z=-.038;
  const paper=inkTexture("napkin",256,256,(ctx,w,h)=>{
    ctx.fillStyle="#efdbb7";ctx.fillRect(0,0,w,h);
    ctx.lineWidth=.55;ctx.strokeStyle="#d6bfa0";
    for(let i=-w;i<w*2;i+=6){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i+w,h);ctx.stroke();}
    ctx.strokeStyle="#f5e5cc";for(let i=-w;i<w*2;i+=6){ctx.beginPath();ctx.moveTo(i,h);ctx.lineTo(i+w,0);ctx.stroke();}
    ctx.strokeStyle="#d7bda0";ctx.lineWidth=1.5;ctx.strokeRect(7,7,w-14,h-14);ctx.strokeRect(13,13,w-26,h-26);
  });
  for(let i=0;i<9;i++){
    const sheet=surface(10,16,(u,v)=>{
      const corner=(1-Math.min(1,Math.min(u,1-u)*13))**2;
      return [(u-.5)*(.119-i*.00017),.013+(1-v)*(.103-i*.00052-.003*corner),-.029+i*.008+.0025*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)];
    });
    mesh(group,sheet,paper,"Guardanapo dobrado");
  }
  for(const s of [-1,1]) {
    const rail=roundedPanel(group,.13,.003,.016,.0013,"#796772",0,.014,s*.039);rail.name="Retentor";
    for(const x of [-.054,.054]){
      const rivet=mesh(group,new T.SphereGeometry(.0018,8,5),"#c0a68d","Rebite");rivet.position.set(x,.022,s*.041);rivet.scale.z=.45;
    }
  }
  return group;
}

export function criarAcucareiro(){
  const group=new T.Group();group.name="Açucareiro de louça com colher";
  lathe(group,[[.001,.002],[.032,.002],[.035,.001],[.039,.002],[.042,.007],[.043,.010],[.049,.016],[.054,.033],[.053,.057],[.050,.065],[.046,.069],[.041,.069],[.042,.064]],"#dfb98e","Bojudo de cerâmica");
  lathe(group,[[.0531,.055],[.0529,.058],[.0522,.059]],"#a97847","Filete mel");
  lathe(group,[[.0522,.059],[.0508,.063],[.050,.0645]],"#594357","Filete ameixa");
  lathe(group,[[.001,.068],[.045,.067],[.048,.069],[.047,.071],[.041,.075],[.027,.078],[.012,.079],[.001,.079]],"#794b62","Tampa esmaltada");
  lathe(group,[[.001,.078],[.008,.078],[.010,.081],[.008,.084],[.010,.090],[.012,.094],[.0115,.097],[.008,.099],[.001,.099]],"#553849","Puxador da tampa");
  const spoon=mesh(group,new T.SphereGeometry(1,14,10),"#a99a95","Cabo da colher");
  spoon.position.set(.048,.084,0);spoon.scale.set(.0038,.025,.0019);spoon.rotation.z=-.55;
  return group;
}

export function criarCelular(){
  const group=new T.Group();group.name="Celular virado para baixo";
  roundedPanel(group,.074,.148,.0085,.009,"#514454",0,.0003,0);
  roundedPanel(group,.071,.145,.0013,.008,"#635262",0,.0086,0);
  roundedPanel(group,.020,.037,.0028,.0084,"#473b4b",-.022,.0098,-.047);
  for(const z of [-.057,-.044]){
    vertical(group,new T.CylinderGeometry(.0065,.0068,.0018,20),"#967c83",-.022,.0131,z,"Aro da câmera");
    vertical(group,new T.CylinderGeometry(.0052,.0052,.0017,20),"#282637",-.022,.0143,z,"Vidro da lente");
    vertical(group,new T.CylinderGeometry(.0026,.0027,.0006,14),"#3e3a50",-.022,.0152,z,"Óptica");
    vertical(group,new T.CylinderGeometry(.00075,.00075,.00015,8),"#a99aaa",-.023,.01558,z-.001,"Reflexo da lente");
  }
  vertical(group,new T.CylinderGeometry(.0021,.0021,.0007,14),"#ead5ad",-.0215,.0128,-.034,"Flash");
  roundedPanel(group,.0018,.020,.0025,.0007,"#80717d",-.037,.0038,-.027);
  roundedPanel(group,.0018,.011,.0025,.0007,"#80717d",.037,.0038,-.026);
  const port=mesh(group,new T.BoxGeometry(.009,.0023,.0012),"#302936","Entrada de carga");port.position.set(0,.0043,.0742);
  for(const side of [-1,1])for(let i=0;i<4;i++){
    const slot=mesh(group,new T.CircleGeometry(.00068,8),"#382f3b","Saída de áudio");slot.position.set(side*(.011+i*.0023),.0043,.0747);
  }
  return group;
}
