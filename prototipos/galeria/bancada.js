import * as THREE from '../../demo/assets/three.module.min.js';
// Uma sessão iniciada antes da atualização ainda pode ter o leitor antigo em memória.
import { criarMonitorClinico, criarLeitorFisico, criarCartuchoMemoria, criarCartuchoDeTeste } from '../hospital/leitor.js?posto=2';
import { criarQuarto } from '../hospital/quarto.js';
import { criarMedica } from '../hospital/medica.js';
import { criarPortaHospital } from '../hospital/porta.js';
import { criarChamadoCorredor } from '../hospital/chamado-corredor.js';
import { criarDirecaoNPC } from '../hospital/direcao-npc.js';
import { criarArDaSala } from '../hospital/ambientacao-clinica.js';

const V = THREE.Vector3;
const {clamp, smoothstep} = THREE.MathUtils;
const TINTA = '#241d33', MARFIM = '#fff0cf', MENTA = '#a1efd1', OURO = '#ffcf69';
const ALTURA_BASE = .974;
const BANDEJA = new V(-.30, .018, 1.176);
const BOCA = new V(0, .090, 1.191);
const LIDO = new V(0, .089, 1.151);
const TECLA = new V(-.03, .294, 1.187);
const ENCOSTAR = .18;
// Pulso relativo ao cartucho de 137 mm. O pegador do laboratório
// espelha esta pegada na mão esquerda, inclusive o apoio do polegar.
const PEGADA = {
  pos:[.107375,-.0095,.137], rot:[-.2421,-.05119,-.8902,.3825],
  pose:{
    thumb:{f:[.41,.40,.42],a:-.14,g:.37},
    'index-finger':{f:[.10,.05,.05]},
    'middle-finger':{f:[.2611328125,.23046875,.140234375]},
    'ring-finger':{f:[.3978515625,.38359375,.216796875]},
    'pinky-finger':{f:[.65,.85,.55],a:.05},
  },
};

function grupo(pai, nome, x=0, y=0, z=0) {
  const g = new THREE.Group();
  g.name = nome;
  g.position.set(x,y,z);
  pai.add(g);
  return g;
}

function rotulo(pai, nome, x,y,z, w,h, largura,altura, rx=0) {
  const tela = new OffscreenCanvas(largura,altura);
  const ctx = tela.getContext('2d');
  const textura = new THREE.CanvasTexture(tela);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:textura, toneMapped:false}));
  m.name=nome;
  m.rotation.x=rx;
  m.position.set(x,y,z); pai.add(m);
  return {
    m,
    desenhar(fn) {
      ctx.save();
      ctx.clearRect(0,0,largura,altura);
      fn(ctx,largura,altura);
      ctx.restore();
      textura.needsUpdate=true;
    },
  };
}

function texto(g, linha,x,y,tamanho,cor,largura,peso='650',alinhamento='left',fonte='system-ui') {
  g.textBaseline='middle'; g.textAlign=alinhamento; g.fillStyle=cor;
  g.font=peso+' '+tamanho+'px '+fonte;
  g.fillText(linha,x,y,largura);
}
function linha(g,cor,l,...pontos) {
  g.strokeStyle=cor; g.lineWidth=l; g.lineCap='round'; g.lineJoin='round'; g.beginPath();
  g.moveTo(...pontos[0]);
  for (const ponto of pontos.slice(1)) g.lineTo(...ponto);
  g.stroke();
}

function recibo(g) {
  // Fac-símile do verso virado na maleta, com a caligrafia do café.
  g.save(); g.translate(1212,315); g.rotate(.059);
  const cor = g.createLinearGradient(-170,-260,148,258);
  cor.addColorStop(0,'#fff3d6'); cor.addColorStop(.50,'#eed6af'); cor.addColorStop(.51,'#ffebc8'); cor.addColorStop(1,'#edd1a3');
  g.shadowColor='#100b22'; g.shadowBlur=23; g.shadowOffsetY=15;
  g.fillStyle=cor; g.beginPath();
  g.moveTo(-191,-260);
  for(let i=1;i<=38;i++) g.lineTo(i*10-191,i%2?-251:-260);
  g.lineTo(189,251);
  for(let i=1;i<=38;i++) g.lineTo(189-i*10,i%2?259:251);
  g.closePath(); g.fill(); g.shadowColor='transparent';
  g.fillStyle='#b18b68'; g.fillRect(-151,-169,302,2);
  texto(g,'VERSO DO RECIBO',0,-201,28,'#704932',333,'700','center');
  g.rotate(-.087);
  const manuscrito=(s,y,t)=>texto(g,s,0,y,t,'#382e58',333,'italic bold','center','Georgia,serif');
  manuscrito('Galeria da',-112,50); manuscrito('Estação',-54,50);
  manuscrito('armário 12',48,60); manuscrito('17h',146,80);
  g.restore();
}

