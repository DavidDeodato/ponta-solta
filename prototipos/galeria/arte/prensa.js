import * as THREE from '../../../demo/assets/three.module.min.js';

// As cotas de oficina estão em milímetros. A raiz entregue à cena usa metros.
const PI = Math.PI;
const curso = 95;
const eixo = [149, 407, 102];
const tinta = '#c14237', verniz = '#eb6247', fundo = '#752c36';
const ferro = '#332834', grafite = '#4a424c', aco = '#a5b1b9', cromo = '#e9e5cb';
const bronze = '#9b5634', latao = '#e9a850', ouro = '#ffd883', marfim = '#ffe5b8';

// Um lote de cor por conjunto rígido, inclusive os pequenos encaixes e os frisos.
function ferragens(raiz, nome, material) {
  const posicoes = [], cores = [], normais = [];
  const vertices = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const normal = new THREE.Vector3(), lado = new THREE.Vector3();
  function incluir(forma, cor, x, y, z) {
    const p = forma.getAttribute('position'), indice = forma.index;
    const tom = new THREE.Color(cor);
    const metal = [aco, cromo, bronze, latao, ouro, grafite].includes(cor);
    for (let i = 0; i < (indice?.count ?? p.count); i += 3) {
      for (let j = 0; j < 3; j++) vertices[j].fromBufferAttribute(p, indice ? indice.getX(i + j) : i + j);
      const [a, b, c] = vertices;
      normal.subVectors(b, a).cross(lado.subVectors(c, a));
      if (normal.lengthSq() < 1e-10) continue;
      normal.normalize();
      // Reflexo da vitrine pintado em uma faceta do metal, sem mapa de ambiente.
      const reflexo = metal ? Math.max(0, .259 * normal.x + .966 * normal.z) ** 26 : 0;
      const luz = metal ? .89 + .15 * normal.y + .68 * reflexo : 1;
      for (const v of vertices) {
        posicoes.push((x + v.x) / 1000, (y + v.y) / 1000, (z + v.z) / 1000);
        normais.push(normal.x, normal.y, normal.z);
        cores.push(tom.r * luz, tom.g * luz, tom.b * luz + .032 * reflexo);
      }
    }
    forma.dispose();
  }

  function bloco(cor, x, y, z, l, a, p, giro = 0) {
    incluir(new THREE.BoxGeometry(l, a, p).rotateY(giro), cor, x, y, z);
  }

  function molde(cor, x, y, z, contorno, espessura, bisel = 0, plano = 'frente', giro = 0, furo) {
    const forma = new THREE.Shape(contorno.map(([u, v]) => new THREE.Vector2(u, v)));
    if (furo) forma.holes.push(new THREE.Path(furo.map(([u, v]) => new THREE.Vector2(u, v))));
    const depth = espessura - 2 * bisel;
    const geo = new THREE.ExtrudeGeometry(forma, {
      depth, bevelEnabled: bisel > 0, bevelThickness: bisel, bevelSize: bisel,
      bevelSegments: 1, curveSegments: 1
    });
    geo.translate(0, 0, -depth / 2);
    if (plano === 'tampo') geo.rotateX(-PI / 2).rotateY(giro);
    if (plano === 'lado') geo.rotateY(PI / 2);
    incluir(geo, cor, x, y, z);
  }

  // Perfil no torno em pares de altura e raio. O acabamento alterna metal e pátina.
  function torno(cor, x, y, z, perfil, direcao = 'y', lados = 12) {
    const curva = perfil.map(([h, r]) => new THREE.Vector2(r, h));
    const geo = new THREE.LatheGeometry(curva, lados);
    if (direcao === 'x') geo.rotateZ(-PI / 2);
    if (direcao === 'z') geo.rotateX(PI / 2);
    incluir(geo, cor, x, y, z);
  }

  function pino(cor, x, y, z, r, comprimento, direcao = 'y', lados = 8) {
    const geo = new THREE.CylinderGeometry(r, r, comprimento, lados);
    if (direcao === 'x') geo.rotateZ(-PI / 2);
    if (direcao === 'z') geo.rotateX(PI / 2);
    incluir(geo, cor, x, y, z);
  }

  function montar() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(posicoes, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normais, 3));
    const malha = new THREE.Mesh(geo, material);
    malha.name = nome;
    raiz.add(malha);
    return malha;
  }
  return { bloco, molde, torno, pino, montar };
}

function oitavado(largura, altura, canto) {
  const u = largura / 2, v = altura / 2;
  return [[-u + canto, -v], [u - canto, -v], [u, -v + canto], [u, v - canto],
    [u - canto, v], [-u + canto, v], [-u, v - canto], [-u, -v + canto]];
}

