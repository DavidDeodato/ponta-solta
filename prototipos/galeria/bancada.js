import * as THREE from '../../demo/assets/three.module.min.js';
import { criarQuarto } from '../hospital/quarto.js';
import { criarArDaSala } from '../hospital/ambientacao-clinica.js';

// O tampo de Santa Luzia é o mesmo da abertura. Só o console telescópico
// ajusta a altura no primeiro quadro válido, antes de Téo tocar no aparelho.
const V = THREE.Vector3;
const {clamp, smoothstep} = THREE.MathUtils;
const TINTA = '#241d33', MARFIM = '#fff0cf', MENTA = '#a1efd1', OURO = '#ffcf69';
const ALTURA_BASE = .974;
const BANDEJA = new V(-.245, .0785, 1.176);
const BOCA = new V(0, .075, 1.244);
const LIDO = new V(0, .075, 1.176);
const INCLINACAO = .43;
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

// Cada conjunto rígido é uma malha de cores por vértice, inclusive os
// chanfros, as ranhuras e os rebites. Os letreiros são texturas do modelo.
function ferragens(pai) {
  const xyz=[], normais=[], cores=[];
  const cor = new THREE.Color(), v = new V(), n = new V();
  const matriz = new THREE.Matrix4(), normal = new THREE.Matrix3();
  const cubo = new THREE.BoxGeometry();
  function adicionar(geometria, tinta, x,y,z, rx=0, sx=1,sy=1,sz=1) {
    matriz.makeRotationX(rx).scale(v.set(sx,sy,sz)).setPosition(x,y,z);
    normal.getNormalMatrix(matriz);
    cor.set(tinta);
    const {position, normal:nor} = geometria.attributes, idx=geometria.index;
    for (let i=0; i<(idx?.count ?? position.count); i++) {
      const k=idx ? idx.getX(i) : i;
      v.fromBufferAttribute(position,k).applyMatrix4(matriz);
      n.fromBufferAttribute(nor,k).applyNormalMatrix(normal);
      xyz.push(v.x,v.y,v.z); normais.push(n.x,n.y,n.z); cores.push(cor.r,cor.g,cor.b);
    }
    if (geometria!==cubo) geometria.dispose();
  }
  return {
    placa(tinta,x,y,z,w,h,d,r=0,rx=0) {
      if (!r) return adicionar(cubo,tinta,x,y,z,rx,w,h,d);
      const b=Math.min(.0025, d*.24, r*.32);
      const a=w/2-b, c=h/2-b, curva=Math.min(a,c,r-b), s=new THREE.Shape();
      s.moveTo(-a+curva,-c); s.lineTo(a-curva,-c); s.quadraticCurveTo(a,-c,a,-c+curva);
      s.lineTo(a,c-curva); s.quadraticCurveTo(a,c,a-curva,c);
      s.lineTo(-a+curva,c); s.quadraticCurveTo(-a,c,-a,c-curva);
      s.lineTo(-a,-c+curva); s.quadraticCurveTo(-a,-c,-a+curva,-c);
      const geo = new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelThickness:b,bevelSize:b,bevelSegments:1,curveSegments:4});
      adicionar(geo.translate(0,0,-d/2+b),tinta,x,y,z,rx);
    },
    eixo(tinta,x,y,z,r,h,rx=0) {
      adicionar(new THREE.CylinderGeometry(r,r,h,16),tinta,x,y,z,rx);
    },
    haste(tinta,inicio,fim,r) {
      const a=new V(...inicio), b=new V(...fim), geo=new THREE.CylinderGeometry(r,r,a.distanceTo(b),12);
      const centro=a.clone().lerp(b,.5);
      geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),b.sub(a).normalize()));
      adicionar(geo,tinta,centro.x,centro.y,centro.z);
    },
    fechar() {
      cubo.dispose();
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
      geo.setAttribute('normal',new THREE.Float32BufferAttribute(normais,3));
      geo.setAttribute('color',new THREE.Float32BufferAttribute(cores,3));
      const p = new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true, roughness:.72}));
      pai.add(p);
      return p;
    },
  };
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

