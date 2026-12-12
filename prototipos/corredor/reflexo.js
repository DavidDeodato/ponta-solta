import * as T from "../../demo/assets/three.module.min.js";
import { criarPersonagemAnimado } from "../cafe-memoria/personagens-animados.js";
import { carregarPersonagensXR } from "../cafe-memoria/personagens-xr/carregar.js";
import { fundo,grupo,lote,mapa,plano,texto } from "./objetos.js";

// O armário funciona como uma janela para uma segunda cena invertida em Z.
// A projeção da luz no vidro varia com a cabeça, inclusive em estéreo.
// Não há render target, leitura de pixels, nem segundo passe de renderização.
function reflexoDoCorredor(pai){
  // Reutiliza as superfícies do corredor real. O último trecho é cortado
  // antes de refletir para que nada apareça em frente à porta adjacente.
  const fundo=new T.Group();
  fundo.name="Reflexo · arquitetura";
  fundo.position.z=-8.90;
  fundo.scale.z=-1;
  const corte=-3.66;
  pai.updateMatrixWorld(true);
  pai.traverseVisible(obj=>{
    if(!obj.isMesh||!obj.geometry.index||obj.material.transparent)return;
    const mat=obj.material;
    const geo=obj.geometry.clone().applyMatrix4(obj.matrixWorld);
    geo.computeBoundingBox();
    if(geo.boundingBox.max.z<=corte){geo.dispose();return;}
    if(geo.boundingBox.min.z<corte){
      const p=geo.attributes.position,ids=geo.index.array,a=[];
      for(let k=0;k<ids.length;k+=3){
        const i=ids[k],j=ids[k+1],m=ids[k+2];
        if(Math.max(p.getZ(i),p.getZ(j),p.getZ(m))>corte)a.push(i,j,m);
      }
      if(!a.length){geo.dispose();return;}
      geo.setIndex(a);
      for(let i=0;i<p.count;i++)if(p.getZ(i)<corte)p.setZ(i,corte);
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
    }
    const cor=mat.color.clone().multiply(new T.Color(0x83969f));
    const clone=new T.Mesh(geo,new T.MeshBasicMaterial({
      map:mat.map,color:cor,vertexColors:mat.vertexColors,side:mat.side,toneMapped:false
    }));
    fundo.add(clone);
  });
  pai.add(fundo);
}

// Silhueta articulada para a entrada direta sem as malhas já carregadas do café.
function figura(g){
  const tronco=grupo(g,0,.94,0),t=lote(tronco),pele=0x946349,tecido=0x273842;
  t.cilindro(0,.252,0,.236,.457,tecido,0,0,0,.198);
  t.oval(0,.46,-.012,.255,.093,.194,tecido);
  t.cilindro(0,.537,0,.069,.121,pele);
  t.caixa(0,.27,.213,.018,.4,.02,0x162027);
  for(const s of [-1,1]){
    t.caixa(.091*s,.431,.185,.114,.155,.027,0x435961,-.24,0,.44*s);
    t.caixa(.115*s,.287,.194,.102,.091,.021,0x324650,0,.29*s);
  }
  t.fim();
  const cabeca=grupo(tronco,0,.69,0),h=lote(cabeca);
  h.oval(0,.012,0,.108,.144,.121,pele);
  h.oval(0,-.055,.035,.088,.088,.087,pele);
  h.oval(0,.067,-.036,.115,.106,.123,0x262320);
  h.oval(0,.104,.049,.099,.053,.069,0x252322,0,0,.11);
  h.oval(0,-.02,.118,.019,.034,.022,pele,-.24);
  h.oval(0,-.066,.114,.037,.006,.005,0x402419);
  for(const s of [-1,1]){
    h.oval(s*.108,-.007,0,.015,.032,.015,pele);
    h.oval(s*.042,.013,.111,.025,.008,.003,0x1d201f);
    h.oval(s*.044,.033,.112,.034,.007,.004,0x242321,0,0,s*.18);
    h.oval(s*.098,.052,.003,.017,.058,.066,0x514942);
  }
  h.fim();
  const membros=[-1,1].map(s=>{
    const braco=grupo(tronco,s*.245,.425,0),a=lote(braco);
    a.oval(0,-.113,0,.085,.209,.086,tecido);
    a.cilindro(0,-.378,.032,.069,.265,tecido,-.22,0,0,.05);
    a.oval(0,-.534,.074,.047,.093,.041,pele);
    a.fim();
    const perna=grupo(g,s*.108,.944,0),p=lote(perna);
    p.cilindro(0,-.432,0,.106,.865,0x212731,0,0,0,.075);
    p.oval(0,-.889,.043,.08,.059,.142,0x171a20);
    p.fim();
    return {s,braco,perna};
  });
  return (t,p,forca)=>{
    for(const {s,braco,perna} of membros){
      braco.rotation.x=s*Math.sin(p*5.32)*forca*.43;
      perna.rotation.x=-braco.rotation.x*.76;
    }
    cabeca.rotation.y=.13*Math.sin(t*.84);
    tronco.rotation.x=.025+.013*Math.sin(t*1.4);
  };
}

