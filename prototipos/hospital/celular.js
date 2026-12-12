import * as T from "../../demo/assets/three.module.min.js";

const largura=.076, altura=.156, espessura=.0085;
// RMS do recado em 32 intervalos iguais, normalizado para a altura do visor.
const ondaRecado=[0,6,29,11,3,8,28,6,27,22,23,24,16,24,36,20,27,20,20,8,0,0,0,26,18,35,26,20,20,7,1,0];
export const trechosDoRecado=[
  {inicio:0,texto:"Mano, acho que o cara do café veio atrás de mim.",linhas:["Mano, acho que o","cara do café veio","atrás de mim."]},
  {inicio:3.54,texto:"Depois eu te ligo.",linhas:["Depois eu te ligo."]},
];
function contorno(w,h,r) {
  const s=new T.Shape(), l=-w/2, b=-h/2, d=w/2, a=h/2;
  s.moveTo(l+r,b);s.lineTo(d-r,b);s.quadraticCurveTo(d,b,d,b+r);
  s.lineTo(d,a-r);s.quadraticCurveTo(d,a,d-r,a);s.lineTo(l+r,a);
  s.quadraticCurveTo(l,a,l,a-r);s.lineTo(l,b+r);s.quadraticCurveTo(l,b,l+r,b);
  return s;
}
function placa(w,h,r,z) {
  const g=new T.ExtrudeGeometry(contorno(w,h,r),{depth:z,bevelEnabled:false,curveSegments:4});
  return g.translate(0,0,-z/2);
}
// Partes rígidas compartilham uma malha; a tela é a única superfície atualizada.
function carcaca() {
  const pos=[],norm=[],cores=[];
  function fundir(geometry,color,x=0,y=0,z=0) {
    const g=geometry.index?geometry.toNonIndexed():geometry;
    const p=g.attributes.position,n=g.attributes.normal,c=new T.Color(color);
    for(let i=0;i<p.count;i++){
      pos.push(p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z);
      norm.push(n.getX(i),n.getY(i),n.getZ(i));cores.push(c.r,c.g,c.b);
    }
    if(g!==geometry)g.dispose();geometry.dispose();
  }
  fundir(placa(largura,altura,.009,espessura),0x644656);
  fundir(placa(.0751,.1551,.0088,.0011),0x97706e,0,0,.0039);
  fundir(placa(.0741,.1541,.0085,.0009),0x211e28,0,0,.0046);
  fundir(placa(.0744,.1545,.0085,.0009),0x835a65,0,0,-.0043);
  fundir(placa(.027,.035,.007,.002),0x543c50,.0205,.055,-.0057);
  function disco(r,prof,c,x,y,z){
    fundir(new T.CylinderGeometry(r,r,prof,16).rotateX(Math.PI/2),c,x,y,z);
  }
  for(const [x,y] of [[.025,.062],[.015,.052]]){
    disco(.0056,.0016,0xc5978c,x,y,-.0073);
    disco(.0048,.0014,0x252637,x,y,-.0081);
    disco(.0029,.0005,0x3d4856,x,y,-.009);
    disco(.0011,.0003,0x959ba6,x-.0009,y+.0009,-.0094);
  }
  disco(.002,.0009,0xe0d3b4,.013,.066,-.0069);
  fundir(placa(.0018,.018,.0007,.0027),0xc39989,-.038,.029,0);
  fundir(placa(.0018,.010,.0007,.0027),0xc39989,.038,.019,0);
  fundir(placa(.012,.0011,.0004,.0026),0x2e2b35,0,-.0779,0);
  const resultado=new T.BufferGeometry();
  for(const [nome,arr] of [["position",pos],["normal",norm],["color",cores]])
    resultado.setAttribute(nome,new T.Float32BufferAttribute(arr,3));
  resultado.computeBoundingSphere();return resultado;
}
const tempo=s=>Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0");
export function criarCelular(){
  const objeto=new T.Group();
  objeto.name="Celular da irmã";objeto.userData.action="telefone";
  objeto.add(new T.Mesh(carcaca(),new T.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.08})));
  const g=new T.ShapeGeometry(contorno(.069,.146,.0065),5),p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/.069+.5,p.getY(i)/.146+.5);
  const art=document.createElement("canvas");art.width=384;art.height=812;
  const c=art.getContext("2d"),map=new T.CanvasTexture(art);map.colorSpace=T.SRGBColorSpace;
  const vidro=new T.Mesh(g,new T.MeshBasicMaterial({map}));vidro.position.z=.00512;
  objeto.add(vidro);
  const alvo=new T.Mesh(new T.BoxGeometry(largura,altura,.0104),new T.MeshBasicMaterial({visible:false}));
  objeto.add(alvo);
  let ultimo="";
  function tela(estado,progresso=0,duracao=4,trechosOuvidos=0,modo=""){
    const t=Math.max(0,Math.min(1,progresso||0)),seg=Number.isFinite(duracao)?Math.max(0,duracao):4;
    const chave=estado+" "+Math.floor(t*35)+" "+Math.floor(seg*t)+" "+Math.round(seg)+" "+trechosOuvidos+modo;
    if(chave===ultimo)return;ultimo=chave;
    const fundo=c.createLinearGradient(0,0,384,812);
    fundo.addColorStop(0,estado==="apagado"?"#24252d":"#211a2c");
    fundo.addColorStop(1,estado==="apagado"?"#100f18":"#15101c");c.fillStyle=fundo;c.fillRect(0,0,384,812);
    const bloco=(x,y,w,h,r,cor)=>{c.fillStyle=cor;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
    if(estado!=="apagado"){
      bloco(325,18,28,12,3,"#c6bbd4");bloco(355,22,3,5,1,"#c6bbd4");
      bloco(18,43,50,50,25,"#7659be");
      c.fillStyle="#ffe3aa";c.font="bold 29px system-ui";c.fillText("M",30,79);
      c.fillStyle="#f0e8ff";c.font="700 39px system-ui";c.fillText("Mano",82,82);
      c.fillStyle="#342a40";c.fillRect(0,104,384,2);
      bloco(171,114,196,47,18,"#ffc4a0");
      c.fillStyle="#281824";c.font="600 27px system-ui";
      c.fillText("8h hein!!",199,146);
      bloco(15,172,344,82,18,"#3f3456");
      c.fillStyle="#f0e8ff";c.font="600 27px system-ui";
      c.fillText("parei num café aqui",29,206);c.fillText("perto da estação",29,238);
      bloco(15,263,344,135,24,"#3f3456");
      c.fillStyle="#ffe3aa";c.beginPath();c.arc(70,330,32,0,2*Math.PI);c.fill();
      c.fillStyle="#332b40";
      if(estado==="tocando"){c.fillRect(59,316,8,28);c.fillRect(74,316,8,28)}
      else if(estado==="transcricao"){
        c.fillRect(57,318,25,4);c.fillRect(57,327,25,4);c.fillRect(57,336,16,4);
      }
      else if(estado==="ouvido" || estado==="lido"){
        c.strokeStyle="#332b40";c.lineWidth=7;c.lineCap="round";c.lineJoin="round";
        c.beginPath();c.moveTo(53,331);c.lineTo(64,342);c.lineTo(86,318);c.stroke();
      }
      else {c.beginPath();c.moveTo(61,313);c.lineTo(61,347);c.lineTo(86,330);c.fill()}
      for(let i=0;i<ondaRecado.length;i++){
        const h=4+ondaRecado[i];
        bloco(117+i*6.8,321-h/2,4,h,2,(i/ondaRecado.length<t||estado==="ouvido"||estado==="repetir")?"#ffc4a0":"#b7a9c9");
      }
      c.fillStyle="#f0e8ff";c.font="600 24px system-ui";
      if(estado!=="transcricao")c.fillText(tempo(estado==="tocando"||estado==="pausado"?seg*t:seg),111,372);
      c.textAlign="right";c.fillStyle="#ffe3aa";
      const rotulos={tocando:"Pausar",pausado:"Continuar",ouvido:"Ouvido",lido:"Lido",transcricao:"Texto do recado",repetir:"Ouvir de novo"};
      c.font=estado==="repetir"?"700 24px system-ui":"700 28px system-ui";
      c.fillText(rotulos[estado]||"Ouvir",339,372);
      c.textAlign="left";
      if(trechosOuvidos){
        c.fillStyle="#bfaed0";c.font="600 22px system-ui";c.fillText("Transcrição do áudio",25,453);
        c.fillStyle="#f0e8ff";c.font="600 34px system-ui";
        let y=504;
        for(const trecho of trechosDoRecado.slice(0,trechosOuvidos)){
          for(const linha of trecho.linhas){c.fillText(linha,25,y);y+=45}
          y+=12;
        }
      }else if(estado==="mensagem" && modo){
        c.textAlign="center";c.fillStyle="#f0e8ff";c.font="600 32px system-ui";
        c.fillText(modo==="mao"?"Toque em Ouvir":"Clique no áudio",192,505);
        c.fillText(modo==="mao"?"com a outra mão.":"para ouvir.",192,550);
        c.textAlign="left";
      }
      if(!["ouvido","lido"].includes(estado)){
        bloco(20,665,344,103,19,estado==="transcricao"?"#ffd1aa":"#57446e");
        c.fillStyle=estado==="transcricao"?"#2e2031":"#fff9ff";c.font="600 33px system-ui";
        c.textAlign="center";c.fillText(estado==="transcricao"?"Já li":"Ler transcrição",192,727);c.textAlign="left";
      }else if(modo){
        c.textAlign="center";c.fillStyle="#ffe3aa";c.font="600 28px system-ui";
        c.fillText(modo==="mao"?"Solte o botão lateral":"Esc para devolver",192,727);
        c.textAlign="left";
      }
      bloco(127,789,130,6,3,"#5e5458");
    }
    bloco(159,9,66,15,7,"#171920");
    map.needsUpdate=true;
  }
  tela("apagado");
  return {objeto,alvo,tela};
}
