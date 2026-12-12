import * as T from '../../demo/assets/three.module.min.js';
import {grupo,caixa,face,tela,aceso,solido,v} from './formas.js';

const ouro='#ffcc6d', papel='#fff2d4', agua='#89e3e0', preto='#17242e';
const linhas = (c,txt,x,y,w,h) => {
  let atual='';
  for(const palavra of txt.split(' ')) {
    const teste=atual+' '+palavra;
    if(atual && c.measureText(teste).width>w){
      c.fillText(atual,x,y);y+=h;atual=palavra;
    } else atual=teste.trim();
  }
  c.fillText(atual,x,y);
  return y;
};
function retangulo(c,x,y,w,h,r,cor) {
  c.fillStyle=cor; c.beginPath(); c.roundRect(x,y,w,h,r); c.fill();
}
function escrever(c,fonte,cor,txt,x,y) {
  c.fillStyle=cor;c.font=fonte;c.fillText(txt,x,y);
}
function caixaDeLuz(pai,largura,altura,profundidade,raio,material,z) {
  const w=largura/2,h=altura/2,r=raio;
  const s=new T.Shape();
  s.moveTo(-w+r,-h);s.lineTo(w-r,-h);s.quadraticCurveTo(w,-h,w,-h+r);
  s.lineTo(w,h-r);s.quadraticCurveTo(w,h,w-r,h);
  s.lineTo(-w+r,h);s.quadraticCurveTo(-w,h,-w,h-r);
  s.lineTo(-w,-h+r);s.quadraticCurveTo(-w,-h,-w+r,-h);
  const geo=new T.ExtrudeGeometry(s,{depth:profundidade,bevelThickness:.0015,bevelSize:.0015,bevelSegments:2,curveSegments:4});
  return solido(pai,geo,material,0,0,z);
}

function chave(pai,id,y,titulo,altura=.057,largura=.347) {
  const g=grupo(pai,'Contato • '+titulo,0,y,.018);
  const botao=tela(896,160), c=botao.g;
  const malha=caixaDeLuz(g,largura,altura,.014,.006,0x85572f,-.009);
  malha.name='alvo.'+id;
  const placa=face(g,botao.mat,0,0,.007,largura,altura);
  placa.renderOrder=62;
  const tecla=id==='antes'||id==='depois';
  const tipo=id==='antes'?1:-1;
  const alavanca=tecla ? grupo(g,'Tecla basculante',-.133,0,.014) : null;
  if(tecla) {
    caixa(g,0x202c38,-.133,0,.01,.053,.051,.01);
    caixaDeLuz(alavanca,.041,.042,.015,.004,0xffedc3,-.004);
    caixa(alavanca,aceso(0x18202b),0,.008*tipo,.013,.02,.003,.002);
    caixa(alavanca,aceso(tipo>0?0xffab3e:0x68cfe5),0,-.01*tipo,.013,.02,.004,.002);
    alavanca.rotation.x=.32*tipo;
  }
  let estado='';
  function pintar(ativo,feito) {
    const chave=Number(ativo)+'-'+Number(feito);
    if(estado===chave) return;
    estado=chave;
    const cor=ativo?'#fff0be':feito?agua:ouro;
    malha.material.color.set(ativo?'#d59d4d':feito?'#346871':'#965b2b');
    c.clearRect(0,0,896,160);
    const luz=c.createLinearGradient(0,0,0,160);
    luz.addColorStop(0,ativo?'#fff7d2':feito?'#bcf2eb':'#ffdd96');
    luz.addColorStop(.62,cor);
    luz.addColorStop(1,ativo?'#eab75f':feito?'#59bfbd':'#e3a040');
    retangulo(c,0,0,896,160,17,luz);
    retangulo(c,14,3,868,5,2,'#fff6c993');
    c.textAlign=tecla?'left':'center';
    let tamanho=tecla?53:57;
    do {c.font='bold '+tamanho--+'px Arial';} while(c.measureText(titulo).width>(tecla?585:820));
    c.fillStyle=preto; c.fillText(titulo,tecla?191:448,99);
    if(tecla){
      c.beginPath(); c.arc(822,80,26,0,2*Math.PI); c.fillStyle=preto;
      if(feito){c.fill();escrever(c,'bold 43px Arial',agua,'↺',803,95);}
      else {c.lineWidth=6;c.strokeStyle=preto;c.stroke();c.beginPath();c.moveTo(814,66);c.lineTo(835,80);c.lineTo(814,94);c.fill();}
      alavanca.rotation.x=(ativo?-.19:.27)*tipo;
    }
    botao.map.needsUpdate=true;
  }
  return {id,g,malha,pintar,alavanca,tipo,w:largura,h:altura};
}

