import * as T from "../../demo/assets/three.module.min.js";

export function grupo(pai,x=0,y=0,z=0){
  const g=new T.Group();
  g.position.set(x,y,z);
  pai.add(g);
  return g;
}

export function mapa(w,h,pintar){
  const c=document.createElement("canvas");
  c.width=w;c.height=h;
  pintar(c.getContext("2d"),w,h);
  const tex=new T.CanvasTexture(c);
  tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4;
  return tex;
}

export function texto(g,s,x,y,tam,cor,alinhar="center",fonte="bold",max=2048){
  g.font=fonte+" "+tam+"px Arial, sans-serif";
  g.fillStyle=cor;
  g.textAlign=alinhar;
  g.textBaseline="middle";
  g.fillText(s,x,y,max);
}

export function plano(pai,x,y,z,w,h,map,opcoes={}){
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false,...opcoes}));
  m.position.set(x,y,z);pai.add(m);
  return m;
}

export function fundo(g,w,h,a,b,n=1500){
  const lin=g.createLinearGradient(0,0,w*.38,h);
  lin.addColorStop(0,a);lin.addColorStop(1,b);
  g.fillStyle=lin;g.fillRect(0,0,w,h);
  let seed=461;
  function rand(){ seed=seed*16807%2147483647;return seed/2147483647; }
  for(let i=0;i<n;i++){
    g.fillStyle=i%2?"#fffae510":"#00081010";
    g.fillRect(rand()*w,rand()*h,rand()*3+1,rand()*1.6+1);
  }
}

// Posição, normal e cor de cada peça vão para a mesma malha estática do conjunto.
export function lote(pai){
  const pos=[],normal=[],rgb=[],indices=[];
  const v=new T.Vector3(),q=new T.Quaternion(),c=new T.Color();
  function parte(geo,x,y,z,cor,rx=0,ry=0,rz=0){
    const {position:p,normal:n}=geo.attributes,ini=pos.length/3;
    c.set(cor);
    q.setFromEuler(new T.Euler(rx,ry,rz));
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyQuaternion(q);pos.push(x+v.x,y+v.y,z+v.z);
      v.fromBufferAttribute(n,i).applyQuaternion(q);normal.push(v.x,v.y,v.z);
      rgb.push(c.r,c.g,c.b);
    }
    if(geo.index)for(const i of geo.index.array)indices.push(ini+i);
    else for(let i=0;i<p.count;i++)indices.push(ini+i);
    geo.dispose();
  }
  return {
    parte,
    caixa(x,y,z,w,h,d,cor,rx,ry,rz){parte(new T.BoxGeometry(w,h,d),x,y,z,cor,rx,ry,rz);},
    cilindro(x,y,z,r,h,cor,rx=0,ry=0,rz=0,r2=r){parte(new T.CylinderGeometry(r,r2,h,16),x,y,z,cor,rx,ry,rz);},
    oval(x,y,z,a,b,d,cor,rx,ry,rz){parte(new T.SphereGeometry(1,18,12).scale(a,b,d),x,y,z,cor,rx,ry,rz);},
    fim(opts={}){
      const geo=new T.BufferGeometry();
      for(const [id,list] of [["position",pos],["normal",normal],["color",rgb]])geo.setAttribute(id,new T.Float32BufferAttribute(list,3));
      geo.setIndex(indices);
      const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.76,...opts}));
      pai.add(m);return m;
    }
  };
}

function portaMetal(numero){
  return mapa(384,1024,(g,w,h)=>{
    fundo(g,w,h,numero===12?"#526e73":"#4c5e5f",numero===12?"#243943":"#23333c",8000);
    g.fillStyle="#0f2023";g.fillRect(85,144,214,128);
    g.fillStyle="#d7c8a5";g.fillRect(86,141,212,125);
    texto(g,String(numero),192,205,106,"#1d3238");
    for(const x of [100,284]){
      g.fillStyle="#5f6a60";g.beginPath();g.arc(x,202,6,0,7);g.fill();
    }
    for(let i=0;i<7;i++){
      const y=813+i*18;
      g.fillStyle="#101c21";g.fillRect(60,y,264,10);
      g.fillStyle="#809292";g.fillRect(60,y,264,2);
    }
    g.strokeStyle="#adaca64d";g.lineWidth=4;g.strokeRect(10,10,w-20,h-20);
    for(let i=0;i<100;i++){
      g.fillStyle=i%2?"#7e553ca0":"#c9c1a466";
      g.fillRect(i%3===0?w-9:5,(i*307)%h,i%6,2+i%7);
    }
  });
}