function cartucho(pai, n, ativo) {
  const g=grupo(pai,'Cartucho '+n+(n==='01'?' · Café da Estação':' · Galeria da Estação'));
  const {placa,fechar}=ferragens(g);
  const cor=ativo?'#ffc85f':'#77b79f', escuro=ativo?'#7d482f':'#32585a';
  placa(escuro,0,0,0,.137,.137,.028,.011,-Math.PI/2);
  placa(cor,0,.014,0,.13,.13,.009,.008,-Math.PI/2);
  placa('#47364a',0,.000,.070,.097,.022,.009,.004);
  for(let i=-5;i<=5;i++) {
    placa('#ebac6e',i*.009,.011,-.069,.006,.009,.008);
    placa('#a78a74',i*.007,.000,.075,.002,.012,.001);
  }
  fechar();
  const papel=rotulo(g,'Etiqueta '+n,0,.019,0,.119,.118,440,440,-Math.PI/2);
  papel.desenhar(c=>{
    c.fillStyle=cor; c.fillRect(0,0,440,440);
    linha(c,TINTA,18,[177,60],[220,20],[263,60]);
    texto(c,n,220,188,219,TINTA,413,'800','center');
    c.fillStyle=TINTA; c.fillRect(6,309,428,106);
    texto(c,n==='01'?'CAFÉ':'GALERIA',220,358,71,cor,380,'750','center');
  });
  return g;
}

function faixaLuz(pai, x,y,z, w,h,d, cor) {
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:cor,toneMapped:false}));
  m.position.set(x,y,z); pai.add(m); return m;
}

