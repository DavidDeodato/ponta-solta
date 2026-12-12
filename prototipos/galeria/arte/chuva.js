import * as T from "../../../demo/assets/three.module.min.js";
import {tela, mapa, semente, vinheta, meiaVolta, grao} from "./oficina.js";
import {chaveiro} from "./quiosque.js";

function degradê(g,h,cores) {
  const grad=g.createLinearGradient(0,0,0,h);
  cores.forEach(([t,c])=>grad.addColorStop(t,c));
  return grad;
}
function cidade(g,w,h) {
  const sorte=semente(403);
  g.fillStyle=degradê(g,h,[[0,"#635389"],[.35,"#b79fc3"],[.56,"#ffc1a4"],[.8,"#847ca8"],[1,"#575881"]]);
  g.fillRect(0,0,w,h);
  vinheta(g,1105,310,420,238,"#ffbc8b");
  g.fillStyle="#ffe0ad";g.beginPath();g.arc(1105,310,41,0,Math.PI*2);g.fill();
  // Prédios em duas quadras. As luzes continuam no asfalto à frente do viaduto.
  for(let camada=0;camada<2;camada++){
    let x=-30;
    while(x<w){
      const largura=38+sorte()*119;
      const y=177+camada*122+sorte()*177;
      g.fillStyle=camada?"#676084":"#9481a9";
      g.fillRect(x,y,largura,595-y);
      g.fillRect(x+largura*.6,y-14,largura*.28,16);
      g.fillStyle=camada?"#7d7298":"#a38cb1";g.fillRect(x+6,y+4,largura*.71,563-y);
      for(let i=x+14;i<x+largura-8;i+=16)for(let j=y+14;j<580;j+=22){
        g.fillStyle=sorte()<.29?"#ffd69b":camada?"#5a547d":"#887ca8";
        g.fillRect(i,j,6+sorte()*2,10);
      }
      x+=largura+3;
    }
  }
  g.fillStyle="#554968";g.fillRect(0,481,w,28);
  g.fillStyle="#d58776";g.fillRect(0,484,w,4);
  for(let x=-50;x<w;x+=247){
    g.fillStyle="#48415e";g.fillRect(x,506,34,115);
    g.strokeStyle="#534568";g.lineWidth=13;
    g.beginPath();g.moveTo(x,569);g.lineTo(x+99,504);g.lineTo(x+157,504);g.lineTo(x+247,569);g.stroke();
  }
  for(let x=0;x<w;x+=24){g.fillStyle="#685979";g.fillRect(x,461,3,20);}
  g.fillStyle="#594861";g.fillRect(0,461,w,5);
  for(let x=-35;x<w;x+=388){
    g.fillStyle="#534365";g.fillRect(x,265,8,350);g.fillRect(x-34,287,76,6);
    for(let i=0;i<2;i++){
      g.strokeStyle="#6c577c";g.lineWidth=2;
      g.beginPath();g.moveTo(x,288+i*9);g.quadraticCurveTo(x+178,351+i*12,x+388,288+i*9);g.stroke();
    }
    g.fillStyle="#ffd68c";g.fillRect(x-25,423,53,9);
    vinheta(g,x+4,429,53,51,"#ffb370bb");
  }
  g.fillStyle="#79709a";g.fillRect(0,602,w,177);
  for(let i=0;i<1300;i++){
    const x=sorte()*w,y=604+sorte()*166;
    g.fillStyle=i%2?"#e4b0b94d":"#463c652e";
    g.fillRect(x,y,sorte()*58,1+sorte()*2);
    if(Math.abs((x+35)%388-4)<24){
      g.fillStyle="#ffbb72a1";g.fillRect(x-4,y,sorte()*26,2);
    }
  }
  g.fillStyle=degradê(g,h,[[0,"#44346352"],[.52,"#b393c52b"],[1,"#718acd6b"]]);g.fillRect(0,0,w,h);
  for(let i=0;i<7250;i++){
    const x=sorte()*w,y=sorte()*h;
    g.fillStyle=i%2?"#e6d5fb5c":"#5a497f40";
    g.fillRect(x,y,sorte()*1.4+.3,1+sorte()**8*44);
  }
  for(let i=0;i<24;i++){
    const x=sorte()*w;
    g.fillStyle="#ffe9eb0c";g.fillRect(x,0,10+sorte()*33,h);
  }
}
function garoa(g,w,h){
  const sorte=semente(132);
  for(let i=0;i<90;i++){
    const x=sorte()*w,y=sorte()*h;
    g.beginPath();g.strokeStyle=i%3?"#ffe2ed8f":"#fff9dcda";
    g.lineWidth=.5+sorte();g.moveTo(x,y);g.lineTo(x-2,y+8+sorte()*37);g.stroke();
  }
}

