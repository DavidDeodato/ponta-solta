import * as T from "../../demo/assets/three.module.min.js";

// A fita A é fixa. Cada passo do disco desloca a fita B inteira em 300 ms.
// Marcas, som, cursor e animação da prensa usam os mesmos instantes.
const batidas = [1.60, 2.40, 2.65];
// A notificação de envio vem depois do último golpe gravado. Assim, o
// sinal do celular não divide o padrão que identifica a prensa.
const passo = .30, envio = 2.96, chamado = 4.00, duracao = 5.16;
const larguraTela = .776, alturaTela = .252, centroTela = .091;
const limite = T.MathUtils.clamp;
const cores = {papel:"#fff0ca", verde:"#8ce9d1", ouro:"#ffbd68", tinta:"#213335"};

function eventos(fita, desvio) {
  const golpes = [];
  if (fita !== "b") batidas.forEach((t,i) => golpes.push({t,i,canal:-1}));
  if (fita !== "a") batidas.forEach((t,i) => golpes.push({t:t+desvio,i,canal:1}));
  return golpes;
}

function criarSom(indicar) {
  let ctx, saida, faixa, pronto = false, fechado = false;
  const amostras = {};
  const pedido = new AbortController();

  async function carregar(nome) {
    try {
      const resposta = await fetch(new URL("./som/" + nome + ".wav", import.meta.url), {signal:pedido.signal});
      if (resposta.ok) amostras[nome] = await ctx.decodeAudioData(await resposta.arrayBuffer());
    } catch { /* Com o arquivo indisponível, as marcas continuam jogáveis. */ }
  }

  function ativar() {
    if (fechado) return;
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) { indicar("sem-audio"); pronto = true; return; }
      try {
        ctx = new Audio({latencyHint:"interactive"});
      } catch { indicar("sem-audio"); pronto = true; return; }
      saida = ctx.createGain();
      saida.gain.value = .88;
      saida.connect(ctx.destination);
      indicar("carregando");
      Promise.all(["prensa","teo","passos"].map(carregar)).then(() => {
        if (fechado) return;
        pronto = true;
        indicar(!amostras.prensa ? "reserva" : !amostras.teo ? "sem-voz" : "pronto");
      });
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
  }

  function tom(destino, t, hz, final, pico, cauda) {
    if (t<ctx.currentTime-.01) return; // Uma busca não repete os avisos anteriores.
    t=Math.max(t,ctx.currentTime);
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.frequency.setValueAtTime(hz,t);
    osc.frequency.exponentialRampToValueAtTime(final,t+cauda);
    g.gain.setValueAtTime(.0001,t);
    g.gain.linearRampToValueAtTime(pico,t+.003);
    g.gain.exponentialRampToValueAtTime(.0001,t+cauda);
    osc.connect(g).connect(destino);
    osc.start(t); osc.stop(t+cauda+.005);
  }

  function tocar(nome, t, volume, pan, taxa=1) {
    const agora=ctx.currentTime, deslocamento=Math.max(0,agora-t)*taxa;
    if (deslocamento>=amostras[nome].duration) return;
    const som = ctx.createBufferSource(), g = ctx.createGain(), lugar = ctx.createStereoPanner();
    som.buffer = amostras[nome];
    som.playbackRate.value = taxa;
    g.gain.value = volume;
    lugar.pan.value = pan;
    som.connect(g).connect(lugar).connect(faixa);
    som.start(Math.max(agora,t),deslocamento);
  }

  function parar(imediato = false) {
    if (!faixa) return;
    const anterior = faixa;
    faixa = null;
    if (imediato) {
      anterior.disconnect();
      return;
    }
    anterior.gain.setTargetAtTime(0,ctx.currentTime,.006);
    // Também silencia eventos programados em um trecho abandonado.
    anterior.gain.setValueAtTime(0,ctx.currentTime+.05);
  }

  function programar(leitura) {
    if (ctx?.state !== "running") return null;
    parar();
    faixa = ctx.createGain();
    faixa.connect(saida);
    const inicio = ctx.currentTime+.028-leitura.t;
    const {fita, golpes, desvio} = leitura;
    const juntas = fita === "dupla";
    if (fita !== "b" && fita !== "ritmo") {
      if (amostras.teo) tocar("teo",inicio+.095,.92,-.26);
      tom(faixa,inicio+envio,740,1090,.115,.145);
      tom(faixa,inicio+envio+.078,1050,1480,.098,.19);
    }
    if ((fita === "b" || juntas) && amostras.passos) {
      tocar("passos",inicio+chamado+desvio-.12,.72,.42);
    }
    for (const {t, i, canal} of golpes) {
      const pico = (juntas ? .48 : .68) * [1,.84,.97][i];
      if (amostras.prensa) {
        tocar("prensa",inicio+t,pico,canal*.48,[1,.965,1.028][i]);
      } else {
        // Mesmo ritmo se o pacote de áudio estiver ausente.
        for (const [hz, amplitude, cauda] of [[188,.4,.17],[812,.23,.18],[1740,.14,.27],[3370,.1,.09]]) {
          tom(faixa,inicio+t,hz,hz*.986,pico*amplitude,cauda);
        }
      }
    }
    return inicio;
  }

  function tecla(tipo) {
    if (ctx?.state !== "running") return;
    const t = ctx.currentTime;
    tom(saida,t,610,175,.072,.045);
    tom(saida,t+.018,960,770,.04,.04);
    if (tipo === "certo") {
      tom(saida,t+.04,494,494,.1,.38);
      tom(saida,t+.16,740,740,.095,.55);
    }
    if (tipo === "erro") tom(saida,t+.045,245,159,.087,.27);
  }

  return {
    ativar, programar, parar, tecla,
    pronto:() => pronto && (!ctx || ctx.state === "running"),
    agora:() => ctx?.state === "running" ? ctx.currentTime : null,
    encerrar() {
      fechado = true;
      pedido.abort();
      parar();
      if (ctx && ctx.state !== "closed") ctx.close().catch(() => {});
    }
  };
}

