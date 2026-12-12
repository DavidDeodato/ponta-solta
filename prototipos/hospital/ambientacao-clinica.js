import * as T from "../../demo/assets/three.module.min.js";

const BORDA="#534762", PAINEL="#756884", VINIL="#55465f";
const CREME="#e3c9af", METAL="#b0a1b4", MENTA="#a7d2bf";

export const grelhaDaSala=new T.Vector3(-5.77,2.68,-6.14);

export function criarArDaSala(audio){
  // Ruído filtrado e duas frequências do ventilador. A emenda do loop é suave.
  const duracao=3, buffer=audio.createBuffer(1,audio.sampleRate*duracao,audio.sampleRate);
  const canal=buffer.getChannelData(0);
  let ruido=0,vento=0;
  for(let i=0;i<canal.length;i++){
    const t=i/audio.sampleRate;
    ruido+=(Math.random()*2-1-ruido)*.061;
    vento+=(ruido-vento)*.011;
    const emenda=Math.min(1,i/320,(canal.length-1-i)/320);
    const motor=.021*Math.sin(t*Math.PI*96)+.008*Math.sin(t*Math.PI*192);
    canal[i]=emenda*(vento*.30+motor)*(.89+.11*Math.sin(t*Math.PI*2/3));
  }
  const fonte=audio.createBufferSource();
  fonte.buffer=buffer;fonte.loop=true;
  return fonte;
}

