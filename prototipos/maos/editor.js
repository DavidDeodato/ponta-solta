import * as T from "../../demo/assets/three.module.min.js";
import { DEDOS, POSES } from "./mao-xr.js";
import { amostrasDedo, colide, distanciaFormas, fecharAteTocar, ladoEditavel } from "./pegada.js";

/*
  Editor direto da pegada (lab). Sem atalhos: tudo por modos e botões.
    Modo "Dedos" ..... cada junta é uma bolinha; clique e arraste: a ponta do dedo segue o mouse,
                       só aquela junta mexe. O painel "Junta selecionada" tem os ajustes finos.
    Modo "Mover mão" . arraste a mão (no plano da tela).
    Modo "Girar mão" . arraste a mão para girar em volta da palma.
    Modo "Câmera" .... qualquer arrasto mexe a câmera.
  Em qualquer modo, arrastar fora da mão mexe a câmera.
  Pontos vermelhos = onde um dedo atravessa o objeto.
*/

const NOME_DEDO = { thumb: "polegar", "index-finger": "indicador", "middle-finger": "médio", "ring-finger": "anelar", "pinky-finger": "mínimo" };
const NOME_J = ["da base (nó da mão)", "do meio", "perto da unha"];
const COR_DEDO = { thumb: 0xff8f6b, "index-finger": 0xffd36b, "middle-finger": 0x8fe39b, "ring-finger": 0x7cc8ff, "pinky-finger": 0xd59bff };
const CENTRO_PALMA = new T.Vector3(.001, -.019, -.056);
// limites anatômicos (rad) por junta: [min, max]
const LIM = { dedo: [[-.35, 1.7], [-.08, 1.9], [-.15, 1.5]], thumb: [[-.6, 1.2], [-.3, 1.2], [-.3, 1.4]] };
const LIM_A = [-.6, .8], LIM_G = [-1, 1.6];
function limitar(d, p) {
  const L = LIM[d === "thumb" ? "thumb" : "dedo"];
  p.f = p.f.map((v, i) => T.MathUtils.clamp(v, L[i][0], L[i][1]));
  p.a = T.MathUtils.clamp(p.a, ...LIM_A); p.g = T.MathUtils.clamp(p.g, ...LIM_G);
  return p;
}
// osso que gira em cada junta j do dedo
const ossoDaJunta = (d, j) => d === "thumb"
  ? ["thumb-metacarpal", "thumb-phalanx-proximal", "thumb-phalanx-distal"][j]
  : [`${d}-phalanx-proximal`, `${d}-phalanx-intermediate`, `${d}-phalanx-distal`][j];

function papelDoOsso(nome) {
  const d = DEDOS.find(x => nome.startsWith(x));
  if (!d) return null;
  const resto = nome.slice(d.length + 1);
  const j = d === "thumb"
    ? { metacarpal: 0, "phalanx-proximal": 1, "phalanx-distal": 2, tip: 2 }[resto]
    : { "phalanx-proximal": 0, "phalanx-intermediate": 1, "phalanx-distal": 2, tip: 2 }[resto];
  return j === undefined ? null : { d, j };
}

const MODOS = [
  ["dedos", "✋ Dedos", "Clique numa <b>bolinha</b> (junta) e arraste: a ponta do dedo segue o mouse e só aquela junta mexe. Ajuste fino no painel “Junta selecionada”, à esquerda."],
  ["mover", "✥ Mover mão", "Arraste a mão para movê-la. Para mover em outra direção, gire a câmera (arrastando fora da mão) e arraste de novo."],
  ["girar", "⟳ Girar mão", "Arraste a mão para girá-la em volta da palma."],
  ["camera", "🎥 Câmera", "Arraste para girar a vista · roda do mouse = zoom · botão direito = deslocar a vista."],
];

