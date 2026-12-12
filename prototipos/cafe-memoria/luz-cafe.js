import * as T from "../../demo/assets/three.module.min.js";

// A luz do piso, o verniz e as cúpulas são pintados uma vez. Não há câmera
// de reflexão, shadow map ou fonte pontual por mesa no render estéreo.
const mapas = new Map();
function mapa(id,w,h,pintar){
  if(mapas.has(id))return mapas.get(id);
  const tela=document.createElement("canvas");
  tela.width=w;tela.height=h;
  const c=tela.getContext("2d");
  let seed=5829;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  pintar(c,rnd);
  const t=new T.CanvasTexture(tela);
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  mapas.set(id,t);
  return t;
}
function faixa(c,x0,y0,x1,y1,cores){
  const f=c.createLinearGradient(x0,y0,x1,y1);
  for(const [t,cor] of cores)f.addColorStop(t,cor);
  return f;
}
function mancha(c,x,y,w,h,cor,angulo=0){
  c.save();c.translate(x,y);c.rotate(angulo);c.scale(w,h);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,cor);g.addColorStop(1,cor.slice(0,7)+"00");
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function recorte(c,pontos,tinta){
  c.fillStyle=tinta;c.beginPath();
  for(const [x,y] of pontos)c.lineTo(x,y);
  c.closePath();c.fill();
}

export const PENDENTES=[-3.73,.28,3.65];

