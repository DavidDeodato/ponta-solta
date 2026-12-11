// Pegadas do caderno e da lupa, montadas no laboratório das mãos (prototipos/maos, objetos
// "caderno" e "lupa"). Cole aqui o JSON do lab ("Copiar JSON"). No mesmo navegador do lab,
// o que estiver salvo lá (localStorage) tem prioridade, para ajustar e testar na hora.
import { pegadaPor } from "../maos/objetos.js";

const PADRAO = {
  caderno: {
    formas: [{ tipo: "caixa", centro: [0, 0, 0], meio: [.085, .11, .006], arredondado: .002 }],
    pegadas: { lendo: pegadaPor([0, 0, 1], [0, 1, 0], [0, -.06, -.018], { base: "chapa", fechar: "punho" }) },
    usar: "lendo",
  },
  lupa: {
    formas: [{ tipo: "cilindro", centro: [0, -.125, 0], raio: .013, meiaAltura: .055, eixo: "y" }],
    pegadas: { punho: pegadaPor([0, 0, 1], [1, 0, 0], [0, -.13, -.0175], { base: "cilindro", fechar: "punho" }) },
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
