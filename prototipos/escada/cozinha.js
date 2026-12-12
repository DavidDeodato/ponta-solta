import * as T from "../../demo/assets/three.module.min.js";
import {grupo,por,face,solido} from "./formas.js";

// Cozinha vista da cadeira. O zero local é a altura dos olhos ao entrar na cena.
export function criarCozinha(raiz) {
  const casa=grupo(raiz,"Apartamento da irmã");
  const piso=-1.08, teto=1.69, fundo=-2.74;
  const madeira=0x984f43, cedro=0xb5664a, escuro=0x4c2c3a, vinho=0x793737;
  const ferro=0x362c41, latao=0xe2a660, linho=0xf3d3a1, jade=0x367571;
  let seed=187;
  const sorte=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
  function mapa(w,h,arte) {
    const c=document.createElement("canvas");
    c.width=w;c.height=h;arte(c.getContext("2d"),w,h);
    const tex=new T.CanvasTexture(c);
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    return tex;
  }
  function grao(g,w,h,n){
    for(let i=0;i<n;i++){
      g.fillStyle=i%2?"#29163320":"#ffeec424";
      g.fillRect(sorte()*w,sorte()*h,.5+sorte()*2,.5+sorte()*1.5);
    }
  }
  const fosco=map=>new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x675980});
  const aceso=map=>new T.MeshBasicMaterial({map,toneMapped:false,fog:false});

  // As peças de madeira, louça e folhagem formam uma malha. A paisagem
  // emissiva tem outra, independente da luz que incide sobre a mesa.
  const cubo=new T.BoxGeometry(), corpo=new T.CylinderGeometry(1,1,1,12);
  const folha=new T.IcosahedronGeometry(1,0);
  const v=new T.Vector3(),u=new T.Vector3(),q=new T.Quaternion();
  const eixo=new T.Vector3(0,1,0), cor=new T.Color(), m=new T.Matrix4(), normal=new T.Matrix3();
  function lote(mat) {
    const pos=[],norm=[],rgb=[],idx=[];
    function parte(geo,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,rot=null) {
      if(!rot)q.setFromEuler(new T.Euler(rx,ry,rz,"YXZ"));
      m.compose(u.set(x,y,z),rot||q,v.set(w,h,d));normal.getNormalMatrix(m);
      cor.setHex(c);
      const base=pos.length/3, attrs=geo.attributes;
      for(let i=0;i<attrs.position.count;i++){
        v.fromBufferAttribute(attrs.position,i).applyMatrix4(m);
        pos.push(v.x,v.y,v.z);
        v.fromBufferAttribute(attrs.normal,i).applyNormalMatrix(normal);
        norm.push(v.x,v.y,v.z);
        rgb.push(cor.r,cor.g,cor.b);
      }
      if(geo.index)for(const i of geo.index.array)idx.push(base+i);
      else for(let i=0;i<attrs.position.count;i++)idx.push(base+i);
    }
    function cabo(c,r,...pontos) {
      for(let i=1;i<pontos.length;i++){
        const a=pontos[i-1], b=pontos[i];
        v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
        const h=v.length();
        q.setFromUnitVectors(eixo,v.normalize());
        parte(corpo,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,h,r,0,0,0,q);
      }
    }
    function fechar(){
      const geo=new T.BufferGeometry();
      geo.setIndex(idx);
      for(const [nome,dados] of [["position",pos],["normal",norm],["color",rgb]])
        geo.setAttribute(nome,new T.Float32BufferAttribute(dados,3));
      solido(casa,geo,mat,0,0,0);
    }
    return {caixa:(...a)=>parte(cubo,...a),bola:(...a)=>parte(folha,...a),cabo,fechar};
  }
  const interior=lote(new T.MeshLambertMaterial({vertexColors:true,emissive:0x181123}));
  const rua=lote(new T.MeshBasicMaterial({vertexColors:true,fog:false}));
  const {caixa,bola,cabo}=interior;
  const disco=(c,x,y,z,r,h)=>cabo(c,r,[x,y-h/2,z],[x,y+h/2,z]);

  const reboco=mapa(768,768,(g,w,h)=>{
    const faixa=g.createLinearGradient(0,0,0,h);
    faixa.addColorStop(0,"#35605e");faixa.addColorStop(.30,"#709487");
    faixa.addColorStop(.68,"#50827a");faixa.addColorStop(1,"#325561");
    g.fillStyle=faixa;g.fillRect(0,0,w,h);
    for(let i=0;i<230;i++){
      g.fillStyle=i%2?"#ffeeba08":"#10164308";
      const x=sorte()*w,y=sorte()*h;
      g.beginPath();g.moveTo(x,y);g.lineTo(x+135,y+61);g.lineTo(x+56,y-87);g.fill();
    }
    g.fillStyle="#24414a";g.fillRect(0,451,w,317);
    for(let i=0;i<16;i++)for(let j=0;j<7;j++){
      const x=i*48,y=454+j*48;
      g.fillStyle=["#34746e","#35736c","#397c73","#457e72"][Math.floor(sorte()*4)];
      g.fillRect(x,y,46,46);
      g.fillStyle="#dbd8a547";g.fillRect(x+1,y+1,44,1.5);
      if(j===0){
        g.fillStyle="#e4b78188";g.beginPath();g.moveTo(x+23,y+8);
        g.lineTo(x+38,y+23);g.lineTo(x+23,y+38);g.lineTo(x+8,y+23);g.fill();
      }
    }
    g.fillStyle="#c98f67";g.fillRect(0,445,w,5);grao(g,w,h,26000);
  });
  reboco.wrapS=T.RepeatWrapping;
  const parede=fosco(reboco);
  function pano(x,z,w,ry=0,baixo=piso,alto=teto) {
    const obj=face(casa,parede,x,(baixo+alto)/2,z,w,alto-baixo);
    obj.rotation.y=ry;
    const uv=obj.geometry.attributes.uv;
    for(let i=0;i<4;i++){
      uv.setXY(i,(uv.getX(i)*w+x+2.46-w/2)/2.77,(baixo-piso+uv.getY(i)*(alto-baixo))/(teto-piso));
    }
  }
  // A janela, o pano central do relógio e o vão da porta estão na mesma parede.
  pano(-2.37,fundo,.18);
  pano(-1.34,fundo,1.88,0,piso,-.225);
  pano(-1.34,fundo,1.88,0,1.08,teto);
  pano(0,fundo,.80);
  pano(.86,fundo,.92,0,1.08,teto);
  pano(1.89,fundo,1.14);
  for(const lado of [-1,1]){
    pano(2.46*lado,-.34,4.8,-lado*Math.PI/2);
    caixa(escuro,2.44*lado,-1.017,-.34,.045,.126,4.8);
    caixa(madeira,2.43*lado,1.62,-.34,.065,.14,4.8);
  }
  pano(0,2.06,4.92,Math.PI);
  caixa(escuro,0,-1.017,-2.716,4.92,.126,.055);
  caixa(0x885f66,0,teto+.05,-.34,4.94,.10,4.82);
  const taco=mapa(512,512,(g,w,h)=>{
    g.fillStyle="#592f39";g.fillRect(0,0,w,h);
    for(let j=0;j<12;j++)for(let i=-1;i<4;i++){
      const x=i*128+(j%2)*64,y=j*h/12;
      g.fillStyle=["#a76a4b","#a46047","#985244","#a05b42"][Math.floor(4*sorte())];
      g.fillRect(x,y,126,h/12-1.5);
      for(let a=0;a<18;a++){
        g.fillStyle=a%2?"#ffba7f22":"#652f382d";
        g.fillRect(x+sorte()*57,y+sorte()*41,sorte()*70,1);
      }
    }
    grao(g,w,h,8200);
  });
  taco.wrapS=taco.wrapT=T.RepeatWrapping;taco.repeat.set(2,2);
  face(casa,fosco(taco),0,piso,-.34,4.92,4.8).rotation.x=-Math.PI/2;

  // Três distâncias de cidade. A ponte estaiada retoma o desenho da abertura.
  const ceu=mapa(1280,768,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,"#13163e");grad.addColorStop(.34,"#403e80");
    grad.addColorStop(.52,"#965a88");grad.addColorStop(.61,"#ffac86");grad.addColorStop(1,"#643f65");
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    for(let i=0;i<190;i++){
      g.fillStyle=i%2?"#f3bbce10":"#54417f1c";
      g.fillRect(sorte()*w,sorte()*450,sorte()*240,sorte()*9);
    }
    for(let k=0;k<2;k++)for(let x=0;x<w;){
      const dx=28+sorte()*60,y=272+k*62+sorte()*134;
      g.fillStyle=k?"#3c3560":"#6a527d";
      g.fillRect(x,y,dx,h);g.fillRect(x+9,y-9,dx*.5,14);g.fillRect(x+17,y-26,1.5,28);
      for(let i=5;i<dx-7;i+=12)for(let j=y+8;j<h;j+=15){
        g.fillStyle=sorte()>.68?"#ffcc8bbb":"#28295255";g.fillRect(x+i,j,6,9);
      }
      x+=dx+sorte()*12;
    }
    grao(g,w,h,18000);
  });
  face(casa,aceso(ceu),-4.77,1.08,-10.15,14,9.4);
  const ponte=0x242044;
  for(const lado of [-1,1]) {
    rua.cabo(ponte,.058,[-3.04-lado*.34,-1.03,-6.43],[-3.04+lado*.115,1.36,-6.43]);
    for(let i=1;i<6;i++)rua.cabo(0x32294f,.0075,
      [-3.04+.06*lado,1.19,-6.425],[-3.04+i*.245*lado,.072,-6.425]);
  }
  rua.caixa(ponte,-3.04,.04,-6.43,4.43,.079,.24);
  for(let i=0;i<14;i++)rua.caixa(0xffb878,-4.68+.244*i,.097,-6.308,.022,.016,.01);
  for(const [x,z,w,y] of [[-4.36,-5.55,1.12,1.48],[-3.76,-5.84,.62,.64],
    [-1.06,-5.12,.74,1.31],[-1.61,-5.56,.58,.68],[-2.7,-4.48,.68,-.09]]){
    rua.caixa(0x27244d,x,(y-2)/2,z,w,y+2,.59);
    rua.caixa(0x201f43,x,y+.045,z,w*.53,.09,.42);
    rua.caixa(0x201f43,x+.05,y+.155,z,.012,.31,.019);
    for(let dx=-w/2+.088;dx<w/2-.06;dx+=.144)for(let dy=y-.115;dy>-.56;dy-=.165){
      const r=sorte();
      rua.caixa(r<.22?0xffbb78:r<.32?0xdb8779:0x3d3965,x+dx,dy,z+.298,.066,.09,.01);
    }
  }
  // Vidro úmido, moldura de imbuia e chuva do lado de fora.
  caixa(cedro,-1.34,-.226,-2.66,2.07,.077,.25);
  caixa(escuro,-1.34,-.293,-2.679,1.96,.063,.128);
  for(const x of [-2.28,-.40,-.927]){
    caixa(escuro,x,.43,-2.715,.059,1.36,.091);
    caixa(0xcd8f65,x+.017,.43,-2.662,.011,1.36,.01);
  }
  for(const y of [1.075,.82])caixa(escuro,-1.34,y,-2.715,1.94,.05,.09);
  const vidro=mapa(640,384,(g,w,h)=>{
    g.fillStyle="#718bea12";g.fillRect(0,0,w,h);
    for(let i=0;i<840;i++){
      const x=sorte()*w,y=sorte()*h;
      g.fillStyle="#ddddff23";g.fillRect(x,y,1,1+sorte()*17);
      g.fillStyle="#fde4e54f";g.fillRect(x,y,1.6,2.3);
    }
  });
  face(casa,new T.MeshBasicMaterial({map:vidro,transparent:true,depthWrite:false}),-1.34,.427,-2.746,1.88,1.305);
  const tracos=[];
  for(let i=0;i<163;i++){
    const x=-2.86+sorte()*2.49,y=sorte()*2.25,z=-2.81-sorte()*.46;
    tracos.push(x,y,z,x-.009,y-.04-.065*sorte(),z);
  }
  const chuva=new T.BufferGeometry();
  chuva.setAttribute("position",new T.Float32BufferAttribute(tracos,3));
  const agua=new T.LineBasicMaterial({color:0xccdbff,transparent:true,opacity:.36,depthWrite:false});
  const pingos=[0,1].map(()=>por(casa,new T.LineSegments(chuva,agua),0,0,0));
  for(const l of pingos)l.raycast=()=>{};

  // A porta entreaberta deixa uma lâmina de luz do corredor no batente.
  for(const x of [.398,1.32]){
    caixa(escuro,x,.02,-2.728,.093,2.21,.186);
    caixa(cedro,x,.02,-2.626,.101,2.21,.032);
  }
  caixa(cedro,.86,1.095,-2.67,1.03,.10,.109);
  rua.caixa(0xd88a61,.86,-.02,-2.843,1.27,2.43,.048);
  rua.caixa(0xffcf8c,.492,-.01,-2.816,.151,2.20,.031);
  const ang=.253;
  function porta(c,x,y,z,w,h,d){
    caixa(c,1.279+x*Math.cos(ang)+z*Math.sin(ang),y,-2.694-x*Math.sin(ang)+z*Math.cos(ang),w,h,d,0,ang);
  }
  porta(vinho,-.405,-.008,0,.81,2.114,.058);
  for(const y of [-.566,.512]){
    porta(escuro,-.404,y,.033,.635,.805,.019);
    porta(0xa05243,-.404,y,.046,.592,.77,.023);
    porta(0x8f433c,-.404,y,.063,.515,.698,.016);
  }
  porta(latao,-.726,-.012,.042,.095,.18,.021);
  porta(ferro,-.726,-.052,.057,.018,.036,.014);
  porta(latao,-.726,.028,.082,.041,.04,.075);
  porta(latao,-.676,.028,.124,.149,.028,.03);

  // A sacola de pano e o avental ficaram no mesmo cabide da manhã.
  caixa(escuro,1.875,.604,-2.686,.856,.14,.055);
  for(const x of [1.561,1.77,1.98,2.19]) {
    cabo(latao,.011,[x,.613,-2.66],[x,.57,-2.594],[x,.615,-2.582]);
  }
  cabo(linho,.009,[1.688,.356,-2.58],[1.77,.602,-2.576],[1.862,.363,-2.58]);
  caixa(0xeec299,1.775,.228,-2.568,.245,.298,.075,0,0,.068);
  caixa(0xe09471,1.783,.333,-2.524,.242,.022,.016,0,0,.068);
  for(let i=0;i<6;i++){
    const x=2.082+.04*i;
    cabo(i%2?0xc05640:0x91333b,.039,[x,-.045+Math.sin(i*3)*.037,-2.566],
      [x,.328,-2.57],[2.19+(x-2.19)*.4,.585,-2.59]);
  }

  function planta(x,y,z,r) {
    disco(0xb75138,x,y+r*.64,z,r*.86,r*1.28);
    disco(0xe2935a,x,y+r*1.19,z,r,r*.20);
    disco(0x362536,x,y+r*1.31,z,r*.78,r*.05);
    for(let i=0;i<10;i++){
      const a=i*2.4,h=r*(2.0+(i%3)*.56), dx=Math.sin(a),dz=Math.cos(a);
      cabo(0x506837,r*.035,[x,y+r,z],[x+dx*r*.77,y+h,z+dz*r*.77]);
      bola([0x8b9846,0x496934,0x748942][i%3],x+dx*r*.96,y+h,z+dz*r*.96,
        r*.42,r*.88,r*.199,.58,a,.16);
    }
  }
  planta(-1.991,-.183,-2.599,.133);
  planta(-.591,-.183,-2.588,.072);
  // Aparador, livros, abajur e uma jiboia pendente.
  caixa(madeira,1.94,-.68,-2.444,.954,.718,.486);
  caixa(cedro,1.94,-.301,-2.436,1.022,.074,.547);
  for(const x of [1.713,2.169]) {
    caixa(vinho,x,-.674,-2.19,.44,.622,.027);
    caixa(0xb16549,x,-.674,-2.172,.397,.57,.021);
    bola(latao,x,-.527,-2.142,.03,.03,.023);
  }
  for(let i=0;i<3;i++){
    const y=-.243+.049*i;
    caixa([jade,vinho,0xcb8453][i],2.139,y,-2.359,.306,.046,.224,0,i*.105);
    caixa(linho,2.139,y,-2.348,.288,.028,.213,0,i*.105);
  }
  planta(2.115,-.12,-2.34,.082);
  montarPrateleira();
  function montarPrateleira(){
    caixa(cedro,2.123,.954,-2.547,.637,.057,.354);
    planta(2.106,.985,-2.55,.122);
    for(let j=0;j<2;j++)for(let i=0;i<8;i++){
      const x=2.055+.188*j+.025*Math.sin(i*.81), y=1.105-i*.062;
      cabo(0x506334,.005,[x,y+.035,-2.37],[x,y-.035,-2.37]);
      bola(i%2?0x78943e:0x97a843,x+.036*(i%2?1:-1),y,-2.369,.042,.065,.016,.12,.03,i%2?-.61:.61);
    }
  }
  disco(escuro,1.638,-.248,-2.373,.129,.035);
  disco(latao,1.638,-.115,-2.373,.018,.264);
  bola(0x476864,1.638,-.14,-2.373,.083,.115,.083);
  const cupula=mapa(256,128,(g,w,h)=>{
    const f=g.createLinearGradient(0,0,0,h);
    f.addColorStop(0,"#cc6340");f.addColorStop(.62,"#ffd988");f.addColorStop(1,"#ffa850");
    g.fillStyle=f;g.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=8){g.fillStyle="#9c382b3e";g.fillRect(x,0,2,h);}
    grao(g,w,h,1700);
  });
  solido(casa,new T.CylinderGeometry(.10,.178,.194,32),aceso(cupula),1.638,.098,-2.373);
  disco(latao,1.638,.197,-2.373,.106,.009);
  disco(escuro,1.638,-.002,-2.373,.181,.009);
  por(casa,new T.PointLight(0xffa35c,.79,1.54,2),1.608,.095,-2.319);
  const brilho=mapa(128,128,(g,w,h)=>{
    const rad=g.createRadialGradient(64,64,0,64,64,64);
    rad.addColorStop(0,"#ffdc93aa");rad.addColorStop(.49,"#ff7f422e");rad.addColorStop(1,"#ff7a4300");
    g.fillStyle=rad;g.fillRect(0,0,w,h);
  });
  const aura=por(casa,new T.Sprite(new T.SpriteMaterial({map:brilho,blending:T.AdditiveBlending,depthWrite:false})),1.57,.071,-2.23);
  aura.scale.set(.91,.86,1);aura.raycast=()=>{};

  // Relógio de dezesseis lados. O ponteiro curto aponta para oito, o longo para doze.
  const mostrador=mapa(384,384,(g,w,h)=>{
    const grad=g.createLinearGradient(0,90,w,270);
    grad.addColorStop(0,"#c18ca3");grad.addColorStop(1,"#ffe3ad");
    g.fillStyle=grad;g.fillRect(0,0,w,h);grao(g,w,h,6300);
    g.translate(192,192);g.fillStyle="#42283d";
    for(let i=0;i<12;i++){
      g.fillRect(-3.3,-175,6.6,i%3===0?26:19);g.rotate(Math.PI/6);
    }
    g.fillRect(-5,-136,10,147);
    g.rotate(-Math.PI*2/3);g.fillRect(-8,-96,16,108);
    g.beginPath();g.arc(0,0,12,0,Math.PI*2);g.fill();
  });
  const hr=.331;
  cabo(escuro,.233,[0,hr,-2.732],[0,hr,-2.649]);
  cabo(latao,.22,[0,hr,-2.647],[0,hr,-2.632]);
  cabo(ferro,.204,[0,hr,-2.634],[0,hr,-2.621]);
  const rel=solido(casa,new T.CircleGeometry(.191,16),aceso(mostrador),0,hr,-2.618);
  rel.name="Oito horas";
  const penumbra=mapa(128,128,(g,w,h)=>{
    const f=g.createRadialGradient(64,64,0,64,64,64);
    f.addColorStop(0,"#130c25dd");f.addColorStop(.62,"#180f2bba");f.addColorStop(1,"#180f2b00");
    g.fillStyle=f;g.fillRect(0,0,w,h);
  });
  face(casa,new T.MeshBasicMaterial({map:penumbra,transparent:true,depthWrite:false}),-.043,.30,-2.736,.694,.695);

  // A cozinha segue pelas paredes laterais e atrás da cadeira em VR.
  caixa(madeira,-2.139,-.66,-.171,.613,.826,2.93);
  caixa(0xd99d78,-2.116,-.226,-.171,.676,.062,2.97);
  for(let i=0;i<6;i++){
    const z=-1.38+.479*i;
    caixa(cedro,-1.812,-.661,z,.047,.706,.452);
    caixa(latao,-1.78,-.418,z,.031,.03,.122);
  }
  caixa(ferro,-2.094,-.19,-.704,.534,.035,.811);
  for(const x of [-2.212,-1.974])for(const z of [-.897,-.497])disco(0x66536a,x,-.164,z,.102,.018);
  disco(0x988290,-1.972,-.068,-.897,.132,.174);
  disco(ferro,-1.972,.028,-.897,.14,.016);
  disco(ferro,-1.972,.052,-.897,.03,.043);
  for(const z of [-1.06,-.734])caixa(ferro,-1.972,-.043,z,.057,.039,.115);
  caixa(0x534457,-2.153,.836,-.704,.609,.142,.88);
  caixa(0x766373,-2.298,1.3,-.704,.32,.793,.484);
  planta(-2.172,-.194,-1.399,.10);
  disco(linho,-1.974,-.159,.018,.153,.072);
  for(let j=0;j<5;j++)bola(j%2?0xd54b36:0xffb43d,-1.976+.076*Math.sin(j*2),-.087+j*.012,.018+.071*Math.cos(j*3),.056,.054,.053);
  for(const z of [.475,1.01]){
    caixa(madeira,-2.266,.951,z,.351,.788,.522);
    caixa(cedro,-2.08,.951,z,.033,.733,.471);
    caixa(latao,-2.056,.726,z,.044,.143,.021);
  }
  caixa(madeira,-.439,-.674,1.761,2.951,.805,.569);
  caixa(0xd3a180,-.254,-.224,1.748,3.33,.076,.613);
  for(let i=0;i<6;i++){
    caixa(cedro,-1.616+.522*i,-.651,1.473,.496,.704,.042);
    caixa(latao,-1.616+.522*i,-.356,1.432,.121,.024,.046);
  }
  caixa(0x665566,-.37,-.183,1.736,.82,.016,.429);
  caixa(ferro,-.37,-.173,1.736,.745,.012,.354);
  cabo(0xc5abab,.019,[-.37,-.18,1.982],[-.37,.068,1.982],[-.37,.113,1.935],[-.37,.113,1.817],[-.37,.062,1.817]);
  montarArmarios();
  function montarArmarios(){
    caixa(cedro,-.04,.618,1.922,1.86,.054,.26);
    for(let i=0;i<7;i++){
      const x=-.766+i*.211;
      disco(i%2?linho:jade,x,.741,1.907,.071,.188);
      disco(escuro,x,.838,1.907,.077,.022);
    }
    caixa(0x93aa9d,1.837,-.097,1.664,.779,1.9,.731);
    caixa(0xd5c5a7,1.837,.55,1.261,.746,.554,.079);
    caixa(0xb8b8a0,1.837,-.40,1.261,.746,1.268,.079);
    for(const y of [.38,.095])caixa(ferro,1.622,y,1.197,.204,.039,.062);
    caixa(linho,1.988,.539,1.214,.226,.31,.01,0,0,.101);
    for(const y of [.619,.565,.52,.489])caixa(vinho,1.99,y,1.204,.144,.007,.014,0,0,.101);
    bola(0xca5137,2.025,.683,1.194,.031,.031,.02);
    for(const y of [-.66,-.28,.11,.52,.91])caixa(cedro,2.292,y,.137,.317,.055,1.2);
    for(const z of [-.449,.723])caixa(madeira,2.295,.14,z,.331,1.599,.046);
    for(let i=0;i<28;i++){
      const y=i<14?-.51:.257,z=-.351+(i%14)*.064;
      caixa([vinho,ferro,jade,linho,cedro][i%5],2.295,y,z,.236,.204+sorte()*.081,.059);
    }
    planta(2.301,.553,.302,.089);
    planta(2.28,-.248,-.128,.083);
  }
  interior.fechar();rua.fechar();
  cubo.dispose();corpo.dispose();folha.dispose();
  function atualizar(t) {
    pingos[0].position.y=-.42-(t*2.48%2.25);
    pingos[1].position.y=pingos[0].position.y+2.25;
    aura.material.opacity=.53+.012*Math.cos(t*2.34);
  }
  atualizar(0);
  return {atualizar};
}
