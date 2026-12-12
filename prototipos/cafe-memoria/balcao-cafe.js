import * as T from "../../demo/assets/three.module.min.js";

// O perfil percorre as dobras da massa do centro até uma das pontas.
// A mesma malha fechada do modelo de referência, 218 vértices e 432 faces.
let massa;
function enrolar(){
  const perfil=[
    [0,1,0xfab353],[.121,.996,0xf8a441],[.195,.96,0xffcd70],
    [.211,.805,0xac4920],[.300,.894,0xf99d39],[.422,.841,0xffcb68],
    [.442,.664,0xb65522],[.535,.705,0xf79a38],[.616,.616,0xffce70],
    [.639,.458,0xb85721],[.722,.477,0xf89333],[.794,.352,0xffbf59],
    [.823,.225,0xc55a22],[.922,.163,0xffbd56]
  ];
  const xyz=[],cores=[],uv=[],idx=[],n=8;
  const cor=new T.Color(),quantizar=c=>Math.round(255*Math.min(1,c))/255;
  function vertice(x,y,z,u,v,luz,hex,tostado=false){
    xyz.push(x,y,z);uv.push(u,v);
    cor.setHex(hex);
    cores.push(quantizar(luz*cor.r),quantizar(luz*cor.g*(tostado ? .82:1)),quantizar(luz*cor.b*(tostado ? .83:1)));
  }
  for(let k=1-perfil.length;k<perfil.length;k++){
    const [u,r,hex]=perfil[Math.abs(k)];
    for(let j=0;j<n;j++){
      const a=2*Math.PI*j/n, frente=Math.cos(a), alto=Math.sin(a);
      const dobra=Math.sin(Math.PI*Math.min(1.94*u,1))*.113*frente;
      const t=(u-dobra)*(k<0?-1:1)+.023*frente*(1-u);
      const ang=t*1.835,s=Math.sin(ang),c=Math.cos(ang),d=Math.hypot(.133*c,.095*s);
      const raio=r*(1+.019*Math.sin(7*t+2.5*a)),lateral=.066*raio*frente;
      const x=.133*s-lateral*.095*s/d,z=-.053+.095*(1-c)+lateral*.133*c/d;
      const y=Math.max(0,.109*raio*(.43+.57*alto))+.011*u**5;
      const luz=.99+.05*frente-.18*Math.max(-alto,0)+.03*Math.sin(a+k);
      vertice(x,y,z,.5+t*.5,j/n,luz,hex,alto>.45 && Math.abs(k)%3!==2);
    }
  }
  const fim=xyz.length/3-n;
  for(let i=0;i<fim;i+=n)for(let j=0;j<n;j++){
    const a=i+j,b=i+(j+1)%n;
    idx.push(a,a+n,b+n,a,b+n,b);
  }
  for(const lado of [-1,1]){
    const ponta=xyz.length/3;
    vertice(lado*.133*Math.sin(1.835),.014,-.053+.095*(1-Math.cos(1.835)),(lado+1)/2,.5,1,0xe48534);
    for(let j=0;j<n;j++){
      const b=(j+1)%n;
      if(lado<0)idx.push(ponta,j,b);
      else idx.push(ponta,fim+b,fim+j);
    }
  }
  // A origem fica sobre a bandeja para que a altura continue correta ao soltar.
  for(const [eixo,medida] of [.306,.109,.153].entries()){
    let min=Infinity,max=-Infinity;
    for(let i=eixo;i<xyz.length;i+=3){min=Math.min(min,xyz[i]);max=Math.max(max,xyz[i]);}
    for(let i=eixo;i<xyz.length;i+=3){
      const v=(xyz[i]-min)/(max-min)*medida-(eixo===1?0:medida*.5);
      xyz[i]=Math.round(v*1e5)/1e5;
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
  g.setAttribute("color",new T.Float32BufferAttribute(cores,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  return g;
}
// O primeiro item da vitrine recebe o grupo fixo do balcão. A moldura
// entra nesse grupo uma única vez e nunca acompanha uma peça pegável.
const paineisPendentes=new WeakMap();
export function croissant(p,x,y,z,s,rot,dourado){
  const painel=paineisPendentes.get(dourado);
  if(painel){
    p.add(painel);
    paineisPendentes.delete(dourado);
  }
  massa??=enrolar();
  const pao=new T.Group();pao.name="Croissant da vitrine";
  pao.position.set(x,y,z);pao.rotation.y=rot;pao.scale.setScalar(s);
  pao.userData.pegavel={material:"pao"};
  pao.add(new T.Mesh(massa,dourado));p.add(pao);
}

function linha(c,cor,w,x0,y0,x1,y1){
  c.lineWidth=w;c.strokeStyle=cor;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
}
function circulo(c,x,y,r,cor){
  c.fillStyle=cor;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}
function texto(c,stilo,tinta,t,x,y){
  c.font=stilo;c.fillStyle=tinta;c.textAlign="center";c.fillText(t,x,y);
}
function textura(w,h,pintar){
  const tela=document.createElement("canvas");tela.width=w;tela.height=h;
  pintar(tela.getContext("2d"));
  const tx=new T.CanvasTexture(tela);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;
  return tx;
}
// O manômetro e os quatro aros usam o mesmo esmalte do painel. As posições
// estão em pixels do desenho de 1024 × 224 e as profundidades em metros.
// O agrupamento estático do salão incorpora tudo na chamada da fachada.
function ferragens(esmalte){
  const pos=[],uv=[],indices=[];
  function perfil(cx,n,secoes,fechar){
    const inicio=pos.length/3;
    for(const [raio,z,amostra] of secoes){
      for(let j=0;j<n;j++){
        const a=j*2*Math.PI/n,x=Math.cos(a),y=Math.sin(a);
        pos.push((cx-512+raio*x)*.86/1024,raio*y*.19/224,z);
        uv.push((cx+amostra*x)/1024,.5+amostra*y/224);
      }
    }
    for(let k=0;k<secoes.length-1;k++){
      const base=inicio+k*n;
      for(let j=0;j<n;j++){
        const i=base+j,b=base+(j+1)%n;
        indices.push(i,b,i+n,b,b+n,i+n);
      }
    }
    if(fechar){
      const centro=pos.length/3;
      pos.push((cx-512)*.86/1024,0,secoes[secoes.length-1][1]);
      uv.push(cx/1024,.5);
      for(let j=0;j<n;j++)indices.push(centro,centro-n+j,centro-n+(j+1)%n);
    }
  }
  perfil(512,32,[[79,.0004,78],[77,.010,76],[72,.017,72],[66,.017,68],[61,.010,63],[60,.009,60]],true);
  for(const cx of [118,202,822,906])perfil(cx,16,[[31,.0004,30],[28,.008,26],[23,.008,24]],false);
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();
  const m=new T.Mesh(g,esmalte);
  m.position.set(2.69,1.79,-3.269);
  return m;
}
function frenteEsmaltada(c){
  const cor=c.createLinearGradient(0,0,0,224);
  for(const [t,v] of [[0,"#762a36"],[.035,"#ff976a"],[.065,"#dd4c32"],[.46,"#d34233"],[.95,"#b93330"],[1,"#812838"]])
    cor.addColorStop(t,v);
  c.fillStyle=cor;c.fillRect(0,0,1024,224);
  for(const y of [23,201])linha(c,"#ef9869",2,18,y,1006,y);
  for(const x of [118,202,822,906]){
    circulo(c,x,112,30,"#792935");circulo(c,x,112,27,"#ecad78");
    circulo(c,x,112,23,"#251d31");
    texto(c,"bold 14px Georgia","#ffd8a8",x===118||x===822?"I":"II",x,174);
  }
  texto(c,"italic bold 43px Georgia","#ffe0ac","Estação",335,123);
  texto(c,"bold 26px Georgia","#ffe0ac","EXPRESSO",686,120);
  // Reflexos de latão escovado na borda. A escala continua fixa.
  c.save();c.translate(512,112);
  const latao=c.createLinearGradient(-48,-57,48,57);
  for(const [t,v] of [[0,"#ffc589"],[.22,"#fff0b8"],[.38,"#b66d47"],[.63,"#814339"],[.81,"#ffd297"],[1,"#e49a60"]])latao.addColorStop(t,v);
  for(const [r,cor] of [[79,"#662133"],[75,latao],[67,"#562535"],[61,"#ffdfb5"]])circulo(c,0,0,r,cor);
  for(const s of [-1,1]){
    circulo(c,s*70,0,3,"#6a3c34");
    linha(c,"#fedfa3",1,s*70-2,1,s*70+2,-1);
  }
  for(let i=0;i<=24;i++){
    const a=-Math.PI*.76+i*Math.PI*1.52/24;
    const r=i%4?43:36;
    linha(c,i<19?"#492133":"#ac2e36",i%4?2:4,Math.sin(a)*r,-Math.cos(a)*r,Math.sin(a)*52,-Math.cos(a)*52);
  }
  texto(c,"bold 14px Georgia","#812839","BAR",0,29);
  linha(c,"#431e31",5,-8,9,24,-32);circulo(c,0,0,7,"#642037");
  c.restore();
}
function cartao(c){
  c.fillStyle="#f6d5a7";c.fillRect(0,0,512,112);
  c.lineWidth=3;c.strokeStyle="#8f4750";c.strokeRect(8,8,496,96);
  texto(c,"italic bold 57px Georgia","#602d3c","Croissant",162,74);
  linha(c,"#88404b",2,315,25,315,87);
  texto(c,"bold 43px Georgia","#843341","R$ 9",409,72);
}
function vidro(c){
  const g=c.createLinearGradient(0,0,0,256);
  g.addColorStop(0,"#ffcf8c4d");g.addColorStop(.24,"#ffab5a0f");
  g.addColorStop(.58,"#d4bded09");g.addColorStop(1,"#7e529334");
  c.fillStyle=g;c.fillRect(0,0,768,256);
  for(const [x,w] of [[86,4],[99,38],[136,5],[517,18],[550,3],[666,24]]){
    c.beginPath();c.moveTo(x,0);c.lineTo(x+w,0);c.lineTo(x+w-122,256);c.lineTo(x-122,256);
    c.closePath();c.fillStyle=w<6?"#ffe5ca42":"#feeedb1a";c.fill();
  }
  for(const y of [2,248])linha(c,"#fff5c587",2,2,y,766,y);
}
function graos(c){
  let seed=37;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  c.fillStyle="#38263b";c.fillRect(0,0,512,160);
  for(let j=0;j<13;j++)for(let i=-1;i<33;i++){
    c.save();c.translate(16*i+rnd()*8,21+j*12+rnd()*8);
    c.rotate(rnd()*Math.PI);
    c.fillStyle=["#8a5037","#965b44","#663728","#a16343","#6b3829"][Math.floor(rnd()*5)];
    c.beginPath();c.ellipse(0,0,11,7,0,0,2*Math.PI);c.fill();
    c.strokeStyle="#412138";c.lineWidth=1.7;
    c.beginPath();c.moveTo(-10,1);c.bezierCurveTo(-4,-4,4,4,10,-1);c.stroke();
    c.strokeStyle="#df965991";c.lineWidth=1.4;
    c.beginPath();c.ellipse(0,0,8,5,0,3.70,5.26);c.stroke();c.restore();
  }
  const g=c.createLinearGradient(0,0,0,160);
  g.addColorStop(0,"#351c38b3");g.addColorStop(.34,"#d0a6af1a");g.addColorStop(1,"#381d40cc");
  c.fillStyle=g;c.fillRect(0,0,512,160);
  for(const x of [80,231,324,415]){
    c.fillStyle="#ffdcc938";c.fillRect(x,0,14,160);c.fillRect(x+20,0,3,160);
  }
}
let mapas;
export function detalhesDoBalcao(){
  // A onda altera os shaders dos materiais de cada sala durante a partida.
  // Só os desenhos são compartilhados entre reconstruções.
  mapas??={
    esmalte:textura(1024,224,frenteEsmaltada),placa:textura(512,112,cartao),
    vidro:textura(768,256,vidro),graos:textura(512,160,graos)
  };
  const esmalte=new T.MeshBasicMaterial({map:mapas.esmalte});
  const crosta=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:"#5d2914"});
  paineisPendentes.set(crosta,ferragens(esmalte));
  return {
    esmalte,
    placa:new T.MeshBasicMaterial({map:mapas.placa}),
    vidro:new T.MeshBasicMaterial({map:mapas.vidro,side:T.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:false}),
    graos:new T.MeshBasicMaterial({map:mapas.graos}),
    crosta,
    fita:new T.MeshBasicMaterial({color:"#ffd393"})
  };
}
