import * as T from "../../../demo/assets/three.module.min.js";
import { criarModeloPessoa } from "./protagonista-modelo.js";
import { buildShop, buildWitness } from "../../../prototipos/cafe-memoria/padaria.js";
import { criarConjuntoMesa } from "../../../prototipos/cafe-memoria/salao-cafe.js";
import { criarCadeira, criarCasaco, criarComprovante } from "../../../prototipos/cafe-memoria/pecas-cafe.js";
import {
  criarAcucareiro, criarCadernoLapis, criarCelular, criarLivroAberto,
  criarLivroFechado, criarPortaGuardanapos, criarXicaraPires,
} from "../../../prototipos/cafe-memoria/mesa-v2.js";

// Each preset describes the first sightline, not a replacement for the object's transform.
// The scene focus comes from the hierarchy built by the game, including its animated pocket.
const itens = {
  livro:       { criar: criarLivroAberto,      p: [.28, .93], c: [-2.36, .85, .90] },
  fechado:     { criar: criarLivroFechado,     p: [-.4, .83], c: [1.15, .78, .88] },
  caderno:     { criar: criarCadernoLapis,     p: [.30, .92], c: [-1.72, .85, .84] },
  xicara:      { criar: criarXicaraPires,      p: [.34, .60], c: [.98, .64, .83] },
  guardanapos: { criar: criarPortaGuardanapos, p: [.52, .27], c: [.36, .51, .80] },
  acucareiro:  { criar: criarAcucareiro,       p: [.30, .40], c: [-1.77, .66, .73] },
  celular:     { criar: criarCelular,          p: [-.36, .90], c: [2.94, .96, .72] },
  cardapio:    { criar: () => criarConjuntoMesa("cardapio").children[0], p: [.28, .22], c: [-.48, .36, .87] },
  pedido:      { criar: () => criarConjuntoMesa("pedido").children[0],   p: [.3, .66], c: [3.04, .87, 1.12] },
  leitora:     { pessoa:true, p: [.15, .10], c: [-2.24, .25, 2.55] },
  cliente:     { pessoa:true, p: [.15, .10], c: [-2.79, .36, 2.52] },
  barista:     { pessoa:true, p: [.15, .10], c: [.82, .33, 2.05] },
  protagonista:{ pessoa:true, p: [.12, .06], c: [-.68, .12, 3.12] },
  cadeira:     { criar: criarCadeira,      p: [.62, .28], c: [1.05, .36, 2.25] },
  casaco:      { criar: criarCasaco,       p: [.25, .09], c: [.43, .21, 1.70] },
  comprovante: { criar: criarComprovante,  p: [.10, .05], c: [.23, .11, .65] },
};

function iluminar(cena) {
  const principal = new T.DirectionalLight(0xffe9d2, 1.82);
  principal.position.set(-3.5, 6, 4.5);
  const recorte = new T.DirectionalLight(0xf9c1c1, .72);
  recorte.position.set(4, 3, -3);
  cena.add(new T.HemisphereLight(0xfff3e4, 0xb298bd, 1.48), principal, recorte);
}

function textura(pintar) {
  const folha = document.createElement("canvas");
  folha.width = 128; folha.height = 128;
  const ctx = folha.getContext("2d");
  ctx.fillStyle = pintar(ctx);
  ctx.fillRect(0, 0, 128, 128);
  const mapa = new T.CanvasTexture(folha);
  mapa.colorSpace = T.SRGBColorSpace;
  return mapa;
}

