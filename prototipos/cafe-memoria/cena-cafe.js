// cena-cafe.js — pistas da investigação no salão (xícara, plaquinhas, comandas, crachá,
// maleta do Téo, relógio, vulto na janela) e a fala/olhar do barista.
// Chamar criarCenaCafe(scene) ANTES de criarFisica: os objetos com userData.pegavel
// são registrados automaticamente quando a física é criada.
import * as T from "../../demo/assets/three.module.min.js";
import { criarMaleta } from "./pecas-cafe.js";
import { criarXicaraPires } from "./mesa-v2.js";
import { olharBarista, cabecaBarista } from "./salao-cafe.js";

const TAMPO = .879;
const mats = new Map();
function lambert(cor) {
  if (!mats.has(cor)) mats.set(cor, new T.MeshLambertMaterial({ color: cor, flatShading: true }));
  return mats.get(cor);
}
function caixa(pai, cor, x, y, z, w, h, d) {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), typeof cor === "string" ? lambert(cor) : cor);
  m.position.set(x, y, z); pai.add(m); return m;
}
function tela(w, h, desenhar) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  desenhar(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// Papel frente/verso (duas faces, para o texto não aparecer espelhado no verso).
function folha(w, h, mapa, verso = "#e8d6b4", versoMapa = null) {
  const g = new T.Group();
  const geo = new T.PlaneGeometry(w, h);
  const frente = new T.Mesh(geo, new T.MeshLambertMaterial({ map: mapa }));
  const tras = new T.Mesh(geo, versoMapa ? new T.MeshLambertMaterial({ map: versoMapa }) : lambert(verso));
  tras.rotation.y = Math.PI; tras.position.z = -.0006;
  g.add(frente, tras);
  return g;
}

// ---------------------------------------------------------------- pistas
function criarXicaraTeo() {
  const xic = criarXicaraPires({ comPires: true });
  xic.name = "Xícara do Téo";
  xic.scale.setScalar(1.25);
  const nome = tela(512, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#fff4dc"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "italic bold 104px 'Comic Sans MS', 'Segoe Print', cursive";
    g.fillText("Téo", w / 2, h / 2 + 6);
  });
  // Faixa cônica colada no corpo, do lado oposto à asa (asa em +x).
  const faixa = new T.Mesh(new T.CylinderGeometry(.0462, .0392, .040, 28, 1, true, -Math.PI / 2 - 1.15, 2.3),
    new T.MeshBasicMaterial({ map: nome, transparent: true, depthWrite: false }));
  faixa.position.y = .006 + .042;
  xic.add(faixa);
  xic.userData.pegavel = { material: "ceramica", quebravel: false };
  return xic;
}

function criarPlaca(numero) {
  const g = new T.Group(); g.name = "Plaquinha da mesa " + numero;
  const mapa = tela(256, 320, (c, w, h) => {
    c.fillStyle = "#f4e3c0"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "#773d60"; c.lineWidth = 12; c.strokeRect(10, 10, w - 20, h - 20);
    c.fillStyle = "#773d60"; c.textAlign = "center"; c.textBaseline = "middle";
    c.font = "bold 40px Georgia"; c.fillText("MESA", w / 2, 58);
    c.font = "bold 210px Georgia"; c.fillText(String(numero), w / 2, 196);
  });
  const p = folha(.08, .10, mapa, null, mapa);
  p.position.y = .062; p.rotation.x = -.12;
  g.add(p);
  caixa(g, "#3a2946", 0, .007, 0, .095, .014, .045);
  caixa(g, "#be9458", 0, .016, .0, .085, .006, .012);
  g.userData.pegavel = { material: "papel", quebravel: false };
  return g;
}

