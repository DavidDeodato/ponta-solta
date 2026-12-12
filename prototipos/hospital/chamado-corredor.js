import * as T from "../../demo/assets/three.module.min.js";

// Duas portas fechadas na parede em frente à saída do quarto. Em repouso,
// seus visores são idênticos. Só o posto à esquerda recebe o chamado.
export function criarChamadoCorredor(scene, canvas) {
  const pecas = [], apoio = new T.Object3D();
  const fonte = new T.Vector3(-3.22, 2.18, -5.50);
  function peca(x,y,z,w,h,d,cor) { pecas.push({x,y,z,w,h,d,cor}); }
  for (const x of [fonte.x, -1.39]) {
    peca(x, .995, -5.569, .78, 1.99, .13, "#615263");
    peca(x, .975, -5.489, .715, 1.93, .055, "#a18289");
    peca(x, .165, -5.453, .65, .22, .025, "#887c84");
    peca(x-.105, 1.52, -5.452, .257, .39, .026, "#685c69");
    peca(x-.105, 1.52, -5.434, .22, .34, .015, "#a6bbc0");
    peca(x+.227, 1.02, -5.442, .072, .18, .026, "#635961");
    peca(x+.18, 1.055, -5.401, .17, .032, .058, "#d1bfae");
    peca(x, 2.18, -5.56, .34, .105, .14, "#514653");
    peca(x, 2.18, -5.481, .276, .065, .025, "#a49189");
  }
  const geometria = new T.BoxGeometry(1,1,1);
  const portas = new T.InstancedMesh(geometria, new T.MeshLambertMaterial(), pecas.length);
  portas.name = "Portas do posto de chamada";
  pecas.forEach(({x,y,z,w,h,d,cor}, i) => {
    apoio.position.set(x,y,z); apoio.scale.set(w,h,d); apoio.updateMatrix();
    portas.setMatrixAt(i,apoio.matrix); portas.setColorAt(i,new T.Color(cor));
  });
  scene.add(portas);
  // A lente arredondada projeta um reflexo suave sobre o batente.
  // Um plano translúcido evita somar outra luz às duas vistas do headset.
  const lente=new T.SphereGeometry(1,12,6);
  const luz = new T.Mesh(lente, new T.MeshBasicMaterial({color:"#fff1b6",toneMapped:false}));
  luz.position.copy(fonte); luz.position.z = -5.46; luz.scale.set(.134,.029,.020);
  luz.name = "Chamado da porta esquerda"; luz.visible = false; scene.add(luz);
  const tela=document.createElement("canvas");tela.width=128;tela.height=128;
  const ctx=tela.getContext("2d");
  const halo=ctx.createRadialGradient(64,64,2,64,64,64);
  halo.addColorStop(0,"rgba(255,204,123,0.50)");
  halo.addColorStop(.44,"rgba(251,175,97,0.22)");
  halo.addColorStop(1,"rgba(245,165,90,0)");
  ctx.fillStyle=halo;ctx.fillRect(0,0,128,128);
  const mapa=new T.CanvasTexture(tela);mapa.colorSpace=T.SRGBColorSpace;
  const reflexo=new T.Mesh(new T.PlaneGeometry(.87,.47),
    new T.MeshBasicMaterial({map:mapa,transparent:true,depthWrite:false,toneMapped:false}));
  reflexo.position.set(fonte.x,fonte.y-.072,-5.462);
  reflexo.visible=false;scene.add(reflexo);
  let inicio = null, terminou = false;
  return {
    atualizar(pos,tempo,escolta,aoChamar) {
      if (terminou) return;
      if (inicio === null) {
        // O chamado só começa depois que a folha da porta deixa de ocultar o posto.
        if (!escolta || pos.z > -4.12 || pos.x < -4.0) return;
        inicio=tempo; canvas.dataset.chamadoCorredor="aceso"; aoChamar(fonte);
      }
      const ms=tempo-inicio;
      reflexo.visible=luz.visible=ms<420 || (ms>=680 && ms<1980);
      if(ms>=1980){terminou=true;canvas.dataset.chamadoCorredor="concluido";}
    },
    get foco(){return inicio!==null && !terminou ? fonte : null;}
  };
}
