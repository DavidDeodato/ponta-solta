import * as THREE from "../../demo/assets/three.module.min.js";

// O papel e as plaquetas são superfícies da cena, inclusive nos dois olhos do XR.
export function impresso(pai,nome,w,h,largura,altura,desenhar,ordem=0) {
  const c=document.createElement("canvas");
  c.width=largura; c.height=altura;
  desenhar(c.getContext("2d"),largura,altura);
  const mapa=new THREE.CanvasTexture(c);
  mapa.colorSpace=THREE.SRGBColorSpace;
  mapa.anisotropy=4;
  const material=new THREE.MeshBasicMaterial({
    map:mapa, transparent:true, toneMapped:false, depthWrite:false, depthTest:!ordem
  });
  const folha=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);
  folha.name=nome;
  folha.renderOrder=ordem||1;
  pai.add(folha);
  return folha;
}

function texto(g,s,x,y,fonte,cor,alinhamento="left") {
  g.fillStyle=cor;
  g.font=fonte;
  g.textAlign=alinhamento; g.textBaseline="middle";
  g.fillText(s,x,y);
}

function retangulo(g,x,y,w,h,r,cor) {
  g.fillStyle=cor;
  g.beginPath(); g.roundRect(x,y,w,h,r); g.fill();
}

export function etiqueta(pai,s,largura,apontar=true) {
  return impresso(pai,s,largura,.133,Math.round(1280*largura),170,(g,w)=>{
    retangulo(g,0,0,w,132,24,"#321e32");
    retangulo(g,5,5,w-10,122,20,"#ffc16e");
    retangulo(g,10,10,w-20,112,16,"#392239");
    texto(g,s,w/2,70,"bold 62px Arial","#fff0ce","center");
    if(!apontar) return;
    g.fillStyle="#ffc16e";
    g.beginPath(); g.moveTo(w/2-42,129); g.lineTo(w/2,169); g.lineTo(w/2+42,129); g.fill();
  });
}

function assinar(g) {
  g.save();
  g.translate(180,708); g.rotate(-.065);
  g.strokeStyle="#194079";
  g.lineCap=g.lineJoin="round"; g.lineWidth=8;
  // Rubrica corrida no campo do supervisor. O nome também está impresso por extenso.
  g.stroke(new Path2D(
    "M-12 17 C23 -10 48 -91 61 -83 Q67 -78 37 14 C71 -18 104 -97 110 -82 "+
    "L83 10 C118 -39 185 -105 179 -81 Q166 -21 133 27 "+
    "M200 -24 C163 -36 150 22 170 12 L210 -22 C187 27 209 18 234 -17 "+
    "C219 14 224 24 260 -15 C243 26 266 9 296 -27 Q293 -10 278 16 "+
    "C310 -17 311 -15 328 -7 C303 41 370 7 347 -14 C336 -26 325 1 372 -13 "+
    "M16 48 Q170 21 412 22 L260 33"
  ));
  g.restore();
}

function ordemServico(g,w,h) {
  const azul="#20454b", vermelho="#a43326", preto="#232234";
  const fundo=g.createLinearGradient(0,0,w,h);
  fundo.addColorStop(0,"#fffbdf"); fundo.addColorStop(.7,"#f4eacb"); fundo.addColorStop(1,"#f2ddb4");
  g.fillStyle=fundo; g.fillRect(0,0,w,h);
  // Furos do arquivo, vinco e dobra de canto da via de papel.
  for(const y of [170,422,674]) {
    g.beginPath(); g.arc(30,y,13,0,Math.PI*2); g.fillStyle="#a3754c"; g.fill();
    g.beginPath(); g.arc(30,y-4,12,0,Math.PI*2); g.fillStyle="#64482f"; g.fill();
  }
  g.fillStyle=azul; g.fillRect(59,36,w-110,88);
  texto(g,"ESTAÇÃO   /   MANUTENÇÃO",90,82,"bold 40px Arial","#fff9db");
  texto(g,"VIA ASSINADA",w-79,82,"bold 39px Arial","#ffdc92","right");
  texto(g,"Ordem de serviço",77,205,"bold 95px Georgia",preto);
  texto(g,"Portão de carga",81,305,"bold 71px Arial",azul);
  g.fillStyle="#9c9175"; g.fillRect(70,365,w-131,3);
  texto(g,"REPARO",82,426,"bold 44px Arial",azul);
  texto(g,"Pendente",390,426,"bold 64px Arial",vermelho);
  g.fillStyle="#bfb59a"; g.fillRect(70,484,w-131,2);
  texto(g,"DECISÃO",82,542,"bold 44px Arial",azul);
  texto(g,"Reabertura autorizada",390,542,"bold 64px Arial",preto);
  g.fillStyle="#9c9175"; g.fillRect(70,602,w-131,3);
  assinar(g);
  g.fillStyle=azul; g.fillRect(80,764,585,3);
  texto(g,"Mauro  ·  Supervisor",85,816,"bold 53px Arial",preto);
  g.save(); g.translate(947,736); g.rotate(-.12);
  g.strokeStyle=vermelho; g.lineWidth=8; g.strokeRect(-191,-53,382,106);
  texto(g,"LIBERADO",0,3,"bold 61px Arial",vermelho,"center");
  g.restore();
  const vinco=g.createLinearGradient(630,0,675,0);
  vinco.addColorStop(0,"#75452a00"); vinco.addColorStop(.45,"#75452a1c");
  vinco.addColorStop(.51,"#ffffff5a"); vinco.addColorStop(1,"#ffffff00");
  g.fillStyle=vinco; g.fillRect(630,0,45,h);
  g.fillStyle="#d4b888"; g.beginPath();
  g.moveTo(w-59,h); g.lineTo(w-54,h-58); g.lineTo(w,h-53); g.fill();
  g.clearRect(0,h-4,w,4);
}