export function criarInterruptor(raiz,camera) {
  const suporte=grupo(raiz,'Minuteria');
  const placa=grupo(suporte,'Painel da escada');
  const painel=tela(1024,928);
  const aco=new T.MeshLambertMaterial({color:0x626774});
  caixaDeLuz(placa,.413,.38,.045,.024,0x1f2938,-.049);
  caixaDeLuz(placa,.402,.369,.007,.021,aco,-.009);
  caixaDeLuz(placa,.393,.36,.004,.017,0x152334,-.002);
  const cabo=new T.CatmullRomCurve3([
    v(-.11,.171,-.023),v(-.11,.207,-.023),v(-.089,.225,-.023),v(.089,.225,-.023),v(.11,.207,-.023),v(.11,.171,-.023)
  ]);
  solido(placa,new T.TubeGeometry(cabo,22,.009,8,false),0xc69c68,0,0,0);
  caixa(placa,0x55372e,0,.23,-.023,.149,.024,.026);
  const etiqueta=face(placa,painel.mat,0,0,.0045,.386,.350);
  etiqueta.renderOrder=60;
  for (const lado of [-1,1]) {
    for (const cima of [-1,1]) {
      const p=solido(placa,new T.CylinderGeometry(.005,.005,.003,10),0xb2a177,.181*lado,.162*cima,.0055);
      p.rotation.x=Math.PI/2;
      caixa(placa,0x42372d,.181*lado,.162*cima,.0078,.007,.0014,.001).rotation.z=lado*cima*.4;
    }
  }
  const itens=[
    chave(placa,'antes',-.04,'Antes de apagar',.063),
    chave(placa,'depois',-.116,'Ao reacender',.063),
    chave(placa,'mauro',-.013,'Mauro. Rafael me socorreu.'),
    chave(placa,'rafael',-.082,'Rafael. Mauro me socorreu.'),
    chave(placa,'armario',-.045,'No armário 12'),
    chave(placa,'placa',-.119,'Atrás da placa do patamar'),
    chave(placa,'rever',-.142,'Rever os dois instantes',.041,.25),
    chave(placa,'recuperar',-.084,'Tentar de novo'),
    chave(suporte,'voltar',0,'Voltar à bancada',.059,.292)
  ];
  const legenda=grupo(raiz,'Legenda da memória');
  const faixa=tela(1600,216), folha=face(legenda,faixa.mat,0,0,0,.985,.133);
  folha.renderOrder=63;
  let opcoes=[],feito=0,marcado='',subtitulo='',ultimo='',modo='';
  const ponto=v(), delta=v(), ancora=v(), rumo=v(), centro=v(), frente=v(), direita=v();
  let fixo=false, longe=0,pressionada=null,saida=0;
  function escreverPlaca(texto,detalhe,temErro) {
    const c=painel.g;
    c.clearRect(0,0,1024,928);
    const grad=c.createLinearGradient(0,0,480,928);
    grad.addColorStop(0,'#223743'); grad.addColorStop(1,'#101627');
    retangulo(c,0,0,1024,928,38,grad);
    // Desgaste da tinta no corpo da peça. A distribuição é repetível.
    let a=185;
    for(let i=0;i<12000;i++) {
      a=(Math.imul(a,1664525)+1013904223)>>>0;
      c.fillStyle=(a&1)?'#ffffef10':'#00031a14';
      c.fillRect((a>>>6)%1024,(a>>>16)%928,1+(a%4),2);
    }
    c.fillStyle=ouro;c.fillRect(52,51,13,43);
    escrever(c,'bold 39px Arial',ouro,'04    ESCADA DE SERVIÇO',88,88);
    if(modo==='luz') {
      for(let i=0;i<2;i++) retangulo(c,773+i*92,63,77,19,9,feito&(1<<i)?agua:'#526d77');
    }
    c.fillStyle='#485962';c.fillRect(52,127,912,3);
    c.font='bold 63px Arial';c.fillStyle=papel;
    const y=linhas(c,texto,55,216,905,72);
    c.font='bold 44px Arial';
    c.fillStyle=temErro?'#ffaf88':agua;
    linhas(c,detalhe,56,y+67,915,51);
    painel.map.needsUpdate=true;
    placa.userData.texto=texto+' '+detalhe;
  }
  function painelDe(tipo,vistos,erro='',xr=false) {
    const id=[tipo,vistos,erro,xr].join('|');
    if(ultimo===id)return;
    ultimo=id;modo=tipo;feito=vistos;marcado='';
    placa.visible=!['filme','lembrar','fim','jantar'].includes(tipo);
    let ids=[];
    if(tipo==='luz') {
      ids=['antes','depois'];
      const detalhe=vistos===3?'Os dois trechos estão disponíveis.':vistos?'Falta o outro instante.':xr?'Aproxime a mão e aperte o botão lateral.':'Clique nas duas teclas de luz.';
      escreverPlaca('Era o mesmo homem quando a luz voltou?',erro || detalhe,!!erro);
    } else if(tipo==='hipotese'){
      ids=['mauro','rafael','rever'];
      escreverPlaca('Quem me empurrou e levou o celular?',erro || 'E quem veio me socorrer?',!!erro);
    } else if(tipo==='prova'){
      ids=['armario','placa'];
      escreverPlaca('Onde escondi a via assinada por Mauro?',erro || 'Ele levou o vídeo. E o envelope?',!!erro);
    } else if(tipo==='fim') ids=['voltar'];
    else if(tipo==='falha') {
      ids=['recuperar'];
      escreverPlaca('A lembrança falhou.', 'Os personagens não carregaram.',true);
    }
    else if(tipo==='carga') escreverPlaca('Escada de serviço','Recuperando a lembrança…',false);
    opcoes=itens.filter(item=>ids.includes(item.id));
    for(const it of itens) {
      it.g.visible=opcoes.includes(it);
      it.pintar(false, !!(feito&(it.id==='antes'?1:it.id==='depois'?2:0)));
    }
    placa.position.set(0,0,0);
    placa.rotation.set(0,0,0);
    if(tipo==='filme' && pressionada) {
      placa.visible=true;
      for(const it of itens) if(it.alavanca)it.g.visible=true;
      pressionada.pintar(true,false);
    } else {
      pressionada=null;saida=0;
    }
    suporte.userData.etapa=tipo;
    suporte.userData.vistos=vistos;
    fixo=false;
  }
  function dizer(cena,frase,cor=agua) {
    const id=cena+frase;
    if(id===subtitulo)return;
    subtitulo=id;
    legenda.visible=!!frase;
    legenda.userData.fala=frase;
    if(!frase) return;
    const c=faixa.g;
    c.clearRect(0,0,1600,216);
    c.textAlign='center';
    let tam=62;
    do{ c.font='bold '+tam--+'px Arial'; } while(c.measureText(frase).width>1520);
    const w=Math.max(520,c.measureText(frase).width+90);
    retangulo(c,(1600-w)/2,2,w,206,26,'rgba(9,18,28,.91)');
    c.fillStyle=papel;c.fillText(frase,800,158);
    escrever(c,'bold 41px Arial',cor,cena,800,65);
    faixa.map.needsUpdate=true;
  }
  function posicionar(dt,cabeca,dir,xr,ferramenta) {
    // A leitura da lente ocupa a faixa da fala. Preservar a frase do quadro
    // permite que ela reapareça mesmo com a fita pausada ao fechar a lupa.
    legenda.visible=!!legenda.userData.fala && ferramenta!=='lupa' && ferramenta!=='caderno';
    frente.set(dir.x,0,dir.z);
    if(frente.lengthSq()<.01)frente.set(0,0,-1);
    frente.normalize();
    const novo=delta.subVectors(cabeca,ancora).lengthSq()>.032 || frente.dot(rumo)<.694;
    longe=novo?longe+dt:0;
    if(!fixo || longe>.44) {
      ancora.copy(cabeca);rumo.copy(frente);fixo=true;longe=0;
      const angulo=Math.atan2(-rumo.x,-rumo.z);
      direita.set(-rumo.z,0,rumo.x);
      const estreito=!xr && camera.aspect<1.23;
      const fim=modo==='fim'||modo==='jantar';
      const lado=fim?0:xr?-.246:estreito?-.08:-Math.min(.475,.28*camera.aspect);
      const dist=fim?.55:xr?.523:.82;
      centro.copy(ancora).addScaledVector(rumo,dist).addScaledVector(direita,lado);
      centro.y-=fim?.229:xr?.068:estreito?.205:.037;
      suporte.position.copy(centro);
      suporte.rotation.set(fim?-.33:xr?-.11:-.04,angulo+Math.atan2(-lado,dist)*.71,0,'YXZ');
      const largura=fim?1:xr?.714:estreito?Math.min(.94,camera.aspect*1.55):1.04;
      suporte.scale.setScalar(largura);
    }
    // As legendas ficam no alto, fora da trajetória do telefone e dos pés.
    const altura=xr?.497:modo==='jantar'||modo==='fim'?.325:.299;
    legenda.position.copy(cabeca).addScaledVector(frente,.99);
    legenda.position.y+=altura;
    legenda.rotation.set(Math.atan(altura),Math.atan2(-frente.x,-frente.z),0,'YXZ');
    legenda.scale.setScalar(xr?.94:Math.min(1,camera.aspect*1.06));
    if(pressionada) {
      saida+=dt;
      const u=T.MathUtils.smoothstep(saida,.125,.39);
      const curso=T.MathUtils.smoothstep(saida,0,.094);
      pressionada.alavanca.rotation.x=pressionada.tipo*(.32-.64*curso);
      placa.position.set(-.23*u,-1.24*u,0);
      placa.rotation.x=-.58*u;
      if(u===1) {placa.visible=false;pressionada=null;}
    }
    suporte.updateWorldMatrix(true,true);
  }
  function tocar(ray) {
    if(!ray)return;
    const hit=ray.intersectObjects(opcoes.map(a=>a.malha),false)[0];
    return hit && opcoes.find(a=>a.malha===hit.object)?.id;
  }
  function contato(mao) {
    let valor=Infinity,resultado;
    if(!mao||mao.frameReady===false)return;
    for(const item of opcoes) {
      for(const pt of [mao.tip,mao.midpoint,mao.palma]){
        if(!pt?.isVector3)continue;
        item.malha.worldToLocal(ponto.copy(pt));
        const d=Math.abs(ponto.z);
        if(d>.093 || Math.abs(ponto.x)>item.w*.5+.018 || Math.abs(ponto.y)>item.h*.5+.005) continue;
        const custo=ponto.y*ponto.y+d*d*.18;
        if(custo<valor){valor=custo;resultado=item.id;}
      }
    }
    return resultado;
  }
  function realcar(id) {
    if(marcado===id)return;marcado=id;
    for(const it of opcoes) it.pintar(it.id===id,!!(feito&(it.id==='antes'?1:it.id==='depois'?2:0)));
  }
  function pressionar(id) {
    pressionada=itens.find(it=>it.id===id && it.alavanca);
    saida=0;
  }
  return {painelDe,dizer,posicionar,tocar,contato,realcar,pressionar};
}
