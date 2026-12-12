import * as T from "../../demo/assets/three.module.min.js";

// As duas ruas dividem a mesma prancha. A luz refletida é pintada em coordenadas
// do chão e acompanha cada poste, sem capturar a cena novamente em cada olho.
const POSTES = [-12.5, -6.35, -2.95, 6.95, 12.6];
const LADO = 1024;
let prancha;

function sorteio(semente) {
  return () => {
    semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0;
    return semente / 4294967296;
  };
}

function degrade(c, y, h, cores) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  cores.forEach((cor, i) => g.addColorStop(i / (cores.length - 1), cor));
  return g;
}
function brilho(c, x, y, r, cor) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, cor); g.addColorStop(1, "rgba(255,164,105,0)");
  c.fillStyle = g;
  c.fillRect(x-r, y-r, 2*r, 2*r);
}

// Faixas de reflexo com contornos descontínuos, juntas, respingos e guias.
const linha = z => 256 - z * 256 / 10;
function pintarRua(c, rnd) {
  c.save(); c.beginPath(); c.rect(0, 0, LADO, 256); c.clip();
  c.fillStyle = degrade(c, 0, 256, ["#574660","#898298","#4d455e","#665e80","#37334d","#8c849d","#5a526d"]);
  c.fillRect(0, 0, LADO, 256);
  const fundo = linha(6.60), frente = linha(2.32);
  c.fillStyle = degrade(c, fundo, frente-fundo, ["#373149","#504866","#645977","#3f354d"]);
  c.fillRect(0, fundo, LADO, frente-fundo);
  for (let y=0; y<fundo; y+=18) {
    c.fillStyle = "#39314790"; c.fillRect(0,y,LADO,1);
    for(let x=9; x<LADO; x+=29) c.fillRect(x,y,1,Math.min(18,fundo-y));
    c.fillStyle = "#ede4fa68"; c.fillRect(0,y+1,LADO,.8);
  }
  for (let i=0; i<1400; i++) {
    c.fillStyle = i%2 ? "#fdcdd323" : "#2b1f451f";
    c.fillRect(rnd()*LADO,rnd()*256,1+rnd()*23,.4+rnd()*1.7);
  }
  for (const centro of [...POSTES,-8,1.15,3.9,8.3,15.5]) {
    const x = (19-centro)*LADO/38, poste = POSTES.includes(centro);
    c.save(); c.translate(x,poste?126:69); c.scale(.33,1);
    brilho(c,0,0,poste?126:98,poste?"#fc9558b0":"#ffae7f88"); c.restore();
    for (let j=0; j<190; j++) {
      const y = 15 + rnd()*(poste?238:141), d = rnd()-.5;
      c.fillStyle = Math.abs(d)<.19 ? "#ffd79a" : "#fda28b";
      c.globalAlpha = (1-Math.abs(d))*rnd()*(poste?1:.74);
      c.fillRect(x+d*(15+y*.1)+rnd()*6-5, y, 1+rnd()*10, .4+rnd()*1.6);
    }
    c.globalAlpha = 1;
  }
  for(let i=0; i<140; i++) {
    c.strokeStyle = i%3?"#dac7ef65":"#ffdeaf61"; c.lineWidth = .72;
    c.beginPath(); c.arc(rnd()*LADO, rnd()*frente, .8+rnd()*2, 0, 5+rnd()); c.stroke();
  }
  c.restore();

  // Uma faixa do atlas se repete a cada 3,8 m. As juntas próximas da janela
  // conservam mais definição que os reflexos, que atravessam várias placas.
  c.save(); c.translate(7,830); c.beginPath(); c.rect(0,0,380,180); c.clip();
  for(let i=0; i<15; i++) {
    const x=i%5*76,y=Math.floor(i/5)*60;
    c.fillStyle=i%3?"#32294c24":"#ddd9ff0d"; c.fillRect(x,y,76,60);
    c.fillStyle="#3c334de0"; c.fillRect(x,y,1.4,60); c.fillRect(x,y,76,1.6);
    c.fillStyle="#ede0ee7f"; c.fillRect(x+1.5,y,1,60); c.fillRect(x,y+2,76,1);
  }
  for(let i=0; i<1150; i++) {
    c.fillStyle=i%3?"#35344f34":"#ffd9c855";
    c.fillRect(rnd()*380,rnd()*180,.8+rnd()*3,.4+rnd());
  }
  for(let i=0; i<22; i++) {
    const x=rnd()*380,y=rnd()*180,r=1.5+rnd()*4;
    c.strokeStyle="#dbd5fa85"; c.lineWidth=.8;
    c.beginPath(); c.arc(x,y,r,0,5.8); c.stroke();
    if (i%3===0) { c.beginPath(); c.arc(x,y,r+2,1.1,6); c.stroke(); }
  }
  c.restore();
}

