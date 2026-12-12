import * as T from "../../demo/assets/three.module.min.js";
import { vidroDoCafe } from "./luz-cafe.js";

// A mesma dobradiça orienta a malha, o contato da mão e o limite de movimento.
const X = 4.825, Z = 6.48, LARGURA = 1.25;
const ABERTURA = Math.PI / 2, RAIO = .245, PUXADOR = -1.052;
const clamp = T.MathUtils.clamp;
// Coordenadas de quadra() na fachada sul. A guia oposta começa em 13,25 m.
const fora = [[-5.65,8.69,.32],[6.10,8.69,.32],[-.85,13.61,.39]];

function placa(exterior) {
  const tela = document.createElement("canvas");
  tela.width = 512; tela.height = 220;
  const c = tela.getContext("2d");
  c.fillStyle = exterior ? "#833f47" : "#422f48";
  c.fillRect(0,0,512,220);
  c.strokeStyle="#ffd698"; c.lineWidth=4;
  c.strokeRect(9,9,494,202);
  c.lineWidth=1.5; c.strokeRect(16,16,480,188);
  c.textAlign="center"; c.fillStyle="#fff0c4";
  c.font="italic bold 92px Georgia, serif";
  c.fillText(exterior?"Aberto":"Saída",256,112);
  c.font="bold 29px 'Segoe UI',sans-serif";
  c.fillStyle="#ffd293";
  c.fillText(exterior?"P U X E":"E M P U R R E",256,173);
  for(const x of [64,448]){
    c.beginPath(); c.arc(x,69,5,0,2*Math.PI); c.fill();
  }
  const mapa=new T.CanvasTexture(tela);
  mapa.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map:mapa});
}

function montar(folha) {
  // Juntar o acabamento opaco em uma única malha. O vidro e as duas faces
  // da placa ficam separados para preservar transparência e leitura.
  const caixa=new T.BoxGeometry(), cilindro=new T.CylinderGeometry(1,1,1,14);
  const pos=[],normais=[],cores=[],v=new T.Vector3(),matriz=new T.Matrix4();
  const escala=new T.Vector3(),q=new T.Quaternion(),cor=new T.Color();
  function peca(geo,tinta,x,y,z,w,h,d,rx=0,rz=0){
    cor.set(tinta);
    q.setFromEuler(new T.Euler(rx,0,rz));
    matriz.compose(v.set(x,y,z),q,escala.set(w,h,d));
    const a=geo.attributes;
    for(let i=0;i<geo.index.count;i++){
      const j=geo.index.getX(i);
      v.fromBufferAttribute(a.position,j).applyMatrix4(matriz);
      pos.push(v.x,v.y,v.z);
      v.fromBufferAttribute(a.normal,j).applyQuaternion(q);
      normais.push(v.x,v.y,v.z);cores.push(cor.r,cor.g,cor.b);
    }
  }
  const madeira="#53344c",friso="#b65d5c",latão="#e2a454",borda="#36253c";
  const centro=-LARGURA/2;
  for(const x of [-.064,-LARGURA+.064])peca(caixa,madeira,x,1.244,0,.128,2.458,.075);
  for(const [y,h] of [[.26,.49],[.997,.082],[2.405,.136]])peca(caixa,madeira,centro,y,0,LARGURA-.25,h,.075);
  for(const y of [.29,1.24,2.21])peca(cilindro,latão,0,y,-.004,.027,.154,.027);
  for(const s of [-1,1]){
    for(const x of [-.126,-LARGURA+.126])peca(caixa,friso,x,1.418,s*.038,.023,1.85,.019);
    for(const y of [.51,1.04,2.333])peca(caixa,friso,centro,y,s*.038,.99,.022,.019);
    peca(caixa,borda,centro,.268,s*.042,.973,.366,.02);
    peca(caixa,friso,centro,.268,s*.053,.926,.323,.02);
    peca(caixa,"#783f51",centro,.268,s*.065,.884,.282,.012);
    peca(caixa,latão,centro,.063,s*.043,1.20,.049,.019);
    for(const y of [.939,1.376]){
      peca(cilindro,"#a26542",PUXADOR,y,s*.047,.055,.023,.055,Math.PI/2);
      peca(cilindro,latão,PUXADOR,y,s*.096,.019,.103,.019,Math.PI/2);
    }
    peca(cilindro,"#ffca74",PUXADOR,1.157,s*.14,.024,.514,.024);
    peca(cilindro,"#ab6237",PUXADOR,1.157,s*.14,.025,.26,.025);
    const rotulo=new T.Mesh(new T.PlaneGeometry(.57,.245),placa(s>0));
    rotulo.position.set(centro,1.91,s*.028);rotulo.rotation.y=s<0?Math.PI:0;
    folha.add(rotulo);
  }
  for(const s of [-1,1])peca(cilindro,latão,centro+s*.131,2.188,0,.005,.412,.005,0,s*.682);
  peca(caixa,borda,centro,1.91,0,.585,.26,.044);
  const acabamento=new T.BufferGeometry();
  acabamento.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  acabamento.setAttribute("normal",new T.Float32BufferAttribute(normais,3));
  acabamento.setAttribute("color",new T.Float32BufferAttribute(cores,3));
  const moldura=new T.Mesh(acabamento,new T.MeshLambertMaterial({vertexColors:true}));
  moldura.name="Madeira e puxadores de latão";
  const vidro=new T.Mesh(new T.PlaneGeometry(1.008,1.85),vidroDoCafe());
  vidro.name="Vidro da porta";vidro.position.set(centro,1.42,0);
  folha.add(moldura,vidro);
  caixa.dispose();cilindro.dispose();
}

