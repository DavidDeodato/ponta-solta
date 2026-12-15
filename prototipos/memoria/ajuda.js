// Uma consulta pertence à tentativa atual. Reabrir a página ou restaurar o
// cenário não cobra de novo. A leitura automática nunca chama pedir().
export function criarAjuda(canvas) {
  let pedidos=0, chave="", nivel=0, aberta=false;
  const avaliacao=()=>pedidos===0?"Independente":pedidos<=2?"Apoio pontual":"Apoio frequente";
  function registrar(){
    canvas.dataset.pedidosAjuda=String(pedidos);
    canvas.dataset.autonomia=avaliacao();
  }
  registrar();
  function consultar(par){
    const id=par?.join("|")||"";
    if(id!==chave){chave=id;nivel=0;aberta=false;}
    return {
      texto:aberta?par[nivel-1]:"",
      acao:!par?"":nivel===0?"Pedir ajuda":!aberta?"Reler ajuda":nivel===1?"Mais uma dica":"Ver notas",
      resumo:pedidos+" "+(pedidos===1?"pedido":"pedidos")+" · "+avaliacao(),
    };
  }
  function pedir(par){
    if(!par)return;
    consultar(par);
    if(nivel&&!aberta){aberta=true;return;}
    if(nivel===2){aberta=false;return;}
    nivel++;pedidos++;aberta=true;registrar();
  }
  return {consultar,pedir,recolher(){aberta=false;}};
}

// A fase e os fatos anotados determinam a pergunta. O jogador ainda precisa
// manipular os objetos, observar as cenas e escolher por conta própria.
export function orientacao(etapa,d,painel,notas){
  if(etapa==="galeria"){
    switch(d.galeria){
      case "destravado":return ["De onde veio o estalo?","Aproxime-se do armário indicado no recibo e use o puxador."];
      case "abrindo":case "envelope":return ["O que ficou dentro do armário?","Pegue o envelope na prateleira."];
      case "leitura":return ["Que detalhe diferencia as vias?","Leia o documento até o fim e confirme a leitura."];
      case "concluida":return null;
    }
    if(d.enigma==="ajuste")return ["Qual som se repete nas duas fitas?","Gire o disco aos poucos até ouvir uma só sequência de batidas."];
    return ["Em que ordem você ouve as duas vozes?","Reproduza as fitas juntas. Compare o sinal de envio com o chamado."];
  }
  const fase=painel?.etapa;
  if(etapa==="corredor"){
    switch(fase){
      case "chamar":{
        if(notas.some(n=>n.startsWith("A luz no cinto")))return ["Você testou os dois canais?","Chame o canal que falta e aguarde a resposta."];
        return ["O que muda no reflexo quando o rádio toca?","Teste os dois canais. Toque na luz do cinto quando ela responder."];
      }
      case "escolher":return ["Qual chamada teve resposta?","Toque no vidro para repetir. Compare os bipes com o caderno."];
      case "placa":return ["Onde seria possível esconder um papel?","Procure parafusos frouxos na sinalização e levante a borda."];
      case "encaixar":return ["Já há espaço para a via?","Encaixe o papel na abertura que você criou."];
      case "sair":return ["Para onde segue o corredor?","Use a porta para continuar."];
      default:return ["O que o vidro embaçado esconde?","Chegue perto e toque no vidro para limpar o reflexo."];
    }
  }
  if(etapa==="escada"){
    if(fase==="hipotese")return ["Quando cada pessoa apareceu?","Reveja quem tocou no celular e quem chegou depois da queda."];
    if(fase==="prova")return ["O que você fez com a via no corredor?","Volte à página do corredor e confira o último esconderijo."];
    if(fase==="filme")return ["O que muda quando a luz se apaga?","Observe o celular e os crachás. Deixe a fita chegar ao fim."];
    if(fase && fase!=="luz")return null;
    return ["Você viu os dois lados do apagão?",painel?.vistos===1?"Veja o que ocorreu ao reacender a luz.":painel?.vistos===2?"Veja o trecho anterior ao apagão.":"Use as duas teclas e veja cada trecho até o fim."];
  }
  return null;
}