export function montarAmbientacaoClinica(scene,{box,rod,tubo,led,emit}){
  montarJardimDaAla({box,emit});
  montarPostoDeHigiene({box,emit});
  // A marcenaria fica rente à parede e mantém as zonas de circulação livres.
  box(BORDA,-3.278,1.93,-.87,.080,.395,1.51);
  box(PAINEL,-3.226,1.93,-.87,.029,.377,1.485);
  // Corrimão contínuo com retornos à parede: a pessoa pode apoiar a mão
  // ao sair da poltrona. As pontas não avançam na passagem da porta.
  tubo("#ae9793",[[-3.30,.922,2.69],[-3.235,.922,2.67],[-3.211,.922,2.59],
    [-3.211,.922,1.67],[-3.211,.922,.43],[-3.211,.922,-.84],[-3.211,.922,-1.94],
    [-3.232,.922,-2.01],[-3.30,.922,-2.03]],.031,28);
  for(const z of [-1.78,-.48,.83,2.36]){
    rod("#796778",[-3.308,.826,z],[-3.23,.825,z],.014);
    rod("#796778",[-3.23,.825,z],[-3.213,.905,z],.014);
  }
  box(BORDA,-2.77,.110,-3.124,.37,.19,.07);
  box(VINIL,-2.77,.515,-3.141,.37,.62,.033);
  box(METAL,-2.77,.734,-3.112,.12,.026,.016);
  prepararMesaDoLeito(emit,tubo);
  for(const x of [-.812,-.474]){
    box("#837389",x,.23,.71,.024,.087,.033);
    rod(BORDA,[x-.018,.087,.71],[x+.018,.087,.71],.043);
  }
  // Faixa de contraste em torno do piso vinílico e painéis de serviço rebaixados.
  for(const z of [-3.83,-4.32,-4.81,-5.30]){
    box(BORDA,-.915,.75,z,.044,1.28,.469);
    box("#897e97",-.937,.77,z,.018,1.13,.405);
    box("#60556e",-.950,.944,z,.011,.058,.311);
    box("#a89aac",-.951,.185,z,.025,.029,.378);
  }
  for(const x of [-3.74,-3.27,-2.80,-2.33,-1.86,-1.39]){
    box(BORDA,x,2.833,-5.535,.458,.234,.13);
    box("#665775",x,2.81,-5.445,.420,.154,.035);
  }
  box(BORDA,-3.43,.29,-3.40,.59,.52,.037);
  box("#837190",-3.43,.30,-3.421,.542,.46,.008);
  for(const x of [-3.73,-2.92,-2.11,-1.30]){
    box("#806c85",x,.016,-5.37,.038,.018,.08);
  }
  // Gavetas e material do posto, fora do volume de mão do cartucho.
  box(BORDA,-5.11,1.542,-6.154,1.40,.82,.098);
  box("#6a5b75",-5.11,1.542,-6.089,1.34,.77,.02);
  for(const y of [1.175,1.58,1.912]){
    box("#a38da2",-5.11,y,-6.035,1.41,.034,.15);
    box(CREME,-5.11,y+.014,-5.952,1.41,.017,.01);
  }
  for(let i=0;i<8;i++){
    const x=-5.676+.148*i,cor=[PAINEL,MENTA,"#ad7881","#b1a1ac"][i%4];
    box(cor,x,1.317,-6.012,.113,.263,.104,0,0,(i%3-1)*.06);
    box(CREME,x,1.396,-5.957,.063,.033,.008,0,0,(i%3-1)*.06);
  }
  for(const [x,w,cor] of [[-5.55,.28,"#5e556d"],[-5.22,.24,"#7e677e"],[-4.78,.45,"#9b7e89"]]){
    box(cor,x,1.675,-6.021,w,.165,.135);
    box(CREME,x,1.679,-5.948,w*.44,.025,.006);
    box("#54475f",x,1.759,-6.021,w+.019,.025,.154);
  }
  for(const z of [-4.04,-4.53,-5.02]){
    box("#4c4059",-8.07,1.11,z,.106,1.30,.465);
    box("#675878",-8.011,1.12,z,.015,1.24,.419);
    box("#41384e",-7.999,.95,z,.024,.040,.182);
    box("#ab95aa",-7.979,.95,z,.020,.021,.139);
    box("#a595aa",-7.990,1.58,z,.011,.044,.325);
  }
  box("#726177",-8.091,.467,-4.53,.055,.067,1.43);
  // Feixe de cabos atrás do monitor. A passagem e a frente da bandeja ficam livres.
  for(const dx of [-.06,0,.06]){
    tubo("#42384d",[[-7.40+dx,1.41,-5.428],[-7.40+dx,1.18,-5.51],
      [-7.28+dx,1.053,-5.665],[-7.28+dx,1.035,-5.773]],.011,10);
  }
  box("#514555",-7.23,1.052,-5.788,.31,.12,.052);
  for(let i=0;i<5;i++){
    const x=-7.371+i*.065;
    box("#807180",x,.848,-5.286,.040,.081,.009);
    box("#b7a4a6",x,.867,-5.279,.022,.009,.009);
  }
  box(BORDA,-5.94,2.78,-4.89,2.66,.176,.31);
  box("#8b748a",-5.94,2.75,-4.89,2.68,.032,.33);
  led("#ffe1b8",-5.94,2.729,-4.89,2.52,.009,.18);
  box("#54485d",grelhaDaSala.x,grelhaDaSala.y,grelhaDaSala.z,.48,.19,.060);
  for(let i=0;i<4;i++){
    box("#947e92",grelhaDaSala.x,grelhaDaSala.y+.06-.04*i,grelhaDaSala.z+.034,.43,.017,.016);
  }
  instalarExames(scene,box,rod);
  instalarPlacas(scene);
  instalarLuzIndireta(scene);
  return instalarSinais(scene);
}