// Distância ao segmento da folha projetado no piso.
function distancia(x,z,angulo,limitar){
  const c=Math.cos(angulo),s=Math.sin(angulo);
  const t=clamp((X-x)*c+(z-Z)*s,0,LARGURA);
  const u=x-X+c*t,v=z-Z-s*t,d=Math.hypot(u,v);
  if(limitar&&d>1e-7)limitar(u/d,v/d,d-RAIO);
  return d;
}

export function limitarRua(x,z,angulo,limitar){
  // As duas ombreiras têm folga para o corpo. Só o vão entre elas conecta
  // os dois pisos. A posição da folha restringe a passagem a cada subpasso.
  const esquerda=3.795, direita=4.605, dentro=6.18, rua=6.88;
  const a=x-esquerda,b=direita-x,interno=dentro-z,externo=z-rua;
  for(const lado of [-1,1]){
    const borda=lado<0?a:b;
    if(borda>=Math.max(interno,externo))limitar(-lado,0,borda);
    else if(interno>externo)limitar(0,-1,interno);
    else limitar(0,1,externo);
  }
  if(z>6.53){
    // O toldo mais próximo avança até z 13,895 na altura do visor.
    limitar(1,0,x+6.4);limitar(-1,0,6.4-x);limitar(0,-1,13.65-z);
    for(const [cx,cz,r] of fora){
      const u=x-cx,v=z-cz,d=Math.hypot(u,v);
      if(d>1e-7)limitar(u/d,v/d,d-r);
    }
  }else{
    limitar(1,0,x+5.5);limitar(-1,0,5.56-x);
  }
  if(z>6&&z<8.1&&x>3.2&&x<5.25)distancia(x,z,angulo,limitar);
}

// Um raio vindo de lado pode cruzar a parede antes de atingir o puxador aberto.
function livreAtePuxador(a,b){
  if(!a||Math.max(a.z,b.z)<6.32||Math.min(a.z,b.z)>6.70)return true;
  const dz=b.z-a.z;
  const dentro=t=>{
    const x=a.x+(b.x-a.x)*t;
    return x>=3.55&&x<=4.85;
  };
  if(Math.abs(dz)<1e-7)return dentro(0)&&dentro(1);
  return dentro(clamp((6.32-a.z)/dz,0,1))&&dentro(clamp((6.70-a.z)/dz,0,1));
}