function interiorLoja(c, tipo, rnd) {
  if (tipo===0) {
    for (const y of [68,101]) {
      for(let x=0; x<245; x+=6) {
        const h=9+14*rnd();
        c.fillStyle=["#774958","#613b50","#aa6057","#64435b","#a28378"][Math.floor(5*rnd())];
        c.fillRect(x,y-h,5,h); c.fillStyle="#edb97973"; c.fillRect(x,y-5,5,1);
      }
      c.fillStyle="#4c354b"; c.fillRect(0,y,250,4);
    }
  } else if (tipo===1) {
    c.fillStyle="#403b595c";
    for(let y=2; y<98; y+=6) c.fillRect(0,y,250,2);
    c.fillStyle="#524260"; c.fillRect(0,96,250,7);
  } else if (tipo===2) {
    for(const x of [14,44,91,124,146,189,231]) {
      const y=49+rnd()*30;
      c.fillStyle="#804651"; c.fillRect(x-10,82,20,20);
      c.fillStyle="#494252"; c.fillRect(x-2,y,4,39);
      for(let j=0;j<17;j++) {
        c.fillStyle=["#386064","#505857","#838660","#715861","#dd8769"][j%5];
        c.beginPath(); c.ellipse(x+rnd()*29-14,y+rnd()*23-7,4,7,rnd()*3,0,Math.PI*2); c.fill();
      }
    }
  } else {
    for(const [i,x] of [26,80,135,190,236].entries()) {
      const y=36+i%2*4;
      c.fillStyle="#573a55"; c.fillRect(x-15,y,30,35);
      c.fillStyle=["#edcc98","#9cb7ae","#c17668","#efc587","#97859e"][i];
      c.fillRect(x-14,y+1,28,33);
      c.fillStyle=i%2?"#ffd89c":"#fa9769";
      c.beginPath();c.arc(x+3,y+11,6,0,Math.PI*2);c.fill();
      for(let k=0;k<3;k++){
        c.fillStyle=["#936271","#5c6177","#464457"][k];c.beginPath();
        c.moveTo(x-14,y+24);c.lineTo(x-14,y+14+3*k);
        c.lineTo(x-6+k*6,y+8+k*6);c.lineTo(x+14,y+19-2*k);c.lineTo(x+14,y+24);c.fill();
      }
      c.textAlign="center";c.fillStyle="#472f41";c.font="bold 5px Georgia";
      c.fillText(["SANTOS","SERRA","BRÁS","LUZ","RIO"][i],x,y+31,25);
    }
    for(let j=0;j<12;j++){
      const x=j*21+2;
      for(let k=0;k<3+j%3;k++){
        c.fillStyle=["#995265","#624557","#986967","#3e555b"][(j+k)%4];
        c.fillRect(x,96-k*4,18,4);
        c.fillStyle="#ffdbac";c.fillRect(x+1,97-k*4,17,2);
      }
    }
  }
}

