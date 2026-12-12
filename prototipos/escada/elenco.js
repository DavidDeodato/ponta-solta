import * as T from '../../demo/assets/three.module.min.js';
import {criarPersonagemAnimado} from '../cafe-memoria/personagens-animados.js';
import {carregarPersonagensXR} from '../cafe-memoria/personagens-xr/carregar.js';
import {v,grupo,caixa,face,aceso,oval,halo,tela,mix,suave as s} from './formas.js';

const CHAO = .45;
const aparelhoCaido = v(.48,.316,-.755);

// O protagonista mantém o ciano da lembrança do café. Os pontos de contato
// são reconstruídos a cada quadro, inclusive ao rever um trecho anterior.
function criarAtor(pai,dados,nome,altura) {
  const ator=criarPersonagemAnimado(dados,{altura});
  ator.root.name=nome;
  ator.mesh.material = nome==='Téo' ?
    new T.MeshLambertMaterial({color:0x63c4d2,emissive:0x123552,transparent:true,opacity:.75,depthWrite:true}) :
    ator.mesh.material.clone();
  ator.mesh.userData.materialLocal=true;
  pai.add(ator.root);
  ator.sombra = face(pai,halo(),0,.454,0,.9,.56);
  ator.sombra.name='Sombra de '+nome;
  ator.sombra.rotation.x=-Math.PI/2;
  return ator;
}

function identificacao(ator,mauro) {
  const etiqueta=tela(384,192), ctx=etiqueta.g;
  ctx.fillStyle='#fff4d1';ctx.fillRect(0,0,384,192);
  ctx.fillStyle=mauro?'#b34b24':'#266b79';ctx.fillRect(0,0,384,63);
  ctx.fillStyle='#fff9ea';ctx.textAlign='center';ctx.font='bold 40px Arial';
  ctx.fillText(mauro?'SUPERVISÃO':'MANUTENÇÃO',192,47);
  ctx.fillStyle='#17232f';ctx.font='900 82px Arial';ctx.fillText(mauro?'MAURO':'RAFAEL',192,156);
  const peito=ator.bones.peito;
  const cracha=grupo(peito,'Crachá',mauro?.051:-.052,.024,.103);
  cracha.rotation.y=mauro?.23:-.23;
  caixa(cracha,0x1a2535,0,0,0,.088,.049,.004);
  face(cracha,etiqueta.mat,0,0,.0023,.082,.041);
  if (!mauro) return;
  const radio=grupo(ator.bones.pelvis,'Rádio de Mauro',.101,.017,.064);
  radio.rotation.set(-.06,.36,-.05);
  caixa(radio,0x242230,0,0,0,.059,.099,.043);
  caixa(radio,0xbb532a,0,-.013,.022,.06,.052,.004);
  caixa(radio,0x1b1822,-.019,.09,0,.007,.095,.007);
  caixa(radio,0x2a2633,.017,.057,0,.016,.016,.016);
  for(let i=0;i<4;i++)caixa(radio,0x241a2b,0,-.026+i*.009,.025,.046,.004,.003);
  const led=aceso(0xffb334);
  caixa(radio,led,0,.027,.023,.036,.017,.003);
  return led;
}

function criarCelular(pai) {
  const g=grupo(pai,'Celular de Téo');
  caixa(g,0x161524,0,0,0,.091,.17,.015);
  const aro=aceso(0x79e2fc);
  caixa(g,aro,0,0,0,.093,.165,.009);
  const t=tela(144,272), c=t.g;
  c.fillStyle='#17649a';c.fillRect(0,0,144,272);
  c.fillStyle='#64c3d8';c.fillRect(4,50,136,157);
  c.fillStyle='#ff5638';c.beginPath();c.arc(72,235,20,0,Math.PI*2);c.fill();
  c.fillStyle='white';c.textAlign='center';c.font='bold 28px Arial';c.fillText('● REC',72,35);
  c.strokeStyle='white';c.lineWidth=3;c.strokeRect(20,65,104,125);
  face(g,t.mat,0,0,.008,.086,.16);
  const vidro=tela(144,272),ctx=vidro.g;
  ctx.lineWidth=6;ctx.strokeStyle='#efffff';
  for(const linha of [
    [0,79,24,88,43,82,58,113,101,155,107,182,144,193],
    [43,82,58,66,63,41,108,0],[43,82,37,124,20,167,20,199,0,227],
    [43,82,89,79,144,58],[24,88,12,64,0,60],[20,167,49,199,57,272]
  ]){
    ctx.beginPath();ctx.moveTo(linha[0],linha[1]);
    for(let i=2;i<linha.length;i+=2)ctx.lineTo(linha[i],linha[i+1]);
    ctx.strokeStyle='#063049';ctx.lineWidth=9;ctx.stroke();
    ctx.strokeStyle='#efffff';ctx.lineWidth=4;ctx.stroke();
  }
  const trinca=face(g,vidro.mat,0,0,.0087,.086,.16);
  trinca.name='Vidro trincado';trinca.renderOrder=2;
  caixa(g,0x141828,-.026,.063,-.01,.03,.034,.007);
  return g;
}
function criarBolsa(pai) {
  const b=grupo(pai,'Bolsa aberta',-.04,.426,-.814);
  b.rotation.y=-.44;
  oval(b,0x603828,0,0,0,.20,.125,.125);
  oval(b,0x241821,0,.098,0,.157,.041,.073);
  const alca=new T.Mesh(new T.TorusGeometry(.117,.011,6,24,Math.PI),new T.MeshLambertMaterial({color:0x704737}));
  alca.position.set(0,.072,.084);b.add(alca);
  caixa(b,0xd6ae63,.024,.017,.122,.036,.035,.012);
  face(pai,halo(),-.04,.306,-.81,.57,.27).rotation.x=-Math.PI/2;
  return b;
}