function fundicao(oficina) {
  const { molde, pino, torno, bloco } = oficina;
  molde(ferro, 0, 8, 0, oitavado(377, 400, 46), 16, 3, 'tampo');
  molde(fundo, 0, 22, 0, oitavado(386, 408, 46), 16, 4, 'tampo');
  molde(bronze, 0, 30, 0, oitavado(383, 405, 46), 5, 1, 'tampo');
  molde(tinta, 0, 45, 0, oitavado(353, 379, 41), 28, 11, 'tampo');
  for (const lado of [-1, 1]) {
    for (const z of [-141, 141]) {
      pino(fundo, 149 * lado, 59, z, 17, 3);
      pino(grafite, 149 * lado, 62, z, 13, 5);
      pino(aco, 149 * lado, 67, z, 10, 7, 'y', 6);
    }
  }

  // A garganta deixa o vão aberto sob a cabeça mesmo de perfil.
  const coluna = [[-30, 66], [54, 119], [85, 163], [89, 265], [78, 301],
    [45, 331], [-88, 349], [-91, 447], [33, 450], [97, 433], [142, 397],
    [164, 340], [173, 243], [171, 135], [181, 69]];
  molde(tinta, 0, 0, 0, coluna, 151, 12, 'lado');
  const rebaixo = [[26, 92], [87, 146], [103, 181], [103, 271], [86, 313],
    [46, 348], [-8, 365], [-8, 427], [45, 426], [91, 410], [129, 375],
    [149, 316], [154, 182], [149, 93]];
  molde(fundo, 0, 0, 0, rebaixo, 154, 3, 'lado');
  const nervura = [[55, 106], [110, 164], [117, 260], [106, 311], [91, 336],
    [20, 401], [60, 397], [100, 377], [129, 334], [141, 265], [137, 108]];
  molde('#a33837', 0, 0, 0, nervura, 161, 3, 'lado');
  molde(fundo, 0, 69, -106, oitavado(200, 143, 18), 23, 5, 'tampo');
  molde(verniz, 0, 82, -106, oitavado(190, 135, 17), 11, 4, 'tampo');

  // Guia traseira no parafuso da base. A abraçadeira do êmbolo percorre
  // esta haste à vista de quem está junto do sincronizador.
  pino(ferro, -149, 75, -141, 19, 22, 'y', 8);
  pino(aco, -149, 390, -141, 10, 630, 'y', 8);
  bloco(fundo, -96, 407, -124, 140, 39, 68);
  pino(bronze, -149, 430, -141, 22, 23, 'y', 8);
  pino(ferro, -149, 706, -141, 15, 13, 'y', 6);

  // Tampo do cabeçote, anéis de guia, mancal lateral.
  molde(fundo, 0, 346, 102, oitavado(161, 147, 29), 24, 6, 'tampo');
  molde(tinta, 0, 402, 102, oitavado(171, 161, 24), 114, 11, 'tampo');
  molde(verniz, 0, 456, 102, oitavado(164, 154, 25), 13, 4, 'tampo');
  pino(ferro, 0, 331, 102, 55, 12, 'y', 12);
  pino(latao, 0, 320, 102, 49, 13, 'y', 12);
  pino(bronze, 0, 314, 102, 44, 4, 'y', 12);
  torno(grafite, 0, 0, 102, [[462, 62], [469, 62], [479, 53], [479, 0]]);
  pino(latao, 0, 481, 102, 49, 6, 'y', 12);
  pino(ferro, 0, 485, 102, 41, 4, 'y', 12);
  torno(fundo, 0, 407, 102, [[82, 55], [106, 55], [114, 49], [114, 0]], 'x');
  pino(latao, 119, 407, 102, 45, 12, 'x', 12);
  pino(ferro, 128, 407, 102, 42, 7, 'x', 12);
  pino(fundo, -96, 407, 102, 47, 14, 'x', 12);
  pino(bronze, -106, 407, 102, 36, 9, 'x', 12);
  pino(aco, -112, 407, 102, 22, 10, 'x', 6);

  // Plaqueta esmaltada com a chave antiga vazada, legível de frente.
  molde(bronze, 0, 402, 195, oitavado(136, 79, 15), 7, 2);
  molde(marfim, 0, 402, 199, oitavado(134, 77, 15), 3);
  molde('#4e2833', 0, 402, 201, oitavado(125, 68, 13), 2);
  const chave = [[-49, -8], [-39, -19], [-23, -19], [-11, -6], [42, -6],
    [42, 6], [31, 6], [31, 15], [22, 15], [22, 6], [14, 6], [14, 12],
    [7, 12], [7, 6], [-11, 6], [-23, 19], [-39, 19], [-49, 8]];
  const olho = oitavado(18, 19, 5).map(([u, v]) => [u - 31, v]);
  molde(ouro, 3, 402, 203, chave, 2, 0, 'frente', 0, olho);
  for (const lado of [-1, 1]) {
    pino(marfim, lado * 55, 402, 203, 3, 3, 'z', 6);
    bloco('#653039', lado * 123, 59, -21, 3, 2, 119);
  }
  // Pequenos pontos de desgaste nas bordas da pintura mais manuseadas.
  molde(fundo, -55, 445, 193.8, [[0, 3], [17, 2], [10, 0], [6, -1]], 1);
  molde('#b08873', 40, 359, 193.8, [[0, -3], [15, -2], [11, 1]], 1);
  molde('#703038', -119, 59.3, 171, [[0, 0], [18, 4], [11, 0], [4, -2]], 1, 0, 'tampo');
  molde('#b08873', 76, 59.3, 187, [[0, 0], [23, -2], [18, 1], [10, 2]], 1, 0, 'tampo');
  molde(fundo, 106, 59.3, 183, [[0, 0], [7, 2], [6, -2]], 1, 0, 'tampo');
}