function telaPrincipal(rot, pagina) {
  rot.desenhar((g,w,h)=>{
    const fundo=g.createLinearGradient(0,0,w,h);
    fundo.addColorStop(0,'#302642'); fundo.addColorStop(1,pagina==='cafe'?'#191a2d':'#173438');
    g.fillStyle=fundo; g.fillRect(0,0,w,h);
    g.fillStyle='#ffe5ce05';
    for(let j=0;j<h;j+=5) g.fillRect(0,j,w,1);
    if(pagina==='cafe') {
      // A linha de som permanece sem fonte até a investigação na Galeria.
      linha(g,MENTA,9,[59,80],[76,98],[108,58]);
      texto(g,'01   Café da Estação   ·   Concluído',134,80,44,MENTA,820);
      texto(g,'Eu levei a maleta de Rafael.',59,154,49,MARFIM,858,'500');
      linha(g,'#71657a',3,[60,222],[901,222]);
      texto(g,'02    RUÍDO METÁLICO',59,298,42,OURO,527,'750');
      for(let i=0; i<41;i++) {
        const k=3+34*Math.pow(Math.sin(i*.16),4)*(.30+.7*Math.abs(Math.cos(i*2.98)));
        g.fillStyle='#cca36e'; g.fillRect(610+i*7,298-k,4,k*2);
      }
      texto(g,'Galeria da Estação',53,395,80,MARFIM,883,'750');
      texto(g,'Quando mandei o áudio, já tinha',59,506,49,'#eee1ef',882,'500');
      texto(g,'ouvido o que Rafael queria?',59,566,49,'#eee1ef',882,'500');
      recibo(g);
    } else {
      const fim = pagina==='resposta';
      const frases = fim ? [
        '“Mano, a polícia achou a via que o Mauro assinou.',
        'Ele liberou o portão mesmo com o defeito.',
        'A Cida viu o Mauro sair antes do Rafael pedir ajuda.',
        'O Rafael tá aqui na porta. Posso chamar?”',
      ] : [
        '“Mana, o Rafael só queria a maleta de volta.',
        'Ele e a Cida me levaram pro hospital.',
        'Filmei o Mauro. Ele me empurrou e levou o celular.',
        'O envelope tá atrás da placa de saída no patamar 01.”',
      ];
      texto(g,fim?'MAIS TARDE    /    MINHA IRMÃ':'TÉO    /    PARA MINHA IRMÃ',54,83,41,MENTA,925,'700');
      texto(g,fim?'HOSPITAL SANTA LUZIA':'RELATO DA ESCADA',1480,83,35,'#dec1ab',480,'650','right');
      linha(g,'#74657a',3,[57,146],[1479,146]);
      frases.forEach((s,i)=>texto(g,s,56,229+i*89,56,MARFIM,1425,'500'));
      // Na memória do jantar, Téo tinha pedido esse pedaço para ele.
      if(fim) texto(g,'“Pode. Guarda o pedaço maior do escondidinho pra ele, tá?”',56,572,47,MENTA,1400,'italic 650','left','Georgia,serif');
    }
  });
}

