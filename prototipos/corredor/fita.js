import * as T from "../../demo/assets/three.module.min.js";

// Um trecho da lembrança e o relógio das ações são independentes. Voltar a fita
// nunca abre o vidro, experimenta um canal, identifica o homem nem abre a saída.
export function criarFita({redesenhar,examinar,terminou,ajustarSom}){
  const duracao=8,notas=new Set();
  let tempo=0,tocando=true,revisao=false;
  const limitar=t=>T.MathUtils.clamp(Number.isFinite(t)?t:0,0,duracao);
  const memoria={
    estado(){
      return {tempo,duracao,tocando:tocando&&!terminou(),notas:[...notas],titulo:"Passos no corredor"};
    },
    buscar(segundos){
      if(terminou())return;
      revisao=true;tocando=false;tempo=limitar(segundos);
      ajustarSom(false,tempo);
      redesenhar();
    },
    reproduzir(iniciar){
      if(terminou())return;
      if(revisao&&tocando===!!iniciar)return;
      revisao=true;tocando=!!iniciar;
      if(tocando&&tempo>=duracao)tempo=0;
      ajustarSom(tocando,tempo);
      redesenhar();
    },
    examinar(ray){return terminou()||!ray?.ray?"":examinar(ray);}
  };
  return {
    memoria,
    get revisao(){return revisao;},
    get tempo(){return tempo;},
    anotar(pista){notas.add(pista);},
    acao(instante=tempo){
      revisao=false;tempo=limitar(instante);tocando=tempo<duracao;
    },
    avancar(dt){
      const anterior=tempo;
      if(tocando)tempo=limitar(tempo+dt);
      if(tempo>=duracao)tocando=false;
      return revisao&&anterior<3&&tempo>=3;
    }
  };
}
