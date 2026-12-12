import * as T from "../../demo/assets/three.module.min.js";
import { criarAmbiente } from "./ambiente.js";
import { grupo,plano,mapa,texto,armarios,sinal } from "./objetos.js";
import { armarVidro } from "./reflexo.js";
import { criarSom,sinalAceso } from "./som.js";
import { criarFita } from "./fita.js";

const {clamp,smoothstep,lerp}=T.MathUtils;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const frente=V(0,0,-1),vertical=V(0,1,0);
const cores={ouro:0xffcd61,original:0x77fff0,montagem:0xd5adff};

// O corpo desliza pela lateral dos armários e pela barra da porta.
// Subpassos evitam atravessar um móvel com um delta longo de retomada.
function mover(x,z,dx,dz,destino){
  const noArmario=(u,v)=>u<-.068&&v>-.504&&v<.762;
  const livre=(u,v)=>!noArmario(u,v)&&!(u<.313&&v< -3.96);
  const limiteDireito=v=>1.139+.281*smoothstep(Math.abs(v+3.57),.417,.835);
  dx=Number.isFinite(dx)?clamp(dx,-9,9):0;
  dz=Number.isFinite(dz)?clamp(dz,-9,9):0;
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.083));
  // O rastreamento pode voltar com o corpo já dentro de um volume. Apenas
  // bloquear o passo seguinte o deixaria preso até um novo recentramento.
  if(noArmario(x,z)){
    if(-.068-x<Math.min(z+.504,.762-z))x=-.068;
    else z=z<.129?-.504:.762;
  }
  if(x<.313&&z< -3.96){
    if(.313-x< -3.96-z)x=.313;
    else z=-3.96;
  }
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
  const {envelope,numero}=armarios(raiz),placa=sinal(raiz);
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
  let luzVisivel=false;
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
  const fita=criarFita({
    terminou:()=>encerrado||entregue,
    ajustarSom(tocar,quadro){
      som.interromperChamada();
      if(tocar&&(viuDois||canal===2)&&quadro>=3&&quadro<4.11)som.tocar("canal2",quadro-3);
    },
    redesenhar:()=>atualizar(0,olhos,olhar,[],true),
    examinar
  });
  const resultados=[];
  function examinar(ray){
    // A lupa lê o objeto atual. A leitura não dispara ações, não toca som
    // nem altera o caderno enquanto a lente permanece sobre uma pista.
    function mira(obj,filhos=false){
      obj.updateWorldMatrix(true,filhos);
      resultados.length=0;
      ray.intersectObject(obj,filhos,resultados);
      return resultados.length>0&&resultados[0].distance<3.4;
    }
    if(mira(numero))return etapa==="sair"?"Armário 12. Foi aqui que encontrei a via.":"Armário 12. A via de Mauro já está comigo.";
    if(envelope.visible&&mira(envelope,true))return "Via original do portão de carga. Mauro assinou. Para Cida.";
    if(mira(placa,true))return etapa==="sair"?"Patamar 01. A via ficou atrás da placa.":"Os parafusos de baixo estão soltos. Há espaço atrás da placa.";
    if(mira(espelho.selo))return "Canal 02 da supervisão. Dois bipes curtos e um longo.";
    if(mira(alvos.um))return viuUm?"Manutenção, 01. Só chiado.":"Canal 01. Chama a manutenção.";
    if(mira(alvos.dois))return viuDois?"Supervisão, 02. A chamada teve três pulsos.":"Canal 02. Chama a supervisão.";
    if(etapa!=="vidro"&&mira(alvos.radio)){
      return luzVisivel?"A luz no cinto repete o sinal da supervisão.":"O rádio está preso ao cinto. O visor está apagado.";
    }
    if(mira(alvos.vidro))return etapa==="vidro"?"O vidro embaçou. As marcas estão do lado de cá.":"O homem está atrás de mim. A placa da estação aparece invertida.";
    return "";
  }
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
    fita.acao();
    som.localizar(olhos,olhar,alvos[id].position);
    libera=tempo+.235;
    switch(id){
      case "vidro":
        if(etapa==="escolher"){
          reviu=tempo;libera=tempo+1.32;fita.acao(3);
          som.tocar("canal2");aviso("O rádio no cinto responde ao canal 02.",3);
          break;
        }
        limpou=tempo;som.tocar("vidro");mudar("chamar",.83);
        fita.acao(Math.min(tempo,2.1));fita.anotar("Vi um homem atrás de mim no reflexo.");break;
      case "um":case "dois":{
        const numero=id==="um"?1:2;
        if(etapa==="escolher"){
          if(numero===1){
            negou=tempo;som.tocar("erro");
            aviso("O 01 só chiou. Toque no vidro para ouvir de novo.",5);
          }else{
            acertou=tempo;som.tocar("descoberta");mudar("placa",.48);
            fita.acao(5.3);fita.anotar("Quem me seguiu foi Mauro, da supervisão.");
          }
        }else{
          canal=numero;chamou=tempo;libera=tempo+.71;fita.acao(canal===2?3:2.1);
          som.tocar("canal"+canal);avisoFim=0;
        }
        break;
      }
      case "radio":
        achou=true;som.tocar("folha");
        fita.anotar("A luz no cinto respondeu ao canal 02.");
        liberarResposta();break;
      case "placa":
        som.tocar("placa");mudar("encaixar",.64);fita.acao(5.6);break;
      case "encaixar":
        som.tocar("guardar");mudar("sair",1.32);fita.acao(6.5);
        fita.anotar("Escondi a via atrás da placa do patamar 01.");break;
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
  function atualizar(dt,cabeca,direcao,maos=[],soQuadro=false){
    if(encerrado||entregue)return;
    const passo=clamp(Number.isFinite(dt)?dt:0,0,.15);
    tempo+=passo;
    const ouvir=fita.avancar(passo);
    const revisao=fita.revisao,quadroFita=fita.tempo;
    if(ouvir&&(viuDois||canal===2))som.tocar("canal2",quadroFita-3);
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
    const instante=revisao?quadroFita-6.5:t;
    const abertura=revisao?quadroFita-5.6:t;
    const oculto=guardando&&instante>=1.225;
    const inserindo=guardando&&instante>=0;
    const erguendo=etapa==="encaixar"||guardando&&!inserindo;
    placa.rotation.x=-.117-.367*(erguendo?smoothstep(abertura,0,.58):guardando?1-smoothstep(instante,.82,1.23):0);
    if(oculto)placa.rotation.x=-.1;
    envelope.visible=inserindo&&!oculto||(erguendo&&abertura>.42);
    if(envelope.visible){
      // Passa por baixo da borda da placa antes de subir no vão da parede.
      const u=inserindo?smoothstep(instante,.035,.744):0;
      const subir=inserindo?smoothstep(instante,.36,.91):0;
      const apresentar=inserindo?1:smoothstep(abertura,.42,.76);
      envelope.position.set(lerp(1.246,1.744,u),.555+.283*apresentar+.447*subir,-3.57);
      envelope.rotation.set(0,-Math.PI/2,.055*(1-u));
    }
    const canalAberto=canal===2&&etapa==="chamar";
    const revendo=etapa==="escolher"&&tempo-reviu<1.32;
    const registrado=viuDois||canal===2;
    const flash=revisao?registrado&&sinalAceso(quadroFita-3):revendo?sinalAceso(tempo-reviu):canalAberto&&sinalAceso(c%3.48);
    if(!soQuadro&&!revisao&&etapa==="chamar"&&c>.61){
      if(canal===1&&!viuUm){viuUm=true;fita.anotar("01 · Manutenção. Só ouvi chiado.");}
      if(canal===2&&!viuDois){viuDois=true;fita.anotar("02 · Supervisão. Dois bipes curtos e um longo.");}
      liberarResposta();
    }
    if(!revisao&&canalAberto&&!achou&&Math.floor(c/3.48)>anterior&&c>=3.48){
      anterior=Math.floor(c/3.48);som.tocar("canal2");
    }
    if(c<.6)anterior=0;
    const instanteAtor=revisao?quadroFita:tempo;
    luzVisivel=revisao?registrado&&quadroFita>=3.24:achou||canalAberto&&c>=.24;
    espelho.animar(instanteAtor,quadroFita,tempo-limpou,flash,revisao?luzVisivel&&quadroFita>=6.77:achou&&!revendo,
      olhos,pontoRadio,revisao?(registrado?quadroFita-3.24:Infinity):undefined);
    const visivel=pontoRadio.x> -1.61&&pontoRadio.x<-.09&&pontoRadio.y>1.045&&pontoRadio.y<2.15;
    alvos.radio.position.copy(pontoRadio);
    let fraseCanal="01   /   02      •      CHAMADA";
    if(revendo)fraseCanal=flash?"02    /    ▮ ▮ ▮":"02    /    ESCUTANDO";
    else if(etapa==="escolher")fraseCanal=tempo-negou<4?"O 01 FICOU EM SILÊNCIO":"QUEM ESTAVA ALI?";
    else if(acertou>0)fraseCanal="02   /   MAURO   •   SUPERVISÃO";
    else if(canal===1)fraseCanal=c>.86?"01    /    SEM RETORNO":"01    /    CHAMANDO";
    else if(canal===2)fraseCanal=flash?"02    /    ▮ ▮ ▮":c<.24?"02    /    CHAMANDO":"02    /    COM RETORNO";
    if(revisao&&registrado&&etapa!=="escolher"){
      fraseCanal=quadroFita<3.24?"02    /    ANTES DO SINAL":flash?"02    /    ▮ ▮ ▮":"02    /    COM RETORNO";
    }
    espelho.painel(etapa==="escolher",fraseCanal);
    ativos.length=0;
    if(etapa==="chamar"||etapa==="escolher"){
      ativos.push(alvos.um,alvos.dois);
      if(etapa==="escolher")ativos.push(alvos.vidro);
      if(canalAberto&&luzVisivel&&visivel&&!achou)ativos.unshift(alvos.radio);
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
    if(etapa==="vidro"&&olhos.x<-.04&&olhos.z>.74&&olhos.z<1.37&&olhar.z<-.28){
      orientacao="Passe à direita do armário 12 para chegar ao vidro.";
    }
    const ferramenta=!!canvas?.dataset?.ferramenta;
    const guia=!ferramenta&&!(etapa==="chamar"&&canalAberto&&!achou&&visivel&&c<7.8);
    if(revisao&&registrado&&etapa==="chamar"&&!achou&&quadroFita<3.24){
      linha="O rádio no cinto ainda está apagado.";
      orientacao="Avance até o primeiro bipe ou chame o canal 02.";
      marca.copy(alvos.dois.position);alvo2=null;
    }
    if(revisao&&guardando&&quadroFita<7.73){
      titulo="REPLAY    /    PATAMAR 01";
      linha=quadroFita<5.6?"Eu ainda estava com a via.":"A via coube no vão atrás da placa.";
      orientacao="Aos 8 s, a placa já cobre o envelope.";
    }
    marcar(guia?marca:null,quadro,tempo,perto,etapa==="chamar"&&canalAberto&&!achou?cores.original:cores.ouro);
    outro(ferramenta?null:alvo2,quadro,tempo+.6,perto);
    legenda.escrever(titulo,linha,orientacao,cor);
    const largura=xr?1.38:Math.min(2.18*fov*aspecto,2.77*fov);
    const faixa=legenda.faixa;
    faixa.visible=!ferramenta;
    faixa.scale.set(largura,largura*218/1536,1);
    // Conservar a área dos dois canais e o vão de inserção livres.
    // A barra de ferramentas ocupa o rodapé. O texto da fase sai de cena
    // enquanto o caderno ou a lente está aberto, inclusive no visor.
    const emCima=!xr||(noPosto&&!olhandoTeclas)||etapa==="encaixar"||(guardando&&t<1.3);
    const recuo=!xr&&canvas?.clientWidth<750?Math.min(.46,135/Math.max(1,canvas.clientHeight)):0;
    const yFaixa=(xr?(olhandoTeclas?.81:.675):(1.19-recuo)*fov-faixa.scale.y*.56)*(emCima?1:-1);
    faixa.position.set(0,yFaixa,-1.295).applyQuaternion(quadro).add(olhos);
    faixa.quaternion.copy(quadro);
    if(!soQuadro)contatos(maos);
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
  return {atualizar,clicar,ativarAudio,encerrar,mover,memoria:fita.memoria};
}
