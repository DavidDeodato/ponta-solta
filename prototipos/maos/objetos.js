import * as T from "../../demo/assets/three.module.min.js";

/*
  Objetos de teste com formas de contato e pegadas (mão direita; a esquerda é espelhada).
  Pegadas: pulso relativo ao objeto. Use o laboratório para ajustar e copie o JSON.
  Helper `pegadaPor(palmaOlhaPara, dedosApontamPara, pontoDaPalma)` monta pos/rot sem conta de quaternion.
*/

const CENTRO_PALMA = new T.Vector3(.001, -.019, -.056); // ponto da palma no quadro do pulso (WebXR)

export function pegadaPor(palmaPara, dedosPara, pontoPalma, extra = {}) {
  const y = new T.Vector3(...palmaPara).normalize().negate();      // +Y do pulso = dorso
  let z = new T.Vector3(...dedosPara).normalize().negate();        // -Z do pulso = dedos
  z.addScaledVector(y, -z.dot(y)).normalize();
  const x = new T.Vector3().crossVectors(y, z);
  const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z));
  const p = new T.Vector3(...pontoPalma).sub(CENTRO_PALMA.clone().applyQuaternion(q));
  return { pos: p.toArray().map(r4), rot: q.toArray().map(r4), ...extra };
}
const r4 = v => Math.round(v * 1e4) / 1e4;

const mat = (c, r = .7) => new T.MeshStandardMaterial({ color: c, roughness: r, flatShading: true });

export function criarObjetos() {
  const lista = [];

  // ---- celular (X largura, Y espessura/tela em +Y, Z comprimento)
  {
    const g = new T.Group(); g.name = "celular";
    const corpo = new T.Mesh(new T.BoxGeometry(.072, .008, .150), mat(0xe8664f, .6));
    const tela = new T.Mesh(new T.BoxGeometry(.064, .001, .140), mat(0x1c1626, .3));
    tela.position.y = .0045;
    g.add(corpo, tela);
    g.userData.formas = [{ tipo: "caixa", centro: [0, 0, 0], meio: [.036, .004, .075], arredondado: .003 }];
    g.userData.pegadas = {
      lendo: pegadaPor([0, 1, 0], [-1, 0, -.25], [.026, -.007, .02], { base: "chapa", fechar: "punho" }),
    };
    lista.push(g);
  }
  // ---- copo (eixo Y, base em y=0)
  {
    const g = new T.Group(); g.name = "copo";
    const c = new T.Mesh(new T.CylinderGeometry(.038, .033, .10, 14, 1, true), mat(0xf2d7b0, .5));
    c.position.y = .05; c.material.side = T.DoubleSide;
    const fundo = new T.Mesh(new T.CircleGeometry(.033, 14), mat(0xf2d7b0)); fundo.rotation.x = -Math.PI / 2; fundo.position.y = .002;
    const cafe = new T.Mesh(new T.CircleGeometry(.035, 14), mat(0x4a2a22)); cafe.rotation.x = -Math.PI / 2; cafe.position.y = .075;
    g.add(c, fundo, cafe);
    g.userData.formas = [{ tipo: "cilindro", centro: [0, .05, 0], raio: .0365, meiaAltura: .05, eixo: "y" }];
    g.userData.pegadas = {
      lateral: pegadaPor([1, 0, 0], [0, 0, 1], [-.041, .05, -.012], { base: "cilindro", fechar: "punho" }),
    };
    lista.push(g);
  }
  // ---- maçaneta de alavanca (roseta em x=0, alavanca ao longo de +X)
  {
    const g = new T.Group(); g.name = "macaneta";
    const ros = new T.Mesh(new T.CylinderGeometry(.026, .026, .012, 12), mat(0xb9b2c9, .35)); ros.rotation.x = Math.PI / 2; ros.position.z = -.03;
    const haste = new T.Mesh(new T.CylinderGeometry(.008, .008, .03, 10), mat(0xb9b2c9, .35)); haste.rotation.x = Math.PI / 2; haste.position.z = -.015;
    const alav = new T.Mesh(new T.CylinderGeometry(.0105, .0105, .115, 10), mat(0xb9b2c9, .35)); alav.rotation.z = Math.PI / 2; alav.position.x = .0575;
    g.add(ros, haste, alav);
    g.userData.formas = [
      { tipo: "cilindro", centro: [.0575, 0, 0], raio: .0105, meiaAltura: .0575, eixo: "x" },
      { tipo: "cilindro", centro: [0, 0, -.022], raio: .009, meiaAltura: .02, eixo: "z" },
      { tipo: "cilindro", centro: [0, 0, -.03], raio: .026, meiaAltura: .006, eixo: "z" },
    ];
    g.userData.pegadas = {
      empurrar: pegadaPor([0, -1, 0], [0, 0, -1], [.07, .018, .012], { base: "cilindro", fechar: "punho" }),
    };
    lista.push(g);
  }
  // ---- caneta (eixo Z)
  {
    const g = new T.Group(); g.name = "caneta";
    const c = new T.Mesh(new T.CylinderGeometry(.0055, .0055, .14, 8), mat(0x3a3466, .5)); c.rotation.x = Math.PI / 2;
    const ponta = new T.Mesh(new T.ConeGeometry(.0055, .014, 8), mat(0xffe3aa, .4)); ponta.rotation.x = -Math.PI / 2; ponta.position.z = -.077;
    g.add(c, ponta);
    g.userData.formas = [{ tipo: "cilindro", centro: [0, 0, 0], raio: .0055, meiaAltura: .07, eixo: "z" }];
    g.userData.pegadas = {
      punho: pegadaPor([0, -1, 0], [-1, 0, 0], [.03, .013, .005], { base: "cilindro", fechar: "punho" }),
    };
    lista.push(g);
  }
  for (const g of lista) g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return lista;
}
