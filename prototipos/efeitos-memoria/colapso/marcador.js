import * as T from "../../../demo/assets/three.module.min.js";

// A etiqueta da descoberta chega ao caderno. A aba responde com duas fileiras
// de marcas, sem contar o que falta descobrir ou alterar as páginas.
function imprimir(g,pistas,falhas) {
  g.clearRect(0,0,800,152);
  function caixa(x,y,w,h,r,c){
    g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
  }
  caixa(1,2,798,150,[26,26,0,0],"#6b4251");
  caixa(7,8,786,144,[21,21,0,0],"#312237");
  g.strokeStyle="#805969";g.lineWidth=4;
  g.beginPath();g.moveTo(461,28);g.lineTo(461,133);g.stroke();
  g.textAlign="left";g.font="bold 50px sans-serif";
  g.fillStyle="#fff1dc";g.fillText("Pistas",37,71);
  g.fillStyle="#bbebee";g.fillText("Falhas",493,71);
  g.textAlign="right";g.font="bold 55px Consolas, monospace";
  g.fillText(falhas+"/3",764,71);
  g.fillStyle="#fff1dc";g.fillText(pistas+"/10",424,71);
  for(let i=0;i<10;i++){
    const x=37+i*39.6;
    caixa(x,97,31,29,6,i<pistas?"#ffe8c5":"#806979");
    if(i>=pistas)caixa(x+5,102,21,19,3,"#312237");
  }
  for(let i=0;i<3;i++){
    const x=538+i*92;
    g.save();g.translate(x,111);g.rotate(Math.PI/4);
    caixa(-16,-16,32,32,3,i<falhas?"#afe7e8":"#806979");
    if(i>=falhas)caixa(-10,-10,20,20,1,"#312237");
    g.restore();
  }
}

export function criarMarcador({scene,investigacao}) {
  const livro=scene.getObjectByName("Caderno do Téo");
  const paginas=livro?.children.find(o=>o.geometry?.type==="PlaneGeometry");
  const ler=livro?.getObjectByName("Ler caderno");
  const estado=investigacao.estado;
  const reduzido=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches??false;
  const papel=document.createElement("canvas");
  papel.width=800;papel.height=152;
  const tinta=papel.getContext("2d"),mapa=new T.CanvasTexture(papel);
  mapa.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshBasicMaterial({map:mapa,transparent:true,depthWrite:false,toneMapped:false,fog:false});
  const aba=new T.Mesh(new T.PlaneGeometry(),material);
  aba.name="Marcador de pistas e falhas";
  aba.renderOrder=22;aba.userData.imuneOnda=true;aba.raycast=()=>{};
  aba.visible=false;
  let p=estado.pistas.size,f=estado.falhas.size,idade=Infinity,fim=false;

  function recolher() {
    aba.visible=false;aba.removeFromParent();idade=Infinity;
  }

  function atualizar(dt,ativo=true) {
    if(fim || !livro || !paginas)return;
    const np=estado.pistas.size,nf=estado.falhas.size;
    const ganho=np>p || nf>f;
    p=np;f=nf;
    if(!ativo || estado.introAberta || !livro.visible || estado.terminou || estado.lendoPC) {
      if(aba.parent)recolher();
      return;
    }
    if(ganho){
      imprimir(tinta,p,f);mapa.needsUpdate=true;
      if(!aba.parent)livro.add(aba);
      idade=0;
    }
    if(!aba.parent)return;
    if(dt>0 && Number.isFinite(dt))idade+=dt;
    if(idade>=3.25){recolher();return}
    // Só a aba sobe. A margem inferior continua presa à lombada enquanto
    // o livro abre, fecha ou muda de mão. As páginas e o toque vêm primeiro.
    const fracao=paginas.visible?paginas.scale.x:0;
    const largura=Math.max(.156,.34*fracao);
    const altura=largura*152/800;
    // No PC a primeira aba do livro é o botão de leitura. Ancorar na
    // borda dele deixa toda a face clicável e as duas contagens expostas.
    const topo=ler?.visible?ler.position.y+ler.geometry.parameters.height/2:Math.max(.109,.128*fracao);
    const abre=T.MathUtils.smoothstep(idade,.38,.69);
    const fecha=T.MathUtils.smoothstep(idade,2.84,3.25);
    const t=abre*(1-fecha);
    aba.visible=t>.001;
    aba.position.set(0,topo+altura*(.5-(reduzido?0:1-t))-.002,ler?.visible?ler.position.z:-.002);
    aba.scale.set(largura,altura,1);
    material.opacity=t;
    material.depthTest=fracao<.9;
  }
  function encerrar() {
    if(fim)return;
    fim=true;recolher();
    aba.geometry.dispose();material.dispose();mapa.dispose();
  }
  return {atualizar,encerrar};
}