// O microscópio e o quadro acompanham a sala em todas as etapas. A mesa
// auxiliar fica no recuo entre o painel de madeira e as pastas, fora da
// curva que a médica faz para se posicionar ao lado do paciente.
function instalarExames(scene,box,rod){
  const sombra='#392e47', violeta='#756180', ameixa='#564364', marfim='#efc1ad';
  const bronze='#ad776c', metal='#b198ad';
  const x=-6.296, z=-6.044;
  box(sombra,x,.060,z,.58,.104,.243);
  box(ameixa,x,.494,z,.627,.802,.283);
  for(const y of [.238,.490,.742]) {
    box(violeta,x,y,z+.15,.596,.237,.031);
    box(sombra,x,y+.03,z+.17,.166,.029,.01);
    box(metal,x,y+.034,z+.18,.126,.018,.016);
  }
  box(bronze,x,.904,z,.69,.035,.334);
  box(marfim,x,.948,z,.70,.060,.34);
  const X=u=>x+(u-1.029)*.86, Z=v=>z+(v-.636)*.85;
  const placa=(cor,u,y,v,w,h,d)=>box(cor,X(u),y,Z(v),w*.86,h,d*.85);
  const ponto=([u,y,v])=>[X(u),y,Z(v)];
  const haste=(cor,a,b,r)=>rod(cor,ponto(a),ponto(b),r*.87);
  function eixo(cor,u,y,v,r,h,deitado=false){
    const dy=deitado?0:h/2,dz=deitado?h/2:0;
    haste(cor,[u,y-dy,v-dz],[u,y+dy,v+dz],r);
  }
  placa(ameixa,.875,1.003,.673,.293,.039,.216);
  placa(sombra,.875,1.033,.673,.240,.036,.188);
  haste(violeta,[.979,1.03,.666],[1.005,1.263,.666],.033);
  haste(violeta,[1.005,1.263,.666],[.867,1.326,.666],.032);
  placa(sombra,.876,1.157,.667,.188,.023,.158);
  placa(metal,.854,1.172,.681,.095,.01,.068);
  for(const z of [.626,.706]) {
    eixo(sombra,.989,1.214,z,.049,.048,true);
    eixo(metal,.989,1.214,z+.026,.031,.011,true);
    eixo(ameixa,.989,1.214,z+.034,.019,.009,true);
  }
  eixo(metal,.857,1.265,.667,.032,.109);
  eixo(sombra,.857,1.235,.667,.051,.024);
  haste(metal,[.827,1.228,.667],[.810,1.193,.667],.011);
  eixo(bronze,.856,1.209,.667,.014,.034);
  placa(violeta,.86,1.337,.667,.108,.086,.091);
  haste(sombra,[.846,1.353,.667],[.781,1.458,.667],.025);
  haste(metal,[.785,1.449,.667],[.775,1.465,.667],.030);
  haste(ameixa,[.775,1.465,.667],[.763,1.484,.667],.031);
  for(let j=0;j<3;j++) {
    placa(['#93657a',violeta,ameixa][j],1.231,.996+j*.038,.620,.203,.036,.187);
    placa('#bba2b0',1.243,.997+j*.038,.712,.178,.023,.011);
  }

  box(sombra,x,1.654,-6.205,.670,.781,.076);
  box(bronze,x,1.654,-6.162,.642,.753,.011);
  box(ameixa,x,1.654,-6.156,.635,.746,.011);
  const tela=document.createElement("canvas");
  const w=tela.width=600,h=tela.height=712,g=tela.getContext('2d');
  const mapa=new T.CanvasTexture(tela);
  mapa.colorSpace=T.SRGBColorSpace;
  const painel=new T.Mesh(new T.PlaneGeometry(.596,.707),new T.MeshBasicMaterial({map:mapa}));
  painel.name='Paisagem da Estação';
  painel.position.set(x,1.654,-6.149);
  scene.add(painel);
  function linha(g,cor,l,...pontos) {
    g.strokeStyle=cor; g.lineWidth=l; g.lineCap='round'; g.lineJoin='round'; g.beginPath();
    g.moveTo(...pontos[0]);
    for (const ponto of pontos.slice(1)) g.lineTo(...ponto);
    g.stroke();
  }
  function paisagem(noite){
    const ceu=g.createLinearGradient(0,0,40,h*.89);
    ceu.addColorStop(0,noite?'#39365c':'#bd7e84');
    ceu.addColorStop(.65,noite?'#856a93':'#f3ad7e');
    ceu.addColorStop(1,noite?'#b77e88':'#ffd59e');
    g.fillStyle=ceu;g.fillRect(0,0,w,h);
    g.fillStyle=noite?'#e3bfbe':'#ffdf9e';
    g.beginPath();g.arc(noite?168:350,noite?143:354,noite?55:141,0,Math.PI*2);g.fill();
    if(noite)for(let i=0;i<18;i++) {
      g.fillStyle=i%2?'#ffddc2':'#cfa5ba';g.fillRect((i*97)%577,20+(i*137)%284,4,4);
    }
    for(let i=0;i<13;i++) {
      const y=346+(i*83)%195;
      g.fillStyle=noite?'#685575':'#d38a78';g.fillRect(54*i-26,y,48,h-y);
    }
    for(let i=0;i<8;i++) {
      const y=449+(i*39)%123;
      g.fillStyle=noite?'#514368':'#ac7078';g.fillRect(84*i-35,y,79,h-y);
      g.fillRect(84*i-23,y-15,52,22);
      if(noite)for(let j=0;j<4;j++)if((i+j)%3) {
        g.fillStyle='#e7b291';g.fillRect(84*i-21,y+20+22*j,41,9);
      }
    }
    const ponte=noite?'#373054':'#815366';
    for (const x of [219,410]) {
      for(let j=-4;j<=4;j++) linha(g,ponte,3,[x,295],[x+j*56,588]);
      linha(g,ponte,17,[x-8,247],[x+24,709]);
      linha(g,ponte,17,[x+8,247],[x-24,709]);
    }
    linha(g,ponte,29,[-5,594],[614,594]);
    g.fillStyle=noite?'#3c3656':'#79516a';g.fillRect(0,667,w,62);
    // Um pendente, a árvore e as linhas da ponte enquadram o pôr do sol.
    linha(g,ponte,7,[98,14],[98,174]);
    g.beginPath();g.moveTo(34,221);g.quadraticCurveTo(98,116,162,221);g.closePath();g.fill();
    linha(g,ponte,16,[98,160],[98,181]);
    linha(g,ponte,28,[581,698],[552,360],[555,166]);
    linha(g,ponte,15,[555,349],[502,275],[493,199]);
    linha(g,ponte,9,[555,257],[612,196]);
    for(const [x,y,r] of [[581,168,128],[533,106,87],[494,191,69],[571,251,58]]){
      g.beginPath();
      for(let j=0;j<9;j++){
        const angulo=j*Math.PI*2/9,distancia=r*(1+.13*Math.sin(j*3.62));
        g.lineTo(x+distancia*Math.cos(angulo),y+distancia*.78*Math.sin(angulo));
      }
      g.closePath();g.fill();
    }
    g.fillRect(0,0,w,41);
    g.fillRect(0,0,24,h); g.fillRect(w-24,0,24,h);
    mapa.needsUpdate=true;
  }
  paisagem(false);
  painel.userData.anoitecer=()=>paisagem(true);
}

