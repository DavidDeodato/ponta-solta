import {grupo,meiaVolta} from "./oficina.js";

const azul="#315663", borda="#193041", sombra="#152132", brilho="#779a9b";
const cobre="#9f5d38", latao="#e6a35f", creme="#ffe3a5";
const centro=1.35, altura=1.25, frente=-1.35, pivo=.261;
const cores=["#487f88","#558f99","#68a0a4","#47737f","#4c9693","#5691a2","#416678","#416d7c","#547d94"];

function folha(lote,graficos,x,y,z,i) {
  const {bloco:b,tubo:c}=lote;
  const cor=cores[i-8];
  b(borda,x,y,z-.025,.524,.582,.044);
  b(cor,x,y,z-.017,.515,.575,.034);
  b(brilho,x,y+.284,z+.0004,.507,.004,.002);
  b(azul,x,y-.28,z+.0005,.508,.008,.002);
  graficos.rotulo("esmalte",x,y,z+.00055,.515,.575,0,0,0,cor);
  b("#2a4655",x+.022,y+.131,z+.003,.208,.128,.006);
  b(i===12?cobre:"#718381",x+.022,y+.137,z+.007,.204,.122,.008);
  graficos.rotulo(i,x+.022,y+.137,z+.012,.193,.113);
  // Canaletas estampadas, dobradiça e miolo de latão com fenda.
  for(const dy of [-.196,-.17,-.144]){
    b(borda,x,y+dy,z+.001,.219,.013,.003);
    b("#6b9292",x,y+dy+.008,z+.005,.224,.012,.007,-.32);
  }
  for(const dy of [-.20,.2]){
    c("#729192",x+pivo,y+dy,z+.004,.011,.082,8);
    c(borda,x+pivo,y+dy+.018,z+.004,.012,.005,8);
  }
  c(sombra,x-.182,y-.01,z+.006,.043,.015,10,meiaVolta);
  c(latao,x-.182,y-.01,z+.016,.035,.017,10,meiaVolta);
  c(cobre,x-.182,y-.01,z+.025,.025,.005,10,meiaVolta);
  c("#f5bd71",x-.182,y-.01,z+.029,.021,.006,10,meiaVolta);
  b(sombra,x-.182,y-.01,z+.033,.005,.027,.003,0,0,.09);
  for(const dy of [-.056,.036])b(borda,x-.106,y+dy,z+.029,.023,.018,.058);
  c(i===12?latao:"#bbc1b4",x-.106,y-.01,z+.052,.012,.116,8);
  if(i===12){
    b("#335669",x,y,z-.048,.49,.558,.005);
    for(const dy of [-.196,-.17,-.144])b(sombra,x,y+dy,z-.051,.216,.013,.006);
    for(const dx of [-.232,.232])b(borda,x+dx,y,z-.054,.018,.551,.012);
    c(borda,x-.182,y-.01,z-.062,.037,.027,10,meiaVolta);
    b("#65818a",x-.196,y-.01,z-.079,.108,.029,.009);
    c(latao,x-.182,y-.01,z-.086,.015,.011,8,meiaVolta);
  }
}

function pasta(raiz,oficina,etiquetas){
  const envelope=grupo(raiz,"Envelope lacrado",centro,1.083,-1.524);
  envelope.rotation.x=-.24;
  const papel=oficina.lote(envelope,"Papel kraft, cordão e fecho",oficina.liso);
  const impresso=etiquetas(oficina,envelope);
  const {bloco:b,tubo:c,haste:h}=papel;
  b("#cf8142",0,0,0,.371,.238,.021);
  b("#f5b35d",0,0,.006,.37,.235,.015);
  impresso.rotulo("envelope",0,0,.014,.37,.236);
  for(const y of [.021,-.052]){
    c("#9e422c",0,y,.016,.018,.004,14,meiaVolta);
    c("#c64930",0,y,.019,.016,.003,14,meiaVolta);
    c(latao,0,y,.022,.005,.003,10,meiaVolta);
  }
  for(const sinal of [-1,1])h("#ffeaad",[-.009*sinal,.02,.021],[.009*sinal,-.051,.022],.0016,5);
  h("#ffeaad",[-.008,-.05,.022],[-.037,-.082,.019],.0015,5);
  papel.fechar();impresso.fechar();
  return envelope;
}

export function criarArmarios(raiz,oficina,etiquetas,lote,impresso,luz) {
  const {bloco:b,tubo:c}=lote;
  const banco=grupo(raiz,"Armário 12 · abertura");
  const porta12=grupo(banco,"Porta 12 · dobradiça direita",centro+pivo,altura,frente);
  const esmalte=oficina.lote(porta12,"Esmalte da porta 12");
  const numero=etiquetas(oficina,porta12);
  folha(esmalte,numero,-pivo,0,0,12);
  esmalte.fechar();numero.fechar();
  const envelope=pasta(banco,oficina,etiquetas);
  // Estrutura vazada. A superfície frontal do móvel termina atrás das folhas.
  b(sombra,centro,1.25,-1.982,1.718,1.924,.044);
  b("#364851",centro,1.25,-1.955,.528,.594,.018);
  // O mesmo número fica visível no fundo do compartimento no corredor.
  b("#202f37",centro,1.345,-1.94,.19,.11,.012);
  impresso.rotulo(12,centro,1.345,-1.931,.176,.098,0,0,0,"#b2acc0");
  b("#212433",centro,.14,-1.688,1.62,.28,.54);
  b("#363444",centro,.158,-1.386,1.66,.14,.07);
  b("#ab6b40",centro,.205,-1.341,1.657,.024,.026);
  for(let i=0;i<=3;i++){
    const x=centro+(i-1.5)*.56, y=altura+(i-1.5)*.62;
    b(borda,x,altura,-1.665,.032,1.882,.622);
    b("#57737c",x,altura,-1.366,.016,1.88,.025);
    b(borda,centro,y,-1.665,1.712,.032,.622);
    b("#8fa0a0",centro,y+.005,-1.366,1.706,.01,.025);
  }
  for(const x of [centro-.86,centro+.86]){
    b("#3b616c",x,altura,-1.653,.035,1.908,.66);
    b("#668689",x,altura,-1.33,.041,1.91,.029);
  }
  b("#d7a16e",centro,.961,-1.661,.52,.012,.583);
  b("#835c46",centro,.966,-1.55,.387,.004,.126);
  b("#704536",centro,.981,-1.604,.32,.035,.039);
  for(const x of [1.143,1.557])c("#938378",x,1.1,-1.938,.012,.01,8,meiaVolta);
  for(let i=0;i<9;i++){
    if(i===4)continue;
    folha(lote,impresso,centro+(i%3-1)*.56,altura+(1-Math.floor(i/3))*.62,frente,i+8);
  }
  b(borda,centro,2.235,-1.651,1.789,.092,.75);
  b("#bf8855",centro,2.246,-1.273,1.778,.012,.016);
  b("#4a6979",centro,2.399,-1.68,1.744,.273,.609);
  impresso.rotulo("volumes",centro,2.396,-1.366,1.71,.26);
  b(borda,centro,2.558,-1.675,1.808,.054,.702);
  b("#63818a",centro,2.583,-1.666,1.819,.017,.71);
  luz.bloco(creme,centro,2.181,-1.308,1.63,.014,.022);
  luz.bloco("#ffcc7a",centro,1.534,-1.475,.464,.02,.016);
  return {porta12,envelope};
}