export function criarVitrine(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: false, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  const camera = new T.PerspectiveCamera(39, 1, .002, 80);
  const estudio = new T.Scene();
  estudio.background = textura(ctx => {
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0,"#382936"); g.addColorStop(.64,"#655062"); g.addColorStop(1,"#705765");
    return g;
  });
  iluminar(estudio);
  const sombra = new T.Mesh(new T.PlaneGeometry(1,1), new T.MeshBasicMaterial({
    map: textura(ctx => {
      const g = ctx.createRadialGradient(64,64,1,64,64,63);
      g.addColorStop(0,"rgba(37,23,37,.68)"); g.addColorStop(.42,"rgba(37,23,37,.46)");
      g.addColorStop(.78,"rgba(37,23,37,.10)"); g.addColorStop(1,"rgba(37,23,37,0)");
      return g;
    }), transparent: true, depthWrite: false,
  }));
  sombra.rotation.x = -Math.PI / 2;
  estudio.add(sombra);
  const mira = new T.Scene(), cameraMira = new T.OrthographicCamera(0,1,1,0,.1,10);
  cameraMira.position.z = 1;
  const corMira = new T.MeshBasicMaterial({color: "#ff997a", depthTest: false, depthWrite: false});
  const contornoMira = new T.MeshBasicMaterial({color: "#613b45", transparent: true, opacity: .72, depthTest: false, depthWrite: false});
  const segmentos = Array.from({length:8}, () => {
    const barra = new T.Mesh(new T.PlaneGeometry(1,1), corMira);
    const contorno = new T.Mesh(barra.geometry, contornoMira);
    contorno.renderOrder=1; barra.renderOrder=2;
    corMira.transparent=true;
    mira.add(contorno,barra); return {barra,contorno};
  });
  const modelos = new Map();
  const alvo = new T.Vector3(), centro = new T.Vector3(), tamanho = new T.Vector3();
  let sala, marcos, testemunhaSala, protagonistaEstudio, cenaDeMovimento, testemunhaDoEstudio;
  let sujeito, modelo, limitesLocais, limitesPessoa;
  let id = "livro", modo = "peca", ativo = true, visivel = true, quadro = 0, movimento;
  let angulo = 0, altura = .5, distancia = 1, base = 1, largura = 0, pixelsAltura = 0;
  const clamp = T.MathUtils.clamp;

  function obterModelo(chave) {
    if (!modelos.has(chave)) {
      let obj;
      if (itens[chave].pessoa) {
        const pessoa = criarModeloPessoa(chave, invalidar);
        obj = pessoa.root;
        if (chave === "protagonista") protagonistaEstudio = pessoa;
      } else {
        obj = itens[chave].criar();
        obj.removeFromParent();
        obj.position.set(0, 0, 0);
        obj.rotation.set(0, 0, 0);
      }
      modelos.set(chave, obj);
    }
    return modelos.get(chave);
  }

  function montarSala() {
    sala = new T.Scene();
    sala.background = new T.Color("#c7afc6");
    buildShop(sala);
    testemunhaSala = buildWitness(sala, -.70);
    testemunhaSala.pose(4, false, true);
    testemunhaSala.ready?.then(invalidar);
    iluminar(sala);
    const grupos = sala.getObjectByName("Clientes e objetos de mesa");
    const leitora = grupos.getObjectByName("Cliente lendo");
    const leitura = grupos.getObjectByName("Mesa de leitura");
    const pedido = grupos.getObjectByName("Bandeja e croissant");
    const cardapio = grupos.getObjectByName("Cardápio e guardanapos");
    const xicaras = sala.getObjectsByProperty("name", obterModelo("xicara").name);
    const mesaCentral = new T.Vector3(.075,.879,-1.70);
    const naMesaCentral = xicaras.sort((a,b) =>
      a.getWorldPosition(new T.Vector3()).distanceToSquared(mesaCentral) - b.getWorldPosition(new T.Vector3()).distanceToSquared(mesaCentral))[0];
    // buildShop batches opaque meshes by material. The placement groups survive batching.
    marcos = {
      livro: leitora.getObjectByName(obterModelo("livro").name),
      fechado: leitura.getObjectByName(obterModelo("fechado").name),
      caderno: leitura.getObjectByName(obterModelo("caderno").name),
      xicara: naMesaCentral,
      guardanapos: cardapio.getObjectByName(obterModelo("guardanapos").name),
      acucareiro: pedido.getObjectByName(obterModelo("acucareiro").name),
      celular: pedido.getObjectByName(obterModelo("celular").name),
      cardapio: cardapio.children[0], pedido: pedido.children[0],
      leitora, cliente: grupos.getObjectByName("Cliente à mesa"), barista: grupos.getObjectByName("Barista do balcão"),
      protagonista: testemunhaSala.actor, cadeira: testemunhaSala.chair ?? sala.getObjectByName("Cadeira do encosto"),
      casaco: testemunhaSala.receipt.parent, comprovante: testemunhaSala.receipt,
    };
    for (const pessoa of [marcos.leitora, marcos.cliente, marcos.barista]) {
      pessoa?.userData.texturasProntas?.then(invalidar);
    }
  }

  function marcarSelecao() {
    camera.updateMatrixWorld();
    const emPose = itens[id].pessoa;
    const mundo = emPose ? limitesPessoa : limitesLocais;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const x of [mundo.min.x, mundo.max.x]) for (const y of [mundo.min.y, mundo.max.y]) for (const z of [mundo.min.z,mundo.max.z]) {
      const p = new T.Vector3(x,y,z);
      if (!emPose) p.applyMatrix4(sujeito.matrixWorld);
      p.project(camera);
      if (p.z < -1 || p.z > 1) return;
      const px = (1+p.x)*largura/2, py = (1+p.y)*pixelsAltura/2;
      minX=Math.min(minX,px); maxX=Math.max(maxX,px); minY=Math.min(minY,py); maxY=Math.max(maxY,py);
    }
    if (maxX < 0 || minX > largura || maxY < 0 || minY > pixelsAltura) return;
    const traco = clamp(Math.min(maxX-minX, maxY-minY)*.16, 6, 14);
    let i=0;
    for (const sx of [-1,1]) for (const sy of [-1,1]) {
      const x = sx < 0 ? minX-4 : maxX+4, y = sy < 0 ? minY-4 : maxY+4;
      for (const [px,py,w,h] of [[x-sx*traco/2,y,traco,2],[x,y-sy*traco/2,2,traco]]) {
        const {barra,contorno} = segmentos[i++];
        barra.position.set(px,py,0); barra.scale.set(w,h,1);
        contorno.position.copy(barra.position); contorno.scale.set(w+2,h+2,1);
      }
    }
    renderer.autoClear = false;
    renderer.render(mira,cameraMira);
    renderer.autoClear = true;
  }

  function limitesNoSalao() {
    sujeito.parent.updateWorldMatrix(true,false);
    // SkinnedMesh refreshes its inverse bind transform in updateMatrixWorld. Update it
    // before framing the very first render and after each change of skeletal pose.
    sujeito.updateMatrixWorld(true);
    const malha = sujeito.getObjectByProperty("isSkinnedMesh",true);
    if (!malha || !movimento) return new T.Box3().setFromObject(sujeito,true);
    // Skinned bounds must follow the posed vertices, particularly when the actor turns and walks.
    const caixa = new T.Box3(), ponto = new T.Vector3();
    const n = malha.geometry.attributes.position.count, passo = Math.max(1,Math.floor(n/520));
    for (let i=0; i<n; i+=passo) {
      malha.getVertexPosition(i,ponto).applyMatrix4(malha.matrixWorld);
      caixa.expandByPoint(ponto);
    }
    return caixa.expandByScalar(.024);
  }

  function centroAtual() {
    if (itens[id].pessoa && modo === "cena") {
      limitesPessoa = limitesNoSalao();
      limitesPessoa.getCenter(centro);
      if (id === "barista") centro.y += .47;
    } else if (modo === "cena") {
      const local = new T.Box3().setFromObject(modelo).getCenter(new T.Vector3());
      sujeito.localToWorld(centro.copy(local));
    }
    return centro;
  }

  function desenhar(tempo) {
    quadro = 0;
    if (!ativo || !visivel || !modelo || !largura || !pixelsAltura) return;
    if (movimento) {
      const t = Math.min(4, Math.max(0, (tempo - movimento.inicio) / 1000));
      if (movimento.investigacao) {
        if (modo === "cena") {
          testemunhaSala.pose(t, false, id !== "protagonista");
          if (id === "protagonista") alvo.copy(centroAtual()).add(movimento.desvio);
        } else {
          testemunhaDoEstudio.pose(t, false, false);
          sombra.position.x = testemunhaDoEstudio.actor.position.x;
          sombra.position.z = testemunhaDoEstudio.actor.position.z;
        }
      } else {
        const fase = t / 4;
        angulo = movimento.angulo + (modo === "cena"
          ? .45 * Math.sin(fase * Math.PI * 2)
          : Math.PI * 2 * (fase - Math.sin(fase * Math.PI * 2) / (Math.PI * 2)));
      }
      if (t >= 4) movimento = undefined;
    }
    const plano = distancia * Math.cos(altura);
    camera.position.set(alvo.x + plano * Math.sin(angulo), alvo.y + distancia * Math.sin(altura), alvo.z + plano * Math.cos(angulo));
    if (modo === "cena") {
      camera.position.x = clamp(camera.position.x, -5.82, 5.78);
      camera.position.z = clamp(camera.position.z, -4.15, 6.1);
      camera.position.y = clamp(camera.position.y, .12, 4.25);
    }
    camera.lookAt(alvo);
    renderer.render(modo === "cena" ? sala : estudio, camera);
    if (modo === "cena") marcarSelecao();
    if (movimento) invalidar();
  }
  function invalidar() {
    if (ativo && visivel && !quadro) quadro = requestAnimationFrame(desenhar);
  }
  function ajustar() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w && h && (w !== largura || h !== pixelsAltura)) {
      largura = w; pixelsAltura = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      cameraMira.right=w; cameraMira.top=h; cameraMira.updateProjectionMatrix();
      if (modelo) reiniciar();
    }
    invalidar();
  }
  function reiniciar() {
    if (!modelo) return;
    movimento = undefined;
    if (cenaDeMovimento) cenaDeMovimento.visible = false;
    modelo.visible = true;
    const config = itens[id];
    if (modo === "cena") testemunhaSala.pose(4, false, id !== "cadeira");
    else if (id === "protagonista") protagonistaEstudio.posarEmPe();
    const limites = new T.Box3().setFromObject(modelo);
    limitesLocais = limites;
    limites.getCenter(centro);
    limites.getSize(tamanho);
    if (modo === "cena") {
      [angulo, altura, base] = config.c;
      centroAtual();
    } else {
      [angulo, altura] = config.p;
      const meiaAbertura = T.MathUtils.degToRad(camera.fov * .5);
      const eixoMenor = Math.min(meiaAbertura, Math.atan(Math.tan(meiaAbertura) * camera.aspect));
      base = limites.getBoundingSphere(new T.Sphere()).radius / Math.sin(eixoMenor) * 1.13;
      sombra.position.set(centro.x,limites.min.y - Math.max(.0008,tamanho.length()*.004),centro.z);
      sombra.scale.set(Math.max(tamanho.x,tamanho.z*.3)*1.55,Math.max(tamanho.z,tamanho.x*.38)*1.6,1);
    }
    distancia = base;
    alvo.copy(centro);
    invalidar();
  }
  function verSalao() {
    if (modo !== "cena") return;
    movimento = undefined;
    alvo.set(-.04,1.15,-1.48);
    const olho = new T.Vector3(.23,2.43,5.82).sub(alvo);
    distancia = olho.length(); angulo = Math.atan2(olho.x,olho.z);
    altura = Math.asin(olho.y/distancia);
    invalidar();
  }
  function mostrar(chave, novoModo = "peca") {
    if (chave === "rapaz") chave = "protagonista";
    if (!Object.hasOwn(itens, chave)) throw new RangeError("Peça desconhecida: " + chave);
    if (modelo) modelo.removeFromParent();
    id = chave; modo = novoModo === "cena" ? "cena" : "peca";
    modelo = obterModelo(id);
    if (modo === "cena") {
      if (!sala) montarSala();
      sujeito = marcos[id];
      if (!sujeito) throw new Error("Peça ausente no salão: " + id);
    } else {
      sujeito = modelo;
      estudio.add(modelo);
    }
    reiniciar();
  }
  function zoom(fator) {
    if (!Number.isFinite(fator) || fator <= 0) return;
    distancia = clamp(distancia / fator, base * .24, modo === "cena" ? 6.5 : base * 3.4);
    invalidar();
  }
  function mover(dx, dz) {
    if (!Number.isFinite(dx) || !Number.isFinite(dz)) return;
    movimento = undefined;
    const escala = .15 * distancia;
    alvo.x += escala * (dx * Math.cos(angulo) - dz * Math.sin(angulo));
    alvo.z += escala * (-dx * Math.sin(angulo) - dz * Math.cos(angulo));
    invalidar();
  }
  function animar() {
    if (!modelo) return;
    if (id === "protagonista" && modo === "peca") {
      if (!cenaDeMovimento) {
        cenaDeMovimento = new T.Group();
        estudio.add(cenaDeMovimento);
        testemunhaDoEstudio = buildWitness(cenaDeMovimento,0);
        testemunhaDoEstudio.ready?.then(invalidar);
      }
      modelo.visible = false;
      cenaDeMovimento.visible = true;
      alvo.set(-.48,.84,.05);
      angulo = -.64; altura = .17;
      distancia = Math.max(base,3.1);
    }
    movimento = { inicio: performance.now(), angulo, desvio: alvo.clone().sub(centro),
      investigacao: id === "protagonista" || (modo === "cena" && ["casaco", "cadeira", "comprovante"].includes(id)) };
    invalidar();
  }
  function ativar(ligado) {
    ativo = Boolean(ligado);
    if (!ativo) { movimento = undefined; return; }
    ajustar();
  }

  const dedos = new Map();
  canvas.style.touchAction = "none";
  canvas.addEventListener("contextmenu", e => e.preventDefault());
  canvas.addEventListener("pointerdown", e => {
    if (!ativo) return;
    canvas.setPointerCapture(e.pointerId);
    dedos.set(e.pointerId, new T.Vector2(e.clientX, e.clientY));
    movimento = undefined;
  });
  canvas.addEventListener("pointermove", e => {
    const anterior = dedos.get(e.pointerId);
    if (!ativo || !anterior) return;
    const atual = new T.Vector2(e.clientX, e.clientY);
    const dx = atual.x - anterior.x, dy = atual.y - anterior.y;
    const outro = [...dedos].find(([idDedo]) => idDedo !== e.pointerId)?.[1];
    if (outro) {
      const antes = anterior.distanceTo(outro), depois = atual.distanceTo(outro);
      if (antes > 4 && depois > 4) zoom(depois / antes);
      mover(-dx / pixelsAltura, dy / pixelsAltura);
    } else if (e.shiftKey || e.buttons === 2) {
      mover(-dx / pixelsAltura * 5, dy / pixelsAltura * 5);
    } else {
      angulo -= dx * .009;
      altura = clamp(altura + dy * .008, modo === "cena" ? .04 : -.04, 1.51);
      invalidar();
    }
    dedos.set(e.pointerId, atual);
  });
  for (const evento of ["pointerup", "pointercancel", "lostpointercapture"]) {
    canvas.addEventListener(evento, e => dedos.delete(e.pointerId));
  }
  canvas.addEventListener("wheel", e => {
    if (!ativo) return;
    e.preventDefault();
    zoom(Math.exp(-clamp(e.deltaY, -300, 300) * .002));
  }, { passive: false });
  new ResizeObserver(ajustar).observe(canvas);
  new IntersectionObserver(([entrada]) => {
    visivel = entrada.isIntersecting;
    if (visivel) ajustar();
  }).observe(canvas);
  ajustar();
  return { mostrar, reiniciar, animar, ativar, ajustar, zoom, mover, verSalao };
}
