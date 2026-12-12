import * as T from "../../demo/assets/three.module.min.js";

// Medidas em metros. Os desenhos de piso e alvenaria usam a mesma escala dos volumes.
// A parede da direita tem um vão de verdade para a caixilharia. No fundo, a vitrine
// da investigação precisa continuar enxergando o espaço além de z = -5,2.
const L = 3.6, C = 8.6, H = 3.15, meiaVolta = Math.PI, quarto = Math.PI / 2;
const ferro = "#34333c", sombra = "#201e29", liga = "#746e68", aco = "#b0ab9e";
const verde = "#314e53", vinho = "#7c3932";

// As peças de ferragem, inclusive as inclinadas, viram uma malha por acabamento.
function oficina(raiz) {
  const cubo = new T.BoxGeometry(), tubo = new T.CylinderGeometry(1, 1, 1, 12);
  const lotes = new Map();
  const fosco = new T.MeshLambertMaterial({ vertexColors: true });
  const metal = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x57504a, shininess: 29 });
  const aceso = new T.MeshBasicMaterial({ vertexColors: true });
  const v = new T.Vector3(), normal = new T.Matrix3(), matriz = new T.Matrix4();
  const tom = new T.Color(), q = new T.Quaternion(), escala = new T.Vector3(), centro = new T.Vector3();
  const cima = new T.Vector3(0, 1, 0), fim = new T.Vector3();
  function juntar(geo, cor, mat) {
    if (!lotes.has(mat)) lotes.set(mat, { pos: [], nor: [], cores: [], idx: [] });
    const { pos, nor, cores, idx } = lotes.get(mat), primeiro = pos.length / 3;
    matriz.compose(centro, q, escala);
    normal.getNormalMatrix(matriz);
    tom.set(cor);
    for (let i = 0; i < geo.attributes.position.count; i++) {
      v.fromBufferAttribute(geo.attributes.position, i).applyMatrix4(matriz);
      pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(geo.attributes.normal, i).applyNormalMatrix(normal);
      nor.push(v.x, v.y, v.z);
      cores.push(tom.r, tom.g, tom.b);
    }
    for (const n of geo.index.array) idx.push(primeiro + n);
  }
  function caixa(cor, x, y, z, l, h, p, mat = fosco) {
    q.identity();
    centro.set(x, y, z);
    escala.set(l, h, p);
    juntar(cubo, cor, mat);
  }
  function haste(cor, de, ate, raio, mat = metal) {
    centro.fromArray(de);
    fim.fromArray(ate).sub(centro);
    centro.addScaledVector(fim, .5);
    escala.set(raio, fim.length(), raio);
    q.setFromUnitVectors(cima, fim.normalize());
    juntar(tubo, cor, mat);
  }
  function fechar() {
    for (const [mat, { pos, nor, cores, idx }] of lotes) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(cores, 3));
      g.setIndex(idx);
      raiz.add(new T.Mesh(g, mat));
    }
    lotes.clear();
    cubo.dispose();
    tubo.dispose();
  }
  return { caixa, haste, fechar, metal, aceso };
}

