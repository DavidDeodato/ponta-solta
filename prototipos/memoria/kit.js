import { criarAjuda, orientacao } from "./ajuda.js";
import * as T from "../../demo/assets/three.module.min.js";

const ouro="#ffd485", tinta="#25192f", ciano="#79eeeb";
const v3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const limitar=T.MathUtils.clamp;
const segundos=n=>Number(n).toFixed(1).replace(".",",")+" s";
const nomes=["Caderno","Lupa","Voltar 1 segundo","Reproduzir","Avançar 1 segundo"];

function superficie(pai,nome,w,h,largura,ordem=50){
  const c=document.createElement("canvas");c.width=w;c.height=h;
  const textura=new T.CanvasTexture(c);
  textura.colorSpace=T.SRGBColorSpace;
  textura.anisotropy=4;
  const m=new T.MeshBasicMaterial({map:textura,depthTest:false,depthWrite:false,transparent:true,toneMapped:false,fog:false});
  const obj=new T.Mesh(new T.PlaneGeometry(largura,largura*h/w),m);
  obj.renderOrder=ordem;obj.name=nome;pai.add(obj);
  const g=c.getContext("2d");
  return {obj,desenhar(fn){g.clearRect(0,0,w,h);g.save();fn(g,w,h);g.restore();textura.needsUpdate=true;}};
}
function caixa(g,x,y,w,h,r,cor,borda){
  g.fillStyle=cor;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
  if(borda){g.lineWidth=3;g.strokeStyle=borda;g.stroke();}
}
function quebrar(g,s,w){
  const partes=[];
  let linha="";
  for(const palavra of s.split(/\s+/)){
    const soma=linha?linha+" "+palavra:palavra;
    if(linha&&g.measureText(soma).width>w){partes.push(linha);linha=palavra;}
    else linha=soma;
  }
  if(linha)partes.push(linha);
  return partes;
}
function fitaPC(acionar,buscar){
  const nav=document.createElement("nav");
  nav.id="kit-memoria";nav.setAttribute("aria-label","Ferramentas da memória");
  nav.innerHTML=`<style>
    #kit-memoria{position:fixed;bottom:14px;left:18px;z-index:2;display:flex;align-items:center;gap:3px;padding:5px;color:#fff1d6;background:#20162eef;border:1px solid #dab88075;border-radius:10px;box-shadow:0 4px 14px #100b1b35;font:600 14px "Segoe UI",sans-serif;user-select:none}
    #kit-memoria[hidden],#kit-memoria [hidden]{display:none}
    #kit-memoria button{display:flex;align-items:center;justify-content:center;gap:6px;padding:0 10px;min-height:37px;min-width:38px;border:0;border-radius:6px;font:inherit;color:inherit;background:none;cursor:pointer}
    #kit-memoria button:hover,#kit-memoria button:focus-visible{background:#604967}
    #kit-memoria button[aria-pressed=true]{color:#271d31;background:#ffda8f}
    body.lembranca canvas[data-ferramenta="caderno"]{cursor:pointer}
    body.lembranca canvas[data-ferramenta="lupa"]{cursor:crosshair}
    #kit-memoria b[data-nova]{background:#86ece1;color:#261b34}
    #kit-memoria button:disabled{opacity:.45;cursor:default}
    #kit-memoria svg{height:19px;width:19px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    #kit-memoria b{padding:1px 6px;font-size:12px;line-height:17px;background:#f3d59a2b;border-radius:6px}
    #kit-memoria i{height:24px;width:1px;margin:0 4px;background:#e6bf835f}
    #kit-memoria input{width:clamp(96px,15vw,204px);accent-color:#ffd485;cursor:pointer;margin:0 5px;touch-action:none}
    #kit-memoria output{min-width:54px;text-align:center;color:#ffdc99;font:600 14px Consolas,monospace}
    @media(max-width:800px){#kit-memoria span{display:none}#kit-memoria button{padding:0 5px}#kit-memoria{left:7px;bottom:7px}}
    @media(max-width:580px){#kit-memoria{gap:0;bottom:50px;max-width:calc(100vw - 26px)}#kit-memoria button{min-width:32px}#kit-memoria input{width:16vw;min-width:40px}#kit-memoria output{font-size:12px;min-width:39px}#kit-memoria b{display:none}}
  </style>`;
  const icones=[
    "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
    "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6",
    "M5 5v14m14-14L8 12l11 7z","M6 4v16l13-8z","M19 5v14M5 5l11 7-11 7z","M8 5v14m8-14v14"
  ];
  const botoes=nomes.map((nome,i)=>{
    if(i===2)nav.append(document.createElement("i"));
    const b=document.createElement("button");b.type="button";
    b.setAttribute("aria-label",nome);b.title=nome;b.dataset.acao=String(i);
    b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icones[i]+'"/></svg>'+(i<2?'<span>'+nome+'</span>':'')+(i===0?'<b>0</b>':'');
    b.onclick=()=>acionar(i);nav.append(b);return b;
  });
  const contador=nav.querySelector("b");
  const linha=document.createElement("input");linha.type="range";linha.min="0";linha.step=".01";
  linha.setAttribute("aria-label","Fita do tempo");linha.oninput=()=>buscar(linha.valueAsNumber);
  // O clique na própria bolinha não dispara input. Também deve prender a fita.
  linha.onpointerdown=e=>{if(e.button===0)buscar(linha.valueAsNumber);};
  const tempo=document.createElement("output");nav.append(linha,tempo);document.body.append(nav);
  let marca="",anotadas=0;
  return {nav,mostrar(e,modo){
    const s=[e.tempo.toFixed(1),e.duracao,e.tocando,e.notas.length,modo].join("|");
    if(marca===s)return;
    marca=s;
    if(modo===0||!e.notas.length)contador.removeAttribute("data-nova");
    else if(e.notas.length>anotadas)contador.setAttribute("data-nova","");
    anotadas=e.notas.length;
    contador.textContent=e.notas.length;
    for(const i of [0,1])botoes[i].setAttribute("aria-pressed",String(modo===i));
    const acao=e.tocando?"Pausar":"Reproduzir";
    botoes[3].title=acao;botoes[3].setAttribute("aria-label",acao);
    botoes[3].querySelector("path").setAttribute("d",icones[e.tocando?5:3]);
    for(const b of [nav.querySelector("i"),...botoes.slice(2),linha,tempo])b.hidden=e.duracao<=0;
    linha.max=String(e.duracao);linha.disabled=e.duracao<=0;linha.value=String(e.tempo);
    linha.title=segundos(e.tempo)+" de "+segundos(e.duracao);
    tempo.textContent=segundos(e.tempo);
  }};
}

