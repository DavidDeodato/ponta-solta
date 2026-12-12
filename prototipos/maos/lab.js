import * as T from "../../demo/assets/three.module.min.js";
import { criarMao, POSES } from "./mao-xr.js";
import { criarPegador, pegadaDoLado, ladoEditavel } from "./pegada.js";
import { criarObjetos } from "./objetos.js";
import { ligarEditor } from "./editor.js";

const $ = id => document.getElementById(id);

// ---------------------------------------------------------------- cena
const renderer = new T.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);

const cena = new T.Scene();
cena.background = new T.Color(0x2a2046);
cena.fog = new T.Fog(0x2a2046, 1.2, 3);
const cam = new T.PerspectiveCamera(38, 1, .01, 10);
cena.add(new T.HemisphereLight(0xc9b6ff, 0x3a2a4a, 1.3));
const sol = new T.DirectionalLight(0xffd2a1, 2.4);
sol.position.set(.5, 1.1, .6);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -.4, right: .4, top: .4, bottom: -.4, near: .1, far: 3 });
sol.shadow.bias = -.0004;
sol.shadow.normalBias = .0025; // sem isso a ponta dos dedos faz sombra nela mesma (mancha escura)
cena.add(sol);
const contra = new T.DirectionalLight(0xff8a6a, .8);
contra.position.set(-.6, .4, -.8);
cena.add(contra);

const mesa = new T.Mesh(new T.BoxGeometry(1.4, .04, .9), new T.MeshStandardMaterial({ color: 0x6b4f8f, roughness: .85, flatShading: true }));
mesa.position.y = -.02;
mesa.receiveShadow = true;
cena.add(mesa);

