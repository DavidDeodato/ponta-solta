import * as T from "../../../demo/assets/three.module.min.js";

// Textura local à peça. A tela HTML e a árvore da câmera continuam intactas.
function papel(nome, largura, altura, ordem) {
  const papel = document.createElement("canvas");
  papel.width = largura; papel.height = altura;
  const tinta = papel.getContext("2d");
  const mapa = new T.CanvasTexture(papel);
  mapa.colorSpace = T.SRGBColorSpace;
  const malha = new T.Mesh(new T.PlaneGeometry(), new T.MeshBasicMaterial({
    map:mapa, transparent:true, depthWrite:false, depthTest:false, toneMapped:false, fog:false
  }));
  malha.name = nome; malha.renderOrder = ordem;
  malha.visible = false;
  return { malha, tinta, mapa };
}

function caixa(ctx,x,y,w,h,r,cor) {
  ctx.fillStyle = cor;
  ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fill();
}

function minutos(s) {
  return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
}

function imprimirTempo({tinta:g,mapa},segundos,fracao) {
  // O arco encolhe, sem piscar nem depender da distinção de cor.
  g.clearRect(0,0,440,156);
  caixa(g,3,3,434,150,34,"rgba(32,22,41,.94)");
  const cor=fracao<.35?"#ff987e":"#eddaca";
  g.lineWidth=10; g.lineCap="round";
  g.strokeStyle="#604650";
  g.beginPath();g.arc(74,78,42,0,Math.PI*2);g.stroke();
  g.strokeStyle=cor;
  g.beginPath();g.arc(74,78,42,-Math.PI/2,Math.PI*(2*fracao-.5));g.stroke();
  g.beginPath();g.moveTo(74,54);g.lineTo(74,78);g.lineTo(90,87);g.stroke();
  g.textAlign="center";
  g.fillStyle=cor;g.font="bold 29px sans-serif";g.fillText("TEMPO RESTANTE",276,47,264);
  g.font="bold 84px Consolas, monospace";g.fillStyle="#fff6e8";
  g.fillText(minutos(segundos),276,124,268);
  mapa.needsUpdate=true;
}

function imprimirPausa({tinta:g,mapa},estado,xr) {
  g.clearRect(0,0,864,408);
  caixa(g,5,5,854,398,42,"#2b2036");
  caixa(g,11,11,842,386,37,"#715360");
  caixa(g,15,15,834,378,34,"#221929");
  g.textAlign="center";
  g.font="bold 60px Georgia, serif";g.fillStyle="#ffeddb";
  g.fillText("Tempo esgotado",432,98,780);
  const p=estado.pistas??0, f=estado.falhas??0;
  g.font="40px sans-serif";g.fillStyle="#f0d8d2";
  const anotacoes=p+f>0 ? "Você mantém "+p+(p===1?" pista":" pistas")+" e "+f+(f===1?" falha.":" falhas.")
    : "Seu caderno fica como está.";
  g.fillText(anotacoes,432,165,762);
  caixa(g,65,212,734,140,30,"#ffcf78");
  g.fillStyle="#2b1d29";g.font="bold 52px sans-serif";
  g.fillText(xr?"Toque para restaurar":"Clique para restaurar",432,300,686);
  mapa.needsUpdate=true;
}

const frente=new T.Vector3(0,0,1);
const cima=new T.Vector3(0,1,0);
const medidaBotao={x:367/864, y:(204-282)/408, h:70/408};