export function criarPortaRua({scene,canvas,sons}){
  const folha=new T.Group();
  folha.name="Porta da rua";folha.userData.portaRua=true;
  folha.position.set(X,0,Z);scene.add(folha);
  montar(folha);
  let angulo=0,alvo=0,tempo=0,liberar=0,andamento=0,encerrada=false;
  const prontas=new Map();
  const ponto=new T.Vector3(),inversa=new T.Matrix4(),raio=new T.Ray();
  const caixa=new T.Box3(new T.Vector3(PUXADOR-.095,.865,-.19),new T.Vector3(PUXADOR+.095,1.445,.19));
  const lista=canvas.dataset;
  function registrar(estado){
    if(lista.portaRua!==estado)lista.portaRua=estado;
  }
  registrar("fechada");
  function acionar(){
    if(encerrada||tempo<liberar)return;
    alvo=alvo===0?ABERTURA:0;
    liberar=tempo+.48;
    const audio=typeof sons==="function"?sons():sons;
    audio?.portaRua?.(alvo>0);
    registrar(alvo?"abrindo":"fechando");
  }
  function clicar(ray){
    if(encerrada)return false;
    folha.updateWorldMatrix(true,false);
    inversa.copy(folha.matrixWorld).invert();
    raio.copy(ray.ray).applyMatrix4(inversa);
    // O clique pode atingir apenas o puxador da face visível. Em diagonal,
    // um raio que erra a alça da frente às vezes acerta a de trás pelo vidro.
    caixa.min.z=raio.origin.z<0?-.19:.05;
    caixa.max.z=raio.origin.z<0?-.05:.19;
    if(!raio.intersectBox(caixa,ponto)||ponto.distanceTo(raio.origin)>2.15)return false;
    if(!livreAtePuxador(ray.ray.origin,ponto.applyMatrix4(folha.matrixWorld)))return false;
    acionar();return true;
  }
  function toca(pos){
    if(!pos)return false;
    ponto.copy(pos).applyMatrix4(inversa);
    return Math.hypot(ponto.x-PUXADOR,ponto.y-clamp(ponto.y,.925,1.39),Math.abs(ponto.z)-.14)<.105;
  }
  function atualizar(dt,cabeca,maos=[]){
    if(encerrada)return;
    const passo=clamp(dt||0,0,.065);
    tempo+=passo;
    folha.updateWorldMatrix(true,false);
    inversa.copy(folha.matrixWorld).invert();
    // A mesma mão precisa sair do puxador antes de um novo contato, inclusive
    // após recuperar o rastreio ou soltar outro objeto.
    for(const h of prontas.keys())if(!maos.includes(h))prontas.delete(h);
    for(const h of maos){
      if(!passo||!h.frameReady||h.ocupada||h.aguardaSoltura){prontas.delete(h);continue}
      const perto=toca(h.tip)?h.tip:toca(h.midpoint)?h.midpoint:toca(h.palma)?h.palma:null;
      if(!perto){prontas.set(h,h.source);continue}
      const entrada=prontas.has(h)&&prontas.get(h)===h.source;
      prontas.delete(h);
      if(entrada&&(angulo===alvo||lista.portaRua==="aguardando")&&livreAtePuxador(cabeca,perto))acionar();
    }
    if(angulo===alvo){registrar(alvo?"aberta":"fechada");return}
    const proximo=clamp(andamento+(alvo?passo:-passo)/1.04,0,1);
    const novo=ABERTURA*T.MathUtils.smoothstep(proximo,0,1);
    // O arco da folha para antes do jogador. Nenhum impulso é aplicado à câmera.
    if(cabeca){
      const {x,z}=cabeca;
      const d=distancia(x,z,angulo);
      const n=Math.max(1,Math.ceil(Math.abs(novo-angulo)/.024));
      for(let k=1;k<=n;k++){
        if(distancia(x,z,angulo+(novo-angulo)*k/n)<Math.min(d,RAIO)-1e-6){
          registrar("aguardando");return;
        }
      }
    }
    andamento=proximo;angulo=novo;
    folha.rotation.y=angulo;
    folha.updateMatrixWorld(true);
    registrar(angulo===alvo?(alvo?"aberta":"fechada"):(alvo?"abrindo":"fechando"));
  }
  return {atualizar,clicar,get angulo(){return angulo},folha,
    encerrar(){encerrada=true;prontas.clear();delete lista.portaRua}};
}
