import * as T from "../../demo/assets/three.module.min.js";

// Dois registros fotográficos entram em coincidência enquanto a lupa lê a falha.
// Só as bordas são desenhadas: o detalhe observado permanece legível no centro.
function criarRegistro(scene, estado) {
  const lupa = scene.getObjectByName("Lupa do fragmento");
  const raiz = new T.Group();
  raiz.name = "Lupa · registro duplo";
  raiz.visible = false;
  scene.add(raiz);
  const vertices = [];
  function faixa(x0, y0, x1, y1) {
    vertices.push(x0,y0,0, x1,y0,0, x1,y1,0, x0,y0,0, x1,y1,0, x0,y1,0);
  }
  for (const x of [-1, 1]) {
    for (const y of [-1, 1]) {
      faixa(.19*x,.13*y,.12*x,.139*y);
      faixa(.181*x,.13*y,.19*x,.078*y);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  const folhas = [0xc197f8, 0x76f5ee].map(cor => {
    const folha = new T.Mesh(geo, new T.MeshBasicMaterial({
      color: cor, side: T.DoubleSide, depthWrite: false, transparent: true,
      forceSinglePass: true, toneMapped: false,
    }));
    folha.raycast = () => {};
    raiz.add(folha);
    return folha;
  });
  const origem = new T.Vector3(), direcao = new T.Vector3();
  return ativo => {
    const { alvo, t } = estado.olhar;
    const falha = alvo && (alvo.id === "relogio" || alvo.id === "vulto" ||
      (alvo.id === "maleta" && estado.tempo >= 1.6));
    raiz.visible = Boolean(ativo && lupa && falha && t < 1.18);
    if (!raiz.visible) return;
    const foco = T.MathUtils.smoothstep(t, 0, .8);
    const opacidade = T.MathUtils.smoothstep(t, 0, .12) * (1 - T.MathUtils.smoothstep(t, .82, 1.18));
    lupa.getWorldPosition(origem);
    direcao.copy(origem).sub(alvo.ponto);
    const distancia = direcao.length();
    // Traz as marcas para a superfície dianteira sem atravessar o plano do olho.
    raiz.position.copy(alvo.ponto).addScaledVector(direcao.normalize(), Math.min(.24, distancia * .32));
    raiz.lookAt(origem);
    raiz.scale.setScalar(T.MathUtils.clamp(distancia * .55, .48, 1.4));
    folhas.forEach((folha, i) => {
      const lado = i ? 1 : -1;
      folha.position.set(lado * (1-foco)*.072, -lado*(1-foco)*.025, i*.002);
      folha.rotation.z = lado * (1-foco)*.10;
      folha.material.opacity = opacidade * (i ? .94 : .72*(1-foco));
    });
  };
}

// Rastros de fotogramas na direção de onde a alça veio. Ao parar de puxar,
// cada impressão permanece no ponto registrado e desaparece sob a seguinte.
function criarTrilha(scene, estado) {
  const fita = scene.getObjectByName("Fita do tempo");
  const alca = fita?.children.find(o => o.geometry?.type === "SphereGeometry");
  if (!alca) return () => {};
  const slots = 9, vida = .34;
  const vertices = [], cores = [];
  function quad(x0, y0, x1, y1, cor) {
    vertices.push(x0,y0,0, x1,y0,0, x1,y1,0, x0,y0,0, x1,y1,0, x0,y1,0);
    for (let i=0; i<6; i++) cores.push(cor.r, cor.g, cor.b);
  }
  const papel = new T.Color(0xffdd8f), perfuracao = new T.Color(0xfff4d4);
  quad(-.008,-.017,.008,-.013,papel);
  quad(-.008,.013,.008,.017,papel);
  quad(-.010,-.017,-.006,.017,papel);
  quad(.006,-.017,.010,.017,papel);
  quad(-.002,-.008,.002,.008,perfuracao);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(cores, 3));
  const material = new T.MeshBasicMaterial({vertexColors:true, side:T.DoubleSide,toneMapped:false});
  const trilha = new T.InstancedMesh(geo, material, slots);
  trilha.name = "Fita · rastro de fotogramas";
  trilha.frustumCulled = false;
  trilha.visible = false;
  trilha.raycast = () => {};
  fita.add(trilha);
  const marcas = Array.from({length:slots}, () => ({ x:0, idade:vida, lado:1 }));
  const pose = new T.Object3D();
  let cursor = 0, anterior = alca.position.x, movendo = false;
  function carimbar(x, lado) {
    Object.assign(marcas[cursor], {x, idade:0, lado});
    cursor = (cursor+1)%slots;
  }
  return (dt, ativo) => {
    const arrasta = ativo && (estado.arrastandoPC || estado.seguros.has(alca));
    const x = alca.position.x, delta = x-anterior, passo = .018;
    if (arrasta && movendo && Math.abs(delta) >= passo) {
      const lado = Math.sign(delta), n = Math.floor(Math.abs(delta)/passo);
      for (let i=Math.max(1,n-slots+1); i<=n; i++) carimbar(anterior+i*passo*lado,lado);
      anterior += n*passo*lado;
    }
    if (!arrasta || !movendo) anterior = x;
    movendo = arrasta;
    let count = 0;
    for (const marca of marcas) {
      marca.idade = ativo ? marca.idade + dt : vida;
      if (marca.idade >= vida) continue;
      const u = marca.idade/vida;
      pose.position.set(marca.x, alca.position.y+.007+u*.048, alca.position.z+.053);
      pose.scale.setScalar(1-u*u);
      pose.rotation.set(-.36, marca.lado*.35, -marca.lado*u*.45);
      pose.updateMatrix();
      trilha.setMatrixAt(count++, pose.matrix);
    }
    trilha.count = count;
    trilha.visible = count > 0;
    if (count) trilha.instanceMatrix.needsUpdate = true;
  };
}

export function criarDetalhes({scene, investigacao, lote = 3}) {
  const registro = criarRegistro(scene, investigacao.estado);
  const trilha = lote >= 3 ? criarTrilha(scene, investigacao.estado) : null;
  return (dt, ativo = true) => {
    registro(ativo && lote >= 2);
    trilha?.(dt, ativo);
  };
}
