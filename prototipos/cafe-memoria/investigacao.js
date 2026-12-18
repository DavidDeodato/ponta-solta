import { criarAjuda } from "../memoria/ajuda.js";
// Investigação dentro de uma memória (VR e PC) — fórmula usada em todas as memórias:
//   PERGUNTA → PISTAS EM CORRENTE → FALHAS DA MONTAGEM (lupa + fita) → CONCLUSÃO → GANCHO
// Cores fixas: DOURADO = ferramenta/ação · CIANO = original (verdade) · LILÁS = montagem da Central.
// Affordance em camadas: contorno ao chegar a mão (fisica.js) · poeira de memória em quem tem
// informação · pessoas olham para você · falhas "costuram" (piscam lilás) de vez em quando.
import * as T from "../../demo/assets/three.module.min.js";
import { completa } from "../efeitos-memoria/conclusao.js";
import { criarMaleta, criarComprovante } from "./pecas-cafe.js";
import { criarSons, vibrar } from "./sons-memoria.js";
import { PEGADAS, prepararObjetoLab, segurarPista } from "./pegadas-cafe.js";

const OURO = "#ffc94a", CIANO = "#5ff2ff", LILAS = "#c79bff", TINTA = "#2a2140", PAPEL = "#f3e7cf";
// No meio da fita o rapaz já se levantou. No fim, a prova é o movimento
// da alça no original, não a chegada de outra pessoa perto da mesa.
const SAIDA = 2.4, CHEGADA = 4.1;
const TEMPO_LUPA = .8;

// ---------- Conteúdo do Café (o que muda de uma memória para outra) ----------
const PISTAS = {
  xicaraTeo: { titulo: "Minha xícara", texto: "Escrito \"Téo\". Eu sentei na mesa 7." },
  placa4:    { titulo: "Mesa do rapaz", texto: "A mesa dele é a 4." },
  comanda:   { titulo: "Comanda da mesa 4", texto: "Mesa 4 · Rafael · coado · 15h38." },
  comandaTeo:{ titulo: "Minha comanda", texto: "Mesa 7 · Téo · dois coados · 15h31." },
  cracha:    { titulo: "Crachá caído", texto: "\"Manutenção · Estação\", turno das 16h. Nome riscado." },
  fala1:     { titulo: "O pedido", texto: "O barista confirmou o coado da mesa 4." },
  fala2:     { titulo: "A saída", texto: "O barista viu o rapaz sair sem levar nada." },
  voce:      { titulo: "A mão na alça", texto: "Quem ergueu a alça veio da mesa 7." },
  ordens:    { titulo: "Dentro da maleta", texto: "Ordens de serviço do portão de carga. Via original." },
  recibo:    { titulo: "Verso do recibo", texto: "Galeria da Estação · armário 12 · 17h." },
};
const FALHAS = {
  maleta:  { titulo: "A maleta", texto: "Ele saiu de mãos vazias. A maleta ficou na mesa." },
  vulto:   { titulo: "O homem na janela", texto: "Não havia ninguém lá fora. Foi o meu medo." },
  relogio: { titulo: "O relógio", texto: "Não eram 17h. Eram 15h40." },
};
const RESPOSTAS = [
  { texto: "Rafael levou a maleta.", motivo: "Ele me seguiu pra devolver o que era meu.", contra: "O barista viu Rafael sair. Ele levava alguma coisa?" },
  { texto: "Eu levei a maleta.", motivo: "Rafael queria recuperar o que deixou na mesa.", certa: true },
  { texto: "A maleta ficou no café.", motivo: "Rafael me seguiu por causa do crachá.", contra: "Se ficou na mesa, por que a alça subiu no fim da fita?" },
];

