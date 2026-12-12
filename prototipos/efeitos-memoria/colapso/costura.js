import * as T from "../../../demo/assets/three.module.min.js";

// A costura só reflete depois de um fecho realmente solto. Na segunda
// abertura o reflexo ensaia o giro da tampa em torno da dobradiça real.
export function criarCostura({witness,investigacao}) {
  const maleta=witness.maleta, e=investigacao.estado;
  const {fechos,tampa}=maleta.userData;
  const reduzido=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches??false;
  const g=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(6*56*3),3).setUsage(T.DynamicDrawUsage);
  const cor=new T.BufferAttribute(new Float32Array(6*56*3),3).setUsage(T.DynamicDrawUsage);
  g.setAttribute("position",pos);g.setAttribute("color",cor);
  const m=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true,toneMapped:false,fog:false});
  const fita=new T.Mesh(g,m);
  fita.name="Costura da maleta";fita.frustumCulled=false;fita.raycast=()=>{};
  fita.userData.imuneOnda=true;fita.visible=false;
  const x0=fechos[0].position.x,x1=fechos[1].position.x;
  const face=fechos[0].position.z+.012;
  const altura=tampa.position.y+.049;
  let n=0,idade=Infinity,anterior=0,fim=false;
  function vertice(x,y,z,c){
    pos.setXYZ(n,x,y,z);cor.setXYZ(n,1,.54+c*.39,.105+c*.59);n++;
  }
  function ponto(a,b,y,z,dy,dz,c){
    vertice(a,y-dy,z-dz,c);vertice(a,y+dy,z+dz,c);vertice(b,y-dy,z-dz,c);
    vertice(b,y-dy,z-dz,c);vertice(a,y+dy,z+dz,c);vertice(b,y+dy,z+dz,c);
  }
  function seguir(destino,idade){
    const origem=destino===x0?x1:x0;
    const t=reduzido?1:T.MathUtils.smoothstep(idade,.05,.83);
    for(let i=0;i<20;i++){
      const d=i/19, a=origem+(destino-origem)*d;
      const forca=1-T.MathUtils.smoothstep(Math.abs(d-t),.015,.36);
      if(forca<=.01)continue;
      ponto(a-.005,a+.005,altura,.151,.0003,.005*forca,forca);
      ponto(a-.005,a+.005,.087,face,.005*forca,0,forca);
    }
    if(t>.75){
      const f=T.MathUtils.smoothstep(t,.75,1);
      const y=fechos[0].position.y;
      for(const lado of [-1,1]){
        ponto(destino-.026,destino+.026,y+lado*.018,face,.0028*f,0,.94);
        ponto(destino+lado*.026-.002,destino+lado*.026+.002,y,face,.018*f,0,.78);
      }
    }
  }
  function levantar(idade){
    const giro=reduzido?0:T.MathUtils.smoothstep(idade,.16,1.05)*.16;
    const y=altura+Math.sin(giro)*.31,z=.154-(1-Math.cos(giro))*.31;
    for(let i=-7;i<=7;i++){
      const x=i*.014;
      // A borda de origem continua no couro. Os pontos centrais se
      // desprendem em arco, sem formar o contorno de uma segunda alça.
      ponto(x-.0052,x+.0052,altura,.154,.002,.003,.35);
      if(giro>.005) {
        const parte=1-.64*Math.pow(i/7,2);
        ponto(x-.0045,x+.0045,altura+(y-altura)*parte,z,.003,.004,parte);
      }
    }
  }
  function retirar(){
    idade=Infinity;fita.visible=false;fita.removeFromParent();
  }
  function atualizar(dt,ativo=true){
    if(fim)return;
    const atual=(e.fechos[0]?1:0)+(e.fechos[1]?2:0);
    const mudou=atual!==anterior;anterior=atual;
    if(!ativo || !e.respondida || !atual || e.aberta || e.tampa>.025 ||
       e.seguros?.has(tampa) || !maleta.visible || e.terminou){
      if(fita.parent)retirar();
      return;
    }
    if(mudou){idade=0;maleta.add(fita)}
    if(!fita.parent)return;
    if(dt>0 && Number.isFinite(dt))idade+=dt;
    if(idade>=1.72){retirar();return}
    n=0;
    if(atual===3)levantar(idade);
    else seguir(atual===1?x1:x0,idade);
    m.opacity=.92*T.MathUtils.smoothstep(idade,0,.14)*(1-T.MathUtils.smoothstep(idade,1.18,1.72));
    fita.visible=m.opacity>.003;
    g.setDrawRange(0,n);pos.needsUpdate=cor.needsUpdate=true;
  }
  function encerrar(){
    if(fim)return;
    fim=true;retirar();g.dispose();m.dispose();
  }
  return {atualizar,encerrar};
}
