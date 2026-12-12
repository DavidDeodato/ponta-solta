import * as T from "../../demo/assets/three.module.min.js";
import {grupo, oficina} from "./arte/oficina.js";
import {letreiros} from "./arte/letreiros.js";
import {criarEstacao} from "./arte/estacao.js";
import {criarQuiosque} from "./arte/quiosque.js";
import {criarArmarios} from "./arte/armarios.js";
import {criarPrensa} from "./arte/prensa.js";
import {piso, vitrines, luzDifusa} from "./arte/chuva.js";

// Espaço em metros. O quiosque, a porta e o envelope não dependem de áudio,
// câmera ou renderizador. O relógio e a propriedade da pista ficam com a cena.
export function criarAmbiente(scene){
  const raiz=grupo(scene,"Galeria da Estação");
  const construtor=oficina();
  const etiquetas=letreiros();
  const lote=construtor.lote(raiz,"Marcenaria e estrutura da estação");
  const luz=construtor.lote(raiz,"Difusores e lâmpadas",construtor.liso);
  const impressos=etiquetas(construtor,raiz);
  piso(raiz);
  const chuva=vitrines(raiz,construtor);
  criarEstacao(lote,impressos,luz);
  criarQuiosque(lote,impressos,luz);
  const {porta12,envelope}=criarArmarios(raiz,construtor,etiquetas,lote,impressos,luz);
  lote.fechar();luz.fechar();impressos.fechar();
  luzDifusa(raiz,construtor);

  const {prensa, atualizar:bater}=criarPrensa();
  // Montagem canhota. O cabo percorre o lado livre do quiosque, fora do
  // gabinete do sincronizador, sem deslocar nem o batente nem a matriz.
  prensa.scale.x=-1;
  prensa.position.set(-1.05,.94,-.37);
  raiz.add(prensa);
  const quente=new T.DirectionalLight("#ffdfba",1.8);
  quente.position.set(-2,4,2);
  const janela=new T.DirectionalLight("#a5caff",.72);
  janela.position.set(4,2,-1);
  raiz.add(new T.HemisphereLight("#fff1da","#736053",1.65),quente,janela);
  const curso=T.MathUtils.degToRad(105);
  function atualizar(t=0,golpe=0,abertura=0){
    chuva(t);
    bater(golpe);
    porta12.rotation.y=curso*T.MathUtils.clamp(abertura,0,1);
  }
  atualizar();
  raiz.updateMatrixWorld(true);
  return {prensa,porta12,envelope,atualizar};
}
