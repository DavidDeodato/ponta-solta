import * as THREE from "../../demo/assets/three.module.min.js";

const materiais = new Map();
const cubo = new THREE.BoxGeometry();
const medida = new THREE.Vector3(0, 1, 0);

function material(cor) {
  if (!materiais.has(cor)) {
    materiais.set(cor, new THREE.MeshLambertMaterial({ color: cor, flatShading: true }));
  }
  return materiais.get(cor);
}

function malha(grupo, geometria, cor, x, y, z) {
  const objeto = new THREE.Mesh(geometria, typeof cor === "string" ? material(cor) : cor);
  objeto.position.set(x, y, z);
  grupo.add(objeto);
  return objeto;
}

function caixa(grupo, cor, x, y, z, largura, altura, fundo) {
  const objeto = malha(grupo, cubo, cor, x, y, z);
  objeto.scale.set(largura, altura, fundo);
  return objeto;
}

function haste(grupo, cor, inicio, fim, espessura, espessuraFinal = espessura) {
  const de = new THREE.Vector3(...inicio);
  const ate = new THREE.Vector3(...fim);
  const direcao = ate.clone().sub(de);
  const meio = de.lerp(ate, .5);
  const objeto = malha(grupo, new THREE.CylinderGeometry(espessuraFinal, espessura, direcao.length(), 6), cor, meio.x, meio.y, meio.z);
  objeto.quaternion.setFromUnitVectors(medida, direcao.normalize());
  return objeto;
}

function forma(grupo, cor, pontos, z, profundidade, chanfro = 0) {
  const perfil = new THREE.Shape();
  perfil.moveTo(...pontos[0]);
  for (const ponto of pontos.slice(1)) perfil.lineTo(...ponto);
  perfil.closePath();
  return malha(grupo, new THREE.ExtrudeGeometry(perfil, {
    depth: profundidade, bevelEnabled: chanfro > 0, bevelSize: chanfro,
    bevelThickness: chanfro, bevelSegments: 1, curveSegments: 1,
  }), cor, 0, 0, z);
}

function detalhe(grupo, cor, pontos) {
  const geometria = new THREE.BufferGeometry().setFromPoints(pontos.map(ponto => new THREE.Vector3(...ponto)));
  grupo.add(new THREE.Line(geometria, new THREE.LineBasicMaterial({ color: cor })));
}

export function criarCadeira() {
  const cadeira = new THREE.Group();
  cadeira.name = "Cadeira do encosto";
  const ferro = "#332739";
  const pé = "#211a2b";
  const madeira = "#a2554e";
  const borda = "#703b47";

  for (const lado of [-1, 1]) {
    haste(cadeira, ferro, [lado * .30, .034, .27], [lado * .235, .527, .19], .029, .040);
    haste(cadeira, ferro, [lado * .30, .034, -.27], [lado * .235, .527, -.195], .029, .040);
    haste(cadeira, pé, [lado * .300, .015, .27], [lado * .297, .048, .266], .039);
    haste(cadeira, pé, [lado * .300, .015, -.27], [lado * .297, .048, -.266], .039);
    haste(cadeira, ferro, [lado * .267, .220, .229], [lado * .267, .220, -.229], .017);
    haste(cadeira, ferro, [lado * .232, .52, -.207], [lado * .233, 1.128, -.297], .026, .033);
  }
  haste(cadeira, ferro, [-.260, .236, .221], [.260, .236, .221], .017);
  const pisoAssento = [[-.26,-.19], [.26,-.19], [.29,-.15], [.29,.17], [.24,.22], [-.24,.22], [-.29,.17], [-.29,-.15]];
  const assento = forma(cadeira, madeira, pisoAssento, 0, .045, .014);
  assento.rotation.x = -Math.PI / 2;
  assento.position.y = .515;
  caixa(cadeira, borda, 0, .528, .198, .48, .027, .025);
  const madeiraEncosto = [[-.252,.974], [.238,.974], [.275,1.003], [.278,1.128],
    [.245,1.175], [.08,1.185], [-.20,1.183], [-.27,1.146], [-.284,1.022]];
  forma(cadeira, borda, madeiraEncosto, -.326, .034, .012);
  forma(cadeira, madeira, madeiraEncosto.map(([x,y]) => [x * .96, .994+(y-.994)*.93]), -.291, .021, .009);
  for (const [x,y,comprimento] of [[-.21,1.129,.25],[-.162,1.082,.35],[-.19,1.018,.28]]) {
    detalhe(cadeira, "#c17a62", [[x,y,-.260], [x+.065,y+.006,-.260], [x+comprimento,y+.001,-.260]]);
  }
  for (const lado of [-1, 1]) {
    const pino = malha(cadeira, new THREE.CylinderGeometry(.015,.015,.011,8), "#dfb285", lado*.224, 1.076, -.257);
    pino.rotation.x = Math.PI/2;
    detalhe(cadeira, "#9a674e", [[lado*.224-.008,1.074,-.250], [lado*.224+.008,1.078,-.250]]);
  }
  return cadeira;
}

