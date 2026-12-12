import * as T from "../../demo/assets/three.module.min.js";

// Destacar antes de mesclar as malhas de cada corpo. A referência ao suporte
// fica na física, fora de userData, e não muda de dono ao transportar o conjunto.
export function prepararMesa(raiz, scene, apoios) {
  function separar(base, partes, nome, material, centro, pegada, solto = false) {
    if (!partes.length || partes.some(p => !p)) return;
    const g = new T.Group();
    g.name = nome;
    g.position.set(...centro);
    base.add(g);
    for (const p of partes) g.attach(p);
    scene.attach(g);
    g.userData.pegavel = { material, pegada, alcanceDePuxada: 1.3 };
    novos.push(g);
    if (!solto) apoios.push({ base, item: g });
  }
  const originais = [], novos = [];
  raiz.traverse(o => {
    if (!o.userData.pegavel || o.userData.corpoFisica) return;
    for (let p = o; p; p = p.parent) {
      if (p.userData.portaRua || p.userData.arteLivre) return;
    }
    originais.push(o);
  });
  for (const o of originais) {
    const op = o.userData.pegavel;
    if (o.name === "Croissant da vitrine") op.pegada = "vitrine";
    if (o.name === "Celular virado para baixo") op.pegada = "telefone";
    if (o.name === "Livro encadernado") op.pegada = "livro";
    if (o.name === "Caderno de bolso e lápis") {
      op.pegada = "caderneta";
      const lapis = o.getObjectByName("Lápis sextavado");
      if (lapis) separar(o, [lapis], lapis.name, "madeira", lapis.position.toArray(), "haste", true);
    } else if (o.name === "Açucareiro de louça com colher") {
      separar(o, ["Tampa esmaltada", "Puxador da tampa"].map(n => o.getObjectByName(n)),
        "Tampa do açucareiro", "ceramica", [0, .083, 0], "tampa");
    } else if (o.name === "Porta-guardanapos de balcão") {
      const papel = o.children.filter(p => p.name === "Guardanapo dobrado").at(-1);
      separar(o, [papel], "Guardanapo avulso", "papel", [0, .062, .036], "folha");
    } else if (o.parent?.name === "Bandeja e croissant" && op.material === "madeira" && !o.name) {
      o.name = "Bandeja de madeira";
      op.pegada = "bandeja";
      const pao = o.children.filter(p => p.position.y === .073);
      const talher = o.children.find(p => p.position.x === .12 && p.position.y === .048);
      if (pao.length === 5) separar(o, pao, "Croissant servido", "pao", [-.05, .073, 0], "pao");
      if (talher) separar(o, [talher], "Talher da bandeja", "madeira", talher.position.toArray(), "haste");
    } else if (!o.name && op.material === "ceramica") {
      const p = o.getWorldPosition(new T.Vector3());
      if (Math.abs(p.x - 4.43) < .01 && Math.abs(p.z + 3.08) < .01) {
        o.name = "Prato do balcão";
        op.pegada = "prato";
      } else if (o.children.some(m => m.geometry?.type === "TorusGeometry")) {
        o.name = p.z < 0 ? "Xícara da máquina" : "Xícara da prateleira";
        op.pegada = "louca";
      }
    }
    if (["Prato do balcão", "Xícara da máquina", "Xícara da prateleira", "Croissant da vitrine", "Celular virado para baixo",
      "Livro encadernado", "Caderno de bolso e lápis", "Bandeja de madeira", "Açucareiro de louça com colher",
      "Xícara de cerâmica e pires", "Porta-guardanapos de balcão"].includes(o.name)) {
      op.alcanceDePuxada ??= 1.3;
    }
  }
  return originais.concat(novos);
}

export function vincularApoios(apoios) {
  for (const a of apoios) {
    if (a.c) continue;
    const b = a.base.userData.corpoFisica, c = a.item.userData.corpoFisica;
    if (!b || !c) continue;
    a.c = c;
    a.b = b;
    a.p = c.casa.p.clone().sub(b.casa.p).applyQuaternion(b.casa.q.clone().invert());
    a.q = b.casa.q.clone().invert().multiply(c.casa.q);
    c.noSuporte = true;
    if (c.opts.pegada === "folha") {
      c.h = .002;
      c.inclinacao.setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2);
    }
  }
}

const lugar = new T.Vector3();
export function seguirApoios(apoios) {
  for (const { b, c, p, q } of apoios) {
    if (!c || c.dono || c.quebrado) continue;
    // O fundo do suporte deve estar para baixo. Ao virar a bandeja, a
    // comida e o talher perdem o apoio e continuam sob ação da gravidade.
    const vertical = 1 - 2 * (b.q.x * b.q.x + b.q.z * b.q.z);
    if (b.quebrado || vertical < 0) {
      if (!c.noSuporte) continue;
      c.noSuporte = false;
      c.dormindo = false;
      c.v.copy(b.v);
      continue;
    }
    if (!c.noSuporte) {
      // Encaixe curto ao devolver ao próprio suporte, inclusive se a
      // outra mão o transportou. Não atrair arremessos nem peças em repouso.
      if (c.dormindo || vertical < .85 || c.v.y > .12 || c.v.lengthSq() > 2.25) continue;
      lugar.copy(p).applyQuaternion(b.q).add(b.obj.position);
      if (c.obj.position.distanceToSquared(lugar) > .035 ** 2) continue;
      c.noSuporte = true;
      c.dormindo = true;
      c.v.set(0, 0, 0);
      c.w.set(0, 0, 0);
    }
    c.q.copy(b.q).multiply(q);
    c.obj.position.copy(p).applyQuaternion(b.q).add(b.obj.position);
    c.centro.copy(c.centroLocal).applyQuaternion(c.q).add(c.obj.position);
  }
}