function criarComanda(mesa, nome, pedido, hora) {
  const g = new T.Group(); g.name = `Comanda ${mesa} · ${nome}`;
  const mapa = tela(256, 384, (c, w, h) => {
    c.fillStyle = "#fbf3df"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#c95a4b"; c.fillRect(0, 0, w, 30);
    c.strokeStyle = "rgba(90,120,170,.35)"; c.lineWidth = 2;
    for (let y = 150; y < h; y += 46) { c.beginPath(); c.moveTo(14, y); c.lineTo(w - 14, y); c.stroke(); }
    c.fillStyle = "#2b2140"; c.textAlign = "center"; c.textBaseline = "alphabetic";
    c.font = "bold 62px Arial"; c.fillText(mesa, w / 2, 96, w - 20);
    c.fillStyle = "#1f3b7a"; c.font = "italic bold 54px 'Segoe Print', 'Comic Sans MS', cursive";
    c.fillText(nome, w / 2, 176, w - 20);
    c.font = "italic bold 40px 'Segoe Print', 'Comic Sans MS', cursive";
    c.fillText(pedido, w / 2, 240, w - 16);
    c.fillStyle = "#2b2140"; c.font = "bold 66px 'Courier New', monospace";
    c.fillText(hora, w / 2, 336);
  });
  const p = folha(.08, .12, mapa, "#efe3c8");
  p.position.y = -.06;
  g.add(p);
  caixa(g, "#9c8585", 0, -.004, .003, .03, .014, .006);   // prendedor
  g.userData.pegavel = { material: "papel", quebravel: false };
  return g;
}

function criarCracha() {
  const g = new T.Group(); g.name = "Crachá caído";
  const mapa = tela(512, 330, (c, w, h) => {
    c.fillStyle = "#f2f0ea"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#e4b42a"; c.fillRect(0, 0, w, 70);
    c.fillStyle = "#1d2433"; c.textAlign = "left"; c.textBaseline = "middle";
    c.font = "bold 44px Arial"; c.fillText("MANUTENÇÃO", 24, 38, w - 40);
    c.font = "bold 30px Arial"; c.fillText("ESTAÇÃO DA LUZ", 24, 104, w - 40);
    c.fillStyle = "#9aa0ac"; c.fillRect(24, 132, 130, 160);           // foto
    c.fillStyle = "#6b7180"; c.beginPath(); c.arc(89, 192, 34, 0, 7); c.fill();
    c.fillRect(49, 236, 80, 56);
    c.fillStyle = "#1d2433"; c.font = "bold 52px Arial"; c.fillText("R", 176, 172, 310);
    // nome riscado / raspado
    c.strokeStyle = "#20232b"; c.lineWidth = 9; c.lineCap = "round";
    c.fillStyle = "#f2f0ea"; c.beginPath(); c.moveTo(215, 120); c.lineTo(500, 118); c.lineTo(490, 214); c.lineTo(205, 222); c.fill();   // pedaço rasgado
    for (let i = 0; i < 7; i++) {
      c.beginPath(); c.moveTo(170 + i * 3, 150 + i * 7); c.lineTo(486 - i * 5, 146 + i * 8 + (i % 2) * 10); c.stroke();
    }
    c.fillStyle = "#c0392b"; c.font = "bold 50px Arial"; c.fillText("turno 16h", 176, 262, 310);
    c.strokeStyle = "#1d2433"; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
  });
  const p = folha(.105, .068, mapa, "#d8d4cc");
  p.rotation.x = -Math.PI / 2; p.position.y = .004;
  g.add(p);
  caixa(g, "#d8d4cc", 0, .0015, 0, .108, .003, .071);
  const fita = new T.Mesh(new T.TorusGeometry(.032, .004, 5, 20, Math.PI * 1.5), lambert("#2c5aa0"));
  fita.rotation.set(-Math.PI / 2, 0, Math.PI * 1.25); fita.position.set(0, .004, -.062);
  g.add(fita);
  g.scale.setScalar(1.2);
  g.userData.pegavel = { material: "papel", quebravel: false };
  return g;
}

