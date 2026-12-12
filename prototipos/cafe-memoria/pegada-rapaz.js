import * as T from "../../demo/assets/three.module.min.js";

// Cada ator controla a própria mão. Quando os dois usam a mesma malha XR,
// compartilham os vértices de repouso e de fechamento, sem duplicar o morph.
const pegadas = new WeakMap();
const orientacao = new T.Quaternion(.5, .5, .5, .5);
const centro = new T.Vector3(.001, -.042, .005);
const recuo = centro.clone().applyQuaternion(orientacao);
// A costura central da calça cruza os dois lados da malha. Fazer o tecido
// acompanhar as duas coxas no meio e uma só na lateral evita que um triângulo
// seja levado em direções opostas quando os pés se separam.
function assentarRoupa(geometry, rig) {
  const {position:p,skinIndex:ids,skinWeight:pesos}=geometry.attributes;
  const ossos=rig.mesh.skeleton.bones, b=rig.bones;
  const esq=ossos.indexOf(b.coxaE), dir=ossos.indexOf(b.coxaD);
  const peito=ossos.indexOf(b.peito), torso=ossos.indexOf(b.torso);
  const bracos=[ossos.indexOf(b.bracoD),ossos.indexOf(b.bracoE)];
  const antebracos=[ossos.indexOf(b.antebracoD),ossos.indexOf(b.antebracoE)];
  const mao=ossos.indexOf(b.maoE);
  const sm=T.MathUtils.smoothstep;
  for(let i=0;i<p.count;i++) {
    const y=p.getY(i), x=p.getX(i), lado=Math.abs(x);
    // A base do polegar acompanha a palma até a dobra do punho.
    if (x>.18 && y>.425 && y<.511) {
      const pulso=sm(y,.444,.511);
      ids.setXYZW(i,mao,antebracos[1],0,0);
      pesos.setXYZW(i,1-pulso,pulso,0,0);
    }
    // A manga passa por dentro do limite lateral do rig genérico. Distribuir
    // a junção até o ombro sem prender a parte interna do braço ao tronco.
    if(y>.54 && y<.74 && lado>.082) {
      const s=x>0?1:0, dobra=sm(y,.555,.635), alto=sm(y,.622,.735);
      const limite=.15-.048*sm(y,.64,.75);
      const original=sm(lado,limite-.013,limite+.013);
      const manga=sm(lado,.092,.134);
      const a=T.MathUtils.lerp(original,manga,sm(y,.54,.57)*(1-sm(y,.661,.74)));
      ids.setXYZW(i,bracos[s],antebracos[s],peito,torso);
      pesos.setXYZW(i,a*dobra,a*(1-dobra),(1-a)*alto,(1-a)*(1-alto));
    }
    if(y<=.354 || y>=.54 || lado>=.069) continue;
    const apoio=.5*(1-sm(lado,0,.069))*sm(y,.354,.414);
    let livre=-1, coxa=-1;
    for(let j=4*i;j<4*i+4;j++) {
      const osso=ids.array[j], peso=pesos.array[j];
      if(peso===0) livre=j;
      else if(osso===esq||osso===dir) coxa=j;
    }
    if(coxa>=0 && livre>=0) {
      ids.array[livre]=ids.array[coxa]===esq ? dir : esq;
      pesos.array[livre]=pesos.array[coxa]*apoio;
      pesos.array[coxa]-=pesos.array[livre];
    }
  }
}
function dedosFechados(original,rig) {
  if (pegadas.has(original)) return pegadas.get(original);
  const geometry = original.clone();
  assentarRoupa(geometry,rig);
  const pos = geometry.attributes.position, closed = pos.clone(), open = pos.clone();
  const smooth = T.MathUtils.smoothstep;
  const cx = .231, cy = .419;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (x < .18 || y > .495 || y < .375) continue;
    const thumb = (1-smooth(x,.218,.239))*smooth(y,.425,.431);
    const w = 1 - smooth(y, .431 + thumb*.007, .495);
    // Falanges distais voltam em direção à palma; o polegar fecha do lado oposto.
    const fingerAngle = .63 + 61*Math.min(0,y-.432);
    const fingerRadius = T.MathUtils.clamp(.0107+(x-(.247+(Math.min(y,.432)-.42)*.5))*.51,.0065,.019);
    const dx = T.MathUtils.lerp(Math.cos(fingerAngle)*fingerRadius,Math.min(-.00635,(x-.208)*.72-.0125),thumb);
    const dy = T.MathUtils.lerp(Math.sin(fingerAngle)*fingerRadius+1.46*Math.max(0,y-.432),y-.443,thumb);
    // Na mão em concha o eixo X local aponta para cima. O tecido macio
    // debaixo da alça assenta no tampo sem afundar nele.
    const baixo = dx < -.012 ? -.012 + (dx+.012)*.38 : dx;
    // A polpa do polegar cruza em direção ao indicador e fecha na parte
    // reta da alça. A raiz fica livre para não achatar a base da mão.
    const opor = thumb*smooth(z,-.003,.009)*(1-smooth(y,.436,.472));
    // Os dedos juntos ocupam o trecho reto. Manter a cavidade central
    // aberta evita que a ponta atravesse o couro no fim da flexão.
    const largura = T.MathUtils.lerp(1,.66,1-smooth(y,.429,.485));
    // Arco dos metacarpos entre a base dos dedos e o punho.
    const arco=.005*smooth(y,.415,.437)*(1-smooth(y,.437,.477))*(1-thumb);
    const px=T.MathUtils.lerp(x,cx+baixo,w)+arco, py=T.MathUtils.lerp(y,cy+dy,w);
    const r=Math.hypot(px-cx,py-cy);
    const abrir=r>0 ? Math.max(1,.00635/r) : 1;
    const pz=-.015+(z+.015-.019*opor)*largura;
    closed.setXYZ(i,cx+(px-cx)*abrir,cy+(py-cy)*abrir,pz);
    // Pinça aberta. Separar as pontas antes da aproximação para que a
    // alça passe entre polegar e indicador sem atravessar a pele.
    const folga=(1-smooth(y,.396,.433))*(1-thumb);
    open.setXYZ(i,T.MathUtils.lerp(px,cx+.012+(fingerRadius-.0075)*.7,folga)-thumb*.0008*w,
      T.MathUtils.lerp(py,cy-.027+(y-.385)*.56,folga),pz);
  }
  const bent = geometry.clone();
  bent.setAttribute("position",closed);
  bent.computeVertexNormals();
  const normalFechada=bent.attributes.normal.clone();
  bent.setAttribute("position",open);
  bent.computeVertexNormals();
  geometry.morphAttributes.position=[closed,open];
  geometry.morphAttributes.normal=[normalFechada,bent.attributes.normal];
  pegadas.set(original, geometry);
  return geometry;
}