// As peças estáticas dividem um único buffer. Só o disco, as teclas, os
// carretéis e a agulha se movem. Não modificamos luzes, câmera ou rig da sala.
function pecas() {
  const pos = [], norm = [], tintas = [], indices = [];
  function juntar(geo, cor, x, y, z, rz=0) {
    geo.rotateZ(rz); geo.translate(x,y,z);
    const base = pos.length/3, c = new T.Color(cor);
    const {position,normal} = geo.attributes;
    for (let i=0; i<position.count; i++) {
      pos.push(position.getX(i),position.getY(i),position.getZ(i));
      norm.push(normal.getX(i),normal.getY(i),normal.getZ(i));
      tintas.push(c.r,c.g,c.b);
    }
    if (geo.index) for (const id of geo.index.array) indices.push(base+id);
    else for (let i=0; i<position.count; i++) indices.push(base+i);
    geo.dispose();
  }
  function caixa(w,h,d,cor,x,y,z,rz=0,rx=0) {
    juntar(new T.BoxGeometry(w,h,d).rotateX(rx),cor,x,y,z,rz);
  }
  function cilindro(r,d,cor,x,y,z,n=24) {
    juntar(new T.CylinderGeometry(r,r,d,n).rotateX(Math.PI/2),cor,x,y,z);
  }
  function chassi(w,h,d,r,cor,x,y,z,chanfro=.0015) {
    const a=w/2-chanfro, b=h/2-chanfro, s=new T.Shape();
    s.moveTo(-a+r,-b); s.lineTo(a-r,-b); s.quadraticCurveTo(a,-b,a,-b+r);
    s.lineTo(a,b-r); s.quadraticCurveTo(a,b,a-r,b);
    s.lineTo(-a+r,b); s.quadraticCurveTo(-a,b,-a,b-r);
    s.lineTo(-a,-b+r); s.quadraticCurveTo(-a,-b,-a+r,-b);
    const geo = new T.ExtrudeGeometry(s, {
      depth:d-2*chanfro, bevelThickness:chanfro, bevelSize:chanfro,
      bevelSegments:1, curveSegments:4, bevelEnabled:true
    });
    juntar(geo,cor,x,y,z-d/2+chanfro);
  }
  function montar(pai,nome) {
    const geo=new T.BufferGeometry();
    for (const [nome,dados] of [["position",pos],["normal",norm],["color",tintas]]) {
      geo.setAttribute(nome,new T.Float32BufferAttribute(dados,3));
    }
    geo.setIndex(indices);
    const mat = new T.MeshStandardMaterial({vertexColors:true,roughness:.51,metalness:.17,emissive:0x060705});
    const obj=new T.Mesh(geo,mat);
    obj.name=nome; pai.add(obj);
    return obj;
  }
  return {caixa,cilindro,chassi,montar};
}

function superficie(pai,nome,w,h,x,y,z,px,py) {
  const folha=document.createElement("canvas");
  folha.width=px; folha.height=py;
  const mapa = new T.CanvasTexture(folha);
  mapa.colorSpace=T.SRGBColorSpace;
  mapa.anisotropy=4;
  const plano = new T.Mesh(new T.PlaneGeometry(w,h), new T.MeshBasicMaterial({map:mapa,toneMapped:false}));
  plano.name=nome; plano.position.set(x,y,z); pai.add(plano);
  return {g:folha.getContext("2d"),mapa,plano};
}

function escrever(g,texto,x,y,tam,cor,alinhar="left",max,fonte="Arial") {
  g.textAlign=alinhar; g.textBaseline="middle"; g.fillStyle=cor;
  g.font="bold "+tam+"px "+fonte;
  g.fillText(texto,x,y,max);
}

function poligono(g,cor,pontos) {
  g.fillStyle=cor; g.beginPath();
  for(const [x,y] of pontos) g.lineTo(x,y);
  g.closePath(); g.fill();
}

