import * as T from "../../demo/assets/three.module.min.js";

// Cada ator controla a própria mão. Quando os dois usam a mesma malha XR,
// compartilham os vértices de repouso e de fechamento, sem duplicar o morph.
const pegadas = new WeakMap();
const orientacao = new T.Quaternion(.5, .5, .5, .5);
const centro = new T.Vector3(.001, -.042, .005);
const recuo = centro.clone().applyQuaternion(orientacao);
function dedosFechados(original) {
  if (pegadas.has(original)) return pegadas.get(original);
  const geometry = original.clone();
  const pos = geometry.attributes.position, closed = pos.clone();
  const smooth = T.MathUtils.smoothstep;
  const cx = .231, cy = .419;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (x < .18 || y > .461 || y < .375) continue;
    const thumb = 1 - smooth(x, .216, .230);
    const w = 1 - smooth(y, .430 + thumb*.012, .455);
    // Falanges distais voltam em direção à palma; o polegar fecha do lado oposto.
    const fingerAngle = .65 - smooth(.433-y, 0, .048)*3.4;
    const thumbAngle = 2.0 + smooth(.454-y, 0, .025)*1.85;
    const fingerRadius = T.MathUtils.clamp(.014+x-(.252+(y-.42)*.30),.0068,.022);
    const thumbRadius = T.MathUtils.clamp(.014+.207-x,.0068,.022);
    const dx = T.MathUtils.lerp(Math.cos(fingerAngle)*fingerRadius,Math.cos(thumbAngle)*thumbRadius,thumb);
    const dy = T.MathUtils.lerp(Math.sin(fingerAngle)*fingerRadius,Math.sin(thumbAngle)*thumbRadius,thumb);
    // Na mão em concha o eixo X local aponta para cima. O tecido macio
    // debaixo da alça assenta no tampo sem afundar nele.
    const baixo = dx < -.012 ? -.012 + (dx+.012)*.38 : dx;
    // A polpa do polegar cruza em direção ao indicador e fecha na parte
    // reta da alça. A raiz fica livre para não achatar a base da mão.
    const opor = y < .429 ? 0 : (1-smooth(x,.218,.231))*smooth(z,-.003,.009)*smooth(.461-y,0,.03);
    // Os dedos juntos ocupam o trecho reto. Manter a cavidade central
    // aberta evita que a ponta atravesse o couro no fim da flexão.
    const largura = T.MathUtils.lerp(1,.72,1-smooth(y,.429,.459));
    const px=T.MathUtils.lerp(x,cx+baixo,w), py=T.MathUtils.lerp(y,cy+dy,w);
    const r=Math.hypot(px-cx,py-cy);
    const abrir=r>0 ? Math.max(1,.0072/r) : 1;
    closed.setXYZ(i,cx+(px-cx)*abrir,cy+(py-cy)*abrir,-.015+(z+.015-.022*opor)*largura);
  }
  const bent = geometry.clone();
  bent.setAttribute("position",closed);
  bent.computeVertexNormals();
  geometry.morphAttributes.position=[closed];
  geometry.morphAttributes.normal=[bent.attributes.normal];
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
  mesh.geometry=dedosFechados(mesh.geometry);
  mesh.updateMorphTargets();
  const q=new T.Quaternion(), parent=new T.Quaternion();
  const wrist=rig.bones.maoE;
  return function fechar(factor, maleta, contact) {
    mesh.morphTargetInfluences[0]=factor;
    if (factor<=0) return;
    wrist.parent.getWorldQuaternion(parent);
    maleta.getWorldQuaternion(q).multiply(orientacao).premultiply(parent.invert());
    wrist.quaternion.slerp(q,factor);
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
