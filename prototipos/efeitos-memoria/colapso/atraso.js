import * as T from "../../../demo/assets/three.module.min.js";

// Recorte de impressão, só nos clientes sem depoimento. A amostra vem do
// esqueleto real da cena, sem retocar pose, material ou malha de nenhum ator.
function negativo(ator,lado) {
  const corpo=ator?.getObjectByProperty("isSkinnedMesh",true);
  const cabeca=corpo?.skeleton.getBoneByName("cabeca");
  const peito=corpo?.skeleton.getBoneByName("peito");
  if(!cabeca || !peito)return null;
  const fonte=corpo.geometry.attributes.position;
  const aneis=18, lados=16, n=aneis*lados;
  const raio=new Float32Array(n);
  // A silhueta é extraída por secções horizontais da geometria em repouso.
  // Não se duplica a malha articulada nem se lê sua textura no quadro.
  for(let i=0;i<fonte.count;i++){
    const y=fonte.getY(i);
    if(y<.64 || y>=1.01)continue;
    const x=fonte.getX(i), z=fonte.getZ(i)+.033;
    if(Math.abs(x)>.17)continue;
    const j=Math.floor((y-.64)*aneis/.37);
    const k=(Math.round(Math.atan2(z,x)*lados/(Math.PI*2))+lados)%lados;
    raio[j*lados+k]=Math.max(raio[j*lados+k],Math.hypot(x,z));
  }
  const original=[],indices=[], intensidade=[];
  for(let j=0;j<aneis;j++){
    for(let k=0;k<lados;k++){
      const i=j*lados+k, a=k*Math.PI*2/lados;
      const r=raio[i] || raio[j*lados+(k+1)%lados] || raio[j*lados+(k+lados-1)%lados] || .05;
      original.push(new T.Vector3(r*Math.cos(a),.64+(j+.5)*.37/aneis,r*Math.sin(a)-.033));
      intensidade.push(T.MathUtils.smoothstep(j,0,6)*(j%4===1?.32:1));
      if(j===aneis-1)continue;
      const viz=j*lados+(k+1)%lados;
      indices.push(i,i+lados,viz,viz,i+lados,viz+lados);
    }
  }
  const g=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage);
  g.setAttribute("position",pos);g.setIndex(indices);
  g.setAttribute("tinta",new T.Float32BufferAttribute(intensidade,1));
  const mat=new T.ShaderMaterial({
    uniforms:{forca:{value:0}},transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      attribute float tinta;
      varying float cor;
      void main(){
        cor=tinta;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float forca;
      varying float cor;
      void main() {
        gl_FragColor=vec4(0.86,0.49,0.43,cor*forca);
        #include <colorspace_fragment>
      }`,
  });
  const eco=new T.Mesh(g,mat);
  eco.name="Registro atrasado · "+ator.name;
  eco.raycast=()=>{};eco.visible=false;eco.frustumCulled=false;
  const inversa=osso=>corpo.skeleton.boneInverses[corpo.skeleton.bones.indexOf(osso)];
  const miCabeca=inversa(cabeca),miPeito=inversa(peito);
  const amostras=Array.from({length:12},()=>({t:-Infinity,c:new T.Matrix4(),p:new T.Matrix4()}));
  let cursor=0,ultima=-Infinity;
  const v=new T.Vector3(), u=new T.Vector3();
  function atualizar(t,forca){
    if(t-ultima>=.066 || t<ultima){
      ator.updateWorldMatrix(true,true);
      const m=amostras[cursor];
      cursor=(cursor+1)%amostras.length;
      m.c.multiplyMatrices(cabeca.matrixWorld,miCabeca);
      m.p.multiplyMatrices(peito.matrixWorld,miPeito);
      ultima=m.t=t;
    }
    let passado=null, erro=Infinity;
    for(const m of amostras){
      const dif=Math.abs(t-m.t-(lado<0?.48:.33));
      if(dif<erro){passado=m;erro=dif}
    }
    eco.visible=ator.visible && corpo.visible && forca>.005;
    if(!eco.visible)return;
    for(let i=0;i<n;i++){
      const p=original[i];
      v.copy(p).applyMatrix4(passado.p);
      v.lerp(u.copy(p).applyMatrix4(passado.c),T.MathUtils.smoothstep(p.y,.79,.84));
      v.x+=lado*.128*forca;
      v.y+=.032*forca;
      pos.setXYZ(i,v.x,v.y,v.z);
    }
    pos.needsUpdate=true;
    mat.uniforms.forca.value=.39*forca;
  }
  function limpar() {
    eco.visible=false;ultima=-Infinity;
    for(const m of amostras)m.t=-Infinity;
  }
  return {eco,atualizar,limpar};
}

export function criarAtraso(scene,raiz) {
  const clientes=[negativo(scene.getObjectByName("Cliente lendo"),-1),
    negativo(scene.getObjectByName("Cliente à mesa"),1)].filter(Boolean);
  for(const c of clientes)raiz.add(c.eco);
  return {
    atualizar(t,p) {
      if(p<.56)return;
      for(let i=0;i<clientes.length;i++){
        const f=T.MathUtils.smoothstep(p,.65+i*.07,.93+i*.05);
        clientes[i].atualizar(t,f);
      }
    },
    limpar(){for(const c of clientes)c.limpar()}
  };
}