// Posição do pulso que põe o centro dos dedos curvados no ponto de contato.
export function punhoNaAlca(rig, maleta, contato, destino) {
  return destino.copy(recuo).multiplyScalar(-rig.mesh.scale.x)
    .applyQuaternion(maleta.quaternion).add(contato);
}

export function criarPegadaRafael(rig) {
  const mesh = rig.mesh;
  mesh.geometry=dedosFechados(mesh.geometry,rig);
  mesh.updateMorphTargets();
  const q=new T.Quaternion(), parent=new T.Quaternion();
  const wrist=rig.bones.maoE;
  return function fechar(factor, maleta, contact, orientar=factor) {
    mesh.morphTargetInfluences[0]=factor;
    mesh.morphTargetInfluences[1]=orientar-factor;
    if (orientar<=0) return;
    wrist.parent.getWorldQuaternion(parent);
    maleta.getWorldQuaternion(q).multiply(orientacao).premultiply(parent.invert());
    wrist.quaternion.slerp(q,orientar);
    wrist.updateWorldMatrix(false,false);
    if(contact) wrist.localToWorld(contact.copy(centro));
  };
}

// Cinemática inversa para um ponto no pulso, com o cotovelo conduzido pelo
// peito. O alvo da palma do rig comum é inadequado quando o punho gira.
export function criarAlcance(rig, lado) {
  const b = rig.bones;
  return criarArticulacao(b["braco" + lado],b["antebraco" + lado],b["mao" + lado]);
}

export function criarArticulacao(inicio, meio, ponta) {
  const a = meio.position.length(), b = ponta.position.length();
  const u = meio.position.clone().normalize(), v = ponta.position.clone().normalize();
  const raio = new T.Vector3(), polo = new T.Vector3(), cotovelo = new T.Vector3();
  const superior = new T.Quaternion(), inferior = new T.Quaternion();
  return function alcancar(destino, peso, x, y, z) {
    if (peso <= 0) return;
    inicio.parent.worldToLocal(raio.copy(destino)).sub(inicio.position);
    const d = T.MathUtils.clamp(raio.length(), Math.abs(a-b)+.0001, a+b-.00005);
    raio.normalize();
    polo.set(x,y,z);
    polo.addScaledVector(raio,-polo.dot(raio)).normalize();
    const proj = (a*a-b*b+d*d)/(2*d);
    cotovelo.copy(raio).multiplyScalar(proj).addScaledVector(polo, Math.sqrt(Math.max(0,a*a-proj*proj)));
    inferior.setFromUnitVectors(v, raio.multiplyScalar(d).sub(cotovelo).normalize());
    superior.setFromUnitVectors(u, cotovelo.normalize());
    inicio.quaternion.slerp(superior,peso);
    meio.quaternion.slerp(inferior.premultiply(superior.invert()),peso);
  };
}
