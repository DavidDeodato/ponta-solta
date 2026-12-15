import * as T from "../../demo/assets/three.module.min.js";
import { criarEstudio } from "./estudio.js";
import { falas } from "./voz-treino.js";

export function criarTreino({scene,rig,camera,canvas,renderer,vista,aoSair}){
  const grupo=new T.Group(), xr=renderer.xr.isPresenting;
  const antigos=scene.children.filter(o=>o.visible&&o!==rig&&!o.isLight);
  antigos.forEach(o=>o.visible=false);
  grupo.name="Calibracao";
  vista.getWorldPosition(grupo.position);
  vista.getWorldQuaternion(grupo.quaternion);
  if(xr){
    const e=new T.Euler().setFromQuaternion(grupo.quaternion,'YXZ');
    grupo.rotation.set(0,e.y,0);
  }else if(camera.aspect<1.25) grupo.scale.x=camera.aspect/1.25;
  scene.add(grupo);
  grupo.updateMatrixWorld(true);
  const estudio=criarEstudio(T,grupo), eventos=new AbortController();
  const ameixa='#302340',ouro='#ffca71',menta='#72ead1',creme='#fff2ce';
  function bloco(p,x,y,z,w,h,d,color){
    const o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color}));
    o.position.set(x,y,z);p.add(o);return o;
  }
  function placa(p,x,y,z,w,h){
    const c=document.createElement('canvas'); c.width=1024;c.height=Math.round(1024*h/w);
    const ctx=c.getContext('2d'),map=new T.CanvasTexture(c);
    map.colorSpace=T.SRGBColorSpace;
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
    p.add(m);m.position.set(x,y,z);
    let anterior;
    m.escrever=(texto,cor=ameixa,tinta=creme)=>{
      if(anterior===texto+cor+tinta)return;
      anterior=texto+cor+tinta;
      ctx.clearRect(0,0,c.width,c.height);
      ctx.fillStyle=cor;ctx.beginPath();ctx.roundRect(0,0,c.width,c.height,Math.min(38,c.height*.23));ctx.fill();
      const linhas=texto.split('|');
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=tinta;
      const size=Math.min(88,c.height*.61/linhas.length);
      ctx.font='bold '+size+'px Arial';
      const largura=Math.max(...linhas.map(l=>ctx.measureText(l).width));
      if(largura>948)ctx.font='bold '+(size*948/largura)+'px Arial';
      linhas.forEach((l,i)=>ctx.fillText(l,512,c.height*.52+(i-(linhas.length-1)/2)*size*1.23,948));
      map.needsUpdate=true;
    };
    return m;
  }
  const legenda=placa(grupo,0,.25,-.81,.89,.122);
  const tarefa=placa(grupo,0,-.265,-.55,.49,.054);
  const pular=placa(grupo,.325,-.265,-.55,.131,.049);
  pular.escrever('Pular treino','#675a77','#ffffff');
  const ferramentas={};
  for(const id of ['fita','lupa','livro']){
    const g=new T.Group();g.position.set(0,-.16,-.52);grupo.add(g);
    g.visible=false;ferramentas[id]=g;
  }
  const {fita,lupa,livro}=ferramentas;
  bloco(fita,0,0,0,.435,.061,.025,ameixa);
  bloco(fita,0,0,.014,.36,.004,.002,creme);
  for(let i=-12;i<=12;i++)bloco(fita,i*.015,.012,.014,.001,i%4?.004:.012,.002,ouro);
  const alca=bloco(fita,-.18,0,.021,.029,.079,.028,menta);
  bloco(alca,0,0,.015,.008,.047,.003,ameixa);
  const tempo=placa(fita,0,.064,0,.096,.033);
  function aro(r,t,z,c){
    const o=new T.Mesh(new T.TorusGeometry(r,t,8,48),new T.MeshBasicMaterial({color:c}));
    o.position.z=z;lupa.add(o);
  }
  aro(.052,.007,0,ameixa);aro(.045,.002,.004,menta);aro(.055,.002,.006,ouro);
  const cabo=bloco(lupa,.065,-.065,0,.024,.09,.022,ameixa);cabo.rotation.z=.785;
  bloco(cabo,0,-.03,0,.025,.008,.023,ouro);
  const lampadas=estudio.portas.map((o,i)=>{
    const luz=new T.Mesh(new T.CircleGeometry(.039,32),new T.MeshBasicMaterial({color:i?0x342c49:0xffe166}));
    luz.position.set(i?.24:-.24,.125,-1.128);grupo.add(luz);luz.visible=false;
    const selo=placa(grupo,luz.position.x,.218,-1.11,.213,.05);
    selo.escrever(i?'APAGADA':'ACESA',ameixa,menta);selo.visible=false;
    return {luz,selo};
  });
  const capa=placa(livro,0,.018,.008,.205,.103);
  capa.escrever('CADERNO|Abrir',ameixa,ouro);
  const paginas=new T.Group();livro.add(paginas);paginas.visible=false;
  bloco(paginas,0,.021,0,.38,.143,.014,ameixa);
  for(const lado of [-1,1]){
    bloco(paginas,lado*.092,.02,.009,.181,.132,.007,creme);
    placa(paginas,lado*.092,.018,.014,.15,.058).escrever(lado<0?'Esquerda':'Direita');
  }
  let fase='',relogio=0,tempoFita=0,estavel=0,transicao=0,proximo='',dono=null,voz,manual=false;
  const vistos=new Set(), pressionou={},toque={};
  const sequencia=['ouvir','resposta','sala','fita'];
  function iniciar(id){
    fase=canvas.dataset.treino=id;
    relogio=estavel=transicao=0;proximo='';dono=null;
    for(const [k,g] of Object.entries(ferramentas)){g.visible=k===id;g.scale.setScalar(.001)}
    voz?.pause();manual=false;
    const a=voz=new Audio(new URL('./voz/n-t-'+id+'.mp3',import.meta.url));
    a.play().catch(()=>{if(voz===a)manual=true});
    tarefa.visible=!!ferramentas[id];
    if(id==='fita')tarefa.escrever(xr?'1 / 3    Segure a alça com o botão lateral. Pare na luz.':'1 / 3    Arraste a alça e pare na luz.');
    if(id==='lupa')tarefa.escrever('2 / 3    Pegue pelo cabo e confira as luzes.    0/2');
    if(id==='livro')tarefa.escrever('3 / 3    Abra o caderno.');
  }
  iniciar('ouvir');
  function concluir(id,msg){
    const fimFrase=falas[fase].linhas.find(l=>l.inicio>relogio)?.inicio??falas[fase].duracao;
    proximo=id;transicao=Math.max(id==='livro'?2.3:1.1,fimFrase-relogio);dono=null;
    tarefa.escrever(msg,ameixa,menta);
  }
  function sair(ok){
    eventos.abort();voz.pause();grupo.removeFromParent();
    grupo.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});
    antigos.forEach(o=>o.visible=true);
    delete canvas.dataset.treino;delete canvas.dataset.tempoTreino;
    aoSair(ok);
  }
  function mover(id,x,y){
    if(dono!==id||proximo)return;
    if(fase==='fita')tempoFita=T.MathUtils.clamp(x/.36+.5,0,1)*6;
    if(fase==='lupa'){
      if(xr){
        const sentido=id==='left'?-1:1;
        cabo.position.x=sentido*.065;
        cabo.rotation.z=sentido*.785;
        x-=sentido*.065;y+=.065;
      }
      lupa.position.set(T.MathUtils.clamp(x,-.28,.28),T.MathUtils.clamp(y,-.16,.16),-.52);
    }
  }
  function selecionar(id,x,y){
    if(proximo||dono!==null)return;
    if(Math.abs(x-.307)<.065&&Math.abs(y+.251)<.025){proximo='sair';return}
    if(relogio<.42)return;
    if(fase==='livro'&&Math.abs(y+.142)<.066&&Math.abs(x)<(paginas.visible?.19:.11)){
      if(!paginas.visible){
        paginas.visible=true;capa.visible=false;tarefa.escrever('Qual porta acendeu na gravação?');
      }else if(x<-.012)concluir('fim','✓    A luz original estava à esquerda.');
      else if(x>.012)tarefa.escrever('Essa é a montagem. Confira os sinais acima.',ameixa,ouro);
    }else if((fase==='fita'&&Math.abs(y+.16)<.057&&Math.abs(x)<.22)||
      (fase==='lupa'&&Math.hypot(x-lupa.position.x,y-lupa.position.y)<.115)){
      dono=id;mover(id,x,y);
    }
  }
  const v=new T.Vector3(), local=new T.Vector3();
  function pointer(e){
    e.stopImmediatePropagation();
    if(xr)return;
    const r=canvas.getBoundingClientRect();
    v.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2,0).unproject(camera);
    grupo.worldToLocal(v);v.multiplyScalar(-.52/v.z);
    if(e.type==='pointerdown'){
      canvas.setPointerCapture(e.pointerId);selecionar(e.pointerId,v.x,v.y);
    }else if(e.type==='pointermove')mover(e.pointerId,v.x,v.y);
    else if(dono===e.pointerId)dono=null;
  }
  for(const nome of ['pointerdown','pointermove','pointerup','pointercancel'])
    canvas.addEventListener(nome,pointer,{capture:true,signal:eventos.signal});
  function mao(id,pos,ponta,grip){
    grupo.worldToLocal(local.copy(pos));
    if(grip&&!pressionou[id]&&Math.abs(local.z+.52)<.21)selecionar(id,local.x,local.y);
    if(grip)mover(id,local.x,local.y);
    else if(dono===id)dono=null;
    pressionou[id]=grip;
    grupo.worldToLocal(local.copy(ponta));
    const toca=Math.abs(local.z+.52)<.046;
    if(!grip&&toca&&!toque[id]&&(fase==='livro'||local.x>.242))selecionar(id,local.x,local.y);
    toque[id]=toca;
  }
  const raio=bloco(grupo,0,0,-.49,.4,.002,.002,menta);
  function quadro(dt){
    if(proximo==='sair'){sair(false);return}
    const fala=falas[fase];
    relogio+=dt;
    if(!manual&&!voz.ended&&voz.currentTime>0)relogio=voz.currentTime;
    const linha=fala.linhas.filter(l=>l.inicio<=relogio).at(-1);
    legenda.visible=relogio<fala.duracao&&(!proximo||transicao>.25);
    if(legenda.visible){
      let txt=(fala.ator==='teo'?'Téo   ·   ':'Dra.   ·   ')+linha.texto;
      if(txt.length>43){const i=txt.indexOf(' ',txt.length/2-3);txt=txt.slice(0,i)+'|'+txt.slice(i+1)}
      legenda.escrever(txt,ameixa,fala.ator==='teo'?menta:creme);
    }
    if(proximo){
      transicao-=dt;
      if(transicao<.22)voz.volume=Math.max(0,transicao/.22);
      if(transicao<=0){iniciar(proximo);return}
    }else if(relogio>=fala.duracao+.15){
      if(fase==='fim'){sair(true);return}
      if(sequencia.includes(fase)&&fase!=='fita'){iniciar(sequencia[sequencia.indexOf(fase)+1]);return}
    }
    const g=ferramentas[fase];
    const k=T.MathUtils.smoothstep(proximo?transicao:relogio,0,.54);
    raio.visible=!!g&&k<1;
    if(g){
      g.scale.set(1,k+.001,1);g.rotation.y=(1-k)*.55;
      raio.position.y=g.position.y+(k-.5)*.155;
    }
    estudio.atualizar(dt,tempoFita,g?fase:'vazio',fase==='fita'?Math.min(1,relogio*1.4):1);
    if(fase==='fita'){
      alca.position.x=(tempoFita/6-.5)*.36;
      tempo.escrever(tempoFita.toFixed(1).replace('.',',')+' s');
      canvas.dataset.tempoTreino=tempoFita.toFixed(2);
      estavel=tempoFita>=2.4&&tempoFita<=3.6?estavel+dt:0;
      if(estavel>.55&&!proximo){tempoFita=3;concluir('lupa','✓    Instante fixado')}
    }
    if(fase==='lupa'&&!proximo){
      for(const [i,{luz,selo}] of lampadas.entries()){
        if(Math.hypot(lupa.position.x-(i?.11:-.11),lupa.position.y-.057)<.048){
          estudio.portas[i].userData.conferida=true;vistos.add(i);luz.visible=selo.visible=true;
          tarefa.escrever('2 / 3    Mova a lupa sobre as luzes.    '+vistos.size+'/2');
        }
      }
      if(vistos.size===2)concluir('livro','✓    As luzes mudaram de lado.');
    }
  }
  return {quadro,mao,pausar(){voz.pause()},retomar(){if(!voz.ended)voz.play().catch(()=>manual=true)}};
}