function construir(scene) {
  const grupo = new T.Group(), painel = new T.Group();
  grupo.name="Sincronizador da prensa";
  grupo.position.set(0,1.22,.43);
  painel.rotation.x=-.265;
  grupo.add(painel); scene.add(grupo);
  const escuro=0x172327, lata=0x355453, cobre=0xc19a66, claro=0xedd9af;

  // O tampo da loja termina em x=.06. Dois pés sustentam o lado em balanço.
  const base=pecas();
  base.caixa(.944,.028,.666,0x54392d,0,-.266,-.246);
  base.caixa(.948,.011,.006,cobre,0,-.263,.088);
  base.caixa(.834,.073,.038,lata,0,-.323,-.288);
  base.caixa(.826,.009,.042,cobre,0,-.346,-.288);
  base.caixa(.803,.038,.036,escuro,0,-1.084,-.315);
  for(const s of [-1,1]) {
    const x=s*.377;
    base.caixa(.056,.914,.058,escuro,x,-.737,-.314);
    base.caixa(.043,.854,.008,lata,x,-.752,-.283);
    base.caixa(.046,.469,.035,lata,x,-.443,-.143,0,.78);
    base.caixa(.065,.027,.068,cobre,x,-.564,-.314);
    base.caixa(.069,.04,.071,cobre,x,-1.144,-.314);
    base.caixa(.091,.035,.473,escuro,x,-1.197,-.192);
    for(const z of [-.383,-.002]) base.caixa(.075,.011,.059,0x191727,x,-1.214,z);
    base.caixa(.058,.033,.16,escuro,s*.36,-.237,-.027);
  }
  base.montar(grupo,"Bandeja presa ao balcão");

  const fixo=pecas();
  fixo.chassi(.958,.488,.132,.029,escuro,0,0,-.067,.007);
  fixo.chassi(.955,.485,.110,.027,lata,0,0,-.066,.005);
  fixo.chassi(.947,.476,.009,.022,cobre,0,0,-.009);
  fixo.chassi(.936,.465,.010,.021,0x233c3e,0,0,-.004);
  fixo.chassi(.798,.272,.018,.017,0x111c20,0,centroTela,.007,.004);
  fixo.chassi(.784,.260,.008,.010,0x9c7f57,0,centroTela,.014);
  fixo.chassi(.778,.254,.004,.008,escuro,0,centroTela,.017,.0008);
  const bobinas=[];
  for(const s of [-1,1]) {
    fixo.chassi(.027,.427,.153,.01,0x825039,s*.487,0,-.065,.003);
    fixo.caixa(.004,.398,.003,0xc7834e,s*.485,0,.012);
    for(const yy of [-.213,.213]) {
      fixo.cilindro(.009,.006,escuro,s*.446,yy,.003,12);
      fixo.cilindro(.006,.007,cobre,s*.446,yy,.004,12);
      fixo.caixa(.009,.0018,.001,escuro,s*.446,yy,.008,s*.55);
    }
    fixo.chassi(.054,.206,.007,.013,escuro,s*.433,.077,.003);
    for(let i=0;i<9;i++) {
      fixo.caixa(.036,.003,.003,0x52706a,s*.433,-.008+i*.012,.007);
    }
    fixo.cilindro(.029,.01,0x0d151b,s*.433,.137,.006);
    const b=pecas();
    b.cilindro(.023,.006,cobre,0,0,0);
    b.cilindro(.006,.009,escuro,0,0,.002);
    for (let i=0;i<5;i++) {
      const a=i*2*Math.PI/5;
      b.cilindro(.005,.002,escuro,.014*Math.cos(a),.014*Math.sin(a),.004,9);
    }
    const bobina=b.montar(painel,s<0?"Carretel A":"Carretel B");
    bobina.position.set(s*.433,.137,.012);
    bobinas.push(bobina);
    for(let i=0;i<5;i++) fixo.caixa(.06,.005,.004,escuro,s*.421,-.16+i*.012,.002);
  }

  // Disco central com bordo recartilhado e ponteiro de latão.
  const yc=-.132;
  fixo.cilindro(.094,.012,escuro,0,yc,.006,48);
  fixo.cilindro(.089,.012,cobre,0,yc,.008,48);
  fixo.cilindro(.085,.013,0x162128,0,yc,.009,48);
  const rotor=pecas();
  rotor.cilindro(.077,.039,0x325255,0,0,.026,48);
  for (let i=0;i<52;i++) {
    const a=i*Math.PI/26;
    rotor.caixa(.004,.008,.035,0x7e9991,.075*Math.sin(a),.075*Math.cos(a),.026,-a);
  }
  rotor.cilindro(.072,.011,0x172f34,0,0,.044,48);
  rotor.cilindro(.064,.006,0x826b4b,0,0,.049,48);
  rotor.cilindro(.061,.006,0x1a2c2c,0,0,.051,48);
  rotor.caixa(.006,.021,.005,claro,0,.061,.054);
  for (let i=-5;i<=2;i++) {
    const a=i*.47;
    fixo.caixa(i===0 ? .005 : .003,.006,.002,claro,.089*Math.sin(a),yc+.089*Math.cos(a),.016,-a);
  }
  const disco=rotor.montar(painel,"Disco da fita de Rafael");
  disco.position.y=yc;
  const miolo=pecas();
  miolo.cilindro(.043,.011,0xefd7ac,0,0,.056,40);
  miolo.cilindro(.040,.009,0x314847,0,0,.059,40);
  const centro=miolo.montar(painel,"Ouvir as duas fitas");
  centro.position.y=yc;
  const play=superficie(centro,"Ouvir",.052,.052,0,0,.064,128,128);
  play.g.fillStyle="#2b4443"; play.g.fillRect(0,0,128,128);
  poligono(play.g,cores.papel,[[38,18],[110,64],[38,110]]);

  const teclas={};
  const alvos=[];
  function alvo(acao,x,y,w,h,z,circular=false) {
    const geo=circular ? new T.CylinderGeometry(w/2,w/2,.035,32).rotateX(Math.PI/2) : new T.BoxGeometry(w,h,.03);
    const alvo=new T.Mesh(geo,new T.MeshBasicMaterial({visible:false}));
    alvo.name="Tecla da Galeria · "+acao;
    alvo.position.set(x,y,z-.015); alvo.userData={acao,w,h,z,circular};
    painel.add(alvo); alvos.push(alvo);
  }
  alvo("disco",0,yc,.18,.18,.064,true);

  for (const s of [-1,1]) {
    for (const seta of [false,true]) {
      const acao = seta ? (s<0?"esquerda":"direita") : (s<0?"a":"b");
      const w=seta?.106:.162, h=seta?.089:.106, x=(seta?.163:.317)*s;
      fixo.chassi(w+.017,h+.019,.016,.014,escuro,x,yc,.007,.003);
      fixo.chassi(w+.008,h+.01,.017,.011,0x111818,x,yc,.013);
      const p=pecas();
      p.chassi(w,h,.031,.011,seta?0xc5843d:0xb7a688,0,0,.026,.004);
      p.chassi(w-.006,h-.006,.007,.008,seta?0xffba63:claro,0,0,.041);
      const objeto=p.montar(painel,"Comando "+acao);
      objeto.position.set(x,yc,0);
      const face=superficie(objeto,"Rótulo "+acao,w-.018,h-.018,0,0,.045,seta?240:420,seta?193:256);
      teclas[acao]={objeto,face,s,seta,descer:0};
      alvo(acao,x,yc,w+.014,h+.018,.045);
    }
  }
  fixo.montar(painel,"Caixa de aço esmaltado e laterais de madeira");
  const visor=superficie(painel,"Fitas da prensa",larguraTela,alturaTela,0,centroTela,.0195,1280,416);
  const cursor = new T.Mesh(new T.PlaneGeometry(.0045,.136),new T.MeshBasicMaterial({color:0xfff9dd,toneMapped:false}));
  cursor.name="Agulha do sincronizador"; cursor.position.set(0,centroTela,.020);
  cursor.visible=false; painel.add(cursor);
  const pulsos=[147,263].map((y,i)=>{
    const faixa=new T.Mesh(new T.PlaneGeometry(.021,.064),new T.MeshBasicMaterial({
      color:0xfff7dc,toneMapped:false,transparent:true,opacity:0,depthWrite:false
    }));
    faixa.name=i?"Batida na fita de Rafael":"Batida na fita de Téo";
    faixa.position.set(0,centroTela+alturaTela*(.5-y/416),.0205);
    faixa.visible=false;
    painel.add(faixa);
    return faixa;
  });
  grupo.updateMatrixWorld(true);
  return {grupo,painel,visor,cursor,disco,centro,bobinas,teclas,alvos,pulsos};
}