function criarMaletaTeo() {
  const m = criarMaleta();
  m.name = "Maleta do Téo (sem faixa)";
  const remover = [];
  m.traverse(o => {
    if (!o.isMesh) return;
    if (o.material?.color?.getHexString?.() === "ffd04d") remover.push(o);
    else if (o.material?.color?.getHexString?.() === "4a2f2a") o.material = lambert("#3b2a2c");
    else if (o.material?.color?.getHexString?.() === "5d3b33") o.material = lambert("#4a3536");
  });
  if (m.userData.pasta) remover.push(m.userData.pasta);
  for (const o of remover) o.removeFromParent();
  // Em pé, alça para cima, encostada no banquinho da mesa 7.
  const encosto = new T.Group(), giro = new T.Group();
  encosto.add(giro); giro.add(m);
  m.rotation.x = -Math.PI / 2; m.position.y = .16;
  giro.rotation.y = Math.PI / 2;
  encosto.rotation.z = -.14;
  encosto.position.set(-1.90, 0, -1.80);
  encosto.name = "Maleta do Téo";
  return encosto;
}

function criarRegistradora() {
  const g = new T.Group(); g.name = "Caixa registradora";
  caixa(g, "#3a2946", 0, .045, 0, .30, .09, .26);
  const topo = caixa(g, "#60466d", 0, .12, -.03, .28, .07, .18); topo.rotation.x = -.35;
  caixa(g, "#1d1a24", 0, .19, -.08, .16, .06, .02);
  caixa(g, "#f4dfbc", .10, .1, .1, .06, .01, .04);
  return g;
}

// ---------------------------------------------------------------- relógio
function criarRelogio() {
  const g = new T.Group(); g.name = "Relógio de parede";
  const face = tela(512, 512, (c, w, h) => {
    c.fillStyle = "#f6ecd6"; c.beginPath(); c.arc(256, 256, 250, 0, 7); c.fill();
    c.fillStyle = "#2a2039"; c.textAlign = "center"; c.textBaseline = "middle";
    c.font = "bold 58px Georgia";
    for (let i = 1; i <= 12; i++) {
      const a = i / 12 * Math.PI * 2;
      c.fillText(String(i), 256 + Math.sin(a) * 196, 256 - Math.cos(a) * 196);
    }
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * Math.PI * 2, r0 = i % 5 ? 232 : 220;
      c.lineWidth = i % 5 ? 3 : 7; c.strokeStyle = "#2a2039";
      c.beginPath(); c.moveTo(256 + Math.sin(a) * r0, 256 - Math.cos(a) * r0);
      c.lineTo(256 + Math.sin(a) * 244, 256 - Math.cos(a) * 244); c.stroke();
    }
    c.font = "italic 26px Georgia"; c.fillStyle = "#773d60"; c.fillText("Café da Estação", 256, 340);
  });
  const R = .30;
  const mostrador = new T.Mesh(new T.CircleGeometry(R, 40), new T.MeshBasicMaterial({ map: face }));
  g.add(mostrador);
  const aro = new T.Mesh(new T.TorusGeometry(R + .012, .022, 6, 40), lambert("#3a2946"));
  g.add(aro);
  const fundo = new T.Mesh(new T.CylinderGeometry(R + .02, R + .02, .05, 32), lambert("#5c4468"));
  fundo.rotation.x = Math.PI / 2; fundo.position.z = -.03; g.add(fundo);
  function ponteiro(comp, larg, cor, z) {
    const piv = new T.Group(); piv.position.z = z;
    const m = new T.Mesh(new T.BoxGeometry(larg, comp, .006), new T.MeshBasicMaterial({ color: cor }));
    m.position.y = comp / 2 - .03; piv.add(m); g.add(piv);
    return piv;
  }
  const horas = ponteiro(.17, .022, "#1c1626", .008);
  const minutos = ponteiro(.25, .013, "#1c1626", .014);
  const pino = new T.Mesh(new T.CylinderGeometry(.014, .014, .02, 12), lambert("#be9458"));
  pino.rotation.x = Math.PI / 2; pino.position.z = .018; g.add(pino);
  // parede esquerda, entre a placa "Feito aqui" e os quadros
  g.position.set(-5.86, 2.62, -.35);
  g.rotation.y = Math.PI / 2;
  const CENTRAL = 17 * 60, ORIGINAL = 15 * 60 + 40;
  let atual = CENTRAL, alvo = CENTRAL;
  function aplicar() {
    const h = (atual / 60) % 12, m = atual % 60;
    horas.rotation.z = -h / 12 * Math.PI * 2;
    minutos.rotation.z = -m / 60 * Math.PI * 2;
  }
  aplicar();
  return {
    obj: g,
    mostrar(original) { alvo = original ? ORIGINAL : CENTRAL; },
    atualizar(dt) {
      if (atual === alvo) return;
      const d = alvo - atual;
      const passo = Math.sign(d) * Math.max(Math.abs(d) * Math.min(1, dt * 2.6), dt * 12);
      atual = Math.abs(passo) >= Math.abs(d) ? alvo : atual + passo;
      aplicar();
    },
    get minutos() { return atual; },
  };
}