function acabamentos() {
  let semente = 1912;
  function sorte() {
    semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0;
    return semente / 4294967296;
  }
  const po = document.createElement("canvas");
  po.width = po.height = 256;
  const ctx = po.getContext("2d"), grao = ctx.createImageData(256, 256);
  for (let i = 0; i < grao.data.length; i += 4) {
    const claro = sorte() > .56 ? 252 : 28;
    grao.data[i] = claro;
    grao.data[i + 1] = claro - 4;
    grao.data[i + 2] = claro - 7;
    grao.data[i + 3] = 65 * sorte();
  }
  ctx.putImageData(grao, 0, 0);
  function textura(l, h, ppm, pintar, ruido = .35) {
    const c = document.createElement("canvas");
    c.width = Math.round(l * ppm);
    c.height = Math.round(h * ppm);
    const g = c.getContext("2d");
    g.scale(c.width / l, c.height / h);
    pintar(g, l, h);
    if (ruido) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = g.createPattern(po, "repeat");
      g.globalAlpha = ruido;
      g.fillRect(0, 0, c.width, c.height);
    }
    const mapa = new T.CanvasTexture(c);
    mapa.colorSpace = T.SRGBColorSpace;
    mapa.anisotropy = 4;
    return mapa;
  }
  function ret(g, cor, x, y, l, h) {
    g.fillStyle = cor;
    g.fillRect(x, y, l, h);
  }
  function mancha(g, cor, x, y, rx, ry) {
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    grad.addColorStop(0, cor);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ret(g, grad, -1, -1, 2, 2);
    g.restore();
  }
  function faixa(g, x, y, l, h, de, ate, deLado = false) {
    const grad = g.createLinearGradient(x, y, x + (deLado ? l : 0), y + (deLado ? 0 : h));
    grad.addColorStop(0, de);
    grad.addColorStop(1, ate);
    ret(g, grad, x, y, l, h);
  }
  function texto(g, t, x, y, altura, cor, max) {
    g.save();
    g.scale(.001, .001);
    g.font = "900 " + Math.round(altura * 1000) + "px Arial, sans-serif";
    g.textAlign = "center";
    g.fillStyle = cor;
    g.fillText(t, x * 1000, y * 1000, max * 1000);
    g.restore();
  }
  function bordas(g, l, h, raio) {
    for (const x of [0, l]) faixa(g, x, 0, x ? -raio : raio, h, "#171529b0", "#17152900", true);
    for (const y of [0, h]) faixa(g, 0, y, l, y ? -raio : raio, "#171529a0", "#17152900");
  }
  // Oclusão e penumbra de peças fixas, desenhadas uma vez no próprio acabamento.
  // Os cantos arredondados evitam a emenda entre quatro gradientes independentes.
  function contato(g, x, y, l, h, raio, forca = 1) {
    g.save();
    g.lineJoin = "round";
    g.strokeStyle = "#141221";
    for (let i = 16; i >= 1; i--) {
      const t = i / 16;
      g.lineWidth = 2 * raio * t * t;
      g.globalAlpha = forca * (.085 - .06 * t);
      g.strokeRect(x, y, l, h);
    }
    g.globalAlpha = Math.min(.84, forca * .37);
    ret(g, "#141323", x, y, l, h);
    g.restore();
  }
  function granito(g, l, h) {
    ret(g, "#665e59", 0, 0, l, h);
    const cores = ["#968f82", "#9d9489", "#979189", "#a69886", "#a09a90"];
    for (let x = 0; x < 8; x++) for (let y = 0; y < 20; y++) {
      ret(g, cores[Math.floor(5 * sorte())], x * .45 + .004, y * .43 + .004, .446, .426);
      ret(g, "#fff4c058", x * .45 + .006, y * .43 + .006, .44, .005);
    }
    for (const x of [.18, 3.28]) {
      ret(g, "#525356", x, 0, .14, h);
      ret(g, "#b69b6c", x + .012, 0, .018, h);
      ret(g, "#b69b6c", x + .11, 0, .018, h);
    }
    for (let i = 0; i < 10000; i++) {
      ret(g, i % 2 ? "#38242448" : "#fff5d66a", l * sorte(), h * sorte(), .004 + .013 * sorte(), .009);
    }
    // Reflexos quebrados da luz da rua sobre a pedra encerada.
    mancha(g, "#b9e2ff73", 2.9, 5.14, 2.4, 3);
    for (let i = 0; i < 6; i++) {
      const y = 2.97 + .74 * i;
      mancha(g, "#d5eaff61", 2.58, y + .27, 1.36, .396);
      faixa(g, 3.42, y, -2.35, .572, "#d0e9f52a", "#d0e9f500", true);
    }
    for (let i = 0; i < 1350; i++) {
      const y = 2.97 + sorte() * 4.43;
      if ((y - 2.97) % .74 > .63) continue;
      const x = 1 + 2.54 * sorte();
      ret(g, "#dbf4ff17", x, y, .015 + .42 * sorte(), .003 + .022 * sorte());
    }
    // (0,0) da textura é o encontro de x = -1,8 e z = -5,2. A frente da
    // base do posto de rádio avança até z = -4,441. Armários 11 e 12 até 0,46.
    bordas(g, l, h, .44);
    bordas(g, l, h, .085);
    for (const [x, y, w, d] of [[.05, 5, 1.38, .66], [.055, .12, 1.79, .639]]) {
      mancha(g, "#1511249f", x + w / 2, y + d * .73, w * .91, d * 1.51);
      contato(g, x, y, w, d, .38, 1.5);
      contato(g, x, y, w, d, .088, 1.9);
    }
    // Filete de luz sob a porta e o reflexo difuso do vidro aramado.
    mancha(g, "#fc994681", 2.68, .095, .86, .64);
    mancha(g, "#dfa06f48", 2.68, .75, .46, 1.07);
    faixa(g, 2.037, .1, 1.286, .146, "#ffd98971", "#ffbd5b00");
    for (let i = 0; i < 54; i++) {
      ret(g, "#fff4bc24", 2.12 + sorte() * .95, .17 + sorte() ** 3 * .84, .04 + sorte() * .21, .006);
    }
  }
  function parede(g, l, h, lado) {
    ret(g, "#d1c4aa", 0, 0, l, h);
    for (let i = 0; i < 85; i++) {
      mancha(g, i % 2 ? "#7457471f" : "#fff4d927", sorte() * l, sorte() * 2.1, .10 + .66 * sorte(), .32);
    }
    const altura = 1.16, y0 = h - altura;
    ret(g, "#374246", 0, y0, l, altura);
    const azuis = ["#517576", "#537478", "#5a7875", "#476e75", "#547676"];
    for (let j = 0; j < 6; j++) for (let i = 0; i < l / .24; i++) {
      const x = i * .24, y = y0 + j * .18;
      ret(g, azuis[Math.floor(sorte() * 5)], x + .006, y + .006, .234, .174);
      ret(g, "#deecd33b", x + .008, y + .007, .23, .008);
      ret(g, "#22385362", x + .007, y + .174, .232, .006);
    }
    ret(g, "#934e37", 0, y0 - .123, l, .055);
    ret(g, "#b48950", 0, y0 - .143, l, .012);
    faixa(g, 0, y0, l, .18, "#10101aa4", "#10101a00");
    faixa(g, 0, h - .122, l, -.19, "#1010216b", "#10102100");
    for (let i = 0; i < l * 90; i++) {
      const x = sorte() * l, y = i % 3 ? y0 - sorte() * .24 : sorte() * h;
      ret(g, i % 2 ? "#eee0bd70" : "#34242538", x, y, sorte() * .045, sorte() * .012);
      if (i % 13 === 0) faixa(g, x, y, .012, sorte() * .39, "#5535222a", "#54342200");
    }
    if (lado === "esquerda") {
      // A pintura envelhece e recebe a mesma luz da alvenaria.
      texto(g, "GALERIA DA ESTAÇÃO", 5.66, 1.21, .235, "#384e51", 2.24);
      texto(g, "C O R R E D O R   D E   S E R V I Ç O", 5.66, 1.4, .083, "#743e32", 1.94);
      for (const x of [4.52, 6.68]) ret(g, "#774634", x, 1.364, .12, .013);
      for (let i = 0; i < 340; i++) {
        ret(g, "#ebdaba88", 4.52 + sorte() * 2.28, .98 + sorte() * .43, .005 + sorte() * .02, .006);
      }
      contato(g, 2.94, .92, .66, 2.23, .46, 1.6);
      contato(g, 7.84, .76, .68, 2.39, .32, 1.45);
      mancha(g, "#3031485c", 3.14, 1.79, 1.44, 1.82);
      mancha(g, "#41414e42", 8.19, 1.85, 1.36, 1.96);
    }
    if (lado === "direita") {
      // O apoio da placa permanece no lugar enquanto o jogador levanta a frente.
      // O desenho termina sob os parafusos. A abertura continua visível.
      contato(g, 1.232, 1.49, .79, .726, .15, 1.26);
      contato(g, 1.2, 1.56, .824, .724, .22, .51);
      for (const x of [1.31, 1.95]) mancha(g, "#271626ad", x, 1.48, .075, .09);
      contato(g, 2.91, .435, 4.46, 1.46, .17, 1.04);
      faixa(g, 2.9, 1.88, 4.5, .35, "#241e3182", "#241e3100");
      for (let i = 0; i < 7; i++) {
        const x = 2.92 + .74 * i;
        faixa(g, x - .02, 1.9, .042, .61, "#3722273b", "#37222700");
        mancha(g, "#40202542", x, 1.9, .12, .24);
      }
    }
    if (lado === "fundo") {
      contato(g, .055, .76, 1.79, 2.39, .34, 1.28);
      contato(g, 1.988, .748, 1.384, 2.38, .125, 1.27);
      contato(g, 2.171, .382, 1.032, .313, .125, 1.52);
      mancha(g, "#c8df9e42", 2.68, .425, .86, .35);
    }
    bordas(g, l, h, .42);
    bordas(g, l, h, .09);
    faixa(g, 0, 0, l, .24, "#1d1c34a6", "#1d1c3400");
  }
  function tinta(g, l, h) {
    faixa(g, 0, 0, l, h, "#975041", "#703836");
    mancha(g, "#c7724c80", l * .5, .2, 1, 1.6);
    bordas(g, l, h, .06);
    for (let i = 0; i < 480; i++) {
      const x = sorte() * l, y = sorte() * h;
      ret(g, i % 3 ? "#2e21283b" : "#ffa97b62", x, y, sorte() * .04, .004);
    }
    // Relevo do visor, da mola hidráulica e da barra, iluminados de cima à esquerda.
    mancha(g, "#ffbf675d", .65, .584, .53, .58);
    contato(g, .449, .361, .42, .522, .087, 1.24);
    contato(g, .895, .052, .32, .074, .076, .99);
    contato(g, .035, 2.05, 1.23, .246, .058, .82);
    for (const x of [.112, l - .112]) {
      contato(g, x - .059, 1.218, .138, .174, .067, 1.56);
      mancha(g, "#160e1d63", x, 1.345, .17, .21);
    }
    contato(g, .152, 1.33, 1.04, .096, .084, 1.05);
    faixa(g, .11, 1.304, l - .22, .115, "#20172957", "#20132900");
  }
  return { sorte, textura, ret, texto, mancha, faixa, bordas, granito, parede, tinta };
}