export function vitrines(raiz,oficina){
  const horizonte=mapa(tela(1536,768,cidade));
  const gotas=mapa(tela(256,256,garoa));
  gotas.wrapS=gotas.wrapT=T.RepeatWrapping;
  gotas.repeat.set(4,2);
  const distante=new T.MeshBasicMaterial({map:horizonte});
  horizonte.wrapS=T.MirroredRepeatWrapping;
  // A rua fica seis metros além do vidro. A projeção por vértice mantém o
  // paralaxe de cada olho sem outra câmera e sem desenhar prédios por quadro.
  distante.onBeforeCompile=shader=>{
    const uv="#include <uv_vertex>";
    shader.vertexShader=shader.vertexShader.replace(uv,uv+`
      vec3 raio = position - cameraPosition;
      vec3 cidade = position + 6.0 * raio / max(0.4, -dot(raio, normal));
      vec2 lateral = vec2(normal.z, -normal.x);
      vMapUv = vec2(0.5 + dot(cidade.xz + vec2(0.0,0.5),lateral)/19.5,
                    0.5 + (cidade.y - 2.33)/9.75);
    `);
  };
  const rua=oficina.lote(raiz,"Viaduto na chuva",distante);
  const vidro=oficina.lote(raiz,"Chuva nos caixilhos",new T.MeshBasicMaterial({
    map:gotas,transparent:true,opacity:.58,depthWrite:false
  }));
  for(const [x,z,w,r] of [[3.995,-.5,7,-meiaVolta],[0,-3.993,8,0],[-3.995,-.5,7,meiaVolta]]){
    rua.placa(0xffffff,x,2.042,z,w,3.478,r);
    vidro.placa(0xffffff,x+.01*Math.sin(r),2.042,z+.01*Math.cos(r),w,3.478,r);
  }
  rua.fechar().geometry.computeVertexNormals();
  vidro.fechar();
  const brisa=chaveiro(raiz,oficina);
  return t=>{gotas.offset.y=(t*1.47)%1;brisa(t);};
}

function mosaico(g,w,h){
  const sorte=semente(512);
  g.fillStyle="#705468";g.fillRect(0,0,w,h);
  const l=w/16;
  for(let i=0;i<16;i++){
    for(let j=0;j<14;j++){
      const x=l*i,y=l*j;
      g.fillStyle="#efd1b2";g.fillRect(x+1,y+1,l-2,l-2);
      g.fillStyle=(i+j)%2?"#d9bda9":"#d2b2a5";
      g.fillRect(x+2,y+2,l-3,l-3);
      g.save();g.translate(x+l/2,y+l/2);g.rotate(Math.PI*.25);
      const a=l*.323;
      g.fillStyle=(i+j)%2?"#9b7988":"#ab8893";g.fillRect(-a,-a,2*a,2*a);
      g.fillStyle="#e8c3a6";g.fillRect(-8,-8,16,16);
      g.restore();
    }
  }
  // A junta de latão acompanha o perímetro e faz a curva por fora do quiosque.
  for(const [m,e,c] of [[.26,.112,"#593e59"],[.275,.021,"#e6a875"],[.345,.009,"#e6a875"]]){
    g.strokeStyle=c;g.lineWidth=l*e*2;
    g.strokeRect(m*2*l,m*2*l,w-m*4*l,h-m*4*l);
  }
  grao(g,w,h);
  g.fillStyle="#674b7769";g.fillRect(0,0,w,h);
  g.scale(w/8,h/7);g.translate(4,4);
  vinheta(g,2.92,-.05,3.8,5.8,"#7177ca89");
  vinheta(g,-1.35,.46,2.12,1.44,"#ffc270c9");
  vinheta(g,1.31,-.768,1.85,1,"#ffcc8a73");
  vinheta(g,0,-3.1,1.59,2.16,"#736ea7ce");
  for(const [x,z,a,b] of [[-2,-.37,2.81,1.42],[1.37,-1.7,1.62,.86],[3.58,.6,1.11,1.91],[0,2.93,6.44,.7],[-3.82,.12,.53,4]]){
    vinheta(g,x,z,a,b,"#211530ed");
  }
  for(const [x,z,d,l] of [[-1.97,-.37,3.27,.74],[1.35,-1.69,1.69,.68]]){
    g.save();g.shadowColor="#21142a";g.shadowBlur=35;g.fillStyle="#311f35";g.fillRect(x-d/2,z-l/2,d,l);g.restore();
  }
  // Reflexos interrompidos pelas juntas, sem câmera espelho.
  for(const [x,z,d,l,c] of [[-1.06,.54,.4,1.15,"#ffd995"],[-2.73,.83,.21,1.77,"#ff914f"],[.07,-2.35,.29,2.36,"#e3cdff"],[1.37,-.769,1.16,.54,"#f7b776"],[2.36,-1.04,.32,1.78,"#ffe7d1"],[3.25,-.18,.87,2.78,"#d7d9ff"]]){
    g.globalAlpha=.34;vinheta(g,x,z,d,l,c);
    for(let i=0;i<130;i++){
      const xx=x+(sorte()-.5)*d,zz=z+(sorte()-.5)*l*1.6;
      g.globalAlpha=sorte()*.22;g.fillStyle=c;
      g.fillRect(xx,zz,.029+sorte()*.125,.003+sorte()*.011);
    }
  }
}
export function piso(raiz){
  const material=new T.MeshBasicMaterial({map:mapa(tela(1024,896,mosaico))});
  const chao=new T.Mesh(new T.PlaneGeometry(8,7),material);
  chao.position.set(0,0,-.5);chao.rotation.x=-meiaVolta;
  chao.name="Ladrilho hidráulico · Galeria da Estação";
  raiz.add(chao);
}

