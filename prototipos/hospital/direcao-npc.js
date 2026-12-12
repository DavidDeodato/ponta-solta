import * as T from "../../demo/assets/three.module.min.js";
import { pousoCelular } from "./quarto.js";

const suavizar = (a, b, x) => T.MathUtils.smoothstep(x, a, b);
const chegada = new T.CatmullRomCurve3([
  [-.43,-2.20],[.58,-1.82],[1.29,-1.28],[1.38,-.63],[1.36,.05],[1.06,.37]
].map(([x,z])=>new T.Vector3(x,0,z)));
const comprimentoChegada=chegada.getLength();
const ancoraFinal=chegada.points.at(-1);
const frenteAoPaciente=Math.atan2(-ancoraFinal.x,1.4-ancoraFinal.z);

function coresPorPosicao(geometry, atlas) {
  const imagem=document.createElement("canvas");
  imagem.width=atlas.width;
  imagem.height=atlas.height;
  const ctx=imagem.getContext("2d",{willReadFrequently:true});
  ctx.drawImage(atlas,0,0);
  const rgba=ctx.getImageData(0,0,imagem.width,imagem.height).data;
  const {position,uv}=geometry.attributes;
  const agrupados=new Map(), amostras=[];
  for(let i=0;i<position.count;i++){
    const ponto=[position.getX(i),position.getY(i),position.getZ(i)]
      .map(v=>Math.round(v*100000)).join(",");
    let amostra=agrupados.get(ponto);
    if(!amostra){amostra={soma:0,n:0};agrupados.set(ponto,amostra)}
    const x=T.MathUtils.clamp(Math.floor(uv.getX(i)*imagem.width),0,imagem.width-1);
    const y=T.MathUtils.clamp(Math.floor(uv.getY(i)*imagem.height),0,imagem.height-1);
    const pixel=(y*imagem.width+x)*4;
    amostra.soma+=(rgba[pixel]+rgba[pixel+1]+rgba[pixel+2])/3;
    amostra.n++;
    amostras.push(amostra);
  }
  return amostras.map(({soma,n})=>soma/n);
}

// Components below a joint separate the dangling sleeves from the coat, even where their silhouettes overlap.
function partesAbaixo(geometry, corte) {
  const p=geometry.attributes.position, index=geometry.index, parent=new Int32Array(p.count);
  const welded=new Map();
  function root(i) {
    while(parent[i]!==i) {parent[i]=parent[parent[i]]; i=parent[i];}
    return i;
  }
  for(let i=0;i<p.count;i++) {
    parent[i]=i;
    if(p.getY(i)>=corte) continue;
    const key=[p.getX(i),p.getY(i),p.getZ(i)].map(n=>Math.round(n*100000)).join(",");
    if(welded.has(key)) parent[i]=welded.get(key);
    else welded.set(key,i);
  }
  for(let i=0;i<index.count;i+=3) {
    for(let j=0;j<3;j++) {
      const a=index.getX(i+j), b=index.getX(i+(j+1)%3);
      if(p.getY(a)<corte && p.getY(b)<corte) parent[root(a)]=root(b);
    }
  }
  const parts=new Map();
  for(let i=0;i<p.count;i++) {
    if(p.getY(i)>=corte) continue;
    const r=root(i);
    const part=parts.get(r)||{x:0,count:0,minY:Infinity};
    part.x+=p.getX(i);part.count++;part.minY=Math.min(part.minY,p.getY(i));parts.set(r,part);
  }
  return i=>parts.get(root(i));
}