const xTempo = t => 246 + 980*t/duracao;
function pintarTeclas({teclas},fase) {
  const pergunta = fase === "pergunta", resolvido = fase === "resolvido";
  const disponivel = fase === "ajuste";
  for (const [id,{face,s,seta}] of Object.entries(teclas)) {
    const {g,mapa} = face, w=g.canvas.width, h=g.canvas.height;
    const acesa = seta ? disponivel : disponivel || pergunta || (resolvido && id==="b");
    const tinta = acesa ? "#243436" : "#928c79";
    const cor = seta ? "#ffc675" : pergunta || (resolvido && id==="b") ? "#a1eccd" : "#f4dfb7";
    const fundo = g.createLinearGradient(0,0,0,h);
    fundo.addColorStop(0,acesa?cor:"#dbcaad");
    fundo.addColorStop(1,acesa ? (seta?"#e5a053":pergunta?"#6ec4ad":"#ddc89d") : "#c5b89f");
    g.fillStyle=fundo; g.fillRect(0,0,w,h);
    if (seta) {
      g.save(); g.translate(w/2,h/2); g.scale(s,1);
      poligono(g,tinta,[[-75,-15],[9,-15],[9,-57],[78,0],[9,57],[9,15],[-75,15]]);
      g.restore();
    } else if (pergunta || resolvido) {
      escrever(g,s===-1?"ANTES":"DEPOIS",w/2,h/2,82,tinta,"center",w-42);
    } else {
      poligono(g,tinta,[[68,39],[68,94],[115,67]]);
      escrever(g,s===-1?"FITA A":"FITA B",144,68,55,tinta);
      escrever(g,s===-1?"TÉO":"RAFAEL",w/2,173,84,tinta,"center",w-45);
    }
    mapa.needsUpdate=true;
  }
}

