import * as T from "../../../demo/assets/three.module.min.js";
import {meiaVolta, semente} from "./oficina.js";

const ameixa="#392337", profundo="#251b2d", mogno="#75364a";
const coral="#e45740", vermelho="#bb4237", borda="#cc814d", latao="#ffb968", marfim="#ffdda0";
const tijolo="#b5553e";
const aro=new T.TorusGeometry(.023,.006,4,10);
const folha=new T.IcosahedronGeometry(1,0);

// Duas chaves no mesmo molho, suspensas pelo ponto alto da argola.
// O espaço entre a luminária e a manopla fica livre ao longo do balanço.
export function chaveiro(raiz,oficina){
  const lote=oficina.lote(raiz,"Chaves de balcão · argola sob a placa",oficina.liso);
  const {bloco:b,forma:f,haste:h,tubo:c}=lote;
  f(aro,"#482536",0,-.036,0,1.59,1.59,1.2);
  f(aro,"#ffca72",0,-.036,.004,1.52,1.52,.9);
  for(const lado of [-1,1]){
    const tom=lado===1?"#ffe29a":"#b5c5cd",fundo=lado===1?"#995338":"#54435a";
    const x=.022*lado,z=.012*lado,dx=.027*lado;
    f(aro,fundo,x,-.087,z,1.23,1.23,1.4);
    f(aro,tom,x,-.087,z+.006,1.14,1.14,1);
    const y=lado===1?-.213:-.192;
    h(fundo,[x,-.109,z],[x+dx,y,z],.012,6);
    h(tom,[x,-.109,z+.006],[x+dx,y,z+.006],.009,6);
    for(const j of [0,1]){
      b(tom,x+dx+.007*lado,y+.008+j*.018,z+.005,.031-j*.007,.010,.012,0,0,lado*.238);
    }
  }
  // Chapa de identificação esmaltada, com ilhós e friso de latão.
  c("#452635",.013,-.111,.026,.037,.009,8,meiaVolta);
  c("#ed9b56",.013,-.111,.033,.034,.007,8,meiaVolta);
  c("#cb4331",.013,-.111,.038,.029,.005,8,meiaVolta);
  c("#ffdd95",.013,-.093,.042,.005,.006,6,meiaVolta);
  b("#ffd894",.013,-.117,.042,.027,.005,.004);
  const molho=lote.fechar();
  molho.position.set(-1.594,1.912,-.236);
  return t=>{
    molho.rotation.z=.073*Math.sin(t*4.73)+.041*Math.sin(t*4.17+.58);
    molho.rotation.y=.19+.14*Math.sin(t*2.07+.4);
  };
}
// Lâmina de duas faces com nervura, dobrada a partir da base do vaso.
function folhaCurva(){
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute([
    0,0,0, .125,.41,-.153, .084,.482,0, .125,.41,.153,
    .287,.776,-.203, .249,.845,0, .287,.776,.203, .524,1,0
  ],3));
  const faces=[0,1,2, 0,2,3, 1,4,5, 1,5,2, 2,5,6, 2,6,3, 4,7,5, 5,7,6];
  g.setIndex([...faces,...faces.slice().reverse()]);
  const semIndices=g.toNonIndexed();
  semIndices.computeVertexNormals();
  return semIndices;
}
const lanceolada=folhaCurva();