function pose(ator,x,z,yaw,dist,k,t) {
  ator.root.position.set(x,CHAO,z);
  ator.root.rotation.set(0,yaw,0,'YXZ');
  ator.posarCaminhando(dist,k,t);
  ator.bones.cabeca.rotation.y=0;
  ator.sombra.position.set(x,CHAO+.006,z);
}

const eixoX=v(1,0,0), rotacaoPerna=new T.Quaternion();
function abaixar(ator,k,passo) {
  // Preserve a alternância da marcha até plantar o pé de apoio. A flexão
  // do quadril assume as pernas só durante a chegada ao agachamento.
  const b=ator.bones;
  const coxa=-1.77*k,canela=2.68*k;
  const apoio=Math.max(s(k,0,.32),1-s(passo,.01,.49));
  b.pelvis.position.y=mix(b.pelvis.position.y,.066+.185*Math.cos(coxa)+.255*Math.cos(coxa+canela),apoio);
  b.torso.rotation.x+=1.32*k;
  b.peito.rotation.x+=.38*k;
  b.cabeca.rotation.x-=.60*k;
  for (const lado of ['D','E']) {
    b['coxa'+lado].quaternion.slerp(rotacaoPerna.setFromAxisAngle(eixoX,coxa),apoio);
    b['canela'+lado].quaternion.slerp(rotacaoPerna.setFromAxisAngle(eixoX,canela),apoio);
    b['pe'+lado].quaternion.slerp(rotacaoPerna.setFromAxisAngle(eixoX,-coxa-canela),apoio);
  }
}
// O polo dos cotovelos do café pressupõe alguém em pé. Deitado, cada braço
// precisa contornar a quina do degrau antes que a palma possa descansar.
function apoiarBraco(b,lado,u) {
  if(u===0)return;
  const direito=lado==='D';
  const alinhar=(origem,ponta,alvo)=>{
    const dir=origem.parent.worldToLocal(alvo).sub(origem.position).normalize();
    const rotacao=new T.Quaternion().setFromUnitVectors(ponta.position.clone().normalize(),dir);
    origem.quaternion.slerp(rotacao,u);
  };
  const cima=b['braco'+lado],baixo=b['antebraco'+lado],mao=b['mao'+lado];
  alinhar(cima,baixo,direito?v(.021,.37,-.524):v(-.98,.365,-.54));
  alinhar(baixo,mao,direito?v(.241,.251,-.408):v(-1.171,.196,-.397));
}
function teoNoTempo(teo,t) {
  const recuo=s(t,.85,1.75);
  const q=s(t,2,2.92), peso=s(t,2.15,2.92);
  const x=-.243-.09*recuo-.052*q, z=-1.295+.118*recuo+.141*q;
  const giro=1.97+.99*q;
  pose(teo,x,z,giro,0,0,t);
  const b=teo.bones;
  // A rotação é centrada no quadril, sem girar o observador.
  const queda= -1.942*q+.083*Math.sin(Math.PI*s(t,2.91,3.23));
  const pivot=v(0,.506,-.035).multiplyScalar(1.75);
  teo.root.rotation.x=queda;
  teo.root.position.set(x,1.336-.707*peso,z).sub(pivot.applyQuaternion(teo.root.quaternion));
  b.torso.rotation.x=.08-.142*q;
  b.peito.rotation.x=.03-.095*q;
  const susto=s(t,2.02,2.22)*(1-s(t,2.22,2.57));
  b.cabeca.rotation.x=-.045-.23*q-.27*susto;
  b.torso.rotation.x-=.126*susto;
  b.cabeca.rotation.y=-.18+.57*q;
  for(const [lado,a] of [['D',1],['E',.68]]) {
    b['coxa'+lado].rotation.set(.095*q,0,-.093*q*a);
    b['canela'+lado].rotation.set(.57*q,0,0);
    b['pe'+lado].rotation.set(-.1*q,0,0);
  }
  teo.segurar('direita',v(.158-.18*recuo,1.82-.19*recuo,-1.205+.23*recuo),1-s(t,2.10,2.4));
  teo.segurar('esquerda',v(-.05,1.39,-1.59),.72*(1-q));
  if(q>0) {
    const abrir=q*(1-s(t,2.84,3.35));
    b.bracoD.rotation.x-=.36*abrir;
    b.bracoE.rotation.x+=.4*abrir;
    b.bracoE.rotation.z+=.46*abrir;
    b.bracoD.rotation.z-=.44*abrir;
    apoiarBraco(b,'D',s(t,2.73,3.17));
    apoiarBraco(b,'E',s(t,2.57,3.16));
  }
  teo.sombra.position.z=mix(z,-1.19,q);
  teo.sombra.scale.x=1+q*.42;
}
function agressao(ator,teo,celular,bolsa,led,t) {
  celular.getObjectByName('Vidro trincado').visible=t>=2.66;
  const avanca=s(t,.54,1.68), corre=s(t,2.87,3.93), sai=s(t,6.37,8.18);
  const volta=s(t,6.04,6.88);
  const x=.53-.198*avanca+.114*corre-1.25*sai;
  const z=-1.693+.26*avanca+.25*corre-2.65*sai;
  const yaw=-1.17+.92*corre-.71*s(t,4.86,5.53)-1.84*volta;
  const anda=.5*Math.sin(avanca*Math.PI)+Math.sin(corre*Math.PI)*.61+Math.sin(sai*Math.PI);
  pose(ator,x,z,yaw,.36*avanca+.31*corre+2.92*sai,anda,t);
  const pega=s(t,3.56,4.36)*(1-s(t,4.43,5.07));
  const busca=s(t,5.1,5.57)*(1-s(t,5.87,6.34));
  abaixar(ator,pega+.955*busca,anda);
  const tomada=s(t,.56,1.04)*(1-s(t,1.13,1.59));
  const golpe=s(t,1.57,2.01)*(1-s(t,2.21,2.64));
  // Primeiro o telefone, depois o rosto de Téo. Antes de abandonar a
  // bolsa, Mauro procura com o olhar a passagem para o corredor.
  const camera=s(t,.13,.69)*(1-s(t,1.19,1.65));
  const degrau=s(t,2.15,3.07)*(1-s(t,4.61,5.1));
  const porta=s(t,5.71,6.15)*(1-s(t,6.22,6.92));
  ator.bones.torso.rotation.x+=.43*golpe;
  ator.bones.cabeca.rotation.x+=.20*camera+.48*degrau-.36*pega+.1*busca-.17*porta;
  ator.bones.cabeca.rotation.y=.34*camera+.23*degrau-.97*porta;
  const maoTeo=teo.pontoMao('direita');
  ator.segurar('esquerda',maoTeo,tomada);
  const ombro=teo.bones.peito.localToWorld(v(.019,.056,.087));
  ator.segurar('esquerda',ombro,golpe);
  ator.segurar('esquerda',aparelhoCaido,s(t,3.58,4.27)*(1-s(t,4.48,4.96)));
  ator.segurar('direita',v(-.037,.539+.034*Math.sin(t*23),-.827),busca);
  bolsa.rotation.z=busca*.185*Math.sin(t*18);
  bolsa.position.x=-.04+.025*busca*Math.sin(t*16);
  ator.segurar('esquerda',v(.656-.093*busca,1.52-.84*busca,-.891+.13*busca),s(t,4.73,5.12)*(1-s(t,5.91,6.31)));
  led.color.setHex(((t>=.24 && t<.37)||(t>=.51 && t<.65)||(t>=.81 && t<1.07))?0xa6ffeb:0x804331);
  if(t<2.09) {
    celular.position.copy(maoTeo);
    celular.rotation.set(.1,-.36,.11);
  } else if(t<4.37) {
    // Voo balístico e dois pequenos ressaltos antes de assentar na pedra.
    const u=T.MathUtils.clamp((t-2.09)/.57,0,1);
    const salto=t<2.66?0:.067*Math.abs(Math.sin(23*(t-2.66)))*Math.exp(-8*(t-2.66));
    celular.position.set(mix(-.022,.48,u),mix(1.63,.316,u*u)+salto,mix(-.975,-.755,u));
    celular.rotation.set(-Math.PI*.5*u,-.36+.36*u,.11+Math.PI*2.055*u);
  } else {
    const u=s(t,4.37,4.56);
    celular.position.copy(aparelhoCaido).lerp(ator.pontoMao('esquerda'),u);
    celular.rotation.set(-Math.PI*.5*(1-s(t,4.37,4.96)),yaw*.5,.28+.06*Math.sin(6*t));
  }
}
function socorro(rafael,teo,t) {
  const ateChave=s(t,.03,1.18), caminha=s(t,1.61,3.65);
  const x=-.89-.42*ateChave+1.53*caminha*(2-caminha)-.087*s(t,3.42,4.11);
  const z=-3.76+.61*ateChave+2.012*caminha*(.48+.52*caminha);
  const yaw=-1.97*s(t,.03,.83)+3.2*s(t,1.37,1.95)-1.19*caminha-.58*s(t,3.04,3.86);
  const anda=.6*Math.sin(Math.PI*ateChave)+.97*Math.sin(Math.PI*caminha);
  pose(rafael,x,z,yaw,.77*ateChave+2.71*caminha,anda,t);
  const k=s(t,3.19,4.15);
  const chamar=s(t,4.15,4.66)*(1-s(t,5.9,6.78));
  abaixar(rafael,k*.947-.027*chamar,anda);
  rafael.segurar('direita',v(-1.68,1.68,-3.42),s(t,.62,1.31)*(1-s(t,1.39,1.71)));
  const viu=s(t,1.38,1.82)*(1-s(t,2.91,3.74));
  const escuta=s(t,5.38,5.74)*(1-s(t,5.94,6.32));
  rafael.bones.cabeca.rotation.y=-1.13*chamar-.55*viu-.16*escuta;
  rafael.bones.cabeca.rotation.x+=.45*viu-.19*k-.62*chamar+.09*escuta;
  rafael.bones.peito.rotation.y=-.29*chamar;
  const ombro=teo.bones.bracoD.localToWorld(v(0,.01,.024));
  // O assento da palma é a parte externa da manga, acima da articulação.
  ombro.y+=.116-.011*chamar;
  rafael.segurar('direita',ombro,k);
  rafael.segurar('esquerda',v(.375,.62,-.817),k);
  const boca=rafael.bones.cabeca.localToWorld(v(.104,.046,.096));
  rafael.segurar('esquerda',boca,chamar);
}

