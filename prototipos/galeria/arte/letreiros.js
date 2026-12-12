import * as T from "../../../demo/assets/three.module.min.js";
import {grao, mapa, semente, tela, vinheta} from "./oficina.js";

const ouro="#f9c278", marfim="#ffdfa0", tinta="#332039", verde="#1e3845";
function fundo(g,c,w,h){
  g.fillStyle=c;
  g.fillRect(0,0,w,h);
}
function filete(g,c,w,h,m,r=8,e=2){
  g.strokeStyle=c; g.lineWidth=e;
  g.beginPath(); g.roundRect(m,m,w-2*m,h-2*m,r);g.stroke();
}
function texto(g,valor,x,y,fonte,cor,l){
  g.fillStyle=cor;g.font=fonte;g.textAlign="center";g.textBaseline="middle";
  g.fillText(valor,x,y,l);
}
function circulo(g,x,y,r,c){
  g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();
}
function forma(g,c,pontos){
  g.fillStyle=c;g.beginPath();for(const [x,y] of pontos)g.lineTo(x,y);
  g.closePath();g.fill();
}
function chave(g,x,y,a,cor,centro){
  g.save();g.translate(x,y);g.rotate(a);
  g.fillStyle=cor;g.fillRect(-46,-7,133,14);g.fillRect(55,0,10,26);g.fillRect(73,0,14,22);
  circulo(g,-49,0,34,cor); circulo(g,-49,0,21,centro);
  g.fillStyle=cor;g.fillRect(-8,-12,6,24);g.fillRect(2,-12,4,24);
  g.restore();
}
function cida(g,w,h){
  fundo(g,"#45263b",w,h);
  vinheta(g,545,80,590,245,"#99473e");
  filete(g,"#d18c59",w,h,8,14,4);filete(g,"#fdcb7d",w,h,17,9,2);
  for(const x of [38,w-38])for(const y of [36,h-36])circulo(g,x,y,4,ouro);
  circulo(g,142,127,95,ouro);
  circulo(g,142,127,91,tinta);
  circulo(g,142,127,82,"#bf4741");
  chave(g,142,127,-.67,marfim,"#bf4741");
  texto(g,"Chaves da Cida",646,108,"bold italic 119px Georgia",tinta,744);
  texto(g,"Chaves da Cida",645,104,"bold italic 119px Georgia","#ffe9ae",744);
  texto(g,"C Ó P I A S      •      C O N S E R T O S",642,192,"bold 24px Arial",ouro,560);
  g.fillStyle=ouro;
  g.fillRect(284,189,115,2);g.fillRect(884,189,115,2);
}
function mala(g,x,y,s,cor) {
  g.save();g.translate(x,y);g.scale(s,s);
  g.strokeStyle=cor;g.lineWidth=5;
  g.beginPath();g.roundRect(-38,-22,76,49,7);g.stroke();
  g.beginPath();g.roundRect(-11,-33,22,11,3);g.stroke();
  for(const i of [-23,23]){g.fillStyle=cor;g.fillRect(i-2,-22,4,48);}
  g.restore();
}
function volumes(g,w,h){
  fundo(g,verde,w,h);filete(g,"#d8985c",w,h,9,6,3);
  mala(g,90,h/2,1.02,ouro);
  texto(g,"GUARDA-VOLUMES",523,h/2+4,"bold 68px Arial",marfim,684);
}
function estacao(g,w,h){
  fundo(g,"#48273d",w,h);
  filete(g,ouro,w,h,10,4,2);
  texto(g,"Galeria da Estação",w/2,h/2+2,"bold italic 89px Georgia",marfim,w-80);
}
function servico(g,w,h){
  fundo(g,"#203747",w,h);filete(g,"#ead4a7",w,h,6,2,2);
  texto(g,"SERVIÇO",w*.428,h/2,"bold 62px Arial","#fff0c8",w*.66);
  forma(g,marfim,[[336,43],[368,43],[368,30],[394,55],[368,80],[368,67],[336,67]]);
}
function numero(g,w,h,i){
  const foco=i===12;
  fundo(g,foco?"#ffb85a":"#ead2b6",w,h);
  filete(g,foco?"#81342c":"#74525a",w,h,5,2,2);
  texto(g,String(i).padStart(2,"0"),w/2,h*.53,"900 87px Arial",foco?"#521f26":"#2e3045",w-35);
  for(const x of [16,w-16]){
    circulo(g,x,h*.5,5,"#af8b75");
    g.fillStyle="#533836";g.fillRect(x-3,h*.5-1,6,2);
  }
}
function envelope(g,w,h) {
  fundo(g,"#d48949",w,h);
  forma(g,"#eaa75f",[[0,0],[w*.6,h*.55],[0,h]]);
  forma(g,"#f4b86c",[[w,0],[w*.4,h*.55],[w,h]]);
  forma(g,"#965237",[[0,h-6],[w/2,h*.27],[w,h-6]]);
  forma(g,"#f7bb6b",[[0,h],[w/2,h*.29],[w,h]]);
  forma(g,"#a5542e",[[0,18],[w/2,245],[w,18],[w,0],[0,0]]);
  forma(g,"#ffd68c",[[0,0],[0,11],[272,223],[300,223],[w,11],[w,0]]);
  g.save();g.translate(434,288);g.rotate(-.06);
  g.strokeStyle="#995335";g.lineWidth=2;g.strokeRect(-100,-24,201,48);
  texto(g,"MANUTENÇÃO",0,3,"bold 25px Arial","#995335",185);
  g.restore();
}
function painel(g,w,h){
  fundo(g,"#492336",w,h);
  vinheta(g,w*.65,h*.36,w*.73,h,"#88432f");
  vinheta(g,w*.58,h*.062,w*.77,h*.31,"#cd7041bd");
  for(let i=0;i<w;i+=15)for(let j=0;j<h;j+=15){
    circulo(g,i+7.5,j+8,1.9,"#c88054");circulo(g,i+7.5,j+7,1.8,"#422338");
  }
  // As chaves da fileira mais distante e suas sombras ficam no próprio painel.
  const sorte=semente(241);
  for(let i=0;i<18;i++)for(let j=0;j<4;j++){
    const x=45+i*53.45,y=74+j*79.32;
    vinheta(g,x+6,y+16,19,38,"#24132999");
    if((i+2*j)%3===0 || sorte()<.15)continue;
    g.save();g.translate(x,y+19);g.scale(.307,.307);
    chave(g,0,0,Math.PI/2+sorte()*.31-.15,sorte()<.7?"#da975e":"#ccb096","#59303b");
    g.restore();
  }
}
function esmalte(g,w,h){
  const tom=g.createLinearGradient(0,0,w*.19,h);
  for(const [p,c] of [[0,"#aca798"],[.045,"#fbe2c4"],[.32,"#c9c3bc"],[.73,"#a6afbc"],[1,"#8793a1"]])tom.addColorStop(p,c);
  fundo(g,tom,w,h);
  // A janela aparece no esmalte como uma faixa comprida, com acabamento acetinado.
  forma(g,"#eed4ff14",[[w*.63,0],[w*.91,0],[w*.07,h],[0,h],[0,h*.85]]);
  forma(g,"#ffeae51a",[[w*.93,0],[w,0],[w*.18,h],[w*.11,h]]);
  vinheta(g,w*.9,h*.2,w*.4,h*.9,"#cad8ea5c");
  vinheta(g,w*.171,h*.545,w*.14,h*.122,"#331f31a6");
  vinheta(g,w*.308,h*.554,w*.069,h*.194,"#221f2d9c");
  vinheta(g,w*.556,h*.32,w*.289,h*.102,"#292534a5");
  for(const v of [.76,.806,.851])vinheta(g,w*.5,h*v,w*.28,h*.032,"#3c303fbc");
  filete(g,"#1c1e334f",w,h,3,7,5);
  filete(g,"#fff4e529",w,h,7,7,2);
  const sorte=semente(335);
  for(let i=0;i<46;i++){
    const x=sorte()<.5?sorte()*9:w-sorte()*10;
    g.fillStyle=i%2?"#4f302658":"#f3c99756";g.fillRect(x,sorte()*h,2,1+sorte()*6);
  }
}
function cafe(g,w,h){
  fundo(g,"#f1ce9d",w,h);
  g.save();g.translate(16,16);
  const a=w-32,b=h-32;
  fundo(g,"#263944",a,b);
  texto(g,"Café",a/2,78,"bold italic 92px Georgia",marfim,a-42);
  texto(g,"da Estação",a/2,151,"bold italic 49px Georgia",marfim,a-36);
  circulo(g,160,337,124,"#c84b39");
  circulo(g,160,340,111,"#d9593e");
  circulo(g,233,349,36,marfim);
  circulo(g,231,349,25,"#d9593e");
  forma(g,marfim,[[64,312],[230,312],[207,397],[183,414],[115,414],[84,396]]);
  g.fillStyle=marfim;g.fillRect(58,417,191,9);
  g.fillStyle="#3b2134";g.beginPath();g.ellipse(147,315,74,10,0,0,Math.PI*2);g.fill();
  for(const x of [122,149,176]){
    g.strokeStyle=marfim;g.lineWidth=6;g.beginPath();g.moveTo(x,292);
    g.bezierCurveTo(x+26,271,x-24,251,x+4,227);g.stroke();
  }
  for(const x of [131,160,189])circulo(g,x,488,4,ouro);
  g.restore();
}
function anuncio(g,w,h){
  fundo(g,"#f2c691",w,h);
  g.save();g.translate(16,16);
  const larg=w-32,alt=h-32;
  fundo(g,"#543350",larg,alt);
  texto(g,"VIAJE",larg/2,52,"bold 78px Georgia",marfim,larg-32);
  texto(g,"D E    T R E M",larg/2,109,"bold 23px Arial",ouro);
  circulo(g,larg*.6,264,114,"#ed744a");
  forma(g,"#b65343",[[0,341],[152,183],[larg,313],[larg,alt],[0,alt]]);
  forma(g,"#302439",[[0,356],[76,268],[189,362],[larg,249],[larg,alt],[0,alt]]);
  forma(g,"#dc925e",[[0,444],[larg-52,342],[80,alt],[0,alt]]);
  forma(g,"#241c32",[[0,493],[larg-52,342],[5,alt],[0,alt]]);
  for(let i=0;i<3;i++){
    const x=larg-74-i*41;
    forma(g,marfim,[[x,328+i*13],[x-36,339+i*13],[x-36,375+i*13],[x,364+i*13]]);
    g.fillStyle="#8b4650";g.fillRect(x-28,344+i*13,16,11);
  }
  circulo(g,116,404,48,"#d44035");circulo(g,116,403,28,marfim);
  g.fillStyle="#8b4650";g.fillRect(63,437,111,12);
  g.restore();
}
export function letreiros(){
  const cortes={};
  // Uma só folha. As placas, a numeração e a pista usam a resolução original.
  // Oito pixels entre impressões para evitar vazamento na redução de escala.
  const folha=tela(2048,1024,(g,W,H)=>{
    function colocar(nome,x,y,w,h,fn,l=w,a=h){
      g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
      g.scale(w/l,h/a);
      fn(g,l,a);
      g.restore();
      cortes[nome]=[(x+1)/W,1-(y+h-1)/H,(w-2)/W,(h-2)/H];
    }
    colocar("cida",4,4,1080,256,cida);
    colocar("volumes",1092,4,920,152,volumes);
    colocar("painel",4,268,862,432,painel,988,495);
    colocar("anuncio",874,268,272,429,anuncio,352,555);
    colocar("cafe",1154,268,272,429,cafe,352,555);
    colocar("envelope",1434,268,572,368,envelope);
    colocar("esmalte",4,708,280,312,esmalte,422,470);
    colocar("galeria",292,708,887,151,estacao);
    colocar("servico",1187,708,425,110,servico);
    for(let i=8;i<=16;i++)colocar(i,292+188*(i-8),867,180,108,(g,w,h)=>numero(g,w,h,i));
    grao(g,W,H,.85);
  });
  const material=new T.MeshBasicMaterial({map:mapa(folha),vertexColors:true});
  return (oficina,raiz)=>{
    const lote=oficina.lote(raiz,"Impressos e numerais",material);
    return {rotulo:(nome,x,y,z,w,h,ry=0,rx=0,rz=0,cor="#ffffff")=>lote.placa(cor,x,y,z,w,h,ry,rx,rz,cortes[nome]),fechar:lote.fechar};
  };
}
