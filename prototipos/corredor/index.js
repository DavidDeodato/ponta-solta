import * as T from "../../demo/assets/three.module.min.js";
import { criarAmbiente } from "./ambiente.js";
import { grupo,plano,mapa,texto,armarios,sinal } from "./objetos.js";
import { armarVidro } from "./reflexo.js";
import { criarSom,sinalAceso } from "./som.js";

const {clamp,smoothstep,lerp}=T.MathUtils;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const frente=V(0,0,-1),vertical=V(0,1,0);
const cores={ouro:0xffcd61,original:0x77fff0,montagem:0xd5adff};

// O corpo desliza pela lateral dos armários e pela barra da porta.
// Subpassos evitam atravessar um móvel com um delta longo de retomada.
function mover(x,z,dx,dz,destino){
  const livre=(u,v)=>!(u<-.068&&v>-.504&&v<.762)&&!(u<.313&&v< -3.96);
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.083));
  const limiteDireito=v=>1.139+.281*smoothstep(Math.abs(v+3.57),.417,.835);
  for(let k=0;k<n;k++){
    const nz=clamp(z+dz/n,-4.678,3.06),nx=clamp(x+dx/n,-1.46,limiteDireito(nz));
    if(livre(nx,z))x=nx;
    if(livre(x,nz))z=nz;
  }
  destino.x=x;destino.z=z;
  return destino;
}

function legendar(raiz){
  const tex=mapa(1536,218,()=>{});
  tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
  const faixa=plano(raiz,0,0,0,1,1,tex,{transparent:true,depthTest:false,depthWrite:false});
  faixa.renderOrder=440;
  faixa.name="Memória 03 · voz de Téo";
  let anterior="";
  return {faixa,escrever(titulo,fala,dica,cor){
    const id=titulo+fala+dica+cor;
    if(anterior===id)return;
    anterior=id;
    const g=tex.image.getContext("2d");
    const tinta="#"+cor.toString(16).padStart(6,"0");
    g.clearRect(0,0,1536,218);
    const fundo=g.createLinearGradient(0,0,1536,0);
    fundo.addColorStop(0,"#08101500");fundo.addColorStop(.08,"#081015ec");
    fundo.addColorStop(.92,"#081015ec");fundo.addColorStop(1,"#08101500");
    g.fillStyle=fundo;g.fillRect(0,0,1536,218);
    texto(g,titulo,768,38,36,tinta,"center","bold",1296);
    texto(g,fala,768,103,57,"#fffbec","center","bold",1296);
    texto(g,dica,768,172,45,"#eee9d6","center","normal",1296);
    tex.needsUpdate=true;
    faixa.userData.legenda=[titulo,fala,dica];
  }};
}

function brilho(raiz){
  const alvo=grupo(raiz);
  const aro=plano(alvo,0,0,0,.164,.164,mapa(192,192,g=>{
    const h=g.createRadialGradient(96,96,2,96,96,96);
    h.addColorStop(0,"#fff8");h.addColorStop(.5,"#fff4");h.addColorStop(1,"#fff0");
    g.fillStyle=h;g.fillRect(0,0,192,192);
    g.strokeStyle="white";g.lineWidth=4;
    for(let i=0;i<4;i++){
      g.beginPath();g.arc(96,96,42,i*Math.PI/2+.1,i*Math.PI/2+1.47);g.stroke();
    }
    g.beginPath();g.arc(96,96,7,0,7);g.fillStyle="white";g.fill();
  }),{transparent:true,depthWrite:false,color:cores.ouro});
  aro.renderOrder=8;
  const pos=new T.BufferAttribute(new Float32Array(45),3);
  const g=new T.BufferGeometry();g.setAttribute("position",pos);
  const pontos=new T.Points(g,new T.PointsMaterial({size:.009,color:cores.ouro,transparent:true,opacity:.83,depthWrite:false}));
  pontos.frustumCulled=false;alvo.add(pontos);
  return (lugar,rot,t,perto,cor=cores.ouro)=>{
    alvo.visible=!!lugar;
    if(!lugar)return;
    alvo.position.copy(lugar);alvo.quaternion.copy(rot);
    aro.rotation.z=t*.37;
    aro.scale.setScalar((1+.105*Math.sin(4.7*t))*(perto?1.27:1));
    aro.material.color.setHex(cor);pontos.material.color.setHex(cor);
    for(let i=0;i<15;i++){
      const a=i*2.39+t*.55,b=(i*.117+t*.26)%1;
      pos.setXYZ(i,.088*Math.sin(a)*(1-b*.45),b*.195-.08,.008+.021*Math.cos(a));
    }
    pos.needsUpdate=true;
  };
}