export function criarCasaco() {
  const casaco = new THREE.Group();
  casaco.name = "Casaco com faixa amarela";
  const sombra = "#261e2f";
  const torso = [[-.289,.112],[-.255,.240],[-.165,.282],[-.102,.332],[.107,.336],
    [.180,.280],[.266,.241],[.292,.105],[.263,-.209],[.286,-.343],[-.273,-.343],[-.269,-.233]];
  forma(casaco, sombra, torso, -.117, .236, .016);
  for (const lado of [-1, 1]) {
    const manga = [[.247,.227],[.334,.163],[.367,.057],[.362,-.099],[.345,-.290],
      [.326,-.339],[.252,-.307],[.238,-.259],[.259,-.070],[.233,.095]].map(([x,y]) => [x*lado,y]);
    forma(casaco, lado < 0 ? "#35283e" : "#302439", manga, -.094, .203, .012);
    forma(casaco, "#45354d", [[.268,.136],[.328,.106],[.351,-.065],[.328,-.163],[.293,.043]].map(([x,y])=>[x*lado,y]), .115, .009);
    forma(casaco, "#543e56", [[.265,-.251],[.348,-.251],[.344,-.299],[.335,-.326],[.259,-.314]].map(([x,y])=>[x*lado,y]), .117, .009);
    detalhe(casaco, "#665065", [[lado*.318,.081,.132],[lado*.331,-.049,.132],[lado*.311,-.206,.132]]);
  }
  forma(casaco, "#3e3047", [[-.274,.151],[-.240,.231],[-.166,.260],[-.070,.278],
    [-.033,.157],[-.079,.105],[-.264,.101]], .120, .012);
  forma(casaco, "#3a2c43", [[.264,.147],[.242,.223],[.168,.265],[.060,.273],[.027,.172],[.078,.115],[.276,.098]], .120, .013);
  forma(casaco, "#574456", [[-.119,.306],[-.100,.347],[.087,.350],[.124,.316],[.113,.268],
    [.072,.238],[-.077,.240],[-.126,.274]], .111, .042, .004);
  forma(casaco, "#1e1828", [[-.101,.297],[-.076,.322],[.070,.325],[.099,.306],[.075,.285],[-.081,.282]], .156, .006);
  forma(casaco, "#ffd04d", [[-.340,.096],[-.255,.104],[-.126,.106],[.016,.096],[.156,.106],
    [.269,.098],[.338,.084],[.340,.026],[.248,.043],[.155,.044],[.011,.033],[-.122,.045],[-.255,.040],[-.339,.031]], .139, .007);
  for (const [a,b] of [[-.268,-.14],[-.115,.014],[.028,.148],[.169,.294]]) {
    detalhe(casaco, "#e8a73a", [[a,.049,.148],[(a+b)/2,.046,.148],[b,.052,.148]]);
  }
  forma(casaco, "#49364b", [[.029,-.100],[.203,-.062],[.228,-.091],[.233,-.254],[.197,-.295],[.060,-.284]], .120, .015);
  forma(casaco, "#221b2c", [[.035,-.092],[.209,-.062],[.225,-.087],[.051,-.121]], .138, .006);
  detalhe(casaco, "#83617a", [[.053,-.139,.142],[.073,-.272,.142],[.190,-.280,.142],[.216,-.248,.142],[.216,-.111,.142]]);
  forma(casaco, "#654d65", [[-.257,-.067],[-.195,-.119],[-.093,-.062],[-.185,-.144],[-.231,-.219]], .122, .008);
  forma(casaco, "#36273f", [[-.242,-.284],[.246,-.286],[.265,-.327],[.219,-.344],[-.257,-.341]], .123, .007);
  detalhe(casaco, "#7a5a72", [[-.230,-.310,.132],[-.061,-.320,.132],[.066,-.309,.132],[.217,-.315,.132]]);
  return casaco;
}