// Painéis de linóleo recortado. As três placas compõem uma paisagem ao lado
// do leito; o relevo é raso o bastante para deixar livre a faixa de circulação.
function montarJardimDaAla({box,emit}){
  const baseZ=-.10,centroY=1.83;
  function recorte(forma,cor,x,zc){
    const geo=new T.ShapeGeometry(forma,8);
    emit(geo,cor,x,centroY,zc,1,1,1,0,-Math.PI/2);
    geo.dispose();
  }
  const papel=["#d5bcab","#d6c3ae","#cfb6a8"];
  for(let i=0;i<3;i++){
    const z=baseZ+(i-1)*.71;
    box("#776579",3.315,centroY-.012,z,.052,.94,.686);
    box(papel[i],3.278,centroY,z,.045,.90,.663);
    const serra=new T.Shape();
    serra.moveTo(-.331,-.11+.025*i);serra.bezierCurveTo(-.20,.07,.08,-.19,.331,-.03*i);
    serra.lineTo(.331,-.447);serra.lineTo(-.331,-.447);serra.closePath();
    recorte(serra,"#a58b9c",3.253,z);
    const morro=new T.Shape();
    morro.moveTo(-.331,-.21);morro.bezierCurveTo(-.18,-.30,.08,-.02-i*.05,.331,-.21);
    morro.lineTo(.331,-.447);morro.lineTo(-.331,-.447);morro.closePath();
    recorte(morro,"#776982",3.251,z);
    const ramo=new T.Shape();
    ramo.moveTo(-.155,-.447);ramo.quadraticCurveTo(-.12,-.12,.13,.24);
    ramo.quadraticCurveTo(-.065,-.12,-.122,-.447);ramo.closePath();
    recorte(ramo,"#596b6b",3.249,z);
    for(let k=0;k<5;k++){
      const v=k/5,y=-.32+v*.53,cz=-.12+v*.239,l=k%2===0?-1:1;
      const folha=new T.Shape();folha.moveTo(cz,y);
      folha.quadraticCurveTo(cz+l*.112,y+.025,cz+l*(.15-.035*v),y+.136);
      folha.quadraticCurveTo(cz+l*.041,y+.14,cz,y);folha.closePath();
      recorte(folha,"#647d76",3.247,z);
    }
    if(i===1){
      const sol=new T.Shape();sol.absarc(-.127,.235,.115,0,Math.PI*2,false);
      recorte(sol,"#c48c72",3.253,z);
    }
  }
}