// ---------------------------------------------------------------- vulto
function criarVulto() {
  const mapa = tela(256, 384, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = "#15111c";
    // ombros / casaco (cortado na cintura pelo peitoril)
    c.beginPath();
    c.moveTo(18, h); c.lineTo(26, 250); c.quadraticCurveTo(34, 196, 92, 184);
    c.lineTo(164, 184); c.quadraticCurveTo(222, 196, 230, 250); c.lineTo(238, h); c.closePath(); c.fill();
    c.fillRect(108, 150, 40, 44);                         // pescoço
    c.beginPath(); c.ellipse(128, 118, 40, 50, 0, 0, 7); c.fill();   // cabeça
    c.beginPath(); c.ellipse(128, 82, 78, 13, 0, 0, 7); c.fill();    // aba do chapéu
    c.beginPath(); c.moveTo(84, 82); c.lineTo(92, 30); c.quadraticCurveTo(128, 14, 164, 30);
    c.lineTo(172, 82); c.closePath(); c.fill();          // copa
    c.fillStyle = "#2a2233"; c.fillRect(88, 66, 80, 10); // fita do chapéu
    c.strokeStyle = "#2a2233"; c.lineWidth = 4;           // gola
    c.beginPath(); c.moveTo(100, 186); c.lineTo(128, 240); c.lineTo(156, 186); c.stroke();
  });
  const mat = new T.MeshBasicMaterial({ map: mapa, transparent: true, opacity: .9, depthWrite: false, fog: false });
  const m = new T.Mesh(new T.PlaneGeometry(.62, .93), mat);
  m.name = "Vulto na janela";
  m.position.set(-2.95, 1.15 + .93 / 2, -4.425);   // base escondida atrás do peitoril
  m.renderOrder = 2;
  let alvo = 1, atual = 1;
  return {
    obj: m,
    mostrar(original) { alvo = original ? 0 : 1; },
    atualizar(dt) {
      if (atual === alvo) return;
      atual = alvo > atual ? Math.min(alvo, atual + dt * 1.5) : Math.max(alvo, atual - dt * 1.5);
      mat.opacity = .9 * atual;
      m.visible = atual > .001;
    },
  };
}