// A coordenada v da textura é medida a partir do alto. É possível recortar vários
// planos na mesma superfície sem repetir os azulejos ou redesenhar o reboco.
function plano(raiz, material, x, y, z, l, h, ry = 0, rx = 0, recorte) {
  const geo = new T.PlaneGeometry(l, h);
  if (recorte) {
    const [u, v, largura, altura] = recorte, uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (u + l * uv.getX(i)) / largura, 1 - (v + h * (1 - uv.getY(i))) / altura);
    }
  }
  const m = new T.Mesh(geo, material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, 0);
  raiz.add(m);
  return m;
}
const impresso = mapa => new T.MeshLambertMaterial({ map: mapa });
const luminoso = mapa => new T.MeshBasicMaterial({ map: mapa });

function estrutura(raiz, o, a) {
  const { caixa, haste, metal } = o;
  const { textura, parede, granito, ret, faixa, bordas, mancha } = a;
  const chao = new T.MeshPhongMaterial({ map: textura(L, C, 160, granito, .43), shininess: 31, specular: 0x302f30 });
  plano(raiz, chao, 0, 0, -.9, L, C, 0, -quarto);
  const teto = textura(L, C, 96, (g, l, h) => {
    ret(g, "#97897d", 0, 0, l, h);
    for (const y of [2.1, 4.3, 6.7]) {
      faixa(g, 0, y, l, .24, "#1c152299", "#1c152200");
      faixa(g, 0, y, l, -.24, "#1c152299", "#1c152200");
    }
    for (const y of [2.1, 6.89]) mancha(g, "#fff0bba9", 1.68, y, 1.5, .9);
    bordas(g, l, h, .55);
  });
  plano(raiz, impresso(teto), 0, H, -.9, L, C, 0, quarto);
  const alvenaria = (lado, largura, ppm) => impresso(textura(largura, H, ppm,
    (g, l, h) => parede(g, l, h, lado), .23));
  const lateral = alvenaria("direita", C, 148);
  const cabeceira = alvenaria("fundo", L, 128);
  plano(raiz, alvenaria("esquerda", C, 176), -1.8, H / 2, -.9, C, H, quarto);
  plano(raiz, alvenaria("entrada", L, 92), 0, H / 2, 3.4, L, H, meiaVolta);
  const direita = (z, y, l, h) => plano(raiz, lateral, 1.8, y + h / 2, z + l / 2, l, h,
    -quarto, 0, [z + 5.2, H - y - h, C, H]);
  direita(-5.2, 0, C, 1.29);
  direita(-5.2, 2.72, C, .43);
  direita(-5.2, 1.29, 2.92, 1.43);
  direita(2.16, 1.29, 1.24, 1.43);
  const fundo = (x, y, l, h) => plano(raiz, cabeceira, x + l / 2, y + h / 2, -5.2, l, h,
    0, 0, [x + 1.8, H - y - h, L, H]);
  fundo(-1.8, 2.38, L, .77);
  fundo(-1.8, 0, .06, 2.38);
  fundo(.04, 0, 1.76, 2.38);
  for (const k of [-1, 1]) {
    caixa(ferro, 1.78 * k, .064, -.9, .04, .128, C);
    caixa("#697576", 1.755 * k, 2.985, -.9, .09, .176, C);
    caixa(ferro, 1.75 * k, 2.887, -.9, .1, .027, C);
  }
  // O friso termina na chapa de apoio. Com a placa levantada, o vão fica livre.
  caixa(verde, -1.785, 1.179, -.9, .03, .048, C, metal);
  for (const [z1, z2] of [[-5.2, -3.966], [-3.174, 3.4]]) {
    caixa(verde, 1.785, 1.179, (z1 + z2) / 2, .03, .048, z2 - z1, metal);
  }
  caixa(ferro, 0, .064, 3.38, L, .128, .04);
  caixa(verde, 0, 1.179, 3.385, L, .048, .03, metal);
  for (const z of [-3.3, -1.1, 1.3]) {
    caixa("#7d7267", 0, 3.07, z, 3.49, .16, .16);
    caixa(ferro, 0, 2.981, z, 3.49, .024, .185);
  }
  for (const [x, r, cor] of [[-1.41, .061, vinho], [-1.21, .027, liga], [1.46, .023, liga]]) {
    haste(cor, [x, 2.85, -5.19], [x, 2.85, 3.39], r);
    for (const z of [-4.8, -3.3, -1.1, 1.3, 2.75]) {
      haste(aco, [x, 2.85, z - .02], [x, 2.85, z + .02], r + .009);
      haste(ferro, [x, 2.85, z], [x, 3.15, z], .009);
    }
  }
}