function equipamento(pai,fim) {
  // A câmera da campanha chega em (0, olhos, 1.75). Reposicionar a sala
  // inteira preserva o contato entre tampo, bandeja, leitor e monitor.
  const mesa=grupo(pai,'Posto de reconstrução',0,ALTURA_BASE,0);
  const ala=grupo(mesa,'Sala 01',7.32,-ALTURA_BASE,6.426);
  criarQuarto(ala);
  // As portas ainda são visíveis pelo vão. O chamado do prólogo já terminou.
  const corredor={dataset:{}};
  criarChamadoCorredor(ala,corredor);
  const porta=criarPortaHospital(ala,corredor,[]);
  porta.abrir(0,'medica');
  porta.atualizar(1500);
  criarMonitorClinico(ala);
  const {sinalizar}=criarLeitorFisico(ala);
  const visor=rotulo(ala,'Fragmentos de Téo',-7.35,1.46,-5.355,.82,.287,1536,640);
  telaPrincipal(visor,fim?'relato':'cafe');
  const tecla=grupo(mesa,fim?'Tecla do relato':'Guia do leitor',TECLA.x,TECLA.y,TECLA.z-.014);
  const base=new THREE.Mesh(new THREE.BoxGeometry(.695,.082,.022),new THREE.MeshStandardMaterial({color:0x34283a}));
  tecla.add(base);
  const dica=rotulo(tecla,'Instrução de uso',0,0,.014,.675,.064,1350,128);

  const teste=criarCartuchoDeTeste();
  teste.position.set(-7.07,.992,-5.44);
  ala.add(teste);
  const velho=criarCartuchoMemoria();
  velho.name='Cartucho 01 · Café da Estação';
  velho.position.set(-7.07,.992,-5.25);
  ala.add(velho);
  const novo=criarCartuchoMemoria(2);
  novo.name='Cartucho 02 · Galeria da Estação';
  novo.position.copy(BANDEJA);
  mesa.add(novo);
  function ajustar(y,xr) {
    // O cabeçalho HTML só ocupa o canto superior na tela plana.
    mesa.position.y=clamp(y-(xr ? .408 : .448),1.045,1.325);
    mesa.updateWorldMatrix(true,true);
  }
  return {ala,mesa,ajustar,visor,tecla,dica,novo,sinalizar};
}

function montarSom() {
  let ctx, ar, saida;
  function ativar() {
    const Audio=globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Audio) return;
    if (!ctx) {
      try { ctx=new Audio({latencyHint:'interactive'}); } catch { return; }
      saida=ctx.createGain(); saida.gain.value=.7;
      saida.connect(ctx.destination);
      ar=criarArDaSala(ctx);
      const baixo=ctx.createGain(); baixo.gain.value=.44;
      ar.connect(baixo).connect(saida); ar.start();
    }
    if(ctx.state==='suspended') ctx.resume().catch(()=>{});
  }
  function pulso(hz,volume,tempo,duracao) {
    const os=ctx.createOscillator(), g=ctx.createGain();
    const t=ctx.currentTime+tempo;
    os.frequency.setValueAtTime(hz,t);
    os.frequency.exponentialRampToValueAtTime(hz*.69,t+duracao);
    g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(volume,t+.002);
    g.gain.exponentialRampToValueAtTime(.0001,t+duracao);
    os.connect(g).connect(saida); os.start(t); os.stop(t+duracao+.003);
  }
  function toque(duplo=false) {
    if(!ctx || ctx.state!=='running') return;
    pulso(202,.14,0,.074); pulso(1120,.046,0,.027);
    if(duplo) {pulso(294,.10,.086,.072); pulso(1795,.022,.085,.045);}
  }
  function parar() {
    if(!ctx) return;
    ar.stop(); saida.disconnect(); ctx.close().catch(()=>{}); ctx=null;
  }
  return {ativar,toque,parar};
}

const instrucao = {
  bandeja: ['Clique no cartucho 02, à esquerda.', 'Pegue o 02 com o botão lateral.'],
  mao: ['Clique no leitor para encaixar.', 'Leve o 02 à abertura do leitor.'],
  alinhar: ['Clique no leitor para encaixar.', 'Alinhado. Solte o botão lateral.'],
  devolvendo: ['Devolvendo o cartucho', 'Devolvendo o cartucho'],
  lendo: ['Abrindo a Galeria…', 'Abrindo a Galeria…'],
  relato: ['Ligar pra minha irmã', 'Ligar pra minha irmã'],
  resposta: ['Voltar ao início', 'Voltar ao início'],
  voltando: ['Voltando ao início…', 'Voltando ao início…'],
};

function escreverTecla(tecla,estado,xr,fim) {
  tecla.desenhar((c,w,h)=>{
    const ativada=estado==='lendo' || estado==='alinhar' || estado==='voltando';
    const cor=ativada?MENTA:OURO;
    const centro=fim?w/2:w/2+34;
    c.fillStyle=fim?cor:'#292138'; c.fillRect(0,0,w,h);
    texto(c,instrucao[estado][xr?1:0],centro,h*.47,68,fim?TINTA:cor,w-(fim?60:180),'700','center');
    if(fim) return;
    if(estado==='bandeja') linha(c,cor,11,[95,37],[46,86],[46,45],[46,86],[90,86]);
    else if(ativada) linha(c,cor,11,[42,61],[65,84],[103,38]);
    else linha(c,cor,11,[42,55],[72,83],[102,55],[72,83],[72,29]);
  });
}