function apoio(oficina) {
  const { molde, bloco, pino, torno } = oficina;
  molde(fundo, 0, 63, 101, oitavado(225, 161, 28), 12, 4, 'tampo');
  molde(ferro, 0, 78, 101, oitavado(210, 151, 25), 25, 5, 'tampo');
  molde(grafite, 0, 95, 101, oitavado(203, 145, 23), 14, 4, 'tampo');
  for (const lado of [-1, 1]) {
    bloco(aco, lado * 59, 93, 175, 42, 5, 3);
    pino(bronze, lado * 86, 102, 63, 7, 3, 'y', 6);
  }
  torno(ferro, 0, 83, 0, [[174, 15], [181, 15], [184, 8], [200, 8]], 'z');
  pino(latao, 0, 83, 204, 17, 13, 'z', 12);
  pino(bronze, 0, 83, 211, 12, 3, 'z', 12);
  pino(marfim, 0, 83, 213, 6, 4, 'z', 6);

  // O ponto de contato está sobre a lâmina, em y = 110 e z = 102.
  const giro = .31;
  const chave = [[-123, -14], [-110, -29], [-84, -29], [-66, -14],
    [-56, -14], [-56, -18], [-43, -18], [-43, -11], [13, -11], [20, -4],
    [27, -11], [35, -11], [42, -5], [51, -11], [61, -11], [71, -3],
    [62, 9], [-43, 9], [-43, 15], [-58, 15], [-58, 11], [-65, 11],
    [-83, 29], [-110, 29], [-123, 14]];
  const olho = oitavado(31, 26, 8).map(([u, v]) => [u - 97, v]);
  molde(ouro, 0, 106, 102, chave, 8, 1.5, 'tampo', giro, olho);
  bloco(bronze, .2, 110.3, 94.3, 102, .9, 2.5, giro);
  bloco(aco, 1, 107, 85.9, 85, 11, 9, giro);
  bloco(aco, 14, 108, 115.4, 66, 13, 9, giro);
}

function batente(raiz, material) {
  const { torno, bloco, pino, montar } = ferragens(raiz, 'Punção e êmbolo', material);
  pino(aco, 0, 439, 102, 22, 362, 'y', 12);
  torno(grafite, 0, 0, 102, [[231, 25], [240, 37], [266, 37], [272, 31], [272, 0]]);
  pino(latao, 0, 258, 102, 39, 13, 'y', 12);
  pino(ferro, 0, 235, 102, 33, 8, 'y', 12);
  pino(cromo, 0, 226, 102, 24, 12, 'y', 8);
  bloco(aco, 0, 212.5, 102, 20, 15, 11, .31);
  pino(ferro, 0, 619, 102, 40, 8, 'y', 12);
  torno(latao, 0, 0, 102, [[622, 39], [624, 42], [631, 42], [639, 33], [639, 0]]);
  pino(grafite, 0, 642, 102, 18, 8, 'y', 6);
  // A barra e a faixa clara acompanham os mesmos 95 mm do punção.
  const angulo = Math.atan2(149, 243), comprimento = Math.hypot(149, 243);
  pino(ferro, 0, 652, 102, 21, 21, 'y', 8);
  bloco(bronze, -74.5, 659, -19.5, 33, 26, comprimento, angulo);
  bloco(latao, -74.5, 665, -19.5, 34, 12, comprimento, angulo);
  pino(grafite, 0, 669, 102, 23, 18, 'y', 6);
  pino(latao, -149, 659, -141, 34, 47, 'y', 10);
  pino(ferro, -149, 636, -141, 31, 10, 'y', 10);
  pino(marfim, -149, 661, -141, 35, 14, 'y', 10);
  return montar();
}