function janela(raiz, o, a) {
  const { caixa, haste, metal } = o;
  const { textura, sorte, ret, mancha, faixa, bordas } = a;
  const rua = textura(4.44, 1.43, 284, (g, l, h) => {
    faixa(g, 0, 0, l, h, "#637489", "#c5dfe6");
    mancha(g, "#d3eaed", 1.11, .41, 1.94, .85);
    mancha(g, "#e6dcd1b5", 3.4, .6, 1.17, .67);
    // Prédios e marquise do outro lado da linha, vistos pelo vidro molhado.
    for (let j = 0; j < 3; j++) {
      let x = -.2;
      while (x < l) {
        const largura = .18 + sorte() * .44, y = .29 + .25 * j + .62 * sorte();
        const cor = ["#8ca1b1", "#718a9e", "#536f85"][j];
        ret(g, cor, x, y, largura, h - y);
        if (sorte() > .5) ret(g, cor, x + .05, y - .05, largura / 3, .07);
        for (let yy = y + .057; yy < h; yy += .092) {
          for (let xx = x + .042; xx < x + largura - .045; xx += .069) {
            ret(g, sorte() < .14 ? "#fae0aca1" : "#29445b41", xx, yy, .034, .053);
          }
        }
        x += largura + .028;
      }
    }
    for (let x = .18; x < l; x += 1.83) {
      ret(g, "#405a70", x, .43, .033, 1);
      ret(g, "#405a70", x - .20, .49, .43, .023);
      for (const y of [.49, .55, .8]) {
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + .88, y + .235, x + 1.83, y);
        g.strokeStyle = "#455a6e";
        g.lineWidth = .007;
        g.stroke();
      }
    }
    faixa(g, 0, 1.13, l, .3, "#314a60", "#203249");
    ret(g, "#aec3cd", 0, 1.13, l, .008);
    for (let x = .09; x < l; x += .44) {
      mancha(g, "#ffc484a1", x, 1.21, .18, .13);
      ret(g, "#ffe3ac", x - .035, 1.2, .07, .015);
    }
    // Atenuar o exterior como vidro fosco. O céu mantém contraste com a caixilharia.
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.filter = "blur(4px)";
    g.drawImage(g.canvas, 0, 0);
    g.restore();
    ret(g, "#93bbc629", 0, 0, l, h);
    for (const x of [.42, 3.18]) {
      mancha(g, "#ffdd9f4d", x + .28, .21, .87, .28);
      ret(g, "#fff3c838", x, .19, .55, .015);
      ret(g, "#fff3c830", x, .215, .55, .012);
    }
    for (let i = 0; i < 870; i++) {
      const x = sorte() * l, y = sorte() * h, r = .0025 + .007 * sorte();
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fillStyle = "#10203434";
      g.fill();
      ret(g, "#f4fbff86", x - r * .68, y + .26 * r, r, .003);
      if (i % 8 === 0) faixa(g, x, y, r, -.42 * sorte(), "#f1fbff3d", "#f1fbff00");
    }
    bordas(g, l, h, .14);
  }, .17);
  plano(raiz, luminoso(rua), 1.852, 2.005, -.06, 4.44, 1.43, -quarto);
  for (const y of [1.3, 2.71]) {
    caixa(ferro, 1.805, y, -.06, .104, .058, 4.46, metal);
    caixa(verde, 1.764, y, -.06, .04, .083, 4.55, metal);
  }
  caixa("#857c70", 1.775, 1.268, -.06, .15, .052, 4.57);
  caixa("#d1b994", 1.713, 1.29, -.06, .021, .014, 4.56, metal);
  for (let i = 0; i <= 6; i++) {
    const z = -2.28 + i * .74;
    caixa(ferro, 1.8, 2, z, .11, 1.42, i % 2 ? .025 : .046, metal);
    caixa(verde, 1.75, 2, z, .029, 1.42, i % 2 ? .047 : .073, metal);
    caixa("#9b8875", 1.732, 2, z - .017, .01, 1.42, .007, metal);
    if (i < 6) {
      caixa(ferro, 1.804, 2.33, z + .37, .082, .043, .74, metal);
      caixa(verde, 1.757, 2.33, z + .37, .028, .056, .74, metal);
      caixa(ferro, 1.802, 1.58, z + .37, .042, .021, .74, metal);
      for (const d of [.08, .66]) haste(liga, [1.732, 2.329, z + d - .038], [1.732, 2.329, z + d + .038], .013);
    }
  }
  // Gotas no plano externo e pequenos filetes no vidro. Uma única malha dinâmica.
  const gotas = Array.from({ length: 116 }, (_, i) => {
    const perto = i % 4 === 0;
    return {
      x: perto ? 1.821 : 1.844, z: -2.22 + 4.32 * sorte(), atraso: 1.28 * sorte(),
      velocidade: perto ? .044 + .21 * sorte() : .85 + 2.15 * sorte(),
      largura: perto ? .0038 : .0015, altura: perto ? .022 + .067 * sorte() : .044 + .076 * sorte()
    };
  });
  const geo = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(gotas.length * 3 * 3), 3);
  pos.setUsage(T.DynamicDrawUsage);
  geo.setAttribute("position", pos);
  const chuva = new T.Mesh(geo, new T.MeshBasicMaterial({
    color: 0xe4f7ff, transparent: true, opacity: .39, depthWrite: false
  }));
  chuva.name = "Chuva na vidraça";
  raiz.add(chuva);
  function animar(t) {
    for (let i = 0; i < gotas.length; i++) {
      const { x, z, atraso, velocidade, largura, altura } = gotas[i];
      const y = 2.7 - (t * velocidade + atraso) % 1.49;
      pos.setXYZ(i * 3, x, y, z - largura);
      pos.setXYZ(i * 3 + 1, x, y, z + largura);
      pos.setXYZ(i * 3 + 2, x, y + altura, z + altura * .12);
    }
    pos.needsUpdate = true;
  }
  animar(0);
  geo.boundingSphere = new T.Sphere(new T.Vector3(1.84, 2, -.06), 2.38);
  return animar;
}