const LIMITES = [
  [-1,.698,.12,1.512],   // gabinete no canto
  [.49,1.15,.56,1.31], // médica ao lado do leitor
  [.53,1.515,.12,.718], // microscópio no recuo da parede
  [-.071,1.056,2.255,3.57], // poltrona de exame
];
function mover(x,z,dx,dz,destino) {
  // Detectar a passagem pela borda, em vez de rejeitar todo ponto
  // dentro da caixa. Quem se inclinar no XR ainda consegue sair dela.
  const passo=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.08));
  for(let i=0; i<passo; i++) {
    let px=clamp(x+dx/passo,-.368,2.924), pz=clamp(z+dz/passo,.506,3.365);
    for(const [esq,dir,fundo,frente] of LIMITES) {
      if(z>fundo && z<frente) {
        if(x<=esq && px>esq) px=esq;
        if(x>=dir && px<dir) px=dir;
      }
      if(px>esq && px<dir) {
        if(z<=fundo && pz>fundo) pz=fundo;
        if(z>=frente && pz<frente) pz=frente;
      }
    }
    x=px; z=pz;
  }
  destino.x=x; destino.z=z;
  return destino;
}

function descartar(raiz) {
  const objetos=new Set();
  raiz.traverse(m=>{
    if(m.isInstancedMesh) objetos.add(m);
    if(m.skeleton) objetos.add(m.skeleton);
    if(m.geometry) objetos.add(m.geometry);
    if(m.material) {
      objetos.add(m.material);
      if(m.material.map) objetos.add(m.material.map);
    }
  });
  raiz.removeFromParent();
  for(const o of objetos) o.dispose?.();
}