// ---------------------------------------------------------------- órbita simples
const orb = { alvo: new T.Vector3(0, .06, 0), dist: .55, yaw: .6, pitch: .45 };
function posCam() {
  cam.position.set(
    orb.alvo.x + orb.dist * Math.cos(orb.pitch) * Math.sin(orb.yaw),
    orb.alvo.y + orb.dist * Math.sin(orb.pitch),
    orb.alvo.z + orb.dist * Math.cos(orb.pitch) * Math.cos(orb.yaw));
  cam.lookAt(orb.alvo);
}
let arr = null;
renderer.domElement.addEventListener("contextmenu", e => e.preventDefault());
renderer.domElement.addEventListener("pointerdown", e => { arr = { x: e.clientX, y: e.clientY, b: e.button }; renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener("pointerup", () => { arr = null; });
renderer.domElement.addEventListener("pointermove", e => {
  if (!arr) return;
  const dx = e.clientX - arr.x, dy = e.clientY - arr.y;
  arr.x = e.clientX; arr.y = e.clientY;
  if (arr.b === 2 || e.shiftKey) {
    const r = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    orb.alvo.addScaledVector(r, -dx * orb.dist * .0016).addScaledVector(u, dy * orb.dist * .0016);
  } else {
    orb.yaw -= dx * .006;
    orb.pitch = T.MathUtils.clamp(orb.pitch + dy * .006, -1.2, 1.45);
  }
});
renderer.domElement.addEventListener("wheel", e => { orb.dist = T.MathUtils.clamp(orb.dist * Math.exp(e.deltaY * .001), .12, 2.5); e.preventDefault(); }, { passive: false });

function redim() {
  renderer.setSize(innerWidth, innerHeight);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
}
addEventListener("resize", redim);
redim();

// ---------------------------------------------------------------- mãos e objetos
const maos = { right: await criarMao("right"), left: await criarMao("left") };
const pegs = { right: criarPegador(maos.right), left: criarPegador(maos.left) };
for (const m of Object.values(maos)) cena.add(m.grupo);
const objetos = criarObjetos();
const porNome = Object.fromEntries(objetos.map(o => [o.name, o]));
// pegadas editadas ficam salvas no navegador (por objeto); "padrão" volta ao objetos.js
const PADRAO = Object.fromEntries(objetos.map(o => [o.name, structuredClone(o.userData.pegadas)]));
const CHAVE = n => "pontaSolta.maos.pegadas." + n;
for (const o of objetos) {
  try { const s = JSON.parse(localStorage.getItem(CHAVE(o.name)) || "null"); if (s) Object.assign(o.userData.pegadas, s); } catch {}
}
function salvar() {
  const o = porNome[estado.obj];
  o.userData.pegadas[estado.pegada] = limpar(estado.def);
  localStorage.setItem(CHAVE(o.name), JSON.stringify(o.userData.pegadas));
  $("salvo").textContent = "salvo no navegador · " + new Date().toLocaleTimeString();
}
const POSES_OBJ = {
  cartucho: { pos: [0, .10, 0], rot: [0, 0, 0] },
  celular: { pos: [0, .12, 0], rot: [-.5, .3, 0] },
  copo: { pos: [0, 0, 0], rot: [0, 0, 0] },
  macaneta: { pos: [0, .16, 0], rot: [0, 0, 0] },
  caneta: { pos: [0, .1, 0], rot: [0, .5, 0] },
  caderno: { pos: [0, .16, 0], rot: [-.35, 0, 0] },
  lupa: { pos: [0, .2, 0], rot: [0, 0, 0] },
};
for (const o of objetos) {
  const p = POSES_OBJ[o.name];
  o.position.set(...p.pos); o.rotation.set(...p.rot);
  o.visible = false;
  cena.add(o);
}
// porta atrás da maçaneta
const porta = new T.Mesh(new T.BoxGeometry(.5, .5, .03), new T.MeshStandardMaterial({ color: 0xc95a44, roughness: .8, flatShading: true }));
porta.position.set(.02, .16, -.051);
porta.receiveShadow = true;
cena.add(porta);

let esqueleto = null;

// ---------------------------------------------------------------- UI
const solicitado = new URLSearchParams(location.search).get("objeto");
const estado = { modo: "pegada", obj: Object.hasOwn(porNome, solicitado) ? solicitado : "copo", pegada: null, lado: "right", def: null };
for (const n of Object.keys(POSES)) {
  for (const s of [$("pose"), $("base"), $("fechar")]) s.add(new Option(n, n));
}
$("pose").value = "repouso";
for (const o of objetos) $("objeto").add(new Option(o.name, o.name));
$("objeto").value = estado.obj;

const SL = [
  ["x", "pos", 0, -.2, .2, .001], ["y", "pos", 1, -.2, .2, .001], ["z", "pos", 2, -.2, .2, .001],
  ["giro x", "eul", 0, -180, 180, 1], ["giro y", "eul", 1, -180, 180, 1], ["giro z", "eul", 2, -180, 180, 1],
];
const sliders = SL.map(([rot, tipo, i, min, max, step]) => {
  const l = document.createElement("label");
  l.innerHTML = `<span>${rot}</span><input type="range" min="${min}" max="${max}" step="${step}"><output></output>`;
  $("sliders").append(l);
  const inp = l.querySelector("input"), out = l.querySelector("output");
  inp.addEventListener("input", () => { out.value = (+inp.value).toFixed(tipo === "pos" ? 3 : 0); deSliders(); });
  return { tipo, i, inp, out };
});

function paraSliders(def) {
  def = pegadaDoLado(def, estado.lado); // mostra a mão que está sendo editada
  const e = new T.Euler().setFromQuaternion(new T.Quaternion(...def.rot), "YXZ");
  for (const s of sliders) {
    const v = s.tipo === "pos" ? def.pos[s.i] : T.MathUtils.radToDeg([e.x, e.y, e.z][s.i]);
    s.inp.value = v; s.out.value = (+v).toFixed(s.tipo === "pos" ? 3 : 0);
  }
  $("base").value = typeof def.base === "string" ? def.base : "cilindro";
  $("fechar").value = typeof def.fechar === "string" ? def.fechar : "punho";
  $("auto").checked = def.auto !== false;
  $("folga").value = def.folga ?? .92; $("folgaV").value = (+$("folga").value).toFixed(2);
  $("manual").checked = !!def.pose; $("dedosManual").hidden = !def.pose;
  if (def.pose) paraManual(def.pose);
}
function deSliders() {
  const pos = [0, 0, 0], eul = [0, 0, 0];
  for (const s of sliders) (s.tipo === "pos" ? pos : eul)[s.i] = +s.inp.value;
  const q = new T.Quaternion().setFromEuler(new T.Euler(...eul.map(T.MathUtils.degToRad), "YXZ"));
  const s = ladoEditavel(estado.def, estado.lado);
  s.pos = pos.map(r4); s.rot = q.toArray().map(r4);
  estado.def = { ...estado.def,
    base: $("base").value, fechar: $("fechar").value, auto: $("auto").checked, folga: +$("folga").value };
  aplicar();
}
const r4 = v => Math.round(v * 1e4) / 1e4;

// ---- editor manual de pose (por dedo): f1 f2 f3 = flexão das 3 juntas, a = abertura, g = giro do polegar
const NOMES_D = { thumb: "polegar", "index-finger": "indicador", "middle-finger": "médio", "ring-finger": "anelar", "pinky-finger": "mínimo" };
const manuais = [];
for (const [d, nome] of Object.entries(NOMES_D)) {
  const h = document.createElement("div");
  h.innerHTML = `<b style="color:#ffb48f;font-size:12px">${nome}</b>`;
  $("dedosManual").append(h);
  for (const [k, rot, min, max] of [["f", "flex 1", -.6, 1.9, 0], ["f", "flex 2", -.4, 1.9, 1], ["f", "flex 3", -.4, 1.5, 2], ["a", "abrir", -.6, .8], ...(d === "thumb" ? [["g", "girar", -1, 1.6]] : [])].map((x, i) => [x[0], x[1], x[2], x[3], x[4] ?? i])) {
    const l = document.createElement("label");
    l.innerHTML = `<span>${rot}</span><input type="range" min="${min}" max="${max}" step=".01"><output></output>`;
    h.append(l);
    const inp = l.querySelector("input"), out = l.querySelector("output");
    const idx = k === "f" ? +rot.slice(-1) - 1 : null;
    inp.oninput = () => { out.value = (+inp.value).toFixed(2); lerManual(); };
    manuais.push({ d, k, idx, inp, out });
  }
}
function paraManual(p) {
  for (const s of manuais) {
    const v = s.k === "f" ? p[s.d]?.f?.[s.idx] ?? 0 : p[s.d]?.[s.k] ?? 0;
    s.inp.value = v; s.out.value = (+v).toFixed(2);
  }
}
function lerManual() {
  const p = {};
  for (const s of manuais) {
    p[s.d] ??= { f: [0, 0, 0], a: 0, g: 0 };
    if (s.k === "f") p[s.d].f[s.idx] = +s.inp.value; else p[s.d][s.k] = +s.inp.value;
  }
  for (const d in p) { p[d].f = p[d].f.map(r3); p[d].a = r3(p[d].a); p[d].g = r3(p[d].g); }
  ladoEditavel(estado.def, estado.lado).pose = p;
  aplicar();
}
const r3 = v => Math.round(v * 1000) / 1000;
$("manual").onchange = () => {
  $("dedosManual").hidden = !$("manual").checked;
  if ($("manual").checked) { paraManual(pegs[estado.lado].pose || POSES.repouso); lerManual(); }
  else { delete ladoEditavel(estado.def, estado.lado).pose; aplicar(); }
};

function listarPegadas() {
  const o = porNome[estado.obj];
  $("pegada").innerHTML = "";
  for (const n of Object.keys(o.userData.pegadas)) $("pegada").add(new Option(n, n));
  estado.pegada = $("pegada").value;
  estado.def = structuredClone(o.userData.pegadas[estado.pegada]);
  paraSliders(estado.def);
}

function mostrar() {
  const poses = estado.modo === "poses";
  $("blocoPoses").hidden = !poses; $("blocoPegada").hidden = poses;
  for (const o of objetos) o.visible = !poses && o.name === estado.obj;
  porta.visible = !poses && estado.obj === "macaneta";
  for (const [l, m] of Object.entries(maos)) m.grupo.visible = poses ? true : l === estado.lado;
  if (esqueleto) { cena.remove(esqueleto); esqueleto = null; }
  if ($("esqueleto").checked) {
    esqueleto = new T.SkeletonHelper(poses ? maos.right.pulso : maos[estado.lado].pulso);
    esqueleto.material.depthTest = false;
    cena.add(esqueleto);
  }
}

function aplicar() {
  if (estado.modo !== "pegada") return;
  const o = porNome[estado.obj];
  for (const p of Object.values(pegs)) p.soltar();
  const peg = pegs[estado.lado];
  // o lab edita a pegada da mão direita; a esquerda mostra o espelho
  peg.segurar(o, estado.def);
  maos[estado.lado].poseImediata(peg.pose);
  $("json").value = JSON.stringify({ [estado.pegada]: limpar(estado.def) }, null, 1);
  salvar();
  mostrar();
}
const limpar = d => ({ pos: d.pos, rot: d.rot, base: d.base, fechar: d.fechar, ...(d.auto === false ? { auto: false } : {}),
  ...(d.folga && d.folga !== .92 ? { folga: d.folga } : {}), ...(d.pose ? { pose: d.pose } : {}), ...(d.esquerda ? { esquerda: d.esquerda } : {}) });

function modoPoses() {
  for (const p of Object.values(pegs)) p.soltar();
  maos.right.posicionar(new T.Vector3(.11, .12, .06), new T.Quaternion().setFromEuler(new T.Euler(-.25, .35, -.5)));
  maos.left.posicionar(new T.Vector3(-.11, .12, .06), new T.Quaternion().setFromEuler(new T.Euler(-.25, -.35, .5)));
  for (const m of Object.values(maos)) m.pose($("pose").value, 10);
  mostrar();
}

$("modo").onchange = () => { estado.modo = $("modo").value; estado.modo === "poses" ? modoPoses() : aplicar(); };
$("pose").onchange = modoPoses;
$("objeto").onchange = () => { estado.obj = $("objeto").value; listarPegadas(); aplicar(); };
$("pegada").onchange = () => { estado.pegada = $("pegada").value; estado.def = structuredClone(porNome[estado.obj].userData.pegadas[estado.pegada]); paraSliders(estado.def); aplicar(); };
$("lado").onchange = () => {
  estado.lado = $("lado").value;
  ladoEditavel(estado.def, estado.lado); // a esquerda vira independente (parte do espelho da direita só na 1ª vez)
  paraSliders(estado.def); aplicar();
};
for (const id of ["base", "fechar", "auto"]) $(id).onchange = deSliders;
$("folga").oninput = () => { $("folgaV").value = (+$("folga").value).toFixed(2); deSliders(); };
$("facetado").onchange = () => { for (const m of Object.values(maos)) m.facetado = $("facetado").checked; };
$("esqueleto").onchange = mostrar;
$("copiar").onclick = () => navigator.clipboard.writeText($("json").value);
$("aplicarJson").onclick = () => {
  try {
    const j = JSON.parse($("json").value);
    const [nome, def] = Object.entries(j)[0];
    estado.pegada = nome; estado.def = def;
    porNome[estado.obj].userData.pegadas[nome] = def;
    paraSliders(def); aplicar();
  } catch (e) { alert("JSON inválido: " + e.message); }
};

$("exportar").onclick = () => {
  const tudo = Object.fromEntries(objetos.map(o => [o.name, o.userData.pegadas]));
  navigator.clipboard.writeText(JSON.stringify(tudo, null, 1));
  $("salvo").textContent = "todas as pegadas copiadas (cole para o Codex / em objetos.js)";
};
$("nova").onclick = () => {
  const nome = prompt("nome da nova pegada (copia a atual):", estado.pegada + "2");
  if (!nome) return;
  porNome[estado.obj].userData.pegadas[nome] = structuredClone(limpar(estado.def));
  listarPegadas(); $("pegada").value = nome; $("pegada").onchange();
};
// Gira o objeto dentro da mão (em torno do eixo do próprio objeto); a mão fica onde está.
// Pulso no objeto novo = R⁻¹ · pulso no objeto antigo.
for (const b of document.querySelectorAll("#girarObj button")) b.onclick = () => {
  const eixo = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }[b.dataset.eixo];
  const rInv = new T.Quaternion().setFromAxisAngle(new T.Vector3(...eixo), +b.dataset.g * Math.PI / 180).invert();
  const s = ladoEditavel(estado.def, estado.lado);
  const p = new T.Vector3(...s.pos).applyQuaternion(rInv), q = rInv.clone().multiply(new T.Quaternion(...s.rot));
  s.pos = p.toArray().map(v => Math.round(v * 1e4) / 1e4); s.rot = q.toArray().map(v => Math.round(v * 1e4) / 1e4);
  paraSliders(estado.def); aplicar();
};$("restaurar").onclick = () => {
  const p = PADRAO[estado.obj][estado.pegada];
  if (!p) {
    if (!confirm(`"${estado.pegada}" não existe no objetos.js. Apagar esta pegada?`)) return;
    delete porNome[estado.obj].userData.pegadas[estado.pegada];
    localStorage.setItem(CHAVE(estado.obj), JSON.stringify(porNome[estado.obj].userData.pegadas));
    listarPegadas(); aplicar(); return;
  }
  ed.guardar();
  estado.def = structuredClone(p); paraSliders(estado.def); aplicar();
};
const ed = ligarEditor({ renderer, cam, cena, maos, pegs, estado, porNome, aplicar,
  aoMudarDef: () => paraSliders(estado.def) });

// animação: a mão chega aberta e fecha no objeto
let anim = null;
$("anima").onclick = () => {
  if (estado.modo !== "pegada") return;
  aplicar();
  const m = maos[estado.lado], peg = pegs[estado.lado];
  const fim = { p: m.pulso.position.clone(), q: m.pulso.quaternion.clone(), pose: peg.pose };
  peg.soltar();
  const ini = { p: fim.p.clone().add(new T.Vector3(.0, .12, .22)), q: fim.q.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(.5, 0, .3))) };
  m.poseImediata("aberta");
  anim = { t0: performance.now(), m, peg, ini, fim };
};
function passoAnim(agora) {
  if (!anim) return;
  const t = (agora - anim.t0) / 1000;
  const k = T.MathUtils.smootherstep(t, 0, .9);
  anim.m.posicionar(anim.ini.p.clone().lerp(anim.fim.p, k), anim.ini.q.clone().slerp(anim.fim.q, k));
  if (t > .65 && !anim.fechou) { anim.fechou = true; anim.m.pose(anim.fim.pose, 12); }
  if (t > 1.6) { anim = null; aplicar(); }
}

listarPegadas();
aplicar();

// ---------------------------------------------------------------- laço
const rel = new T.Clock();
renderer.setAnimationLoop(agora => {
  const dt = Math.min(rel.getDelta(), .05);
  passoAnim(agora);
  if (estado.modo === "pegada" && !anim) pegs[estado.lado].atualizar(dt);
  else for (const m of Object.values(maos)) m.atualizar(dt);
  if (!anim) ed.quadro();
  posCam();
  renderer.render(cena, cam);
});
window.__lab = { maos, pegs, objetos, estado, cena, cam, orb, aplicar, ed };
