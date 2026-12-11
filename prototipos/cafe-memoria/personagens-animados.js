import * as T from "../../demo/assets/three.module.min.js";

// The supplied meshes share the same floor origin, unit height and +Z front.
const vec = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
const clamp = T.MathUtils.clamp;
const smooth = (a,b,t) => T.MathUtils.smoothstep(t,a,b);
const mix = T.MathUtils.lerp;
const cache = new WeakMap();
const rest = {};
const tree = [];
function joint(name, parent, x,y,z) {
  rest[name] = vec(x,y,z);
  tree.push({name,parent,index:tree.length});
}
joint("pelvis",null,0,.506,-.035);
joint("torso","pelvis",0,.543,-.033);
joint("peito","torso",0,.670,-.032);
joint("cabeca","peito",0,.820,-.033);
for (const [tag,s] of [["D",-1],["E",1]]) {
  joint("coxa"+tag,"pelvis",s*.065,.499,-.04);
  joint("canela"+tag,"coxa"+tag,s*.065,.314,-.04);
  joint("pe"+tag,"canela"+tag,s*.065,.059,-.04);
  joint("braco"+tag,"peito",s*.122,.751,-.036);
  joint("antebraco"+tag,"braco"+tag,s*.185,.596,-.033);
  joint("mao"+tag,"antebraco"+tag,s*.23,.461,-.020);
}
const ids = Object.fromEntries(tree.map(b => [b.name,b.index]));
export function calcularPesos(positions) {
  const count = positions.length/3;
  const index = new Uint16Array(count*4), weights = new Float32Array(count*4);
  for(let i=0;i<count;i++) {
    const x=positions[i*3], y=positions[i*3+1], ax=Math.abs(x);
    const tag=x<0 ? "D" : "E";
    const boundary = y<.64 ? .15 : mix(.15,.102,smooth(.64,.75,y));
    const arm = smooth(boundary-.013,boundary+.013,ax)*(1-smooth(.740,.798,y))*smooth(.32,.355,y);
    const leg = (1-smooth(.464,.54,y))*(1-arm);
    const ankle=smooth(.05,.090,y), knee=smooth(.267,.355,y);
    const elbow=smooth(.555,.635,y), wrist=smooth(.425,.483,y);
    const body=1-arm-leg, waist=smooth(.498,.586,y), chest=smooth(.622,.735,y), head=smooth(.792,.832,y);
    const influences=[
      [ids["pe"+tag],leg*(1-ankle)],[ids["canela"+tag],leg*ankle*(1-knee)],[ids["coxa"+tag],leg*knee],
      [ids["mao"+tag],arm*(1-wrist)],[ids["antebraco"+tag],arm*wrist*(1-elbow)],[ids["braco"+tag],arm*elbow],
      [ids.pelvis,body*(1-waist)],[ids.torso,body*waist*(1-chest)],
      [ids.peito,body*chest*(1-head)],[ids.cabeca,body*head]
    ].filter(p=>p[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,4);
    const total=influences.reduce((sum,p)=>sum+p[1],0);
    influences.forEach(([bone,weight],j)=>{index[4*i+j]=bone;weights[4*i+j]=weight/total;});
  }
  return {index,weights};
}
function preparar(dados) {
  if(cache.has(dados)) return cache.get(dados);
  const g = new T.BufferGeometry();
  g.setAttribute("position",new T.BufferAttribute(dados.positions,3));
  g.setAttribute("normal",new T.BufferAttribute(dados.normals,3));
  g.setAttribute("uv",new T.BufferAttribute(dados.uvs,2));
  g.setIndex(new T.BufferAttribute(dados.indices,1));
  const {index,weights}=dados.ossos??calcularPesos(dados.positions);
  g.setAttribute("skinIndex",new T.BufferAttribute(index,4));
  g.setAttribute("skinWeight",new T.BufferAttribute(weights,4));
  const textures = new T.TextureLoader(), pending=[];
  function load(data,color=false) {
    if(!data) return null;
    let texture;
    if(typeof data==="string") {
      pending.push(new Promise((done,fail)=>{texture=textures.load(data,done,undefined,fail);}));
    } else {
      texture=new T.Texture(data);
      texture.needsUpdate=true;
    }
    texture.flipY=false;
    if(color) texture.colorSpace=T.SRGBColorSpace;
    return texture;
  }
  const normal=load(dados.normalMap), albedo=load(dados.baseColor,true), rough=load(dados.metallicRoughness);
  const material=new T.MeshStandardMaterial({map:albedo, normalMap:normal, roughnessMap:rough,
    normalScale:new T.Vector2(.65,.65),roughness:.92,metalness:0});
  const kit={g,material,ready:Promise.all(pending)};
  cache.set(dados,kit);
  return kit;
}

// Analytic two-bone IK in the parent's coordinate system. Preserves both lengths,
// keeps the knee/elbow on the pole side and permits exact, reversible contact.
function twoBone(first,second,tip,pivot,A,B,target,pole) {
  const ray=target.clone().sub(pivot);
  const l=A.length(), m=B.length(), d=clamp(ray.length(),Math.abs(l-m)+.0001,l+m-.00005);
  ray.normalize();
  const up=pole.clone().addScaledVector(ray,-pole.dot(ray)).normalize();
  const seg=(l*l-m*m+d*d)/(2*d);
  const knee=ray.clone().multiplyScalar(seg).addScaledVector(up, Math.sqrt(Math.max(0,l*l-seg*seg)));
  const bottom=ray.multiplyScalar(d).sub(knee);
  const q1=new T.Quaternion().setFromUnitVectors(A.clone().normalize(),knee.normalize());
  const q2=new T.Quaternion().setFromUnitVectors(B.clone().normalize(),bottom.normalize());
  first.quaternion.copy(q1);
  second.quaternion.copy(q1).invert().multiply(q2);
  tip.quaternion.identity();
  return q2;
}
// Trajetória da raiz em posarInvestigacao (x, z relativos à cadeira; yaw; recuo da cadeira).
export function trajetoInvestigacao(t) { return trajectory(clamp(t,0,4)); }
function trajectory(t) {
  const prep=smooth(.73,1.24,t), chair=.22*smooth(1.15,1.78,t);
  const rise=smooth(1.40,2.33,t), turn=smooth(1.40,2.85,t);
  const travel=smooth(2.16,3.98,t);
  const z=-.178*(1-smooth(1.5,2.35,t))-.061*smooth(.70,1.04,t)*(1-smooth(1.33,1.66,t))+.055*smooth(1.09,1.42,t)-.193*smooth(1.40,2.35,t)-.047*Math.sin(Math.PI*travel);
  const x=-.255*smooth(1.42,2.22,t)-1.005*travel;
  const yaw=Math.PI+(Math.PI-1.12)*turn;
  return {x,z,yaw,chair,prep,rise,turn,travel};
}

// Footprints are offsets from the chair in the episode's world frame (+Z toward entry).
// A foot stays fixed until its next swing, including while the body pivots.
const footprints={
  D:[[0,.103,-.385],[.71,.103,-.385],[1.04,.120,-.176],[2.14,.120,-.176],[2.68,-.384,-.345],[3.12,-.384,-.345],[3.52,-1.12,-.25],[4,-1.12,-.25]],
  E:[[0,-.125,-.412],[1.06,-.125,-.412],[1.42,-.145,-.202],[1.66,-.145,-.202],[2.17,-.305,-.190],[2.68,-.305,-.190],[3.12,-.775,-.061],[3.53,-.775,-.061],[3.95,-1.295,-.017]]
};
function footprint(list,t) {
  let i=1;
  while(i<list.length && t>list[i][0]) i++;
  if(i===list.length) return {x:list[i-1][1],z:list[i-1][2],lift:0};
  const [start,xa,za]=list[i-1], [end,xb,zb]=list[i];
  const f=clamp((t-start)/(end-start),0,1);
  const u=smooth(0,1,f);
  return {x:mix(xa,xb,u),z:mix(za,zb,u),
    lift:Math.sin(Math.PI*f)**2*Math.min(.086,Math.hypot(xb-xa,zb-za)*.24)};
}

export function criarPersonagemAnimado(dados=globalThis.PersonagemCafe,{altura=1.78,atualizar}={}) {
  if (!dados?.positions) throw new Error("A malha do personagem precisa estar carregada antes de montar o esqueleto.");
  const {g,material,ready}=preparar(dados);
  const root=new T.Group(), mesh=new T.SkinnedMesh(g,material), bones={};
  mesh.name="Corpo e roupa · malha articulada";
  mesh.frustumCulled=false;
  for(const {name,parent} of tree) {
    const b=new T.Bone(); b.name=name; b.position.copy(rest[name]);
    if(parent) { b.position.sub(rest[parent]); bones[parent].add(b); }
    else mesh.add(b);
    bones[name]=b;
  }
  mesh.updateMatrixWorld(true);
  mesh.bind(new T.Skeleton(tree.map(b=>bones[b.name])));
  root.add(mesh); mesh.scale.setScalar(altura);
  const ref=(a,b)=>rest[b].clone().sub(rest[a]);
  function leg(tag,target) {
    const a="coxa"+tag, b="canela"+tag, c="pe"+tag;
    const hip=rest[a].clone(); hip.y+=bones.pelvis.position.y-rest.pelvis.y;
    const q=twoBone(bones[a],bones[b],bones[c],hip,ref(a,b),ref(b,c),target,vec(0,0,1));
    bones[c].quaternion.copy(q).invert();
  }
  function arm(tag, target) {
    const s=tag==="D"?-1:1, a="braco"+tag, b="antebraco"+tag, c="mao"+tag;
    twoBone(bones[a],bones[b],bones[c], rest[a], ref(a,b),ref(b,c),target, vec(s*.66,-.58,-.70));
  }
  function torso(hipHeight,bend,look) {
    bones.pelvis.position.y=rest.pelvis.y +hipHeight/altura-rest.coxaD.y;
    bones.torso.rotation.set(bend*.65,0,0);
    bones.peito.rotation.set(bend*.35,0,0);
    bones.cabeca.rotation.set(look,0,0);
  }
  function idleLeg(tag,z) {
    const s=tag==="D"?-1:1;
    leg(tag,vec(s*.071,.059,z));
  }
  function posarEmPe(t=0) {
    torso(rest.coxaD.y*altura, .012*Math.sin(t*1.7),.015);
    for(const tag of ["D","E"]) {
      const s=tag==="D"?-1:1;
      idleLeg(tag,-.04); arm(tag,vec(s*.164,.435,.012));
    }
  }
  function posarCaminhando(distancia, intensidade, tempo=0) {
    const passada=1.18, fase=distancia/passada, apoio=.55;
    const descanso=.012*Math.sin(tempo*1.7);
    torso(rest.coxaD.y*altura-intensidade*(.081+.012*Math.cos(4*Math.PI*fase)),
      mix(descanso,.075,intensidade),-.015*intensidade);
    for(const [tag,offset,s] of [["D",0,-1],["E",.5,1]]) {
      const ciclo=(fase+offset)%1, fim=ciclo>=apoio;
      const retorno=fim?(ciclo-apoio)/(1-apoio):0;
      const avancar=passada*(fim?mix(-apoio/2,apoio/2,smooth(0,1,retorno)):apoio/2-ciclo);
      const levantar=fim?.105*Math.sin(Math.PI*retorno)**1.4:0;
      leg(tag,vec(s*.071,.059+intensidade*levantar/altura,-.04+intensidade*avancar/altura));
      arm(tag,vec(s*.164,.435+.019*intensidade,.012-.126*intensidade*Math.cos(2*Math.PI*(ciclo-.1))));
    }
  }
  function posarSentado(t=0,atividade="leitura") {
    const phone=atividade==="celular";
    torso(phone ? .665 : .720,.115+.008*Math.sin(t*1.5),phone?.19:.22);
    for(const tag of ["D","E"]) {
      const s=tag==="D"?-1:1;
      idleLeg(tag,(phone ? .210 : .095)+s*.012);
      arm(tag,vec(s*(phone?.046:.085),phone?.645:.633,phone?.188:.180));
    }
  }
  // opcoes.maosLivres: sem o alcance/casaco embutidos na mão esquerda — os dois braços
  // ficam soltos ao lado do corpo (quem usa segurar() controla o braço que pega algo).
  function posarInvestigacao(tempo=0,opcoes={}) {
    const t=clamp(tempo,0,4), p=trajectory(t), held=smooth(1.47,2.07,t), walk=smooth(2.25,2.80,t);
    const bob=-.023*walk*Math.sin(Math.PI*(t-2.25)/.46)**2;
    let hipHeight=mix(.719,rest.coxaD.y*altura-.034,p.rise)+bob;
    // During a long step keep ankle contact by letting the pelvis settle into
    // the extended supporting leg instead of raising both shoes off the floor.
    for(const tag of ["D","E"]) {
      const hip=rest["coxa"+tag], foot=footprint(footprints[tag],t);
      const wx=p.x+altura*(hip.x*Math.cos(p.yaw)+hip.z*Math.sin(p.yaw));
      const wz=p.z+altura*(-hip.x*Math.sin(p.yaw)+hip.z*Math.cos(p.yaw));
      const length=(hip.y-rest["pe"+tag].y)*altura-.001;
      const lateral=(foot.x-wx)**2+(foot.z-wz)**2;
      hipHeight=Math.min(hipHeight,.059*altura+foot.lift+Math.sqrt(Math.max(0,length**2-lateral)));
    }
    torso(hipHeight,.09+.37*p.prep*(1-p.rise)+.028*p.rise,
      .07-.22*p.prep*(1-p.rise));
    bones.cabeca.rotation.y=.28*Math.sin(Math.PI*p.turn)-.18*p.turn;
    for(const tag of ["D","E"]) {
      const s=tag==="D"?-1:1, foot=footprint(footprints[tag],t);
      const dx=foot.x-p.x,dz=foot.z-p.z;
      leg(tag,vec((dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw))/altura,
        .059+foot.lift/altura,(dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))/altura));
      const swing=Math.sin((t-2.25)*Math.PI/.46)*walk;
      const casaco=tag==="E" && !opcoes.maosLivres;
      const reach=casaco ? smooth(.98,1.63,t)*(1-smooth(1.85,2.54,t)) : 0;
      arm(tag,vec(s*mix(.126,.164,held)+s*.055*reach,
        mix(.587,casaco?.546:.450,held)+.018*reach,
        mix(.150,casaco?.107:.021,held)-.248*reach+.052*s*swing));
    }
    return p;
  }
  function segurar(lado,alvoWorld,fator) {
    if(fator<=0)return;
    const tag=lado==="esquerda"?"E":"D";
    const goal=pontoMao(lado).lerp(alvoWorld,fator);
    // Aim the wrist, then account for the wrist-to-palm offset in the deformed rig.
    const wrist=bones["mao"+tag].getWorldPosition(vec());
    for(let i=0;i<4;i++) {
      const desired=wrist.add(goal.clone().sub(pontoMao(lado)));
      const target=bones.peito.worldToLocal(desired.clone()).add(rest.peito);
      arm(tag,target);
      bones["mao"+tag].getWorldPosition(wrist);
    }
  }
  function pontoMao(lado,destino=vec()) {
    const tag=lado==="esquerda"?"E":"D", s=tag==="E"?1:-1;
    return bones["mao"+tag].localToWorld(destino.set(s*.011,-.041,.008));
  }
  posarEmPe();
  if(atualizar) ready.then(atualizar);
  return {root,mesh,bones,ready,segurar,pontoMao,posarEmPe,posarCaminhando,posarSentado,posarInvestigacao};
}
