import * as T from "../../../demo/assets/three.module.min.js";

// A pele do salão se abre pelas juntas. As lascas se afastam na normal
// da parede. A mesma geometria serve aos dois olhos e respeita a oclusão.
export function criarRasgos(raiz,reduzido) {
  const vertices=[], tintas=[], etapas=[], movimento=[];
  let seed=832;
  function azar(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
  const vazio=["#392841","#35253c","#30223b","#37263d","#2d2036"];
  const papel=["#daadb1","#c394a4","#e5bbb4","#b38ba3","#8f6077"];
  const cor=new T.Color();
  function vert(p,c,tempo,delta) {
    vertices.push(...p);cor.set(c);tintas.push(cor.r,cor.g,cor.b);
    etapas.push(tempo);movimento.push(...delta);
  }
  function rasgo(x,y,z,nx,nz,largura,altura,inclinacao,inicio) {
    function ponto(u,v,d=0) {
      return [x+u*nz+d*nx,y+v,z-u*nx+d*nz];
    }
    const alinhado=[0,0,0];
    const tri=(a,b,c,cor,t,delta=alinhado)=>{
      vert(a,cor,t,delta);vert(b,cor,t,delta);vert(c,cor,t,delta);
    };
    const fios=[];
    let a,b;
    const n=11;
    for(let i=0;i<=n;i++){
      const f=i/n;
      const v=-altura*f;
      const u=inclinacao*f+(azar()-.5)*largura*.24;
      const w=largura*Math.pow(Math.sin(Math.PI*f),.69)*(.47+azar()*.52);
      const esq=u-w*(.24+azar()*.44), dir=u+w*(.26+azar()*.46);
      const c=ponto(esq,v),e=ponto(dir,v);
      const t=inicio+f*(.85-inicio);
      if(i){
        // A dobra interna converge para uma fenda profunda entre as duas faces.
        const m=a.map((v,j)=>v*.56+b[j]*.44);
        const o=c.map((v,j)=>v*.56+e[j]*.44);
        tri(a,m,c,vazio[i%5],t);
        tri(m,c,o,"#291b36",t);
        tri(m,b,o,"#1d182c",t);
        tri(b,o,e,vazio[(i+2)%5],t);
        for(const [p,q,lado] of [[a,c,-1],[b,e,1]]){
          const vinco=(p[1]+q[1])*.5-y;
          const dorso=ponto((lado<0?esq:dir)+lado*(.035+azar()*.15)*largura,vinco,.022);
          const d=.022+azar()*.118;
          const desloca=[nx*d+nz*lado*.041,azar()*.12,-nx*lado*.041+nz*d];
          const tinta=papel[(i+(lado>0?1:0))%5];
          tri(p,dorso,q,tinta,t,desloca);
          const face=dorso.map((valor,j)=>valor*.16+.84*p[j]);
          tri(p,face,q,"#f6d1bb",t,desloca);
          if(i>1 && i<n && azar()>.53){
            const pos=lado<0?esq:dir, h=.035+azar()*.095;
            const d=.06+azar()*.21;
            const voo=[nx*d+nz*lado*.12,.045+azar()*.17,-nx*lado*.12+nz*d];
            const ponta=ponto(pos,v,.04);
            tri(ponta,ponto(pos+lado*h*.56,v+h*.35,.04),ponto(pos+lado*h*.26,v+h,.068),
              papel[i%papel.length],t+.025,voo);
          }
          // Uma pequena dobra continua na superfície onde o papel descascou.
          fios.push([p,q,dorso,t]);
        }
      }
      a=c;b=e;
    }
    for(const [p,q,dorso,t] of fios) {
      const f=dorso.map((v,j)=>.071*v+.929*p[j]);
      tri(p,f,q,"#fbd5c5",t);
    }
  }
  // Faces internas de padaria.js. Preservar os vãos e a faixa do relógio.
  rasgo(4.38,4.57,-4.65,0,1,1.04,1.10,.99,.47);
  rasgo(5.42,3.47,-4.45,0,1,.48,1.27,.24,.59);
  rasgo(.66,4.57,-4.65,0,1,.87,1.04,.9,.65);
  rasgo(-4.74,4.55,-4.65,0,1,.51,.77,.25,.73);
  rasgo(6.004,4.54,-.94,-1,0,.77,2.46,1.58,.47);
  rasgo(6.004,4.54,3.89,-1,0,.69,2.36,-.92,.57);
  rasgo(-5.934,4.55,-2.27,1,0,.96,2.91,1.31,.49);
  rasgo(-5.934,4.55,.76,1,0,.64,2.28,-.69,.62);
  rasgo(-5.934,4.55,4.81,1,0,1.78,2.91,1.33,.65);
  rasgo(-3.76,4.55,6.468,0,-1,1.76,2.47,.96,.53);
  rasgo(3.88,4.55,6.468,0,-1,1.29,2.19,1.03,.57);

  const g=new T.BufferGeometry();
  for(const [nome,dados,tamanho] of [["position",vertices,3],["pigmento",tintas,3],
    ["etapa",etapas,1],["movimento",movimento,3]])g.setAttribute(nome,new T.Float32BufferAttribute(dados,tamanho));
  const intensidade={value:0};
  const material=new T.ShaderMaterial({
    uniforms:{intensidade,deslocamento:{value:reduzido?0:1}},
    side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      attribute vec3 pigmento,movimento;
      attribute float etapa;
      uniform float intensidade,deslocamento;
      varying vec4 tinta;
      void main(){
        float abrindo=smoothstep(etapa,etapa+.12,intensidade);
        float soltando=smoothstep(etapa+.05,1.05,intensidade)*deslocamento;
        tinta=vec4(pigmento,abrindo);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position+movimento*soltando,1.);
      }`,
    fragmentShader:`
      varying vec4 tinta;
      void main(){
        gl_FragColor=tinta;
        #include <colorspace_fragment>
      }`
  });
  const pele=new T.Mesh(g,material);
  pele.name="Salão · matéria perdida";pele.raycast=()=>{};pele.visible=false;
  raiz.add(pele);
  return progresso=>{
    intensidade.value=progresso;pele.visible=progresso>.47;
  };
}
