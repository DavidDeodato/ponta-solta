import * as T from "../../demo/assets/three.module.min.js";

const atores = ["Rafael", "Barista do balcão", "Cliente lendo", "Cliente à mesa", "Fantasma do Téo"];
const escuro = new T.Color("#100d18");
const trecho = `
  vec3 posRel = entradaMundo - entradaOrigem;
  vec3 celula = floor(posRel * 2.7);
  vec3 localCelula = fract(posRel * 2.7);
  float triangulo = step(1.,localCelula.x+localCelula.y+localCelula.z*.32);
  float faceta = fract(dot(celula,vec3(.323,.711,.419))+triangulo*.47);
  float distanciaEntrada = length(posRel*vec3(1.,.71,1.)) + .29 * faceta;
  float abertura = entradaRaio - distanciaEntrada;
  if(abertura < 0.) discard;
  #include <fog_fragment>
  float tecer = smoothstep(.00,.71,abertura);
  vec3 linha = mix(vec3(.34,.23,.42),vec3(.91,.76,.49),faceta);
  gl_FragColor.rgb = mix(linha*.58,gl_FragColor.rgb,tecer);
  gl_FragColor.rgb += vec3(.11,.09,.05)*(1.-smoothstep(.015,.085,abertura));
`;

const formacao = `
  vec3 posRel = entradaMundo - entradaOrigem;
  vec3 cel = floor(entradaMundo * 8.);
  vec3 dentro = fract(entradaMundo * 8.);
  float facet = fract(dot(cel,vec3(.323,.711,.419))+step(1.,dentro.y+dentro.x+dentro.z*.4)*.43);
  float abaixo = entradaRaio - entradaAtraso - posRel.y - .125*facet;
  if(abaixo < 0.) discard;
  #include <fog_fragment>
  vec3 seda = mix(vec3(.32,.22,.44),vec3(.76,.62,.88),facet);
  seda += vec3(.17,.12,.17)*(1.-smoothstep(.018,.095,abaixo));
  gl_FragColor.rgb=mix(seda,gl_FragColor.rgb,smoothstep(.18,.68,abaixo));
`;

function arcoDoPiso() {
  // A linha começa no selo e abre três frentes curvas em direção ao olhar.
  // A última entra na borda inferior do campo visual com a cabeça nivelada.
  const xyz=[],cores=[];
  function ponto(raio,angulo,brilho){
    xyz.push(raio*Math.sin(angulo),.016,-raio*Math.cos(angulo));
    cores.push(.88*brilho,.65*brilho,.47*brilho);
  }
  for(const [r,meia] of [[.82,.24],[1.75,.32],[3.36,.41]]){
    for(let i=0;i<56;i++){
      const a=(i/28-1)*meia,b=((i+1)/28-1)*meia;
      const v=.78-.52*Math.abs(i/28-1);
      ponto(r,a,v);ponto(r,b,v);
    }
  }
  for(const angulo of [-.095,.095]){
    for(let i=0;i<38;i++){
      const r=.10+i*.083;
      ponto(r,angulo*r/3.3,.38);ponto(r+.055,angulo*(r+.055)/3.3,.30);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
  g.setAttribute("color",new T.Float32BufferAttribute(cores,3));
  return new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,toneMapped:false}));
}

function palavra() {
  const papel = document.createElement("canvas");
  papel.width=1024; papel.height=160;
  const ctx=papel.getContext("2d");
  ctx.font="500 60px Georgia, serif";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.shadowColor="#100c18";ctx.shadowBlur=9;ctx.fillStyle="#f5e9d8";
  ctx.fillText("Recriando memória",512,80);
  const tex=new T.CanvasTexture(papel);tex.colorSpace=T.SRGBColorSpace;
  const placa=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,depthTest:false,toneMapped:false}));
  placa.scale.set(1.13,.177,1);placa.renderOrder=125;
  return placa;
}