export function vidroDoCafe(){
  // A camada de garoa está na rua. No vidro há apenas água acumulada e
  // luz rasante junto ao caixilho, com o centro livre para o vulto.
  const gotas=mapa("sereno",1024,512,(c,rnd)=>{
    c.fillStyle=faixa(c,0,0,0,512,[[0,"#f7cca030"],[.34,"#dad3f00e"],[.76,"#cfbdec12"],[1,"#e4cfed35"]]);
    c.fillRect(0,0,1024,512);
    for(let i=0;i<490;i++){
      const x=rnd()*1024, y=rnd()*512;
      if(x>388 && x<626 && y>219)continue;
      const r=.38+Math.pow(rnd(),3)*1.9;
      if(r>2.17){
        const h=10+rnd()*67;
        c.fillStyle=faixa(c,0,y-h,0,y,[[0,"#f2ddff00"],[1,"#e9d9f839"]]);
        c.fillRect(x-r*.28,y-h,r*.6,h);
      }
      c.fillStyle="#37214b40";c.beginPath();c.ellipse(x,y,r,r*1.36,.08,0,2*Math.PI);c.fill();
      c.fillStyle="#ffeed684";c.beginPath();c.ellipse(x-r*.18,y+r*.54,r*.63,r*.47,.2,0,2*Math.PI);c.fill();
    }
  });
  return new T.MeshBasicMaterial({map:gotas,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
}

export function arandelas(p,z1,{block,drum}){
  const opala=new T.MeshBasicMaterial({color:"#ffda99"});
  const map=mapa("reflexo-arandela",128,192,c=>{
    mancha(c,64,98,63,94,"#ff916545");
    mancha(c,64,97,45,66,"#ffa95762");
    mancha(c,64,100,28,42,"#ffc06795");
  });
  const halo=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  for(const x of [-4.58,2.87]){
    const y=2.58;
    const reflexo=new T.Mesh(new T.PlaneGeometry(1.30,2.41),halo);
    reflexo.rotation.y=Math.PI;reflexo.position.set(x,y,z1-.018);reflexo.raycast=()=>{};
    p.add(reflexo);
    block(p,"#352136",x,y,z1-.034,.13,.43,.047);
    block(p,"#6e4542",x,y-.134,z1-.106,.063,.04,.17);
    drum(p,opala,x,y,z1-.159,.076,.30);
    for(const s of [-1,1]){
      drum(p,"#49263b",x,y+.16*s,z1-.159,.093,.026);
      drum(p,"#be7352",x,y+.14*s,z1-.159,.081,.009);
      drum(p,"#4a2a3b",x+.065*s,y,z1-.206,.006,.305);
    }
  }
}

function mosaico(c,rnd){
  const tamanho=256;
  const padrao=document.createElement("canvas");
  padrao.width=padrao.height=tamanho;
  const p=padrao.getContext("2d");
  p.fillStyle="#896072";p.fillRect(0,0,256,256);
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
    const escuro=(i+j)%2===0;
    p.save();p.translate(i*128,j*128);
    p.fillStyle=escuro?"#846377":"#b98b81";p.fillRect(.75,.75,126.5,126.5);
    p.fillStyle=escuro?"#76586e":"#b7877e";
    if(escuro){
      recorte(p,[[64,1],[127,64],[64,127],[1,64]],"#7c5d73");
      recorte(p,[[64,49],[79,64],[64,79],[49,64]],"#b68980");
    }else{
      for(const [a,b] of [[1,1],[1,127],[127,1],[127,127]])
        recorte(p,[[a,b],[a+(a===1?13:-13),b],[a,b+(b===1?13:-13)]],"#946c7c");
    }
    p.fillStyle="#ffe6af33";p.fillRect(1,1,125,1);p.fillRect(1,1,1,125);
    p.restore();
  }
  for(let i=0;i<3300;i++){
    p.fillStyle=i%2?"#45293c24":"#ffe1ad20";
    p.fillRect(rnd()*256,rnd()*256,.3+rnd()*1.8,.3+rnd()*1.1);
  }
  const desenho=c.createPattern(padrao,"repeat");
  desenho.setTransform(new DOMMatrix().scale(1/160));
  c.fillStyle=desenho;c.fillRect(-7,-5,14,12);
}

function pintarPiso(c,rnd,sala,mesas,cadeiras){
  const {x0,x1,z0,z1}=sala;
  c.scale(c.canvas.width/(x1-x0),c.canvas.height/(z1-z0));
  c.translate(-x0,-z0);
  mosaico(c,rnd);
  c.fillStyle=faixa(c,0,z0,0,z1,[
    [0,"#26152f8f"],[.21,"#37172c12"],[.47,"#44334c47"],[.64,"#36253f94"],[.78,"#30213bb4"],[1,"#44355172"]]);
  c.fillRect(x0,z0,x1-x0,z1-z0);
  // As travessas da janela interrompem a luz oblíqua que vem da rua.
  for(const x of [-5.81,-3.84,-1.86]){
    recorte(c,[[x,-3.56],[x+1.82,-3.56],[x+4.76,1.3],[x+2.9,1.3]],
      faixa(c,0,-3.55,0,1.3,[[0,"#edb5b012"],[.55,"#ffd09b40"],[1,"#ffc39400"]]));
  }
  for(const x of [-3.18,-1.42,.45]){
    recorte(c,[[x,6.46],[x+1.67,6.46],[x+.26,2.68],[x-1.35,2.68]],
      faixa(c,0,6.46,0,2.68,[[0,"#cfb7f356"],[1,"#867fb100"]]));
  }
  for(const x of PENDENTES){
    mancha(c,x,-1.63,2.52,2.62,x<-.5?"#ffc7856c":"#ffc37b82");
    mancha(c,x+.10,-1.03,1.4,1.51,"#ffbd7940");
  }
  mancha(c,1.45,-2.6,2.2,.91,"#ffb26e78");
  mancha(c,4.2,6.3,1.2,2.75,"#b794d678");
  for(const x of [x0,x1]){
    const d=x===x0 ? .72 : -.72;
    c.fillStyle=faixa(c,x,0,x+d,0,[[0,"#1a0f29b0"],[1,"#1a0f2900"]]);
    c.fillRect(x,z0,d,z1-z0);
  }
  // A sombra da cadeira que se desloca fica presa ao móvel, fora da textura.
  for(const [x,z] of mesas){
    mancha(c,x+.28,z+.28,1.12,.74,"#2a122bb0",.67);
    mancha(c,x,z,.69,.60,"#240f25cf");
    mancha(c,x,z,.44,.39,"#1d0e25fa");
    c.fillStyle="#2a143335";c.beginPath();c.ellipse(x+.27,z+.26,.7,.56,.68,0,Math.PI*2);c.fill();
  }
  for(const [x,z,a=0] of cadeiras){
    mancha(c,x+.08,z+.10,.79,.6,"#29132cb3",.65);
    c.save();c.translate(x,z);c.rotate(-a);
    for(const i of [-1,1])for(const j of [-1,1])mancha(c,.30*i,.28*j,.115,.096,"#200e29e8");
    c.restore();
  }
  for(const [x,z,w] of [[2.34,-2.87,4.55],[-3.20,-3.59,4.5]]){
    mancha(c,x,z,w*.74,.77,"#210f2d9a");
    c.fillStyle=faixa(c,0,z,0,z+.25,[[0,"#200d24ab"],[1,"#200d2400"]]);
    c.fillRect(x-w/2,z,w,.25);
  }
}

export function pisoDoCafe(p,sala,mesas,cadeiras){
  const {x0,x1,z0,z1}=sala;
  const textura=mapa("ladrilhos",1536,1408,(c,rnd)=>pintarPiso(c,rnd,sala,mesas,cadeiras));
  const piso=new T.Mesh(new T.PlaneGeometry(x1-x0,z1-z0),new T.MeshBasicMaterial({map:textura}));
  piso.rotation.x=-Math.PI/2;
  piso.position.set((x0+x1)/2,-.003,(z0+z1)/2);
  p.add(piso);
}

export function sombraDaCadeira(p){
  const map=mapa("sombra",128,128,c=>mancha(c,64,64,64,64,"#24112be5"));
  const sombra=new T.Mesh(new T.PlaneGeometry(1.42,1.18),
    new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  sombra.rotation.x=-Math.PI/2;sombra.position.y=.001;
  sombra.raycast=()=>{};p.add(sombra);
}

const tampoGeo=new T.CircleGeometry(.61,40);
const acabamentos=new WeakMap();
export function verniz(p){
  const textura=mapa("verniz",512,512,(c,rnd)=>{
    c.fillStyle=faixa(c,0,30,410,500,[[0,"#783240"],[.34,"#ac4845"],[.74,"#922f3c"],[1,"#641d35"]]);
    c.fillRect(0,0,512,512);
    mancha(c,227,112,222,205,"#ff9b5940");
    // Reflexos quebrados na goma-laca. A posição fica no tampo quando o jogador gira.
    for(const [x,w,cor] of [[68,40,"#ffc895"],[133,27,"#ffab62"],[179,10,"#ffa558"],[357,21,"#c9aedf"],[441,44,"#d699c4"]]){
      mancha(c,x,89,w*1.6,232,cor+"64");
      for(let i=0;i<280;i++){
        const y=rnd()*355;
        c.fillStyle=cor;c.globalAlpha=rnd()*.48*(1-y/355);
        c.fillRect(x+(rnd()-.69)*w,y,.5+rnd()*w*.43,.3+rnd()*3);
      }
      c.globalAlpha=1;
    }
    for(let i=0;i<5200;i++){
      c.fillStyle=i%2?"#ffce9b12":"#56263a1c";
      c.fillRect(rnd()*512,rnd()*512,.3+rnd()*5,.25+rnd());
    }
    for(const [r,a,b,cor,w] of [[252,0,7,"#632036",5],[248,.84,5.7,"#ff9b60a3",2],[244,3.8,5.72,"#ffdc9699",1]]){
      c.beginPath();c.arc(256,256,r,a,b);c.strokeStyle=cor;c.lineWidth=w;c.stroke();
    }
  });
  if(!acabamentos.has(p.parent))acabamentos.set(p.parent,new T.MeshBasicMaterial({map:textura}));
  const acabamento=acabamentos.get(p.parent);
  const tampo=new T.Mesh(tampoGeo,acabamento);
  tampo.rotation.x=-Math.PI/2;tampo.position.y=.879;p.add(tampo);
}

// Uma malha translúcida para os contatos dos pires, guardanapos e folhados.
// Os pontos são do salão. Levantar um objeto não carrega a sombra nem
// aumenta a caixa de colisão. O vapor também se apaga se o café sair.
export function cafePassado(scene,mesas){
  const vertices=[],cores=[],coordenadas=[],indices=[],objetos=[];
  const movel=!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const sombra=new T.Color("#2d1023"),vapor=new T.Color("#ffe3bb");
  function ponto(x,y,z,cor,alpha,id,t=-1){
    vertices.push(x,y,z);cores.push(cor.r,cor.g,cor.b,alpha);
    coordenadas.push(id,t);
  }
  for(const {xicara,menu} of mesas){
    for(const item of [xicara,menu]){
      const inicio=item.getWorldPosition(new T.Vector3());
      const id=objetos.length;
      objetos.push({item,inicio});
      const x=inicio.x,z=inicio.z,centro=vertices.length/3;
      ponto(x,.880,z,sombra,.72,id);
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8;
        ponto(x+.021+.156*Math.cos(a),.880,z+.013+.119*Math.sin(a),sombra,0,id);
        indices.push(centro,centro+1+i,centro+1+(i+1)%16);
      }
      if(item!==xicara || !movel)continue;
      for(let j=0;j<2;j++){
        for(let i=0;i<=12;i++){
          const t=i/12,n=vertices.length/3;
          const largura=(.002+.008*t)*(j ? .63 : 1);
          const eixo=x+.008*Math.sin(7*t+id+j*2);
          for(const s of [-1,0,1]){
            ponto(eixo+largura*s,.945+t*(j ? .145 : .206),z+.004*j+s*largura*.44,
              vapor,s ? 0 : .34*Math.sqrt(1-t),id,t);
          }
          if(i<12)for(const v of [n,n+1])indices.push(v,v+3,v+1,v+1,v+3,v+4);
        }
      }
    }
  }
  // Três áreas de contato por folhado, alinhadas com as duas pontas e o miolo.
  // O mesmo lote dos pires dispensa uma sombra e uma chamada por peça.
  scene.traverse(item=>{
    if(item.userData.pegavel?.material!=="pao")return;
    const inicio=item.getWorldPosition(new T.Vector3()),id=objetos.length;
    objetos.push({item,inicio});
    const local=new T.Vector3();
    for(const lado of [-1,0,1]){
      const x=lado*.108,z=lado ? .024:-.020,n=vertices.length/3;
      const rx=lado ? .070:.167,rz=lado ? .074:.080;
      for(let j=-1;j<10;j++){
        const a=j*Math.PI/5;
        local.set(x+(j<0?0:rx*Math.cos(a)),.001,z+(j<0?0:rz*Math.sin(a)));
        local.applyMatrix4(item.matrixWorld);
        ponto(local.x,local.y,local.z,sombra,j<0?(lado ? .69:.88):0,id);
        if(j>=0)indices.push(n,n+1+j,n+1+(j+1)%10);
      }
    }
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute("color",new T.Float32BufferAttribute(cores,4));
  geo.setAttribute("uv",new T.Float32BufferAttribute(coordenadas,2));
  geo.setIndex(indices);
  const mat=new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,vertexColors:true,side:T.DoubleSide,forceSinglePass:true,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  });
  const tempo={value:0},presenca={value:new Float32Array(objetos.length)};
  mat.onBeforeCompile=shader=>{
    shader.uniforms.segundosCafe=tempo;
    shader.uniforms.apoiado=presenca;
    shader.vertexShader="uniform float segundosCafe; uniform float apoiado["+objetos.length+"];\n"+
      shader.vertexShader.replace("#include <begin_vertex>",`
        #include <begin_vertex>
        if (uv.y >= 0.0) {
          float curva = sin(uv.y * 8.0 - segundosCafe * 2.0 + uv.x);
          transformed.x += uv.y * (.021 * curva + .016);
          transformed.z += uv.y * .011 * cos(uv.y * 4.0 - segundosCafe + uv.x);
        }
        if (apoiado[int(uv.x)] < .5) transformed=vec3(0.);
      `);
  };
  mat.customProgramCacheKey=()=>"cafe-passado-"+objetos.length;
  const m=new T.Mesh(geo,mat),pos=new T.Vector3();
  m.name="Sombras de contato e vapor";
  m.raycast=()=>{};
  m.onBeforeRender=()=>{
    tempo.value=performance.now()*.001%(2*Math.PI);
    for(let i=0;i<objetos.length;i++){
      const {item,inicio}=objetos[i];
      pos.setFromMatrixPosition(item.matrixWorld);
      presenca.value[i]=item.visible && pos.distanceToSquared(inicio)<.000225 ? 1 : 0;
    }
  };
  scene.add(m);
}

export function pendentes(p){
  const luz=mapa("opala",128,128,c=>{
    c.fillStyle="#ffa954";c.fillRect(0,0,128,128);
    mancha(c,64,64,64,64,"#ffe6a1ff");
    mancha(c,64,64,38,38,"#fff4c9d0");
  });
  const aro=mapa("halo",128,128,c=>{
    for(const [raio,alpha] of [[64,"1c"],[40,"31"],[26,"41"]])mancha(c,64,64,raio,raio,"#ff9b48"+alpha);
  });
  const opala=new T.MeshBasicMaterial({map:luz});
  const halo=new T.SpriteMaterial({map:aro,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.68});
  const base=new T.CircleGeometry(.348,32);
  const metal=new T.MeshBasicMaterial({color:"#bc734c"});
  const anel=new T.TorusGeometry(.354,.009,4,32);
  for(const x of PENDENTES){
    const l=new T.Mesh(base,opala);
    l.rotation.x=Math.PI/2;l.position.set(x,3.135,-1.63);p.add(l);
    const borda=new T.Mesh(anel,metal);borda.rotation.copy(l.rotation);
    borda.position.set(x,3.143,-1.63);p.add(borda);
    const aura=new T.Sprite(halo);
    aura.name="Luz difusa do pendente";
    aura.position.set(x,3.092,-1.63);aura.scale.set(1.8,1.35,1);
    aura.raycast=()=>{};p.add(aura);
  }
}

// Cor de luz avaliada só na montagem, em coordenadas do salão. As paredes
// têm malha subdividida para a passagem gradual do ameixa ao âmbar.
export function luzNoVertice(cor,x,y,z,normais,indice,cores,azulejo=false){
  const distancia=Math.min((x-PENDENTES[0])**2,(x-PENDENTES[1])**2,(x-PENDENTES[2])**2)+(z+1.63)**2;
  const calor=1/(1+distancia*.68+(y-1.55)**2*.51);
  const balcao=1/(1+(x-2.2)**2*.7+(z+3.1)**2*1.4+(y-2)**2*1.24);
  const encontro=Math.min(x+5.95,6.015-x,z+4.66,6.475-z);
  const base=.68+.28*Math.min(1,Math.max(0,y*1.45))-.24*Math.max(0,y-3.68);
  const frio=Math.max(0,1-Math.max(0,encontro)*.64);
  const luz=(.96+.08*normais[indice+1])*base;
  cores[indice]=cor.r*luz*(.90+.95*calor+.96*balcao-.15*frio);
  cores[indice+1]=cor.g*luz*(.84+.47*calor+.39*balcao-.12*frio);
  cores[indice+2]=cor.b*luz*(1+.09*calor+.09*balcao+.03*frio);
  if(azulejo){
    // A luz vem do salão. Abaixo dos objetos altos, o rejunte ainda recebe
    // o reflexo da vitrine. Avaliação única no carregamento.
    const letreiro=Math.max(0,Math.min(1,(1.76-Math.abs(x-2.26))*3.6));
    const sombra=letreiro*Math.exp(-((y-2.47)**2)*52);
    const prateleira=Math.max(0,Math.min(1,(1.10-Math.abs(x-2.75))*5))*Math.exp(-((y-1.97)**2)*46);
    const entrada=Math.max(0,1-Math.abs(x-1.23)/2.15)*Math.max(0,1-Math.abs(y-2.03)/1.42);
    const canto=Math.min(1,Math.max(0,(x-4.55)*.78));
    const oclusao=1-.43*sombra-.44*prateleira-.22*canto;
    cores[indice]*=oclusao*(1.11+.69*entrada);
    cores[indice+1]*=oclusao*(1.02+.34*entrada);
    cores[indice+2]*=oclusao*(.94+.12*entrada);
  }
}