export function ligarEditor(ctx) {
  const { renderer, cam, cena, maos, pegs, estado, porNome, aplicar, aoMudarDef } = ctx;
  const el = renderer.domElement;
  const ray = new T.Raycaster();
  const ndc = new T.Vector2();
  const $ = id => document.getElementById(id);
  let modo = "dedos", sel = null, hover = null;

  // ---------------- barra de modos e ações (sobre a cena)
  const barra = document.createElement("div");
  barra.id = "barraEditor";
  barra.innerHTML = `
    <div class="grupo">${MODOS.map(([k, t]) => `<button data-modo="${k}">${t}</button>`).join("")}</div>
    <div class="grupo"><button id="bDesfazer">↶ Desfazer</button><button id="bRefazer">↷ Refazer</button></div>
    <div class="grupo"><button id="bEncostar">Encostar todos os dedos</button><button id="bAbrir">Abrir a mão</button></div>
    <div class="grupo">
      <label><input type="checkbox" id="raiox"> raio-x</label>
      <label><input type="checkbox" id="naoAtravessar" checked> dedo para ao encostar</label>
      <label><input type="checkbox" id="mostrarJuntas" checked> bolinhas</label>
    </div>
    <div id="explica"></div>`;
  document.body.append(barra);
  const css = document.createElement("style");
  css.textContent = `
    #barraEditor{position:absolute;left:330px;right:12px;top:12px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;pointer-events:none}
    #barraEditor>*{pointer-events:auto}
    #barraEditor .grupo{display:flex;gap:2px;background:#2a1f48ee;border-radius:6px;padding:3px;align-items:center}
    #barraEditor button{margin:0;background:#4a3a72;padding:6px 10px}
    #barraEditor button.on{background:#ff604a}
    #barraEditor label{margin:0 6px;font-size:13px}
    #explica{flex-basis:100%;background:#1b1430d9;color:#ffe3aa;border-radius:6px;padding:6px 10px;font-size:13px;max-width:720px}
    #juntaSel{background:#1b1430;border-radius:6px;padding:8px;margin:8px 0}
    #juntaSel .t{color:#ffe3aa;font-size:15px;margin-bottom:4px}
    #juntaSel .vazio{color:#9d8cc8;font-size:12px}
    #juntaSel button{padding:4px 8px;font-size:12px}`;
  document.head.append(css);
  const dica = document.createElement("div");
  Object.assign(dica.style, { position: "absolute", pointerEvents: "none", background: "#1b1430e8", color: "#ffe3aa",
    font: "12px Bahnschrift,sans-serif", padding: "3px 7px", borderRadius: "4px", display: "none", whiteSpace: "nowrap", zIndex: 5 });
  document.body.append(dica);
  const painel = $("juntaSel");

  function definirModo(m) {
    modo = m;
    for (const b of barra.querySelectorAll("[data-modo]")) b.classList.toggle("on", b.dataset.modo === m);
    $("explica").innerHTML = MODOS.find(x => x[0] === m)[2] + ` <span style="color:#ff7a6a">● vermelho = dedo atravessando o objeto.</span>`;
    if (m !== "dedos") selecionar(null);
    else painelJunta();
  }
  for (const b of barra.querySelectorAll("[data-modo]")) b.onclick = () => definirModo(b.dataset.modo);

  // ---------------- marcadores de atravessar + bolinhas das juntas
  const MAXM = 90;
  const marc = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color: 0xff2a2a, depthTest: false, transparent: true, opacity: .85 }), MAXM);
  marc.renderOrder = 10; marc.frustumCulled = false; marc.count = 0;
  cena.add(marc);
  const bolas = [];
  for (const d of DEDOS) for (let j = 0; j < 3; j++) {
    const m = new T.Mesh(new T.SphereGeometry(.0034, 14, 10), new T.MeshBasicMaterial({ color: COR_DEDO[d], depthTest: false, transparent: true, opacity: .95 }));
    m.renderOrder = 12; m.userData = { d, j };
    const anel = new T.Mesh(new T.RingGeometry(.0048, .0062, 24), new T.MeshBasicMaterial({ color: 0xffffff, depthTest: false, side: T.DoubleSide }));
    anel.renderOrder = 13; anel.visible = false; m.add(anel); m.userData.anel = anel;
    cena.add(m); bolas.push(m);
  }

  const mao = () => maos[estado.lado];
  const peg = () => pegs[estado.lado];
  const obj = () => porNome[estado.obj];
  const ativo = () => estado.modo === "pegada";

  // ---------------- desfazer
  const pilha = [], refazer = [];
  function guardar() {
    pilha.push(JSON.stringify(estado.def));
    if (pilha.length > 100) pilha.shift();
    refazer.length = 0;
  }
  function voltar(de, para) {
    if (!de.length) return;
    para.push(JSON.stringify(estado.def));
    estado.def = JSON.parse(de.pop());
    mudou();
  }
  $("bDesfazer").onclick = () => voltar(pilha, refazer);
  $("bRefazer").onclick = () => voltar(refazer, pilha);
  addEventListener("keydown", e => { // Ctrl+Z padrão, só por conforto
    if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z" || /input|textarea/i.test(document.activeElement?.tagName)) return;
    e.preventDefault(); e.shiftKey ? voltar(refazer, pilha) : voltar(pilha, refazer);
  });
  function mudou() { aoMudarDef(); aplicar(); painelJunta(); }

  // ---------------- pose
  function poseAtual() {
    const s = ladoEditavel(estado.def, estado.lado);
    if (!s.pose) s.pose = structuredClone(peg().pose || POSES.repouso);
    for (const d of DEDOS) {
      const p = s.pose[d] ??= { f: [0, 0, 0], a: 0, g: 0 };
      p.f = (p.f || [0, 0, 0]).map(Number); p.a = p.a || 0; p.g = p.g || 0;
    }
    return s.pose;
  }
  const r3 = v => Math.round(v * 1000) / 1000;
  const arred = q => ({ f: q.f.map(r3), a: r3(q.a), g: r3(q.g) });

  function atravessa(p, d) {
    mao().poseImediata(p);
    mao().grupo.updateMatrixWorld(true);
    return colide(mao(), d, obj(), obj().userData.formas || [], estado.def.folga ?? .92);
  }
  // muda o dedo d para `depois`; com "dedo para ao encostar" ligado, para no contato
  function moverDedo(d, depois) {
    const p = poseAtual();
    const antes = structuredClone(p[d]);
    depois = limitar(d, depois);
    const set = t => { p[d] = { f: antes.f.map((v, i) => v + (depois.f[i] - v) * t), a: antes.a + (depois.a - antes.a) * t, g: antes.g + (depois.g - antes.g) * t }; };
    set(1);
    if ($("naoAtravessar").checked && atravessa(p, d)) {
      set(0);
      if (!atravessa(p, d)) {
        let lo = 0, hi = 1;
        for (let i = 0; i < 10; i++) { const m = (lo + hi) / 2; set(m); if (atravessa(p, d)) hi = m; else lo = m; }
        set(lo);
      } else set(1); // já estava dentro: deixa mexer para poder sair
    }
    p[d] = arred(p[d]);
    aoMudarDef(); aplicar();
  }

  // ---------------- pulso: mundo <-> pegada
  const _m = new T.Matrix4(), _inv = new T.Matrix4(), _s = new T.Vector3();
  function pulsoMundo() {
    mao().pulso.updateWorldMatrix(true, false);
    const p = new T.Vector3(), q = new T.Quaternion();
    mao().pulso.matrixWorld.decompose(p, q, _s);
    return { p, q };
  }
  function definirPulso(p, q) {
    obj().updateWorldMatrix(true, false);
    _m.compose(p, q, _s.set(1, 1, 1)).premultiply(_inv.copy(obj().matrixWorld).invert());
    const pp = new T.Vector3(), qq = new T.Quaternion();
    _m.decompose(pp, qq, _s);
    const r = v => Math.round(v * 1e4) / 1e4;
    const s = ladoEditavel(estado.def, estado.lado); // cada mão guarda o próprio lugar
    s.pos = pp.toArray().map(r); s.rot = qq.toArray().map(r);
    aoMudarDef(); aplicar();
  }

  // ---------------- tela
  function paraNdc(e) {
    const r = el.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  }
  function naTela(v) {
    const r = el.getBoundingClientRect();
    const p = v.clone().project(cam);
    return new T.Vector2((p.x + 1) / 2 * r.width + r.left, (1 - p.y) / 2 * r.height + r.top);
  }
  function tocaMao(e) {
    paraNdc(e); ray.setFromCamera(ndc, cam);
    const alvos = [];
    mao().pulso.traverse(o => { if (o.isMesh && o.visible) { if (o.isSkinnedMesh) o.boundingSphere = null; alvos.push(o); } });
    return ray.intersectObjects(alvos, false)[0] || null;
  }
  // junta mais próxima do mouse: bolinha a até 16 px, senão a junta do osso da pele clicada
  function juntaSob(e) {
    let melhor = null, dm = 16;
    if ($("mostrarJuntas").checked) for (const b of bolas) {
      const s = naTela(b.position); const dd = Math.hypot(s.x - e.clientX, s.y - e.clientY);
      if (dd < dm) { dm = dd; melhor = b.userData; }
    }
    if (melhor) return { d: melhor.d, j: melhor.j };
    const hit = tocaMao(e);
    if (!hit || !hit.object.isSkinnedMesh) return null;
    const g = hit.object.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, soma = {};
    for (const v of [hit.face.a, hit.face.b, hit.face.c]) for (let k = 0; k < 4; k++) {
      const b = si.getComponent(v, k); soma[b] = (soma[b] || 0) + sw.getComponent(v, k);
    }
    const b = +Object.entries(soma).sort((x, y) => y[1] - x[1])[0][0];
    return papelDoOsso(hit.object.skeleton.bones[b].name);
  }

  // ---------------- seleção e painel
  function selecionar(s) {
    sel = s;
    for (const b of bolas) {
      const on = !!s && b.userData.d === s.d && b.userData.j === s.j;
      b.userData.anel.visible = on;
      b.scale.setScalar(on ? 1.35 : 1);
    }
    painelJunta();
  }
  function slider(rot, v, min, max, aoMudar) {
    const l = document.createElement("label");
    l.innerHTML = `<span style="width:82px">${rot}</span><input type="range" min="${min}" max="${max}" step=".01" value="${v}"><output>${(+v).toFixed(2)}</output>`;
    const inp = l.querySelector("input"), out = l.querySelector("output");
    inp.addEventListener("pointerdown", guardar);
    inp.addEventListener("input", () => { out.value = (+inp.value).toFixed(2); aoMudar(+inp.value); });
    inp.addEventListener("change", painelJunta);
    return l;
  }
  function painelJunta() {
    if (!painel) return;
    painel.innerHTML = "";
    if (!sel) {
      painel.innerHTML = `<div class="t">Junta selecionada</div><div class="vazio">${modo === "dedos"
        ? "Clique numa bolinha colorida na mão para escolher uma junta."
        : "Escolha ✋ Dedos na barra de cima para mexer nos dedos."}</div>`;
      return;
    }
    const { d, j } = sel, p = poseAtual()[d], L = LIM[d === "thumb" ? "thumb" : "dedo"][j];
    const mexer = muda => v => { const q = structuredClone(poseAtual()[d]); muda(q, v); moverDedo(d, q); };
    painel.innerHTML = `<div class="t">${NOME_DEDO[d]} · junta ${NOME_J[j]}</div>`;
    painel.append(slider("dobrar", p.f[j], L[0], L[1], mexer((q, v) => q.f[j] = v)));
    if (j === 0) {
      painel.append(slider(d === "thumb" ? "abrir/fechar" : "abrir de lado", p.a, ...LIM_A, mexer((q, v) => q.a = v)));
      if (d === "thumb") painel.append(slider("girar", p.g, ...LIM_G, mexer((q, v) => q.g = v)));
    }
    const sub = document.createElement("div");
    sub.innerHTML = `<div style="color:#c9b6ff;font-size:12px;margin:8px 0 2px">${NOME_DEDO[d]} inteiro</div>`;
    sub.append(slider("dobrar tudo", (p.f[0] + p.f[1] + p.f[2]) / 3, -.2, 1.6, mexer((q, v) => {
      const s0 = (q.f[0] + q.f[1] + q.f[2]) / 3;
      q.f = Math.abs(s0) > .02 ? q.f.map(x => x * v / s0) : [v, v, v];
    })));
    const bt = document.createElement("div");
    bt.innerHTML = `<button data-a="encostar">Encostar no objeto</button><button data-a="abrir">Abrir</button><button data-a="fechar">Fechar</button>`;
    bt.querySelector("[data-a=encostar]").onclick = () => { guardar(); encostar([d]); };
    bt.querySelector("[data-a=abrir]").onclick = () => { guardar(); const q = structuredClone(POSES.aberta[d]); poseAtual()[d] = arred({ f: q.f, a: q.a || 0, g: q.g || 0 }); mudou(); };
    bt.querySelector("[data-a=fechar]").onclick = () => { guardar(); const q = structuredClone(POSES.punho[d]); moverDedo(d, { f: q.f, a: q.a || 0, g: q.g || 0 }); painelJunta(); };
    sub.append(bt);
    painel.append(sub);
  }
  // durante o arrasto só atualiza os números (recriar sliders a cada movimento pesa)
  function painelValores() {
    if (!sel || !painel) return;
    const p = poseAtual()[sel.d];
    const vals = [p.f[sel.j], ...(sel.j === 0 ? [p.a, ...(sel.d === "thumb" ? [p.g] : [])] : []), (p.f[0] + p.f[1] + p.f[2]) / 3];
    painel.querySelectorAll("label").forEach((l, i) => { if (vals[i] === undefined) return; l.querySelector("input").value = vals[i]; l.querySelector("output").value = vals[i].toFixed(2); });
  }

  // ---------------- arrasto
  let arr = null;
  // posição na tela da ponta do dedo d com o dedo na configuração q (resto da pose atual)
  function pontaNaTela(d, q) {
    const p = poseAtual(), orig = p[d];
    p[d] = q; mao().poseImediata(p); mao().grupo.updateMatrixWorld(true);
    const s = naTela(mao().junta(`${d}-tip`, new T.Vector3()));
    p[d] = orig;
    return s;
  }
  // gira só a junta j (e a abertura, se for a base) até a ponta do dedo chegar no alvo da tela
  function resolver(d, j, alvo) {
    let q = structuredClone(poseAtual()[d]);
    const h = .04;
    for (let it = 0; it < 12; it++) {
      const s0 = pontaNaTela(d, q);
      const rx = alvo.x - s0.x, ry = alvo.y - s0.y;
      if (rx * rx + ry * ry < 1) break;
      const col = muda => { const t = structuredClone(q); muda(t); limitar(d, t); return pontaNaTela(d, t).sub(s0).divideScalar(h); };
      const a = col(t => t.f[j] += h);
      if (j === 0) {
        const b = col(t => t.a += h), l = 60;
        const A = a.dot(a) + l, B = a.dot(b), C = b.dot(b) + l * 4; // abrir de lado custa mais que dobrar
        const ra = rx * a.x + ry * a.y, rb = rx * b.x + ry * b.y, det = A * C - B * B;
        q.f[j] += T.MathUtils.clamp((C * ra - B * rb) / det, -.3, .3);
        q.a += T.MathUtils.clamp((A * rb - B * ra) / det, -.15, .15);
      } else q.f[j] += T.MathUtils.clamp((rx * a.x + ry * a.y) / (a.lengthSq() + 60), -.3, .3);
      q = limitar(d, q);
    }
    mao().poseImediata(poseAtual());
    return q;
  }  el.addEventListener("pointerdown", e => {
    if (!ativo() || modo === "camera" || e.button !== 0) return;
    if (modo === "dedos") {
      const s = juntaSob(e);
      if (!s) return;
      e.stopImmediatePropagation(); e.preventDefault();
      el.setPointerCapture(e.pointerId);
      selecionar(s); guardar();
      arr = { tipo: "dedo", s, m0: new T.Vector2(e.clientX, e.clientY), p0: pontaNaTela(s.d, structuredClone(poseAtual()[s.d])) };
      return;
    }
    const hit = tocaMao(e);
    if (!hit) return;
    e.stopImmediatePropagation(); e.preventDefault();
    el.setPointerCapture(e.pointerId);
    guardar();
    arr = { tipo: modo, x0: e.clientX, y0: e.clientY, pm: pulsoMundo() };
    if (modo === "mover") {
      const n = new T.Vector3(); cam.getWorldDirection(n);
      arr.plano = new T.Plane().setFromNormalAndCoplanarPoint(n, hit.point);
      arr.inicio = hit.point.clone();
    }
  }, { capture: true });

  el.addEventListener("pointermove", e => {
    if (!ativo()) return;
    if (!arr) { passarPor(e); return; }
    e.stopImmediatePropagation();
    if (arr.tipo === "dedo") {
      const { d, j } = arr.s;
      const alvo = arr.p0.clone().add(new T.Vector2(e.clientX, e.clientY).sub(arr.m0));
      const q = resolver(d, j, alvo);      moverDedo(d, q);
      painelValores();
    } else if (arr.tipo === "mover") {
      paraNdc(e); ray.setFromCamera(ndc, cam);
      const p = new T.Vector3();
      if (ray.ray.intersectPlane(arr.plano, p)) definirPulso(arr.pm.p.clone().add(p.sub(arr.inicio)), arr.pm.q.clone());
    } else if (arr.tipo === "girar") {
      const dx = e.clientX - arr.x0, dy = e.clientY - arr.y0;
      const up = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), right = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
      const q = new T.Quaternion().setFromAxisAngle(up, dx * .01).multiply(new T.Quaternion().setFromAxisAngle(right, dy * .01));
      const piv = CENTRO_PALMA.clone().applyQuaternion(arr.pm.q).add(arr.pm.p);
      definirPulso(arr.pm.p.clone().sub(piv).applyQuaternion(q).add(piv), q.clone().multiply(arr.pm.q));
    }
  }, { capture: true });
  el.addEventListener("pointerup", e => { if (arr) { e.stopImmediatePropagation(); arr = null; painelJunta(); } }, { capture: true });
  el.addEventListener("pointerleave", () => { if (!arr) { dica.style.display = "none"; hover = null; } });

  function passarPor(e) {
    let txt = null;
    hover = null;
    if (modo === "dedos") { const s = juntaSob(e); if (s) { hover = s; txt = `${NOME_DEDO[s.d]} · junta ${NOME_J[s.j]} (clique e arraste)`; } }
    else if (modo !== "camera" && tocaMao(e)) txt = modo === "mover" ? "arraste para mover a mão" : "arraste para girar a mão";
    el.style.cursor = txt ? (modo === "dedos" ? "pointer" : "grab") : "";
    dica.style.display = txt ? "block" : "none";
    if (txt) { dica.textContent = txt; dica.style.left = e.clientX + 14 + "px"; dica.style.top = e.clientY + 12 + "px"; }
  }

  // ---------------- ações
  function encostar(dedos = DEDOS) {
    const base = structuredClone(poseAtual());
    for (const d of dedos) if (atravessa(base, d)) base[d] = structuredClone(POSES.aberta[d]);
    const { pose } = fecharAteTocar(mao(), obj(), obj().userData.formas || [], { base, fechado: estado.def.fechar || "punho", folga: estado.def.folga ?? .92, dedos });
    const p = poseAtual();
    for (const d of dedos) p[d] = arred({ f: pose[d].f.slice(), a: pose[d].a || 0, g: pose[d].g || 0 });
    mudou();
  }
  $("bEncostar").onclick = () => { guardar(); encostar(); };
  $("bAbrir").onclick = () => { guardar(); ladoEditavel(estado.def, estado.lado).pose = structuredClone(POSES.aberta); poseAtual(); mudou(); };
  function raiox(on) {
    for (const o of Object.values(porNome)) o.traverse(m => {
      if (!m.isMesh) return;
      m.material.transparent = on; m.material.opacity = on ? .35 : 1; m.material.depthWrite = !on; m.material.needsUpdate = true;
    });
  }
  $("raiox").onchange = () => raiox($("raiox").checked);

  // ---------------- por quadro
  const _v = new T.Vector3(), _mm = new T.Matrix4(), _q0 = new T.Quaternion();
  function quadro() {
    marc.count = 0;
    const ver = ativo() && obj()?.visible;
    barra.style.display = ativo() ? "flex" : "none";
    for (const b of bolas) b.visible = ver && modo === "dedos" && $("mostrarJuntas").checked;
    if (!ver) return;
    mao().grupo.updateMatrixWorld(true);
    for (const b of bolas) {
      mao().junta(ossoDaJunta(b.userData.d, b.userData.j), b.position);
      b.userData.anel.quaternion.copy(cam.quaternion);
      const h = hover && hover.d === b.userData.d && hover.j === b.userData.j;
      if (!b.userData.anel.visible) b.scale.setScalar(h ? 1.35 : 1);
    }
    const o = obj(), formas = o.userData.formas || [];
    o.updateWorldMatrix(true, false);
    _inv.copy(o.matrixWorld).invert();
    const folga = estado.def?.folga ?? .92;
    let n = 0;
    for (const d of DEDOS) for (const [p, r] of amostrasDedo(mao(), d)) {
      _v.copy(p).applyMatrix4(_inv);
      const dist = distanciaFormas(formas, _v);
      if (dist < r * folga && n < MAXM) {
        const s = .0022 + Math.min(.003, (r - dist) * .2);
        marc.setMatrixAt(n++, _mm.compose(p, _q0, _s.set(s, s, s)));
      }
    }
    marc.count = n;
    marc.instanceMatrix.needsUpdate = true;
    const info = $("atravessando");
    if (info) info.textContent = n ? `⚠ ${n} pontos atravessando o objeto` : "✓ nenhum dedo atravessando";
  }

  // trocar objeto/lado/pegada limpa a seleção
  for (const id of ["objeto", "pegada", "lado"]) $(id)?.addEventListener("change", () => selecionar(null));

  definirModo("dedos");
  return { quadro, raiox, encostar, guardar, painelJunta, definirModo };
}