export function prepararCorpo(geometry, material) {
  const bones = [], ids = {}, joints = {}, anchors = {};
  function bone(name, parent, x, y, z) {
    const joint = new T.Bone();
    joint.name = name;
    anchors[name] = new T.Vector3(x, y, z);
    joint.position.copy(anchors[name]);
    if (parent) {
      joint.position.sub(anchors[parent]);
      joints[parent].add(joint);
    }
    ids[name] = bones.length;
    joints[name] = joint;
    bones.push(joint);
  }
  bone("pelve", null, 0, .5, 0);
  bone("torax", "pelve", 0, .58, 0);
  bone("cabeca", "torax", 0, .815, -.008);
  bone("queixo", "cabeca", 0, .871, .038);
  for (const lado of [-1, 1]) {
    bone("barra"+lado,"pelve",lado*.041,.478,-.012);
    bone("coxa"+lado,"pelve", lado*.051,.505,-.006);
    bone("perna"+lado,"coxa"+lado,lado*.055,.262,.005);
    bone("pe"+lado,"perna"+lado,lado*.059,.069,-.012);
    bone("braco"+lado,"torax",lado*.078,.759,0);
    bone("antebraco"+lado,"braco"+lado,lado*.115,.602,.014);
    // O polegar e o centro da palma não são simétricos na malha.
    bone("punho"+lado,"antebraco"+lado,lado<0?-.141:.121,.500,lado<0?.054:.057);
  }
  const pos=geometry.attributes.position;
  const sleeves=partesAbaixo(geometry,.70), lower=partesAbaixo(geometry,.490);
  const claridade=coresPorPosicao(geometry,material.map.image);
  const indexes=new Uint16Array(pos.count*4), weights=new Float32Array(pos.count*4);
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i), ax=Math.abs(x), side=x<0?-1:1;
    const upper=sleeves(i), lowerPart=lower(i);
    const sleeve=upper && Math.abs(upper.x/upper.count)>.085 ? 1 : 0;
    const shoulder=suavizar(.062,.110,ax)*(1-suavizar(.748,.792,y));
    const arm=T.MathUtils.lerp(sleeve,shoulder,suavizar(.655,.70,y));
    const head=suavizar(.805,.847,y);
    const realLeg=lowerPart && lowerPart.minY<.04 ? 1 : 0;
    const skirtWeight=.23+.28*suavizar(.015,.080,ax);
    const abaixoDaCintura=1-suavizar(.440,.548,y);
    const naBarra=suavizar(.300,.336,y)*(1-suavizar(.453,.525,y));
    const centroDoCorpo=(1-arm)*(1-suavizar(.102,.127,ax));
    // Até a cintura o jaleco e as pernas estão em ilhas distintas. As dobras
    // escuras do jaleco não devem entrar junto da calça quando a perna avança.
    const brilho=suavizar(106,146,claridade[i]);
    const tecido=lowerPart?T.MathUtils.lerp(1-realLeg,brilho,suavizar(.474,.490,y)):brilho;
    const barra=naBarra*centroDoCorpo*tecido*.83;
    const camadaInterna=naBarra*centroDoCorpo*(1-tecido);
    const ladoDoJaleco=1-suavizar(.063,.085,z);
    // Folga no lado e nas costas para a calça passar sob a barra durante o passo.
    const ateAAnca=suavizar(.307,.355,y)*(1-suavizar(.517,.574,y));
    const folga=centroDoCorpo*ateAAnca*ladoDoJaleco;
    // Na malha original os painéis estão dobrados por dentro da coxa. A
    // abertura entre as duas abas passa por x = -.014, fora do eixo do corpo.
    const ladoAba=x<-.014?-1:1;
    const aba=lowerPart && lowerPart.minY>.30 && lowerPart.minY<.36;
    const prega=aba?suavizar(.346,.378,y)*(1-suavizar(.454,.490,y))*
      suavizar(-.059,-.018,z)*(1-suavizar(.045,.073,z)):0;
    const largura=.078-.015*suavizar(.022,.067,Math.abs(z));
    const abrirPrega=.88*prega*Math.max(0,largura-ladoAba*x);
    pos.setXYZ(i,
      x+side*folga*suavizar(.028,.065,ax)*T.MathUtils.lerp(-.028,.012,tecido)+ladoAba*abrirPrega,
      y,
      z-folga*(suavizar(.01,.055,-z)*T.MathUtils.lerp(-.011,.014,tecido)
          +.025*(1-tecido)*suavizar(.026,.060,z)));
    const leg=abaixoDaCintura*(1-arm)*T.MathUtils.lerp(realLeg||skirtWeight,skirtWeight,suavizar(.38,.445,y))
      *(1-tecido*naBarra*.92)*(1-camadaInterna*.48);
    const trunk=Math.max(0,1-arm-head-leg-barra);
    const chest=suavizar(.53,.68,y);
    const elbow=1-suavizar(.565,.634,y);
    const hand=1-suavizar(.473,.520,y);
    const knee=1-suavizar(.218,.298,y);
    const foot=1-suavizar(.055,.098,y);
    const chin=(1-suavizar(.865,.880,y))*suavizar(.824,.849,y)*suavizar(.035,.071,z)*(1-suavizar(.035,.068,ax));
    const cross=realLeg ? 0 : .5*(1-suavizar(0,.058,ax));
    const lateralBarra=.5+.5*suavizar(0,.062,ax);
    const all=[
      [ids.pelve,trunk*(1-chest)],[ids.torax,trunk*chest],[ids.cabeca,head*(1-chin)],[ids.queixo,head*chin],
      [ids["barra"+side],barra*lateralBarra],[ids["barra"+(-side)],barra*(1-lateralBarra)],
      [ids["braco"+side],arm*(1-elbow)],[ids["antebraco"+side],arm*elbow*(1-hand)],[ids["punho"+side],arm*elbow*hand],
      [ids["coxa"+side],leg*(1-knee)*(1-cross)],[ids["coxa"+(-side)],leg*(1-knee)*cross],[ids["perna"+side],leg*knee*(1-foot)],[ids["pe"+side],leg*knee*foot]
    ].sort((a,b)=>b[1]-a[1]);
    const sum=all.slice(0,4).reduce((total,pair)=>total+pair[1],0);
    for(let j=0;j<4;j++) {indexes[i*4+j]=all[j][0];weights[i*4+j]=all[j][1]/sum;}
  }
  pos.needsUpdate=true;
  geometry.setAttribute("skinIndex",new T.Uint16BufferAttribute(indexes,4));
  geometry.setAttribute("skinWeight",new T.Float32BufferAttribute(weights,4));
  const mesh=new T.SkinnedMesh(geometry,material);
  mesh.add(bones[0]);
  mesh.bind(new T.Skeleton(bones));
  mesh.frustumCulled=false;
  const mouth=new T.Object3D();
  mouth.position.set(0,-.001,.060);
  joints.queixo.add(mouth);
  const actor=new T.Group();
  actor.add(mesh);
  const ponteis=[[],[]];
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i);
    if(y<.029)ponteis[pos.getX(i)<0?0:1].push(i);
  }
  const solas=ponteis.map(indices=>{
    const ordem=indices.sort((a,b)=>pos.getY(a)-pos.getY(b));
    return ordem.slice(0,36);
  });
  actor.userData.direcao={joints,mouth,pele:mesh,solas};
  return actor;
}