// Oclusão curta nos apoios e luz difusa das lâmpadas. As duas texturas são
// pequenas e cada conjunto inteiro é desenhado em uma passagem.
export function luzDifusa(raiz,oficina){
  const mancha=mapa(tela(128,128,(g)=>{
    const tom=g.createRadialGradient(64,64,0,64,64,64);
    tom.addColorStop(0,"#ffffff");tom.addColorStop(.45,"#ffffffdd");
    tom.addColorStop(.83,"#ffffff33");tom.addColorStop(1,"#ffffff00");
    g.fillStyle=tom;g.fillRect(0,0,128,128);
  }));
  const manchas=oficina.lote(raiz,"Sombras de contato",new T.MeshBasicMaterial({
    map:mancha,transparent:true,opacity:.65,depthWrite:false,color:"#2b162a"
  }));
  function contato(x,y,z,w,h){manchas.placa(0xffffff,x,y,z,w,h,0,-meiaVolta);}
  for(const [x,z,w,h] of [[-3.055,-.457,.55,.5],[-2.62,-.406,.331,.254],[-2.28,-.52,.497,.446],
    [-2.259,-.189,.491,.318],[-1.649,-.278,.545,.339],[-.456,-.648,.316,.271],[-3.532,-.644,.227,.244]]){
    contato(x,.9408,z,w,h);
  }
  contato(1.35,.9685,-1.575,.499,.295);
  for(const [x,z] of [[3.272,-1.964],[-3.339,2.174],[3.349,2.157]])contato(x,.002,z,1.31,1.16);
  for(const z of [-1.006,.412])for(const x of [3.322,3.69])contato(x,.002,z,.243,.296);
  manchas.fechar();
  const brilho=mapa(tela(128,128,g=>{
    const tom=g.createRadialGradient(64,64,0,64,64,64);
    tom.addColorStop(0,"#ffffffff");tom.addColorStop(.15,"#ffffff99");
    tom.addColorStop(.53,"#ffffff24");tom.addColorStop(1,"#ffffff00");
    g.fillStyle=tom;g.fillRect(0,0,128,128);
  }));
  const lampadas=oficina.lote(raiz,"Luz âmbar",new T.MeshBasicMaterial({
    map:brilho,vertexColors:true,transparent:true,opacity:.34,depthWrite:false,blending:T.AdditiveBlending,
    side:T.DoubleSide,forceSinglePass:true
  }));
  for(const [x,z,y] of [[.012,-1.394,2.978],[2.79,-1.423,2.827],[-2.577,.786,2.703],[1.964,.757,2.795]]){
    lampadas.placa("#ffaf55",x,y-.08,z,1.74,1.51,0,-.24);
  }
  for(const x of [-1.51,1.51])lampadas.placa("#ff9448",x,2.06,2.605,1.48,1.86);
  lampadas.placa("#ffaf64",-1.922,1.421,-.482,1.05,.81);
  lampadas.placa("#ffd487",-1.39,.941,-.414,1.47,.734,0,-meiaVolta);
  lampadas.placa("#ed9657",-1.218,1.928,-.287,2.56,.294);
  lampadas.placa("#e78841",1.35,2.185,-1.271,2.36,.495);
  lampadas.placa("#ffb35c",1.35,1.495,-1.49,.673,.455);
  lampadas.placa("#acb9ff",-.018,1.809,-3.717,1.177,1.48);
  lampadas.fechar();
}