function pintarFachadas(c, rnd) {
  const tipos = ["SEBO", "ARMARINHO", "FLORES", "PAPELARIA"];
  tipos.forEach((nome,i) => {
    const x=512*(i%2)+6, acesa=i!==1;
    c.save(); c.translate(x,260+154*Math.floor(i/2));c.scale(2,1.31);
    c.save(); c.beginPath(); c.rect(0,0,250,113); c.clip();
    c.fillStyle = degrade(c,0,113,acesa?["#664054","#ad6260","#eea36f","#885365"]:["#4b405c","#6c6079","#8a7c96","#564459"]);
    c.fillRect(0,0,250,113);
    for (const px of [[35,126,212],[],[67,175],[55,114,175]][i]) {
      c.fillStyle="#4c354a"; c.fillRect(px,0,1.6,24);
      brilho(c,px,32,43,"#ffba6e");
      c.fillStyle="#ffe4a4"; c.fillRect(px-8,23,16,4);
      c.fillStyle="#583449"; c.fillRect(px-5,18,10,5);
      c.fillRect(px-9,21,18,3);
    }
    interiorLoja(c,i,rnd);
    c.fillStyle="#49364c"; c.fillRect(0,101,250,12);
    c.fillStyle="#b1bce340";
    for (const a of [16,37,166]) {
      c.beginPath(); c.moveTo(a,113); c.lineTo(a+29,0); c.lineTo(a+41,0); c.lineTo(a+12,113); c.fill();
    }
    c.restore();
    c.restore();
    c.save();c.translate(0,568+i*28);
    c.fillStyle=["#573a54","#4a4361","#9a5360","#375565"][i];
    c.fillRect(0,0,LADO,26);
    if(i===2) {
      c.fillStyle="#daab92";
      for(let j=0; j<LADO; j+=150) c.fillRect(j,0,75,26);
    } else {
      c.translate(512,0);c.scale(1.54,1);
      c.fillStyle="#ffddaf"; c.font="bold 19px Georgia"; c.textAlign="center";
      c.fillText(nome.split("").join(" "),0,20);
      for(const x of [-289,108])c.fillRect(x,13,181,.8);
    }
    c.restore();
  });
  for(let i=0; i<6; i++) {
    const x=6+i*64;
    c.fillStyle=degrade(c,688,128,i<3?["#383453","#695877","#514056"]:["#b26563","#ffc77c","#ffc380","#af6c67"]);
    c.fillRect(x,688,56,128);
    c.fillStyle=i<3?"#433653":"#864153a8";
    if(i%3===0) for(let y=693; y<814; y+=9) c.fillRect(x,y,56,3);
    else { c.fillRect(x,688,8,128); c.fillRect(x+48,688,8,128); c.fillRect(x,725,56,5); }
  }
  // Prédios mais distantes. As fileiras continuam abaixo da cobertura dos sobrados.
  for(let i=0; i<2; i++) {
    const x=736+i*142;
    c.fillStyle=degrade(c,680,332,[i?"#756a91":"#837696","#a5879f"]);
    c.fillRect(x,680,136,332);
    for(let j=0; j<5; j++)for(let k=0; k<16; k++) {
      c.fillStyle=rnd()<.34?"#ffca92b0":"#5c51755e";
      c.fillRect(x+10+j*25,692+k*20,11,8);
    }
  }
  // Luminária da calçada oposta. Reserva uma margem transparente para o halo.
  c.save(); c.translate(402,680);
  c.fillStyle="#372f49"; c.fillRect(127,55,10,267); c.fillRect(122,259,20,63);
  c.fillRect(119,304,26,18); c.fillRect(117,317,30,6);
  brilho(c,204,80,100,"#ffab67e0"); brilho(c,204,80,57,"#ffba64eb");
  c.strokeStyle="#372f49"; c.lineWidth=7;
  c.beginPath(); c.arc(168,59,36,Math.PI,2*Math.PI); c.stroke();
  c.fillStyle="#473041";
  c.beginPath(); c.arc(204,78,23,Math.PI,Math.PI*2); c.fill();
  c.fillStyle="#ffe69f"; c.beginPath(); c.ellipse(204,78,23,6,0,0,Math.PI*2); c.fill();
  c.restore();
}