function porta(raiz, o, a) {
  const { caixa, haste, metal, aceso } = o;
  const { textura, ret, texto, faixa, mancha, bordas, tinta, sorte } = a;
  const x = .88;
  caixa(sombra, x, 1.19, -5.19, 1.36, 2.38, .016);
  caixa(vinho, x, 1.19, -5.178, 1.30, 2.34, .016);
  const esmalte = new T.MeshPhongMaterial({
    map: textura(1.3, 2.34, 300, tinta, .22), shininess: 18, specular: 0x342b27
  });
  plano(raiz, esmalte, x, 1.19, -5.169, 1.3, 2.34);
  for (const k of [-1, 1]) {
    caixa(ferro, x + k * .673, 1.19, -5.144, .046, 2.38, .104, metal);
    caixa(liga, x + k * .69, 1.19, -5.09, .012, 2.38, .01, metal);
    caixa(sombra, x + k * .648, 1.19, -5.148, .012, 2.35, .048);
  }
  for (const y of [.26, 1.29, 2.1]) {
    caixa(ferro, 1.51, y, -5.16, .057, .106, .02, metal);
    haste(aco, [1.539, y - .068, -5.136], [1.539, y + .068, -5.136], .013);
  }
  caixa(ferro, x, 2.39, -5.144, 1.39, .073, .105, metal);
  caixa(liga, 1.282, 2.282, -5.125, .32, .073, .091, metal);
  haste(ferro, [1.219, 2.324, -5.115], [.978, 2.326, -5.041], .011);
  haste(ferro, [.978, 2.326, -5.041], [1.05, 2.391, -5.086], .011);
  caixa("#ffd18a", x, .017, -5.163, 1.292, .019, .022, aceso);
  caixa(aco, x, .007, -5.127, 1.315, .013, .146, metal);
  caixa(liga, x, .198, -5.162, 1.23, .246, .015, metal);
  const inox = textura(1.22, .221, 400, (g, l, h) => {
    const faixaAco = g.createLinearGradient(0, 0, l, h * .7);
    for (const [p, cor] of [[0,"#7a7778"], [.18,"#aca8a0"], [.33,"#cdc8b9"],
      [.47,"#a4a29e"], [.7,"#7d7874"], [.94,"#a5a49e"], [1,"#696666"]]) {
      faixaAco.addColorStop(p, cor);
    }
    ret(g, faixaAco, 0, 0, l, h);
    for (let i = 0; i < 620; i++) {
      ret(g, i % 3 ? "#e8e5de23" : "#312c3540", l * sorte(), h * sorte(), .18 * sorte(), .0024);
    }
    faixa(g, 0, h, l, -.067, "#261c254a", "#261c2500");
    faixa(g, 0, 0, l, .027, "#fff5d262", "#fff5d200");
    ret(g, "#ece2d6", 0, .005, l, .005);
    ret(g, "#40393e", 0, h - .011, l, .009);
    bordas(g, l, h, .014);
  }, .14);
  const protecao = new T.MeshPhongMaterial({ map: inox, shininess: 41, specular: 0x454347 });
  plano(raiz, protecao, x, .198, -5.153, 1.22, .221);
  for (const xx of [.305, .88, 1.455]) for (const yy of [.105, .289]) {
    haste(ferro, [xx, yy, -5.156], [xx, yy, -5.149], .009);
  }
  // Vidro aramado pequeno, iluminação da escada do outro lado.
  caixa(ferro, x, 1.758, -5.157, .421, .521, .042, metal);
  caixa(liga, x, 1.758, -5.137, .389, .485, .012, metal);
  caixa(sombra, x, 1.758, -5.132, .366, .462, .003, metal);
  for (const dx of [-.195, .195]) for (const dy of [-.245, .245]) {
    haste(aco, [x + dx, 1.758 + dy, -5.139], [x + dx, 1.758 + dy, -5.132], .0057);
  }
  const vidro = textura(.356, .45, 460, (g, l, h) => {
    faixa(g, 0, 0, l, h, "#f2ce8c", "#986343");
    mancha(g, "#fff6c9ef", .131, .11, .23, .23);
    mancha(g, "#ffb761a8", .19, .269, .16, .19);
    for (let i = -14; i < 15; i++) {
      g.beginPath();
      g.moveTo(i * .051, 0);
      g.lineTo(i * .051 + h, h);
      g.moveTo(i * .051, 0);
      g.lineTo(i * .051 - h, h);
      g.strokeStyle = "#492f306b";
      g.lineWidth = .0024;
      g.stroke();
    }
    bordas(g, l, h, .052);
  }, .31);
  plano(raiz, luminoso(vidro), x, 1.758, -5.13, .356, .45);

  // Barra antipânico, centro geométrico y = 1,08 m.
  for (const xx of [.342, 1.418]) {
    caixa(ferro, xx, 1.08, -5.124, .152, .171, .092, metal);
    caixa(liga, xx, 1.08, -5.08, .115, .127, .068, metal);
    for (const y of [1.039, 1.121]) haste(aco, [xx, y, -5.047], [xx, y, -5.043], .008);
  }
  caixa(sombra, x, 1.08, -5.091, 1.044, .096, .071, metal);
  caixa(aco, x, 1.08, -5.048, 1.031, .077, .052, metal);
  caixa("#dfd3bc", x, 1.115, -5.021, 1.028, .007, .007, metal);
  const barra = new T.MeshPhongMaterial({ map: inox, color: 0xfff7e9, shininess: 52, specular: 0x776b53 });
  plano(raiz, barra, x, 1.077, -5.021, 1.025, .069);
  const empurre = textura(.404, .061, 670, (g, l, h) => {
    ret(g, "#284941", 0, 0, l, h);
    texto(g, "E M P U R R E", l / 2, .047, .046, "#fff0ca", .335);
  });
  plano(raiz, impresso(empurre), x, 1.08, -5.02, .404, .061);

  caixa(ferro, x, 2.632, -5.145, 1.032, .313, .108, metal);
  const saida = textura(.978, .266, 480, (g, l, h) => {
    faixa(g, 0, 0, l, h, "#25614e", "#154136");
    g.strokeStyle = "#eeeccb";
    g.lineWidth = .007;
    g.strokeRect(.018, .018, l - .036, h - .036);
    g.beginPath();
    g.moveTo(.06, .063);
    for (let i = 0; i < 4; i++) {
      g.lineTo(.102 + i * .042, .063 + i * .036);
      g.lineTo(.102 + i * .042, .099 + i * .036);
    }
    g.lineTo(.262, .207);
    g.lineWidth = .018;
    g.stroke();
    texto(g, "ESCADA", .61, .192, .168, "#fffbe1", .617);
  });
  plano(raiz, luminoso(saida), x, 2.632, -5.089, .978, .266);
}