// Uma samambaia no canto da marquise e folhagem em vasos junto às janelas.
export function planta(lote,x,y,z,s=1,pendente=false) {
  const {tubo:c,forma:f,haste:h}=lote;
  const acaso=semente(874+Math.round((x+z)*231));
  c("#8b413c",x,y+.092*s,z,.104*s,.184*s,10,0,0,0,1.3);
  c(tijolo,x,y+.176*s,z,.145*s,.039*s,10);
  c(ameixa,x,y+.20*s,z,.123*s,.009*s,10);
  const verdes=["#3b675a","#82a260","#99a856","#617e56","#527f65"];
  for(let i=0;i<15;i++){
    const a=i*2.4, d=(.011+acaso()*.071)*s, v=(.231+acaso()*.154)*s;
    const x1=x+d*Math.cos(a),z1=z+d*Math.sin(a);
    f(lanceolada,verdes[i%5],x1,y+.184*s,z1,v,v,v*(.78+acaso()*.55),.14,-a,.34-acaso()*.958);
  }
  if(pendente)for(const k of [-1,0,1]){
    let ant=[x+.082*k*s,y+.19*s,z+.1*s];
    for(let j=0;j<(k===1?7:5);j++){
      const p=[ant[0]+s*(acaso()-.53)*.09,ant[1]-.077*s,ant[2]+.012*s];
      h("#43473d",ant,p,.005*s,5);
      f(folha,verdes[(j+k+1)%4],p[0],p[1],p[2],.044*s,.075*s,.018*s,.12,0,.48*(j%2?1:-1));
      ant=p;
    }
  }
}
function balcao(lote) {
  const {bloco:b,tubo:c,haste:h,forma:f}=lote;
  const x=-1.975, largura=3.31;
  b(profundo,x,.103,-.391,largura-.08,.206,.66);
  b(ameixa,x,.508,-.399,largura,.741,.724);
  b(mogno,x,.512,-.033,largura-.08,.634,.012);
  for(let i=0;i<44;i++){
    const xx=x+(i-21.5)*.072;
    b(i%2?"#95434b":"#994149",xx,.519,-.024,.058,.621,.021);
    b("#b25754",xx-.022,.519,-.012,.009,.613,.004);
  }
  for(const i of [-1,1]){
    b("#9f4b48",x+i*1.604,.50,-.027,.094,.696,.042);
    b(borda,x+i*1.604,.50,-.004,.009,.692,.007);
  }
  for(const y of [.191,.825]){
    b(ameixa,x,y,-.376,largura+.012,.068,.748);
    b(borda,x,y+.007,-.004,largura,.016,.01);
  }
  b("#c08463",x,.867,-.367,3.35,.025,.718);
  b("#f8cba1",x,.91,-.394,3.36,.060,.788);
  b("#ffdda8",x,.93,-.003,3.36,.009,.006);
  // O suporte do disco é montado pela cena. Este retorno fica livre.
  b("#f8cba1",-.1175,.91,-.225,.355,.06,.45);
  b("#c08463",-.1175,.868,-.225,.355,.024,.432);
  h(borda,[-.33,.538,-.203],[.015,.858,-.203],.017);
  b("#8d4c42",-.319,.578,-.203,.038,.157,.083);
  b(borda,-.308,.549,-.203,.031,.061,.048);
  // Medalhão em latão repuxado, no eixo da oficina.
  const eixo=-1.239;
  c(ameixa,eixo,.505,-.009,.215,.013,20,meiaVolta);
  c("#d99b57",eixo,.505,-.001,.199,.008,20,meiaVolta);
  c(ameixa,eixo,.505,.004,.187,.005,20,meiaVolta);
  f(aro,latao,eixo-.082,.505,.012,2.18,2.18,1);
  b(latao,eixo+.04,.505,.012,.174,.017,.011);
  for(const dx of [.081,.113])b(latao,eixo+dx,.486,.012,.016,.046,.011);
  for(const lado of [-1,1])for(let k=-1;k<=1;k++){
    const tam=k===0?.425:.305;
    b(borda,eixo+lado*(.24+tam/2),.505+k*.04,-.005,tam,.009,.006);
  }
}
function mostruario(lote,impresso,luz) {
  const {bloco:b,forma:f,tubo:c}=lote;
  const aleat=semente(43);
  b(ameixa,-2.068,1.36,-1.913,2.998,2.72,.174);
  b("#9f5745",-2.04,1.59,-1.797,2.855,1.426,.057);
  impresso.rotulo("painel",-2.058,1.599,-1.762,2.81,1.398);
  b("#bc7051",-2.04,1.045,-1.619,2.932,.062,.412);
  b(mogno,-2.04,.551,-1.662,2.865,.916,.31);
  for(const x of [-3.43,-2.48,-1.584,-.65])b(ameixa,x,1.59,-1.739,.043,1.451,.063);
  for(let linha=0;linha<4;linha++){
    const y=2.105-linha*.224;
    b("#603640",-2.04,y+.01,-1.742,2.774,.033,.022);
    b(borda,-2.04,y+.021,-1.728,2.774,.009,.013);
    for(let col=0;col<18;col++){
      if((col+2*linha)%3!==0 || aleat()<.09)continue;
      const x=-3.334+col*.152;
      const metal=aleat()<.73?"#e29b52":"#c5ae91";
      const comprimento=.067+aleat()*.034;
      b(ameixa,x,y,-1.709,.012,.016,.054);
      f(aro,metal,x,y-.017,-1.689,1,1.1,1);
      b(metal,x,y-.037-comprimento*.5,-1.688,.014,comprimento,.009);
      for(let k=0;k<2;k++)b(metal,x+.009,y-.037-comprimento+k*.018,-1.688,.027,.010,.009);
      if(aleat()<.23)b(aleat()<.5?coral:"#5d9993",x+.015,y-.046,-1.679,.039,.031,.008,0,0,.14);
    }
  }
  b(ameixa,-2.025,2.272,-1.61,2.937,.067,.355);
  luz.bloco(marfim,-2.025,2.223,-1.592,2.734,.023,.037);
  b(ameixa,-2.03,1.173,-1.62,2.773,.196,.224);
  for(let i=0;i<10;i++){
    const x=-3.247+i*.271;
    b(i%3?"#9f5243":"#a75f49",x,1.17,-1.496,.255,.17,.027);
    b(borda,x,1.192,-1.479,.113,.045,.015);
    b("#edd1a0",x,1.192,-1.47,.084,.028,.005);
    c(ameixa,x,1.134,-1.469,.016,.035,8,meiaVolta);
  }
}
function toldo(lote,impresso,luz){
  const {bloco:b,tubo:c,haste:h}=lote;
  for(const x of [-3.544,-.437]){
    b(ameixa,x,1.707,-.651,.085,1.56,.085);
    b(borda,x+.02,1.707,-.603,.009,1.565,.007);
    b(mogno,x,1.019,-.652,.122,.159,.115);
    b(borda,x,1.094,-.652,.132,.023,.123);
    h(ameixa,[x,2.11,-.651],[x,2.557,-1.176],.026);
  }
  b(ameixa,-1.993,2.604,-1.031,3.34,.143,1.789);
  b("#784140",-1.993,2.552,-.105,3.389,.173,.121);
  b(borda,-1.993,2.474,-.039,3.405,.015,.027);
  for(let i=0;i<17;i++){
    const x=-3.585+i*.199, cor=i%2?"#ffc087":coral;
    b(cor,x,2.738,-.555,.199,.037,1.032,.196);
    b(i%2?"#ffb880":"#d74b36",x,2.606,-.051,.199,.084,.03);
    c(i%2?"#ffb880":"#d74b36",x,2.568,-.051,.099,.031,10,meiaVolta);
  }
  for(const x of [-1.823,-.555]){
    h(borda,[x,2.342,-.296],[x,2.57,-.296],.016);
  }
  const x=-1.188;
  b(profundo,x,2.155,-.312,1.679,.438,.132);
  b(borda,x,2.157,-.242,1.651,.405,.012);
  impresso.rotulo("cida",x,2.157,-.233,1.638,.394);
  h(ameixa,[-1.594,1.953,-.268],[-1.594,1.912,-.236],.009,6);
  c(latao,-1.594,1.912,-.226,.014,.021,8,meiaVolta);
  luz.bloco("#ffd888",x,1.931,-.328,1.548,.016,.045);
  for(const x of [-1.051,-2.87]){
    c(borda,x,2.514,-.56,.108,.042,12);
    luz.tubo("#fff1b3",x,2.488,-.56,.087,.013,12);
  }
  planta(lote,-2.61,2.68,-.14,1.22,true);
}
function bancada(lote,luz) {
  const {bloco:b,haste:h,tubo:c,forma:f}=lote;
  // Luminária articulada, caderneta de encomendas e organizador de limas.
  const petroleo="#24515a";
  c(ameixa,-2.28,.968,-.528,.145,.047,16);
  c(petroleo,-2.28,.999,-.528,.126,.027,16,0,0,0,.88);
  for(const z of [-.528,-.566]){
    h(latao,[-2.28,1,z],[-2.446,1.41,z],.012);
    h(latao,[-2.446,1.41,z],[-2.092,1.68,z],.012);
  }
  for(const [x,y] of [[-2.446,1.41],[-2.092,1.68]]){
    c(ameixa,x,y,-.546,.039,.083,10,meiaVolta);
    c(latao,x,y,-.498,.021,.015,10,meiaVolta);
  }
  h(ameixa,[-2.092,1.68,-.545],[-2.026,1.57,-.545],.028);
  c(petroleo,-1.994,1.54,-.545,.158,.129,14,0,0,.48,.41);
  c(latao,-1.962,1.48,-.545,.161,.015,14,0,0,.48);
  luz.tubo("#ffdd85",-1.953,1.465,-.545,.14,.018,14,0,0,.48);
  c(ameixa,-2.62,1.035,-.41,.081,.189,12);
  c(borda,-2.62,1.126,-.41,.085,.025,12);
  for(let i=-2;i<=2;i++){
    h(i%2?vermelho:latao,[-2.62,.968,-.406],[-2.62+i*.051,1.271-.025*Math.abs(i),-.437+.044*(i%2)],.012);
  }
  for(let i=0;i<2;i++){
    b(i?mogno:petroleo,-2.264,.948+i*.019,-.189,.286,.017,.174,0,-.1-i*.062);
    b("#e2ba8f",-2.26,.95+i*.019,-.188,.28,.009,.173,0,-.1-i*.062);
  }
  // Bandeja com fundo de feltro e borda de latão.
  b("#814a3c",-1.65,.96,-.287,.334,.038,.213);
  b("#4b2c37",-1.65,.981,-.287,.318,.004,.195);
  for(const lado of [-1,1]){
    b(borda,-1.65,.982,-.287+.102*lado,.334,.011,.009);
    b(borda,-1.65+.163*lado,.982,-.287,.008,.011,.196);
  }
  for(let i=0;i<4;i++){
    const x=-1.765+.075*i,z=-.342+[.003,-.005,.012,-.002][i];
    const metal=[latao,"#d0c1b7",marfim,latao][i],a=[.056,-.088,.122,-.024][i];
    f(aro,metal,x,.99,z,1,1,1,meiaVolta);
    b(metal,x+Math.sin(a)*.064,.99,z+.064,.018,.093,.009,meiaVolta,a);
    b(metal,x+.009+Math.sin(a)*.106,.99,z+.106,.033,.01,.009,0,a);
  }
  planta(lote,-3.055,.944,-.457,1.29);
}

export function criarQuiosque(lote,impresso,luz){
  balcao(lote);mostruario(lote,impresso,luz);toldo(lote,impresso,luz);bancada(lote,luz);
}