// ---------------------------------------------------------------- balão do barista
function quebrar(c, texto, largura) {
  const palavras = texto.split(/\s+/), linhas = [];
  let linha = "";
  for (const p of palavras) {
    const teste = linha ? linha + " " + p : p;
    if (c.measureText(teste).width > largura && linha) { linhas.push(linha); linha = p; }
    else linha = teste;
  }
  if (linha) linhas.push(linha);
  return linhas;
}
function criarBalao() {
  const canvas = document.createElement("canvas"); canvas.width = 768; canvas.height = 384;
  const c = canvas.getContext("2d");
  const mapa = new T.CanvasTexture(canvas); mapa.colorSpace = T.SRGBColorSpace;
  const mat = new T.SpriteMaterial({ map: mapa, transparent: true, depthTest: false, depthWrite: false, fog: false, opacity: 0 });
  const s = new T.Sprite(mat); s.scale.set(.96, .48, 1); s.renderOrder = 20; s.visible = false;
  s.name = "Balão do barista";
  function desenhar(texto) {
    const W = canvas.width, H = canvas.height;
    c.clearRect(0, 0, W, H);
    c.fillStyle = "#fff8ea"; c.strokeStyle = "#3a2946"; c.lineWidth = 8;
    const r = 40, x0 = 12, y0 = 12, x1 = W - 12, y1 = H - 82;
    c.beginPath();
    c.moveTo(x0 + r, y0); c.lineTo(x1 - r, y0); c.quadraticCurveTo(x1, y0, x1, y0 + r);
    c.lineTo(x1, y1 - r); c.quadraticCurveTo(x1, y1, x1 - r, y1);
    c.lineTo(W / 2 + 40, y1); c.lineTo(W / 2 - 10, H - 10); c.lineTo(W / 2 - 30, y1);
    c.lineTo(x0 + r, y1); c.quadraticCurveTo(x0, y1, x0, y1 - r);
    c.lineTo(x0, y0 + r); c.quadraticCurveTo(x0, y0, x0 + r, y0); c.closePath();
    c.fill(); c.stroke();
    c.fillStyle = "#2a2039"; c.textAlign = "center"; c.textBaseline = "middle";
    let tam = 58, linhas;
    for (; tam >= 34; tam -= 4) {
      c.font = `bold ${tam}px Arial`;
      linhas = quebrar(c, texto, x1 - x0 - 60);
      if (linhas.length * tam * 1.18 <= y1 - y0 - 30) break;
    }
    const meio = (y0 + y1) / 2, passo = tam * 1.18;
    linhas.forEach((l, i) => c.fillText(l, W / 2, meio + (i - (linhas.length - 1) / 2) * passo));
    mapa.needsUpdate = true;
  }
  let resta = 0, opac = 0;
  return {
    obj: s,
    falar(texto, segundos = 5) {
      desenhar(String(texto).slice(0, 90));
      resta = segundos; s.visible = true;
    },
    atualizar(dt) {
      resta = Math.max(0, resta - dt);
      const alvo = resta > 0 ? 1 : 0;
      opac += (alvo - opac) * Math.min(1, dt * 6);
      if (alvo === 0 && opac < .01) { opac = 0; s.visible = false; }
      mat.opacity = opac;
    },
  };
}