function divisoria(raiz, o, a) {
  const { caixa, haste, metal } = o;
  const { textura, ret, faixa, mancha, bordas, sorte } = a;
  const canelado = textura(2.34, 1.38, 186, (g, l, h) => {
    faixa(g, 0, 0, l, h, "#6f594f", "#a06445");
    for (const x of [.36, 1.32, 1.98]) {
      mancha(g, "#ffcd88df", x, .28, .57, .86);
      mancha(g, "#ffe2aada", x, .31, .31, .12);
    }
    faixa(g, 0, .63, l, .75, "#2d2c3100", "#242637c3");
    for (let x = 0; x < l; x += .022) {
      ret(g, "#3626254f", x, 0, .007, h);
      ret(g, "#fff0bf33", x + .007, 0, .006, h);
      ret(g, "#eadfbb42", x + .004, h * sorte(), .008, .22);
    }
    bordas(g, l, h, .21);
  }, .31);
  caixa(verde, 0, 1.205, 3.358, 2.44, 2.41, .048, metal);
  plano(raiz, luminoso(canelado), 0, 1.64, 3.327, 2.34, 1.38, meiaVolta);
  for (const x of [-1.185, -.595, 0, .595, 1.185]) {
    caixa(ferro, x, 1.18, 3.322, .054, 2.36, .042, metal);
    caixa(liga, x - .016, 1.18, 3.30, .006, 2.36, .004, metal);
  }
  for (const y of [.09, .94, 2, 2.35]) {
    caixa(ferro, 0, y, 3.317, 2.406, .054, .033, metal);
    caixa(liga, 0, y + .027, 3.304, 2.4, .009, .008, metal);
  }
  for (let x = -1.04; x < 1.16; x += .148) {
    haste(verde, [x, .95, 3.309], [x, 2.334, 3.309], .009);
  }
  for (const k of [-1, 1]) {
    haste(liga, [1.562 * k, .06, 3.349], [1.562 * k, 3.15, 3.349], .027);
    for (const y of [.28, 1.3, 2.78]) {
      haste(aco, [1.562 * k, y, 3.349], [1.562 * k, y + .04, 3.349], .036);
    }
  }
}