export function armarios(raiz){
  const movel=grupo(raiz,-1.061,0,.46),a=lote(movel);
  movel.scale.x=.923;
  a.caixa(0,1.13,-.632,1.49,2.22,.055,0x1b282b);
  a.caixa(0,.09,-.32,1.43,.15,.58,0x2d3a40);
  for(const x of [-.72,0,.72])a.caixa(x,1.18,-.32,.041,2.14,.61,0x405458);
  for(const y of [.18,1.04,1.87,2.2])a.caixa(0,y,-.32,1.48,.043,.64,0x49646b);
  a.caixa(0,2.09,0,1.49,.24,.065,0x2e434c);
  a.caixa(-.358,1.067,-.036,.691,1.783,.035,0x476069);
  a.fim({metalness:.28});
  plano(movel,0,2.092,.034,1.42,.18,mapa(1024,132,(g,w,h)=>{
    fundo(g,w,h,"#32494b","#22343c");
    texto(g,"GALERIA   /   GUARDA-VOLUMES",512,67,47,"#e7dec9");
  }));
  const porta=grupo(movel,-.36,1.067,0),p=lote(porta);
  p.caixa(0,0,.015,.69,1.78,.043,0x49616a);
  p.caixa(.214,.163,.047,.133,.285,.018,0x192c2e);
  p.cilindro(.214,.245,.067,.041,.034,0xaf9c80,Math.PI/2);
  p.caixa(.214,.245,.087,.012,.042,.008,0x302523);
  p.caixa(.214,.101,.089,.033,.154,.036,0x93826e);
  for(const y of [.026,.176])p.caixa(.214,y,.065,.033,.02,.064,0x9b8d78);
  p.fim({metalness:.32,roughness:.5});
  plano(porta,0,0,.038,.69,1.78,portaMetal(11));
  const numero=plano(movel,.358,1.672,-.598,.365,.146,mapa(460,184,(g,w,h)=>{
    fundo(g,w,h,"#b4aa8d","#8c816d");
    texto(g,"12",230,93,119,"#253235");
  }));
  const envelope=grupo(raiz,-.628,1.312,.326),b=lote(envelope);
  b.caixa(0,0,0,.473,.346,.029,0xd5a35c);
  b.caixa(.012,-.009,.017,.427,.289,.005,0xe7d1a0);
  b.caixa(0,-.136,.024,.475,.087,.003,0xcb9149);
  b.fim();
  plano(envelope,.012,-.009,.02,.425,.286,mapa(640,432,(g,w,h)=>{
    fundo(g,w,h,"#f2e8ca","#d6ccac");
    texto(g,"VIA ORIGINAL",320,64,39,"#993922");
    texto(g,"PORTÃO DE CARGA",320,138,40,"#1a3539");
    texto(g,"Mauro",300,239,77,"#234575","center","italic");
    texto(g,"SUPERVISÃO",320,302,24,"#1a3539");
  }));
  plano(envelope,0,-.137,.027,.355,.067,mapa(768,144,(g,w,h)=>{
    fundo(g,w,h,"#e6bf7f","#ca9554");
    texto(g,"P/ CIDA     •     EM MÃOS",384,77,51,"#492e1a","center","bold italic");
  }));
  envelope.scale.setScalar(.777);
  envelope.name="Envelope da Cida";
  envelope.rotation.x=-.13;
  envelope.visible=false;
  return {envelope,numero};
}

export function sinal(raiz){
  const base=grupo(raiz,1.739,1.69,-3.57);
  base.rotation.y=-Math.PI/2;
  const pivo=grupo(base,0,0,.017),corpo=lote(pivo),apoio=lote(base);
  apoio.caixa(0,-.381,-.039,.79,.717,.013,0x52443c);
  for(const x of [-.32,.32])apoio.cilindro(x,0,.013,.024,.067,0x796956,Math.PI/2);
  apoio.fim();
  corpo.caixa(0,-.37,0,.824,.744,.032,0xe8dcc0);
  for(const x of [-.367,.367])for(const y of [-.04,-.70]){
    corpo.cilindro(x,y,.02,.015,.015,y<-.5?0x3a3633:0x94846b,Math.PI/2);
  }
  corpo.fim({metalness:.2});
  plano(pivo,0,-.37,.017,.82,.74,mapa(768,692,(g,w,h)=>{
    fundo(g,w,h,"#356758","#133d3b",7000);
    g.strokeStyle="#efe7d0";g.lineWidth=7;g.strokeRect(19,19,w-38,h-38);
    texto(g,"S A Í D A",384,119,105,"#faf3db");
    g.fillStyle="#f3edd3";g.beginPath();g.moveTo(547,302);g.lineTo(370,302);g.lineTo(370,227);
    g.lineTo(219,333);g.lineTo(370,443);g.lineTo(370,365);g.lineTo(547,365);g.fill();
    texto(g,"PELA ESCADA",384,531,75,"#f2eacf");
    texto(g,"PATAMAR    /    01",384,610,40,"#cdc9ad");
    for(let j=0;j<50;j++){
      g.fillStyle=j%2?"#6b4f30":"#b58454";
      g.fillRect(j*61%w,686-(j*17%12),2+j%6,j%8);
    }
  }),{side:T.DoubleSide});
  pivo.name="Placa de saída";
  pivo.rotation.x=-.117;
  return pivo;
}