// ================================================================== API
export function criarCenaCafe(scene) {
  const raiz = new T.Group(); raiz.name = "Pistas do café";
  scene.add(raiz);

  // Mesa 7 (Téo): xícara com o nome, plaquinha, maleta parecida encostada no banquinho.
  const xicaraTeo = criarXicaraTeo();
  xicaraTeo.position.set(-1.80, TAMPO, -2.40); xicaraTeo.rotation.y = 1.75;   // nome virado para o banquinho
  const placa7 = criarPlaca(7);
  placa7.position.set(-1.38, TAMPO, -2.52); placa7.rotation.y = .35;
  const maletaTeo = criarMaletaTeo();
  // Mesa 4 (Rafael): plaquinha do lado oposto à maleta.
  const placa4 = criarPlaca(4);
  placa4.position.set(.40, TAMPO, -1.43); placa4.rotation.y = -.3;

  // Comandas presas num trilho na frente do balcão, ao lado da registradora.
  const registradora = criarRegistradora();
  registradora.position.set(1.98, 1.235, -3.02); registradora.rotation.y = .2;
  const trilho = new T.Group(); trilho.name = "Trilho de comandas";
  const RX0 = 1.86, RX1 = 2.80, RY = 1.205, RZ = -2.808;
  const barra = new T.Mesh(new T.CylinderGeometry(.006, .006, RX1 - RX0, 8), lambert("#be9458"));
  barra.rotation.z = Math.PI / 2; barra.position.set((RX0 + RX1) / 2, RY, RZ); trilho.add(barra);
  for (const x of [RX0 + .02, RX1 - .02]) caixa(trilho, "#be9458", x, RY, RZ - .012, .012, .012, .03);
  const dadosComandas = [
    ["Mesa 9", "Cida", "pão na chapa", "15:05"],
    ["Mesa 2", "Ana", "pingado", "15:20"],
    ["Mesa 7", "Téo", "2 coados", "15:31"],
    ["Mesa 4", "Rafael", "coado", "15:38"],
    ["Mesa 5", "Davi", "croissant", "15:12"],
  ];
  const comandas = dadosComandas.map((d, i) => {
    const cmd = criarComanda(...d);
    cmd.position.set(RX0 + .1 + i * .185, RY - .004, RZ + .009);
    cmd.rotation.z = [.05, -.04, .03, -.06, .04][i];
    raiz.add(cmd);
    return cmd;
  });
  const comandaTeo = comandas[2], comandaRafael = comandas[3];

  // Crachá caído debaixo da cadeira do Rafael.
  const cracha = criarCracha();
  cracha.position.set(.10, .007, -.62);   // acima da sombra da cadeira (y≈.005)
  cracha.rotation.y = 2.6;

  const relogio = criarRelogio();
  const vulto = criarVulto();
  const balao = criarBalao();

  raiz.add(xicaraTeo, placa7, placa4, maletaTeo, registradora, trilho, cracha, relogio.obj, vulto.obj, balao.obj);

  const pontos = {
    relogio: relogio.obj.getWorldPosition(new T.Vector3()),
    vulto: new T.Vector3(-2.95, 1.80, -4.42),
    maleta: new T.Vector3(-.2, .93, -1.34),   // maleta do Rafael na mesa 4
  };
  raiz.updateMatrixWorld(true);
  pontos.relogio.copy(relogio.obj.getWorldPosition(new T.Vector3()));

  // Barista: olhar explícito (olhar(pos)) ou automático quando o jogador chega perto.
  let alvoExplicito = null;
  const posBarista = new T.Vector3(4.30, 1.9, -4.25), cab = new T.Vector3();
  const barista = {
    olhar(pos) { alvoExplicito = pos ? pos.clone() : null; },
    falar(texto, segundos = 5) { balao.falar(texto, segundos); },
  };

  function atualizar(dt = 0, cabecaPos = null) {
    dt = Math.min(.1, Math.max(0, dt || 0));
    relogio.atualizar(dt);
    vulto.atualizar(dt);
    let alvo = alvoExplicito;
    if (!alvo && cabecaPos && Math.hypot(cabecaPos.x - posBarista.x, cabecaPos.z - posBarista.z) < 3.4) alvo = cabecaPos;
    olharBarista(alvo);
    if (balao.obj.visible) {
      if (cabecaBarista(cab)) balao.obj.position.set(cab.x - .15, cab.y + .5, cab.z + .35);
      else balao.obj.position.set(4.15, 2.35, -3.9);
    }
    balao.atualizar(dt);
  }

  return {
    raiz,
    pistas: { xicaraTeo, placa4, placa7, comandas, comandaRafael, comandaTeo, cracha, maletaTeo, relogio: relogio.obj, vulto: vulto.obj },
    relogio: { mostrar: relogio.mostrar, get minutos() { return relogio.minutos; } },
    vulto: { mostrar: vulto.mostrar },
    pontos,
    barista,
    atualizar,
  };
}