function descartar(raiz){
  const recursos=new Set();
  raiz.traverse(n=>{
    if(n.skeleton)recursos.add(n.skeleton);
    if(n.userData.compartilhado)return;
    if(n.geometry)recursos.add(n.geometry);
    if(n.material)for(const m of Array.isArray(n.material)?n.material:[n.material]){
      recursos.add(m);
      for(const item of Object.values(m))if(item?.isTexture)recursos.add(item);
    }
  });
  for(const item of recursos)item.dispose();
  raiz.removeFromParent();
}

export function criarCorredor({scene,camera,renderer,rig,canvas,aoConcluir}){
  const raiz=grupo(scene);
  raiz.name="Memória 03 · Corredor de serviço";
  const ambiente=criarAmbiente(raiz),som=criarSom();
  const {envelope}=armarios(raiz),placa=sinal(raiz);
  const espelho=armarVidro(raiz);
  const legenda=legendar(raiz),marcar=brilho(raiz),outro=brilho(raiz);
  const olhos=V(0,1.6,1.75),olhar=frente.clone(),pontoRadio=V(),dest=V(),rel=V();
  const quadro=new T.Quaternion(),mat=new T.Matrix4(),ponto=V(),marca=V(),marca2=V();
  const maoAnterior=new Map();
  const alvos={},ativos=[];
  // Volumes locais invisíveis. A colisão das mãos usa o mesmo volume do clique.
  function alvo(nome,x,y,z,w,h,d){
    const item=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial());
    item.visible=false;item.name="Contato · "+nome;
    item.position.set(x,y,z);
    item.geometry.computeBoundingBox();
    item.userData.acao=nome;
    alvos[nome]=item;raiz.add(item);
    return item;
  }
  alvo("vidro",-.85,1.62,-4.416,1.599,1.086,.1);
  alvo("um",-1.198,.872,-4.254,.64,.272,.121);
  alvo("dois",-.502,.872,-4.254,.64,.272,.121);
  alvo("radio",0,0,0,.258,.243,.14);
  alvo("placa",1.656,1.32,-3.57,.182,.759,.81);
  alvo("encaixar",1.393,1.043,-3.57,.404,.65,.8);
  alvo("sair",.88,1.103,-5.017,1.238,.522,.147);

  let tempo=0,etapa="vidro",desde=0,limpou=Infinity;
  let canal=0,chamou=-Infinity,anterior=-Infinity,acertou=-Infinity,negou=-Infinity,reviu=-Infinity;
  let indicio="",avisoFim=0,encerrado=false,entregue=false,libera=0;
  let viuUm=false,viuDois=false,achou=false,perto=false,olhandoTeclas=false;
  const textos={
    vidro:["03    /    CORREDOR DE SERVIÇO     ·     17h","Estou com a via. Quem entrou no corredor?","Ouço passos. Há um vidro embaçado perto da escada."],
    chamar:["MONTAGEM    /    RAFAEL?","Vi um homem. De quem era o rádio?","Teste os dois canais abaixo do vidro."],
    escolher:["FRAGMENTO ORIGINAL    /    O RÁDIO","Quem me seguiu até o patamar?","Escolha um nome no posto de rádio."],
    placa:["FRAGMENTO ORIGINAL    /    MAURO","Ele viu o envelope. Preciso escondê-lo.","À direita da escada, a placa de saída está solta."],
    encaixar:["PATAMAR    /    01","O envelope cabe atrás da placa.","Toque na abertura para encaixar a via."],
    sair:["VIA GUARDADA    /    PATAMAR 01","O envelope ficou aqui. O vídeo está comigo.","Quando quiser descer, use a barra da porta."]
  };
  function aviso(frase,duracao=3.2){
    indicio=frase;avisoFim=tempo+duracao;
  }
  function mudar(proxima,bloqueio=.29){
    etapa=proxima;desde=tempo;libera=tempo+bloqueio;
    avisoFim=0;indicio="";
    raiz.userData.etapa=etapa;
  }
  function liberarResposta(){
    if(achou&&viuUm&&viuDois){
      mudar("escolher",.47);
      som.tocar("descoberta");
    }
  }
  function agir(id){
    if((tempo<libera&&id!=="radio")||encerrado||entregue)return false;
    if(!ativos.includes(alvos[id]))return false;
    som.localizar(olhos,olhar,alvos[id].position);
    libera=tempo+.235;
    switch(id){
      case "vidro":
        if(etapa==="escolher"){
          reviu=tempo;libera=tempo+1.32;
          som.tocar("canal2");aviso("O rádio no cinto responde ao canal 02.",3);
          break;
        }
        limpou=tempo;som.tocar("vidro");mudar("chamar",.83);break;
      case "um":case "dois":{
        const numero=id==="um"?1:2;
        if(etapa==="escolher"){
          if(numero===1){
            negou=tempo;som.tocar("erro");
            aviso("O 01 só chiou. Toque no vidro para ouvir de novo.",5);
          }else{
            acertou=tempo;som.tocar("descoberta");mudar("placa",.48);
          }
        }else{
          canal=numero;chamou=tempo;libera=tempo+.71;
          som.tocar("canal"+canal);avisoFim=0;
        }
        break;
      }
      case "radio":
        achou=true;som.tocar("folha");
        liberarResposta();break;
      case "placa":
        som.tocar("placa");mudar("encaixar",.64);break;
      case "encaixar":
        som.tocar("guardar");mudar("sair",1.32);break;
      case "sair":
        entregue=true;som.tocar("porta");aoConcluir?.();break;
      default:return false;
    }
    return true;
  }
  function clicar(raycaster){
    if(encerrado||entregue||!raycaster)return false;
    const hits=raycaster.intersectObjects(ativos,false);
    if(!hits.length)return false;
    const {distance,object}=hits[0];
    if(distance>2.65){aviso("Chegue mais perto para examinar.");return false;}
    return agir(object.userData.acao);
  }
  function contatos(maos){
    perto=false;
    let acionado=false;
    for(const m of maos){
      if(!m?.frameReady)continue;
      const chave=m.side??m;
      const anterior=maoAnterior.get(chave)??{fechada:false,encostou:false};
      const fechada=!!m.closed;
      let melhor=null,d=Infinity;
      const pontos=[m.tip,m.midpoint,m.palma];
      for(const obj of ativos){
        for(const p of pontos){
          if(!p||!Number.isFinite(p.x+p.y+p.z))continue;
          ponto.copy(p).sub(obj.position);
          const dist=obj.geometry.boundingBox.distanceToPoint(ponto);
          if(dist<d){melhor=obj;d=dist;}
        }
      }
      const tocou=d<.035;
      perto||=d<.17;
      if(!acionado&&melhor&&(
        (fechada&&!anterior.fechada&&d<.155)||(!fechada&&!anterior.fechada&&tocou&&!anterior.encostou))){
        acionado=agir(melhor.userData.acao);
      }
      maoAnterior.set(chave,{fechada,encostou:tocou||(anterior.encostou&&d<.09)});
    }
  }
  function atualizar(dt,cabeca,direcao,maos=[]){
    if(encerrado||entregue)return;
    tempo+=clamp(Number.isFinite(dt)?dt:0,0,.15);
    if(cabeca)olhos.copy(cabeca);
    if(direcao&&direcao.lengthSq()>.001)olhar.copy(direcao).normalize();
    const xr=!!renderer?.xr?.isPresenting||maos.some(m=>m?.frameReady);
    const t=tempo-desde,c=tempo-chamou;
    const fov=xr?1:Math.tan((camera?.fov??63)*Math.PI/360);
    const aspecto=xr?1.16:camera?.aspect||canvas?.clientWidth/canvas?.clientHeight||1;
    mat.lookAt(olhos,dest.copy(olhos).add(olhar),vertical);
    quadro.setFromRotationMatrix(mat);
    ambiente(tempo);
    const guardando=etapa==="sair";
    const oculto=guardando&&t>=1.225;
    placa.rotation.x=-.117-.367*(etapa==="encaixar"?smoothstep(t,0,.58):guardando?1-smoothstep(t,.82,1.23):0);
    if(oculto)placa.rotation.x=-.1;
    envelope.visible=guardando&&!oculto||(etapa==="encaixar"&&t>.42);
    if(envelope.visible){
      // Passa por baixo da borda da placa antes de subir no vão da parede.
      const u=guardando?smoothstep(t,.035,.744):0;
      const subir=guardando?smoothstep(t,.36,.91):0;
      const apresentar=guardando?1:smoothstep(t,.42,.76);
      envelope.position.set(lerp(1.246,1.744,u),.555+.283*apresentar+.447*subir,-3.57);
      envelope.rotation.set(0,-Math.PI/2,.055*(1-u));
    }
    const canalAberto=canal===2&&etapa==="chamar";
    const revendo=etapa==="escolher"&&tempo-reviu<1.32;
    const flash=revendo?sinalAceso(tempo-reviu):canalAberto&&sinalAceso(c%3.48);
    if(etapa==="chamar"&&c>.61){
      if(canal===1)viuUm=true;
      if(canal===2)viuDois=true;
      liberarResposta();
    }
    if(canalAberto&&!achou&&Math.floor(c/3.48)>anterior&&c>=3.48){
      anterior=Math.floor(c/3.48);som.tocar("canal2");
    }
    if(c<.6)anterior=0;
    espelho.animar(tempo,tempo,tempo-limpou,flash,achou&&!revendo,olhos,pontoRadio);
    const visivel=pontoRadio.x> -1.61&&pontoRadio.x<-.09&&pontoRadio.y>1.045&&pontoRadio.y<2.15;
    alvos.radio.position.copy(pontoRadio);
    let fraseCanal="01   /   02      •      CHAMADA";
    if(revendo)fraseCanal=flash?"02    /    ▮ ▮ ▮":"02    /    ESCUTANDO";
    else if(etapa==="escolher")fraseCanal=tempo-negou<4?"O 01 FICOU EM SILÊNCIO":"QUEM ESTAVA ALI?";
    else if(acertou>0)fraseCanal="02   /   MAURO   •   SUPERVISÃO";
    else if(canal===1)fraseCanal=c>.86?"01    /    SEM RETORNO":"01    /    CHAMANDO";
    else if(canal===2)fraseCanal=flash?"02    /    ▮ ▮ ▮":c<.24?"02    /    CHAMANDO":"02    /    COM RETORNO";
    espelho.painel(etapa==="escolher",fraseCanal);
    ativos.length=0;
    if(etapa==="chamar"||etapa==="escolher"){
      ativos.push(alvos.um,alvos.dois);
      if(etapa==="escolher")ativos.push(alvos.vidro);
      if(canalAberto&&c>=.24&&visivel&&!achou)ativos.unshift(alvos.radio);
    }else ativos.push(alvos[etapa]);
    for(const obj of ativos)obj.updateMatrixWorld(true);
    // Ao olhar para as teclas em XR, a faixa superior encobria a luz no cinto.
    // A diferença de ângulos evita alternar a posição por pequenos tremores.
    const noPosto=etapa==="chamar"||etapa==="escolher";
    olhandoTeclas=xr&&noPosto&&olhar.y<(olhandoTeclas?-.55:-.61);
    let [titulo,fala,dica]=textos[etapa];
    let linha=fala,orientacao=dica,cor=cores.ouro,alvo2=null;
    marca.copy(ativos[0].position);
    switch(etapa){
      case "vidro":
        marca.y=1.482;
        if(olhos.z< -1.34||t>14){
          linha="É o Rafael atrás de mim de novo?";
          orientacao="Limpe o vidro do posto de rádio para ver o reflexo.";
        }else if(t>=4.5&&t<9){
          linha="Rafael me pediu pra levar a via até a Cida.";
          orientacao="Os passos estão cada vez mais perto.";
        }else if(t>=9){
          linha="Liguei a câmera quando Mauro falou do acidente.";
          orientacao="Mauro   “Ele já assinou que a culpa foi dele.”";
        }
        cor=cores.montagem;
        break;
      case "chamar":
        cor=canalAberto||achou?cores.original:cores.montagem;
        marca.set(-1.44,.793,-4.25);alvo2=marca2.set(-.26,.793,-4.25);
        if(canal===1&&c>.7){
          linha="O canal da manutenção só chiou.";
          orientacao="O que acontece no canal 02?";
          marca.copy(marca2);alvo2=null;
        }
        if(canalAberto&&c>=.24){
          titulo="FRAGMENTO ORIGINAL    /    CHAMADA 02";
          linha=achou?"A luz veio do rádio no cinto dele.":"O rádio respondeu. Vi uma luz no vidro.";
          orientacao=achou?(viuUm?"O canal 01 ficou mudo.":"Falta conferir o canal 01."):visivel?"Toque na luz do rádio refletida no vidro.":"Fique de frente para o vidro.";
          if(!achou&&visivel){
            marca.copy(pontoRadio);
            if(olhandoTeclas)orientacao="Erga o olhar e toque na luz refletida no vidro.";
          }
          alvo2=null;
        }
        if(!canal&&t>10)orientacao="Os botões 01 e 02 ficam abaixo do vidro.";
        break;
      case "escolher":
        cor=cores.original;
        marca.set(-1.44,.793,-4.25);alvo2=marca2.set(-.26,.793,-4.25);
        if(t>8)orientacao="Escolha um nome ou toque no vidro para rever.";
        break;
      case "placa":
        marca.set(1.602,1.045,-3.57);
        if(t<4.3){linha="Era o Mauro. O rádio dele respondeu no 02.";orientacao="Ele me viu filmar quando falou do acidente.";}
        break;
      case "encaixar":marca.set(1.352,1.066,-3.57);break;
      case "sair":
        marca.z=-4.947;
        if(t<1.24){titulo="PATAMAR    /    01";linha="A via cabe aqui.";orientacao="";}else cor=cores.original;
        break;
    }
    if(tempo<avisoFim)orientacao=indicio;
    const rumo=rel.copy(marca).sub(olhos);
    const lado=-olhar.z*rumo.x+olhar.x*rumo.z;
    const fora=rumo.dot(olhar)<rumo.length()*.42;
    if(fora&&t>4.2&&tempo>avisoFim){
      const seta=lado<0?"‹   Vire à esquerda":"Vire à direita   ›";
      orientacao=Math.abs(rumo.y)>Math.hypot(rumo.x,rumo.z)?(rumo.y<0?"Olhe para baixo.":"Olhe para cima."):seta;
    }
    if(!xr&&olhos.z< -3.53&&olhos.x<.27&&t>2.6&&tempo>avisoFim&&
      (etapa==="chamar"||etapa==="escolher")&&olhar.z<-.44){
      orientacao="Recue um passo para ver o vidro e os dois botões.";
    }
    const guia=!(etapa==="chamar"&&canalAberto&&!achou&&visivel&&c<7.8);
    marcar(guia?marca:null,quadro,tempo,perto,etapa==="chamar"&&canalAberto&&!achou?cores.original:cores.ouro);
    outro(alvo2,quadro,tempo+.6,perto);
    legenda.escrever(titulo,linha,orientacao,cor);
    const largura=xr?1.38:Math.min(2.18*fov*aspecto,2.77*fov);
    const faixa=legenda.faixa;
    faixa.scale.set(largura,largura*218/1536,1);
    // Conservar a área dos dois canais e o vão de inserção livres.
    const emCima=(noPosto&&!olhandoTeclas)||etapa==="encaixar"||(guardando&&t<1.3);
    const yFaixa=(xr?(olhandoTeclas?.81:.675):1.19*fov-faixa.scale.y*.56)*(emCima?1:-1);
    faixa.position.set(0,yFaixa,-1.295).applyQuaternion(quadro).add(olhos);
    faixa.quaternion.copy(quadro);
    contatos(maos);
  }
  function encerrar(){
    if(encerrado)return;
    encerrado=true;som.encerrar();espelho.descartar();
    descartar(raiz);maoAnterior.clear();
  }
  let passos=false;
  function ativarAudio(){
    if(encerrado)return;
    som.ativar();
    if(!passos&&etapa==="vidro"){
      passos=true;som.tocar("passos");
    }
  }
  mudar("vidro",0);atualizar(0,olhos,olhar,[]);
  return {atualizar,clicar,ativarAudio,encerrar,mover};
}