export function criarDirecaoNPC(mesh) {
  const tangenteChegada=new T.Vector3();
  const {joints:j,mouth,pele,solas}=mesh.userData.direcao;
  const centroPe=[new T.Vector3(),new T.Vector3()];
  const verticePe=new T.Vector3(), poseSombra=new T.Object3D();
  let sombraContato;
  if(mesh.parent && typeof document!=="undefined"){
    const arte=document.createElement("canvas");arte.width=arte.height=64;
    const ctx=arte.getContext("2d");
    const degradê=ctx.createRadialGradient(32,32,2,32,32,31);
    degradê.addColorStop(0,"rgba(37,23,42,.39)");
    degradê.addColorStop(.52,"rgba(37,23,42,.22)");
    degradê.addColorStop(1,"rgba(37,23,42,0)");
    ctx.fillStyle=degradê;ctx.fillRect(0,0,64,64);
    const tex=new T.CanvasTexture(arte);tex.colorSpace=T.SRGBColorSpace;
    sombraContato=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
      map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1
    }),2);
    sombraContato.frustumCulled=false;
    mesh.parent.add(sombraContato);
  }
  const peleNaSala=new T.Matrix4();
  function apoiarPasso(){
    mesh.updateMatrixWorld(true);
    // Tanto o piso quanto as sombras pertencem à sala. No retorno das
    // memórias a origem da sala acompanha a calibração de altura do posto.
    if(mesh.parent)peleNaSala.copy(mesh.parent.matrixWorld).invert().multiply(pele.matrixWorld);
    else peleNaSala.copy(pele.matrixWorld);
    const minimos=solas.map((indices,lado)=>{
      const centro=centroPe[lado].set(0,0,0);let menor=Infinity;
      for(const indice of indices){
        pele.getVertexPosition(indice,verticePe).applyMatrix4(peleNaSala);
        menor=Math.min(menor,verticePe.y);centro.add(verticePe);
      }
      if(indices.length)centro.divideScalar(indices.length);
      return menor;
    });
    const solo=Math.min(...minimos);
    if(Number.isFinite(solo)){
      mesh.position.y-=T.MathUtils.clamp(solo-.006,-.087,.087);
      mesh.updateMatrixWorld(true);
    }
    if(!sombraContato)return;
    centroPe.forEach((centro,lado)=>{
      const altura=Math.max(0,minimos[lado]-solo);
      if(!Number.isFinite(altura))return;
      poseSombra.position.set(centro.x,.012,centro.z);
      poseSombra.rotation.set(-Math.PI/2,0,-mesh.rotation.y);
      const escala=1/(1+altura*3);
      poseSombra.scale.set(.22*escala,.30*escala,1);
      poseSombra.updateMatrix();
      sombraContato.setMatrixAt(lado,poseSombra.matrix);
    });
    sombraContato.instanceMatrix.needsUpdate=true;
  }
  const focos={
    paciente:new T.Vector3(0,1.35,1.4),
    telefone:new T.Vector3().copy(pousoCelular),
    sensor:new T.Vector3(.65,1.34,-.05),
    bandeja:new T.Vector3(-7.62,.992,-5.25),
    leitor:new T.Vector3(-7.32,1.06,-5.275)
  };
  let yawOlhar=0,pitchOlhar=0,anterior=0,ultimoFoco='',instanteResposta=-5,gestoTelefone=0,gestoSensor=0,gestoLeitor=0;
  let inclinacaoEscuta=0,inicioIndicacao=0,abaixar=0;
  let giroTorax=0, lerVisor=0, escutarPaciente=0, apresentarResultado=0, inicioLeitura=-10;
  let ladoApresentacao=1;
  let guia=null,forcaPasso=0,ultimoApoio=0;
  let alcance=0;
  const alvoMao=new T.Vector3(), ombro=new T.Vector3(), cotovelo=new T.Vector3();
  const avancar=new T.Vector3(), polo=new T.Vector3(), eixo=new T.Vector3();
  const destinoBraco=new T.Quaternion(), orientacaoPai=new T.Quaternion();
  const bracos={};
  for(const lado of [-1,1]){
    const superior=j["braco"+lado],inferior=j["antebraco"+lado];
    const dobraMao=new T.Vector3(.018*lado,-.158,.021);
    const mao=new T.Object3D();mao.position.copy(dobraMao);inferior.add(mao);
    bracos[lado]={superior,inferior,mao,dobraMao,eixoBraco:inferior.position.clone().normalize(),eixoAntebraco:dobraMao.clone().normalize()};
  }
  // O alvo da maçaneta é o centro do tubo. A mão o pressiona por cima.
  const palma=new T.Object3D(), contatoLocal=new T.Vector3(), eixoPalma=new T.Vector3();
  const aproximacao=new T.Vector3();
  palma.position.set(-.003,-.050,.008);
  j.punho1.add(palma);
  let ladoDoAlcance=1;
  let erroDaMao=Infinity;
  function resolverMao(pressionar){
    if(alcance<=0){erroDaMao=Infinity;return}
    const {superior,inferior,mao,dobraMao,eixoBraco,eixoAntebraco}=bracos[ladoDoAlcance];
    aproximacao.copy(alvoMao);
    if(pressionar){
      // Passa por cima da manivela antes de descer sobre o metal.
      aproximacao.y+=.36*alcance*(1-alcance);
      contatoLocal.copy(palma.position).applyQuaternion(j.punho1.quaternion).add(j.punho1.position);
      eixoPalma.copy(contatoLocal).normalize();
    }
    superior.getWorldPosition(ombro);
    avancar.subVectors(aproximacao,ombro);
    const a=inferior.position.length()*mesh.scale.x;
    const b=(pressionar?contatoLocal:dobraMao).length()*mesh.scale.x;
    const d=T.MathUtils.clamp(avancar.length(),Math.abs(a-b)+.01,a+b-.001);
    avancar.normalize();
    polo.set(Math.cos(mesh.rotation.y)*.42*ladoDoAlcance,-1,-Math.sin(mesh.rotation.y)*.42*ladoDoAlcance);
    polo.addScaledVector(avancar,-polo.dot(avancar)).normalize();
    const along=(a*a+d*d-b*b)/(2*d);
    const lateral=Math.sqrt(Math.max(0,a*a-along*along));
    cotovelo.copy(ombro).addScaledVector(avancar,along).addScaledVector(polo,lateral);
    superior.parent.getWorldQuaternion(orientacaoPai).invert();
    eixo.subVectors(cotovelo,ombro).normalize().applyQuaternion(orientacaoPai);
    destinoBraco.setFromUnitVectors(eixoBraco,eixo);
    superior.quaternion.slerp(destinoBraco,alcance);
    inferior.getWorldPosition(cotovelo);
    superior.getWorldQuaternion(orientacaoPai).invert();
    eixo.subVectors(aproximacao,cotovelo).normalize().applyQuaternion(orientacaoPai);
    destinoBraco.setFromUnitVectors(pressionar?eixoPalma:eixoAntebraco,eixo);
    inferior.quaternion.slerp(destinoBraco,alcance);
    erroDaMao=(pressionar?palma:mao).getWorldPosition(eixo).distanceTo(alvoMao);
  }
  // Durante meio ciclo a sola recua exatamente o que o corpo avança. No
  // retorno, só o pé livre descreve o arco. Os comprimentos vêm do esqueleto.
  const ciclo=.86;
  const canela=j.perna1.position, tornozelo=j.pe1.position;
  const a=Math.hypot(canela.y,canela.z), b=Math.hypot(tornozelo.y,tornozelo.z);
  const anguloCoxa=Math.atan2(canela.z,-canela.y);
  const anguloJoelho=anguloCoxa-Math.atan2(tornozelo.z,-tornozelo.y);
  const lateral=canela.x+tornozelo.x;
  const alvoPe=new T.Vector3(), inversaPelve=new T.Quaternion();
  const giroLivre=new T.Quaternion(), giroApoio=new T.Quaternion();
  const eixoX=new T.Vector3(1,0,0), eixoY=new T.Vector3(0,1,0);
  const escala=mesh.scale.x, passada=ciclo/2, ultima=Math.floor(comprimentoChegada/passada);
  const recuoFinal=.045;
  // Um apoio em cada marca de som da chegada. A planta fica fixa no quarto
  // mesmo enquanto a bacia acompanha a curva. O passo final é mais curto.
  const marcas=Array.from({length:ultima+3},(_,i)=>{
    const k=i-1, lado=k%2===0?1:-1;
    const u=k<0?0:k>=ultima?1:(k+.5)*passada/comprimentoChegada;
    const centro=chegada.getPointAt(u), direcao=chegada.getTangentAt(u);
    const rumo=u===1?frenteAoPaciente:Math.atan2(direcao.x,direcao.z);
    const local=new T.Vector3(.059*lado,0,-.012-(k===ultima?recuoFinal:0));
    centro.add(local.multiplyScalar(escala).applyAxisAngle(eixoY,rumo));
    return {centro,rumo};
  });
  const alvosPes=solas.map(indices=>({
    pos:new T.Vector3(),angulo:0,rolagem:0,
    sola:Math.min(...indices.map(i=>pele.geometry.attributes.position.getY(i)))
  }));
  function colocarPe(lado,ciclos,energia,numero,distancia){
    const pe=alvosPes[lado===1?1:0];
    const p=pe.pos;
    let voo;
    if(!guia){
      const livre=(numero%2===0?1:-1)!==lado;
      const inicio=marcas[numero+(livre?0:1)];
      const fim=livre?marcas[numero+2]:inicio;
      const trecho=numero===ultima?comprimentoChegada-numero*passada:passada;
      voo=livre?T.MathUtils.clamp((distancia-numero*passada)/trecho,0,1):0;
      const f=suavizar(0,1,voo);
      pe.angulo=T.MathUtils.lerp(inicio.rumo,fim.rumo,f)-mesh.rotation.y;
      p.lerpVectors(inicio.centro,fim.centro,f).sub(mesh.position)
        .applyAxisAngle(eixoY,-mesh.rotation.y).divideScalar(escala);
    }else{
      const fase=ciclos+(lado===1?0:.5);
      const u=fase-Math.floor(fase);
      voo=Math.max(0,2*u-1);
      const avanco=(.25-u+suavizar(0,1,voo))*ciclo*energia/escala;
      p.set(.059*lado,0,-.012+avanco-(lado===1?guia.recuo:0));
      pe.angulo=0;
    }
    const altura=.035*Math.sin(Math.PI*voo)**1.45*(guia?energia:1);
    pe.rolagem=altura*5*(1-2*voo);
    p.y=.069+altura+alvosPes[1].sola-pe.sola;
    // Ajusta o quadril ao alcance real das duas pernas, inclusive no giro.
    const x=p.x-.051*lado-j.pelve.position.x, z=p.z+.006;
    return .505-p.y-Math.sqrt(Math.max(0,.433**2-x*x-z*z));
  }
  function assentarPe(lado,baixar){
    const coxa=j["coxa"+lado],perna=j["perna"+lado],pe=j["pe"+lado];
    const alvo=alvosPes[lado===1?1:0];
    alvoPe.copy(alvo.pos);
    alvoPe.y+=baixar;
    alvoPe.sub(j.pelve.position).applyQuaternion(inversaPelve).sub(coxa.position);
    const {x,y,z}=alvoPe;
    const h2=x*x+y*y-lateral*lateral;
    const h=Math.sqrt(Math.max(0,h2));
    const abrir=Math.atan2(x,-y)-Math.atan2(lateral*lado,h);
    const dobra=Math.acos(T.MathUtils.clamp((h2+z*z-a*a-b*b)/(2*a*b),-1,1));
    const passo=Math.atan2(z,h)+Math.atan2(b*Math.sin(dobra),a+b*Math.cos(dobra));
    coxa.rotation.set(anguloCoxa-passo,0,abrir,"ZXY");
    perna.rotation.x=dobra-anguloJoelho;
    giroLivre.setFromAxisAngle(eixoX,alvo.rolagem);
    if(!guia)giroLivre.premultiply(giroApoio.setFromAxisAngle(eixoY,alvo.angulo));
    pe.quaternion.copy(j.pelve.quaternion).multiply(coxa.quaternion).multiply(perna.quaternion)
      .invert().multiply(giroLivre);
  }
  function update(segundos=0,intensidade=0,foco="paciente",alvoDaCena=null) {
    const t=Math.max(0,segundos);
    const dt=Math.min(.12,Math.max(0,t-anterior));
    anterior=t;
    if(foco==='resposta' && ultimoFoco!==foco) instanteResposta=t;
    if(foco==="telefone" && ultimoFoco!==foco)inicioIndicacao=t;
    const noVisor=foco==="resultado-visor";
    const escuta=foco==="ouvindo-paciente";
    const iniciouLeitura=noVisor && ultimoFoco!==foco;
    if(iniciouLeitura)inicioLeitura=t;
    ultimoFoco=foco;
    const u=suavizar(0,5.65,t);
    const distanciaAndada=u*comprimentoChegada;
    const ciclos=(guia?guia.passo:distanciaAndada)/ciclo;
    const passo=ciclos*Math.PI*2;
    const energia=guia?forcaPasso:suavizar(0,.12,u)*(1-suavizar(.83,1,u));
    const onda=Math.sin(passo)*energia;
    const repouso=suavizar(.77,1,u);
    const fala=T.MathUtils.clamp(intensidade,0,1);
    if(!guia && u===1){
      mesh.position.copy(ancoraFinal);
      mesh.rotation.y=frenteAoPaciente;
    }else if(!guia){
      chegada.getPointAt(u,mesh.position);
      chegada.getTangentAt(u,tangenteChegada);
      mesh.position.x+=.013*Math.sin(passo)*energia;
      mesh.position.y+=.013*(1-Math.cos(2*passo))*energia;
      const rumo=Math.atan2(tangenteChegada.x,tangenteChegada.z);
      const giro=Math.atan2(Math.sin(frenteAoPaciente-rumo),Math.cos(frenteAoPaciente-rumo));
      mesh.rotation.y=rumo+giro*suavizar(.82,1,u);
    }else{
      mesh.position.y=.014*(1-Math.cos(2*passo))*energia;
    }
    const pressionar=guia && alcance>0 && ladoDoAlcance===1 && alvoMao.y<1.1;
    const alvo=pressionar?alvoMao:alvoDaCena||focos[foco]||focos.paciente;
    const dx=alvo.x-mesh.position.x,dz=alvo.z-mesh.position.z;
    const mirarLeitor=foco==="leitor"||foco==="bandeja";
    const giroAlvo=Math.atan2(dx,dz)-mesh.rotation.y;
    const olharDuranteGuia=pressionar||mirarLeitor||foco==="chamado"||noVisor||escuta;
    const limite=noVisor?1.23:.88;
    const desejado=guia&&!olharDuranteGuia?0:T.MathUtils.clamp(Math.atan2(Math.sin(giroAlvo),Math.cos(giroAlvo)),-limite,limite);
    const baixo=guia&&!olharDuranteGuia?0:Math.atan2(1.50-alvo.y,Math.max(.12,Math.hypot(dx,dz)-.09));
    const ganho=1-Math.exp(-7*dt);
    // Primeiro vira o rosto, depois acompanha com o tronco e indica o letreiro uma vez.
    if(iniciouLeitura)ladoApresentacao=dx*Math.cos(mesh.rotation.y)-dz*Math.sin(mesh.rotation.y)<0?-1:1;
    const leitura=t-inicioLeitura;
    const gesto=noVisor ? suavizar(.30,.82,leitura)*(1-suavizar(1.8,2.65,leitura)) : 0;
    apresentarResultado=T.MathUtils.damp(apresentarResultado,gesto,9,dt);
    lerVisor=T.MathUtils.damp(lerVisor,noVisor?1:0,noVisor?5:3.6,dt);
    escutarPaciente=T.MathUtils.damp(escutarPaciente,escuta?1:0,3.8,dt);
    giroTorax=T.MathUtils.damp(giroTorax,desejado*(.20+.20*lerVisor),3.9,dt);
    // Aponta depois de olhar e relaxa o cotovelo se a explicação continuar.
    const indicacao=t-inicioIndicacao;
    const mostrar=suavizar(.08,.52,indicacao)*(1-.27*suavizar(1.55,2.65,indicacao));
    gestoTelefone=T.MathUtils.damp(gestoTelefone,foco==="telefone"?mostrar:0,10,dt);
    abaixar=T.MathUtils.damp(abaixar,pressionar?alcance:0,10,dt);
    gestoSensor+=((foco==='sensor'?1:0)-gestoSensor)*ganho;
    gestoLeitor+=((mirarLeitor?1:0)-gestoLeitor)*ganho;
    const resposta=T.MathUtils.clamp((t-instanteResposta)/.65,0,1);
    const aceno=.12*Math.sin(Math.PI*resposta)**2;
    const orientar=1-Math.exp(-(pressionar?12:9)*dt);
    yawOlhar+=(desejado-yawOlhar)*orientar;
    pitchOlhar+=(baixo-pitchOlhar)*orientar;
    const ladoDaVoz=T.MathUtils.clamp(desejado*1.7,-1,1);
    inclinacaoEscuta=T.MathUtils.damp(inclinacaoEscuta,foco==="escutando"?ladoDaVoz:0,4,dt);
    j.pelve.rotation.set(0,onda*.032,onda*.017);
    // Ao parar, ela se inclina para ouvir a resposta antes de indicar o celular.
    const escutarNoLeito=guia?0:suavizar(.78,1,u)*(1-suavizar(7.1,10.4,t));
    const respiracao=Math.sin(t*1.85);
    const escutar=escutarNoLeito+escutarPaciente;
    const transferencia=repouso*((.006+.002*respiracao-.006*escutar)*(1-energia)-.013*gestoTelefone+.009*abaixar);
    j.pelve.position.x=onda*.014+transferencia;
    inversaPelve.copy(j.pelve.quaternion).invert();
    const numeroPasso=Math.floor(distanciaAndada/passada);
    const baixar=Math.max(colocarPe(-1,ciclos,energia,numeroPasso,distanciaAndada),
      colocarPe(1,ciclos,energia,numeroPasso,distanciaAndada));
    const pender=.044*gestoTelefone+.145*abaixar;
    const inclinacao=.019+repouso*.055+.105*escutarNoLeito+.065*escutarPaciente+pender+.009*respiracao;
    j.torax.rotation.set(inclinacao,-onda*.065+giroTorax-.075*gestoTelefone,
      -onda*.026-.028*inclinacaoEscuta-.03*ladoApresentacao*lerVisor+.035*gestoTelefone-.04*abaixar+.017*escutar);
    // A cabeça compensa a inclinação do tronco para manter os olhos em Téo.
    const virar=yawOlhar*(.76-.15*lerVisor)+.059*gestoTelefone;
    const compensacao=(inclinacao-.019)*Math.cos(virar);
    j.cabeca.rotation.set(pitchOlhar*(.94-.115*abaixar)-.016-compensacao+aceno+.009*Math.sin(t*3.1)*fala,virar,
      .009*Math.sin(t*1.7)-.14*inclinacaoEscuta-.082*escutar+.038*gestoTelefone);
    j.queixo.rotation.x=fala*(.043+.042*Math.abs(Math.sin(t*20)));
    for(const side of [-1,1]) {
      const phase=passo+(side===1?0:Math.PI);
      const swing=Math.cos(phase-.17)*energia;
      assentarPe(side,baixar);
      j["barra"+side].rotation.x=-Math.cos(phase-.28)*energia*.073;
      const usaEsquerda=dx*Math.cos(mesh.rotation.y)-dz*Math.sin(mesh.rotation.y)<0;
      const gestoDaBancada=(side===-1)===usaEsquerda?gestoLeitor*.48:0;
      const apontar=(side===-1?gestoTelefone:gestoSensor)*repouso+gestoDaBancada;
      const indica=side===ladoApresentacao?apresentarResultado:0;
      const oferece=side===-1?gestoTelefone*repouso:0;
      const acolhe=side===-1?.18*escutar:.035*escutar;
      j["braco"+side].rotation.set(swing*.25-.037*repouso-.40*apontar-.14*oferece-.48*indica-.34*acolhe+.46*pender,
        .10*oferece-side*.28*indica,side*(.016+.012*repouso+.12*apontar+.36*indica+.23*acolhe));
      j["antebraco"+side].rotation.x=-.12-.095*Math.max(0,-swing)-repouso*(side===-1?.095:.025)-.49*apontar-.30*oferece-.82*indica-acolhe;
      j["punho"+side].rotation.set(-.07*oferece-.07*indica-.035*repouso,
        -.66*oferece-.50*indica-(side===1?1.11*abaixar:0),side*(.05*oferece+.045*indica));
    }
    apoiarPasso();
    resolverMao(pressionar);
    const tocouChao=!guia && energia>.15 && numeroPasso>ultimoApoio;
    ultimoApoio=numeroPasso;
    return tocouChao;
  }
  update();
  return {
    update,posicao:mesh.position,
    alcancar(ponto,peso,lado=1){
      if(ponto)alvoMao.copy(ponto);
      alcance=peso;
      ladoDoAlcance=lado;
    },
    get distanciaMao(){return erroDaMao},
    guiar(_tempo,passo,movendo,direcao,dt){
      const destino=Math.atan2(direcao.x,direcao.z);
      const delta=destino-mesh.rotation.y;
      const virada=direcao.lengthSq()>.02 ? Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-7*dt)) : 0;
      guia??={passo:0,giroAcumulado:0,recuo:recuoFinal};
      guia.recuo=T.MathUtils.damp(guia.recuo,0,7,dt);
      if(!movendo)guia.giroAcumulado+=Math.abs(virada)*.21;
      guia.passo=passo+guia.giroAcumulado;
      const girando=Math.min(.58,Math.abs(virada)/Math.max(dt,.001)*.12);
      forcaPasso=T.MathUtils.damp(forcaPasso,movendo?1:girando,9,dt);
      mesh.rotation.y+=virada;
      mesh.position.y=0;
    },
    boca(targetVector3){return mouth.getWorldPosition(targetVector3);}
  };
}
