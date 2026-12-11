// Pegadas do caderno e da lupa, montadas no laboratório das mãos (prototipos/maos, objetos
// "caderno" e "lupa"). Cole aqui o JSON do lab ("Copiar JSON"). No mesmo navegador do lab,
// o que estiver salvo lá (localStorage) tem prioridade, para ajustar e testar na hora.


const PADRAO = {
  caderno: {
    formas: [{ tipo: "caixa", centro: [0, 0, 0], meio: [.085, .11, .006], arredondado: .002 }],
    // ajustada no lab em 11/12
    pegadas: { lendo: {"pos":[-0.0002,-0.1149,-0.0488],"rot":[0,-0.7071,0.7071,0],"base":"chapa","fechar":"punho","esquerda":{"pos":[-0.0032,-0.1178,-0.0555],"rot":[0,-0.7071,0.7071,0]}} },
    usar: "lendo",
  },
  lupa: {
    formas: [{ tipo: "cilindro", centro: [0, -.125, 0], raio: .013, meiaAltura: .055, eixo: "y" }],
    // ajustada no lab em 11/12 (dedos fixos; vidro virado para frente)
    pegadas: { punho: {"pos":[-0.0437,-0.135,-0.072],"rot":[-0.7374,0.6686,0.0873,-0.0372],"base":"cilindro","fechar":"punho","pose":{"thumb":{"f":[0.3,0.412,-0.242],"a":-0.05,"g":0.6},"index-finger":{"f":[1.077,1.149,0.618],"a":0,"g":0},"middle-finger":{"f":[1.26015625,1.353106689453125,0.699615478515625],"a":0,"g":0},"ring-finger":{"f":[0.97041015625,1.4113189697265625,0.7298858642578125],"a":0,"g":0},"pinky-finger":{"f":[-0.35,1.521,0.681],"a":-0.245,"g":0}},"esquerda":{"pos":[-0.0437,-0.135,0.072],"rot":[0.0873,0.0372,-0.7374,-0.6686],"pose":{"thumb":{"f":[0.3,0.412,-0.242],"a":-0.05,"g":0.6},"index-finger":{"f":[1.077,1.149,0.618],"a":0,"g":0},"middle-finger":{"f":[1.26015625,1.353106689453125,0.699615478515625],"a":0,"g":0},"ring-finger":{"f":[0.97041015625,1.4113189697265625,0.7298858642578125],"a":0,"g":0},"pinky-finger":{"f":[-0.35,1.317,0.705],"a":0.265,"g":0}}}} },
    usar: "punho",
  },
};

function doLab(nome) {
  try { return JSON.parse(localStorage.getItem("pontaSolta.maos.pegadas." + nome) || "null"); } catch { return null; }
}

export const PEGADAS = {};
for (const [nome, d] of Object.entries(PADRAO)) {
  const lab = doLab(nome);
  PEGADAS[nome] = (lab && lab[d.usar]) || d.pegadas[d.usar];
}

export function prepararObjetoLab(obj, nome) {
  obj.userData.formas = PADRAO[nome].formas;
  return obj;
}
