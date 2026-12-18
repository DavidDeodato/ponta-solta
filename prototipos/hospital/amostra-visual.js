import { agora as instante } from "./relogio.js";
import * as T from "../../demo/assets/three.module.min.js";

// Um cartucho de demonstração contém as duas leituras do mesmo chamado.
export const amostraDoCorredor = { montagem: "direita", preservado: "esquerda" };

export function criarAmostraVisual() {
  const grupo=new T.Group();
  grupo.position.set(-7.35,1.46,-5.355);
  const tela=document.createElement("canvas");
  tela.width=960;tela.height=336;
  const ctx=tela.getContext("2d");
  const mapa=new T.CanvasTexture(tela);mapa.colorSpace=T.SRGBColorSpace;
  const largura=.82,altura=.287,gravacaoX=488,janelaY=62;
  const eixosDasPortas={esquerda:118,direita:328};
  const quadro=new T.Mesh(new T.PlaneGeometry(largura,altura),new T.MeshBasicMaterial({map:mapa}));
  quadro.name="Tela da amostra";
  grupo.add(quadro);
  const capa=new T.Group();capa.userData.action="comparar";
  capa.position.set(((gravacaoX+224)/960-.5)*largura,(.5-(janelaY+101)/336)*altura,.009);
  const abrir=new T.Mesh(new T.BoxGeometry(448/960*largura,202/336*altura,.006),
    new T.MeshBasicMaterial({visible:false}));
  capa.add(abrir);grupo.add(capa);capa.visible=false;
  function alvosDasPortas(origem,prefixo){
    return Object.entries(eixosDasPortas).map(([lado,eixo])=>{
    const tecla=new T.Group();tecla.userData.action=prefixo+lado;
    tecla.position.set(((origem+eixo)/960-.5)*largura,(.5-(janelaY+110)/336)*altura,.004);
    const alvo=new T.Mesh(new T.BoxGeometry(120/960*largura,134/336*altura,.006),
      new T.MeshBasicMaterial({visible:false}));
    // O vidro registra o início do toque mesmo enquanto a imagem carrega.
    // Isso impede que um dedo já apoiado responda sozinho quando a luz acender.
    tecla.add(alvo);grupo.add(tecla);
    return alvo;
    });
  }
  const lembradas=alvosDasPortas(24,"lembranca-"), preservadas=alvosDasPortas(gravacaoX,"");
  const linhas=[80,136,192];
  const itens=linhas.map((y,i)=>{
    const linha=new T.Group();linha.userData.action="fragmento-"+(i+1);
    linha.position.set(0,(.5-(y+24)/336)*altura,.008);
    const alvo=new T.Mesh(new T.BoxGeometry(.77,46/336*altura,.008),new T.MeshBasicMaterial({visible:false}));
    linha.add(alvo);grupo.add(linha);linha.visible=false;return alvo;
  });
  const alvos=[...lembradas,...preservadas,...itens];
  let modo="mensagem",titulo="",detalhe="",desde=0,ultimoQuadro=-1;
  function texto(msg,x,y,tam,cor,align="left"){
    ctx.fillStyle=cor;ctx.font="650 "+tam+"px system-ui";ctx.textAlign=align;
    ctx.textBaseline="middle";ctx.fillText(msg,x,y);
  }
  function ret(x,y,w,h,cor){
    ctx.fillStyle=cor;ctx.fillRect(x,y,w,h);
  }
  const instrucao={
    aproximar:["Leve a amostra","até o leitor.","Leve a seta até a fenda."],
    etiqueta:["Vire a etiqueta","para cima.","Vire a etiqueta para cima."],
    seta:["Aponte a seta","para a fenda.","Gire a seta para a fenda."],
    inserir:["Aproxime","da fenda.","Avance até ver o verde."],
    recuar:["Recue um pouco","a mão.","Recue até ver o verde."],
    lendo:["Cartucho","encaixado.","Lendo o cartucho…"],
    soltar:["Alinhado.","Pode soltar.","Solte o botão lateral."]
  };
  function visorDeEncaixe(sinal){
    const [linha1,linha2,legenda]=instrucao[sinal];
    const cor=corDoLeitor(sinal);
    texto("LEITOR DE AMOSTRAS",30,44,24,cor);
    texto(linha1,28,117,49,"#fff1d9");texto(linha2,28,175,49,"#fff1d9");
    ret(28,236,895,2,"#625467");texto(legenda,480,281,33,"#f2dfcf","center");
    // Vista de cima. A linha cobre marca a mesma ponta do cartucho físico.
    ret(570,43,332,94,"#66546b");ret(591,71,290,66,"#362d40");
    for(const x of [591,860])ret(x,83,21,54,cor);
    const y=(sinal==="soltar"||sinal==="lendo")?89:145;
    ret(655,y,157,70,"#e8d1bd");
    ret(655,y,157,8,"#cd9976");
    ctx.strokeStyle="#4a3d53";ctx.lineWidth=5;
    ctx.beginPath();ctx.moveTo(733,y+55);ctx.lineTo(733,y+21);
    ctx.lineTo(718,y+36);ctx.moveTo(733,y+21);ctx.lineTo(748,y+36);ctx.stroke();
    if((sinal==="soltar"||sinal==="lendo")){
      ctx.strokeStyle=cor;ctx.lineWidth=7;
      ctx.beginPath();ctx.moveTo(827,178);ctx.lineTo(842,192);ctx.lineTo(875,159);ctx.stroke();
    }
  }
  function corDoLeitor(sinal){
    return (sinal==="soltar"||sinal==="lendo")?"#89ffca":sinal==="seta"||sinal==="etiqueta"||sinal==="recuar"?"#ff9c81":"#ffdc91";
  }
  function visorInicial(){
    texto("CIRCUITO DA ALA · POSTO 01",30,48,24,"#edc19b");
    texto("Último chamado",28,108,49,"#fff1cf");
    texto("no corredor",28,165,49,"#fff1cf");
    ret(30,235,377,3,"#775e72");
    texto(detalhe,30,279,33,"#fff1cf");
    // Duas metades de um corredor genérico. A amostra só é revelada pelo cartucho.
    const poligono=(pontos,cor,linha=false)=>{
      ctx.beginPath();ctx.moveTo(...pontos[0]);
      for(const p of pontos.slice(1))ctx.lineTo(...p);
      ctx.closePath();
      if(linha){ctx.strokeStyle=cor;ctx.lineWidth=4;ctx.stroke()}
      else{ctx.fillStyle=cor;ctx.fill()}
    };
    ret(455,28,480,280,"#302a3b");
    ctx.save();ctx.beginPath();ctx.rect(455,28,480,280);ctx.clip();
    poligono([[460,39],[659,97],[659,224],[460,296]],"#527773");
    poligono([[460,296],[659,224],[746,224],[925,291]],"#475761");
    ret(659,97,88,129,"#6a8b82");
    ret(681,127,47,97,"#283e42");
    ret(663,103,79,6,"#abdfcc");
    poligono([[488,87],[536,100],[536,221],[488,240]],"#334c50");
    poligono([[555,107],[600,117],[600,204],[555,218]],"#334c50");
    // As lacunas conservam a silhueta, com o preenchimento deslocado em faixas.
    for(const [y,h,dx] of [[44,43,8],[96,48,0],[153,39,18],[203,35,5],[252,42,12]]){
      ctx.save();ctx.beginPath();ctx.rect(702,y,233,h);ctx.clip();ctx.translate(dx,0);
      poligono([[741,97],[918,40],[918,295],[741,224]],"#d79d89",true);
      poligono([[789,115],[846,96],[846,232],[789,213]],"#b78079",true);
      poligono([[683,127],[729,127],[729,224],[683,224]],"#e2bba4",true);
      ctx.restore();
    }
    ctx.restore();
  }
  function corredor(x,tipo,progresso){
    const preservado=tipo==="preservado",acento=preservado?"#a7e2cd":"#edc19b";
    ctx.save();ctx.translate(x,janelaY);
    ret(0,0,448,202,"#3b3246");
    ret(0,0,448,36,"#302a37");ret(0,0,6,36,acento);
    texto(preservado?"GRAVAÇÃO PRESERVADA":"MONTAGEM DA CENTRAL",18,18,24,acento);
    ret(0,36,448,134,"#776679");
    ret(0,117,448,53,"#675569");
    ret(0,143,448,4,"#ac8790");
    ret(0,170,448,32,"#514658");
    for(const [lado,eixo] of Object.entries(eixosDasPortas)){
      const acesa=amostraDoCorredor[tipo]===lado&&progresso>=.38;
      ret(eixo-48,70,96,100,"#615263");ret(eixo-42,75,84,95,"#a18289");
      ret(eixo-39,154,78,12,"#887c84");
      ret(eixo-29,85,32,36,"#403946");ret(eixo-25,89,24,28,"#97a7b5");
      ret(eixo+19,133,16,4,"#d8c0ab");ret(eixo-25,50,50,15,"#463a4b");
      ret(eixo-21,53,42,9,acesa?"#fff1be":"#927f82");
      if(acesa){
        const halo=ctx.createRadialGradient(eixo,58,8,eixo,58,66);
        halo.addColorStop(0,"#ffd471a8");halo.addColorStop(1,"#ffd47100");
        ctx.fillStyle=halo;ctx.fillRect(eixo-68,36,136,90);
        ret(eixo-20,54,40,6,"#fff9d4");
      }
      if((preservado&&modo==="comparar"&&progresso>=.58)||(!preservado&&modo==="montagem")){
        ctx.strokeStyle="#c1e8d8";ctx.lineWidth=3;
        ctx.strokeRect(eixo-59,42,118,134);
      }
    }
    ret(16,192,416,4,"#736175");ret(16,192,416*progresso,4,acento);
    ctx.restore();
  }
  const registros=[
    ["01","Salão · pedaço de letreiro","Café da Estação","LOCAL PROVÁVEL"],
    ["02","Som de metal","Ruído metálico","LOCAL DESCONHECIDO"],
    ["03","Clarão entre sombras","Mudança de luz","LOCAL DESCONHECIDO"]
  ];
  function visorPessoal(progresso){
    const pronto=modo==="fragmentos",selecionado=Number(titulo);
    texto(pronto?"Fragmentos de Téo":"Agrupando os trechos…",24,35,36,"#fff1d9");
    texto(pronto?"3 GRUPOS":"VARREDURA",932,38,21,"#a8d8c3","right");
    ret(24,62,912,3,"#514456");ret(24,62,912*progresso,3,"#abe4c6");
    registros.forEach(([numero,sinal,nome,status],i)=>{
      const y=linhas[i],visivel=pronto||progresso>(i+1)*.25;
      const selecionada=pronto&&selecionado===i+1;
      ret(24,y,912,49,selecionada?"#384c48":"#332c40");
      ret(24,y,5,49,i===0&&visivel?"#98d9bc":"#786879");
      texto(numero,43,y+24,26,"#cab7ad");
      texto(visivel?(pronto?nome:sinal):"· · ·",109,y+23,30,i===0?"#d3f1dc":"#eddcd9");
      if(visivel)texto(pronto?status:"SINAL ISOLADO",910,y+24,20,pronto&&i===0?"#b6e6c8":"#d8b5a8","right");
    });
    const legenda=selecionado===2?"Ruído metálico. Falta uma pista do local.":
      selecionado===3?"Só restou a mudança de luz. Endereço desconhecido.":
      "Mensagem: “perto da estação”  ·  No salão: “CAF… DA ESTAÇÃO”";
    texto(pronto?legenda:"Separando som, luz e contornos de cada ambiente.",27,273,25,"#ddcbd3");
    // O rodapé acompanha a peça sem tirar os registros consultáveis da tela.
    const ajuda=instrucao[detalhe];
    const acao=detalhe==="soltar"?"Solte o botão lateral para entrar.":
      ajuda?ajuda[2]:detalhe==="emitindo"?"O cartucho verde vai sair na bandeja.":
      "Pegue o cartucho verde na bandeja e encaixe no leitor.";
    texto(pronto?acao:"Aguarde junto à bancada.",ajuda?480:27,311,ajuda?29:25,ajuda?corDoLeitor(detalhe):"#b6e6c8",ajuda?"center":"left");
  }
  function pintar(progresso){
    ret(0,0,960,336,"#221b30");
    if(modo==="recado"){
      texto("Téo  →  irmã",28,40,37,"#fff1d9");
      texto("Texto anterior: “parei num café aqui perto da estação”",30,94,28,"#a7ddc4");
      ret(28,127,900,2,"#625467");
      texto("“Mano, acho que o cara do café",30,178,40,"#fff1d9");
      texto("veio atrás de mim. Depois eu te ligo.”",30,231,40,"#fff1d9");
      texto("Última mensagem guardada no celular.",30,300,25,"#d4c2ce");
    }else if(modo==="fragmentos"||modo==="varredura")visorPessoal(modo==="fragmentos"?1:progresso);
    else if(modo==="preparar")visorInicial();
    else if(modo==="encaixe")visorDeEncaixe(titulo);
    else if(modo==="mensagem"){
      texto(titulo,480,136,52,"#fff1cf","center");
      texto(detalhe,480,202,34,"#dbc5ca","center");
    }else{
      texto(titulo,24,31,38,"#fff1cf");
      corredor(24,"montagem",progresso);
      if(modo==="montagem"){
        ret(488,62,448,202,"#31283b");
        texto("Trecho preservado",712,144,34,"#dfced9","center");
        texto("Toque para comparar",712,192,26,"#c6b8c5","center");
      }else corredor(gravacaoX,"preservado",progresso);
      texto(detalhe,480,303,32,"#fff0d8","center");
    }
    mapa.needsUpdate=true;
  }
  function programar(novo,t,d){
    modo=novo;titulo=t;detalhe=d||"";desde=instante();ultimoQuadro=-1;
    capa.visible=modo==="montagem";
    for(const alvo of lembradas)alvo.parent.visible=modo==="montagem";
    for(const alvo of preservadas)alvo.parent.visible=modo==="comparar";
    for(const alvo of itens)alvo.parent.visible=modo==="fragmentos";
  }
  function atualizar(tempo){
    const gravacao=modo==="montagem"||modo==="comparar"||modo==="resultado";
    const frame=gravacao||modo==="varredura"?Math.min(24,Math.floor(Math.max(0,tempo-desde)/(gravacao?64:160))):0;
    if(frame===ultimoQuadro)return false;
    // O mesmo chamado marca o instante nas duas versões da gravação.
    const acendeu=gravacao && ultimoQuadro/24<.38 && frame/24>=.38;
    ultimoQuadro=frame;pintar(frame/24);
    return acendeu;
  }
  return {grupo,abrir,alvos,programar,atualizar};
}
