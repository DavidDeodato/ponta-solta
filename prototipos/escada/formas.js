import * as T from '../../demo/assets/three.module.min.js';

export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const suave = T.MathUtils.smoothstep;
export const mix = T.MathUtils.lerp;
export function por(pai, obj, x = 0, y = 0, z = 0) {
  obj.position.set(x, y, z);
  pai.add(obj);
  return obj;
}
export function grupo(pai, nome, x, y, z) {
  const g = por(pai, new T.Group(), x, y, z);
  g.name = nome;
  return g;
}
export const aceso = color => new T.MeshBasicMaterial({color, toneMapped:false});
export function solido(pai, geo, m, x, y, z) {
  return por(pai, new T.Mesh(geo, m.isMaterial ? m : new T.MeshLambertMaterial({color:m})), x,y,z);
}
export function caixa(pai, mat, x, y, z, w, h, d) {
  return solido(pai,new T.BoxGeometry(w,h,d),mat,x,y,z);
}
export function tela(w,h) {
  const canvas = document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy=4;
  const mat = new T.MeshBasicMaterial({map,transparent:true,toneMapped:false,fog:false,depthWrite:false});
  return {map,mat,g:canvas.getContext('2d'),w,h};
}
export function face(pai,mat,x,y,z,w,h) {
  return solido(pai,new T.PlaneGeometry(w,h),mat,x,y,z);
}
export function oval(pai, mat, x,y,z,rx,ry,rz) {
  const obj=solido(pai,new T.SphereGeometry(1,16,10),mat,x,y,z);
  obj.scale.set(rx,ry,rz);
  return obj;
}
export function halo() {
  const {map, g, mat}=tela(128,128);
  const grad=g.createRadialGradient(64,64,0,64,64,64);
  grad.addColorStop(0,'#fff'); grad.addColorStop(.48,'#ffffffb0'); grad.addColorStop(1,'#ffffff00');
  g.fillStyle=grad; g.fillRect(0,0,128,128); map.needsUpdate=true;
  mat.color.setHex(0x151127);mat.opacity=.6;
  return mat;
}
export function descartar(obj) {
  const itens = new Set();
  obj.traverse(o => {
    // As geometrias e texturas dos personagens pertencem ao cache do café.
    if (o.isSkinnedMesh) {
      itens.add(o.skeleton);
      if (o.userData.materialLocal) itens.add(o.material);
      return;
    }
    if (o.geometry && !o.isSprite) itens.add(o.geometry);
    if (o.material) for (const m of [o.material].flat()) {
      if (m.map) itens.add(m.map);
      itens.add(m);
    }
  });
  for (const i of itens) i.dispose();
  obj.removeFromParent();
}