function luzes(raiz, o) {
  const { caixa, haste, metal, aceso } = o;
  raiz.add(new T.HemisphereLight(0xd2dfee, 0xb79990, 1.61));
  const lateral = new T.PointLight(0xa1d1f4, 4.72, 4.54, 2);
  lateral.position.set(1.19, 2.07, -.51);
  raiz.add(lateral);
  function luminaria(x, z, cor, intensidade) {
    const luz = new T.PointLight(cor, intensidade, 4.96, 2);
    luz.position.set(x, 2.57, z);
    raiz.add(luz);
    caixa(ferro, x, 2.79, z, 1.27, .086, .287, metal);
    caixa("#b9a789", x, 2.742, z, 1.247, .019, .267, metal);
    for (const k of [-1, 1]) {
      haste(ferro, [x + k * .44, 2.832, z], [x + k * .44, 3.145, z], .016);
      caixa(liga, x + k * .598, 2.713, z, .064, .089, .238, metal);
      haste("#fff4cc", [x - .566, 2.701, z + k * .061], [x + .566, 2.701, z + k * .061], .022, aceso);
      haste(liga, [x - .587, 2.657, z + k * .085], [x + .587, 2.657, z + k * .085], .005);
    }
    for (let i = 0; i < 7; i++) {
      const xx = x + (i - 3) * .175;
      for (const k of [-1, 1]) {
        haste(liga, [xx, 2.744, z + k * .124], [xx, 2.655, z + k * .099], .004);
      }
      haste(liga, [xx, 2.655, z + .1], [xx, 2.655, z - .1], .004);
    }
    return luz;
  }
  luminaria(-.48, 1.3, 0xffd7a4, 6.36);
  luminaria(-.14, -3.14, 0xffe0b2, 7.25);
}

export function criarAmbiente(raiz) {
  const cenario = new T.Group();
  cenario.name = "Galeria da Estação · corredor de serviço";
  raiz.add(cenario);
  const o = oficina(cenario);
  const a = acabamentos();
  estrutura(cenario, o, a);
  const animar = janela(cenario, o, a);
  porta(cenario, o, a);
  divisoria(cenario, o, a);
  luzes(cenario, o);
  o.fechar();
  return animar;
}