function montarPostoDeHigiene({box,emit}){
  // Dispenser junto à saída: corpo esmaltado, visor estreito, bico e bandeja.
  const z=-2.48;
  box("#73697d",-3.294,1.24,z,.055,.38,.197);
  function caixaCurva(cor,x,y,w,h,r,prof){
    const s=new T.Shape(),a=w/2,b=h/2;
    s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);
    s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);
    s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
    const geo=new T.ExtrudeGeometry(s,{depth:prof,bevelEnabled:false,curveSegments:4});
    emit(geo,cor,x,y,z,1,1,1,0,Math.PI/2);geo.dispose();
  }
  caixaCurva("#dbcdbf",-3.268,1.249,.181,.298,.039,.091);
  caixaCurva("#77898b",-3.175,1.26,.043,.142,.020,.004);
  caixaCurva("#9ab3a3",-3.169,1.234,.030,.074,.011,.003);
  box("#564859",-3.209,1.082,z,.050,.038,.045);
  box("#b5a1ae",-3.216,.934,z,.18,.018,.175);
  box("#8c778c",-3.132,.947,z,.012,.023,.17);
}

function prepararMesaDoLeito(emit,tubo){
  const forma=new T.Shape();
  const w=.062,h=.098,r=.017;
  forma.moveTo(-w+r,-h);forma.lineTo(w-r,-h);
  forma.quadraticCurveTo(w,-h,w,-h+r);forma.lineTo(w,h-r);
  forma.quadraticCurveTo(w,h,w-r,h);forma.lineTo(-w+r,h);
  forma.quadraticCurveTo(-w,h,-w,h-r);forma.lineTo(-w,-h+r);
  forma.quadraticCurveTo(-w,-h,-w+r,-h);
  const base=new T.ExtrudeGeometry(forma,{depth:.0015,bevelEnabled:false,curveSegments:4});
  base.rotateX(-Math.PI/2);base.rotateY(-.18);
  emit(base,"#a292a0",-.23,1.1092,1,1,1,1);
  base.dispose();
  function borda(pontos){
    const y=1.113;
    tubo("#746174",pontos.map(([x,z])=>[-.23+x*Math.cos(.18)-z*Math.sin(.18),y,1+z*Math.cos(.18)+x*Math.sin(.18)]),.0032,12);
  }
  borda([[-.055,.076],[-.058,.040],[-.058,-.067],[-.050,-.089],[-.030,-.094],[0,-.094],[.030,-.094],[.050,-.089],[.058,-.067],[.058,.040],[.055,.076]]);
  // A frente fica aberta para entrar com a mão por baixo do celular.
  const saco=new T.BufferGeometry();
  const aros=[
    [0, .097,.044, 0],
    [.030,.110,.053,.004],
    [.105,.103,.047,-.003],
    [.164,.092,.030,.006],
    [.183,.086,.010,.009],
  ];
  const vertices=[], faces=[];
  for(const [y,x,z,desvio] of aros)vertices.push(
    -x*.83+desvio,y,z, x*.88+desvio,y,z*.94,
    x+desvio,y,z*.45, x*.91+desvio,y,-z*.74,
    -x*.80+desvio,y,-z, -x+desvio,y,-z*.48,
  );
  for(let i=0;i<aros.length-1;i++)for(let k=0;k<6;k++){
    const a=i*6+k,b=i*6+(k+1)%6;
    faces.push(a,b,b+6,a,b+6,a+6);
  }
  // Tampa dobrada e selada.
  for(let i=1;i<5;i++)faces.push(24,24+i,25+i);
  saco.setAttribute("position",new T.Float32BufferAttribute(vertices,3));saco.setIndex(faces);
  saco.computeVertexNormals();
  emit(saco,"#d7b792",-.572,1.110,.863,1,1,1,0,.09);
  saco.dispose();
  for(const z of [.850,.878]){
    tubo("#6b596a",[[-.625,1.286,z],[-.618,1.315,z],[-.591,1.333,z],
      [-.557,1.332,z],[-.528,1.313,z],[-.518,1.288,z]],.0042,9);
  }
  tubo("#997480",[[-.645,1.283,.896],[-.592,1.287,.897],
    [-.534,1.287,.895],[-.492,1.282,.894]],.0037,7);
}