function alavanca(raiz, material) {
  const { bloco, torno, pino, montar } = ferragens(raiz, 'Alavanca e manopla', material);
  torno(grafite, 0, 0, 0, [[-19, 39], [13, 39], [20, 33], [20, 0]], 'x');
  pino(latao, 22, 0, 0, 26, 8, 'x', 12);
  pino(ferro, 27, 0, 0, 19, 6, 'x', 12);
  pino(cromo, 32, 0, 0, 14, 9, 'x', 6);
  torno(ferro, 0, 0, 0, [[27, 24], [44, 24], [59, 18], [59, 0]]);
  pino(latao, 0, 60, 0, 22, 10, 'y', 12);
  torno(aco, 0, 0, 0, [[62, 15], [177, 12], [200, 17]]);
  pino(grafite, 0, 193, 0, 20, 15);
  pino(latao, 0, 184, 0, 19, 7);
  torno(ferro, 0, 208, 0, [[-22, 0], [-22, 20], [-13, 26], [32, 26], [36, 20], [36, 0]], 'x');
  pino(bronze, 40, 208, 0, 24, 12, 'x', 12);
  torno(marfim, 0, 208, 0, [[45, 26], [54, 31], [69, 28], [91, 26],
    [137, 30], [159, 35], [176, 34], [188, 25], [188, 0]], 'x');
  for (const x of [55, 64, 167, 174]) pino(bronze, x, 208, 0, x < 100 ? 31 : 35, 3, 'x', 12);
  pino(latao, 188, 208, 0, 21, 9, 'x', 12);
  pino(ferro, 194, 208, 0, 13, 6, 'x', 12);
  bloco(cromo, 198, 208, 0, 3, 12, 3);
  const braco = montar();
  braco.position.set(...eixo).multiplyScalar(.001);
  return braco;
}

function mola(raiz, material) {
  const segmentos = 56, lados = 5;
  const pontos = [];
  for (let i = 0; i <= segmentos; i++) {
    const a = 8 * PI * i / segmentos;
    pontos.push(new THREE.Vector3(.031 * Math.cos(a), .0025 + .123 * i / segmentos, .031 * Math.sin(a)));
  }
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pontos), segmentos, .0031, lados, false);
  const p = geo.getAttribute('position');
  p.setUsage(THREE.DynamicDrawUsage);
  const repouso = new Float32Array(p.count);
  const deslocamento = new Float32Array(p.count);
  const cor = new THREE.Color('#736975');
  const cores = [];
  for (let i = 0; i < p.count; i++) {
    repouso[i] = p.getY(i);
    deslocamento[i] = curso * .001 * Math.floor(i / (lados + 1)) / segmentos;
    cores.push(cor.r, cor.g, cor.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
  geo.computeBoundingSphere();
  const helicoide = new THREE.Mesh(geo, material);
  helicoide.name = 'Mola de retorno';
  helicoide.position.set(0, .487, .102);
  raiz.add(helicoide);
  // Só o passo da mola varia. Uma escala vertical achataria a seção do arame.
  let anterior = 0;
  return g => {
    if (anterior === g) return;
    for (let i = 0; i < p.count; i++) p.setY(i, repouso[i] - deslocamento[i] * g);
    p.needsUpdate = true;
    anterior = g;
  };
}

function sombra(raiz) {
  const p = [], c = [], indices = [];
  const tom = new THREE.Color('#200f24');
  for (const [escala, alfa] of [[.52, .67], [.76, .49], [.88, .22], [1, 0]]) {
    for (let i = 0; i < 24; i++) {
      const a = i * PI / 12;
      const curva = u => Math.sign(u) * Math.sqrt(Math.abs(u));
      const k = p.length / 3, n = i === 23 ? k - 23 : k + 1;
      if (k >= 24) indices.push(k - 24, k, n, k - 24, n, n - 24);
      p.push(.27 * escala * curva(Math.cos(a)), .001, -.23 * escala * curva(Math.sin(a)));
      c.push(tom.r, tom.g, tom.b, alfa);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 4));
  geo.setIndex(indices);
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
  const mancha = new THREE.Mesh(geo, material);
  mancha.name = 'Sombra de contato da prensa';
  raiz.add(mancha);
}

export function criarPrensa() {
  const prensa = new THREE.Group();
  prensa.name = 'Prensa de chaves da Cida';
  const metal = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const fixa = ferragens(prensa, 'Ferro fundido e matriz', metal);
  fundicao(fixa);
  apoio(fixa);
  fixa.montar();
  const embolo = batente(prensa, metal);
  const braco = alavanca(prensa, metal);
  const comprimir = mola(prensa, metal);
  sombra(prensa);

  function atualizar(golpe = 0) {
    const g = THREE.MathUtils.clamp(golpe, 0, 1);
    braco.rotation.x = .16 + 2.26 * g;
    embolo.position.y = -curso * .001 * g;
    comprimir(g);
  }
  atualizar(0);
  return { prensa, atualizar };
}