function mapaDaRua() {
  if (!prancha) {
    const tela=document.createElement("canvas"), rnd=sorteio(29);
    // O espaço do céu antigo agora serve a quatro fachadas e letreiros de perto.
    tela.width=tela.height=LADO*1.5;
    const c=tela.getContext("2d");
    c.scale(1.5,1.5);
    pintarRua(c,rnd); pintarFachadas(c,rnd);
    prancha=new T.CanvasTexture(tela); prancha.colorSpace=T.SRGBColorSpace;
    prancha.anisotropy=4;
  }
  return prancha;
}

// No sistema local de cada quadra, +X fica à esquerda de quem olha pela janela.
function lote() {
  const pos=[], uv=[], indices=[];
  function faixa(x,w,y0,y1,z0,z1,u,v,du,dv) {
    const a=pos.length/3, l=x+w/2, r=x-w/2;
    pos.push(l,y0,z0, r,y0,z0, r,y1,z1, l,y1,z1);
    const t=1-v/LADO, b=t-dv/LADO;
    uv.push(u/LADO,b,(u+du)/LADO,b,(u+du)/LADO,t,u/LADO,t);
    indices.push(a,a+1,a+2, a,a+2,a+3);
  }
  return {
    frente(x,y,z,w,h,...tex) { faixa(x,w,y-h/2,y+h/2,z,z,...tex); },
    piso(y,perto,longe,x=0,w=38) { faixa(x,w,y,y,perto,longe,0,linha(longe),LADO*w/38,linha(perto)-linha(longe)); },
    lajotas(x) { faixa(x,3.8,.013,.013,0,2.25,7,830,380,180); },
    adicionar(p,nome,transparente=false) {
      const geo=new T.BufferGeometry();
      geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
      geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2)); geo.setIndex(indices);
      const m=new T.Mesh(geo,new T.MeshBasicMaterial({map:mapaDaRua(),transparent:transparente,depthWrite:!transparente}));
      m.name=nome; p.add(m);
    }
  };
}

function garoa(p, direcao) {
  const rnd=sorteio(81+direcao), pos=[], uv=[], cor=[];
  for(let i=0; i<430; i++) {
    const x=rnd()*22-11, y=rnd()*6, z=.53+rnd()*6.1;
    const h=.07+.13*rnd(), r=.005+.005*rnd(), v=3+Math.floor(3*rnd());
    pos.push(x-r,y,z, x+r,y,z, x+.12*h,y+h,z);
    uv.push(v,y, v,y, v,y);
    cor.push(.96,.86,.96,.46, .96,.86,.96,.46, .96,.86,.96,0);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geo.setAttribute("color",new T.Float32BufferAttribute(cor,4));
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,
    forceSinglePass:true,depthWrite:false,opacity:.63});
  const tempo={value:0};
  mat.onBeforeCompile=shader=>{
    shader.uniforms.tempoGaroa=tempo;
    shader.vertexShader="uniform float tempoGaroa;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\ntransformed.y += mod(uv.y - tempoGaroa * uv.x, 6.0) - uv.y;");
  };
  mat.customProgramCacheKey=()=>"garoa-rua-v1";
  const m=new T.Mesh(geo,mat);
  m.name="Garoa sobre a rua";
  m.onBeforeRender=()=>{ tempo.value=performance.now()*.001%6; };
  p.add(m);
}

