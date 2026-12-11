// Investigação dentro de uma memória (VR e PC) — fórmula usada em todas as memórias:
//   PERGUNTA → PISTAS EM CORRENTE → FALHAS DA MONTAGEM (lupa + fita) → CONCLUSÃO → GANCHO
// Cores fixas: DOURADO = ferramenta/ação · CIANO = original (verdade) · LILÁS = montagem da Central.
// Affordance em camadas: contorno ao chegar a mão (fisica.js) · poeira de memória em quem tem
// informação · pessoas olham para você · falhas "costuram" (piscam lilás) de vez em quando.
import * as T from "../../demo/assets/three.module.min.js";
import { criarMaleta, criarComprovante } from "./pecas-cafe.js";
import { criarSons, vibrar } from "./sons-memoria.js";
import { PEGADAS, prepararObjetoLab } from "./pegadas-cafe.js";

const OURO = "#ffc94a", CIANO = "#5ff2ff", LILAS = "#c79bff", TINTA = "#2a2140", PAPEL = "#f3e7cf";
const DURACAO = 6.0;          // trecho lembrado (s)
const DIFERE = 1.6;           // montagem e original divergem sobre a maleta
const TEO_PEGA = 4.6;         // no original, o Téo pega a maleta

// ---------- Conteúdo do Café (o que muda de uma memória para outra) ----------
const PISTAS = {
  xicaraTeo: { titulo: "Minha xícara", texto: "Escrito \"Téo\". Eu sentei na mesa 7." },
  placa4:    { titulo: "Mesa do rapaz", texto: "A mesa dele é a 4." },
  comanda:   { titulo: "Comanda da mesa 4", texto: "\"Rafael · coado · 15:38\"." },
  comandaTeo:{ titulo: "Minha comanda", texto: "\"Mesa 7 · Téo · 15:31\". Foi nessa hora." },
  cracha:    { titulo: "Crachá caído", texto: "\"Manutenção · Estação\", turno das 16h. Nome riscado." },
  fala1:     { titulo: "A barista", texto: "\"O nome dele tá na comanda.\"" },
  fala2:     { titulo: "A barista", texto: "\"Saiu correndo, atrasado... largou tudo na mesa.\"" },
  voce:      { titulo: "No original...", texto: "Quem pega a maleta da mesa 4 sou EU." },
  ordens:    { titulo: "Dentro da maleta", texto: "Ordens de serviço do portão de carga. Via original." },
  recibo:    { titulo: "Verso do recibo", texto: "Galeria da Estação · armário 12 · 17h." },
};
const FALHAS = {
  maleta:  { titulo: "A maleta", texto: "A Central diz que ele levou. No original, ficou na mesa." },
  vulto:   { titulo: "O homem na janela", texto: "Não havia ninguém lá fora. Foi o meu medo." },
  relogio: { titulo: "O relógio", texto: "Não eram 17h. Eram 15h40." },
};
const RESPOSTAS = [
  { texto: "Queria me assaltar", certa: false, contra: "Um assaltante não larga a própria maleta na mesa." },
  { texto: "Queria a maleta de volta", certa: true },
  { texto: "Me confundiu com outra pessoa", certa: false, contra: "Ele foi atrás de quem levou a maleta dele: você." },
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
  const estado = {
    tempo: 0, loop: true, pausaLoop: 0, tocouFita: false, corrigido: false, terminou: false, introAberta: true,
    pistas: new Set(), falhas: new Set(), lidas: new Map(), respondida: false,
    fechos: [false, false], tampa: 0, aberta: false, reciboLido: false,
    seguros: new Map(), pc: null, arrastandoPC: false, versoPC: false,
    olhar: { alvo: null, t: 0 }, semProgresso: 0, nivelDica: 0, novidade: false,
    central: "Explore o café. O que você descobrir aparece aqui.",
    falouBarista: 0, tempoAnterior: 0, leituraRecibo: 0,
  };
  canvas.dataset.investigacao = "intro";
  const cabeca = new T.Vector3(), cabecaQ = new T.Quaternion(), frenteCab = new T.Vector3();
  const v = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), q = new T.Quaternion();
  const maleta = witness.maleta, { tampa, fechos } = maleta.userData;
  const reciboDentro = witness.receipt;
  const posMaleta = new T.Vector3(), posOriginal = new T.Vector3(), posCarregada = new T.Vector3();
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
    const rot = `${estado.tempo.toFixed(1)}${estado.loop ? "L" : ""}`;
    if (rot === ultimoRotulo) return; ultimoRotulo = rot;
    placaFita.desenhar((g, w, h) => {
      caixa(g, 6, 6, w - 12, h - 12, 22, "rgba(29,22,40,.92)", OURO, 5);
      g.fillStyle = OURO; g.font = "bold 40px sans-serif"; g.textAlign = "center"; g.fillText("FITA DO TEMPO", w / 2, 58);
      g.fillStyle = "#f3e6ff"; g.font = "bold 30px sans-serif";
      g.textAlign = "left"; g.fillText("◀ voltar", 28, 116); g.textAlign = "right"; g.fillText("avançar ▶", w - 28, 116);
      g.textAlign = "center"; g.fillStyle = "#f3e6ff"; g.font = "bold 42px monospace";
      g.fillText(estado.loop ? `▶ ${estado.tempo.toFixed(1)} s` : `${estado.tempo.toFixed(1)} s`, w / 2, 174);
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
  const aro = new T.Mesh(new T.TorusGeometry(.07, .011, 10, 32), new T.MeshBasicMaterial({ color: CIANO }));
  const vidro = new T.Mesh(new T.CircleGeometry(.066, 28), new T.MeshBasicMaterial({ color: CIANO, transparent: true, opacity: .18, side: T.DoubleSide, depthWrite: false }));
  const cabo = new T.Mesh(new T.CylinderGeometry(.012, .014, .11, 8), new T.MeshBasicMaterial({ color: 0x2b6f7a }));
  cabo.position.y = -.125;
  lupa.add(aro, vidro, cabo, aura(CIANO, .3));
  const BERCO = new T.Vector3(FITA.x1 + .12, FITA.y + .1, FITA.z);
  lupa.position.copy(BERCO); scene.add(lupa); prepararObjetoLab(lupa, "lupa");
  // anel de progresso na lupa enquanto examina
  const anel = new T.Mesh(new T.RingGeometry(.075, .085, 32, 1, 0, .01), new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, depthTest: false, side: T.DoubleSide }));
  anel.renderOrder = 22; lupa.add(anel);
  const selo = painel(256, 96, .11); selo.mesh.position.set(0, .11, 0); selo.mesh.visible = false; lupa.add(selo.mesh);
  function mostrarSelo(texto, cor) {
    selo.desenhar((g, w, h) => { caixa(g, 4, 4, w - 8, h - 8, 20, "rgba(20,16,30,.9)", cor, 5); g.fillStyle = cor; g.font = "bold 44px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(texto, w / 2, h / 2 + 2); });
    selo.mesh.visible = true; selo.ate = relogio + 1.8;
  }

  // Maleta-fantasma ciano (original).
  const fantasma = criarMaleta();
  const matFantasma = new T.MeshBasicMaterial({ color: CIANO, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  fantasma.traverse(o => { if (o.isMesh) { o.material = matFantasma; o.renderOrder = 9; } });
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

  // ---------- Cartão flutuante (só a introdução e o fim) ----------
  const cartao = painel(1024, 480, .86); cartao.mesh.visible = false; scene.add(cartao.mesh);
  let cartaoInfo = null;
  function mostrarCartao(titulo, texto, { cor = OURO, rodape = "", fixo = false, segundos = 10 } = {}) {
    cartaoInfo = { fixo, resta: segundos, idade: 0 };
    cartao.desenhar((g, w, h) => {
      caixa(g, 8, 8, w - 16, h - 16, 34, "rgba(24,18,34,.94)", cor, 7);
      g.fillStyle = cor; g.font = "bold 40px sans-serif"; g.textAlign = "left"; g.fillText(titulo, 44, 70, w - 88);
      let tam = 44;
      for (; tam > 26; tam -= 2) { g.font = `bold ${tam}px sans-serif`; if (125 + (Math.ceil(g.measureText(texto).width / (w - 100)) + 1) * tam * 1.22 < h - (rodape ? 80 : 30)) break; }
      g.fillStyle = "#f6eefc"; g.font = `bold ${tam}px sans-serif`;
      const fim = quebrar(g, texto, 44, 135, w - 88, tam * 1.22, 12);
      if (rodape) { g.fillStyle = OURO; g.font = "bold 36px sans-serif"; g.fillText(rodape, 44, Math.min(h - 34, fim + 10)); }
    });
    cartao.mesh.visible = true; colocarCartao(1); sons.central();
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

  // ---------- CADERNO no pulso esquerdo (fecha longe dos olhos, abre perto) ----------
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
  livro.add(capa, paginas.mesh);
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

  function desenharCaderno() {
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
      g.fillStyle = LILAS; g.font = "bold 24px sans-serif"; g.fillText("CENTRAL", 48, 54);
      g.fillStyle = "#fff4dc"; g.font = "bold 26px sans-serif"; quebrar(g, estado.central, 48, 86, w / 2 - 100, 30, 2);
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
      const nome = estado.pistas.has("comanda") && estado.pistas.has("placa4");
      const trab = estado.pistas.has("cracha");
      titulo("Quem é o rapaz da mesa 4?", nome && trab);
      linha("Nome:", "Rafael", nome); linha("Trabalho:", "manutenção da estação", trab);
      y += 14;
      const ficou = estado.falhas.has("maleta"), levou = estado.pistas.has("voce");
      titulo("O que houve com a maleta dele?", ficou && levou);
      linha("A Central diz:", "ele levou", true); linha("O original:", "ficou na mesa", ficou); linha("Quem levou:", "eu, por engano", levou);
      y += 14;
      const q3 = nome && trab && ficou && levou;
      titulo(q3 ? "Por que ele estaria atrás de mim?" : "? ? ?", estado.respondida);
      if (q3 && !estado.respondida) {
        g.font = "26px sans-serif"; g.fillStyle = "#6b5a45"; g.fillText("Toque na resposta (página da direita).", 50, y); y += 40;
      } else if (estado.respondida) linha("", "queria a maleta de volta", true);
      // --- Página direita: pistas + falhas (+ respostas)
      const x0 = w / 2 + 34, larg = w / 2 - 70;
      g.font = "bold 30px Georgia"; g.fillStyle = TINTA; g.fillText(`Pistas ${estado.pistas.size}`, x0, 62);
      g.textAlign = "right"; g.fillStyle = estado.falhas.size === 3 ? "#1f7a8a" : TINTA;
      g.fillText(`Falhas da Central ${estado.falhas.size}/3`, w - 40, 62); g.textAlign = "left";
      let yy = 110;
      if (q3 && !estado.respondida) {
        g.font = "bold 30px Georgia"; g.fillStyle = TINTA; g.fillText("Por que ele estaria atrás de mim?", x0, yy); yy += 26;
        RESPOSTAS.forEach((r, i) => {
          const by = yy + 16 + i * 110;
          caixa(g, x0, by, larg, 90, 16, "rgba(255,201,74,.22)", "#c08a1a", 4);
          g.fillStyle = TINTA; g.font = "bold 32px sans-serif"; g.fillText(r.texto, x0 + 24, by + 56, larg - 40);
          botoesResp.push({ i, u0: x0 / w, u1: (x0 + larg) / w, v0: 1 - (by + 90) / h, v1: 1 - by / h });
        });
        yy += 16 + 3 * 110 + 20;
      }
      const lista = [...[...estado.falhas].map(id => ({ ...FALHAS[id], falha: true })).reverse(), ...[...estado.pistas].map(id => PISTAS[id]).reverse()];
      for (const item of lista) {
        if (yy > h - 90) break;
        g.font = "bold 26px sans-serif"; g.fillStyle = item.falha ? "#1f7a8a" : "#7a4b14";
        g.fillText((item.falha ? "◆ FALHA · " : "● ") + item.titulo, x0, yy + 6); yy += 34;
        g.font = "26px Georgia"; g.fillStyle = TINTA; yy = quebrar(g, item.texto, x0 + 22, yy + 4, larg - 30, 32, 2) + 6;
      }
      if (!lista.length) { g.font = "italic 28px Georgia"; g.fillStyle = "#9b8a74"; quebrar(g, "Nada anotado ainda. Objetos com poeira brilhante guardam informação: pegue e olhe de perto.", x0, yy + 20, larg, 36); }
    });
  }
  desenharCaderno();
  function anotar(texto, { novidade = true } = {}) {
    estado.central = texto; estado.novidade = novidade; desenharCaderno();
    sons.central(); vibrarMao("left", .35, 50);
  }

  // ---------- Fluxo de descobertas ----------
  function ganharPista(id, origem) {
    if (estado.pistas.has(id)) return false;
    estado.pistas.add(id); estado.semProgresso = 0; estado.nivelDica = 0;
    sons.pista(); vibrarTodas(.6, 80);
    voarAteCaderno(origem ?? cabeca, "+ " + PISTAS[id].titulo, OURO);
    reagir(id); desenharCaderno();
    canvas.dataset.pistas = [...estado.pistas].join(",");
    return true;
  }
  function ganharFalha(id, origem) {
    if (estado.falhas.has(id)) return false;
    estado.falhas.add(id); estado.semProgresso = 0; estado.nivelDica = 0;
    sons.glitch(); setTimeout(() => sons.pista(), 350); vibrarTodas(.8, 120);
    voarAteCaderno(origem ?? cabeca, `FALHA ${estado.falhas.size}/3 · ${FALHAS[id].titulo}`, CIANO);
    if (id === "maleta") estado.corrigido = true;
    reagir(id); desenharCaderno();
    canvas.dataset.falhas = [...estado.falhas].join(",");
    return true;
  }
  // A Central comenta cada descoberta e aponta o próximo "porquê".
  function reagir(id) {
    const s = estado.pistas, f = estado.falhas;
    const nome = s.has("comanda") && s.has("placa4");
    const txt = {
      xicaraTeo: "Essa era a sua mesa, a 7. O rapaz sentou na mesa 4, perto do balcão.",
      placa4: s.has("comanda") ? "Mesa 4 + comanda da mesa 4: ele se chama Rafael." : "Mesa 4. A barista anota cada pedido numa comanda...",
      comanda: s.has("placa4") ? "Mesa 4 + comanda da mesa 4: ele se chama Rafael." : "Comanda da mesa 4. Qual é a mesa do rapaz?",
      comandaTeo: "Você pediu às 15:31. Guarde esse horário.",
      cracha: (nome ? "Rafael trabalha na manutenção da estação." : "Alguém da manutenção da estação, nome rasgado. Será o rapaz da mesa 4?") + " Saiu com tanta pressa que deixou cair isso... e eu montei ele levando a maleta com calma?",
      fala1: "O nome está numa comanda no balcão.",
      fala2: "\"Largou tudo na mesa\"... mas eu montei ele levando a maleta. Confira com a lupa.",
      voce: "Você pegou a maleta dele achando que era a sua. Elas são quase iguais.",
      maleta: "Errei: a maleta ficou na mesa. Corrigi a cena. Mas quem a levou depois? Avance a fita.",
      vulto: "Não havia ninguém na janela. Preenchi com o seu medo.",
      relogio: "Eram 15h40, não 17h. Dava tempo de chegar a outro lugar às 17h.",
    }[id];
    if (txt) anotar(txt);
    const q3 = nome && s.has("cracha") && f.has("maleta") && s.has("voce");
    if (q3 && !estado.respondida && (id === "voce" || id === "maleta" || id === "cracha" || id === "comanda" || id === "placa4"))
      setTimeout(() => anotar("Você já sabe quem ele é e o que aconteceu. Responda no caderno: por que ele estaria atrás de você?"), 2500);
  }
  function responder(i) {
    if (estado.respondida) return;
    const r = RESPOSTAS[i];
    if (!r.certa) { sons.erro(); vibrarTodas(.2, 60); anotar("Não se sustenta: " + r.contra); return; }
    estado.respondida = true; sons.pista(); vibrarTodas(.7, 90);
    anotar("Ele queria a maleta de volta. Mas por que ela importa tanto? Abra a maleta (está na mesa 4).");
    voarAteCaderno(posMaleta, "RESPOSTA ✓", CIANO);
  }
  function abrirFecho(i) {
    if (!estado.respondida) { anotar("A maleta não é minha... preciso entender por que ele viria atrás de mim primeiro."); sons.erro(); return; }
    if (estado.fechos[i]) return;
    estado.fechos[i] = true; sons.tique(); sons.pegar(); vibrarTodas(.5, 40);
    if (estado.fechos.every(Boolean)) anotar("Os fechos abriram. Levante a tampa.");
  }
  function checarTampa() {
    if (!estado.aberta && estado.tampa > 1.15) {
      estado.aberta = true; estado.tampa = Math.max(estado.tampa, 1.9); sons.soltar();
      ganharPista("ordens", posMaleta); anotar("Ordens de serviço... e um recibo dobrado por cima. Pegue o recibo.");
    }
  }
  function lerRecibo() {
    if (estado.reciboLido) return;
    estado.reciboLido = true; ganharPista("recibo", recibo.position); finalizar();
  }
  function finalizar() {
    estado.terminou = true; desenharCaderno();
    setTimeout(() => sons.concluir(), 900);
    const extra = estado.falhas.size < 3 ? ` Ainda há ${3 - estado.falhas.size} falha(s) da Central escondida(s) no café.` : " Você achou todas as falhas da Central.";
    mostrarCartao("MEMÓRIA CONCLUÍDA", "Rafael não te perseguia: queria a maleta de volta, com as ordens de serviço do portão de carga. Alguém mais queria esses papéis. No recibo: Galeria da Estação, armário 12, 17h." + extra,
      { cor: CIANO, segundos: 18, rodape: "Próxima memória: a Galeria." });
    canvas.dataset.investigacao = "concluida";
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
    anotar("Essa lupa mostra o fragmento ORIGINAL. Olhe através dela para algo da cena: se eu montei errado, você vê a verdade em ciano. A fita ao lado muda o momento.");
  }
  function chamarFita() {
    if (estado.tocouFita) return;
    estado.chamaFita = relogio + 4; sons.tique(); setTimeout(() => sons.tique(), 220);
  }
  function comecar() {
    if (!estado.introAberta) return;
    estado.introAberta = false; cartao.mesh.visible = false; cartaoInfo = null;
    sons.destravar(); sons.ambiente(true); sons.tique();
    canvas.dataset.investigacao = "explorando";
    anotar("Este é o seu caderno: pegue, solte onde quiser, ou devolva na sombra. Primeira pergunta: quem era o rapaz da mesa 4?");
  }
  mostrarCartao("CENTRAL · MEMÓRIA 1 · CAFÉ DA ESTAÇÃO",
    "No áudio você disse: \"acho que o cara do café veio atrás de mim\". Montei essa lembrança com o que sobrou, mas algo nela não bate. Recriei duas ferramentas num formato que sua mente reconhece: um CADERNO, onde eu anoto o que você descobre, e uma LUPA, que mostra o fragmento original. Estão flutuando ao lado da fita do tempo.",
    { fixo: true, rodape: renderer.xr.isPresenting ? "Aperte qualquer botão para começar" : "Clique na tela para começar" });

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
  function segurado(obj) { return fisica?.segurando?.(obj) ?? null; }

  // ---------- Falhas: alvos da lupa ----------
  const alvosLupa = () => [
    { id: "maleta", ponto: posOriginal, raio: .3 },
    !estado.corrigido && estado.tempo > DIFERE && estado.tempo < TEO_PEGA && { id: "maleta", ponto: posCarregada, raio: .3 },
    cena?.pontos?.vulto && { id: "vulto", ponto: cena.pontos.vulto, raio: .5 },
    cena?.pontos?.relogio && { id: "relogio", ponto: cena.pontos.relogio, raio: .3 },
    P.placa4 && { id: "confere", ponto: P.placa4.getWorldPosition(new T.Vector3()), raio: .2 },
    P.xicaraTeo && { id: "confere", ponto: P.xicaraTeo.getWorldPosition(new T.Vector3()), raio: .2 },
    { id: "confere", ponto: witness.actor.getWorldPosition(new T.Vector3()).setY(1.2), raio: .15 },
  ].filter(Boolean);
  const lupaNaMao = () => estado.seguros.has(lupa) || estado.pc === lupa;
  function alvoDaLupa() {
    if (!lupaNaMao()) return null;
    const L = lupa.position; let melhor = null, dMelhor = Infinity;
    v.set(0, 0, -1).applyQuaternion(lupa.quaternion);
    for (const a of alvosLupa()) {
      // (1) a lupa está entre o olho e o alvo, ou (2) a lupa aponta para o alvo
      v2.subVectors(a.ponto, cabeca); const comp = v2.length(); v2.normalize();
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
    if (obj === lupa || obj === livro) {
      h?.soltarObjeto?.(obj);
      const nome = obj === lupa ? "lupa" : "livro", casa = obj === lupa ? BERCO : CASA_LIVRO;
      if (obj.position.distanceTo(casa) < .35) { parada[nome].copy(casa); sons.tique(); }   // devolvido à sombra
      else parada[nome].copy(obj.position);                                            // fica flutuando ali
    }
    if (obj === recibo && !estado.reciboLido) { recibo.visible = false; reciboDentro.visible = true; estado.leituraRecibo = 0; }
    if (obj === recibo && estado.reciboLido) { recibo.visible = false; }
    sons.soltar();
  }
  function liberarMao(h) {
    for (const [obj, mao] of estado.seguros) if (mao === h) soltarObjeto(obj, h);
    h.ocupada = false;
  }
  function atualizarMaos() {
    for (const h of maos()) {
      const era = anteriorFechada.get(h) || false;
      anteriorFechada.set(h, h.closed);
      if (!h.frameReady) { if (!h.closed) liberarMao(h); continue; }
      const apertou = h.closed && !era, soltou = !h.closed && era;
      const segurando = [...estado.seguros].find(([, m]) => m === h)?.[0];
      // respostas no caderno: tocar com a ponta do dedo da mão direita
      if (estado.seguros.get(livro) !== h && abertura > .8 && botoesResp.length) {
        paginas.mesh.worldToLocal(v.copy(h.tip));
        const pw = paginas.mesh.geometry.parameters.width, ph = paginas.mesh.geometry.parameters.height;
        if (Math.abs(v.z) < .025) {
          const u = v.x / pw + .5, vv = v.y / ph + .5;
          const b = botoesResp.find(b => u > b.u0 && u < b.u1 && vv > b.v0 && vv < b.v1);
          if (b && !h.tocouResp) { h.tocouResp = true; vibrar(h.source, .4, 30); responder(b.i); }
          if (!b) h.tocouResp = false;
        } else h.tocouResp = false;
      }
      // fechos: encostar
      fechos.forEach((f, i) => {
        if (!estado.fechos[i] && (h.tip.distanceTo(f.getWorldPosition(v)) < .06 || h.midpoint.distanceTo(v) < .08)) {
          if (!h.avisouFecho) abrirFecho(i);
          h.avisouFecho = !estado.respondida;
        }
      });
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
    if (renderer.xr.isPresenting && frame) {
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
      livro.position.set(-.21, -.12, -.42); livro.quaternion.identity();
      livro.scale.setScalar(.62 * Math.min(1, camera.aspect / 1.5));
      livro.visible = !estado.introAberta; perto = true;
    }
    abertura = T.MathUtils.lerp(abertura, perto ? 1 : 0, 1 - Math.exp(-10 * dt));
    paginas.mesh.visible = abertura > .05;
    paginas.mesh.scale.set(abertura, abertura, 1);
    paginas.mesh.position.set(0, 0, .01);
    capa.visible = abertura < .9;
    if (perto && estado.novidade && abertura > .9) { estado.novidade = false; desenharCaderno(); }
    luzNovidade.material.opacity = estado.novidade ? .5 + .4 * Math.sin(relogio * 6) : 0;
  }

  // ---------- Quadro ----------
  let relogio = 0, proximaCostura = 6, costura = null;
  const flashCostura = aura(LILAS, .6, 0); scene.add(flashCostura);
  function quadro(dt, { frame = null, space = null, headPos, headQuat } = {}) {
    relogio += dt;
    if (headPos) { cabeca.copy(headPos); cabecaQ.copy(headQuat); }
    else { camera.getWorldPosition(cabeca); camera.getWorldQuaternion(cabecaQ); }
    if (estado.introAberta && frame && (cartaoInfo?.idade ?? 0) > 1.5) {
      for (const s of frame.session.inputSources) if (s.gamepad?.buttons.some(b => b.pressed)) { comecar(); break; }
    }
    if (frame) atualizarMaos();

    // tempo: a montagem repete em loop até o jogador tocar na fita
    if (estado.loop) {
      if (estado.pausaLoop > 0) { estado.pausaLoop -= dt; if (estado.pausaLoop <= 0) estado.tempo = 0; }
      else { estado.tempo += dt; if (estado.tempo >= DURACAO) { estado.tempo = DURACAO; estado.pausaLoop = 2.5; } }
    }
    const vel = dt > 0 ? (estado.tempo - estado.tempoAnterior) / dt : 0;
    sons.rebobinar(estado.seguros.has(alca) || estado.arrastandoPC ? vel : 0);
    estado.tempoAnterior = estado.tempo;

    // lupa: o que ela mostra
    const alvo = alvoDaLupa();
    const original = !!alvo && alvo.id !== "confere";
    // montagem + original
    witness.pose(estado.tempo, true, false);
    fantasma.position.copy(maleta.position); fantasma.quaternion.copy(maleta.quaternion);
    if (estado.tempo > 4.1) posOriginal.copy(witness.naMesa); else posOriginal.copy(maleta.position);  // a mesa 4, onde tudo acontece
    posOriginal.y += .06;
    witness.pose(estado.tempo, false, estado.corrigido);
    posMaleta.copy(estado.corrigido ? witness.naMesa : maleta.position); posMaleta.y += .06;
    posCarregada.copy(maleta.position); posCarregada.y += .06;
    if (estado.aberta) estado.tampa = Math.max(estado.tampa, 1.9);
    tampa.rotation.x = -estado.tampa;
    fechos.forEach((f, i) => { f.rotation.x = T.MathUtils.lerp(f.rotation.x, estado.fechos[i] ? -1.3 : 0, 1 - Math.exp(-12 * dt)); });
    const verMaleta = alvo?.id === "maleta";
    fantasma.visible = verMaleta && (!estado.corrigido || estado.tempo > TEO_PEGA - .2);
    matFantasma.opacity = .4 + .2 * Math.sin(relogio * 6);
    witness.mostrarFantasma?.(verMaleta && estado.tempo > 4.1);
    cena?.vulto?.mostrar(alvo?.id === "vulto");
    cena?.relogio?.mostrar(alvo?.id === "relogio");
    sons.fragmento(original);
    vidro.material.opacity = alvo ? .38 : .18;

    // examinar com a lupa: segurar a mira ~0.8 s
    const faixa = estado.tempo < DIFERE ? 0 : estado.tempo < TEO_PEGA ? 1 : 2;   // mudar de trecho reexamina
    const mesmo = alvo && estado.olhar.alvo && alvo.id === estado.olhar.alvo.id && alvo.ponto.distanceTo(estado.olhar.alvo.ponto) < .3 && (alvo.id !== "maleta" || estado.olhar.faixa === faixa);
    if (!mesmo) estado.olhar.faixa = faixa;
    if (mesmo) { estado.olhar.t += dt; estado.olhar.alvo.ponto.copy(alvo.ponto); }
    else { estado.olhar.alvo = alvo ? { id: alvo.id, ponto: alvo.ponto.clone() } : null; estado.olhar.t = 0; estado.olhar.feito = false; }
    if (alvo && !estado.olhar.feito) { anel.geometry.dispose(); anel.geometry = new T.RingGeometry(.075, .085, 32, 1, Math.PI / 2, -Math.PI * 2 * Math.min(1, estado.olhar.t / .8) - .001); }
    anel.material.color.set(original ? CIANO : "#ffffff"); anel.visible = !!alvo && !estado.olhar.feito;
    if (alvo && estado.olhar.t > .8 && !estado.olhar.feito) {
      estado.olhar.feito = true;
      if (alvo.id === "confere") { mostrarSelo("✓ confere", CIANO); sons.tique(); }
      else if (alvo.id === "maleta") {
        if (estado.tempo < DIFERE) { mostrarSelo("✓ por enquanto", CIANO); if (!estado.falhas.has("maleta")) anotar("Até aqui as duas versões batem. E depois que ele levanta?"); }
        else if (estado.tempo < TEO_PEGA) { if (!ganharFalha("maleta", posMaleta)) mostrarSelo("já anotado", CIANO); else mostrarSelo("FALHA!", CIANO); }
        else { if (!estado.falhas.has("maleta")) ganharFalha("maleta", posMaleta); ganharPista("voce", posMaleta); mostrarSelo("sou eu!", CIANO); }
      } else { if (ganharFalha(alvo.id, alvo.ponto)) mostrarSelo("FALHA!", CIANO); else mostrarSelo("já anotado", CIANO); }
    }
    if (selo.mesh.visible && relogio > selo.ate) selo.mesh.visible = false;

    // PC: lupa e recibo presos à câmera
    if (estado.pc === lupa) { camera.localToWorld(lupa.position.set(0, -.02, -.32)); camera.getWorldQuaternion(lupa.quaternion); }
    if (estado.pc === recibo) { camera.localToWorld(recibo.position.set(.05, -.03, -.3)); camera.getWorldQuaternion(recibo.quaternion); recibo.rotateY(estado.versoPC ? Math.PI : 0); }
    if (!lupaNaMao()) { lupa.position.lerp(parada.lupa, .15); lupa.quaternion.slerp(q.identity(), .15); lupa.position.y += .0005 * Math.sin(relogio * 2); }

    // exame dos objetos com informação: segurar ~0.5 s
    for (const e of examinaveis) {
      const mao = segurado(e.obj);
      e.obj.getWorldPosition(v);
      if (e.poeira) { e.poeira.centro.copy(v); e.poeira.alvo = estado.pistas.has(e.id) ? 0 : (estado.nivelDica >= 2 && e.id === sugestao()?.id ? 1 : .45); e.poeira.atualizar(relogio, dt); }
      if (mao) {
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
      if (e.fora > (e.id && !estado.pistas.has(e.id) ? 15 : 40) && fisica?.voltarCasa?.(e.obj)) { e.fora = 0; sons.tique(); }
    }
    poeiraMaleta.centro.copy(posMaleta); poeiraMaleta.alvo = estado.respondida && !estado.aberta ? .8 : 0; poeiraMaleta.atualizar(relogio, dt);

    // recibo: ler o verso
    if (recibo.visible && !estado.reciboLido) {
      v.set(0, 0, -1).applyQuaternion(recibo.quaternion); v2.subVectors(cabeca, recibo.position).normalize();
      if (v.dot(v2) > .35 || estado.versoPC) estado.leituraRecibo += dt; else estado.leituraRecibo = Math.max(0, estado.leituraRecibo - dt * .5);
      if (estado.leituraRecibo > .8) lerRecibo();
    }

    // barista: olha para você quando chega perto e fala o que sabe
    const baristaPos = cena?.pontos?.barista ?? new T.Vector3(4.3, 1.6, -4.25);
    const pertoBarista = Math.hypot(cabeca.x - baristaPos.x, cabeca.z - baristaPos.z) < 3.5;
    cena?.barista?.olhar(pertoBarista ? cabeca : null);
    if (pertoBarista && !estado.baristaViu) { sons.foco(); sons.tique(); }
    estado.baristaViu = pertoBarista;
    if (pertoBarista && !estado.introAberta && relogio > estado.falouBarista) {
      estado.falouBarista = relogio + 9;
      if (!estado.pistas.has("comanda")) { cena?.barista?.falar("O rapaz da mesa 4? Sempre pede coado. O nome tá na comanda, ali no balcão.", 6); ganharPista("fala1", baristaPos); }
      else if (!estado.pistas.has("fala2")) { cena?.barista?.falar("O Rafael? Saiu correndo, atrasado pro turno... largou tudo na mesa.", 6); ganharPista("fala2", baristaPos); }
      else cena?.barista?.falar(estado.respondida ? "Se achar o Rafael, devolve as coisas dele, tá?" : "Mais um café?", 4);
    }

    // costura: as falhas da Central piscam lilás de vez em quando (sutil)
    if (relogio > proximaCostura && !estado.introAberta) {
      const op = [!estado.falhas.has("vulto") && cena?.pontos?.vulto, !estado.falhas.has("relogio") && cena?.pontos?.relogio, !estado.falhas.has("maleta") && estado.tempo > DIFERE && estado.tempo < TEO_PEGA && maleta.getWorldPosition(new T.Vector3())].filter(Boolean);
      if (op.length) { costura = { p: op[Math.floor(Math.random() * op.length)], t: 0 }; }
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
      const nivel = estado.semProgresso > 120 ? 3 : estado.semProgresso > 80 ? 2 : estado.semProgresso > 40 ? 1 : 0;
      if (nivel > estado.nivelDica) { estado.nivelDica = nivel; const s = sugestao(); if (s && nivel !== 2) anotar("Dica: " + s.dica); }
    }
    atualizarTrilha(dt);
    atualizarVoos(dt);

    // marcadores de ferramenta (fita/lupa): aura dourada pulsando
    const chamando = relogio < estado.chamaFita;
    alcaAura.material.opacity = estado.seguros.has(alca) || estado.arrastandoPC ? .9 : chamando ? .6 + .4 * Math.sin(relogio * 12) : .3 + .2 * Math.sin(relogio * 4);
    alcaAura.scale.setScalar(chamando ? .32 : .22);
    posicionarAlca(); desenharPlacaFita();

    if (cartaoInfo) {
      cartaoInfo.idade += dt; colocarCartao(1 - Math.exp(-2.5 * dt));
      if (!cartaoInfo.fixo) { cartaoInfo.resta -= dt; if (cartaoInfo.resta <= 0) { cartao.mesh.visible = false; cartaoInfo = null; } }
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
  }

  // Próximo passo útil (para dicas): sempre um "porquê", nunca uma ordem seca.
  function sugestao() {
    const s = estado.pistas, f = estado.falhas;
    const pos = o => o?.getWorldPosition(new T.Vector3());
    if (!s.has("placa4")) return { id: "placa4", alvo: pos(P.placa4), dica: "Cada mesa tem um número. Qual é a mesa do rapaz?" };
    if (!s.has("comanda")) return { id: "comanda", alvo: pos(P.comandaRafael), dica: "A barista prende as comandas no balcão. Procure a da mesa 4." };
    if (!s.has("cracha")) return { id: "cracha", alvo: pos(P.cracha), dica: "Ele saiu com pressa. Deixou cair alguma coisa perto da cadeira?" };
    if (!f.has("maleta")) return { id: null, alvo: lupa.position, dica: "A barista disse que ele largou tudo. Pegue a lupa e olhe a maleta depois que ele levanta." };
    if (!s.has("voce")) return { id: null, alvo: alca.position, dica: "Se a maleta ficou, quem a levou? Avance a fita até o fim e olhe a mesa pela lupa." };
    if (!estado.respondida) return { id: null, alvo: livro.position, dica: "Chegue perto do caderno e toque na resposta com o dedo." };
    if (!estado.aberta) return { id: null, alvo: posMaleta, dica: "Encoste nos dois fechos dourados da maleta e levante a tampa." };
    return { id: null, alvo: reciboDentro.getWorldPosition(new T.Vector3()), dica: "Pegue o recibo e vire para ler o verso." };
  }
  const pontosTrilha = [];
  for (let i = 0; i < 14; i++) {
    const m = new T.Mesh(new T.CircleGeometry(.05, 14), new T.MeshBasicMaterial({ color: OURO, transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.renderOrder = 7; scene.add(m); pontosTrilha.push(m);
  }
  function atualizarTrilha() {
    const s = estado.nivelDica >= 3 ? sugestao() : null, alvo = s?.alvo;
    pontosTrilha.forEach((p, i) => {
      if (!alvo) { p.material.opacity = 0; return; }
      const u = (i + 1) / (pontosTrilha.length + 1);
      p.position.set(T.MathUtils.lerp(cabeca.x, alvo.x, u), .02, T.MathUtils.lerp(cabeca.z, alvo.z, u));
      p.material.opacity = .25 + .6 * Math.max(0, Math.sin(relogio * 5 - i * .6));
    });
  }
  function atualizarVoos(dt) {
    for (let i = voos.length - 1; i >= 0; i--) {
      const o = voos[i]; o.idade += dt;
      const m = o.p.mesh; m.lookAt(cabeca);
      if (o.idade > 1.2) {
        livro.getWorldPosition(v); m.position.lerp(v, 1 - Math.exp(-6 * dt)); m.scale.multiplyScalar(1 - 2.5 * dt);
      } else m.position.y += dt * .05;
      if (o.idade > 2) { scene.remove(m); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); voos.splice(i, 1); estado.novidade = true; }
    }
  }

  // ---------- PC (mouse) ----------
  const clicaveis = () => [maleta, alca, ...(estado.pc !== lupa ? [lupa] : []), ...(recibo.visible ? [recibo] : []), paginas.mesh];
  function cliquePC(ray) {
    if (estado.introAberta) { comecar(); return "consumido"; }
    sons.destravar();
    const hit = ray.intersectObjects(clicaveis(), true)[0];
    if (!hit) {
      if (estado.pc === lupa) { estado.pc = null; sons.soltar(); return "consumido"; }
      if (estado.pc === recibo && estado.reciboLido) { estado.pc = null; recibo.visible = false; sons.soltar(); return "consumido"; }
      return null;
    }
    const o = hit.object; const sobe = alvo => { for (let x = o; x; x = x.parent) if (x === alvo) return true; return false; };
    if (o === paginas.mesh && hit.uv) {
      const b = botoesResp.find(b => hit.uv.x > b.u0 && hit.uv.x < b.u1 && hit.uv.y > b.v0 && hit.uv.y < b.v1);
      if (b) responder(b.i);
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
    if (!estado.arrastandoPC) return;
    estado.tempo = T.MathUtils.clamp(estado.tempo + dxPixels * .015, 0, DURACAO);
  }
  function soltarPC() { if (estado.arrastandoPC) { estado.arrastandoPC = false; sons.soltar(); } }

  return {
    quadro, cliquePC, arrastePC, soltarPC, sons, estado,
    soltarControles() { maos().forEach(liberarMao); },
    destravarAudio() { sons.destravar(); },
    reproduzir() { estado.loop = true; estado.tempo = 0; estado.pausaLoop = 0; },
  };
}
