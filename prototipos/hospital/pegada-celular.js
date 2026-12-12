import * as T from "../../demo/assets/three.module.min.js";
import { pegadaDoLado } from "../maos/pegada.js";

// Pulso no espaço do objeto e pose dos dedos, exportados pelo editor.
const punho = {
  pos: [.0692, .0245, .0075], rot: [0, .7071, 0, .7071],
  base: "cilindro", fechar: "punho",
  pose: {
    thumb:           { f: [-.06, .4, .379],      a: .153,  g: .348 },
    "index-finger":  { f: [1.19, 1.41, .729],    a: 0,     g: 0 },
    "middle-finger": { f: [1.289, 1.45, .771],   a: .09,   g: 0 },
    "ring-finger":   { f: [1.092, 1.45, .444],   a: -.003, g: 0 },
    "pinky-finger":  { f: [.729, 1.178, -.15],   a: .09,   g: 0 }
  }
};

export function encaixeDoCelular(lado) {
  const def = pegadaDoLado(punho, lado);
  // A tela aponta para +Y no editor e para +Z na carcaça do hospital.
  const editorParaCelular = new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0), Math.PI/2);
  const pulsoNoCelular = new T.Vector3(...def.pos).applyQuaternion(editorParaCelular);
  // Apoio junto ao canto inferior: polegar no vidro, indicador e médio nas costas.
  // A montagem é espelhada na largura da carcaça. A edição individual dos dedos é preservada.
  const sinal = lado === "left" ? -1 : 1;
  const apoio = new T.Quaternion(-.502335,-.314483*sinal,-.391908*sinal,.703682).normalize();
  pulsoNoCelular.applyQuaternion(apoio).add(new T.Vector3(.03675*sinal,-.06260,-.01302));
  const celularNoPulso = apoio.multiply(editorParaCelular).multiply(new T.Quaternion(...def.rot).normalize()).invert();
  return { pulsoNoCelular, celularNoPulso, pose: def.pose };
}