export function criarTempo(raiz,camera,renderer) {
  const tempo=papel("Tempo da memória",440,156,16);
  const pausa=papel("Restaurar memória",864,408,115);
  const mostrador=tempo.malha, placa=pausa.malha;
  raiz.add(mostrador,placa);
  mostrador.raycast=()=>{};
  const desvio=new T.Vector3(), direita=new T.Vector3(), alta=new T.Vector3(), local=new T.Vector3();
  const matriz=new T.Matrix4(), norm=new T.Vector3(), hits=[];
  const armadas=new Set();
  let segundo=-1, ultimaXR, larguraPC;

  function enquadrar(obj,cabeca,dir,dist,x,y,largura,aspecto) {
    direita.crossVectors(dir,cima);
    if(direita.lengthSq()<.0001) direita.set(1,0,0);
    direita.normalize();alta.crossVectors(direita,dir).normalize();
    obj.position.copy(cabeca).addScaledVector(dir,dist).addScaledVector(direita,x).addScaledVector(alta,y);
    obj.scale.set(largura,largura/aspecto,1);
    norm.copy(dir).negate();
    obj.quaternion.setFromRotationMatrix(matriz.makeBasis(direita,alta,norm));
    obj.updateWorldMatrix(true,false);
  }

  function perdeu(obj,cabeca,dir,distMin,distMax,cosseno) {
    desvio.subVectors(obj.position,cabeca);
    const d=desvio.length();
    return d<distMin || d>distMax || desvio.dot(dir)<d*cosseno ||
      norm.copy(frente).applyQuaternion(obj.quaternion).dot(dir)>-.46;
  }

  function contar(cabeca,dir,restante,total) {
    const s=Math.ceil(restante);
    if(segundo!==s){imprimirTempo(tempo,s,restante/total);segundo=s}
    const xr=!!renderer?.xr?.isPresenting;
    if(!xr) {
      const h=Math.tan(camera.fov*Math.PI/360), l=h*camera.aspect;
      // O cabeçalho do café tem um degradê escuro. Reservar o canto inferior
      // oposto ao caderno, acima da navegação, sem invadir a mira central.
      const largura=Math.min(.49*h,l*.59);
      enquadrar(mostrador,cabeca,dir,1,l-.61*largura,-h*.37,largura,440/156);
    } else if(!mostrador.visible || !ultimaXR || perdeu(mostrador,cabeca,dir,.72,1.9,.51)) {
      // O visor XR é um ponto fixo do ambiente. Uma virada completa o recupera.
      // Acima do corredor entre as mãos, que o controle em repouso pode ocupar.
      enquadrar(mostrador,cabeca,dir,1.18,.09,.53,.39,440/156);
    }
    mostrador.material.depthTest=xr;
    mostrador.visible=true;
    ultimaXR=xr;
  }

  function oferecer(cabeca,dir,estado) {
    const xr=!!renderer?.xr?.isPresenting;
    const largura=xr?.32:Math.min(1,camera.aspect/.8)*.30;
    if(!placa.visible || ultimaXR!==xr)imprimirPausa(pausa,estado,xr);
    if(!placa.visible || ultimaXR!==xr || larguraPC!==largura ||
       perdeu(placa,cabeca,dir,.31,.65,xr?.67:.91)){
      const x=xr?0:largura*.195;
      enquadrar(placa,cabeca,dir,.47,x,-.041,largura,864/408);
      armadas.clear();
    }
    larguraPC=largura;ultimaXR=xr;
    mostrador.visible=false;placa.visible=true;
  }

  function dentro(p,folga=0) {
    placa.worldToLocal(local.copy(p));
    return Math.abs(local.x)<medidaBotao.x+folga && Math.abs(local.y-medidaBotao.y)<medidaBotao.h+folga &&
      Math.abs(local.z)<.036+folga*.18;
  }

  function toque(maos=[]) {
    for(const chave of armadas)if(chave>=maos.length)armadas.delete(chave);
    for(let i=0;i<maos.length;i++){
      const h=maos[i];
      if(!h?.frameReady || h.closed || h.aguardaSoltura || !h.tip){
        armadas.delete(i);continue;
      }
      if(!dentro(h.tip,.07))armadas.add(i);
      else if(armadas.has(i) && dentro(h.tip,.024))return true;
    }
    return false;
  }

  function clicou(raycaster) {
    hits.length=0;
    if(!placa.visible || !raycaster?.intersectObject)return false;
    const hit=raycaster.intersectObject(placa,false,hits)[0];
    return !!hit && dentro(hit.point);
  }

  function limpar() {
    armadas.clear();segundo=-1;
    mostrador.visible=placa.visible=false;
  }
  return {contar,oferecer,toque,clicou,limpar};
}