export function criarEntrada({scene,ignorar=()=>false,campanha=false}) {
  const palco=new T.Group(), placa=palavra(), arco=arcoDoPiso();
  const ponto=new T.Mesh(new T.IcosahedronGeometry(.025,0),new T.MeshBasicMaterial({color:0xffdc9c,toneMapped:false}));
  const selo=new T.Mesh(new T.RingGeometry(.064,.069,12),new T.MeshBasicMaterial({color:0xd5b984,side:T.DoubleSide,transparent:true,depthWrite:false}));
  selo.rotation.x=-Math.PI/2;
  palco.name="Ponto de recriação e legenda";palco.userData.imuneOnda=true;
  palco.add(placa,ponto,selo,arco);scene.add(palco);palco.visible=false;
  const origem={value:new T.Vector3()},raio={value:-10},raioAtor={value:-10};
  const originais=new Map(), partes=new Set(), basicos=Array.from({length:atores.length+1},()=>new Map());
  const direcao=new T.Vector3(),alvo=new T.Vector3();
  const reduced=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const dissolver=campanha && reduced;
  const duracao=reduced?1.8:4.75;
  let ativo=false,tempo=0,progresso=0,fundo=null,nevoa=null,renderAnterior;

  function material(original,ator,obj) {
    const cache=basicos[+ator];
    if (!original.isShaderMaterial && cache.has(original)) return cache.get(original);
    const copia=original.clone();
    if(original.isShaderMaterial){
      // Materiais personalizados podem escrever qualquer saída. Revelá-los pela
      // origem física evita depender de chunks ausentes ou encobrir a cena.
      copia.visible=false;partes.add({copia,original,obj,ator});
      return copia;
    }
    const anterior=original.onBeforeCompile,chave=original.customProgramCacheKey();
    copia.onBeforeCompile=function(shader,renderer){
      anterior.call(this,shader,renderer);
      shader.uniforms.entradaOrigem=origem;shader.uniforms.entradaRaio=ator?raioAtor:raio;
      if(dissolver){
        shader.fragmentShader="uniform float entradaRaio;\n"+shader.fragmentShader.replace("#include <fog_fragment>",
          "#include <fog_fragment>\n gl_FragColor.rgb=mix(vec3(.063,.051,.094),gl_FragColor.rgb,entradaRaio);");
        return;
      }
      if(ator)shader.uniforms.entradaAtraso={value:(ator-1)*.15};
      const mundo=original.isSpriteMaterial ? "modelMatrix[3].xyz" : "(modelMatrix * entradaLocal).xyz";
      const local=original.isSpriteMaterial ? "" : `vec4 entradaLocal=vec4(transformed,1.);
        #ifdef USE_BATCHING
        entradaLocal=batchingMatrix*entradaLocal;
        #endif
        #ifdef USE_INSTANCING
        entradaLocal=instanceMatrix*entradaLocal;
        #endif
      `;
      shader.vertexShader="varying vec3 entradaMundo;\n"+shader.vertexShader.replace("#include <fog_vertex>",
        "#include <fog_vertex>\n"+local+"\nentradaMundo="+mundo+";");
      shader.fragmentShader="varying vec3 entradaMundo; uniform vec3 entradaOrigem; uniform float entradaRaio; uniform float entradaAtraso;\n"+
        shader.fragmentShader.replace("#include <fog_fragment>",ator?formacao:trecho);
    };
    copia.customProgramCacheKey=()=>chave+(dissolver?"/recriar-suave-":"/recriar-cafe-v2-")+Number(!!ator);
    cache.set(original,copia);return copia;
  }
  function registro(obj) {
    if(!obj.material)return;
    const prev=originais.get(obj);
    if(prev?.copia===obj.material)return;
    for(let p=obj;p;p=p.parent)if(p===palco || ignorar(p))return;
    let ator=0;
    for(let p=obj;p;p=p.parent){
      const indice=atores.indexOf(p.name);
      if(indice>=0){ator=indice+1;break;}
      if(p.isSkinnedMesh)ator=1;
    }
    const original=obj.material;
    const copia=Array.isArray(original)?original.map(m=>material(m,ator,obj)):material(original,ator,obj);
    originais.set(obj,{original,copia});obj.material=copia;
  }
  function antesDoQuadro(...args){
    renderAnterior.apply(scene,args);
    scene.traverse(registro);
  }
  const acessorios = ["Fita do tempo","Caderno do Téo","Lupa do fragmento","Rever onda","Rever entrada"];
  const restaurarAcessorios = [];
  function iniciar(pes,frente,altura){
    if(ativo)finalizar();
    tempo=progresso=0;ativo=true;
    if(!campanha)for(const nome of acessorios){
      const objeto=scene.getObjectByName(nome);
      if(objeto?.visible){restaurarAcessorios.push(objeto);objeto.visible=false}
    }
    renderAnterior=scene.onBeforeRender;scene.onBeforeRender=antesDoQuadro;
    fundo=scene.background;nevoa=scene.fog?.color;
    scene.background=escuro.clone();if(nevoa)scene.fog.color=escuro.clone();
    direcao.copy(frente);direcao.y=0;if(direcao.lengthSq()<.001)direcao.set(0,0,-1);direcao.normalize();
    origem.value.copy(pes);
    ponto.position.copy(pes);ponto.position.y+=.038;
    selo.position.copy(ponto.position);selo.position.y=pes.y+.011;
    arco.position.copy(pes);arco.rotation.y=Math.atan2(-direcao.x,-direcao.z);
    placa.position.copy(pes).addScaledVector(direcao,1.62);placa.position.y=altura-.06;
    palco.visible=true;scene.traverse(registro);atualizar(0);return true;
  }
  function finalizar(){
    ativo=palco.visible=false;progresso=1;
    for(const objeto of restaurarAcessorios)objeto.visible=true;
    restaurarAcessorios.length=0;
    for(const [obj,{original,copia}] of originais)if(obj.material===copia)obj.material=original;
    if(scene.onBeforeRender===antesDoQuadro)scene.onBeforeRender=renderAnterior;
    for(const cache of basicos){for(const m of cache.values())m.dispose();cache.clear();}
    for(const {copia} of partes)copia.dispose();
    originais.clear();partes.clear();
    scene.background=fundo;if(nevoa)scene.fog.color=nevoa;
  }
  function atualizar(dt) {
    if(!ativo)return;
    tempo+=Math.max(0,dt);progresso=Math.min(1,tempo/duracao);
    if(progresso>=1){finalizar();return;}
    const t=T.MathUtils.smoothstep(progresso,.18,.73);
    raio.value=t===0?-2:.08+13*t+160*Math.pow(t,9);
    // Cerca de 1,15 s do pé ao rosto de um adulto em pé, mais a formação
    // dos tecidos atrás da borda. Cada corpo entra em um instante distinto.
    raioAtor.value=(tempo-2.78)*1.55;
    if(dissolver){
      raio.value=T.MathUtils.smoothstep(progresso,.26,.86);
      raioAtor.value=T.MathUtils.smoothstep(progresso,.42,.94);
    } else if(reduced){raio.value=progresso>.52?200:-2;raioAtor.value=progresso>.74?200:-2;}
    for(const {copia,original,obj,ator} of partes){
      if(dissolver){copia.visible=original.visible && (ator?raioAtor:raio).value>.72;continue}
      obj.getWorldPosition(alvo);copia.visible=original.visible && (ator
        ? alvo.y-origem.value.y+(ator-1)*.15<raioAtor.value : alvo.distanceTo(origem.value)<raio.value);
    }
    const ceu=T.MathUtils.smoothstep(progresso,.55,.86);
    if(fundo?.isColor)scene.background.copy(escuro).lerp(fundo,ceu);
    if(nevoa)scene.fog.color.copy(escuro).lerp(nevoa,ceu);
    const op=1-T.MathUtils.smoothstep(progresso,.43,.70);
    placa.material.opacity=op;selo.material.opacity=.8*op;
    arco.material.opacity=.62*op;arco.visible=op>.01;
    arco.scale.setScalar(reduced?1:.89+.11*T.MathUtils.smoothstep(progresso,0,.25));
    ponto.visible=selo.visible=op>.01;placa.visible=op>.01;
    ponto.scale.setScalar(reduced?1:.72+.24*Math.sin(progresso*13));
    selo.scale.setScalar(reduced?1:1+.34*progresso);
  }
  function encerrar(){
    if(ativo)finalizar();
    palco.removeFromParent();
    placa.material.map.dispose();
    for(const objeto of palco.children){
      // O Sprite do Three compartilha geometria com as outras legendas.
      if(!objeto.isSprite)objeto.geometry.dispose();
      objeto.material.dispose();
    }
    palco.clear();
  }
  return {iniciar,atualizar,encerrar,get ativo(){return ativo;},get progresso(){return progresso;}};
}