function desenharFita(g, y, atraso, rotulo, cor, foco, alinhado, mostrarPistas) {
  const inicio = xTempo(0), fim=xTempo(duracao);
  g.save();
  g.globalAlpha=foco?1:.45;
  g.fillStyle="#142b30"; g.fillRect(25,y-49,1230,98);
  g.fillStyle=cor; g.fillRect(25,y-49,7,98);
  escrever(g,rotulo,53,y+2,42,cor);
  g.strokeStyle="#395256"; g.lineWidth=2; g.beginPath();
  for(let i=inicio;i<fim;i+=26.63) { g.moveTo(i,y-49); g.lineTo(i,y+49); }
  g.stroke();
  g.fillStyle=cor; g.fillRect(inicio,y-1,fim-inicio,2);
  // O traço curto no fundo distingue a vibração do pico seco de cada golpe.
  for(let i=0;i<157;i++) {
    const t=duracao*i/157, x=xTempo(t);
    let h=(2+Math.abs(Math.sin((t-atraso)*34))*2);
    for (const b of batidas) {
      const d=t-atraso-b;
      if (d>=0 && d<.23) h+=30*Math.exp(-16*d)*(.6+.4*Math.cos(148*d));
    }
    if (rotulo==="TÉO" && t>.095 && t<1.28) {
      h+=Math.abs(16*Math.sin(8*t)*Math.cos(42*t));
    }
    g.fillRect(x,y-h,3,2*h);
  }
  for (const b of batidas) {
    const x=xTempo(b+atraso);
    g.fillStyle=cor; g.fillRect(x-5,y-41,10,82);
    poligono(g,cor,[[x-12,y-41],[x,y-50],[x+12,y-41]]);
    poligono(g,cor,[[x-12,y+41],[x,y+50],[x+12,y+41]]);
  }
  if (mostrarPistas) {
    const mandar = rotulo==="TÉO";
    const x=xTempo(mandar?envio:chamado+atraso);
    g.fillStyle="#102329";g.fillRect(x-31,y-30,62,60);
    if(mandar) {
      poligono(g,cor,[[x-27,y-20],[x+27,y],[x-27,y+20],[x-18,y+4],[x+6,y],[x-18,y-4]]);
    } else {
      g.fillStyle=cor; g.beginPath(); g.roundRect(x-27,y-21,54,37,10); g.fill();
      poligono(g,cor,[[x-14,y+14],[x-16,y+26],[x,y+13]]);
      for (const dx of [-12,0,12]) {
        g.fillStyle=cores.tinta; g.fillRect(x+dx-3,y-6,6,7);
      }
    }
  }
  g.restore();
  if (alinhado && rotulo==="RAFAEL") {
    g.fillStyle=cores.papel;
    for (const b of batidas) g.fillRect(xTempo(b)-3,y-69,6,22);
  }
}

function pintarTela({visor}, {titulo,legenda,desvio,fase,fita,mostrarPistas,tom}) {
  const {g,mapa} = visor;
  const fundo = g.createLinearGradient(0,0,0,416);
  fundo.addColorStop(0,"#21383a"); fundo.addColorStop(1,"#0d1f26");
  g.fillStyle=fundo; g.fillRect(0,0,1280,416);
  g.fillStyle="#425a56"; g.fillRect(25,80,1230,2);
  const caderno=fase==="pergunta" || fase==="resolvido";
  if(caderno) {
    g.fillStyle="#f1ddb4"; g.fillRect(0,0,1280,85);
    g.fillStyle="#85745d";
    for(let x=29;x<1260;x+=49) g.fillRect(x,4,20,5);
    escrever(g,"CADERNO",28,48,30,"#6c5942");
    escrever(g,titulo,245,48,48,cores.tinta,"left",995);
  } else {
    const rotulo=fita==="a"?"FITA A":fita==="b"?"FITA B":"FITA 02";
    escrever(g,rotulo,33,45,34,fita==="a"?cores.verde:cores.ouro);
    escrever(g,titulo,245,45,49,cores.papel,"left",995);
  }
  desenharFita(g,147,0,"TÉO",cores.verde,fita!=="b",!desvio,mostrarPistas);
  desenharFita(g,263,desvio,"RAFAEL",cores.ouro,fita!=="a",!desvio,mostrarPistas);
  if (desvio && !fita) {
    g.save();
    g.strokeStyle="#fff5dc99"; g.lineWidth=3; g.setLineDash([5,5]);
    for (const b of batidas) {
      g.beginPath(); g.moveTo(xTempo(b),200); g.lineTo(xTempo(b),314); g.stroke();
    }
    g.restore();
  }
  g.fillStyle="#0a191e"; g.fillRect(0,330,1280,86);
  if (fase==="erro") {
    g.fillStyle="#733829"; g.fillRect(0,330,1280,86);
  }
  escrever(g,legenda,640,375,46,tom || cores.papel,"center",1224);
  mapa.needsUpdate=true;
}

function mensagem(fase, leitura, deslocamento, dica) {
  if (fase==="resolvido") return ["Rafael me chamou depois.","Quando mandei o áudio, eu ainda não sabia da troca.",cores.verde];
  if (fase==="erro") return ["A ordem não bate.","Repetindo… compare o envio e o chamado."];
  if (fase==="pergunta") return ["Rafael me chamou…","…antes ou depois de eu enviar o áudio?"];
  if (!leitura) {
    if (dica) return ["Faça os três picos coincidirem.",deslocamento<0?"Mova a fita de Rafael para a direita.":"Mova a fita de Rafael para a esquerda.",cores.ouro];
    return ["Alinhe as batidas da prensa.","Use as setas para mover a fita de Rafael.",cores.ouro];
  }
  const {fita,t,desvio}=leitura;
  if(fita==="ritmo") return ["Alinhe as batidas da prensa.",dica ? (desvio<0?"Mova a fita de Rafael para a direita.":"Mova a fita de Rafael para a esquerda.") : "Uma batida curta, depois duas seguidas.",cores.ouro];
  const titulo=fita==="a"?"Recado para a minha irmã":fita==="b"?"O chamado de Rafael":"As três batidas coincidem.";
  if(fita!=="b" && t<batidas[0]) return [titulo,"Téo    “Depois eu te ligo.”",cores.verde];
  if(fita!=="b" && t<envio) return [titulo,"[ Uma batida de metal, depois duas seguidas. ]"];
  if(fita!=="a" && t>=chamado+desvio) return [titulo,"Rafael me chama    “Téo!”",cores.ouro];
  if(fita!=="b") return [titulo,"Áudio enviado à minha irmã.",cores.verde];
  return [titulo,"[ A prensa bate uma vez e depois mais duas. ]",cores.ouro];
}