function instalarLuzIndireta(scene){
  const tela=document.createElement("canvas");
  tela.width=256;tela.height=128;
  const g=tela.getContext("2d");
  for(const [i,cor,borda] of [[0,"rgba(51,35,57,.38)","rgba(51,35,57,0)"],
    [1,"rgba(255,203,141,.27)","rgba(255,203,141,0)"]]){
    const x=64+i*128, luz=g.createRadialGradient(x,64,0,x,64,59);
    luz.addColorStop(0,cor);luz.addColorStop(.48,cor);luz.addColorStop(1,borda);
    g.fillStyle=luz;g.fillRect(i*128,0,128,128);
  }
  const atlas=new T.CanvasTexture(tela);atlas.colorSpace=T.SRGBColorSpace;
  const pos=[],uv=[],matriz=new T.Matrix4(),v=new T.Vector3();
  for(const [x,y,z,w,h,giro,mapa] of [
    [-.572,1.110,.864,.355,.208,-Math.PI/2,0],
    [-7.39,.012,-5.38,1.6,.96,-Math.PI/2,0],
    [-7.39,.978,-5.42,.86,.51,-Math.PI/2,1],
    [-7.42,2.06,-6.121,1.87,1.28,0,1],
  ]){
    matriz.makeRotationX(giro).setPosition(x,y,z);
    const pontos=[[-.5,-.5,0,0],[.5,-.5,1,0],[.5,.5,1,1],[-.5,.5,0,1]];
    for(const j of [0,1,2,0,2,3]){
      const [a,b,u,v0]=pontos[j];
      v.set(a*w,b*h,0).applyMatrix4(matriz);
      pos.push(...v);uv.push((mapa+u)/2,v0);
    }
  }
  const geometria=new T.BufferGeometry();
  geometria.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  geometria.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  const luz=new T.Mesh(geometria,new T.MeshBasicMaterial({map:atlas,transparent:true,depthWrite:false}));
  luz.name="Luz indireta e sombras de contato";
  scene.add(luz);
}