export function criarKit({scene,rig,camera,renderer,canvas,etapa,memoria}){
  if(!memoria?.estado)return {atualizar:()=>false,clicar:()=>false,visivel(){},encerrar(){}};
  const grupo=new T.Group();grupo.name="Kit da memória";scene.add(grupo);
  grupo.userData.imuneOnda=true;grupo.visible=false;
  const livro=superficie(grupo,"Caderno de Téo",1440,920,.49,65);
  const fita=superficie(grupo,"Fita da memória",1100,320,.40,60);
  const legenda=superficie(grupo,"Leitura da lupa",840,220,.33,58);
  const lupa=new T.Group();lupa.name="Lupa do fragmento";grupo.add(lupa);
  // A placa de escolhas de cada fase também é transparente. Ordenar os grupos
  // evita que essas placas cortem a lente ou a capa que está diante dos olhos.
  grupo.renderOrder=lupa.renderOrder=500;
  function peca(geo,cor,opacidade=1,ordem=54,pai=lupa){
    const m=new T.MeshBasicMaterial({color:cor,opacity:opacidade,transparent:true,depthWrite:false,depthTest:false,fog:false,toneMapped:false,side:T.DoubleSide});
    const p=new T.Mesh(geo,m);p.renderOrder=ordem;pai.add(p);return p;
  }
  const aro=peca(new T.TorusGeometry(.062,.0036,8,52),ciano);
  peca(new T.TorusGeometry(.0658,.0014,5,48),0x52333c,1,53);
  const reflexo=peca(new T.TorusGeometry(.052,.00085,4,14,.81),0xffffff,.72);
  reflexo.rotation.z=1.84;
  peca(new T.CircleGeometry(.060,48),ciano,.095,53);
  const cabo=peca(new T.CylinderGeometry(.008,.011,.10,12),0x27576a,1,52);
  cabo.position.y=-.113;
  const gola=peca(new T.CylinderGeometry(.010,.010,.019,12),ouro);
  gola.position.y=-.073;
  const baseCabo=peca(new T.CylinderGeometry(.011,.010,.005,12),ouro);
  baseCabo.position.y=-.163;
  // Como no café, pode-se olhar através do aro ou apontar com o controle.
  // A linha só aparece no segundo caso, se houver um detalhe fora do centro.
  const feixe=peca(new T.CylinderGeometry(.0022,.0011,1.22,6),ouro,.65,51);
  feixe.rotation.x=Math.PI/2;feixe.position.z=-.61;feixe.visible=false;
  // O puxador corre no trilho em cada quadro, independente da impressão do visor.
  const curso=peca(new T.BoxGeometry(1,.004,.002),ciano,1,61,fita.obj);
  const puxador=peca(new T.SphereGeometry(.009,16,10),ouro,1,62,fita.obj);
  puxador.name="Puxador da fita";
  const dedos=[0,1].map(()=>peca(new T.RingGeometry(.006,.0085,20),ciano,1,63,fita.obj));
  const cursor=new T.Vector2(), raio=new T.Raycaster(), ponto=v3(), eixo=v3(), testa=v3();
  const cima=v3(0,1,0), base=new T.Quaternion(), matriz=new T.Matrix4();
  const controle=new AbortController(), contatos=new Map();
  let arquivo=[],pagina=0,total=1,capitulo=null;
  let leituraAcima=true;
  let modo=-1,ultimoLivro="",ultimaFita="",ultimaLeitura="",fim=false,eraXR=false,escolhida=null,ativo=true;
  livro.obj.visible=fita.obj.visible=lupa.visible=legenda.obj.visible=false;
  function buscar(t){
    if(!ativo||fim)return;
    const e=memoria.estado();
    if(e.duracao>0)memoria.buscar(limitar(t,0,e.duracao));
  }
  function acionar(i,mao){
    if(fim||!ativo)return;
    const e=memoria.estado();
    if(i<2){
      if(modo===0)ajuda.recolher();
      modo=modo===i?-1:i;escolhida=modo===1?mao:null;
      cursor.set(0,0);ultimoLivro="";
      pagina=0;total=1;capitulo=null;
      arquivo=modo===0?[...(memoria.historico?.()??[])].reverse():[];
      delete canvas.dataset.paginaCaderno;
    }else if(e.duracao>0){
      if(i===3)memoria.reproduzir(!e.tocando);
      else buscar(e.tempo+(i===2?-1:1));
    }
    canvas.dataset.ferramenta=modo===0?"caderno":modo===1?"lupa":"";
  }
  const pc=fitaPC(acionar,buscar);
  pc.nav.hidden=true;
  canvas.addEventListener("pointermove",evento=>{
    if(modo!==1||renderer.xr.isPresenting)return;
    const r=canvas.getBoundingClientRect();
    cursor.set((evento.clientX-r.left)/r.width*2-1,1-(evento.clientY-r.top)/r.height*2);
  },{signal:controle.signal});
  window.addEventListener("keydown",e=>{
    if(!renderer.xr.isPresenting&&e.key==="Escape"&&modo>=0)acionar(modo);
  },{signal:controle.signal});
  const ajuda=criarAjuda(canvas);
  const painel=scene.getObjectByName(etapa==="escada"?"Minuteria":"Memória 03 · Corredor de serviço")?.userData;
  const dicas=e=>orientacao(etapa,canvas.dataset,painel,e.notas);
  const botaoAjuda=(x,y)=>pagina===0&&x>.54&&x<.95&&y>.052&&y<.15;
  function folhear(x,y){
    if(botaoAjuda(x,y)){
      ajuda.pedir(dicas(memoria.estado()));ultimoLivro="";return true;
    }
    if(y<.795||y>.98||x<0||x>1)return false;
    const salto=x<.43?-1:x>.57?1:0;
    if(salto && pagina+salto>=0 && pagina+salto<total){pagina+=salto;capitulo=null;ultimoLivro="";return true;}
    return false;
  }
  function desenharLivro(e,xr){
    const apoio=ajuda.consultar(dicas(e));
    const marca=[e.titulo,xr,pagina,apoio.acao,apoio.texto,...e.notas].join("|");if(marca===ultimoLivro)return;ultimoLivro=marca;
    livro.desenhar((g,w,h)=>{
      const folhas=[];
      g.font="36px Georgia";
      for(const [ordem,cap] of [e,...arquivo].entries()){
        let colunas=[[]],col=colunas[0],altura=0;
        cap.notas.forEach((nota,i)=>{
          const linhas=quebrar(g,String(nota),510);
          if(altura&&altura+linhas.length>10){col=[];colunas.push(col);altura=0;}
          linhas.forEach((s,j)=>{
            if(altura>=10){col=[];colunas.push(col);altura=0;}
            col.push({s,i,j,altura:altura++});
          });
          altura++;
        });
        for(let i=0;i<colunas.length;i+=2)folhas.push({cap,ordem,inicio:i,cols:colunas.slice(i,i+2)});
      }
      // Uma nova anotação enquanto a fita corre não troca o capítulo que está aberto.
      if(capitulo?.ordem)pagina=folhas.findIndex(f=>f.ordem===capitulo.ordem&&f.inicio===capitulo.inicio);
      total=folhas.length;pagina=Math.min(pagina,total-1);
      if(pagina<0)pagina=0;
      const {cap,ordem,cols}=capitulo=folhas[pagina];
      canvas.dataset.paginaCaderno=String(pagina+1)+"/"+total;
      caixa(g,6,6,w-12,h-12,32,"#532d37","#e3a265");
      caixa(g,23,29,w-46,h-53,22,"#d6bc93","#986b4c");
      caixa(g,24,22,w-48,h-64,20,"#fbefd6","#bd9866");
      const grad=g.createLinearGradient(660,0,776,0);
      grad.addColorStop(0,"#74512b00");grad.addColorStop(.5,"#57381650");grad.addColorStop(1,"#74512b00");
      g.fillStyle=grad;g.fillRect(660,24,116,h-66);
      g.fillStyle=tinta;g.font="bold 47px Georgia";g.fillText("Caderno de Téo",74,110);
      g.font="bold 34px Arial";g.fillStyle="#6f3b38";g.fillText(cap.titulo||etapa,74,166,555);
      g.fillStyle="#276469";g.fillText((ordem?"Antes":"Agora")+"  ·  "+cap.notas.length+(cap.notas.length===1?" pista":" pistas"),785,108);
      if(!pagina){
        g.font="29px Arial";g.fillStyle="#60404a";g.fillText(xr?"Toque em Caderno para fechar":"Clique na página para fechar",75,825,510);
      }
      g.font="32px Arial";g.fillStyle="#60404a";g.fillText(xr?"Toque em Caderno para fechar":"Clique na página para fechar",785,163,565);
      if(!pagina){
        caixa(g,754,39,630,149,12,"#fbefd6");
        if(apoio.acao){
          caixa(g,780,48,585,86,18,"#276469");
          g.font="bold 39px Arial";g.fillStyle="#fff1d6";g.fillText(apoio.acao,818,105);
        }
        g.fillStyle=tinta;g.font="bold 31px Arial";g.fillText(apoio.resumo,785,173,573);
      }
      for(const x of [76,785]){
        g.fillStyle="#d7be96";g.fillRect(x,197,570,4);
        g.fillStyle="#a0805a35";
        for(let i=0;i<10;i++)g.fillRect(x,272+i*46,570,2);
      }
      if(!cap.notas.length){
        g.fillStyle=tinta;g.font="italic 36px Georgia";
        const dica=e.duracao>0?"Vou examinar os objetos com a lupa e voltar a fita para comparar.":"Vou examinar os objetos com a lupa.";
        quebrar(g,"Ainda não anotei nada nesta memória.",550).forEach((s,i)=>g.fillText(s,76,262+i*46));
        quebrar(g,dica,545).forEach((s,i)=>g.fillText(s,785,262+i*46));
      }
      cols.forEach((col,n)=>col.forEach(({s,i,j,altura})=>{
        const x=n?785:76,y=262+altura*46;
        if(!j){g.fillStyle="#186568";g.font="bold 30px Arial";g.fillText(String(i+1).padStart(2,"0"),x,y);}
        g.fillStyle=tinta;g.font="36px Georgia";g.fillText(s,x+57,y,510);
      }));
      if(!pagina&&apoio.texto){
        caixa(g,753,216,631,515,18,"#f3e3c3");
        g.fillStyle="#276469";g.font="bold 33px Arial";g.fillText("AJUDA NESTA MEMÓRIA",784,280);
        g.fillStyle=tinta;g.font="bold 38px Georgia";
        quebrar(g,apoio.texto,560).forEach((s,i)=>g.fillText(s,784,353+i*48));
        g.font="30px Arial";
        g.fillText("Só pedidos contam na autonomia.",784,630,555);
        g.fillText("Dicas automáticas são livres.",784,676);
      }
      g.font="bold 32px Arial";
      if(pagina>0){caixa(g,72,754,533,94,18,"#276469");g.fillStyle="#fff1d6";g.fillText("‹   Voltar",112,812);}
      if(pagina+1<total){
        caixa(g,836,754,533,94,18,"#276469");g.fillStyle="#fff1d6";g.textAlign="right";
        const prox=folhas[pagina+1];g.fillText((prox.cap===cap?"Continuar":prox.cap.titulo)+"   ›",1330,812,456);
      }
      if(total>1){g.textAlign="center";g.fillStyle=tinta;g.fillText((pagina+1)+" / "+total,720,811);}
    });
  }
  function rotuloFita(e){
    curso.visible=puxador.visible=e.duracao>0;
    if(e.duracao>0){
      const largura=.40*(1030/1100),x=largura*limitar(e.tempo/e.duracao,0,1);
      curso.scale.x=Math.max(.0001,x);
      curso.position.set((x-largura)/2,.0182,.001);
      puxador.position.set(x-largura/2,.0182,.004);
    }
    const marca=[e.tocando?Math.floor(e.tempo*5):e.tempo.toFixed(1),e.duracao,e.tocando,e.notas.length,modo].join("|");
    if(marca===ultimaFita)return;ultimaFita=marca;
    fita.desenhar((g,w,h)=>{
      caixa(g,4,4,w-8,h-8,29,tinta,ouro);
      if(!e.duracao){
        g.font="bold 44px Arial";g.fillStyle=ouro;g.fillText("INVESTIGAÇÃO",35,86);
        g.font="37px Arial";g.fillStyle="#fff2d5";g.fillText("Sem fita selecionada",480,239,565);
      }else{
        g.fillStyle=ouro;g.font="bold 43px Arial";g.fillText("FITA DO TEMPO",36,66);
        g.fillStyle=ciano;g.font="bold 39px Arial";g.fillText(e.notas.length+(e.notas.length===1?" pista":" pistas"),452,66,234);
        g.textAlign="right";g.fillStyle="#fff1d9";g.fillText(segundos(e.tempo)+" / "+segundos(e.duracao),w-36,66);
        caixa(g,35,104,w-70,13,6,"#7d6786");
        g.fillStyle="#c29e78";
        for(let i=0;i<=e.duracao&&i<60;i++)g.fillRect(34+(w-70)*i/e.duracao,121,3,12);
      }
      g.textAlign="center";
      const a=["Caderno","Lupa","◀ 1 s",e.tocando?"Ⅱ Pausar":"▶ Tocar","1 s ▶"];
      a.forEach((s,i)=>{
        if(i>=2&&!e.duracao)return;
        caixa(g,14+i*216,160,204,140,17,modo===i?ouro:"#493755");
        g.fillStyle=modo===i?tinta:"#fff3d9";g.font="bold 42px Arial";
        g.fillText(s,116+i*216,246,185);
      });
    });
  }
  function acaoXR(maos,e){
    let usando=false;
    for(const d of dedos)d.visible=false;
    for(const m of maos){
      if(!m?.frameReady || m.pegadaInterrompida || m.aguardaSoltura || m.ocupada || m.closed || !m.tip){contatos.delete(m);continue;}
      const anterior=contatos.get(m);
      if(modo===0&&livro.obj.visible){
        livro.obj.worldToLocal(testa.copy(m.tip));
        const u=.5+testa.x/.49,v=.5-testa.y/(.49*920/1440);
        if(Math.abs(testa.z)<.032&&(botaoAjuda(u,v)||(total>1&&u>=0&&u<=1&&v>=.795&&v<=.98))){
          if(anterior===-1)folhear(u,v);
          contatos.set(m,6);usando=true;continue;
        }
      }
      fita.obj.worldToLocal(testa.copy(m.tip));
      const x=testa.x/.40+.5,y=.5-testa.y/(.40*320/1100);
      const toca=x>=0&&x<1&&y>.19&&y<1&&Math.abs(testa.z)<.032&&(e.duracao>0||(x<.4&&y>.47));
      if(x>=0&&x<=1&&y>=0&&y<=1&&testa.z>-.035&&testa.z<.10){
        const d=dedos[m.side==="right"?1:0];
        d.visible=true;d.position.set(testa.x,testa.y,.012);
        d.material.color.set(toca?ouro:ciano);
      }
      if(!toca){contatos.set(m,-1);continue;}
      usando=true;
      const id=y<.47?5:Math.min(4,Math.floor(x*5));
      if(id===5 && (anterior===-1||anterior===5)){
        const alvo=limitar((x-.032)/.936,0,1)*e.duracao;
        if(anterior===-1||Math.abs(e.tempo-alvo)>.012)buscar(alvo);
      }
      else if(anterior===-1)acionar(id,m);
      contatos.set(m,id);
    }
    return usando;
  }
  function examinar(cabeca){
    let leitura=memoria.examinar(raio)||"";
    feixe.visible=false;
    if(!leitura&&cabeca){
      const mira=eixo.set(0,0,-1).applyQuaternion(lupa.quaternion);
      if(mira.dot(raio.ray.direction)>.55){
        const obliqua=mira.dot(raio.ray.direction)<.996;
        raio.set(lupa.position,mira);
        leitura=memoria.examinar(raio)||"";
        feixe.visible=!!leitura&&obliqua;
      }
    }
    aro.material.color.set(leitura?ouro:ciano);
    if(ultimaLeitura===leitura&&legenda.obj.visible)return;
    ultimaLeitura=leitura;
    legenda.desenhar((g,w,h)=>{
      g.fillStyle="#fff0cd";g.font="bold 40px Arial";
      const linhas=quebrar(g,leitura||(eraXR?"Aponte a lupa ou olhe pelo aro.":"Mova a lupa sobre os objetos."),w-68);
      const passo=Math.min(49,166/linhas.length),altura=passo*linhas.length+46;
      caixa(g,4,(h-altura)/2,w-8,altura,24,"#241930f5",leitura?ouro:ciano);
      g.fillStyle="#fff0cd";g.textAlign="center";
      g.font="bold "+Math.ceil(passo*.81)+"px Arial";
      linhas.forEach((s,i)=>g.fillText(s,w/2,h/2+(i-(linhas.length-1)/2+.28)*passo,w-68));
    });
    legenda.obj.visible=true;
  }
  function atualizar(dt,cabeca,direcao,maos=[]){
    if(fim||!ativo)return false;
    grupo.visible=true;
    const xr=!!renderer.xr.isPresenting;
    if(xr!==eraXR){if(modo>=0)acionar(modo);contatos.clear();eraXR=xr;}
    const e=memoria.estado();
    if(pc.nav.hidden!==xr)pc.nav.hidden=xr;
    fita.obj.visible=xr;
    let contato=false;
    if(xr){
      eixo.copy(direcao).setY(0);
      if(eixo.lengthSq()>.025)base.setFromRotationMatrix(matriz.lookAt(ponto.set(0,0,0),eixo.normalize(),cima));
      fita.obj.position.set(-.16,-.315,-.455).applyQuaternion(base).add(cabeca);
      fita.obj.lookAt(cabeca);rotuloFita(e);contato=acaoXR(maos,e);
    }else pc.mostrar(e,modo);
    livro.obj.visible=modo===0;
    lupa.visible=modo===1;
    if(modo!==1)legenda.obj.visible=false;
    if(modo===0){
      desenharLivro(e,xr);
      livro.obj.position.copy(cabeca).addScaledVector(direcao,.51);
      if(xr)livro.obj.position.set(0,-.015,-.48).applyQuaternion(base).add(cabeca);
      livro.obj.lookAt(cabeca);
      livro.obj.scale.setScalar(xr?1:Math.min(1.38,camera.aspect*1.12));
    }
    if(modo===1){
      if(xr){
        const m=escolhida;
        if(!m?.frameReady||!maos.includes(m)||m.pegadaInterrompida){lupa.visible=legenda.obj.visible=false;return contato;}
        lupa.quaternion.copy(m.mira??m.quat);
        lupa.position.set(0,.11,-.035).applyQuaternion(lupa.quaternion).add(m.palma??m.midpoint);
        raio.set(lupa.position,eixo.subVectors(lupa.position,cabeca).normalize());
      }else{
        camera.updateWorldMatrix(true,false);raio.setFromCamera(cursor,camera);
        camera.getWorldQuaternion(lupa.quaternion);
        // Distância ao plano da tela constante. O aro mantém o tamanho nas bordas.
        raio.ray.at(.39/Math.max(.25,raio.ray.direction.dot(direcao)),lupa.position);
        raio.ray.origin.copy(lupa.position);
      }
      legenda.obj.position.copy(cabeca).addScaledVector(direcao,.52);
      if(xr){
        legenda.obj.position.y+=.17;
        legenda.obj.lookAt(cabeca);legenda.obj.scale.setScalar(1);
      }else{
        // A leitura passa para o lado oposto da lente sem oscilar junto ao centro.
        if(cursor.y<.13)leituraAcima=true;
        if(cursor.y>.30)leituraAcima=false;
        legenda.obj.position.add(ponto.set(0,leituraAcima ? .184 : -.176,0).applyQuaternion(lupa.quaternion));
        legenda.obj.quaternion.copy(lupa.quaternion);
        legenda.obj.scale.setScalar(Math.min(1.1,camera.aspect*1.76));
      }
      examinar(xr?cabeca:null);
    }
    return xr&&(contato||modo>=0);
  }
  function visivel(sim){
    if(fim)return;
    if(!sim){
      if(modo>=0)acionar(modo);
      pc.nav.hidden=true;grupo.visible=false;contatos.clear();
    }
    ativo=!!sim;
  }
  return {atualizar,visivel,clicar(ray){
    if(fim||!ativo||renderer.xr.isPresenting||modo<0)return false;
    if(modo===0){
      const uv=ray.intersectObject(livro.obj,false)[0]?.uv;
      if(!uv||!folhear(uv.x,1-uv.y))acionar(0);
    }
    else {raio.ray.copy(ray.ray);examinar();}
    return true;
  },encerrar(){
    if(fim)return;fim=true;
    controle.abort();pc.nav.remove();grupo.removeFromParent();contatos.clear();
    grupo.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();});
    delete canvas.dataset.ferramenta;
    delete canvas.dataset.paginaCaderno;
  }};
}
