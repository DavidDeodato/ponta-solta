import * as T from "../../demo/assets/three.module.min.js";
import { criarPega } from "./pega-xr.js";

const cobre=0xc7936e, caixa=0x504357, sombra=0x282233;
const metragem=new T.BoxGeometry(1,1,1);
const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.79});
function corpo(grupo,pecas){
  const positions=[],normals=[],cores=[],c=new T.Color();
  const p=metragem.attributes.position,n=metragem.attributes.normal;
  for(const [cor,[x,y,z],[w,h,d]] of pecas){
    c.setHex(cor);
    for(let i=0;i<metragem.index.count;i++){
      const k=metragem.index.getX(i);
      positions.push(x+p.getX(k)*w,y+p.getY(k)*h,z+p.getZ(k)*d);
      normals.push(n.getX(k),n.getY(k),n.getZ(k));
      cores.push(c.r,c.g,c.b);
    }
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geom.setAttribute("normal",new T.Float32BufferAttribute(normals,3));
  geom.setAttribute("color",new T.Float32BufferAttribute(cores,3));
  grupo.add(new T.Mesh(geom,material));
}

function carenagemDoLeitor(){
  const positions=[],cores=[],cor=new T.Color();
  // O perfil é visto de frente. Os chanfros mantêm o contorno da mesma peça em volta do vão.
  const perfil=(raio,baixo,alto,chanfro,z)=>[
    [-raio+chanfro,baixo,z],[raio-chanfro,baixo,z],[raio,baixo+chanfro,z],[raio,alto-chanfro,z],
    [raio-chanfro,alto,z],[-raio+chanfro,alto,z],[-raio,alto-chanfro,z],[-raio,baixo+chanfro,z],
  ];
  function face(a,b,c,tinta){
    cor.setHex(tinta);
    positions.push(...a,...b,...c);
    for(let i=0;i<3;i++)cores.push(cor.r,cor.g,cor.b);
  }
  function unir(frente,fundo,tintas){
    for(let i=0;i<frente.length;i++){
      const j=(i+1)%frente.length;
      const tinta=Array.isArray(tintas)?tintas[i]:tintas;
      face(frente[i],fundo[i],frente[j],tinta);
      face(frente[j],fundo[i],fundo[j],tinta);
    }
  }
  const frente=perfil(.120,.007,.108,.013,.148);
  const ombro=perfil(.131,-.010,.123,.019,.122);
  const traseira=perfil(.115,-.014,.116,.016,-.059);
  const tampa=perfil(.103,-.010,.104,.014,-.072);
  const friso=perfil(.102,.028,.095,.009,.148);
  const entrada=perfil(.097,.033,.089,.006,.148);
  // Largura interna de 186 mm. A moldura abre para fora, sem invadir o curso do cartucho.
  const abertura=perfil(.093,.035,.084,.005,.118);
  const fundo=perfil(.093,.035,.084,.005,-.048);
  unir(frente,ombro,[0x30293c,0x534052,0x60495a,0x775667,0x876776,0x775667,0x60495a,0x534052]);
  unir(ombro,traseira,[0x312739,0x3f3449,0x51435a,0x70556a,0x6e576e,0x70556a,0x51435a,0x3f3449]);
  unir(traseira,tampa,0x43374d);
  for(let i=1;i<tampa.length-1;i++)face(tampa[0],tampa[i+1],tampa[i],0x3a2e44);
  unir(friso,frente,[0x433347,0x473749,0x6a505c,0x775a65,0x624959,0x775a65,0x6a505c,0x473749]);
  unir(entrada,friso,cobre);
  unir(abertura,entrada,[0x77605c,0x705651,0x54444c,0x55424d,0x624c57,0x55424d,0x54444c,0x705651]);
  unir(fundo,abertura,[0x4b4148,0x483845,0x392e41,0x392d3d,0x322838,0x392d3d,0x392e41,0x483845]);
  for(let i=1;i<fundo.length-1;i++)face(fundo[0],fundo[i],fundo[i+1],0x271e2c);
  for(const x of [-.085,.085])for(const z of [-.038,.107]){
    const translado=pontos=>pontos.map(([px,y,pz])=>[px+x,y,pz+z]);
    const ponta=translado(perfil(.019,-.032,-.008,.004,.018));
    const meio=translado(perfil(.022,-.036,-.005,.006,.012));
    const verso=translado(perfil(.022,-.036,-.005,.006,-.018));
    unir(ponta,meio,0x463747);
    unir(meio,verso,0x352b3d);
    for(let i=1;i<ponta.length-1;i++){
      face(ponta[0],ponta[i],ponta[i+1],0x443649);
      face(verso[0],verso[i+1],verso[i],0x392d3f);
    }
  }
  const geometria=new T.BufferGeometry();
  geometria.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geometria.setAttribute("color",new T.Float32BufferAttribute(cores,3));
  geometria.computeVertexNormals();
  const carcaca=new T.Mesh(geometria,material);
  carcaca.name="Carenagem do leitor";
  return carcaca;
}

function detalhesDoLeitor(leitor){
  corpo(leitor,[
    // Trilhos sob o cartucho. O topo fica na face inferior da peça encaixada.
    ...[-.037,.037].map(x=>[cobre,[x,.0392,.077],[.007,.0084,.110]]),
    [0x251e2b,[0,.100,.148],[.084,.012,.002]],
    // Aletas no alto, afastadas da entrada.
    ...[-.070,.070].flatMap(x=>[0,1,2,3].map(i=>[
      0x413446,[x,.120-i*.0001,.049-i*.021],[.045,.002,.008],
    ])),
  ]);
  const marca=document.createElement("canvas");
  marca.width=512;marca.height=192;
  const g=marca.getContext("2d");
  g.beginPath();g.roundRect(0,0,512,192,22);g.fillStyle="#3a3042";g.fill();
  g.strokeStyle="#bd947e";g.lineWidth=4;g.beginPath();g.roundRect(6,6,500,180,18);g.stroke();
  g.fillStyle="#eac4a0";g.font="700 51px system-ui";g.fillText("LEITOR",150,88);
  g.font="600 22px system-ui";g.fillStyle="#cab4b0";g.fillText("SANTA LUZIA  /  01",150,133);
  g.fillStyle="#d9a280";
  g.beginPath();g.moveTo(52,123);g.lineTo(84,73);g.lineTo(116,123);g.lineTo(94,123);
  g.lineTo(84,102);g.lineTo(74,123);g.closePath();g.fill();
  const mapa=new T.CanvasTexture(marca);mapa.colorSpace=T.SRGBColorSpace;mapa.anisotropy=4;
  const placa=new T.Mesh(new T.PlaneGeometry(.105,.041),new T.MeshBasicMaterial({map:mapa,transparent:true}));
  placa.rotation.set(-Math.PI/2-.038,0,0);placa.position.set(0,.121,.035);
  leitor.add(placa);
}
// Os dois ombros inclinados ficam acima da mão e fora do curso da peça.
// A forma do sinal também muda, para que a leitura não dependa da cor.
function montarGuias(leitor){
  const c=document.createElement("canvas");c.width=128;c.height=160;
  const g=c.getContext("2d"),mapa=new T.CanvasTexture(c);
  mapa.colorSpace=T.SRGBColorSpace;
  const vertices=[],uv=[],indices=[];
  for(const x of [-.091,.091]){
    const i=vertices.length/3;
    for(const [dx,y,z,u,v] of [[-.026,.101,.158,0,0],[.026,.101,.158,1,0],
        [.026,.152,.108,1,1],[-.026,.152,.108,0,1]]){
      vertices.push(x+dx,y,z);uv.push(u,v);
    }
    indices.push(i,i+1,i+2,i,i+2,i+3);
    // Faces laterais e fundo do suporte. O chanfro acompanha a carenagem.
    for(const dx of [-.026,.026]){
      const j=vertices.length/3;
      vertices.push(x+dx,.101,.158,x+dx,.152,.108,x+dx,.152,.093,x+dx,.108,.093);
      uv.push(.01,.01,.01,.01,.01,.01,.01,.01);
      indices.push(j,j+1,j+2,j,j+2,j+3);
    }
    indices.push(i+5,i+9,i+10,i+5,i+10,i+6,i+6,i+10,i+11,i+6,i+11,i+7);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  const guias=new T.Mesh(geo,new T.MeshBasicMaterial({map:mapa,side:T.DoubleSide}));
  guias.name="Guias laterais do leitor";leitor.add(guias);
  const luz=new T.Mesh(new T.BoxGeometry(.074,.007,.003),new T.MeshBasicMaterial());
  luz.position.set(0,.100,.150);leitor.add(luz);
  function trilha(...pontos){
    g.beginPath();g.moveTo(pontos[0],pontos[1]);
    for(let i=2;i<pontos.length;i+=2)g.lineTo(pontos[i],pontos[i+1]);
    g.stroke();
  }
  let anterior;
  function acender(sinal){
    if(anterior===sinal)return;
    anterior=sinal;
    const erro=sinal==="etiqueta"||sinal==="seta"||sinal==="recuar",pronto=sinal==="soltar"||sinal==="lendo"||sinal==="lido";
    const cor=erro?"#ff8466":pronto?"#89ffca":sinal==="repouso"?"#c69b78":"#ffdc91";
    luz.material.color.set(cor);
    g.fillStyle="#503d4a";g.fillRect(0,0,128,160);
    g.fillStyle=pronto?cor:"#251d2b";g.strokeStyle=cor;g.lineWidth=6;
    g.beginPath();g.roundRect(7,8,114,144,22);g.fill();g.stroke();
    g.lineWidth=16;g.lineCap="round";g.lineJoin="round";
    if(pronto){
      g.strokeStyle="#143a33";
      if(sinal==="lido")trilha(34,79,94,79);
      else trilha(29,82,53,109,100,52);
    }else if(sinal==="recuar"){
      trilha(31,44,64,78,97,44);
      trilha(31,87,64,121,97,87);
    }else if(erro){
      g.lineWidth=13;
      g.beginPath();g.arc(64,79,35,-.18*Math.PI,1.42*Math.PI);g.stroke();
      trilha(37,29,60,44,42,65);
    }else{
      trilha(31,76,64,42,97,76);
      trilha(31,119,64,85,97,119);
    }
    mapa.needsUpdate=true;
  }
  acender("repouso");
  return acender;
}

function etiqueta(grupo,pessoal,galeria=false){
  const c=document.createElement("canvas");c.width=352;c.height=272;
  const g=c.getContext("2d");
  const tinta=galeria?"#54341e":pessoal?"#153f39":"#393143";
  g.fillStyle=tinta;g.beginPath();g.roundRect(0,0,352,272,18);g.fill();
  g.fillStyle=galeria?"#ffcf69":pessoal?"#a9edc9":"#f9d5a5";
  g.beginPath();g.moveTo(176,12);g.lineTo(250,83);g.lineTo(199,83);
  g.lineTo(199,113);g.lineTo(153,113);g.lineTo(153,83);g.lineTo(102,83);g.fill();
  g.textAlign="center";g.textBaseline="middle";g.fillStyle="#fff4db";
  if(pessoal){
    g.font="700 34px system-ui";g.fillText("TÉO",57,61,80);g.fillText(galeria?"02":"01",295,61);
  }
  g.font="800 70px system-ui";g.fillText(galeria?"GALERIA":pessoal?"CAFÉ":"TESTE",176,158,324);
  g.font="700 41px system-ui";g.fillText(pessoal?"DA ESTAÇÃO":"CORREDOR",176,227,320);
  const mapa=new T.CanvasTexture(c);mapa.colorSpace=T.SRGBColorSpace;mapa.anisotropy=4;
  const placa=new T.Mesh(new T.PlaneGeometry(.093,.072),new T.MeshBasicMaterial({map:mapa,transparent:true}));
  placa.rotation.x=-Math.PI/2;placa.position.set(0,.0136,.002);
  grupo.add(placa);
}
export function criarCartuchoDeTeste(){
  const teste=new T.Group();
  corpo(teste,[
    [0x77727c,[0,0,0],[.11,.019,.114]],
    [0xb3a8ac,[0,.011,.001],[.105,.004,.108]],
    [cobre,[0,.014,-.047],[.099,.004,.015]],
    [sombra,[0,.004,.058],[.063,.018,.008]]
  ]);
  etiqueta(teste,false);
  return teste;
}

// A ala e o retorno das memórias usam as mesmas peças e o mesmo referencial.
export function criarMonitorClinico(scene){
  const monitor=new T.Mesh(new T.BoxGeometry(.89,.42,.042),new T.MeshStandardMaterial({color:0x564359,roughness:.82}));
  monitor.position.set(-7.35,1.45,-5.41);scene.add(monitor);
  // A régua avança a partir do aro inferior do monitor, acima da carenagem do leitor.
  const regua=new T.Mesh(new T.BoxGeometry(.84,.106,.151),new T.MeshStandardMaterial({color:0x4c4154,roughness:.78}));
  regua.position.set(-7.35,1.265,-5.339);scene.add(regua);
  const suporteTela=new T.Mesh(new T.CylinderGeometry(.028,.045,.40,14),new T.MeshStandardMaterial({color:0x6d5d70,roughness:.76}));
  suporteTela.position.set(-7.35,1.175,-5.53);scene.add(suporteTela);
  return monitor;
}

export function criarCartuchoMemoria(numero=1){
  const pessoal=new T.Group(),galeria=numero===2;
  corpo(pessoal,[
    [galeria?0x84552b:0x285857,[0,0,0],[.11,.019,.114]],
    [galeria?0xffcf69:0x9fdac1,[0,.011,.001],[.105,.004,.108]],
    [0xe1a878,[0,.014,-.047],[.099,.004,.015]],
    [0x282b36,[0,.004,.058],[.063,.018,.008]]
  ]);
  etiqueta(pessoal,true,galeria);
  return pessoal;
}

export function criarLeitorFisico(scene){
  const leitor=new T.Group();
  leitor.name="Leitor de cartucho";
  leitor.position.set(-7.32,1.01,-5.39);
  scene.add(leitor);
  leitor.add(carenagemDoLeitor());
  detalhesDoLeitor(leitor);
  const sinalizar=montarGuias(leitor);

  const bandeja=new T.Group();bandeja.position.set(-7.62,.992,-5.25);scene.add(bandeja);
  corpo(bandeja,[
    [caixa,[0,-.015,0],[.156,.01,.154]],
    ...[-.074,.074].map(x=>[cobre,[x,-.008,0],[.009,.015,.154]])
  ]);
  return {leitor,sinalizar,bandeja};
}

export function montarLeitor(scene,canvas,aoLer,aoRetirar){
  const {leitor,sinalizar,bandeja}=criarLeitorFisico(scene);
  const objeto=new T.Group();
  objeto.name="Cartucho de calibração";
  objeto.userData.action="cartucho";
  scene.add(objeto);
  const teste=criarCartuchoDeTeste(),pessoal=criarCartuchoMemoria();
  objeto.add(teste,pessoal);pessoal.visible=false;
  const alvo=new T.Mesh(new T.BoxGeometry(.12,.041,.125),new T.MeshBasicMaterial({visible:false}));
  objeto.add(alvo);
  const repouso=bandeja.position.clone(), orientacao=new T.Quaternion();
  const encaixe={position:new T.Vector3(-7.32,1.063,-5.275),quaternion:orientacao};
  const zona=new T.Vector3(-7.32,1.064,-5.235);
  const mira=new T.Mesh(new T.BoxGeometry(.158,.086,.16),new T.MeshBasicMaterial({visible:false}));
  mira.position.set(0,.051,.129);
  mira.name="Entrada do leitor";
  leitor.userData.action="entrada-leitor";
  leitor.add(mira);
  objeto.visible=leitor.visible=bandeja.visible=false;
  let ligado=false, carregado=false, sinalAtual=null,tipo="corredor",ejecao=null,emissao=null;
  const retornoTeste=new T.Vector3(-7.07,.992,-5.25);
  canvas.dataset.cartuchoTipo=tipo;
  const normal=new T.Vector3();
  const tamanho=new T.Vector3(.055,.014,.059);
  function raioY(q){
    normal.set(0,1,0).applyQuaternion(inverso.copy(q).invert());
    return Math.abs(normal.x)*tamanho.x+Math.abs(normal.y)*tamanho.y+Math.abs(normal.z)*tamanho.z;
  }
  const inverso=new T.Quaternion();
  function orientou(q){return Math.abs(q.dot(orientacao))>.954}
  const acima=new T.Vector3(0,1,0);
  let recuar=false;
  function sinalDoEncaixe(){
    if(carregado)return "lido";
    if(apoio.acoplando)return "lendo";
    if(apoio.estado!=="mao")return "repouso";
    if(recuar)return "recuar";
    const distancia=objeto.position.distanceToSquared(zona);
    if(distancia>.18**2)return "aproximar";
    if(!orientou(objeto.quaternion)){
      normal.copy(acima).applyQuaternion(objeto.quaternion);
      return normal.y<.78?"etiqueta":"seta";
    }
    return montar(objeto.position,objeto.quaternion)?"soltar":"inserir";
  }
  function montar(p,q){
    return !recuar && p.distanceToSquared(zona)<.055**2 && orientou(q) ? encaixe : null;
  }
  function limitar(pos,q){
    recuar=false;
    if(pos.x< -7.94 || pos.x> -6.85 || pos.z< -5.82 || pos.z> -5.11)return;
    pos.y=Math.max(pos.y,.974+raioY(q)+.001);
    const noLeitor=Math.abs(pos.x-encaixe.position.x)<.15 && pos.y<1.134;
    if(noLeitor){
      // O fundo limita o avanço. A mão pode encostar sem atravessar a carenagem
      // e perder o alinhamento por ter empurrado um pouco além da entrada.
      const naFenda=orientou(q) && Math.abs(pos.x-zona.x)<.055 && Math.abs(pos.y-zona.y)<.055;
      // Permitir um pequeno avanço, mas nunca confirmar uma soltura com a
      // mão mais de um cartucho além da entrada. Recuar restaura o encaixe.
      recuar=naFenda && pos.z<zona.z-.11;
      pos.z=Math.max(pos.z,naFenda?zona.z:-5.18);
    }
  }
  function criarApoio(){return criarPega(objeto,{
    repouso,orientacao,alcance:.125,montar,limitar,
    offset(lado,out){out.set(lado==="left"?.047:-.047,.012,-.027)},
    mudou(estado){
      if(estado!=="mao")recuar=false;
      canvas.dataset.cartucho=estado;
      if(estado==="encaixado" && !carregado){carregado=true;aoLer()}
      if((estado==="mao" || estado==="exame")&&carregado){carregado=false;aoRetirar()}
    }
  })}
  let apoio=criarApoio();
  function ejetarTeste(tempo){
    ligado=false;
    scene.attach(teste);
    ejecao={desde:tempo,de:teste.position.clone()};
    objeto.visible=false;carregado=false;sinalAtual=null;
    sinalizar("repouso");
    delete canvas.dataset.sinalLeitor;
    canvas.dataset.cartuchoAlinhado="nao";
  }
  function liberarCafe(tempo){
    tipo="cafe";canvas.dataset.cartuchoTipo=tipo;
    objeto.name="Cartucho pessoal · Café da Estação";
    pessoal.visible=true;
    apoio=criarApoio();
    objeto.visible=true;
    emissao=tempo;ligado=false;
  }
  function revelar(){objeto.visible=leitor.visible=bandeja.visible=true}
  function mostrar(){revelar();ligado=true}
  function atualizar(tempo,camera){
    if(ejecao){
      const k=T.MathUtils.smoothstep(tempo-ejecao.desde,0,.64);
      teste.position.lerpVectors(ejecao.de,retornoTeste,k);
      teste.position.z+=Math.sin(k*Math.PI)*.075;
      teste.position.y+=Math.sin(k*Math.PI)*.012;
      if(k===1)ejecao=null;
    }
    if(emissao!==null){
      const k=T.MathUtils.smoothstep(tempo-emissao,0,.36);
      objeto.position.z=repouso.z-.13*(1-k);
      if(k===1){emissao=null;ligado=true}
    }
    if(!ligado)return;
    apoio.atualizar(tempo,camera,.255);
    const sinal=sinalDoEncaixe();
    if(sinal===sinalAtual)return;
    sinalAtual=sinal;
    sinalizar(sinal);
    canvas.dataset.sinalLeitor=sinal;
    canvas.dataset.cartuchoAlinhado=sinal==="soltar"?"sim":"nao";
  }
  return {
    alvo,mira,objeto,revelar,mostrar,atualizar,ejetarTeste,liberarCafe,
    prepararCafeNaBancada(){
      scene.attach(teste);
      teste.position.copy(retornoTeste);
      liberarCafe(null);
      mostrar();
    },
    pegar(...args){return ligado && apoio.pegar(...args)},seguir(...args){return apoio.seguir(...args)},devolver(...args){return apoio.devolver(...args)},
    cancelar(tempo){apoio.devolver(tempo,null)},
    // A etiqueta fica no topo (+Y). No PC o primeiro giro é em X para
    // apresentar a seta ao jogador, preservando o arraste livre depois.
    examinar(tempo){return ligado && apoio.examinar(tempo,0,1.38)},girar(...args){apoio.girar(...args)},
    inserirPC(tempo,camera){
      if(apoio.estado==="exame"&&this.alcancePC(camera))apoio.devolver(tempo,encaixe);
    },
    alcancePC(camera){
      camera.getWorldPosition(normal);
      return normal.distanceToSquared(zona)<1.55**2;
    },
    get sinal(){return sinalAtual},
    get disponivel(){return ligado},
    get nivel(){return apoio.estado},
    get dono(){return apoio.dono}
  };
}