export function criarBancada({scene,camera,renderer,rig,canvas,aoConcluir,etapa}) {
  const fim=etapa==='fim';
  const raiz=grupo(scene,'Santa Luzia · '+(fim?'Epílogo':'Depois do café'));
  const teto=new THREE.HemisphereLight(0xffeddb,0xad91ae,1.7);
  const frente=new THREE.DirectionalLight(0xffdebf,1.15);
  frente.position.set(-2,4,2);
  raiz.add(teto,frente);
  const som=montarSom();
  const {ala,mesa,ajustar,visor,tecla,dica,novo,sinalizar}=equipamento(raiz,fim);
  const dados=canvas?.dataset || {};
  const alvo=new V(), de=new V(), ponto=new V();
  const giroInicial=new THREE.Quaternion(), relativa=new THREE.Quaternion(), neutra=new THREE.Quaternion();
  const caixa=new THREE.Box3(), raio=new THREE.Ray();
  const bloqueadas=new Set(), dedosNaTecla=new Set();
  let estado=fim?'relato':'bandeja', t=0, inicio=0, apertou=-1, angulo=0;
  let xr=!!renderer?.xr?.isPresenting, calibrado=false;
  let dono=null, ultimaPose=0, operando=true, acabou=false, usouMao=false;
  let alinhado=false, travou=false;

  // A médica já terminou o trajeto. Ela fica ao lado da bancada sem repetir
  // a apresentação. O jogador pode usar o leitor enquanto o modelo carrega.
  const paciente=new V(), rumo=new V(-.89,0,.86).normalize();
  let medica;
  criarMedica(ala).then(mesh=>{
    if(!operando) {descartar(mesh); return;}
    medica=criarDirecaoNPC(mesh);
    medica.posicao.set(-6.51,0,-5.46);
    medica.guiar(0,0,false,rumo,1);
    medica.update(t+12);
  }).catch(erro=>console.warn('Médica indisponível na sala de reconstrução.',erro));

  function escrever() {
    dados.bancada=estado;
    dados.bancadaXR=xr?'sim':'nao';
    escreverTecla(dica,estado,xr,fim);
    sinalizar(fim||estado==='lendo'?'lido':estado==='alinhar'?'soltar':estado==='mao'?'aproximar':'repouso');
  }
  function mudar(novoEstado) {
    if(novoEstado===estado) return;
    de.copy(novo.position);
    angulo=novo.rotation.x;
    inicio=t; estado=novoEstado;
    escrever();
  }
  function liberar() {
    if(dono) {
      dono.soltarObjeto?.(novo);
      dono.ocupada=false;
    }
    dono=null;
  }
  function devolver() {
    liberar();
    mudar('devolvendo');
  }
  function pegar(h) {
    dono=h;
    usouMao=!!h;
    if(h) {
      h.ocupada=true;
      ultimaPose=t;
      giroInicial.copy(h.quat || neutra).invert();
      posicionarNaMao(h);
      h.segurarObjeto?.(novo,PEGADA,posicionarNaMao);
    }
    mudar('mao');
    som.toque();
  }
  function inserir() {
    liberar();
    mudar('lendo');
  }
  function acionar() {
    if(t-apertou<.48) return false;
    if(estado==='relato') {
      telaPrincipal(visor,'resposta');
      ala.getObjectByName('Paisagem da Estação')?.userData.anoitecer?.();
      teto.color.set(0xbcc6ff); frente.color.set(0xffc79a);
      mudar('resposta');
    } else if(estado==='resposta') mudar('voltando');
    else return false;
    apertou=t;
    som.toque(true);
    return true;
  }
  function encerrar() {
    if(!operando) return;
    operando=false;
    liberar(); som.parar();
    delete dados.bancada;
    delete dados.bancadaXR;
    descartar(raiz);
  }
  function local(v) {
    ponto.copy(v);
    ponto.y-=mesa.position.y;
    return ponto;
  }
  function guardou(h) {
    for(const p of [h.midpoint,h.palma,h.tip]) {
      if(p && local(p).distanceToSquared(BANDEJA)<.118**2) return true;
    }
    return false;
  }
  // O pulso tem rotação livre fora da abertura. Os trilhos atraem o
  // cartucho só no último trecho. Soltar de longe devolve a peça à bandeja.
  function posicionarNaMao(h) {
    const apoio=h.palma || h.midpoint || h.tip;
    const centro=local(apoio);
    relativa.copy(h.quat || neutra).multiply(giroInicial);
    const lado=h.side==='left' ? 1 : -1;
    const dx=centro.x+.091*lado, dy=centro.y-BOCA.y, dz=centro.z-1.345;
    const afastamento=Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz)*.75);
    const limite=estado==='alinhar' ? .135 : .103;
    alinhado=afastamento<limite && centro.z>1.13;
    if(alinhado) {
      novo.position.copy(BOCA);
      novo.quaternion.identity();
      return;
    }
    const livre=smoothstep(afastamento,.135,.31);
    relativa.slerp(neutra,1-livre);
    alvo.set(lado*.095,.004,h.palma ? -.068 : -.010).applyQuaternion(relativa).add(centro);
    if(Math.abs(alvo.x)<.515 && alvo.z>.81 && alvo.z<1.395) {
      // Antes de cruzar a frente da carenagem, sair do berço. Manter
      // espaço para o indicador sob o cartucho enquanto ele está seguro.
      alvo.z=Math.max(alvo.z,1.198);
      if(Math.abs(alvo.x)<.212 && alvo.y<.205) alvo.z=Math.max(alvo.z,1.345);
      if(alvo.z<1.345) alvo.y=Math.max(alvo.y,.184);
    }
    novo.position.copy(alvo);
    novo.quaternion.copy(relativa);
  }
  function acompanhar(maos) {
    const h=maos.find(m=>m.side===dono.side);
    if(h?.pegadaInterrompida || (!h?.frameReady && t-ultimaPose>ENCOSTAR)) {
      bloqueadas.add(dono.side);
      devolver();
      return;
    }
    if(!h?.frameReady) return;
    ultimaPose=t;
    if(!h.closed) {
      // Conferir o ponto de soltura. Um último quadro longe da abertura
      // não pode herdar o encaixe verde de uma pose anterior.
      if(estado==='alinhar') posicionarNaMao(h);
      if(estado==='alinhar' && alinhado) inserir();
      else devolver();
      return;
    }
    // Com a mão articulada o alinhamento já ocorreu na leitura da pose.
    if(h.objetoNaMao?.()!==novo) posicionarNaMao(h);
    mudar(alinhado?'alinhar':'mao');
  }
  function interagir(maos) {
    if(fim) {
      // Perder o rastreamento não significa retirar o dedo. A tecla só
      // rearma após ver a mão sair, com margem para oscilações na borda.
      let novoToque=false, apoiado=false;
      for(const h of maos) {
        if(!h.frameReady || !h.tip) continue;
        const p=local(h.tip);
        const x=Math.abs(p.x-TECLA.x), y=Math.abs(p.y-TECLA.y), z=Math.abs(p.z-TECLA.z);
        if(x>.37 || y>.072 || z>.069) {
          dedosNaTecla.delete(h.side);
        } else if(dedosNaTecla.has(h.side)) {
          apoiado=true;
        } else if(!h.closed && !h.aguardaSoltura && x<.35 && y<.052 && z<.049) {
          dedosNaTecla.add(h.side);
          novoToque=true;
        }
      }
      if(novoToque && !apoiado) acionar();
      return;
    }
    if(dono) { acompanhar(maos); return; }
    if(estado!=='bandeja') return;
    for(const h of maos) {
      if(!h.frameReady || h.aguardaSoltura) continue;
      if(!h.closed) { bloqueadas.delete(h.side); continue; }
      if(!h.ocupada && !bloqueadas.has(h.side) && guardou(h)) {
        pegar(h); return;
      }
    }
  }
  function animar() {
    const u=t-inicio;
    if(estado==='devolvendo') {
      const k=smoothstep(u,0,.4);
      novo.position.lerpVectors(de,BANDEJA,k);
      novo.position.y+=Math.sin(k*Math.PI)*.094;
      novo.rotation.set(angulo*(1-k),0,0);
      if(k===1) mudar('bandeja');
    } else if(estado==='mao' && !dono) {
      const k=smoothstep(u,0,.24);
      novo.position.lerpVectors(de,alvo.set(-.219,.152,1.304),k);
      novo.rotation.x=angulo+.22*k;
    } else if(estado==='lendo') {
      // Primeiro passar por fora da carenagem, depois correr pelos trilhos.
      const fimCurso=usouMao ? .31 : .69;
      if(usouMao) novo.position.lerpVectors(de,LIDO,smoothstep(u,0,fimCurso));
      else {
        const erguer=smoothstep(u,0,.15), levar=smoothstep(u,.15,.4);
        novo.position.lerpVectors(de,alvo.set(-.219,.163,1.358),erguer);
        novo.position.lerp(alvo.set(0,BOCA.y,1.358),levar);
        novo.position.lerp(LIDO,smoothstep(u,.4,fimCurso));
        novo.rotation.x=angulo*(1-erguer);
      }
      if(u>=fimCurso-.035 && !travou) {travou=true; som.toque(true);}
    }
    if(fim) tecla.position.z=TECLA.z-.014-.009*Math.max(0,Math.sin(clamp((t-apertou)*4,0,1)*Math.PI));
  }
  function atualizar(dt,cabeca,direcao,maos=[]) {
    if(!operando || acabou) return;
    t+=Math.max(0,dt);
    const emVR=!!renderer?.xr?.isPresenting || maos.some(h=>h.frameReady);
    if(emVR!==xr && (!dono || !emVR && !maos.length && t-ultimaPose>ENCOSTAR)) {
      if(estado==='mao' || estado==='alinhar') devolver();
      xr=emVR; calibrado=false; escrever();
    }
    if(!calibrado && cabeca && cabeca.y>.75) { ajustar(cabeca.y,xr); calibrado=true; }
    if(medica && cabeca) {
      paciente.copy(cabeca).sub(mesa.position).sub(ala.position);
      medica.update(t+12,0,'ouvindo-paciente',paciente);
    }
    interagir(maos);
    animar();
    if((estado==='lendo' && t-inicio>=1.06) || (estado==='voltando' && t-inicio>=.32)) {
      acabou=true;
      aoConcluir();
    }
  }

  function toca(x,y,z,dx,dy,dz) {
    caixa.min.set(x-dx,y-dy,z-dz); caixa.max.set(x+dx,y+dy,z+dz);
    return !!raio.intersectBox(caixa,ponto);
  }
  function clicar(raycaster) {
    if(!operando || acabou || xr || !raycaster?.ray) return false;
    raio.copy(raycaster.ray);
    raio.origin.y-=mesa.position.y;
    if(raio.origin.z<1.285 || raio.origin.distanceToSquared(BOCA)>1.6**2) return false;
    if(fim) return toca(TECLA.x,TECLA.y,TECLA.z,.35,.042,.023) && acionar();
    if(estado==='bandeja' && toca(BANDEJA.x,BANDEJA.y,BANDEJA.z,.094,.075,.093)) {
      pegar(null); return true;
    }
    if(estado==='mao' && !dono) {
      if(toca(BOCA.x,BOCA.y,BOCA.z,.139,.084,.097)) { inserir(); return true; }
      if(toca(-.226,.105,1.236,.084,.136,.152)) { devolver(); return true; }
    }
    return false;
  }
  escrever();
  return {atualizar,clicar,ativarAudio(){if(operando) som.ativar();},encerrar,mover};
}