// ---------- utilidades de desenho ----------
function canvasTex(w, h) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  return { c, g: c.getContext("2d"), tex };
}
function painel(w, h, larguraM, { semProfundidade = true } = {}) {
  const { g, tex } = canvasTex(w, h);
  const mat = new T.MeshBasicMaterial({ map: tex, transparent: true, depthTest: !semProfundidade, depthWrite: false, side: T.DoubleSide });
  const mesh = new T.Mesh(new T.PlaneGeometry(larguraM, larguraM * h / w), mat);
  mesh.renderOrder = semProfundidade ? 20 : 5;
  return { mesh, g, w, h, desenhar(fn) { g.clearRect(0, 0, w, h); fn(g, w, h); tex.needsUpdate = true; } };
}
function caixa(g, x, y, w, h, r, fundo, borda, lw = 4) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fundo) { g.fillStyle = fundo; g.fill(); }
  if (borda) { g.strokeStyle = borda; g.lineWidth = lw; g.stroke(); }
}
function quebrar(g, texto, x, y, larg, linha, maxLinhas = 9) {
  const palavras = texto.split(" "); let atual = ""; let yy = y, n = 0;
  for (const p of palavras) {
    const teste = atual ? atual + " " + p : p;
    if (g.measureText(teste).width > larg && atual) { g.fillText(atual, x, yy); atual = p; yy += linha; if (++n >= maxLinhas) return yy; }
    else atual = teste;
  }
  if (atual) g.fillText(atual, x, yy);
  return yy + linha;
}
let auraTex;
function texAura() {
  if (auraTex) return auraTex;
  const { g, tex } = canvasTex(128, 128);
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, "rgba(255,255,255,.95)"); gr.addColorStop(.35, "rgba(255,255,255,.35)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return (auraTex = tex);
}
function aura(cor, tamanho, opacidade = .5) {
  const s = new T.Sprite(new T.SpriteMaterial({ map: texAura(), color: cor, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: opacidade }));
  s.scale.setScalar(tamanho); s.renderOrder = 8; s.raycast = () => {}; return s;
}
// Poeira de memória: partículas finas subindo em volta de quem ainda tem informação.
function criarPoeira(scene) {
  const N = 14, geo = new T.BufferGeometry(), pos = new Float32Array(N * 3), fase = [];
  for (let i = 0; i < N; i++) fase.push(Math.random() * 10, Math.random() * Math.PI * 2, .05 + Math.random() * .09);
  geo.setAttribute("position", new T.BufferAttribute(pos, 3));
  const mat = new T.PointsMaterial({ color: "#f4e9ff", size: .016, map: texAura(), transparent: true, opacity: .0, depthWrite: false, blending: T.AdditiveBlending });
  const pts = new T.Points(geo, mat); pts.frustumCulled = false; pts.raycast = () => {}; scene.add(pts);
  return {
    intensidade: 0, alvo: 0, centro: new T.Vector3(),
    atualizar(t, dt) {
      this.intensidade = T.MathUtils.lerp(this.intensidade, this.alvo, 1 - Math.exp(-3 * dt));
      mat.opacity = .85 * this.intensidade; pts.visible = this.intensidade > .02;
      mat.size = .014 + .01 * this.intensidade;
      for (let i = 0; i < N; i++) {
        const u = ((t * .18 + fase[i * 3]) % 1), a = fase[i * 3 + 1] + t * .4, r = fase[i * 3 + 2] * (1 + .6 * this.intensidade);
        pos[i * 3] = this.centro.x + Math.cos(a) * r; pos[i * 3 + 1] = this.centro.y - .02 + u * .32; pos[i * 3 + 2] = this.centro.z + Math.sin(a) * r;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

export function criarInvestigacao({ scene, rig, camera, witness, hands, canvas, renderer, fisica = null, cena = null, sons = criarSons() }) {
  const DURACAO = witness.duracao ?? 6;
  const estado = {
    tempo: 0, loop: true, pausaLoop: 0, tocouFita: false, corrigido: false, terminou: false, introAberta: true,
    pistas: new Set(), falhas: new Set(), descartadas: new Set(), respondida: false, lendoPC: false,
    fechos: [false, false], tampa: 0, aberta: false, reciboLido: false,
    seguros: new Map(), pc: null, arrastandoPC: false, versoPC: false,
    olhar: { alvo: null, t: 0 }, semProgresso: 0, nivelDica: 0, novidade: false,
    central: "Explore o café. O que você descobrir aparece aqui.",
    falouBarista: 0, tempoAnterior: 0, leituraRecibo: 0, instantes: {},
  };
  canvas.dataset.investigacao = "intro";
  canvas.dataset.errosHipotese = "0";
  const cabeca = new T.Vector3(), cabecaQ = new T.Quaternion(), frenteCab = new T.Vector3();
  const v = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), q = new T.Quaternion();
  const maleta = witness.maleta, { tampa, fechos } = maleta.userData;
  const reciboDentro = witness.receipt;
  const posMaleta = new T.Vector3(), posOriginal = new T.Vector3(), posCarregada = new T.Vector3();
  const posFantasma = new T.Vector3(), alcaOriginal = new T.Vector3();
  const alcaNaMesa = new T.Vector3(0, .03, .215).applyQuaternion(witness.qMesa).add(witness.naMesa);
  const P = cena?.pistas ?? {};

  // ---------- Fita do Tempo (perto da mesa 4) ----------
  const FITA = { x0: .52, x1: 1.12, y: 1.02, z: -.22 };
  const fita = new T.Group(); fita.name = "Fita do tempo"; scene.add(fita);
  const matEscuro = new T.MeshLambertMaterial({ color: 0x3a2a4a });
  const coluna = new T.Mesh(new T.CylinderGeometry(.025, .035, FITA.y - .02, 10), matEscuro);
  coluna.position.set((FITA.x0 + FITA.x1) / 2, (FITA.y - .02) / 2, FITA.z);
  const pe = new T.Mesh(new T.CylinderGeometry(.12, .14, .03, 16), matEscuro); pe.position.set(coluna.position.x, .015, FITA.z);
  const trilho = new T.Mesh(new T.BoxGeometry(FITA.x1 - FITA.x0 + .08, .03, .06), matEscuro);
  trilho.position.set(coluna.position.x, FITA.y - .02, FITA.z);
  const faixaTempo = new T.Mesh(new T.BoxGeometry(1, .012, .035), new T.MeshBasicMaterial({ color: LILAS }));
  faixaTempo.position.set(0, FITA.y + .001, FITA.z);
  fita.add(coluna, pe, trilho, faixaTempo);
  for (let i = 0; i <= 12; i++) {
    const tick = new T.Mesh(new T.BoxGeometry(.004, .02, .05), new T.MeshBasicMaterial({ color: i % 6 === 0 ? OURO : 0x9b86b8 }));
    tick.position.set(FITA.x0 + (FITA.x1 - FITA.x0) * i / 12, FITA.y + .006, FITA.z); fita.add(tick);
  }
  const alca = new T.Mesh(new T.SphereGeometry(.042, 18, 12), new T.MeshBasicMaterial({ color: OURO }));
  const alcaAura = aura(OURO, .22); alca.add(alcaAura); fita.add(alca);
  const placaFita = painel(512, 200, .42, { semProfundidade: false });
  placaFita.mesh.position.set(coluna.position.x, FITA.y + .17, FITA.z); fita.add(placaFita.mesh);
  let ultimoRotulo = "";
  function desenharPlacaFita() {
    const saiu = estado.falhas.has("maleta"), pegou = estado.pistas.has("voce");
    const rot = `${estado.tempo.toFixed(1)}-${estado.loop}-${saiu}-${pegou}`;
    if (rot === ultimoRotulo) return; ultimoRotulo = rot;
    placaFita.desenhar((g, w, h) => {
      caixa(g, 6, 6, w - 12, h - 12, 22, "rgba(29,22,40,.92)", OURO, 5);
      g.fillStyle = OURO; g.font = "bold 31px sans-serif"; g.textAlign = "left"; g.fillText("FITA DO TEMPO", 26, 52);
      g.textAlign = "right"; g.fillStyle = "#f3e6ff"; g.font = "bold 34px monospace";
      g.fillText((estado.loop ? "▶ " : "Ⅱ ") + tempoCurto(estado.tempo), w - 26, 52);
      const passo = (x, titulo, pronto, ativo) => {
        caixa(g, x, 74, 220, 64, 12, ativo ? "#53416b" : "#33293f", pronto ? CIANO : ativo ? OURO : "#705e83", 3);
        g.textAlign = "center"; g.font = "bold 29px sans-serif"; g.fillStyle = pronto ? CIANO : "#fff4dc";
        g.fillText((pronto ? "✓ " : "") + titulo, x + 110, 116);
      };
      passo(26, "A saída", saiu, estado.olhar.faixa === "saida");
      passo(266, "A alça", pegou, estado.olhar.faixa === "pega");
      g.fillStyle = "#eedfff"; g.font = "bold 26px sans-serif";
      g.fillText("◀    Deslize para rever    ▶", w / 2, 176);
    });
  }
  function posicionarAlca() {
    const u = estado.tempo / DURACAO;
    alca.position.set(FITA.x0 + (FITA.x1 - FITA.x0) * u, FITA.y + .03, FITA.z);
    faixaTempo.scale.x = Math.max(.001, (FITA.x1 - FITA.x0) * u);
    faixaTempo.position.x = FITA.x0 + faixaTempo.scale.x / 2;
  }

  // ---------- Lupa do fragmento ----------
  const lupa = new T.Group(); lupa.name = "Lupa do fragmento";
  const aro = new T.Mesh(new T.TorusGeometry(.07, .0065, 10, 48), new T.MeshBasicMaterial({ color: CIANO, transparent: true, depthWrite: false }));
  const vidro = new T.Mesh(new T.CircleGeometry(.066, 28), new T.MeshBasicMaterial({ color: CIANO, transparent: true, opacity: .18, side: T.DoubleSide, depthWrite: false }));
  const cabo = new T.Mesh(new T.CylinderGeometry(.012, .014, .11, 8), new T.MeshBasicMaterial({ color: 0x2b6f7a }));
  cabo.position.y = -.125;
  const brilhoLupa = aura(CIANO, .3);
  lupa.add(aro, vidro, cabo, brilhoLupa);
  const BERCO = new T.Vector3(FITA.x1 + .12, FITA.y + .1, FITA.z);
  lupa.position.copy(BERCO); scene.add(lupa); prepararObjetoLab(lupa, "lupa");
  // anel de progresso na lupa enquanto examina
  const anel = new T.Mesh(new T.RingGeometry(.075, .08, 64, 1, Math.PI / 2, -2 * Math.PI), new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, depthTest: false, side: T.DoubleSide }));
  anel.renderOrder = 22; lupa.add(anel);
  const selo = painel(400, 96, .14); selo.mesh.position.set(0, .11, 0); selo.mesh.visible = false; lupa.add(selo.mesh);
  function mostrarSelo(texto, cor) {
    selo.desenhar((g, w, h) => { caixa(g, 4, 4, w - 8, h - 8, 20, "rgba(20,16,30,.9)", cor, 5); g.fillStyle = cor; g.font = "bold 44px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(texto, w / 2, h / 2 + 2, w - 32); });
    selo.mesh.visible = true; selo.ate = relogio + 1.8;
  }

  // Maleta-fantasma ciano (original).
  const fantasma = criarMaleta();
  fantasma.name = "Maleta do fragmento";
  fantasma.userData.pasta?.removeFromParent();
  // A soma aditiva das faces apagava a alça. Preserve o volume e o contraste
  // das ferragens sob a tintura do fragmento, inclusive contra o tampo claro.
  const tintaFragmento = new T.Color("#09839a"), materiaisOriginais = new Map();
  function tingirFragmento(base) {
    if (!materiaisOriginais.has(base)) {
      const mat = base.clone();
      mat.color?.lerp(tintaFragmento, .58);
      mat.emissive?.setHex(0x073e47);
      materiaisOriginais.set(base, mat);
    }
    return materiaisOriginais.get(base);
  }
  fantasma.traverse(o => {
    if (!o.isMesh) return;
    o.material = Array.isArray(o.material) ? o.material.map(tingirFragmento) : tingirFragmento(o.material);
  });
  fantasma.visible = false; scene.add(fantasma);

  // ---------- Recibo na mão ----------
  const recibo = new T.Group(); recibo.name = "Recibo na mão";
  recibo.add(criarComprovante());
  const verso = painel(480, 760, .16, { semProfundidade: false });
  verso.mesh.rotation.y = Math.PI; verso.mesh.position.z = -.004; verso.mesh.material.transparent = false;
  verso.desenhar((g, w, h) => {
    g.fillStyle = "#ead3ad"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#2f2a5c"; g.textAlign = "center"; g.font = "italic bold 54px Georgia";
    g.save(); g.translate(w / 2, h / 2); g.rotate(-.06);
    g.fillText("Galeria da", 0, -150); g.fillText("Estação", 0, -80);
    g.font = "italic bold 70px Georgia"; g.fillText("armário 12", 0, 40);
    g.font = "italic bold 90px Georgia"; g.fillText("17h", 0, 160);
    g.restore();
  });
  recibo.add(verso.mesh); recibo.visible = false; scene.add(recibo);

  // ---------- Abertura. Os gestos são apresentados quando se tornam úteis. ----------
  const cartao = painel(1024, 480, .86);
  cartao.mesh.name = "Café da Estação · abertura";
  scene.add(cartao.mesh);
  let idadeIntro = 0, modoIntro = null;
  function desenharAbertura() {
    const xr = renderer.xr.isPresenting;
    if (xr === modoIntro) return;
    modoIntro = xr;
    cartao.desenhar((g, w, h) => {
      caixa(g, 8, 8, w - 16, h - 16, 34, "rgba(24,18,34,.96)", OURO, 6);
      g.textAlign = "left"; g.fillStyle = OURO; g.font = "bold 34px sans-serif";
      g.fillText("01   /   CAFÉ DA ESTAÇÃO", 54, 73);
      g.fillStyle = LILAS; g.font = "bold 32px sans-serif"; g.textAlign = "right";
      g.fillText("ÁUDIO DE TÉO", w - 54, 73);
      g.textAlign = "left"; g.fillStyle = "#f4e6ff"; g.font = "italic 53px Georgia";
      g.fillText("“Mano, acho que o cara do café", 54, 159, w - 108);
      g.fillText("veio atrás de mim.”", 54, 220);
      g.fillStyle = "#fff4dc"; g.font = "bold 58px sans-serif";
      g.fillText("Quem era o rapaz da mesa 4?", 54, 320, w - 108);
      caixa(g, 52, 360, w - 104, 76, 17, "#483446");
      g.textAlign = "center"; g.fillStyle = OURO; g.font = "bold 39px sans-serif";
      g.fillText(xr ? "Aperte um botão para investigar" : "Clique para investigar", w / 2, 412);
    });
  }
  function colocarCartao(mistura) {
    frenteCab.set(0, 0, -1).applyQuaternion(cabecaQ); frenteCab.y = 0;
    if (frenteCab.lengthSq() < 1e-4) frenteCab.set(0, 0, -1);
    frenteCab.normalize();
    v.copy(cabeca).addScaledVector(frenteCab, 1.15); v.y = cabeca.y - .12;
    cartao.mesh.position.lerp(v, mistura);
    cartao.mesh.lookAt(cabeca.x, cartao.mesh.position.y, cabeca.z);
  }

  // ---------- Etiqueta que voa até o caderno (feedback de pista) ----------
  const voos = [];
  function voarAteCaderno(origem, titulo, cor) {
    const p = painel(512, 110, .26);
    p.desenhar((g, w, h) => { caixa(g, 4, 4, w - 8, h - 8, 26, "rgba(20,16,30,.92)", cor, 5); g.fillStyle = cor; g.font = "bold 40px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(titulo, w / 2, h / 2 + 2, w - 30); });
    p.mesh.position.copy(origem).add(v.set(0, .18, 0)); scene.add(p.mesh);
    voos.push({ p, idade: 0, de: p.mesh.position.clone() });
  }

  // ---------- Caderno de Téo (fecha longe dos olhos, abre perto) ----------
  const livro = new T.Group(); livro.name = "Caderno do Téo"; scene.add(livro);
  const capa = new T.Mesh(new T.BoxGeometry(.17, .22, .012), new T.MeshLambertMaterial({ color: "#5a2d3a" }));
  const capaTitulo = painel(340, 440, .15, { semProfundidade: false });
  capaTitulo.desenhar((g, w, h) => {
    g.fillStyle = "#5a2d3a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#e6b54a"; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = "#f3d9a0"; g.textAlign = "center"; g.font = "italic bold 44px Georgia"; g.fillText("Caderno", w / 2, 170); g.fillText("do Téo", w / 2, 225);
    g.font = "26px sans-serif"; g.fillText("chegue perto para ler", w / 2, 380);
  });
  capaTitulo.mesh.position.z = .0065;
  capa.add(capaTitulo.mesh);
  const luzNovidade = aura(OURO, .12, .0); luzNovidade.position.set(.06, .08, .02); capa.add(luzNovidade);
  const paginas = painel(1400, 1000, .36);       // aberto: duas páginas lado a lado
  paginas.mesh.material.depthTest = false; paginas.mesh.renderOrder = 23;
  const abaLivro = painel(480, 80, .192);
  abaLivro.mesh.name = "Ler caderno";
  abaLivro.mesh.position.set(-.082, .144, .011); abaLivro.mesh.renderOrder = 24;
  livro.add(capa, paginas.mesh, abaLivro.mesh);
  const ajuda = criarAjuda(canvas);
  function ampliarCaderno(ativo) {
    abaLivro.mesh.position.x = ativo ? 0 : -.082;
    abaLivro.mesh.scale.setScalar(ativo ? .72 : 1);
    if (estado.lendoPC && !ativo) {
      ajuda.recolher();
      desenharCaderno();
    }
    estado.lendoPC = ativo;
    canvas.dataset.caderno = ativo ? "aberto" : "canto";
    abaLivro.desenhar((g, w, h) => {
      caixa(g, 5, 5, w - 10, h - 10, 17, "#35223a", OURO, 5);
      g.textAlign = "center"; g.fillStyle = "#ffdf91"; g.font = "bold 46px sans-serif";
      g.fillText(ativo ? "Fechar caderno  ×" : "Ler caderno  +", w / 2, 56);
    });
  }
  ampliarCaderno(false);
  prepararObjetoLab(livro, "caderno");
  // Casas das ferramentas: lupa e caderno flutuam ao lado da fita. Ao pegar, fica uma sombra
  // no lugar (dá para devolver ali); soltos longe, ficam flutuando onde foram deixados.
  const CASA_LIVRO = new T.Vector3(FITA.x0 - .22, FITA.y + .22, FITA.z);
  const parada = { livro: CASA_LIVRO.clone(), lupa: BERCO.clone() };
  const matSombra = new T.MeshBasicMaterial({ color: LILAS, transparent: true, opacity: .22, depthWrite: false, blending: T.AdditiveBlending });
  const sombraLivro = new T.Mesh(new T.BoxGeometry(.17, .22, .012), matSombra);
  sombraLivro.add(new T.LineSegments(new T.EdgesGeometry(sombraLivro.geometry), new T.LineBasicMaterial({ color: LILAS, transparent: true, opacity: .7 })));
  sombraLivro.position.copy(CASA_LIVRO);
  const sombraLupa = new T.Mesh(new T.TorusGeometry(.07, .011, 8, 28), matSombra);
  sombraLupa.position.copy(BERCO);
  for (const m of [sombraLivro, sombraLupa]) { m.visible = false; m.raycast = () => {}; m.renderOrder = 6; scene.add(m); }
  livro.position.copy(CASA_LIVRO);
  let abertura = 0;                               // 0 fechado · 1 aberto
  const botoesResp = [];                          // regiões clicáveis nas páginas (uv)

  function tempoCurto(t) { return t.toFixed(1).replace(".", ",") + " s"; }
  function podeResponder() {
    return ["placa4", "comanda", "cracha", "voce", "fala2"].every(id => estado.pistas.has(id)) && estado.falhas.has("maleta");
  }

  function dicasManuais() {
    if (estado.introAberta || completa(estado)) return null;
    const alvo = sugestao();
    if (!alvo) return null;
    if (podeResponder() && !estado.respondida)
      return [alvo.pergunta, "De qual mesa veio a mão? Confira o nome na xícara da mesa 7."];
    return [alvo.pergunta, alvo.dica];
  }
  function desenharCaderno() {
    const apoio = ajuda.consultar(dicasManuais());
    botoesResp.length = 0;
    paginas.desenhar((g, w, h) => {
      // duas folhas
      caixa(g, 10, 10, w / 2 - 14, h - 20, 18, PAPEL, "#b99a6a", 4);
      caixa(g, w / 2 + 4, 10, w / 2 - 14, h - 20, 18, PAPEL, "#b99a6a", 4);
      g.strokeStyle = "rgba(90,120,170,.25)"; g.lineWidth = 2;
      for (let y = 140; y < h - 30; y += 46) { g.beginPath(); g.moveTo(30, y); g.lineTo(w / 2 - 20, y); g.moveTo(w / 2 + 24, y); g.lineTo(w - 24, y); g.stroke(); }
      // --- Página esquerda: Central + perguntas com lacunas
      g.textAlign = "left";
      caixa(g, 30, 26, w / 2 - 60, 100, 14, "rgba(42,33,64,.92)", estado.novidade ? OURO : "#6a5a86", 4);
      g.fillStyle = LILAS; g.font = "bold 23px sans-serif"; g.fillText(apoio.texto ? "AJUDA SOLICITADA" : completa(estado) ? "MEMÓRIA RECONSTRUÍDA" : "CENTRAL", 48, 53);
      g.fillStyle = "#fff4dc"; g.font = "bold 26px sans-serif"; quebrar(g, apoio.texto || estado.central, 48, 84, w / 2 - 100, 29, 2);
      let y = 172;
      const linha = (rot, val, ok) => {
        g.font = "bold 30px Georgia"; g.fillStyle = TINTA; g.fillText(rot, 50, y);
        const lx = 50 + g.measureText(rot).width + 10;
        g.font = ok ? "italic bold 32px Georgia" : "30px Georgia"; g.fillStyle = ok ? "#1f5fa8" : "#9b8a74";
        g.fillText(ok ? val : "_______", lx, y, w / 2 - lx - 30); y += 46;
      };
      const titulo = (t, resolvida) => {
        g.font = "bold 32px Georgia"; g.fillStyle = resolvida ? "#2f7a55" : TINTA;
        g.fillText((resolvida ? "✓ " : "• ") + t, 40, y, w / 2 - 80); y += 50;
      };
      const s = estado.pistas, f = estado.falhas;
      const nome = s.has("comanda") && s.has("placa4");
      const trab = s.has("cracha");
      titulo("Quem é o rapaz da mesa 4?", nome && trab);
      linha("Nome:", "Rafael", nome); linha("Trabalho:", "manutenção da estação", trab);
      y += 14;
      const ficou = f.has("maleta"), levou = s.has("voce");
      titulo(`A maleta na fita    ${Number(ficou) + Number(levou)}/2`, ficou && levou);
      linha("Na montagem", "ele levou a maleta", true);
      const momento = (instante, rotulo, texto, visto) => {
        const tempo = estado.instantes[instante];
        const carimbo = visto && tempo != null ? tempoCurto(tempo) : rotulo;
        linha(carimbo, texto, visto);
      };
      momento("saida", "Na saída", "Ele saiu de mãos vazias.", ficou);
      momento("pega", "No fim", estado.respondida ? "Eu ergui a maleta." : "A mão veio da mesa 7.", levou);
      y += 14;
      const q3 = podeResponder();
      titulo("Por que Rafael me seguiu?", estado.respondida);
      if (q3 && !estado.respondida) {
        g.font = "28px sans-serif"; g.fillStyle = "#6b5a45"; g.fillText("Escolha uma resposta na outra página.", 50, y); y += 46;
      } else if (estado.respondida) linha("", "Queria a maleta de volta.", true);
      else if (ficou && levou && !s.has("fala2")) linha("", "Preciso ouvir o barista sobre a saída.", true);
      else linha("Minha hipótese", "", false);
      y += 14;
      titulo("Meu pedido", s.has("xicaraTeo") && s.has("comandaTeo"));
      linha("Na xícara", "Téo · mesa 7", s.has("xicaraTeo"));
      linha("Na comanda", "dois coados · 15h31", s.has("comandaTeo"));
      if (estado.reciboLido) {
        caixa(g, 36, 798, 624, 150, 12, "#eee0be", "#92652e", 3);
        g.font = "bold 27px sans-serif"; g.fillStyle = "#75451a"; g.fillText("VERSO DO RECIBO", 56, 838);
        g.font = "italic bold 36px Georgia"; g.fillStyle = "#2f2a5c";
        g.fillText("Galeria da Estação", 56, 884);
        g.fillText("Armário 12 · 17h", 56, 926);
      } else {
        y += 14;
        titulo("O que o barista viu?", s.has("fala2"));
        linha("Pedido", "um coado na mesa 4", s.has("fala1"));
        linha("Na saída", "“Largou tudo na mesa.”", s.has("fala2"));
      }
      // --- Página direita: pistas + falhas (+ respostas)
      const x0 = w / 2 + 34, larg = w / 2 - 70;
      g.font = "bold 30px Georgia"; g.fillStyle = TINTA; g.fillText(`Pistas ${estado.pistas.size}/${Object.keys(PISTAS).length}`, x0, 62);
      g.textAlign = "right"; g.fillStyle = estado.falhas.size === 3 ? "#1f7a8a" : TINTA;
      g.fillText(`Falhas da Central ${estado.falhas.size}/3`, w - 40, 62); g.textAlign = "left";
      caixa(g, x0, 872, larg, 97, 14, "#276469");
      g.fillStyle = "#fff4dc"; g.font = "bold 34px sans-serif";
      g.fillText(apoio.acao || "Autonomia", x0 + 20, 915);
      g.font = "bold 27px sans-serif";
      g.fillText(apoio.resumo + " · só ajuda solicitada", x0 + 20, 951, larg - 40);
      if (apoio.acao) botoesResp.push({ i: -1, u0: x0/w, u1: (x0+larg)/w, v0: .031, v1: .128 });
      let yy = 110;
      const pendente = estado.respondida && !estado.reciboLido && falhaParaInvestigar();
      if (pendente) {
        g.fillStyle = "#345f70"; g.font = "italic 26px Georgia";
        yy = quebrar(g, pendente.pergunta ?? pendente.dica, x0, yy, larg, 32, 2) + 20;
      }
      if (q3 && !estado.respondida) {
        g.font = "bold 32px Georgia"; g.fillStyle = TINTA; g.fillText("Quem levou a maleta?", x0, yy); yy += 26;
        RESPOSTAS.forEach((r, i) => {
          const by = yy + 16 + i * 110;
          const descartada = estado.descartadas.has(i);
          caixa(g, x0, by, larg, 90, 16, descartada ? "#ebd3be" : "#f8df9c", descartada ? "#a54d34" : "#c08a1a", 4);
          g.fillStyle = descartada ? "#84361f" : TINTA; g.font = "bold 32px sans-serif";
          g.fillText(r.texto, x0 + 24, by + 38, larg - 74);
          g.font = "26px sans-serif";
          g.fillText(r.motivo, x0 + 24, by + 72, larg - 74);
          if (descartada) g.fillText("×", x0 + larg - 46, by + 56);
          botoesResp.push({ i, u0: x0 / w, u1: (x0 + larg) / w, v0: 1 - (by + 90) / h, v1: 1 - by / h });
        });
        yy += 16 + 3 * 110 + 20;
      }
      const lista = [...[...estado.falhas].map(id => ({ ...FALHAS[id], falha: true })).reverse(), ...[...estado.pistas].map(id => PISTAS[id]).reverse()];
      // Quando o espaço diminui, conservar cada prova em uma linha.
      // Assim um achado novo não empurra a primeira pista para fora da folha.
      const passo = Math.floor((858 - yy) / Math.max(1, lista.length));
      for (const item of lista) {
        if (passo < 110) {
          g.fillStyle = item.falha ? "#165f75" : "#744209";
          g.font = "bold 27px sans-serif"; g.fillText(item.falha ? "◆" : "●", x0, yy + 8);
          g.font = "bold 28px Georgia"; g.fillText(item.texto, x0 + 34, yy + 8, larg - 36);
          yy += Math.min(passo, 70);
          continue;
        }
        g.font = "bold 26px sans-serif"; g.fillStyle = item.falha ? "#1f7a8a" : "#7a4b14";
        g.fillText((item.falha ? "◆ FALHA · " : "● ") + item.titulo, x0, yy + 6); yy += 34;
        g.font = "26px Georgia"; g.fillStyle = TINTA; yy = quebrar(g, item.texto, x0 + 22, yy + 4, larg - 30, 32, 2) + 6;
      }
      if (!lista.length) { g.font = "italic 28px Georgia"; g.fillStyle = "#9b8a74"; quebrar(g, "Nada anotado ainda. Objetos com poeira brilhante guardam informação: pegue e olhe de perto.", x0, yy + 20, larg, 36); }
    });
  }
  desenharCaderno();
  function anotar(texto, { novidade = true, audivel = true } = {}) {
    estado.central = texto; estado.novidade = novidade; desenharCaderno();
    if (audivel) sons.central(); vibrarMao("left", .35, 50);
  }
  function progresso() { estado.semProgresso = 0; estado.nivelDica = 0; }

  // ---------- Fluxo de descobertas ----------
  function ganharPista(id, origem) {
    if (estado.pistas.has(id)) return false;
    estado.pistas.add(id); progresso();
    sons.pista(); vibrarTodas(.6, 80);
    if (id !== "recibo" && id !== "fala1" && id !== "fala2") voarAteCaderno(origem ?? cabeca, "+ " + PISTAS[id].titulo, OURO);
    reagir(id); desenharCaderno();
    canvas.dataset.pistas = [...estado.pistas].join(",");
    atualizarDesfecho();
    return true;
  }
  function ganharFalha(id, origem) {
    if (estado.falhas.has(id)) return false;
    estado.falhas.add(id); progresso();
    sons.glitch(); estado.somPista = relogio + .35; vibrarTodas(.8, 120);
    voarAteCaderno(origem ?? cabeca, `FALHA ${estado.falhas.size}/3 · ${FALHAS[id].titulo}`, CIANO);
    if (id === "maleta") estado.corrigido = true;
    reagir(id); desenharCaderno();
    canvas.dataset.falhas = [...estado.falhas].join(",");
    atualizarDesfecho();
    return true;
  }
  // A Central comenta cada descoberta e aponta o próximo "porquê".
  function reagir(id) {
    const s = estado.pistas, f = estado.falhas;
    const nome = s.has("comanda") && s.has("placa4");
    const txt = {
      xicaraTeo: s.has("comandaTeo") ? "A xícara confirma a comanda. Você estava na mesa 7." : "Téo, mesa 7. Sua comanda ainda está no balcão?",
      placa4: nome ? "A mesa bate com a comanda. O rapaz é Rafael." : "Mesa 4. De quem é a comanda desse número?",
      comanda: nome ? "Rafael pediu um coado na mesa 4 às 15h38." : "Rafael, mesa 4. É a mesa do rapaz?",
      comandaTeo: s.has("comanda") ? "Você pediu às 15h31. Rafael, sete minutos depois." : "Mesa 7. Você pediu dois coados às 15h31.",
      cracha: nome ? "O turno de Rafael começava às 16h. Que horas eram?" : "Um crachá da manutenção. De quem era a cadeira?",
      fala1: s.has("comanda") ? "O barista reconheceu o pedido da mesa 4." : "Qual comanda do balcão tem o nome do rapaz?",
      fala2: f.has("maleta") ? "O barista confirma o que você viu na saída." : "“Largou tudo na mesa.” E a maleta que eu mostrei?",
      voce: f.has("maleta") ? "A mão veio da mesa 7. Quem estava sentado ali?" : "A alça subiu. Volte à saída do rapaz na fita.",
      maleta: s.has("voce") ? "Rafael já tinha saído quando a alça subiu." : "Ele saiu de mãos vazias. E a alça no fim da fita?",
      vulto: "O vulto sumiu. Quem você achava que estava ali?",
      relogio: s.has("comanda") ? "15h40. Só dois minutos depois do pedido de Rafael." : "Os ponteiros pararam em 15h40. De onde vieram as 17h?",
      recibo: "Galeria da Estação. Armário 12, às 17h.",
    }[id];
    if (f.has("maleta") && s.has("voce") && s.has("comanda") && !s.has("fala2"))
      anotar("O que o barista viu? Volte ao balcão e olhe para ele.");
    else if (txt) anotar(txt);
    if (podeResponder() && !estado.respondida && !estado.chamouCaderno) {
      estado.chamouCaderno = true;
      voarAteCaderno(posMaleta, "Hipótese no caderno", OURO);
    }
  }
  function responder(i) {
    if (i === -1) {
      ajuda.pedir(dicasManuais());
      desenharCaderno();
      return;
    }
    if (estado.respondida || !podeResponder()) return;
    const r = RESPOSTAS[i];
    ajuda.recolher();
    if (!r.certa) {
      estado.descartadas.add(i);
      canvas.dataset.errosHipotese = String(estado.descartadas.size);
      sons.erro(); vibrarTodas(.2, 60); anotar(r.contra, { audivel: false });
      return;
    }
    estado.respondida = true; progresso(); sons.pista(); vibrarTodas(.7, 90);
    anotar("O que havia na maleta? Solte os dois fechos na mesa 4.");
    voarAteCaderno(posMaleta, "RESPOSTA ✓", CIANO);
  }
  function abrirFecho(i) {
    if (!estado.respondida) {
      anotar(podeResponder() ? "Quem levou a maleta? Escolha uma hipótese no caderno." : sugestao()?.dica ?? "Compare dois momentos com a lupa.");
      sons.erro(); return;
    }
    if (estado.fechos[i]) return;
    estado.fechos[i] = true; progresso(); sons.tique(); sons.pegar(); vibrarTodas(.5, 40);
    anotar(estado.fechos.every(Boolean) ? "Os fechos abriram. Levante a tampa." : "Um fecho aberto. Falta o outro.");
  }
  function checarTampa() {
    if (!estado.aberta && estado.tampa > 1.15) {
      estado.aberta = true; estado.tampa = Math.max(estado.tampa, 1.9); sons.soltar();
      ganharPista("ordens", posMaleta); anotar("Ordens de serviço... e um recibo dobrado por cima. Pegue o recibo.");
    }
  }
  function lerRecibo() {
    if (estado.reciboLido) return;
    estado.reciboLido = true; ganharPista("recibo", recibo.position);
  }
  function atualizarDesfecho() {
    if (!estado.reciboLido || estado.terminou) return;
    if (completa(estado)) {
      estado.terminou = true;
      if (estado.lendoPC) ampliarCaderno(false);
      estado.somPista = 0;
      anotar("Galeria da Estação · armário 12 · 17h.", { audivel: false, novidade: false });
      canvas.dataset.investigacao = "concluida";
      sons.concluir();
      return;
    }
    const pista = sugestao();
    if (pista) anotar(pista.pergunta ?? pista.dica, { audivel: false });
  }
  function vibrarTodas(i, ms) { for (const h of maos()) if (h.source) vibrar(h.source, i, ms); }
  function vibrarMao(lado, i, ms) { for (const h of maos()) if (h.side === lado && h.source) vibrar(h.source, i, ms); }
  function maos() { return hands?.estados?.() ?? []; }

  // Pose das ferramentas na mão, sempre a partir do CONTROLE e da cabeça (independe de como a
  // pegada foi montada no lab): lupa com o vidro para onde o controle aponta e o aro em cima;
  // caderno à frente da mão, virado para o rosto, levemente inclinado como quem lê.
  const _m4 = new T.Matrix4(), _up = new T.Vector3(0, 1, 0), _incl = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -.25);
  function alinharLupa(h, obj = lupa) {
    const cima = v2.set(0, 1, 0).applyQuaternion(h.mira);
    obj.quaternion.copy(h.mira);
    obj.position.copy(h.palma ?? h.midpoint).addScaledVector(cima, .125)
      .add(v3.set(0, 0, -.02).applyQuaternion(h.mira));
  }
  function alinharLivro(h, obj = livro) {
    const frente = v3.set(0, 0, -1).applyQuaternion(h.mira ?? h.quat);
    const centro = v2.copy(h.palma ?? h.midpoint).addScaledVector(frente, .06).add(_up.clone().multiplyScalar(.1));
    obj.quaternion.setFromRotationMatrix(_m4.lookAt(cabeca, centro, _up)).multiply(_incl);
    obj.position.copy(centro);
  }
  function explicarLupa() {
    if (estado.explicouLupa) return;
    estado.explicouLupa = true;
    anotar("O ciano mostra o original. Mire na mesa 4 e acompanhe a fita.");
  }
  function chamarFita() {
    if (estado.tocouFita) return;
    estado.chamaFita = relogio + 4; sons.tique(); estado.somFita = relogio + .22;
  }
  function comecar() {
    if (!estado.introAberta) return;
    estado.introAberta = false; cartao.mesh.visible = false;
    sons.destravar(); sons.ambiente(true); sons.tique();
    canvas.dataset.investigacao = "explorando";
    anotar(renderer.xr.isPresenting ? "Pegue a placa da mesa 4 com o botão lateral. Veja seu caderno." : "Clique na placa da mesa 4. Clique no caderno para ampliar.");
  }
  desenharAbertura();
  colocarCartao(1);

  // ---------- Objetos com informação (exame = segurar perto) ----------
  const examinaveis = [
    { id: "xicaraTeo", obj: P.xicaraTeo },
    { id: "placa4", obj: P.placa4 },
    { id: "comanda", obj: P.comandaRafael },
    { id: "comandaTeo", obj: P.comandaTeo },
    { id: "cracha", obj: P.cracha },
    ...(P.comandas ?? []).filter(o => o !== P.comandaRafael && o !== P.comandaTeo).map(o => ({ id: null, obj: o, nada: "Não é a comanda da mesa 4." })),
  ].filter(e => e.obj);
  for (const e of examinaveis) e.poeira = e.id ? criarPoeira(scene) : null;
  const poeiraMaleta = criarPoeira(scene);
  const poeiraDica = criarPoeira(scene);
  function segurado(obj) { return fisica?.segurando?.(obj) ?? null; }

  // ---------- Falhas: alvos da lupa ----------
  const corpoTeo = (witness.focosTeo ?? []).map(osso => ({
    id: "maleta", ponto: new T.Vector3(), osso, raio: .13
  }));
  const alvosLupa = () => [
    { id: "maleta", ponto: posOriginal, raio: .3 },
    !estado.corrigido && estado.tempo >= 1.6 && estado.tempo <= CHEGADA && { id: "maleta", ponto: posCarregada, raio: .3 },
    estado.tempo > CHEGADA && { id: "maleta", ponto: posFantasma, raio: .3 },
    ...(estado.tempo > CHEGADA && !estado.respondida ? corpoTeo : []),
    cena?.pontos?.vulto && { id: "vulto", ponto: cena.pontos.vulto, raio: .5 },
    cena?.pontos?.relogio && { id: "relogio", ponto: cena.pontos.relogio, raio: .3 },
    P.placa4 && { id: "confere", ponto: P.placa4.getWorldPosition(new T.Vector3()), raio: .2 },
    P.xicaraTeo && { id: "confere", ponto: P.xicaraTeo.getWorldPosition(new T.Vector3()), raio: .2 },
    { id: "confere", ponto: witness.actor.getWorldPosition(new T.Vector3()).setY(1.2), raio: .15 },
  ].filter(Boolean);
  const lupaNaMao = () => estado.seguros.has(lupa) || estado.pc === lupa;
  const comPose = obj => estado.seguros.get(obj)?.frameReady !== false;
  function alvoDaLupa() {
    if (!lupaNaMao() || !comPose(lupa) || estado.terminou || estado.lendoPC) return null;
    const L = lupa.position; let melhor = null, dMelhor = Infinity;
    v.set(0, 0, -1).applyQuaternion(lupa.quaternion);
    frenteCab.set(0, 0, -1).applyQuaternion(cabecaQ);
    for (const a of alvosLupa()) {
      // (1) a lupa está entre o olho e o alvo, ou (2) a lupa aponta para o alvo
      v2.subVectors(a.ponto, cabeca); const comp = v2.length(); v2.normalize();
      if (v2.dot(frenteCab) <= 0) continue;
      const t = v3.subVectors(L, cabeca).dot(v2);
      let d = Infinity;
      if (t > .05 && t < comp) d = v3.addScaledVector(v2, -t).length() / Math.max(.3, t) * comp;  // distância no alvo
      v3.subVectors(a.ponto, L); const dist = v3.length(); v3.normalize();
      const ang = Math.acos(T.MathUtils.clamp(v.dot(v3), -1, 1));
      const angAbs = Math.min(ang, Math.PI - ang);
      if (angAbs < 1.2) d = Math.min(d, Math.tan(angAbs) * dist);   // só o que está na frente da lupa
      if (a.id === "confere") d += 10;    // falhas sempre têm prioridade sobre o "confere"
      if (d - (a.id === "confere" ? 10 : 0) < a.raio + .25 && d < dMelhor) { melhor = a; dMelhor = d; }
    }
    return melhor;
  }

  // ---------- Ações de mão (VR) ----------
  const anteriorFechada = new WeakMap();
  function pontoTampa(dest) { return tampa.localToWorld(dest.set(0, .045, .3)); }
  const PEGAVEIS = () => [
    { obj: alca, ponto: alca.position, raio: .12 },
    { obj: lupa, ponto: lupa.position, raio: .16 },
    !estado.introAberta && { obj: livro, ponto: livro.position, raio: .2 },
    estado.aberta && !estado.reciboLido && { obj: recibo, ponto: reciboDentro.getWorldPosition(new T.Vector3()), raio: .14 },
    estado.fechos.every(Boolean) && !estado.aberta && { obj: tampa, ponto: pontoTampa(new T.Vector3()), raio: .16 },
  ].filter(Boolean);
  function soltarObjeto(obj, h) {
    estado.seguros.delete(obj); if (h) h.ocupada = false;
    if (obj === recibo) h?.soltarObjeto?.(obj);
    if (obj === lupa || obj === livro) {
      h?.soltarObjeto?.(obj);
      const nome = obj === lupa ? "lupa" : "livro", casa = obj === lupa ? BERCO : CASA_LIVRO;
      if (h?.pegadaInterrompida) { parada[nome].copy(casa); obj.position.copy(casa); }
      else if (obj.position.distanceTo(casa) < .35) { parada[nome].copy(casa); sons.tique(); }   // devolvido à sombra
      else parada[nome].copy(obj.position);                                            // fica flutuando ali
    }
    if (obj === recibo) {
      if (estado.pc === recibo) estado.pc = null;
      recibo.visible = false; reciboDentro.visible = !estado.reciboLido;
      estado.leituraRecibo = 0; estado.versoPC = false;
    }
    sons.soltar();
  }
  function liberarMao(h) {
    for (const [obj, mao] of estado.seguros) if (mao === h) soltarObjeto(obj, h);
    h.ocupada = h.tocouResp = h.avisouFecho = false;
  }
  // A borda acompanha a opção sob o indicador. A página respeita a mão em VR.
  const contorno = new T.Mesh(new T.PlaneGeometry(1,1), new T.MeshBasicMaterial({
    color: 0x139a87, transparent:true, opacity:.27, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1
  }));
  contorno.visible=false; contorno.renderOrder=24; contorno.raycast=()=>{};
  paginas.mesh.add(contorno);
  const anteriorZ = new WeakMap();
  function tocarPagina(h, livre) {
    if (!livre || !comPose(livro) || abertura < .85 || !botoesResp.length || !livro.visible) {
      anteriorZ.delete(h); return false;
    }
    paginas.mesh.worldToLocal(v.copy(h.tip));
    const {width:w,height:hg}=paginas.mesh.geometry.parameters;
    const z=anteriorZ.get(h);
    anteriorZ.set(h,v.z);
    if (v.z > .065) h.tocouResp=false;
    if (h.tocouResp) return v.z > -.08 && v.z < .065;
    const cruzou=z!=null && z>.025 && z<.16 && v.z<-.025 && v.z>-.10;
    if (v.z>.09 || (v.z<-.025 && !cruzou)) return false;
    const u=v.x/w+.5, y=v.y/hg+.5;
    const b=botoesResp.find(b=>u>b.u0 && u<b.u1 && y>b.v0-.007 && y<b.v1+.007);
    if (!b) return false;
    contorno.position.set(((b.u0+b.u1)/2-.5)*w,((b.v0+b.v1)/2-.5)*hg,.001);
    contorno.scale.set((b.u1-b.u0)*w,(b.v1-b.v0)*hg,1);
    contorno.visible=true;
    if (v.z<=.025 && (z==null || z>=-.025)) {
      h.tocouResp=true; contorno.visible=false;
      vibrar(h.source,.4,30); responder(b.i);
    }
    return true;
  }
  function atualizarMaos() {
    contorno.visible=false;
    for (const h of maos()) {
      const era = anteriorFechada.get(h) || false;
      anteriorFechada.set(h, h.closed);
      if (!h.frameReady || h.pegadaInterrompida || h.aguardaSoltura) {
        anteriorZ.delete(h);
        if (!h.closed || h.pegadaInterrompida) liberarMao(h);
        continue;
      }
      const apertou = h.closed && !era, soltou = !h.closed && era;
      const segurando = [...estado.seguros].find(([, m]) => m === h)?.[0];
      if (tocarPagina(h, !segurando && !h.ocupada && !h.closed)) continue;
      // Um aviso por contato. Tirar a mão permite tentar de novo depois da resposta.
      const contato = fechos.findIndex((f, i) => !estado.fechos[i] &&
        (h.tip.distanceTo(f.getWorldPosition(v)) < .06 || h.midpoint.distanceTo(v) < .08));
      if (contato >= 0 && !h.avisouFecho) abrirFecho(contato);
      h.avisouFecho = contato >= 0 && !estado.respondida;
      if (apertou && !segurando && !h.ocupada) {
        let melhor = null, dMelhor = Infinity;
        for (const p of PEGAVEIS()) {
          if (estado.seguros.has(p.obj)) continue;
          const d = h.midpoint.distanceTo(p.ponto);
          if (d < p.raio && d < dMelhor) { melhor = p; dMelhor = d; }
        }
        if (melhor) {
          if (melhor.obj === recibo) { reciboDentro.visible = false; recibo.visible = true; }
          estado.seguros.set(melhor.obj, h); h.ocupada = true; sons.pegar(); vibrar(h.source, .5, 40);
          if (melhor.obj === lupa) { h.segurarObjeto?.(lupa, PEGADAS.lupa, alinharLupa); explicarLupa(); }
          if (melhor.obj === alca) { estado.loop = false; estado.tocouFita = true; }
          if (melhor.obj === lupa) chamarFita();
          if (melhor.obj === livro) { h.segurarObjeto?.(livro, PEGADAS.caderno, alinharLivro); sons.tique(); }
        }
      }
      if (segurando && soltou) { soltarObjeto(segurando, h); continue; }
      if (segurando) moverSeguro(segurando, h);
      const perto = PEGAVEIS().some(p => !estado.seguros.has(p.obj) && h.midpoint.distanceTo(p.ponto) < p.raio + .08);
      if (perto && !h.perto) { sons.foco(); vibrar(h.source, .25, 20); }
      h.perto = perto;
    }
  }
  function moverSeguro(obj, h) {
    if (obj === alca) {
      const u = T.MathUtils.clamp((h.midpoint.x - FITA.x0) / (FITA.x1 - FITA.x0), 0, 1);
      const novo = u * DURACAO;
      if (Math.floor(novo * 4) !== Math.floor(estado.tempo * 4)) vibrar(h.source, .12, 12);
      estado.tempo = novo;
    } else if (obj === lupa) {
      if (h.objetoNaMao?.() === lupa) return;   // a mão do lab já encaixa e move a lupa
      alinharLupa(h);
    } else if (obj === livro) {
      if (h.objetoNaMao?.() === livro) return;
      alinharLivro(h);
    } else if (obj === recibo) {
      if (segurarPista(h, recibo, "recibo")) return;
      recibo.position.copy(h.midpoint).add(v.set(0, .05, -.06).applyQuaternion(h.quat));
      recibo.quaternion.copy(h.quat).multiply(q.setFromEuler(new T.Euler(-1.1, 0, 0)));
    } else if (obj === tampa) {
      maleta.worldToLocal(v.copy(h.midpoint));
      estado.tampa = T.MathUtils.clamp(Math.atan2(v.y - .055, v.z + .16), 0, 1.95); checarTampa();
      if (estado.aberta) { estado.seguros.delete(tampa); h.ocupada = false; }
    }
  }

  // ---------- Caderno: posição e abertura ----------
  const qAberto = new T.Quaternion().setFromEuler(new T.Euler(-1.05, 0, 0));
  function posicionarCaderno(frame, space, dt) {
    let perto = false;
    paginas.mesh.material.depthTest = renderer.xr.isPresenting;
    abaLivro.mesh.visible = !renderer.xr.isPresenting;
    if (renderer.xr.isPresenting && frame) {
      if (estado.lendoPC) ampliarCaderno(false);
      if (livro.parent !== scene) { scene.add(livro); livro.position.copy(parada.livro); }
      livro.visible = !estado.introAberta;
      livro.scale.setScalar(1);
      const naMao = estado.seguros.has(livro);
      if (!naMao) {
        // flutua devagar e vira para você
        livro.position.lerp(v.copy(parada.livro).setY(parada.livro.y + .012 * Math.sin(relogio * 1.6)), 1 - Math.exp(-6 * dt));
        q.setFromRotationMatrix(new T.Matrix4().lookAt(cabeca, livro.position, new T.Vector3(0, 1, 0)));
        livro.quaternion.slerp(q, 1 - Math.exp(-4 * dt));
      }
      // abre quando está perto dos olhos e virado para eles
      v.copy(livro.position); v2.set(0, 0, 1).applyQuaternion(livro.quaternion);
      v3.subVectors(cabeca, v); const d = v3.length(); v3.normalize();
      perto = d < (naMao ? .75 : .95) && v2.dot(v3) > .2;
    } else if (!renderer.xr.isPresenting) {
      if (livro.parent !== camera) camera.add(livro);
      const altura = .8 * Math.tan(T.MathUtils.degToRad(camera.fov * .5));
      const largura = altura * camera.aspect;
      const escala = estado.lendoPC ? Math.min(.8 * altura / (.36 / 1.4), .94 * largura / .36) : .62 * Math.min(1, camera.aspect / 1.5);
      if (estado.lendoPC) livro.position.set(0, -.012, -.42);
      else livro.position.set(Math.max(-.21, -largura * .5 + escala * .18 + .008), -.12, -.42);
      livro.quaternion.identity(); livro.scale.setScalar(escala);
      livro.visible = !estado.introAberta; perto = true;
    }
    if (!perto && abertura > .8 && ajuda.consultar(dicasManuais()).texto) {
      ajuda.recolher();
      desenharCaderno();
    }
    abertura = T.MathUtils.lerp(abertura, perto ? 1 : 0, 1 - Math.exp(-10 * dt));
    paginas.mesh.visible = abertura > .05;
    paginas.mesh.scale.set(abertura, abertura, 1);
    paginas.mesh.position.set(0, 0, .01);
    capa.visible = abertura < .9;
    if (perto && estado.novidade && abertura > .9) { estado.novidade = false; desenharCaderno(); }
    luzNovidade.material.opacity = estado.novidade ? .5 + .4 * Math.sin(relogio * 6) : 0;
  }

  const posBarista = cena?.pontos?.barista;
  const balao = cena?.raiz?.getObjectByName("Balão do barista");
  const escalaDoBalao = balao?.scale.clone();
  function enquadrarFala() {
    if (!balao?.visible) return;
    // Da cadeira a letra ficava com 6 px. Ancore a ponta na cabeça ao
    // ampliar de longe no PC, preservando as dimensões físicas no XR.
    const fator = renderer.xr.isPresenting ? 1 : T.MathUtils.clamp(cabeca.distanceTo(posBarista) * .44, 1, 2.85);
    balao.scale.copy(escalaDoBalao).multiplyScalar(fator);
    balao.center.y = .5 / fator;
  }
  let atencaoBarista = 0, destacarComandaAte = 0;
  let pedidoPendente = "", esperaBalcao = 0, mostrouSoltar = false, mostrouConversa = false;
  function orientarBalcao(perto, atento, dt) {
    if (renderer.xr.isPresenting || !perto || estado.lendoPC || estado.pc || atento) {
      esperaBalcao = 0;
      return;
    }
    const s = estado.pistas;
    if (!s.has("comanda") || (s.has("fala1") && s.has("fala2"))) return;
    const falta = s.has("fala2") ? "pedido" : "saída";
    if (falta !== pedidoPendente) {
      pedidoPendente = falta;
      mostrouSoltar = mostrouConversa = false;
      esperaBalcao = 0;
    }
    if (relogio < estado.falouBarista || (mostrouSoltar && mostrouConversa)) return;
    const ocupado = fisica?.corpos?.some(c => c.dono === "pc");
    if ((ocupado && mostrouSoltar) || (!ocupado && mostrouConversa)) return;
    esperaBalcao += dt;
    if (esperaBalcao < .8) return;
    esperaBalcao = 0;
    if (ocupado) mostrouSoltar = true;
    else mostrouConversa = true;
    // Um arraste sobre um objeto pode pegá-lo e deixar o olhar no balcão.
    // A dica não concede o relato nem altera o destino do próximo clique.
    anotar(ocupado ? "Clique para soltar o objeto. Depois, clique no barista."
      : "Clique no barista para perguntar sobre " + (falta === "saída" ? "a saída." : "o pedido."),
      { audivel: false });
    const ponto = new T.Vector3(.04, -.12, -.53).applyQuaternion(cabecaQ).add(cabeca);
    ponto.y -= .18;
    voarAteCaderno(ponto, ocupado ? "Clique para soltar" : "Clique no barista", OURO);
  }
  function conversar() {
    if (!cena?.barista?.falar || !posBarista || relogio < estado.falouBarista) return;
    const s = estado.pistas;
    let id, frase;
    if (s.has("comanda") && !s.has("fala2")) {
      id = "fala2";
      frase = s.has("cracha")
        ? "O turno do Rafael já ia começar. Saiu correndo, largou tudo na mesa."
        : "O Rafael? Saiu correndo, atrasado pro turno. Largou tudo na mesa.";
      if (!estado.falhas.has("maleta") || !s.has("voce")) estado.chamaFita = relogio + 9;
    } else if (!s.has("fala1")) {
      id = "fala1";
      frase = s.has("comanda")
        ? "Essa é a comanda dele, sim. Um coado na mesa 4, como sempre."
        : "O rapaz da mesa 4? Pediu um coado. O nome tá na comanda, ali no balcão.";
      if (!s.has("comanda")) destacarComandaAte = relogio + 9;
    } else return;
    cena.barista.falar(frase, 5.5);
    estado.falouBarista = relogio + 5.5;
    atencaoBarista = 0;
    ganharPista(id, posBarista);
  }

  function registrarMomento(faixa) {
    if (faixa === "inicio" || faixa === "aproximacao") {
      const antes = faixa === "inicio";
      mostrarSelo(antes ? "Veja a saída" : "Veja a alça", OURO);
      if (!estado.loop && !podeResponder()) {
        anotar(antes ? "O rapaz ainda está aqui. Avance até a saída." : "A mão está chegando. Avance um pouco mais e observe a alça.", { audivel: false });
      }
      return;
    }
    const saiu = faixa === "saida";
    const repetido = saiu ? estado.falhas.has("maleta") : estado.pistas.has("voce");
    if (repetido) { mostrarSelo("✓ Anotado", CIANO); return; }
    estado.instantes[faixa] = estado.tempo;
    if (saiu) ganharFalha("maleta", posOriginal);
    else ganharPista("voce", posFantasma);
    mostrarSelo(saiu ? "Mãos vazias" : "Alça erguida", CIANO);
  }

  // ---------- Quadro ----------
  let suspensa = false;
  let emXR = false;
  let ouvirCadeiraNoReplay = false;
  let relogio = 0, proximaCostura = 6, costura = null;
  const flashCostura = aura(LILAS, .6, 0); scene.add(flashCostura);
  function quadro(dt, { frame = null, space = null, headPos, headQuat } = {}) {
    if (suspensa || estado.terminou) return;
    // O ponteiro do PC não representa uma mão rastreada. A lupa precisa
    // de uma nova pegada no visor, mesmo ao entrar no meio de um exame.
    if (renderer.xr.isPresenting && !emXR) {
      liberarPonteiro();
      if (fisica?.corpos?.some(c => c.dono === "pc")) fisica.soltarPC();
    }
    emXR = renderer.xr.isPresenting;
    relogio += dt;
    if (estado.somPista && relogio >= estado.somPista) { estado.somPista = 0; sons.pista(); }
    if (estado.somFita && relogio >= estado.somFita) { estado.somFita = 0; sons.tique(); }
    if (headPos) { cabeca.copy(headPos); cabecaQ.copy(headQuat); }
    else { camera.getWorldPosition(cabeca); camera.getWorldQuaternion(cabecaQ); }
    if (estado.introAberta && frame && idadeIntro > 1.5) {
      for (const s of frame.session.inputSources) if (s.gamepad?.buttons.some(b => b.pressed)) { comecar(); break; }
    }
    if (frame) atualizarMaos();

    // tempo: a montagem repete em loop até o jogador tocar na fita
    if (estado.loop) {
      if (estado.pausaLoop > 0) { estado.pausaLoop -= dt; if (estado.pausaLoop <= 0) estado.tempo = 0; }
      else { estado.tempo += dt; if (estado.tempo >= DURACAO) { estado.tempo = DURACAO; estado.pausaLoop = 2.5; } }
    }
    if (ouvirCadeiraNoReplay && !estado.loop) ouvirCadeiraNoReplay = false;
    if (ouvirCadeiraNoReplay && estado.tempo >= 1.15) {
      ouvirCadeiraNoReplay = false;
      sons.cadeira();
    }
    const vel = dt > 0 ? (estado.tempo - estado.tempoAnterior) / dt : 0;
    sons.rebobinar(estado.seguros.has(alca) || estado.arrastandoPC ? vel : 0);
    estado.tempoAnterior = estado.tempo;

    // A mira e a prova devem pertencer ao mesmo quadro, inclusive ao rebobinar.
    if (estado.pc === lupa) { camera.localToWorld(lupa.position.set(0, -.02, -.32)); camera.getWorldQuaternion(lupa.quaternion); }
    if (estado.pc === recibo) { camera.localToWorld(recibo.position.set(.05, -.03, -.3)); camera.getWorldQuaternion(recibo.quaternion); recibo.rotateY(estado.versoPC ? Math.PI : 0); }
    if (!lupaNaMao()) { lupa.position.lerp(parada.lupa, .15); lupa.quaternion.slerp(q.identity(), .15); lupa.position.y += .0005 * Math.sin(relogio * 2); }

    posOriginal.copy(witness.naMesa); posOriginal.y += .06;
    if (lupaNaMao()) {
      witness.pose(estado.tempo, true);
      if (estado.tempo > CHEGADA) for (const a of corpoTeo) a.osso.getWorldPosition(a.ponto);
      fantasma.position.copy(maleta.position); fantasma.quaternion.copy(maleta.quaternion);
      posFantasma.copy(maleta.position); posFantasma.y += .06;
      alcaOriginal.set(0, .03, .215).applyQuaternion(maleta.quaternion).add(maleta.position);
    }
    witness.pose(estado.tempo, false, estado.corrigido);
    posCarregada.copy(maleta.position); posCarregada.y += .06;
    const alvo = alvoDaLupa();
    const verMaleta = alvo?.id === "maleta";
    const original = !!alvo && alvo.id !== "confere";
    if (verMaleta && !estado.corrigido) witness.pose(estado.tempo, false, true);
    posMaleta.copy(maleta.position); posMaleta.y += .06;
    if (estado.aberta) estado.tampa = Math.max(estado.tampa, 1.9);
    tampa.rotation.x = -estado.tampa;
    fechos.forEach((f, i) => { f.rotation.x = T.MathUtils.lerp(f.rotation.x, estado.fechos[i] ? -1.3 : 0, 1 - Math.exp(-12 * dt)); });

    // A alça está parada durante a aproximação. Só reconhecer a autoria
    // quando a mão de Téo de fato a tirou da posição de repouso.
    const ergueu = lupaNaMao() && estado.tempo > CHEGADA && alcaOriginal.distanceToSquared(alcaNaMesa) >= .10 ** 2;
    const faixa = estado.tempo < SAIDA ? "inicio" : estado.tempo <= CHEGADA ? "saida" : ergueu ? "pega" : "aproximacao";
    fantasma.visible = verMaleta && (!estado.respondida || ergueu);
    maleta.visible = !fantasma.visible || estado.respondida;
    aro.material.opacity = alvo ? .48 : 1;
    brilhoLupa.visible = !lupaNaMao();
    witness.mostrarFantasma?.(verMaleta && estado.tempo > CHEGADA);
    cena?.vulto?.mostrar(alvo?.id === "vulto");
    cena?.relogio?.mostrar(alvo?.id === "relogio");
    sons.fragmento(original);
    vidro.material.opacity = alvo ? .08 : .13;

    // Cada trecho fecha seu próprio anel. Seguir a mão ou manter a mira
    // sobre a mesa são duas formas de observar a mesma ação no replay.
    const olhar = estado.olhar;
    const mesmo = alvo && alvo.id === olhar.alvo?.id &&
      (verMaleta ? olhar.faixa === faixa : alvo.ponto.distanceTo(olhar.alvo.ponto) < .3);
    if (alvo && comPose(lupa)) olhar.faixa = faixa;
    // Uma oscilação curta da mão não apaga a leitura. Sem alvo, não soma tempo.
    olhar.fora = alvo ? 0 : (olhar.fora ?? 0) + dt;
    if (!comPose(lupa)) {
      // O rastreamento pode voltar com a mesma pegada. O tempo congelado
      // não conta como observação e também não apaga o que já foi visto.
      selo.mesh.visible = false;
    } else if (!alvo && lupaNaMao() && olhar.alvo?.id === "maleta" &&
               olhar.faixa === faixa && olhar.fora < .15) {
      selo.mesh.visible = false;
    } else if (mesmo) {
      olhar.t += dt;
      olhar.alvo.ponto.copy(alvo.ponto);
    } else {
      olhar.alvo = alvo ? { id: alvo.id, ponto: alvo.ponto.clone() } : null;
      olhar.t = 0; olhar.feito = false; selo.mesh.visible = false;
    }
    const movendoPonteiros = alvo?.id === "relogio" && cena.relogio?.minutos > 15 * 60 + 40;
    const progressoLupa = movendoPonteiros ? Math.min(.96, olhar.t / 1.48) : Math.min(1, olhar.t / (verMaleta && ergueu ? .38 : TEMPO_LUPA));
    anel.material.color.set(original ? CIANO : "#ffffff");
    anel.visible = !!alvo && !olhar.feito;
    if (anel.visible) anel.geometry.setDrawRange(0, Math.ceil(progressoLupa * 64) * 6);
    if (alvo && !olhar.feito && progressoLupa >= 1) {
      olhar.feito = true;
      if (alvo.id === "confere") { mostrarSelo("✓ Confere", CIANO); sons.tique(); }
      else if (verMaleta) registrarMomento(faixa);
      else if (ganharFalha(alvo.id, alvo.ponto)) mostrarSelo(alvo.id === "relogio" ? "15h40" : "Janela vazia", CIANO);
      else mostrarSelo("✓ Anotado", CIANO);
    }
    if (selo.mesh.visible && relogio > selo.ate) selo.mesh.visible = false;

    // exame dos objetos com informação: segurar ~0.5 s
    const focoDica = estado.nivelDica >= 2 ? sugestao() : null;
    for (const e of examinaveis) {
      const mao = segurado(e.obj);
      e.obj.getWorldPosition(v);
      if (e.poeira) {
        const destaque = (e.id === "comanda" && relogio < destacarComandaAte) || e.id === focoDica?.id;
        e.poeira.centro.copy(v);
        e.poeira.alvo = estado.pistas.has(e.id) ? 0 : destaque ? 1 : .45;
        e.poeira.atualizar(relogio, dt);
      }
      if (mao) {
        if (mao.frameReady === false || mao.pegadaInterrompida) continue;
        e.t = (e.t || 0) + dt;
        if (e.t > .5) {
          if (e.id) { if (ganharPista(e.id, v)) {} }
          else if (!e.avisou) { e.avisou = true; voarAteCaderno(v, e.nada, "#bba"); sons.tique(); }
        }
      } else e.t = 0;
      // pista perdida (jogada longe, caída atrás do balcão): volta ao lugar depois de um tempo
      if (!e.casa) e.casa = v.clone();
      const longe = !mao && v.distanceTo(e.casa) > .6;
      e.fora = longe ? (e.fora || 0) + dt : 0;
      if (e.fora > (e.id && !estado.pistas.has(e.id) ? 15 : 40) && fisica?.voltarCasa?.(e.obj)) { e.fora = 0; }
    }
    poeiraMaleta.centro.copy(posMaleta); poeiraMaleta.alvo = estado.respondida && !estado.aberta ? .8 : 0; poeiraMaleta.atualizar(relogio, dt);

    // recibo: ler o verso
    if (recibo.visible && (estado.pc === recibo || estado.seguros.has(recibo)) &&
        !estado.reciboLido && !estado.lendoPC && comPose(recibo)) {
      v.set(0, 0, -1).applyQuaternion(recibo.quaternion); v2.subVectors(cabeca, recibo.position).normalize();
      if (v.dot(v2) > .35) estado.leituraRecibo += dt;
      else estado.leituraRecibo = Math.max(0, estado.leituraRecibo - dt * .5);
      if (estado.leituraRecibo > .8) lerRecibo();
    }

    // O barista reconhece a aproximação, mas só dá depoimento quando
    // recebe atenção. O conteúdo é único e depende da comanda examinada.
    if (!estado.introAberta && !estado.terminou && cena?.barista && posBarista) {
      const perto = Math.hypot(cabeca.x - posBarista.x, cabeca.z - posBarista.z) < 3.5;
      cena.barista.olhar(perto ? cabeca : null);
      if (perto && !estado.baristaViu) sons.foco();
      estado.baristaViu = perto;
      frenteCab.set(0, 0, -1).applyQuaternion(cabecaQ);
      const atento = perto && !estado.lendoPC && frenteCab.dot(v.subVectors(posBarista, cabeca).normalize()) > .91;
      atencaoBarista = atento ? atencaoBarista + dt : 0;
      if (atencaoBarista >= .45) conversar();
      orientarBalcao(perto, atento, dt);
      enquadrarFala();
    }

    // costura: as falhas da Central piscam lilás de vez em quando (sutil)
    if (relogio > proximaCostura && !estado.introAberta) {
      const op = [!estado.falhas.has("vulto") && cena?.pontos?.vulto, !estado.falhas.has("relogio") && cena?.pontos?.relogio, !estado.falhas.has("maleta") && faixa === "saida" && posOriginal].filter(Boolean);
      if (op.length) {
        const foco = estado.reciboLido && estado.nivelDica >= 2 && falhaParaInvestigar();
        costura = { p: foco ? foco.alvo : op[Math.floor(Math.random() * op.length)], t: 0 };
      }
      proximaCostura = relogio + 6 + Math.random() * 3;
    }
    if (costura) {
      costura.t += dt; flashCostura.position.copy(costura.p);
      flashCostura.material.opacity = Math.max(0, Math.sin(costura.t / .45 * Math.PI)) * (Math.random() > .3 ? .55 : .2);
      if (costura.t > .45) { costura = null; flashCostura.material.opacity = 0; }
    }

    // dicas em níveis: 40 s → Central sugere · 80 s → poeira forte · 120 s → trilha no chão
    if (!estado.introAberta && !estado.terminou) {
      estado.semProgresso += dt;
      const nivel = estado.semProgresso >= 120 ? 3 : estado.semProgresso >= 80 ? 2 : estado.semProgresso >= 40 ? 1 : 0;
      if (nivel > estado.nivelDica) {
        estado.nivelDica = nivel;
        const s = sugestao();
        if (s && nivel !== 2) anotar("Dica: " + (nivel === 1 && s.pergunta ? s.pergunta : s.dica), { audivel: false });
      }
    }
    // A lupa, a fita e o barista não são objetos examináveis. Também
    // precisam responder ao segundo nível, mesmo sem texto novo.
    const destinoDica = estado.nivelDica >= 2 ? focoDica ?? sugestao() : null;
    poeiraDica.alvo = destinoDica?.alvo && !destinoDica.id ? 1 : 0;
    if (poeiraDica.alvo) poeiraDica.centro.copy(destinoDica.alvo);
    poeiraDica.atualizar(relogio, dt);
    atualizarTrilha(estado.nivelDica >= 3 ? destinoDica?.alvo : null);
    atualizarVoos(dt);

    // marcadores de ferramenta (fita/lupa): aura dourada pulsando
    const chamando = relogio < estado.chamaFita || destinoDica?.alvo === alca.position;
    alcaAura.material.opacity = estado.seguros.has(alca) || estado.arrastandoPC ? .9 : chamando ? .6 + .4 * Math.sin(relogio * 12) : .3 + .2 * Math.sin(relogio * 4);
    alcaAura.scale.setScalar(chamando ? .32 : .22);
    posicionarAlca(); desenharPlacaFita();

    if (estado.introAberta) {
      idadeIntro += dt;
      desenharAbertura();
      colocarCartao(1 - Math.exp(-2.5 * dt));
    }
    posicionarCaderno(frame, space, dt);
    // sombras das ferramentas: aparecem quando a ferramenta saiu de casa
    const xr = renderer.xr.isPresenting;
    sombraLivro.visible = xr && !estado.introAberta && livro.position.distanceTo(CASA_LIVRO) > .15;
    sombraLupa.visible = !estado.introAberta && lupa.position.distanceTo(BERCO) > .15;
    matSombra.opacity = .14 + .1 * Math.sin(relogio * 3);
    if (sombraLivro.visible) sombraLivro.lookAt(cabeca.x, sombraLivro.position.y, cabeca.z);
    if (sombraLupa.visible) sombraLupa.lookAt(cabeca.x, sombraLupa.position.y, cabeca.z);
    canvas.dataset.tempoMemoria = estado.tempo.toFixed(2);
    if (estado.terminou) {
      // Não deixar a lente e os avisos congelados sobre o painel de retorno.
      selo.mesh.visible = anel.visible = fantasma.visible = false;
      if (lupaNaMao()) lupa.visible = false;
      for (let i = voos.length - 1; i >= 0; i--) removerVoo(i);
    }
  }

  function falhaParaInvestigar() {
    const pontos = cena?.pontos;
    if (!estado.falhas.has("relogio") && pontos?.relogio) {
      return { alvo: pontos.relogio, pergunta: "A hora na parede bate com a da comanda?", dica: "Mire no relógio com a lupa até os ponteiros pararem." };
    }
    if (!estado.falhas.has("vulto") && pontos?.vulto) {
      return { alvo: pontos.vulto, pergunta: "Tinha mesmo alguém do outro lado do vidro?", dica: "Use a lupa no vulto da janela até o anel fechar." };
    }
    return null;
  }

  // Um único próximo passo alimenta a nota, a poeira e a trilha.
  function sugestao() {
    const s = estado.pistas, f = estado.falhas;
    const pos = o => o?.getWorldPosition(new T.Vector3());
    if (estado.terminou) return null;
    if (estado.reciboLido) {
      const falha = falhaParaInvestigar();
      if (falha) return falha;
      if (!s.has("xicaraTeo")) return { id: "xicaraTeo", alvo: pos(P.xicaraTeo), pergunta: "Qual xícara tem seu nome?", dica: "Pegue a xícara da mesa 7. O que está escrito nela?" };
      if (!s.has("comandaTeo")) return { id: "comandaTeo", alvo: pos(P.comandaTeo), pergunta: "Quando você pediu seu café?", dica: "Procure a comanda da mesa 7 no balcão." };
      if (!s.has("fala1") || !s.has("fala2")) return { alvo: posBarista, pergunta: s.has("fala2") ? "O barista reconhece o pedido?" : "O que o barista viu na saída?", dica: "Aproxime-se do balcão e olhe para o barista." };
      return null;
    }
    if (!s.has("placa4")) return { id: "placa4", alvo: pos(P.placa4), pergunta: "Que número identifica a mesa do rapaz?", dica: "Pegue a placa ao lado da maleta." };
    if (!s.has("comanda")) return { id: "comanda", alvo: pos(P.comandaRafael), pergunta: "Quem pediu o café da mesa 4?", dica: "Pegue a comanda da mesa 4 no balcão." };
    if (!s.has("cracha")) return { id: "cracha", alvo: pos(P.cracha), pergunta: "O que caiu perto da cadeira dele?", dica: "Procure o crachá debaixo da cadeira da mesa 4." };
    if (!f.has("maleta") || !s.has("voce")) {
      const faltaSaida = !f.has("maleta");
      const pergunta = !faltaSaida ? "Quem chegou à mesa depois que ele saiu?" :
        s.has("fala2") ? "O barista viu a saída. A fita confirma o depoimento?" : "O que ele tem nas mãos quando sai?";
      return { alvo: lupaNaMao() ? alca.position : lupa.position, pergunta,
        dica: faltaSaida ? "Use a lupa na mesa 4 perto dos 3 s da fita." : "Pare a fita em 5,5 s. Mantenha a lupa na figura azul até fechar o anel." };
    }
    if (!s.has("fala2")) return { alvo: posBarista, pergunta: "Quem viu Rafael sair?", dica: "Aproxime-se do balcão e olhe para o barista." };
    if (!estado.respondida) return { alvo: pos(livro), pergunta: "Quem pegou a maleta depois que Rafael saiu?", dica: "Toque na hipótese na página direita do caderno." };
    if (!estado.aberta) return { alvo: posMaleta, pergunta: "O que ele guardava na maleta?", dica: estado.fechos.every(Boolean) ? "Levante a tampa da maleta." : "Toque nos fechos dourados da maleta e levante a tampa." };
    return { alvo: recibo.visible ? recibo.position : pos(reciboDentro), pergunta: "Tem algo escrito atrás do recibo?", dica: "Pegue o recibo e vire para ler o verso." };
  }
  const pontosTrilha = [];
  for (let i = 0; i < 14; i++) {
    const m = new T.Mesh(new T.CircleGeometry(.05, 14), new T.MeshBasicMaterial({ color: OURO, transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.renderOrder = 7; scene.add(m); pontosTrilha.push(m);
  }
  function atualizarTrilha(alvo) {
    pontosTrilha.forEach((p, i) => {
      if (!alvo) { p.material.opacity = 0; return; }
      const u = (i + 1) / (pontosTrilha.length + 1);
      p.position.set(T.MathUtils.lerp(cabeca.x, alvo.x, u), .02, T.MathUtils.lerp(cabeca.z, alvo.z, u));
      p.material.opacity = .25 + .6 * Math.max(0, Math.sin(relogio * 5 - i * .6));
    });
  }
  function removerVoo(i) {
    const m = voos[i].p.mesh;
    scene.remove(m); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); voos.splice(i, 1);
  }
  function atualizarVoos(dt) {
    for (let i = voos.length - 1; i >= 0; i--) {
      const o = voos[i]; o.idade += dt;
      const m = o.p.mesh; m.lookAt(cabeca);
      if (o.idade > 1.2) {
        livro.getWorldPosition(v); m.position.lerp(v, 1 - Math.exp(-6 * dt)); m.scale.multiplyScalar(1 - 2.5 * dt);
      } else m.position.y += dt * .05;
      if (o.idade > 2) { removerVoo(i); estado.novidade = true; }
    }
  }

  // ---------- PC (mouse) ----------
  let inicioGiro = null;
  const clicaveis = () => estado.lendoPC ? [paginas.mesh, abaLivro.mesh] :
    estado.pc === recibo ? [recibo, paginas.mesh, abaLivro.mesh] :
    [maleta, alca, ...(estado.pc !== lupa ? [lupa] : []), paginas.mesh, abaLivro.mesh];
  function cliquePC(ray) {
    if (suspensa || estado.terminou) return "consumido";
    inicioGiro = null;
    if (estado.introAberta) { comecar(); return "consumido"; }
    sons.destravar();
    // O próximo clique solta a pista em poder da física. Não equipar outra
    // ferramenta com a mesma mão, ainda que ela esteja atrás do ponteiro.
    if (fisica?.corpos?.some(c => c.dono === "pc")) return null;
    const hit = ray.intersectObjects(clicaveis(), true)[0];
    if (!hit) {
      if (estado.lendoPC) { ampliarCaderno(false); return "consumido"; }
      if (!estado.pc && posBarista && cabeca.distanceTo(posBarista) < 6.5 && ray.ray.distanceToPoint(posBarista) < .42) {
        conversar(); return "consumido";
      }
      if (estado.pc === lupa) inicioGiro = camera.quaternion.clone();
      if (estado.pc === recibo) { soltarObjeto(recibo); return "consumido"; }
      return null;
    }
    const o = hit.object; const sobe = alvo => { for (let x = o; x; x = x.parent) if (x === alvo) return true; return false; };
    if (o === abaLivro.mesh) { ampliarCaderno(!estado.lendoPC); return "consumido"; }
    if (o === paginas.mesh && hit.uv) {
      const b = botoesResp.find(b => hit.uv.x > b.u0 && hit.uv.x < b.u1 && hit.uv.y > b.v0 && hit.uv.y < b.v1);
      if (b && (b.i !== -1 || estado.lendoPC)) responder(b.i);
      else ampliarCaderno(!estado.lendoPC);
      return "consumido";
    }
    if (sobe(alca)) { estado.arrastandoPC = true; estado.loop = false; estado.tocouFita = true; sons.pegar(); return "alca"; }
    if (sobe(lupa)) { estado.pc = lupa; sons.pegar(); chamarFita(); explicarLupa(); return "consumido"; }
    if (sobe(recibo)) { estado.versoPC = !estado.versoPC; sons.tique(); return "consumido"; }
    if (sobe(maleta)) {
      const i = estado.fechos.indexOf(false);
      if (i >= 0) abrirFecho(i);
      else if (!estado.aberta) { estado.tampa = 1.9; checarTampa(); }
      else if (!estado.reciboLido) { reciboDentro.visible = false; recibo.visible = true; estado.pc = recibo; sons.pegar(); anotar("Clique no recibo para virar e ler o verso."); }
      return "consumido";
    }
    return null;
  }
  function arrastePC(dxPixels) {
    if (suspensa || !estado.arrastandoPC) return;
    estado.tempo = T.MathUtils.clamp(estado.tempo + dxPixels * .015, 0, DURACAO);
  }
  function soltarPC() {
    if (suspensa) return;
    if (estado.arrastandoPC) { estado.arrastandoPC = false; sons.soltar(); }
    if (inicioGiro && estado.pc === lupa && inicioGiro.angleTo(camera.quaternion) < .001) {
      estado.pc = null; sons.soltar();
    }
    inicioGiro = null;
  }

  function liberarPonteiro() {
    if (estado.lendoPC) ampliarCaderno(false);
    if (estado.pc === lupa) {
      parada.lupa.copy(BERCO); lupa.position.copy(BERCO); lupa.quaternion.identity();
      estado.olhar = { alvo: null, t: 0 };
      anel.visible = selo.mesh.visible = false;
    }
    if (estado.pc === recibo) soltarObjeto(recibo);
    estado.pc = null; estado.arrastandoPC = false; estado.versoPC = false;
    inicioGiro = null;
  }
  function suspender() {
    if (suspensa) return;
    suspensa = true;
    liberarPonteiro();
    for (const [obj, h] of estado.seguros) soltarObjeto(obj, h);
    estado.somPista = estado.somFita = estado.leituraRecibo = 0;
    ouvirCadeiraNoReplay = false;
    estado.olhar = { alvo: null, t: 0 };
    anel.visible = selo.mesh.visible = fantasma.visible = false;
    maleta.visible = true;
    witness.mostrarFantasma?.(false);
    sons.fragmento(false); sons.rebobinar(0);
  }

  return {
    quadro, cliquePC, arrastePC, soltarPC, sons, estado,
    notas() {
      return [
        ...[...estado.pistas].map(id => PISTAS[id]?.texto),
        ...[...estado.falhas].map(id => FALHAS[id]?.texto),
      ].filter(Boolean);
    },
    suspender, retomar() { suspensa = false; },
    soltarControles() { maos().forEach(liberarMao); },
    destravarAudio() { if (!suspensa) sons.destravar(); },
    reproduzir() {
      if (suspensa || estado.terminou) return;
      ouvirCadeiraNoReplay = true; sons.destravar(); estado.loop = true; estado.tempo = 0; estado.pausaLoop = 0;
    },
  };
}