export function criarEnigma({scene, camera, renderer, rig, canvas, aoResolver}) {
  const maquina = construir(scene);
  const {grupo,painel,cursor,disco,centro,teclas,alvos,bobinas,pulsos}=maquina;
  const dados=canvas?.dataset || {};
  const som=criarSom(v => {dados.enigmaAudio=v;});
  let encerrado=false, fase="ajuste", posicao=-4, leitura=null, espera=0, tentativas=0;
  let instante=0, ultimaFita="ritmo", ouvidoAte=0, golpeAtual=0;
  const notas=new Set();
  const consultadas = new Set();
  let ultimaSolo = null;
  let angulo=posicao*.47, toquePlay=0, ocioso=0, ultimoTexto="", ultimaFase="", ultimoAlvo=null;
  const pontas = new Map(), local = new T.Vector3(), inversa = new T.Matrix4();
  dados.enigmaAudio="inativo";
  dados.enigmaErros="0";

  function refletir() {
    let [texto,legenda,tom]=mensagem(fase,leitura,posicao,ocioso>=12);
    let titulo=texto;
    // A orientação fica acima das ondas, sem encobrir a legenda de cada fita.
    if (fase==="ajuste" && ultimaSolo) {
      if (consultadas.size===1) {
        titulo=ultimaSolo==="a"?"Ouça RAFAEL para comparar.":"Ouça TÉO para comparar.";
      } else if (leitura) titulo="Mova a fita de Rafael com as setas.";
    }
    if (fase==="ouvindo" && tentativas) titulo="Compare o envio e o chamado.";
    if (leitura?.pausada) {
      const {t,golpes}=leitura;
      const batida=golpes.find(e=>Math.abs(t-e.t)<.11);
      titulo="Pausa  ·  "+t.toFixed(2).replace(".",",")+" s";
      if (batida) {
        const onde=posicao===0?"As duas fitas":batida.canal<0?"Téo":"Rafael";
        legenda=onde+"  ·  "+(batida.i+1)+"ª batida da prensa.";
      } else if (leitura.fita==="ritmo") {
        legenda="Compare os três picos claros de cada fita.";
      } else {
        [,legenda,tom]=mensagem("ouvindo",leitura,posicao,false);
      }
    }
    const chave=legenda+titulo+posicao+fase+(leitura?.fita||"");
    if(chave===ultimoTexto) return;
    ultimoTexto=chave;
    dados.enigma=fase;
    dados.enigmaDesvio=String(posicao);
    dados.enigmaLegenda=legenda;
    if(ultimaFase!==fase) { pintarTeclas(maquina,fase); ultimaFase=fase; }
    pintarTela(maquina,{titulo,legenda,desvio:posicao*passo,fase,tom,
      fita:leitura?.fita,mostrarPistas:posicao===0 || leitura?.fita==="a" || leitura?.fita==="b"});
  }

  function trecho(fita,t,pausa=0) {
    const desvio=posicao*passo;
    return {fita,desvio,golpes:eventos(fita,desvio),t,pausa,pausada:false,programada:false,inicio:null,semAvanco:0};
  }

  function ouvir(fita, pausa=0) {
    som.parar();
    ultimaSolo=fita==="a" || fita==="b" ? fita : null;
    if (ultimaSolo) consultadas.add(ultimaSolo);
    instante=0;
    ultimaFita=fita;
    leitura=trecho(fita,0,pausa);
    if (fita==="dupla") { fase="ouvindo"; ouvidoAte=0; }
    espera=0;
    refletir();
  }

  function mover(n) {
    const proxima=limite(posicao+n,-5,2);
    if (fase!=="ajuste" || proxima===posicao) return;
    posicao=proxima;
    angulo=posicao*.47;
    ouvir(posicao===0?"dupla":"ritmo",.16);
  }

  function acionar(acao) {
    if (!encerrado && leitura?.pausada && acao==="disco") {
      reproduzir(true);
      return;
    }
    if (encerrado || fase==="resolvido" || fase==="erro" || fase==="ouvindo") return;
    som.ativar();
    if (fase==="pergunta" && (acao==="a" || acao==="b")) {
      som.parar(); leitura=null;
      if (acao==="b") {
        fase="resolvido";
        notas.add("Enviei o áudio antes de Rafael me chamar.");
        som.tecla("certo");
        refletir();
        aoResolver?.();
      } else {
        fase="erro";
        dados.enigmaErros=String(++tentativas);
        espera=1.95;
        som.tecla("erro");
        refletir();
      }
      return;
    }
    if (fase==="pergunta" && acao!=="disco") return;
    som.tecla();
    if (acao==="disco") {
      toquePlay=.14;
      ouvir(posicao===0?"dupla":"ritmo");
    } else {
      teclas[acao].descer=.14;
      if (acao==="esquerda" || acao==="direita") mover(acao==="esquerda"?-1:1);
      else ouvir(acao);
    }
  }

  function clicar(raycaster) {
    if (encerrado || !raycaster) return false;
    painel.updateWorldMatrix(true,true);
    const hit = raycaster.intersectObjects(alvos,false)[0];
    if(!hit) return false;
    const origem=painel.worldToLocal(local.copy(raycaster.ray.origin));
    if (origem.z<.035 || hit.distance>2.35) return false;
    const acao=hit.object.userData.acao;
    if (acao==="disco" && fase==="ajuste") {
      const x=painel.worldToLocal(local.copy(hit.point)).x;
      if(Math.abs(x)>.044) { acionar(x<0?"esquerda":"direita"); return true; }
    }
    acionar(acao);
    return true;
  }

  function detectar(p,folga) {
    if (Math.abs(p.x)>.45 || p.y>-.017 || p.y<-.25) return null;
    for(const alvo of alvos) {
      const {w,h,z,circular,acao}=alvo.userData;
      if (p.z<z-.074-folga || p.z>z+.025+folga) continue;
      const x=p.x-alvo.position.x, y=p.y-alvo.position.y;
      if(circular ? x*x+y*y<(w/2+folga)**2 : Math.abs(x)<w/2+folga && Math.abs(y)<h/2+folga) return acao;
    }
    return null;
  }

  function maosNoPainel(maos) {
    let perto=null, acionou=false;
    // Perder a pose não equivale a retirar o dedo. O mesmo contato não pode
    // confirmar uma resposta que só apareceu durante a perda de rastreamento.
    for (const toque of pontas.values()) toque.presente=false;
    for (const mao of maos || []) {
      if (!mao?.frameReady || !mao.tip || mao.aguardaSoltura || mao.ocupada || mao.pegadaInterrompida) continue;
      const p=local.copy(mao.tip).applyMatrix4(inversa);
      const anterior=pontas.get(mao.side);
      const alvo=detectar(p,0);
      const a=Math.atan2(p.x,p.y-disco.position.y);
      if (anterior) {
        anterior.presente=true;
        if (alvo==="disco" && mao.closed && !anterior.fechada && fase==="ajuste") {
          anterior.girando=true;
          anterior.angulo=a;
        }
        anterior.fechada=mao.closed;
        if (anterior.girando && mao.closed && fase==="ajuste" && Math.abs(p.x)<.145 &&
            Math.abs(p.y-disco.position.y)<.14 && Math.abs(p.z-.06)<.115) {
          const delta=Math.atan2(Math.sin(a-anterior.angulo),Math.cos(a-anterior.angulo));
          if (!acionou && Math.abs(delta)>.36 && Math.hypot(p.x,p.y-disco.position.y)>.032) {
            acionar(delta>0?"direita":"esquerda");
            anterior.angulo=a;
            acionou=true;
          }
          perto="disco";
          continue;
        }
        anterior.girando=false;
        if (detectar(p,.024)) { perto=alvo; continue; }
        pontas.delete(mao.side);
      }
      if (!alvo) continue;
      perto=alvo;
      const girando=alvo==="disco" && mao.closed && fase==="ajuste";
      pontas.set(mao.side,{presente:true,fechada:mao.closed,girando,angulo:a});
      if (acionou || girando) continue;
      if(alvo==="disco" && fase==="ajuste" && Math.abs(p.x)>.044) acionar(p.x<0?"esquerda":"direita");
      else acionar(alvo);
      acionou=true;
    }
    for (const toque of pontas.values()) if (!toque.presente) toque.girando=false;
    return perto;
  }

  function tocarTrecho(dt) {
    if (fase==="erro" && (espera-=dt)<=0) ouvir("dupla");
    if (!leitura || leitura.pausada) return;
    const l=leitura;
    const anterior=l.t;
    if (!l.programada) {
      l.pausa-=dt;
      if (l.pausa>0 || (!som.pronto() && l.pausa>-.45)) return 0;
      l.inicio=som.programar(l);
      l.programada=true;
    }
    if (l.inicio!==null) {
      const agora=som.agora();
      const tempo=agora===null ? l.t : Math.max(l.t,agora-l.inicio);
      l.semAvanco=tempo>l.t ? 0 : l.semAvanco+dt;
      if (agora===null || l.semAvanco>=.7) {
        // Se o áudio parar, concluir pela legenda e evitar que a fila toque ao voltar.
        som.parar(true);
        l.inicio=null;
      } else l.t=tempo;
    }
    if (l.inicio===null) l.t+=dt;
    instante=l.t=Math.min(duracao,l.t);
    if (l.fita==="dupla" && fase==="ouvindo" && anterior<=ouvidoAte+.001) ouvidoAte=l.t;
    if (l.fita==="a" && anterior<envio && l.t>=envio) notas.add("O sinal de envio está na fita de Téo.");
    if (l.fita==="b" && anterior<chamado+l.desvio && l.t>=chamado+l.desvio) notas.add("Na outra fita, Rafael chama meu nome.");
    if (l.t<duracao) return;
    if (l.fita==="dupla" && fase==="ouvindo") {
      // Uma busca pode pular um trecho. Antes da pergunta, ouvir o que faltou.
      if (ouvidoAte<duracao) {
        instante=ouvidoAte;
        leitura=trecho("dupla",instante);
        return;
      }
      notas.add("As três batidas coincidem nas duas fitas.");
      fase="pergunta";
    }
    leitura=null;
  }

  // Um único desenho para a reprodução, a pausa e o arrasto nos dois sentidos.
  function quadro() {
    pulsos[0].visible=pulsos[1].visible=false;
    cursor.visible=!!leitura;
    if (!leitura) return 0;
    const l=leitura;
    cursor.position.x=(xTempo(l.t)/1280-.5)*larguraTela;
    if(l.fita!=="b") bobinas[0].rotation.z=-l.t*2.5;
    if(l.fita!=="a") bobinas[1].rotation.z=-l.t*2.5;
    let golpe=0;
    for(const evento of l.golpes) {
      const desde=l.t-evento.t;
      if (desde>=-.015 && desde<.16) {
        const pulso=pulsos[evento.canal<0?0:1];
        pulso.visible=true;
        pulso.position.x=(xTempo(evento.t)/1280-.5)*larguraTela;
        pulso.material.opacity=.7*(1-Math.max(0,desde)/.16);
      }
      // A alavanca chega ao batente no transiente, depois retorna à mola.
      if(desde>-.087 && desde<.125) {
        const x=desde/(desde<0?.087:.125);
        golpe=Math.max(golpe,1-x*x);
      }
    }
    return golpe;
  }

  function buscar(segundos) {
    if (encerrado || !Number.isFinite(segundos)) return;
    som.parar(true);
    instante=limite(segundos,0,duracao);
    leitura=trecho(ultimaFita,instante);
    leitura.pausada=true;
    golpeAtual=quadro();
    refletir();
  }

  function reproduzir(tocar) {
    if (encerrado) return;
    if (!tocar) {
      if (leitura && !leitura.pausada) buscar(instante);
      return;
    }
    if (leitura && !leitura.pausada) return;
    som.ativar();
    if (instante>=duracao) instante=0;
    leitura=trecho(ultimaFita,instante);
    refletir();
  }

  function examinar(ray) {
    if (encerrado || !ray?.ray) return "";
    const visor=ray.intersectObject(maquina.visor.plano,false)[0];
    if(visor) {
      if(posicao===0) return visor.uv.y>.5?"A seta marca o envio do recado.":"O balão marca o chamado de Rafael.";
      return visor.uv.y>.5?"A fita de Téo é a referência fixa.":"Desloque a fita de Rafael até unir os picos.";
    }
    const id=ray.intersectObjects(alvos,false)[0]?.object.userData.acao;
    if (!id) return "";
    if (id==="disco") return "O disco toca as duas faixas juntas.";
    if (id==="esquerda" || id==="direita") return "Cada toque desloca a fita em 0,3 s.";
    if (fase==="pergunta") return "Compare o sinal de envio com o chamado.";
    return id==="a"?"A fita A guarda o recado de Téo.":"A fita B guarda a voz de Rafael.";
  }

  const memoria={
    estado:()=>({tempo:instante,duracao,tocando:!!leitura&&!leitura.pausada&&!encerrado,
      notas:[...notas],titulo:"Galeria da Estação · A prensa"}),
    buscar,reproduzir,examinar
  };

  function atualizar(dt,cabeca,direcao,maos) {
    if(encerrado) return {golpe:0};
    dt=limite(Number.isFinite(dt)?dt:0,0,.15);
    ocioso+=dt;
    if (maos?.length || pontas.size) {
      inversa.copy(painel.matrixWorld).invert();
      ultimoAlvo=maosNoPainel(maos);
      if(encerrado) return {golpe:0};
    } else ultimoAlvo=null;
    tocarTrecho(dt);
    golpeAtual=quadro();
    disco.rotation.z=T.MathUtils.damp(disco.rotation.z,-angulo,19,dt);
    toquePlay=Math.max(0,toquePlay-dt);
    centro.position.z=toquePlay>0?-.006:0;
    for (const id of ["a","b","esquerda","direita"]) {
      const tecla=teclas[id];
      tecla.descer=Math.max(0,tecla.descer-dt);
      const pressionada=tecla.descer>0 || ultimoAlvo===id;
      tecla.objeto.position.z=T.MathUtils.damp(tecla.objeto.position.z,pressionada?-.009:0,35,dt);
    }
    refletir();
    return {golpe:golpeAtual};
  }

  function encerrar() {
    if(encerrado) return;
    encerrado=true;
    som.encerrar();
    grupo.removeFromParent();
    grupo.traverse(obj => {
      obj.geometry?.dispose();
      obj.material?.map?.dispose();
      obj.material?.dispose();
    });
    pontas.clear();
    for(const chave of ["enigma","enigmaDesvio","enigmaAudio","enigmaLegenda","enigmaErros"]) delete dados[chave];
  }

  disco.rotation.z=-angulo;
  refletir();
  return {atualizar,clicar,ativarAudio:som.ativar,encerrar,memoria,get golpe(){return golpeAtual;}};
}