export function criarVia(scene,camera,renderer) {
  const raiz=new THREE.Group();
  raiz.name="Via retirada do envelope";
  scene.add(raiz);
  const capa=impresso(raiz,"Pasta de manutenção",.395,.29,1024,744,(g,w,h)=>{
    retangulo(g,0,0,w,h,15,"#99532c"); retangulo(g,0,0,w,h-12,12,"#d5934d");
    retangulo(g,0,30,w,13,0,"#f5b55c"); retangulo(g,0,h-52,w,7,0,"#ac6531");
  },101);
  capa.position.set(.001,.067,-.003);
  capa.rotation.z=.046;
  const folha=impresso(raiz,"Ordem de serviço · Portão de carga",.369,.264,1258,900,ordemServico,102);
  folha.position.y=.074;
  const legenda=impresso(raiz,"Anotação de Téo",.414,.074,1242,222,(g,w,h)=>{
    retangulo(g,0,0,w,h,22,"#281c30f7");
    texto(g,"É a via que faltava na maleta.",w/2,66,"bold 65px Arial","#ffe5b0","center");
    texto(g,"Mauro liberou o portão antes do conserto.",w/2,153,"bold 55px Arial","#fff6ee","center");
  },103);
  legenda.position.y=-.107;
  const seguir=impresso(raiz,"Seguir pelo corredor",.313,.063,939,189,(g,w,h)=>{
    retangulo(g,0,0,w,h,34,"#321f33");
    retangulo(g,6,6,w-12,h-20,28,"#ffb75e");
    texto(g,"Seguir pelo corredor",w*.445,92,"bold 70px Arial","#302034","center");
    g.strokeStyle="#302034"; g.lineWidth=14; g.lineJoin=g.lineCap="round";
    g.stroke(new Path2D("M805 88 H879 M847 54 L881 88 L847 122"));
  },104);
  seguir.position.set(0,-.19,.005);
  const local=new THREE.Vector3(), v=new THREE.Vector3(), raio=new THREE.Raycaster();
  const ambiente=[scene.getObjectByName("Galeria da Estação"),scene.getObjectByName("Sincronizador da prensa")].filter(Boolean);
  let tempo=0, fora=0, pronta=false;
  function botaoLivre(cabeca) {
    // A ponta do indicador deve passar na frente da placa. Se o jogador girou
    // para a parede, preservar a leitura onde houver geometria entre os olhos e o botão.
    for(const x of [-.15,0,.15]) {
      seguir.localToWorld(v.set(x,0,0)).sub(cabeca);
      raio.far=v.length()+.015;
      raio.set(cabeca,v.normalize());
      if(raio.intersectObjects(ambiente,true).length) return false;
    }
    return true;
  }
  function posicionar(cabeca,rumo) {
    const xr=renderer.xr.isPresenting;
    const distancia=xr ? .47 : .45;
    const altura=distancia*2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
    const escala=xr ? 1 : Math.min(1.7,altura*.809/.457,altura*camera.aspect*.9/.414);
    raiz.position.copy(cabeca).addScaledVector(rumo,distancia);
    raiz.lookAt(cabeca);
    raiz.scale.setScalar(escala);
    seguir.material.depthTest=xr&&botaoLivre(cabeca);
    fora=0;
  }
  function atualizar(dt,cabeca,rumo) {
    // No visor, o papel repousa no espaço. Recuperá-lo só após sair do alcance ou virar o corpo.
    v.subVectors(raiz.position,cabeca);
    const distancia=v.length();
    if(distancia<.31||distancia>.64||v.normalize().dot(rumo)<.86) fora+=dt;
    else fora=0;
    const recolocada=tempo===0||fora>.45;
    if(recolocada||!renderer.xr.isPresenting) posicionar(cabeca,rumo);
    tempo+=dt;
    // Se a placa regressar por cima da mão, exigir outro gesto.
    pronta=tempo>=.75&&!recolocada;
    const s=THREE.MathUtils.smoothstep(tempo,0,.35);
    folha.position.y=.074-.043*(1-s);
    folha.rotation.z=-.064*(1-s);
    capa.material.opacity=s;
    folha.material.opacity=s;
    legenda.material.opacity=THREE.MathUtils.smoothstep(tempo,.24,.53);
    seguir.visible=tempo>=.6;
    seguir.material.opacity=THREE.MathUtils.smoothstep(tempo,.6,.75);
    raiz.updateMatrixWorld(true);
  }
  function toca(p) {
    if(!p) return false;
    seguir.worldToLocal(local.copy(p));
    return Math.abs(local.x)<.163&&Math.abs(local.y)<.041&&Math.abs(local.z)<.05;
  }
  return {
    atualizar,toca,
    get pronta(){return pronta;},
    clica:raio=>pronta&&raio.intersectObject(seguir,false).length>0
  };
}