function instalarPlacas(scene){
  // Um único atlas e uma malha para as placas nos três espaços.
  const diretorio=[
    {t:"SANTA LUZIA",s:"OBSERVAÇÃO   /   QUARTO 04",m:"+",p:[-3.19,1.93,-.87],w:1.47,yaw:Math.PI/2},
    {t:"03   /   02",s:"POSTOS DE OBSERVAÇÃO",m:"+",p:[-.917,1.66,-4.49],w:.66,yaw:-Math.PI/2},
    {t:"PESQUISA CLÍNICA",s:"01    RECONSTRUÇÃO DE MEMÓRIA",m:"R",p:[-6.07,2.26,-6.165],w:1.29,yaw:0},
    {t:"PERTENCES",s:"TÉO  /  OBSERVAÇÃO 04",m:"+",p:[-.571,1.219,.924],w:.140,yaw:0},
    {t:"Soro",p:[-.823,1.819,-.460],w:.088,h:.065,yaw:0},
  ];
  const pagina=document.createElement("canvas");
  pagina.width=512;pagina.height=diretorio.length*128;
  const g=pagina.getContext("2d");
  const pos=[],uv=[],matriz=new T.Matrix4(),v=new T.Vector3();
  diretorio.forEach(({t,s,m,p,w,h=w/4,yaw},i)=>{
    const y=i*128;
    if(t==="Soro"){
      g.save();g.translate(0,y);g.scale(512/180,1);
      g.fillStyle="#e4dfcc";g.fillRect(0,0,180,128);
      g.textAlign="left";g.fillStyle="#436267";g.fillRect(0,0,180,21);
      g.fillStyle="#f2e9d7";g.font="bold 12px sans-serif";g.fillText("SANTA LUZIA",9,15);
      g.fillStyle="#334850";g.font="bold 22px sans-serif";g.fillText("Solução salina",8,48);
      g.font="bold 16px sans-serif";g.fillText("0,9%   ·   500 mL",8,71);
      g.fillRect(8,80,159,1);g.font="10px sans-serif";g.fillText("CLORETO DE SÓDIO",8,96);
      for(let k=0;k<41;k++)g.fillRect(9+k*3.8,103,1+Number(k%5===1),15);
      g.restore();
    }else{
    g.fillStyle="#483b58";g.fillRect(0,y,512,128);
    g.fillStyle="#9dbdad";g.fillRect(0,y,112,128);
    g.fillStyle="#312c43";g.textAlign="center";g.font="bold 60px sans-serif";g.fillText(m,56,y+86);
    g.fillStyle="#f0dac5";g.textAlign="left";g.font="bold 36px sans-serif";g.fillText(t,132,y+58,360);
    g.fillStyle="#c7b7c7";g.font="bold 22px sans-serif";g.fillText(s,132,y+98,360);
    }
    matriz.makeRotationY(yaw).setPosition(...p);
    const cantos=[[-.5,-.5,0,0],[.5,-.5,1,0],[.5,.5,1,1],[-.5,.5,0,1]];
    for(const j of [0,1,2,0,2,3]){
      const [x,k,u,v0]=cantos[j];
      v.set(x*w,k*h,0).applyMatrix4(matriz);
      pos.push(v.x,v.y,v.z);uv.push(u,1-(y+127-v0*126)/pagina.height);
    }
  });
  const atlas=new T.CanvasTexture(pagina);atlas.colorSpace=T.SRGBColorSpace;
  const geometria=new T.BufferGeometry();
  geometria.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  geometria.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  const placas=new T.Mesh(geometria,new T.MeshBasicMaterial({map:atlas}));
  placas.name="Placas de Santa Luzia";scene.add(placas);
}

function instalarSinais(scene){
  const medidor=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial(),5);
  medidor.name="Sinais da bancada e gota do soro";
  medidor.frustumCulled=false;
  const matriz=new T.Matrix4(), cor=new T.Color();
  for(let i=0;i<4;i++){
    matriz.makeScale(.017,.009,.005).setPosition(-7.30+i*.039,1.076,-5.758);
    medidor.setMatrixAt(i,matriz);medidor.setColorAt(i,cor.setHex(0x725f76));
  }
  medidor.setColorAt(4,cor.setHex(0xc2d6c3));
  const modos={laboratorio:1,montagem:2,comparacao:3,pronto:4,carregando:4};
  let ultimaEtapa="",ultimoFrame=-1;
  scene.add(medidor);
  return (renderer)=>{
    if(ultimoFrame===renderer.info.render.frame)return;
    ultimoFrame=renderer.info.render.frame;
    const t=performance.now()/1000;
    // A ampola tem uma gota lenta a cada dois segundos.
    const u=(t*.48)%1;
    const r=.004*(1-T.MathUtils.smoothstep(u,.86,1));
    matriz.makeScale(r,r*1.48,r).setPosition(-.81,1.65-u*.05,-.495);
    medidor.setMatrixAt(4,matriz);medidor.instanceMatrix.needsUpdate=true;
    const fase=renderer.domElement.dataset.percursoHospital;
    if(fase===ultimaEtapa)return;
    ultimaEtapa=fase;
    const acesos=modos[fase]??0;
    for(let i=0;i<4;i++)medidor.setColorAt(i,cor.setHex(i<acesos?0xa0debe:0x725f76));
    medidor.instanceColor.needsUpdate=true;
  };
}