function desenharComprovante() {
  const folha = document.createElement("canvas");
  folha.width = 480;
  folha.height = 760;
  const ctx = folha.getContext("2d");
  ctx.fillStyle = "#f2dfb9";
  ctx.fillRect(0, 0, folha.width, folha.height);
  ctx.fillStyle = "#482d34";
  ctx.textAlign = "center";
  ctx.font = "italic bold 55px Georgia";
  ctx.fillText("Café da Estação", 240, 151, 395);
  ctx.font = "bold 32px monospace";
  ctx.fillText("RECIBO", 240, 206);
  ctx.font = "22px monospace";
  ctx.fillText("ESTABELECIMENTO", 240, 259);
  ctx.textAlign = "left";
  ctx.fillStyle = "#74515b";
  ctx.fillText("DESCRIÇÃO", 48, 350);
  ctx.fillText("VALOR", 346, 350);
  ctx.strokeStyle = "#a98265";
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 7]);
  for (const y of [289, 369, 539, 628]) {
    ctx.beginPath();
    ctx.moveTo(48, y);
    ctx.lineTo(432, y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (const y of [413, 448, 483]) {
    ctx.fillStyle = "#af8c72";
    ctx.fillRect(49, y, 185-(y%25), 3);
    ctx.fillRect(349, y, 69, 3);
  }
  ctx.fillStyle = "#74515b";
  ctx.fillText("TOTAL", 49, 587);
  ctx.fillRect(341, 582, 78, 3);
  ctx.font = "italic 29px Georgia";
  ctx.textAlign = "center";
  ctx.fillText("Obrigado pela visita", 240, 687);
  const textura = new THREE.CanvasTexture(folha);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 4;
  return textura;
}

let impressão;

export function criarComprovante() {
  const recibo = new THREE.Group();
  recibo.name = "Recibo dobrado";
  impressão ??= desenharComprovante();
  const papel = new THREE.PlaneGeometry(.16, .253, 10, 6);
  const vertices = papel.attributes.position;
  for (let i = 0; i < vertices.count; i += 1) {
    const x = vertices.getX(i);
    let y = vertices.getY(i);
    if (y > .121) y -= i % 2 * .002;
    if (y < -.121) y += i % 2 * .002;
    vertices.setY(i, y);
    vertices.setZ(i, x * x * 1.45 + .020 * Math.abs(y + .005) + Math.max(0, y-.092)*.24);
  }
  papel.computeVertexNormals();
  malha(recibo, papel, new THREE.MeshLambertMaterial({ map: impressão, side: THREE.FrontSide }), 0, 0, 0);
  const verso = papel.clone();
  verso.translate(0, 0, -.0005);
  malha(recibo, verso, new THREE.MeshLambertMaterial({ color: "#dfc5a1", side: THREE.BackSide }), 0, 0, 0);
  return recibo;
}

// O texto da investigação chega num painel plano. Na mão ele deve seguir a
// dobra da folha, inclusive os dentes do corte, sem criar uma segunda página.
export function unirVersoDoRecibo(recibo) {
  const folha = recibo.getObjectByName("Recibo dobrado");
  const fundo = folha?.children.find(m => m.material?.side === THREE.BackSide);
  const painel = recibo.children.find(m => m.isMesh && m.material?.map);
  if (!fundo || !painel) return;

  const uv = fundo.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  uv.needsUpdate = true;
  fundo.material.dispose();
  fundo.material = painel.material;
  fundo.material.side = THREE.BackSide;
  fundo.material.depthWrite = true;
  fundo.material.needsUpdate = true;
  painel.removeFromParent();
  painel.geometry.dispose();
}

// Maleta de couro com faixa amarela (substitui o casaco: peça rígida, fácil de animar e de abrir).
// Origem no centro do fundo, deitada: x = largura, z = profundidade (frente = +z, onde fica a alça).
function textoPasta() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 340;
  const g = c.getContext("2d");
  g.fillStyle = "#e6cf9f"; g.fillRect(0, 0, 512, 340);
  g.strokeStyle = "#8c6a45"; g.lineWidth = 6; g.strokeRect(14, 14, 484, 312);
  g.fillStyle = "#4b3128"; g.textAlign = "center";
  g.font = "bold 40px monospace"; g.fillText("ORDENS DE SERVIÇO", 256, 90);
  g.font = "bold 34px monospace"; g.fillText("PORTÃO DE CARGA", 256, 150);
  g.font = "26px monospace"; g.fillText("Manutenção · Estação", 256, 205);
  g.fillStyle = "#a3322c"; g.font = "bold 46px monospace";
  g.save(); g.translate(256, 275); g.rotate(-.08); g.fillText("VIA ORIGINAL", 0, 0); g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export function criarMaleta() {
  const maleta = new THREE.Group();
  maleta.name = "Maleta com faixa amarela";
  const couro = "#4a2f2a", couroClaro = "#5d3b33", ouro = "#e6b54a", amarelo = "#ffd04d";
  caixa(maleta, couro, 0, .0275, 0, .44, .055, .32);
  caixa(maleta, "#2b1b18", 0, .054, 0, .41, .004, .29);       // forro escuro
  const tampa = new THREE.Group(); tampa.position.set(0, .055, -.16); maleta.add(tampa);
  caixa(tampa, couroClaro, 0, .022, .16, .44, .044, .32);
  caixa(tampa, amarelo, .12, .023, .16, .06, .047, .325);       // a faixa amarela
  caixa(tampa, "#2b1b18", 0, -.001, .16, .41, .003, .29);       // forro da tampa
  const fechos = [-.13, .13].map(x => {
    const f = new THREE.Group(); f.position.set(x, .055, .161); maleta.add(f);
    caixa(f, ouro, 0, 0, .004, .045, .03, .01);
    return f;
  });
  const arco = new THREE.CurvePath();
  const ponto = (x,z) => new THREE.Vector3(x,.03,z);
  arco.add(new THREE.QuadraticBezierCurve3(ponto(-.073,.16),ponto(-.073,.215),ponto(-.048,.215)));
  arco.add(new THREE.LineCurve3(ponto(-.048,.215),ponto(.048,.215)));
  arco.add(new THREE.QuadraticBezierCurve3(ponto(.048,.215),ponto(.073,.215),ponto(.073,.16)));
  const alca = malha(maleta, new THREE.TubeGeometry(arco,24,.010,8,false), "#2a1a17",0,0,0);
  // conteúdo: pasta com as ordens de serviço
  const pasta = new THREE.Mesh(new THREE.BoxGeometry(.34, .01, .23),
    [material("#d9bd86"), material("#d9bd86"), new THREE.MeshLambertMaterial({ map: textoPasta() }), material("#d9bd86"), material("#d9bd86"), material("#d9bd86")]);
  pasta.position.set(-.02, .062, 0); pasta.rotation.y = .04; maleta.add(pasta);
  maleta.userData = { tampa, fechos, alca, pasta };
  return maleta;
}