function perseguidor(raiz){
  const personagem=grupo(raiz,-.94,0,-5.77);
  personagem.name="Figura no vidro";
  let posar,rig,encerrado=false;
  const substituto=grupo(personagem);
  function montar(dados){
    if(encerrado||!dados)return;
    const r=criarPersonagemAnimado(dados,{altura:1.81});
    rig=r;
    personagem.add(r.root);
    r.mesh.userData.compartilhado=true;
    substituto.visible=false;
    personagem.userData.elenco="cliente";
    posar=(t,p,forca)=>{
      if(forca>.01)r.posarCaminhando(p,forca,t);
      else r.posarEmPe(t);
      r.bones.cabeca.rotation.y=.13*Math.sin(t*.74);
    };
  }
  if(globalThis.PersonagensCafe?.cliente)montar(globalThis.PersonagensCafe.cliente);
  else{
    posar=figura(substituto);
    if(typeof Image!=="undefined"){
      carregarPersonagensXR().then(()=>montar(globalThis.PersonagensCafe?.cliente)).catch(()=>{
        // A geometria de reserva preserva as ações quando os arquivos não chegam.
      });
    }
  }

  const correia=lote(personagem);
  correia.cilindro(0,.995,0,.221,.055,0x151a21);
  correia.caixa(-.014,.995,.221,.082,.056,.016,0x7e7357);
  correia.fim();
  const radio=grupo(personagem,.135,1.057,.202);
  radio.name="Rádio no cinto";
  radio.rotation.z=-.09;
  const car=lote(radio);
  car.caixa(0,0,0,.121,.202,.078,0x111a1e);
  car.caixa(0,.004,.039,.098,.178,.012,0xbb532a);
  car.cilindro(.04,.185,0,.008,.188,0x1c2527);
  car.cilindro(.04,.106,0,.014,.051,0x252423);
  car.cilindro(-.029,.109,0,.015,.026,0xe58742);
  for(let i=0;i<6;i++)car.caixa(0,-.07+i*.016,.045,.077,.009,.006,0x091210);
  car.fim();
  const led=plano(radio,0,.049,.047,.084,.044,null,{color:0x3b472d});
  const halo=plano(radio,0,.047,.057,.55,.55,mapa(128,128,g=>{
    const grad=g.createRadialGradient(64,64,1,64,64,62);
    grad.addColorStop(0,"#c0fff6");grad.addColorStop(.18,"#46ffed80");grad.addColorStop(1,"#2bcddd00");
    g.fillStyle=grad;g.fillRect(0,0,128,128);
  }),{transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  led.name="Luz da chamada";
  const contato=new T.Vector3();
  let inicio=-Infinity,anterior=false;
  return {led,encerrar(){encerrado=true;},animar(t,desde,flash,fixo,tempoResposta){
    const v=T.MathUtils.smoothstep(desde,0,2.1);
    personagem.visible=desde>=0;
    personagem.position.set(-1.16+.24*v,0,-7.55+2.17*v);
    personagem.rotation.y=.085+.09*Math.sin(t*.69);
    posar(t,v*2.17,Math.sin(v*Math.PI));
    if(tempoResposta===undefined){
      if(flash&&!anterior&&t-inicio>2.2)inicio=t;
      anterior=flash;
    }
    const u=tempoResposta??(t-inicio);
    const reagir=T.MathUtils.smoothstep(u,.1,.6)*(1-T.MathUtils.smoothstep(u,1.38,2.26));
    if(rig&&reagir>0){
      rig.bones.cabeca.rotation.x+=.42*reagir;
      rig.bones.cabeca.rotation.y+=.235*reagir;
      rig.bones.peito.rotation.x+=.054*reagir;
      // A mão alcança a lateral da caixa sem cobrir o LED.
      radio.localToWorld(contato.set(.114,-.049,.048));
      rig.segurar("esquerda",contato,reagir);
    }
    // A tela segue acesa entre as respostas, com os três picos no ritmo dos bipes.
    const emEspera=u>=0&&u<3.53;
    led.material.color.set(flash||fixo?0xbafff6:emEspera?0x58dace:0x70613b);
    halo.visible=flash||fixo||emEspera;
    halo.material.opacity=flash?.96:fixo?.36:.17;
  }};
}

function texturaVapor(){
  return mapa(1024,768,(g,w,h)=>{
    let i=971;
    const rand=()=>((i=i*48271%2147483647)/2147483647);
    const lin=g.createLinearGradient(0,0,w,h);
    lin.addColorStop(0,"#859b9c");lin.addColorStop(.52,"#567075");lin.addColorStop(1,"#384c58");
    g.fillStyle=lin;g.fillRect(0,0,w,h);
    for(let j=0;j<1700;j++){
      const x=rand()*w,y=rand()*h,r=rand()**4*3.5+.6;
      g.fillStyle="#132d392b";g.beginPath();g.arc(x,y,r,0,7);g.fill();
      g.fillStyle="#d2f2f87a";g.fillRect(x-r*.5,y+r*.4,r,1);
      if(j%35===0)g.fillRect(x,y,1,-rand()*96);
    }
  });
}

export function armarVidro(raiz){
  reflexoDoCorredor(raiz);
  const homem=perseguidor(raiz);
  const cx=-.85,cz=-4.45;
  const gaveta=grupo(raiz,cx,0,cz),caixa=lote(gaveta);
  caixa.caixa(0,.462,-.31,1.79,.934,.638,0x304247);
  caixa.caixa(0,2.29,-.31,1.79,.2,.638,0x34494d);
  for(const s of [-1,1]){
    caixa.caixa(s*.861,1.57,-.392,.075,1.34,.816,0x405054);
    caixa.caixa(s*.88,1.19,-.779,.048,2.38,.056,0x304247);
    caixa.caixa(s*.81,1.56,-.009,.038,1.29,.04,0x887c62);
  }
  for(const y of [.944,2.185])caixa.caixa(0,y,.006,1.68,.049,.035,0x8b7350);
  caixa.caixa(0,.877,.036,1.53,.384,.118,0x17262b);
  caixa.caixa(0,.87,.106,1.418,.31,.022,0x34464b);
  for(const s of [-1,1]){
    caixa.caixa(s*.348,.862,.139,.651,.231,.065,0x131c1e);
    caixa.caixa(s*.413,.354,.018,.776,.566,.03,0x273638);
    for(let j=0;j<7;j++)caixa.caixa(s*.41,.215+j*.04,.036,.56,.016,.018,0x131e21);
  }
  caixa.fim({metalness:.25});
  plano(gaveta,0,2.292,.013,1.56,.156,mapa(1024,104,(g,w,h)=>{
    fundo(g,w,h,"#1a2c32","#14242a");
    texto(g,"RÁDIO     /     POSTO DE SERVIÇO",512,53,46,"#f6e1bc");
  }));
  const vidro=plano(gaveta,0,1.565,.007,1.614,1.235,mapa(1024,768,(g,w,h)=>{
    const lin=g.createLinearGradient(0,0,w,h);
    for(const [p,c] of [[0,"#2e637e72"],[.22,"#a9e8ee48"],[.25,"#42697828"],[.61,"#42697813"],[.85,"#a0d5e44c"],[1,"#437c8e6a"]])lin.addColorStop(p,c);
    g.fillStyle=lin;g.fillRect(0,0,w,h);
    // A umidade que escorre nas bordas fica no vidro mesmo depois da passada.
    let semente=379;
    const acaso=()=>((semente=semente*48271%2147483647)/2147483647);
    for(let i=0;i<246;i++){
      const x=(i%2?w:0)+(i%2?-1:1)*(acaso()**2*306+5);
      const y=acaso()*h,r=acaso()**3*3.2+.55;
      if(i%12===0){
        const trilha=g.createLinearGradient(x,y-95,x,y);
        trilha.addColorStop(0,"#daf2f500");trilha.addColorStop(1,"#daf2f546");
        g.fillStyle=trilha;g.fillRect(x,y-95,1.6,95);
      }
      g.fillStyle="#0e202652";g.beginPath();g.ellipse(x,y,r,r*1.34,0,0,7);g.fill();
      g.fillStyle="#e2f5ff9c";g.fillRect(x-.64*r,y+.38*r,1.28*r,1.2);
    }
    g.fillStyle="#cfeaff17";
    g.transform(1,0,-.33,1,0,0);g.fillRect(296,0,56,h);g.fillRect(372,0,9,h);
    g.fillRect(1023,0,63,h);
  }),{transparent:true,depthWrite:false});
  vidro.renderOrder=2;
  // Etiqueta de aferição no lado de fora do vidro. O padrão gravado aqui
  // corresponde aos dois toques curtos e ao toque longo do receptor.
  const selo=plano(gaveta,-.582,1.304,.024,.334,.167,mapa(640,320,(g,w,h)=>{
    fundo(g,w,h,"#e5d4a1","#bc975c",5000);
    g.fillStyle="#213438";g.fillRect(12,12,w-24,87);
    texto(g,"TESTE DE RETORNO",320,57,46,"#ffe8b5","center","bold",578);
    texto(g,"02",117,182,115,"#213438","center","bold",168);
    for(const [x,tam] of [[231,56],[322,56],[414,157]]){
      g.fillStyle="#7c3527";g.fillRect(x,162,tam,37);
    }
    texto(g,"SUPERVISÃO",320,266,46,"#213438","center","bold",527);
    g.strokeStyle="#72522b";g.lineWidth=4;g.strokeRect(5,5,w-10,h-10);
    for(let i=0;i<20;i++){g.fillStyle="#69553773";g.fillRect((79*i)%622,313-i%6,i+1,8);}
  }));
  selo.rotation.z=.034;
  selo.name="Etiqueta · teste de retorno";
  const vapor=plano(gaveta,0,1.565,.009,1.616,1.236,texturaVapor(),{transparent:true,depthWrite:false,opacity:.84});
  vapor.renderOrder=3;
  const imagens=[
    ["01    MANUTENÇÃO","02    SUPERVISÃO"],
    ["RAFAEL","MAURO"]
  ].map((row,k)=>row.map((s,i)=>mapa(640,200,(g,w,h)=>{
    fundo(g,w,h,k?"#efe8c8":"#334449",k?"#c0b389":"#17252d");
    const cor=k?"#23343a":"#ffdda1";
    texto(g,s,320,80,64,cor,"center","bold",585);
    texto(g,k?(i?"SUPERVISÃO":"MANUTENÇÃO"):"TESTAR CANAL",320,149,36,cor);
  })));
  const teclas=imagens[0].map((m,i)=>plano(gaveta,i?.348:-.348,.862,.173,.627,.199,m));
  const visor=plano(gaveta,0,1.019,.179,1.335,.088,mapa(1024,72,()=>{}));
  let ultima="";
  function painel(modo,legenda){
    if(ultima===legenda)return;
    ultima=legenda;
    const c=visor.material.map.image,g=c.getContext("2d");
    g.fillStyle="#0b191e";g.fillRect(0,0,1024,72);
    texto(g,legenda,512,38,46,modo?"#a9fff0":"#fbd593","center","bold",985);
    visor.material.map.needsUpdate=true;
    teclas.forEach((m,i)=>m.material.map=imagens[modo?1:0][i]);
  }
  const mancha=mapa(512,384,g=>g.scale(.5,.5));
  mancha.minFilter=T.LinearFilter;
  mancha.generateMipmaps=false;
  const gotas=vapor.material.map;
  vapor.material.map=mancha;
  let risco=-1;
  const lampada=new T.Vector3();
  function animar(t,tempo,abertura,flash,fixo,cabeca,ponto,tempoResposta){
    homem.animar(t,tempo,flash,fixo,tempoResposta);
    const u=2*Math.floor(30*T.MathUtils.smoothstep(abertura,0,.83));
    if(risco!==u){
      risco=u;
      const g=mancha.image.getContext("2d");
      g.drawImage(gotas.image,0,0);
      if(u>0){
        g.save();g.globalCompositeOperation="destination-out";
        g.lineCap="round";g.lineJoin="round";
        g.beginPath();g.moveTo(161,130);
        for(let j=0;j<=u;j++)g.lineTo(504-345*Math.cos(j*Math.PI/20),130+j*8.15+5*Math.sin(j*.67));
        // Desbaste irregular. A condensação afina gradualmente nas bordas
        // da mão sem aplicar filtro ou refazer a textura no restante da fase.
        for(const [largura,alpha] of [[284,.13],[265,.16],[256,.16],[241,.32],[232,.18],[211,.56],[192,.82]]){
          g.globalAlpha=alpha;g.lineWidth=largura;g.stroke();
        }
        g.restore();
      }
      mancha.needsUpdate=true;
    }
    homem.led.getWorldPosition(lampada);
    const f=(cz+.017-cabeca.z)/(lampada.z-cabeca.z);
    ponto.lerpVectors(cabeca,lampada,T.MathUtils.clamp(f,0,1));
  }
  return {painel,animar,selo,descartar(){
    homem.encerrar();gotas.dispose();
    for(const row of imagens)for(const m of row)m.dispose();
  }};
}