// As folhas usam o lote estático já existente da quadra. Cada uma das três
// massas da copa ganha volumes menores para quebrar o contorno visto de perto.
const ramo = new T.IcosahedronGeometry(1,0);
function folhagem(rua, copas, rnd) {
  const tons=["#8d9c76","#94a77c","#768c79"].map(color=>new T.MeshLambertMaterial({color}));
  const ramos=[[-.61,.30,-.27],[.51,.43,-.32],[.04,-.19,-.66]];
  for(const copa of copas) {
    const {x:w,y:h,z:d}=copa.scale;
    copa.scale.multiplyScalar(.76);
    copa.rotation.z=rnd()*.55-.275;
    ramos.forEach(([x,y,z],i)=>{
      const m=new T.Mesh(ramo,tons[i]);
      m.position.copy(copa.position);
      m.position.x+=w*x; m.position.y+=h*y; m.position.z+=d*z;
      m.rotation.set(rnd(),rnd(),rnd());
      m.scale.set(w*(.28+rnd()*.13),h*.46,d*.37);
      rua.add(m);
    });
  }
}

export function ruaChuvosa(rua,direcao) {
  const arte=new T.Group(), cidade=lote(), luzes=lote(), rnd=sorteio(119+direcao);
  arte.name="Rua da Estação ao entardecer";
  arte.userData.arteLivre=true;
  cidade.piso(.010,0,2.25); cidade.piso(-.113,2.39,6.54); cidade.piso(.003,6.66,9.85);
  if(direcao>0)for(const s of [-1,1])cidade.piso(-.113,2.39,6.54,s*27.75,17.5);
  // O céu contínuo contorna as duas quadras e a rua acessível.
  for(let i=0; i<10; i++) luzes.lajotas((i-4.5)*3.8);
  for(const x of POSTES) luzes.frente(x+.41,1.58,direcao>0?8.61:6.88,3.12,3.16,405,682,319,322);

  const copas=[];
  let loja=0, torre=0;
  for (const o of rua.children) {
    const {x,y,z}=o.position;
    if(o.isGroup && z>7) {
      const tipo=(loja++ + (direcao>0?2:0))%4;
      o.position.z+=1.22;
      const largura=o.children[0].scale.x;
      cidade.frente(x-.1,.80,o.position.z-.096,largura-.54,1.57,8+(tipo%2)*512,261+154*Math.floor(tipo/2),496,146);
      cidade.frente(x,1.71,o.position.z-.512,largura-.32,.139,5,569+tipo*28,1014,24);
      for(const janela of o.children) {
        if(janela.scale.x!==.44 || janela.scale.y!==.91)continue;
        const k=Math.floor(rnd()*6);
        cidade.frente(x+janela.position.x,janela.position.y,o.position.z-.133,.436,.903,8+k*64,690,52,124);
      }
    } else if(o.isGroup && z===4.45) {
      o.rotation.y=Math.PI/2;
      o.children.forEach((faixa,i)=>{
        faixa.position.x=(i-2.5)*.64;
        faixa.scale.set(.33,.006,1.92);
      });
    } else if(direcao>0 && z===4.56 && Math.abs(x-4.23)<1) {
      o.position.y=-.13;
    } else if(o.isMesh && z>11) {
      o.position.z+=4.2;
      o.position.y*=.76;
      if(o.scale.y>1) {
        o.scale.y*=.76; o.scale.x*=.78;
        cidade.frente(x,o.position.y,o.position.z-o.scale.z/2-.032,o.scale.x,o.scale.y,738+142*(torre++%2),682,132,328);
      }
    } else if(o.isMesh && y>.02) {
      // Nas vistas da mesa e do balcão, o tronco e o poste coincidiam com
      // o chapéu. Os dois postes e seus cabos se deslocam como um conjunto.
      if(z>1.8 && z<2.25 && (y>4 || (y===2.5 && z===2.04))) o.position.x+=1.65;
      if(direcao<0 && x>3.5 && x<5 && z>1.5 && z<2.25) o.position.x+=2.97;
      if(direcao<0 && x>-1.7 && x<0 && z>6.6 && z<7.4) o.position.x-=3.28;
      if(o.geometry.type==="IcosahedronGeometry") copas.push(o);
    }
  }
  folhagem(rua,copas,rnd);
  cidade.adicionar(arte,"Vitrines, garoa no asfalto e horizonte");
  luzes.adicionar(arte,"Postes da calçada oposta",true);
  garoa(arte,direcao);
  rua.add(arte);
}