export function criarElenco(pai) {
  const palco=grupo(pai,'Reconstituição');
  const celular=criarCelular(palco), bolsa=criarBolsa(palco);
  let mauro,teo,rafael,led,cancelado=false;
  const montar=()=>{
    if(cancelado) return;
    const base=globalThis.PersonagemCafe;
    mauro=criarAtor(palco,globalThis.PersonagensCafe.cliente,'Mauro',1.81);
    teo=criarAtor(palco,globalThis.PersonagemProtagonista || base,'Téo',1.75);
    rafael=criarAtor(palco,base,'Rafael',1.73);
    led=identificacao(mauro,true);identificacao(rafael,false);
    palco.userData.pronto=true;
  };
  function carregar() {
    palco.userData.falha=false;
    if(globalThis.PersonagemCafe && globalThis.PersonagensCafe?.cliente) montar();
    else carregarPersonagensXR().then(montar).catch(()=>{palco.userData.falha=true;});
  }
  carregar();
  let ultimoTipo='',ultimoTempo=-1;
  function atualizar(tipo,t) {
    if(!teo) {palco.visible=false;return;}
    if(ultimoTipo===tipo && ultimoTempo===t)return;
    ultimoTipo=tipo;ultimoTempo=t;
    palco.visible=true;
    const antes=tipo!=='depois';
    mauro.root.visible=mauro.sombra.visible=celular.visible=antes && t<8.1;
    rafael.root.visible=rafael.sombra.visible=!antes;
    teoNoTempo(teo,antes?t:3.3);
    if(antes) agressao(mauro,teo,celular,bolsa,led,t);
    else {
      bolsa.rotation.z=0;bolsa.position.x=-.04;
      socorro(rafael,teo,t);
    }
  }
  return {carregar,atualizar,encerrar(){cancelado=true;},get pronto(){return !!teo;}, get falha(){return palco.userData.falha;}};
}