function equipamento(pai,fim) {
  const mesa=grupo(pai,'Posto de reconstrução',0,1.18,0);
  // Com o leitor recolhido, a bandeja também baixa para liberar o pulso.
  // O visor e a tecla continuam na mesma altura em relação aos olhos.
  const rebaixo=fim ? .041 : 0;
  const bandeja=grupo(mesa,'Bandeja do console',0,-rebaixo,0);
  const {placa,eixo,fechar}=ferragens(bandeja);
  const painel=ferragens(mesa);
  const cobre='#cb9673', metal='#70556a', caixa='#47394e', borracha='#2b2336';
  const suporte=grupo(pai,'Base telescópica',0,ALTURA_BASE,1.02);
  const base=ferragens(suporte);
  base.placa('#695469',0,.5,0,.787,1,.335);
  for(const x of [-.367,.367]) base.placa('#b39294',x,.5,.167,.033,1,.012);
  base.fechar();
  const espessura=fim ? .017 : .051;
  placa(caixa,0,-.0085-espessura/2,1.04,.912,espessura,.476,.012);
  placa('#d0af99',0,-.008,1.04,.909,.016,.475,.006);
  placa(cobre,0,-.009-espessura/2,1.278,.854,.006,.003);
  const tampo=rotulo(bandeja,'Fórmica do console',0,.00013,1.04,.904,.470,1024,532,-Math.PI/2);
  tampo.desenhar(g=>{
    // Oclusão de contato dos três apoios, pintada uma vez no tampo.
    const verniz=g.createLinearGradient(0,0,119,533);
    verniz.addColorStop(0,'#836576'); verniz.addColorStop(.56,'#c69b88'); verniz.addColorStop(1,'#e3b495');
    g.fillStyle=verniz; g.fillRect(0,0,1024,532);
    for(const x of [234,512,790]){
      const largura=x===512?298:226;
      g.shadowColor='#37253d'; g.shadowBlur=51;
      g.fillStyle='#644353'; g.beginPath();
      g.roundRect(x-largura/2, x===512?232:295, largura,x===512?256:201,16);
      g.fill();
    }
    g.shadowBlur=0;
    for(let lado of [50,974]){
      g.strokeStyle='#a4746e'; g.lineWidth=3;
      g.beginPath();g.arc(lado,485,12,0,Math.PI*2);g.stroke();
      linha(g,'#a4746e',4,[lado-5,490],[lado+5,480]);
    }
  });
  for(const x of [-.05,.05]) painel.eixo(metal,x,.18-rebaixo/2,.878,.019,.36+rebaixo);
  // A moldura de baquelite envolve o vidro, com o filete de cobre na junção.
  painel.placa(caixa,0,.406,.875,.905,.435,.135,.049);
  painel.placa(cobre,0,.406,.943,.886,.417,.007,.038);
  painel.placa('#59465e',0,.406,.951,.879,.410,.015,.034);
  painel.placa('#201b2c',0,.406,.961,.847,.379,.014,.021);
  for(const x of [-.427,.427]) for(const y of [.234,.578]) {
    painel.eixo('#d6ab89',x,y,.958,.005,.003,Math.PI/2);
    painel.placa(caixa,x,y,.960,.007,.001,.001);
  }
  const visor=rotulo(mesa,'Fragmentos de Téo',0,.406,.969,.818,.341,1536,640);
  telaPrincipal(visor,fim?'relato':'cafe');
  painel.placa(caixa,0,.190,.978,.837,.100,.155,.019);
  painel.placa(borracha,0,.192,1.056,.800,.082,.012,.013);
  for(const x of [-.374,.374]) for(let j=0;j<6;j++) painel.placa(metal,x,.167+.010*j,1.063,.027,.004,.002);
  painel.fechar();
  const tecla=grupo(mesa, fim?'Tecla do relato':'Guia do leitor',0,.191,1.066);
  const corpo=ferragens(tecla);
  corpo.placa(fim?cobre:'#32283f',0,0,0,.695,.074,.027,.012);
  corpo.fechar();
  const dica=rotulo(tecla,'Instrução de uso',0,0,.014,.675,.064,1350,128);
  for(const lado of [-1,1]) {
    // Gavetas inclinadas, com batente no fundo do cartucho.
    const x=lado*.245;
    placa('#6b5869',x,.018,1.155,.195,.034,.182,.009);
    placa(caixa,x,.051,1.175,.188,.167,.022,.016,INCLINACAO-Math.PI/2);
    placa(borracha,x,.021,1.252,.159,.027,.013,.005);
    for(const dx of [-.084,.084]) placa(cobre,x+dx,.06,1.174,.009,.167,.024,.004,INCLINACAO-Math.PI/2);
  }
  if(fim) {
    // Recolher o leitor e deixar espaço para o pulso abaixo da tecla.
    // A tampa traz a grade acústica da bancada, rente ao tampo.
    placa(caixa,0,.0015,1.138,.262,.226,.003,.015,-Math.PI/2);
    placa(cobre,0,.003,1.138,.246,.210,.003,.012,-Math.PI/2);
    placa('#544258',0,.005,1.138,.237,.201,.003,.009,-Math.PI/2);
    for(let j=-8;j<=8;j++) {
      const tamanho=.034+.058*(.5+.5*Math.cos(j*1.45))*Math.cos(j*.166);
      placa(borracha,j*.012,.007,1.134,.007,tamanho,.002,.003,-Math.PI/2);
    }
    for(const x of [-.105,.105]) for(const z of [1.056,1.219]) eixo(cobre,x,.007,z,.004,.002);
  } else {
    // A frente fica vazada. Os trilhos sustentam o cartucho depois do encaixe.
    placa(metal,0,.069,1.05,.264,.132,.049,.015);
    placa('#271e30',0,.075,1.074,.205,.063,.006,.006);
    for(const y of [.023,.123]) placa(caixa,0,y,1.149,.264,y<.1?.045:.031,.189,.011);
    for(const x of [-.113,.113]) placa('#674f63',x,.076,1.149,.038,.077,.187,.008);
    for(const x of [-.100,.100]) placa(cobre,x,.075,1.244,.008,.070,.005,.003);
    for(const y of [.041,.107]) placa(cobre,0,y,1.244,.201,.006,.005,.003);
    for(const x of [-.047,.047]) placa(cobre,x,.053,1.168,.009,.016,.133);
    for(const x of [-.090,.090]) for(let i=0;i<4;i++) placa('#392d40',x,.139,1.164+i*.015,.045,.002,.006);
    placa(borracha,0,.124,1.244,.126,.014,.004,.004);
    const nome=rotulo(bandeja,'Leitor de memória',0,.140,1.187,.114,.043,396,144,-Math.PI/2);
    nome.desenhar(c=>{
      c.fillStyle='#332940'; c.fillRect(0,0,396,144);
      texto(c,'LEITOR',198,69,86,'#f6d2aa',355,'750','center');
    });
  }
  fechar();
  const led=faixaLuz(bandeja,0,fim ? .007 : .124,fim ? 1.210 : 1.247,.11,fim ? .002 : .008,.005,'#79596a');
  const guia=faixaLuz(bandeja,-.245,.020,1.260,.126,.009,.003,OURO);
  const velho=cartucho(bandeja,'01',false);
  velho.position.copy(BANDEJA); velho.position.x*=-1; velho.rotation.x=INCLINACAO;
  const novo=cartucho(bandeja,'02',!fim);
  novo.position.copy(BANDEJA); novo.rotation.x=INCLINACAO;
  function ajustar(y) {
    mesa.position.y=clamp(y-.408,1.045,1.325);
    suporte.scale.y=mesa.position.y-ALTURA_BASE-rebaixo-espessura-.004;
    mesa.updateWorldMatrix(true,true);
  }
  return {mesa,ajustar,visor,tecla,dica,novo,led,guia};
}

