import * as T from "../../demo/assets/three.module.min.js";

// Coordenadas locais da rua, a partir do encontro da soleira com a calçada.
// A dispersão nas bordas usa a mesma extensão combinada com o percurso.
const extremos={lateral:6.40,fundo:14.85-6.65};
function roleta(inicial){
  let s=inicial;
  return ()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296);
}
function pintar(w,h,desenho){
  const tela=document.createElement("canvas");tela.width=w;tela.height=h;
  desenho(tela.getContext("2d"),w,h,roleta(1185));
  const tex=new T.CanvasTexture(tela);tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4;return tex;
}
function corDoDia(c,w,h,rnd){
  const g=c.createLinearGradient(0,0,0,h);
  for(const [y,cor] of [[0,"#4b496d"],[.26,"#796c9d"],[.39,"#b599bb"],[.45,"#ecafb0"],[.50,"#ffd1a4"],[.57,"#956f91"],[1,"#564661"]])g.addColorStop(y,cor);
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let i=0;i<390;i++){
    const x=rnd()*w,y=190+rnd()*159,rx=7+rnd()*73,ry=1+rnd()*8;
    c.fillStyle=i%3?"#65558514":"#ffd7b822";
    for(const xx of [x,x-w,x+w]){
      c.beginPath();c.ellipse(xx,y,rx,ry,-.035,0,Math.PI*2);c.fill();
    }
  }
  const x=w*.727,y=h*.463;
  const sol=c.createRadialGradient(x,y,6,x,y,95);
  sol.addColorStop(0,"#ffe19f");sol.addColorStop(.33,"#ffb2766b");sol.addColorStop(1,"#ffb27600");
  c.fillStyle=sol;c.fillRect(x-96,y-96,192,192);
  c.beginPath();c.arc(x,y,8,0,2*Math.PI);c.fillStyle="#fff1bb";c.fill();
  for(let i=0;i<w;){
    const b=7+Math.round(rnd()*19),top=h*.5-13-rnd()*36;
    c.fillStyle=["#987898","#a486a2","#987d9d","#b78ea0"][i%4];
    c.fillRect(i,top,b+1,h*.16);
    if(i%3===0)c.fillRect(i+b*.65,top-6,1,6);
    for(let j=0;j<22;j++){
      c.fillStyle=rnd()<.42?"#ffdc9a9a":"#77648344";
      c.fillRect(i+1+rnd()*(b-3),top+2+rnd()*53,1.4,2.2);
    }
    i+=b;
  }
}
function rotulo(c,x,y,w,h,titulo,sub,cor,tinta){
  c.fillStyle=cor;c.fillRect(x,y,w,h);
  c.strokeStyle=tinta;c.lineWidth=2;c.strokeRect(x+7,y+7,w-14,h-14);
  c.strokeRect(x+12,y+12,w-24,h-24);
  c.textAlign="center";c.fillStyle=tinta;
  c.font="italic bold "+Math.round(h*.57)+"px Georgia";
  c.fillText(titulo,x+w*.5,y+.61*h,w*.88);
  c.font="bold "+Math.round(h*.132)+"px Georgia";
  c.fillText(sub,x+w*.5,y+.84*h,w*.90);
}
function desenhar(c,w,h,rnd){
  c.fillStyle="#412e49";c.fillRect(0,0,w,h);
  rotulo(c,0,0,1024,196,"Café da Estação","T O R R E F A Ç Ã O    •    S Ã O   P A U L O","#462640","#ffe5ac");
  rotulo(c,0,200,512,114,"Casa Palma","FLORES  E  SEMENTES","#425858","#ffe1a1");
  rotulo(c,512,200,512,114,"A Gazeta","JORNAIS  E  REVISTAS","#71474d","#ffdeac");
  rotulo(c,0,318,480,118,"Rua da Estação","CENTRO","#34436a","#f8e3c9");
  rotulo(c,486,318,196,118,"36","CAFÉ","#5e3447","#fedba4");
  const z=c.createLinearGradient(0,442,0,640);
  z.addColorStop(0,"#603f59");z.addColorStop(.28,"#a6756e");z.addColorStop(.79,"#ffc183");z.addColorStop(1,"#9c675c");
  c.fillStyle=z;c.fillRect(0,442,1024,198);
  for(let i=0;i<8;i++){
    const x=i*128;
    c.fillStyle="#ffdb9c";c.fillRect(x+50,468,31,5);
    c.fillStyle="#4e3450";c.fillRect(x+64,442,2,20);c.fillRect(x+48,462,35,6);
    if(i<4){
      for(let j=0;j<20;j++){
        c.fillStyle=["#69546d","#c37b67","#475457","#8d644a"][j%4];
        c.beginPath();c.ellipse(x+4+rnd()*119,560+rnd()*48,5+rnd()*10,7+rnd()*16,rnd()*2,0,Math.PI*2);c.fill();
      }
    }else{
      for(let j=0;j<5;j++){
        c.fillStyle=["#a5655c","#4b4964","#92747e","#bf7753"][j%4];
        c.fillRect(x+j*23+2,561+rnd()*16,20,51);
        c.fillStyle="#ebcda7";c.fillRect(x+j*23+5,582,15,5);
      }
    }
    c.fillStyle="#462c43";c.fillRect(x,611,128,29);c.fillRect(x,442,6,196);
  }
  c.save();c.translate(843,377);
  c.fillStyle="#ed9c68";c.beginPath();c.arc(0,0,53,0,2*Math.PI);c.fill();
  c.fillStyle="#ffe6b4";c.fillRect(-38,-3,63,9);
  c.beginPath();c.ellipse(-6,5,31,20,0,0,Math.PI);c.fill();
  c.lineWidth=5;c.strokeStyle="#ffe6b4";c.beginPath();c.arc(28,4,10,-1.3,1.9);c.stroke();
  c.fillRect(-36,28,63,4);
  for(const i of [-16,-1,14]){c.beginPath();c.moveTo(i,-10);c.bezierCurveTo(i-13,-21,i+10,-25,i,-37);c.stroke();}
  c.restore();
  for(let i=0;i<12800;i++){
    c.fillStyle=i%2?"#3c28352b":"#fff0cc23";c.fillRect(w*rnd(),h*rnd(),rnd()*2,rnd()*2);
  }
}
let mapaCeu,mapaLojas;
function letreiros(arte){
  const pos=[],uv=[],idx=[];
  function quadro(x,y,z,w,h,u,v,a,b){
    const i=pos.length/3,l=(u+1)/1024,r=(u+a-1)/1024,s=1-(v+1)/640,t=1-(v+b-1)/640;
    pos.push(x-w/2,y-h/2,z,x+w/2,y-h/2,z,x+w/2,y+h/2,z,x-w/2,y+h/2,z);
    uv.push(l,t,r,t,r,s,l,s);idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  quadro(-.55,4.07,.239,5.02,.96,0,0,1024,196);
  quadro(-4.72,2.16,.116,1.74,.427,0,318,480,118);
  quadro(3.00,2.17,.144,.46,.278,486,318,196,118);
  for(const x of [-3.79,2.72])quadro(x,4.08,.185,.72,.62,707,318,272,118);
  for(const lado of [-1,1])for(let i=0;i<3;i++){
    const x=lado*(8.16+i*4.04),a=(i+(lado>0?1:0))%2;
    quadro(x,2.62,.053,3.44,.62,512*a,200,512,114);
    quadro(x,1.31,.047,3.42,1.86,a*512,442,512,198);
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
  mapaLojas??=pintar(1024,640,desenhar);
  const m=new T.Mesh(g,new T.MeshBasicMaterial({map:mapaLojas}));
  m.name="Endereço e letreiros da quadra";arte.add(m);
}
// Uma composição em cada extremidade, com a mesma malha e o mesmo relógio.
// Tanto a ida como o reinício dos carros acontecem atrás dos sobrados.
function trens(arte){
  const pos=[],cor=[],idx=[];
  function painel(vertices,tinta){
    const i=pos.length/3,c=new T.Color(tinta);
    for(const v of vertices){pos.push(...v);cor.push(c.r,c.g,c.b);}
    idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  for(const s of [-1,1]){
    const x=s*18.94,fundo=x+s*1.72;
    for(let j=-2;j<=2;j++){
      const z=4.4+j*6.14;
      function lado(y,h,meio,w,tinta,relevo=0){
        const a=x-s*relevo,b=z+meio-w*.5,d=b+w;
        painel([[a,y,b],[a,y+h,b],[a,y+h,d],[a,y,d]],tinta);
      }
      lado(3.80,.33,0,5.53,"#372f45");
      lado(4.11,1.95,0,6.04,"#bb5142");
      lado(4.91,.98,0,6.04,"#483748",.015);
      lado(4.78,.106,0,6.04,"#ffe6a5",.017);
      lado(6.05,.139,0,5.95,"#746477");
      lado(6.18,.15,0,3.82,"#58495d");
      for(const k of [-1,1]){
        const fim=z+k*3.02;
        painel([[x,4.11,fim],[fundo,4.11,fim],[fundo,6.06,fim],[x,6.06,fim]],"#633544");
        painel([[x+s*.12,4.95,fim+k*.02],[fundo-s*.12,4.95,fim+k*.02],
          [fundo-s*.12,5.78,fim+k*.02],[x+s*.12,5.78,fim+k*.02]],"#ffcd89");
        lado(4.19,1.66,k*2.27,.84,"#623948",.04);
        for(let i=0;i<2;i++)lado(4.98,.77,k*(2.08+i*.38),.28,"#ffdc98",.06);
      }
      for(let i=-2;i<=2;i++){
        const meio=i*.71;
        lado(5.02,.72,meio,.59,(i+j)%3?"#ffda96":"#e79f71",.03);
        if((i+j)%2)lado(5.016,.245,meio+.08,.204,"#b16c54",.05);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  geo.setAttribute("color",new T.Float32BufferAttribute(cor,3));
  geo.setIndex(idx);
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const tempo={value:0};
  mat.onBeforeCompile=shader=>{
    shader.uniforms.tempoTrem=tempo;
    shader.vertexShader="uniform float tempoTrem;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\nfloat sentido=sign(position.x); transformed.z+=sentido*(mod(tempoTrem+36.+sentido*12.,72.)-36.);");
  };
  mat.customProgramCacheKey=()=>"trens-estacao-v1";
  const m=new T.Mesh(geo,mat),inicio=performance.now();
  const mover=!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  m.name="Trens da estação";
  m.onBeforeRender=()=>{if(mover)tempo.value=((performance.now()-inicio)*.0045)%72;};
  m.raycast=()=>{};arte.add(m);
}
const arandelas=[-4.71,2.84,5.56];
function limites(arte){
  const pos=[],cor=[],uv=[],rnd=roleta(3241);
  const cores=["#ccbce8","#ffd4a3","#f7e5ba","#afb4dc","#9c81b6"].map(x=>new T.Color(x));
  for(const lado of [-1,0,1]){
    for(let j=0;j<240;j++){
      const t=rnd(),d=rnd(),h=Math.pow(rnd(),2.35)*(lado?3.4:2.35);
      const s=(.017+.093*rnd())*(1.13-h*.16),v=.25+rnd()*.84;
      const x=lado?lado*(extremos.lateral+.25+d*.71):t*14-7;
      const z=lado ? .06+t*8.28:extremos.fundo+.22+d*.32;
      const c=cores[j%5],a=(.85-.45*d)*Math.max(.3,1-h*.29);
      const ang=rnd()*6.28,f=Math.cos(ang),g=Math.sin(ang),l=.55+rnd()*1.67;
      for(const [i,k] of [[-1,0],[1,.28],[.14,l]]){
        const dx=(f*i-g*k)*s,dy=(f*k+g*i)*s;
        pos.push(x+(lado?k*.018:dx),h+dy,z+(lado?dx:k*.035));
        cor.push(c.r,c.g,c.b,a);uv.push(t*47,v);
      }
    }
    // Uma barra irregular de lascas, que abre fendas ao subir do pavimento.
    const n=lado?62:98;
    for(let j=0;j<n;j++){
      const t=j/n,largura=(lado?8.30:13.32)/n;
      const x=lado?lado*(extremos.lateral+.24+rnd()*.18):t*13.32-6.66;
      const z=lado?.03+t*8.30:extremos.fundo+.21+rnd()*.09;
      const h=.20+rnd()**3*1.5,c=cores[j%5],v=.28+rnd()*.48;
      for(const [i,k,a] of [[0,-.27,.91],[1.4,-.27,.69],[.21,h,.045]]){
        pos.push(x+(lado?.08*k:i*largura),k,z+(lado?i*largura:.045*k));
        cor.push(c.r,c.g,c.b,a);uv.push(t*22,v);
      }
    }
  }
  // As mesmas faces transparentes levam o banho de luz até a parede.
  // Intensidade na própria malha, sem uma luz dinâmica por arandela.
  for(const x of arandelas){
    for(const [h,z,rx,ry,a] of [[2.53,.051,.67,.85,.67],[2.62,.305,.34,.39,.48]]){
      for(let j=0;j<18;j++){
        const passo=Math.PI/9;
        pos.push(x,h,z,x+rx*Math.cos(j*passo),h+ry*Math.sin(j*passo),z,
          x+rx*Math.cos((j+1)*passo),h+ry*Math.sin((j+1)*passo),z);
        cor.push(1,.61,.19,a,1,.22,.038,0,1,.22,.038,0);
        uv.push(0,0,0,0,0,0);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  geo.setAttribute("color",new T.Float32BufferAttribute(cor,4));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.86,side:T.DoubleSide,forceSinglePass:true,depthWrite:false});
  const tempo={value:0};
  mat.onBeforeCompile=shader=>{
    shader.uniforms.tempoRua=tempo;
    shader.vertexShader="uniform float tempoRua;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      `#include <begin_vertex>
        float onda=sin(tempoRua+uv.x);
        transformed.y+=.095*(1.+onda)*uv.y;
        transformed.x+=.035*cos(uv.x+tempoRua)*uv.y;
        float distRua=length((modelMatrix*vec4(position,1.)).xz-cameraPosition.xz);
        if(uv.y>0.) vColor.a*=1.-.88*smoothstep(.62,4.70,distRua);
      `);
  };
  mat.customProgramCacheKey=()=>"bordas-rua-v3";
  const m=new T.Mesh(geo,mat);m.name="Recordação dispersa nas esquinas";
  const mover=!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  m.onBeforeRender=()=>{if(mover)tempo.value=performance.now()*.00071%(Math.PI*2);};
  m.raycast=()=>{};arte.add(m);
}
export function completarEstacao(rua,{block,drum,rod,cut}){
  const arte=new T.Group();arte.name="Rua da Estação";arte.userData.arteLivre=true;rua.add(arte);
  mapaCeu??=pintar(1536,768,corDoDia);
  const ceu=new T.Mesh(new T.SphereGeometry(43,32,16),new T.MeshBasicMaterial({map:mapaCeu,side:T.BackSide,fog:false,depthWrite:false}));
  ceu.name="Céu sobre a estação";ceu.position.z=-1;ceu.raycast=()=>{};ceu.renderOrder=20;arte.add(ceu);
  const vinho="#6b3542",tijolo="#bb6255",pedra="#d6a484",marfim="#ffe0a7",telha="#963f3e",madeira="#492f43";
  const B=(...v)=>block(rua,...v),D=(...v)=>drum(rua,...v),R=(...v)=>rod(rua,...v);
  // A pele externa respeita os dois vãos da parede estrutural.
  for(const [x,w,y,h] of [[-4.72,2.84,2.40,4.80],[2.875,1.35,2.4,4.8],[5.51,1.32,2.4,4.8],[-.55,5.5,.325,.65],[-.55,5.5,4.10,1.38],[4.20,1.30,3.65,2.30]]){
    B(tijolo,x,y,.019,w,h,.048);
  }
  for(const [x,w] of [[-.55,5.62],[4.20,1.32]]){
    const porta=x>3,top=porta?2.53:3.42;
    for(const s of [-1,1]){
      const px=x+s*(w*.5+.06);
      B(madeira,px,top*.5,.067,.12,top,.14);
      B(pedra,px,top*.5,.145,.042,top,.021);
    }
    B(madeira,x,top,.067,w+.27,.12,.17);B(pedra,x,top+.07,.09,w+.42,.062,.22);
  }
  B(vinho,-.55,.305,.075,5.64,.61,.085);
  for(let i=0;i<13;i++)B(tijolo,-3.25+.45*i,.307,.128,.023,.58,.021);
  B(pedra,-.55,.617,.105,5.93,.07,.29);
  for(const x of [-3.30,-1.47,.38,2.20])B(madeira,x,2.015,.01,.070,2.73,.128);
  B(madeira,-.55,2.06,.01,5.53,.062,.115);
  for(const [x,w] of [[-1.33,9.76],[5.53,1.34]]){
    B(vinho,x,.155,.047,w,.31,.11);B(pedra,x,.325,.061,w,.033,.111);
  }
  B(madeira,-.55,4.07,.144,5.19,1.085,.18);
  for(const x of [-3.79,2.72])B(madeira,x,4.08,.108,.82,.72,.137);
  B(madeira,3.00,2.17,.095,.50,.315,.092);
  for(const x of arandelas){
    B(madeira,x,2.64,.087,.096,.39,.074);
    B(madeira,x,2.77,.166,.055,.044,.22);
    B("#ffdda0",x,2.62,.218,.149,.23,.145);
    B(madeira,x,2.757,.218,.22,.042,.22);
    B(madeira,x,2.488,.218,.178,.04,.176);
    for(const s of [-1,1])B(madeira,x+s*.078,2.62,.29,.016,.26,.016);
  }
  for(let i=0;i<18;i++){
    const cor=i%2?marfim:"#db5341",x=-3.53+i*.331;
    B(cor,x+.1655,3.39,.433,.332,.051,.91).rotation.x=.25;
    const ponta=cut(rua,cor,[[0,0],[.331,0],[.331,-.139],[.28,-.196],[.167,-.228],[.051,-.196],[0,-.139]],0,.017);
    ponta.position.set(x,3.29,.866);
  }
  B(madeira,4.2,3.02,.475,2.12,.108,1.03);
  B(telha,4.2,3.15,.48,2.27,.17,1.16).rotation.x=.17;
  B(marfim,4.2,3.02,1.026,2.26,.045,.045);
  for(const x of [3.4,5]){R(madeira,[x,2.65,.094],[x,2.98,.80],.035);D(marfim,x,2.944,.68,.092,.046);}
  // Sobrado e vizinhos fecham as laterais também para quem está na rua.
  B("#b9584c",0,6.35,-1.83,12.28,3.10,3.71);
  for(const y of [4.85,7.79,7.98])B(pedra,0,y,.035,12.45,.13,.28);
  for(let i=-2;i<=2;i++){
    const x=i*2.31;
    B(vinho,x,6.26,.074,1.50,1.96,.094);
    B(i%2?"#e8a573":"#58465f",x,6.26,.132,1.19,1.77,.047);
    for(const s of [-1,1]){
      B(madeira,x+s*.52,6.26,.184,.28,1.79,.072);
      for(let j=0;j<6;j++)B(vinho,x+s*.52,5.56+j*.26,.234,.26,.036,.049);
    }
    B(madeira,x,6.26,.177,.054,1.76,.04);
    B(madeira,x,6.50,.177,1.15,.043,.04);
    for(const y of [5.28,7.25])B(pedra,x,y,.158,1.71,.115,.31);
  }
  for(const s of [-1,1])for(let i=0;i<3;i++){
    const x=s*(8.16+i*4.04),h=5.5+(i%2)*1.18;
    B(["#927786","#7c7d8f","#cc8e76"][i],x,h/2,-1.9,4.04,h,3.81);
    B(madeira,x,1.33,.016,3.66,2.11,.05);
    for(const y of [3.1,h])B(pedra,x,y,.044,4.04,.109,.23);
    for(const d of [-.98,.98]){
      B(madeira,x+d,4.28,.058,.91,1.60,.071);
      B(i===1?"#b4857f":"#fbb077",x+d,4.28,.11,.78,1.47,.044);
      B(madeira,x+d,4.28,.137,.047,1.48,.035);
    }
  }
  // A via passa sob os dois viadutos ao fundo.
  for(const s of [-1,1]){
    B("#70596d",s*27.5,-.18,4.38,18,.12,9);
    B("#49354e",s*18.94,3.48,4.31,4.02,.57,22);
    for(const z of [1.38,7.36])B("#644d60",s*18.1,1.62,z,1.96,3.39,1.16);
    for(let j=-1;j<10;j++)B(madeira,s*17,4.04,j,.061,.79,.051);
    for(const y of [3.82,4.44])B(madeira,s*17,y,4,.071,.07,11);
    for(const z of [2.32,6.54])B("#c78d86",s*27,.02,z,16,.24,.19);
    for(let j=0;j<5;j++)B("#f6ce97",s*(20+j*3),-.106,4.45,1.44,.012,.075);
    for(const z of [.67,8.22]){
      for(let j=0;j<4;j++){
        const x=s*(22.9+3.62*j),h=5+.58*((j+1)%3);
        B(j%2?"#927997":"#b58991",x,h*.5,z,3.6,h,3.09);
        B("#644861",x,1.32,z+(z<2?1.55:-1.55),3.28,1.99,.026);
        for(let i=0;i<3;i++)B((i+j)%3?"#ffce94":"#db9781",x+i-1,1.33,z+(z<2?1.58:-1.58),.86,1.78,.03);
      }
    }
  }
  letreiros(arte);limites(arte);trens(arte);
}