// O quadro iluminado e a bancada de exames retomam a sala do storyboard.
// A mesma paisagem, agora à noite, marca o intervalo até a resposta da irmã.
function salaDoLaboratorio(raiz,ala) {
  const parede=ala.getObjectByName('Quarto, mobiliário e vista urbana');
  if(parede) parede.material.color.setRGB(.80,.67,1);
  const laboratorio=grupo(raiz,'Laboratório de Santa Luzia');
  const {placa,eixo,haste,fechar}=ferragens(laboratorio);
  const sombra='#392e47', violeta='#756180', ameixa='#564364', marfim='#efc1ad';
  const bronze='#ad776c', metal='#b198ad';
  placa(sombra,1.13,1.654,.148,.670,.781,.076,.016);
  placa(bronze,1.13,1.654,.191,.642,.753,.011,.009);
  placa(ameixa,1.13,1.654,.197,.635,.746,.011,.009);
  const painel=rotulo(laboratorio,'Paisagem da Estação',1.13,1.654,.204,.596,.707,600,712);
  function paisagem(noite) {
    painel.desenhar((g,w,h)=>{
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
    });
  }
  paisagem(false);
  // Gaveteiro e microscópio no recuo à direita. O metal não usa a cor
  // luminosa das peças manipuláveis.
  placa(sombra,1.029,.060,.608,.663,.104,.40,.019);
  placa(ameixa,1.029,.494,.608,.731,.802,.465,.017);
  for(const y of [.238,.490,.742]) {
    placa(violeta,1.029,y,.858,.692,.237,.050,.018);
    placa(sombra,1.029,y+.03,.884,.193,.029,.010,.006);
    placa(metal,1.029,y+.034,.901,.146,.018,.026,.005);
  }
  placa(bronze,1.029,.904,.607,.806,.035,.551,.014);
  placa(marfim,1.029,.948,.607,.814,.060,.556,.014);
  const apoio=rotulo(laboratorio,'Apoio de exames',1.029,.9783,.607,.796,.532,768,512,-Math.PI/2);
  apoio.desenhar(g=>{
    const reflexo=g.createLinearGradient(174,0,298,512);
    reflexo.addColorStop(0,'#98778b'); reflexo.addColorStop(.36,'#d0a28f'); reflexo.addColorStop(1,'#dfb4a1');
    g.fillStyle=reflexo;g.fillRect(0,0,768,512);
    g.fillStyle='#725364';g.shadowColor='#633f58';g.shadowBlur=47;
    g.fillRect(92,221,284,202);g.fillRect(479,182,202,182);
  });
  placa(ameixa,.875,1.003,.673,.293,.039,.216,.012);
  placa(sombra,.875,1.033,.673,.240,.036,.188,.012);
  haste(violeta,[.979,1.03,.666],[1.005,1.263,.666],.033);
  haste(violeta,[1.005,1.263,.666],[.867,1.326,.666],.032);
  placa(sombra,.876,1.157,.667,.188,.023,.158,.005);
  placa(metal,.854,1.172,.681,.095,.01,.068);
  for(const z of [.626,.706]) {
    eixo(sombra,.989,1.214,z,.049,.048,Math.PI/2);
    eixo(metal,.989,1.214,z+.026,.031,.011,Math.PI/2);
    eixo(ameixa,.989,1.214,z+.034,.019,.009,Math.PI/2);
  }
  eixo(metal,.857,1.265,.667,.032,.109);
  eixo(sombra,.857,1.235,.667,.051,.024);
  haste(metal,[.827,1.228,.667],[.810,1.193,.667],.011);
  eixo(bronze,.856,1.209,.667,.014,.034);
  placa(violeta,.86,1.337,.667,.108,.086,.091,.020);
  haste(sombra,[.846,1.353,.667],[.781,1.458,.667],.025);
  haste(metal,[.785,1.449,.667],[.775,1.465,.667],.030);
  haste(ameixa,[.775,1.465,.667],[.763,1.484,.667],.031);
  for(let j=0;j<3;j++) {
    placa(['#93657a',violeta,ameixa][j],1.231,.996+j*.038,.620,.203,.036,.187,.005);
    placa('#bba2b0',1.243,.997+j*.038,.712,.178,.023,.011);
  }
  fechar();
  return ()=>paisagem(true);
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
  [.436,1.638,.12,1.109], // bancada de exames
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
  // Deixar a saída dos cabos atrás do vidro inclusive na posição sentada.
  const ala=grupo(raiz,'Sala 01',7.39,0,6.355);
  criarQuarto(ala);
  const anoitecer=salaDoLaboratorio(raiz,ala);
  const teto=new THREE.HemisphereLight(0xffefde,0xb9a4db,1.8);
  const frente=new THREE.DirectionalLight(0xffecd0,1.35);
  frente.position.set(-1,3,2.4);
  const borda=new THREE.DirectionalLight(0xffbf98,.68);
  borda.position.set(1,1,-2);
  raiz.add(teto,frente,borda);
  const som=montarSom();
  const {mesa,ajustar,visor,tecla,dica,novo,led,guia}=equipamento(raiz,fim);
  const dados=canvas?.dataset || {};
  const alvo=new V(), de=new V(), ponto=new V();
  const giroInicial=new THREE.Quaternion(), relativa=new THREE.Quaternion(), neutra=new THREE.Quaternion();
  const caixa=new THREE.Box3(), raio=new THREE.Ray();
  const bloqueadas=new Set(), dedosNaTecla=new Set();
  let estado=fim?'relato':'bandeja', t=0, inicio=0, apertou=-1, angulo=0;
  let xr=!!renderer?.xr?.isPresenting, calibrado=false;
  let dono=null, ultimaPose=0, operando=true, acabou=false, usouMao=false;
  let alinhado=false, travou=false;

  function escrever() {
    dados.bancada=estado;
    dados.bancadaXR=xr?'sim':'nao';
    escreverTecla(dica,estado,xr,fim);
    led.material.color.set(estado==='alinhar'||estado==='lendo'||fim?MENTA:estado==='mao'?OURO:'#895e65');
    guia.material.color.set(estado==='bandeja'?OURO:'#876676');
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
      anoitecer();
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
      novo.position.set(0,.075,1.303);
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
        const x=Math.abs(p.x), y=Math.abs(p.y-.191), z=Math.abs(p.z-1.08);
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
      novo.rotation.set(angulo+(INCLINACAO-angulo)*k,0,0);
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
        novo.position.lerp(alvo.set(0,.075,1.358),levar);
        novo.position.lerp(LIDO,smoothstep(u,.4,fimCurso));
        novo.rotation.x=angulo*(1-erguer);
      }
      if(u>=fimCurso-.035 && !travou) {travou=true; som.toque(true);}
    }
    if(estado==='bandeja') guia.material.color.set(OURO).multiplyScalar(.8+.18*Math.sin(t*4));
    if(estado==='mao') led.material.color.set(OURO).multiplyScalar(.8+.18*Math.sin(t*5));
    if(fim) tecla.position.z=1.066-.014*Math.max(0,Math.sin(clamp((t-apertou)*4,0,1)*Math.PI));
  }
  function atualizar(dt,cabeca,direcao,maos=[]) {
    if(!operando || acabou) return;
    t+=Math.max(0,dt);
    const emVR=!!renderer?.xr?.isPresenting || maos.some(h=>h.frameReady);
    if(emVR!==xr && (!dono || !emVR && !maos.length && t-ultimaPose>ENCOSTAR)) {
      if(estado==='mao' || estado==='alinhar') devolver();
      xr=emVR; calibrado=false; escrever();
    }
    if(!calibrado && cabeca && cabeca.y>.75) { ajustar(cabeca.y); calibrado=true; }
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
    if(fim) return toca(0,.191,1.080,.35,.042,.023) && acionar();
    if(estado==='bandeja' && toca(BANDEJA.x,BANDEJA.y,BANDEJA.z,.094,.075,.093)) {
      pegar(null); return true;
    }
    if(estado==='mao' && !dono) {
      if(toca(0,.071,1.177,.139,.084,.097)) { inserir(); return true; }
      if(toca(-.226,.105,1.236,.084,.136,.152)) { devolver(); return true; }
    }
    return false;
  }
  escrever();
  return {atualizar,clicar,ativarAudio(){if(operando) som.ativar();},encerrar,mover};
}
