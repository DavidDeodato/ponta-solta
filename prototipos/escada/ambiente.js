import * as T from "../../demo/assets/three.module.min.js";

// A escada usa as coordenadas da reconstituição, em metros.
// O tempo da chuva é contínuo e a minuteria é comandada pela lembrança.
export function criarAmbiente(raiz) {
  let s = 1147;
  const rand = () => ((s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296);
  function por(obj,x,y,z) {
    obj.position.set(x,y,z);
    if (obj.isSprite || obj.isLine) obj.raycast = () => {};
    raiz.add(obj);
    return obj;
  }
  function textura(w,h,desenhar) {
    const c = document.createElement("canvas");
    c.width=w;
    c.height=h;
    desenhar(c.getContext("2d"),w,h);
    const t = new T.CanvasTexture(c);
    t.anisotropy=4;
    t.colorSpace=T.SRGBColorSpace;
    return t;
  }
  function desgaste(g,w,h,n) {
    for (let i=0;i<n;i++) {
      g.fillStyle = i%3 ? "#27172d24" : "#fff1cd35";
      g.fillRect(rand()*w,rand()*h,.45+rand()*2,.4+rand()*1.5);
    }
  }

  // Agrupa os sólidos estáticos com cor por vértice em uma só chamada de desenho.
  const caixa = new T.BoxGeometry(), cilindro = new T.CylinderGeometry(1,1,1,10);
  const p = [], n = [], c = [], indices = [];
  const v = new T.Vector3(), eixo = new T.Vector3(0,1,0);
  const cor = new T.Color(), m = new T.Matrix4(), normal = new T.Matrix3();
  const q = new T.Quaternion(), origem = new T.Vector3(), escala = new T.Vector3();
  function juntar(geo,tinta) {
    m.compose(origem,q,escala);
    normal.getNormalMatrix(m);
    cor.set(tinta);
    const base = p.length/3;
    for (const i of geo.index.array) indices.push(i+base);
    for (let i=0;i<geo.attributes.position.count;i++) {
      v.fromBufferAttribute(geo.attributes.position,i).applyMatrix4(m);
      p.push(v.x,v.y,v.z);
      v.fromBufferAttribute(geo.attributes.normal,i).applyNormalMatrix(normal);
      n.push(v.x,v.y,v.z);
      c.push(cor.r,cor.g,cor.b);
    }
  }
  function bloco(tinta,x,y,z,w,h,d,rz=0,ry=0) {
    origem.set(x,y,z);
    escala.set(w,h,d);
    q.setFromEuler(new T.Euler(0,ry,rz));
    juntar(caixa,tinta);
  }
  function tubo(tinta,r,...pontos) {
    for(let i=1;i<pontos.length;i++) {
      const a=pontos[i-1], b=pontos[i];
      v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
      escala.set(r,v.length()+.001,r);
      origem.fromArray(a).addScaledVector(v,.5);
      q.setFromUnitVectors(eixo,v.normalize());
      juntar(cilindro,tinta);
    }
  }
  const plano = new T.PlaneGeometry();
  function face(mat,x,y,z,w,h,ry=0,rx=0) {
    const obj=por(new T.Mesh(plano,mat),x,y,z);
    obj.rotation.set(rx,ry,0);
    obj.scale.set(w,h,1);
    return obj;
  }
  const fosco = map => new T.MeshLambertMaterial({map});
  const claro = map => new T.MeshBasicMaterial({map});
  const ferro=0x382f43, cobre=0xa15e48, tinta=0x355465, metal=0x696173;
  const pedra=0x958188, borda=0xd99851;

  // Sombras de contato e luz filtrada pela janela. Um lote por textura,
  // sempre atrás dos elementos transparentes da investigação.
  function manchas(mat,projetar) {
    const pos=[],uv=[],corRGBA=[],idx=[];
    function quad(parede,x,y,z,w,h,tom=0xffffff,alfa=1) {
      const base=pos.length/3;
      cor.set(tom);
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) {
        const dx=(u-.5)*w, dy=(v-.5)*h;
        const X=x+(parede==="E"||parede==="D"?0:dx);
        const Y=y+(parede==="P"?0:dy);
        const Z=z+(parede==="P"?-dy:parede==="E"?-dx:parede==="D"?dx:0);
        pos.push(X,Y,Z);
        if(projetar)uv.push((X+.88*(Z+3.8)-.19)/1.6,(Y+.36*(Z+3.8)-1.03)/2.23);
        else uv.push(u,v);
        corRGBA.push(cor.r,cor.g,cor.b,alfa);
      }
      idx.push(base,base+1,base+2,base,base+2,base+3);
    }
    function concluir() {
      const geo=new T.BufferGeometry();
      geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
      geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
      geo.setAttribute("color",new T.Float32BufferAttribute(corRGBA,4));
      geo.setIndex(idx);
      const obj=por(new T.Mesh(geo,mat),0,0,0);
      obj.renderOrder=projetar?-5:-4;
      obj.raycast=()=>{};
    }
    return {quad,concluir};
  }
  const penumbra=textura(128,128,(g,w,h)=>{
    const rad=g.createRadialGradient(64,64,0,64,64,63);
    rad.addColorStop(0,"#fff");
    rad.addColorStop(.25,"#ffffffbd");
    rad.addColorStop(.56,"#ffffff49");
    rad.addColorStop(1,"#ffffff00");
    g.fillStyle=rad;g.fillRect(0,0,w,h);
  });
  const contato=manchas(new T.MeshBasicMaterial({
    map:penumbra,vertexColors:true,transparent:true,depthWrite:false
  }));
  const escuro=0x1b1328;
  const sombra=(x,y,z,w,d,a)=>contato.quad("P",x,y+.0015,z,w,d,escuro,a);

  // Reboco e meia parede de azulejo. A textura é compartilhada, com
  // coordenadas em metros para as juntas continuarem nos cantos.
  const reboco=textura(768,768,(g,w,h)=>{
    const fundo=g.createLinearGradient(0,0,0,h);
    fundo.addColorStop(0,"#7e6978");
    fundo.addColorStop(.22,"#cdb1a3");
    fundo.addColorStop(.56,"#b8a7a9");
    fundo.addColorStop(1,"#4a4954");
    g.fillStyle=fundo; g.fillRect(0,0,w,h);
    for(let i=0;i<340;i++){
      g.fillStyle=i%2?"#46394d0a":"#ffdad10b";
      g.fillRect(rand()*w,rand()*h,rand()*78,rand()*130);
    }
    g.fillStyle="#393945"; g.fillRect(0,438,w,330);
    for(let j=0;j<8;j++)for(let i=-1;i<17;i++){
      const x=i*48+24*(j%2),y=441+j*36;
      g.fillStyle=["#527276","#46656d","#4e6c73","#557378","#48646f"][Math.floor(rand()*5)];
      g.fillRect(x,y,46,34);
      g.fillStyle="#bfd4ca40"; g.fillRect(x+1,y+1,44,1.5);
      g.fillStyle="#37273c55"; g.fillRect(x+1,y+32,45,2);
    }
    g.fillStyle="#805258"; g.fillRect(0,419,w,12);
    g.fillStyle="#d68e5a"; g.fillRect(0,431,w,5);
    for(let i=0;i<280;i++){
      g.fillStyle="#2f1f3510";
      g.fillRect(rand()*w,rand()<.5 ? 0:435,rand()*6,rand()*130);
    }
    desgaste(g,w,h,32000);
    // Fissuras no reboco, riscos de massa e pequenas falhas no esmalte.
    for (const [x,y] of [[93,0],[334,0],[597,211],[47,556],[423,394]]){
      g.save();g.translate(x,y);
      for(const dx of [1.5,0]){
        g.beginPath();g.moveTo(dx,0);
        for(const [a,b] of [[-5,17],[1,26],[-3,39],[4,42],[9,61],[15,84],[16,106]])
          g.lineTo(a+dx,b);
        g.moveTo(8+dx,58);g.lineTo(23+dx,65);g.lineTo(37+dx,79);
        g.strokeStyle=dx?"#fff6c946":"#301c344d";g.lineWidth=1.2;g.stroke();
      }
      g.restore();
    }
    const semDetalhes=s;
    for(let i=0;i<160;i++){
      const x=rand()*w, y=418+rand()*15;
      g.fillStyle=rand()>.5?"#32213677":"#ecceb477";
      g.fillRect(x,y,rand()*12,.7+rand()*2);
    }
    // Preserva a distribuição das janelas e das gotas ao retocar o reboco.
    s=semDetalhes;
  });
  reboco.wrapS = T.RepeatWrapping;
  const paredeMat = fosco(reboco);
  function parede(x,z,w,ry=0,baixo=0,alto=3.84) {
    const geo=new T.PlaneGeometry(w,alto-baixo);
    const uv=geo.attributes.uv;
    for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*w/3.84,(baixo+uv.getY(i)*(alto-baixo))/3.84);
    const a=por(new T.Mesh(geo,paredeMat),x,(baixo+alto)/2,z);
    a.rotation.y=ry;
  }
  for (const lado of [-1,1]) {
    parede(lado*2.35,-.12,7.44,-lado*Math.PI/2);
    for(const z of [3.34,.54,-2.58]) {
      bloco(0x796573,2.3*lado,1.92,z,.115,3.84,.25);
      bloco(tinta,2.283*lado,.82,z,.17,1.64,.29);
      bloco(cobre,2.274*lado,1.66,z,.2,.04,.3);
      contato.quad(lado<0?"E":"D",lado*2.346,1.9,z,.88,6.2,escuro,.68);
    }
    bloco(ferro,2.30*lado,.091,-.12,.12,.182,7.44);
    bloco(ferro,2.30*lado,3.70,-.12,.145,.28,7.44);
  }
  parede(0,3.60,4.7,Math.PI);
  parede(-1.945,-3.8,.81);
  parede(.065,-3.8,.25);
  parede(2.07,-3.8,.56);
  parede(.99,-3.8,1.6,0,0,1.03);
  parede(.99,-3.8,1.6,0,3.26,3.84);
  parede(-.8,-3.8,1.48,0,2.90,3.84);
  bloco(0x846f7d,0,3.92,-.12,4.7,.16,7.52);
  for(const z of [-3.63,-.49,2.93])bloco(0x63586a,0,3.70,z,4.7,.27,.28);

  // Lajes, quinas e faixas gastas. Penumbra de contato nas laterais do lance.
  function piso(x,y,z,w,d) {
    const mapa=textura(768,512,(g,W,H)=>{
      g.fillStyle="#534756"; g.fillRect(0,0,W,H);
      const dx=W/Math.round(w/.52),dy=H/Math.round(d/.52);
      for(let j=0;j<H-.1;j+=dy)for(let i=0;i<W-.1;i+=dx){
        g.fillStyle=["#837780","#867982","#8b7b81","#7f767d"][Math.floor(rand()*4)];
        g.fillRect(i+1,j+1,dx-2,dy-2);
        g.fillStyle="#e6c7aa54";g.fillRect(i+2,j+1,dx-3,1);
      }
      for(let i=0;i<2200;i++){
        g.fillStyle=i%2?"#26253610":"#faeada0f";
        g.fillRect(rand()*W,rand()*H,rand()*32,rand()*3);
      }
      desgaste(g,W,H,30000);
      for(const [a,b] of [[W,0],[0,H]]){
        const sombra=g.createLinearGradient(0,0,a,b);
        sombra.addColorStop(0,"#21182baf"); sombra.addColorStop(.11,"#21182b00");
        sombra.addColorStop(.89,"#21182b00"); sombra.addColorStop(1,"#21182b8a");
        g.fillStyle=sombra;g.fillRect(0,0,W,H);
      }
    });
    face(fosco(mapa),x,y,z,w,d,0,-Math.PI/2);
  }
  piso(0,0,1.625,4.7,3.95);
  piso(0,.45,-2.375,4.7,2.85);
  for(let i=0;i<3;i++){
    const y=.15*(i+1), z=-.35-.30*i;
    bloco(pedra,0,y-.084,z-.156,4.70,.136,.296);
    bloco(ferro,0,y-.030,z-.15,4.70,.024,.30);
    bloco(0xa99b98,0,y-.012,z-.15,4.70,i===2?.022:.024,.30);
    bloco(0xf1bc6c,0,y-.013,z+.002,3.33,.023,.006);
    bloco(borda,0,y+.001,z-.030,3.33,.002,.060);
    for (let j=0;j<3;j++)bloco(ferro,0,y+.001,z-.071-.013*j,3.33,.002,.007);
    sombra(0,y-.15,z,6.2,.17,.53);
    for(const x of [-1.45,-.48,.48,1.45]) {
      bloco(0x64545f,x,y-.094,z-.006,.004,.105,.009);
      bloco(0x796672,x,y+.0004,z-.2,.004,.0008,.194);
    }
    for(let j=0;j<17;j++) {
      const x=Math.sin((j+1)*4.67+i*1.7)*1.59;
      bloco(j%3===0?0xac7349:0x92725d,x,y-.009,z+.0053,.008+.002*(j%8),.003+.002*(j%4),.001);
    }
  }
  const curva=new T.SphereGeometry(1,10,6);
  for(const lado of [-1,1]) {
    const x=lado*1.62;
    sombra(x,.45,-1.42,.49,1.03,.33);
    for(const [y,z] of [[0,.01],[.15,-.5],[.45,-1.07],[.45,-1.69]]){
      const topo=.95+T.MathUtils.clamp((-.17-z)*.50,0,.45);
      tubo(ferro,.022,[x,y,z],[x,topo,z]);
      tubo(metal,.055,[x,y,z],[x,y+.034,z]);
      tubo(cobre,.032,[x,topo-.088,z],[x,topo-.025,z]);
      sombra(x,y,z,.39,.28,.79);
      sombra(x+lado*.18,y,z,.71,.17,.37);
      tubo(ferro,.036,[x,y+.034,z],[x,y+.063,z]);
      tubo(metal,.027,[x,y+.067,z],[x,y+.093,z]);
    }
    for(const h of [.48,.95])tubo(h>.5?cobre:ferro,h>.5?.044:.018,
      [x,h-.10,.15],[x,h,.09],[x,h,-.17],[x,h+.45,-1.07],
      [x,h+.45,-1.73],[x,h+.35,-1.79]);
    for(const [y,z] of [[.85,.15],[.95,.09],[.95,-.17],[1.4,-1.07],[1.4,-1.73],[1.3,-1.79]]){
      origem.set(x,y,z);escala.setScalar(.044);q.identity();juntar(curva,cobre);
    }
    for(const [y,z] of [[.95,-.14],[1.4,-1.13],[1.4,-1.67]]){
      tubo(ferro,.047,[x,y,z-.018],[x,y,z+.018]);
      tubo(0xbc8962,.048,[x,y,z-.008],[x,y,z+.008]);
    }
  }
  curva.dispose();

  // Batente aberto para o corredor. A profundidade permite ver a entrada do resgate.
  bloco(0x665862,-.8,.39,-5.91,1.62,.12,4.22);
  for(const x of [-1.6,0]){
    bloco(0x675d70,x,1.67,-5.83,.12,2.46,4.38);
    bloco(ferro,x,1.33,-5.85,.15,.12,4.37);
    bloco(tinta,x,1.685,-3.69,.135,2.47,.29);
    bloco(metal,x,1.685,-3.538,.164,2.47,.024);
    bloco(ferro,x,.61,-3.69,.174,.32,.34);
    sombra(x,.45,-3.61,.58,.67,.87);
    contato.quad("F",x+(x<0?-.08:.08),1.7,-3.794,.31,3.85,escuro,.58);
    bloco(0xb2967a,x,1.67,-3.521,.017,2.39,.012);
    for(const y of [.90,2.31,2.8])bloco(ferro,x,y,-3.509,.042,.034,.016);
    const lado=x<0?1:-1;
    tubo(metal,.024,[x+.106*lado,2.57,-3.92],[x+.106*lado,2.57,-7.83]);
    bloco(0x3c364c,x,.526,-5.846,.18,.134,4.23);
    bloco(0xad674b,x,1.405,-5.85,.15,.025,4.37);
    for (const z of [-4.05,-5.85,-7.50]){
      bloco(tinta,x,1.65,z,.18,2.4,.059);
      bloco(ferro,x,2.57,z,.28,.067,.086);
      bloco(metal,x,.72,z,.20,.53,.08);
    }
  }
  sombra(-.8,.45,-3.71,2.16,.47,.44);
  bloco(0x766879,-.8,.45,-3.69,1.47,.006,.18);
  for(const z of [-3.61,-3.70,-3.75])bloco(0x382e40,-.8,.453,z,1.46,.002,.012);
  for(let i=0;i<9;i++)bloco(0x3a3343,-.8,.4507,-4.06-i*.445,1.49,.0014,.011);
  bloco(0x615468,-.8,3.0,-5.91,1.68,.2,4.49);
  bloco(tinta,-.8,2.98,-3.69,1.78,.16,.32);
  bloco(ferro,-.8,2.9,-3.675,1.78,.033,.33);
  bloco(0x996749,-.8,3.047,-3.523,1.802,.016,.016);
  bloco(0x483d55,-.8,1.65,-7.96,1.68,2.56,.16);
  for (let i=0;i<15;i++)bloco(ferro,-.8,.53+i*.15,-7.85,1.6,.025,.04);
  for (const x of [-1.46,-.14])bloco(0x3f4459,x,1.65,-7.78,.08,2.4,.07);
  bloco(tinta,-.8,2.64,-7.75,1.34,.29,.15);
  const neon=new T.MeshBasicMaterial({color:0xffd9a2});
  for(const z of [-4.84,-6.83]) {
    bloco(ferro,-.8,2.81,z,.99,.065,.215);
    face(neon,-.8,2.775,z,.89,.146,0,Math.PI/2);
    contato.quad("P",-.8,.452,z,1.46,1.77,0xffc38e,.25);
    for(const [lado,x] of [["E",-1.537],["D",-.063]]) {
      contato.quad(lado,x,2.19,z,1.96,2.06,0xffca94,.39);
    }
  }
  contato.quad("F",-.8,2.1,-7.82,1.28,1.72,0xffba87,.21);
  // Interruptor à altura da mão. A pequena luz piloto fica acesa no escuro.
  bloco(ferro,-1.68,1.68,-3.60,.211,.264,.23);
  bloco(0xd7bea0,-1.68,1.68,-3.48,.177,.218,.02);
  bloco(ferro,-1.68,1.68,-3.46,.115,.124,.035);
  const piloto = new T.MeshBasicMaterial({color:0xff764b});
  const tecla=face(piloto,-1.68,1.68,-3.439,.073,.068);
  tecla.name='Tecla do patamar';
  tubo(ferro,.018,[-1.68,1.73,-3.665],[-1.68,3.38,-3.665],[.01,3.38,-3.665]);

  // Mesma sinalização e dobradiça vistas no corredor, no pilar do patamar.
  bloco(0x8f7980,1.935,1.92,-2.59,.83,3.84,.48);
  bloco(tinta,1.93,1.02,-2.58,.84,1.25,.50);
  bloco(cobre,1.93,1.63,-2.56,.84,.06,.51);
  parede(1.935,-2.346,.83,0,1.66,3.84);
  parede(1.517,-2.59,.48,-Math.PI/2,1.66,3.84);
  parede(1.93,-2.327,.84,0,.45,1.60);
  parede(1.507,-2.58,.50,-Math.PI/2,.45,1.60);
  bloco(ferro,1.92,.535,-2.57,.86,.17,.518);
  bloco(0x846d76,1.526,2.73,-2.35,.029,2.17,.026);
  bloco(ferro,1.92,3.66,-2.574,.86,.16,.54);
  sombra(1.86,.45,-2.51,1.75,1.38,.86);
  contato.quad("F",1.945,1.91,-2.34,.85,.85,escuro,.59);
  bloco(0x52443c,1.80,1.89,-2.312,.79,.717,.04);
  // A lembrança do encaixe repete a abertura por baixo vista no corredor.
  // Ao terminar a reconstrução, a via volta a ficar inteira atrás da placa.
  const via=por(new T.Group(),1.79,1.89,-2.277);
  via.name="Envelope da Cida";
  via.scale.setScalar(.777);
  const kraft=new T.Mesh(new T.BoxGeometry(.473,.346,.029),new T.MeshLambertMaterial({color:0xd5a35c}));
  const papel=textura(640,432,(g,w,h)=>{
    g.fillStyle="#f2e8ca";g.fillRect(0,0,w,h);
    g.textAlign="center";
    g.fillStyle="#993922";g.font="bold 50px Arial";g.fillText("VIA ORIGINAL",320,66);
    g.fillStyle="#1a3539";g.font="bold 43px Arial";g.fillText("PORTÃO DE CARGA",320,129);
    g.fillStyle="#234575";g.font="italic bold 101px Georgia";g.fillText("Mauro",295,241);
    g.fillRect(117,252,410,4);
    g.fillStyle="#1a3539";g.font="bold 35px Arial";g.fillText("SUPERVISÃO",320,305);
    g.fillStyle="#dba755";g.fillRect(0,322,w,110);
    g.fillStyle="#492e1a";g.font="italic bold 44px Arial";g.fillText("P/ CIDA   •   EM MÃOS",320,396);
  });
  const assinatura=new T.Mesh(plano,claro(papel));
  assinatura.position.set(.012,-.009,.016);
  assinatura.scale.set(.427,.289,1);
  via.add(kraft,assinatura);
  for(const x of [1.48,2.12]) {
    tubo(0x796956,.024,[x,2.27,-2.319],[x,2.27,-2.214]);
    tubo(metal,.021,[x-.039,2.27,-2.24],[x+.039,2.27,-2.24]);
  }
  const placa=textura(768,692,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,w*.38,h);
    grad.addColorStop(0,"#356758");grad.addColorStop(1,"#133d3b");
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    let seed=461;
    const grao=()=>((seed=seed*16807%2147483647)/2147483647);
    for(let i=0;i<7000;i++) {
      g.fillStyle=i%2?"#fffae510":"#00081010";
      g.fillRect(grao()*w,grao()*h,grao()*3+1,grao()*1.6+1);
    }
    g.strokeStyle="#efe7d0";g.lineWidth=7;g.strokeRect(19,19,w-38,h-38);
    g.textAlign="center";g.textBaseline="middle";
    g.fillStyle="#faf3db";g.font="bold 105px Arial, sans-serif";g.fillText("S A Í D A",384,119);
    g.fillStyle="#f3edd3";g.beginPath();g.moveTo(547,302);g.lineTo(370,302);g.lineTo(370,227);
    g.lineTo(219,333);g.lineTo(370,443);g.lineTo(370,365);g.lineTo(547,365);g.fill();
    g.fillStyle="#f2eacf";g.font="bold 75px Arial, sans-serif";g.fillText("PELA ESCADA",384,531);
    g.fillStyle="#cdc9ad";g.font="bold 40px Arial, sans-serif";g.fillText("PATAMAR    /    01",384,610);
    for(let j=0;j<50;j++) {
      g.fillStyle=j%2?"#6b4f30":"#b58454";
      g.fillRect(j*61%w,686-(j*17%12),2+j%6,j%8);
    }
  });
  const pivo=por(new T.Group(),1.8,2.27,-2.24);
  pivo.name="Placa solta do patamar 01";
  const moldura=new T.Mesh(new T.BoxGeometry(.824,.744,.032),new T.MeshLambertMaterial({color:0xe8dcc0}));
  const sinal=new T.MeshLambertMaterial({map:placa,emissiveMap:placa,emissive:0xffe9bc});
  const frentePlaca=new T.Mesh(plano,sinal);
  frentePlaca.scale.set(.82,.74,1);
  moldura.position.set(0,-.37,0);frentePlaca.position.set(0,-.37,.017);
  pivo.add(moldura,frentePlaca);

  // Janela metálica e silhuetas da rua em planos distintos de paralaxe.
  const ceu=textura(1024,512,(g,w,h)=>{
    const fundo=g.createLinearGradient(0,0,0,h);
    fundo.addColorStop(0,"#3d4d77");
    fundo.addColorStop(.36,"#7795b9");
    fundo.addColorStop(.55,"#eab3a5");
    fundo.addColorStop(1,"#515a78");
    g.fillStyle=fundo;g.fillRect(0,0,w,h);
    for(let k=0;k<3;k++){
      for(let i=0;i<w;){
        const l=25+rand()*76,y=142+rand()*91+k*65;
        g.fillStyle=["#7c819f","#505b7b","#39435e"][k];
        g.fillRect(i,y,l,h);
        g.fillRect(i+4,y-9,l*.36,12);
        g.fillRect(i+13,y-35,2,35);
        for(let a=i+6;a<i+l-8;a+=11)for(let b=y+8;b<h;b+=15){
          g.fillStyle=rand()<.2?"#ffce91b3":"#2f355433";
          g.fillRect(a,b,6,9);
        }
        i+=l+rand()*10;
      }
    }
    desgaste(g,w,h,10000);
  });
  // Cobrir também o recorte oblíquo da janela visto do canto direito.
  const horizonte=claro(ceu);
  face(horizonte,2.75,2.24,-9.5,10,9.5);
  tubo(ferro,.055,[1.78,-.1,-5.43],[1.78,4.75,-5.43]);
  tubo(ferro,.04,[.97,3.83,-5.43],[2.6,3.83,-5.43]);
  for(let j=0;j<3;j++){
    const y=3.6+j*.13;
    tubo(ferro,.011,[.08,y-.55,-5.43],[1.77,y,-5.43],[3.14,y-.49,-5.43],[5.2,y-.9,-5.43]);
  }
  for(const x of [.19,.59,.99,1.39,1.79])bloco(ferro,x,2.145,-3.765,x===.99?.062:.033,2.27,.13);
  for(const y of [1.03,1.78,2.52,3.26])bloco(ferro,.99,y,-3.765,1.64,.045,.15);
  bloco(metal,.99,1.01,-3.703,1.77,.095,.32);
  bloco(ferro,.99,.951,-3.702,1.70,.029,.278);
  for(const x of [.27,1.68])bloco(ferro,x,.907,-3.73,.052,.113,.131);
  contato.quad("F",.99,.95,-3.798,1.79,.47,escuro,.61);
  contato.quad("P",.86,.451,-3.38,1.49,.76,0x81bee4,.28);
  for(const lado of [-1,1]){
    const xs=lado*2.19;
    for(const z of [3.34,.54,-2.58])sombra(xs,z<-.95?.45:0,z,.76,.83,.65);
  }
  const vidro=textura(512,512,(g,w,h)=>{
    g.fillStyle="#8caed23d";g.fillRect(0,0,w,h);
    for(let i=0;i<650;i++){
      const x=rand()*w,y=rand()*h;
      g.fillStyle="#dbf2ff3a";g.fillRect(x,y,1,rand()*23);
      g.fillStyle="#d5ebff59";g.fillRect(x,y,1.5,2.5);
    }
  });
  face(new T.MeshBasicMaterial({map:vidro,transparent:true,depthWrite:false}),.99,2.145,-3.84,1.60,2.23);
  const gotas=new Float32Array(192*6);
  for(let i=0;i<gotas.length;i+=6){
    const x=.08+rand()*2.4, y=rand()*3.6, z=-3.91-rand()*.48;
    gotas.set([x,y,z,x+.012,y-.06-rand()*.11,z],i);
  }
  const chuvaGeo=new T.BufferGeometry();
  chuvaGeo.setAttribute("position",new T.BufferAttribute(gotas,3));
  const chuvaMat=new T.LineBasicMaterial({color:0xcfeaff,transparent:true,opacity:.47,depthWrite:false});
  const chuva=por(new T.LineSegments(chuvaGeo,chuvaMat),0,0,0);
  const outra=por(new T.LineSegments(chuvaGeo,chuvaMat),0,3.6,0);

  // Eletrodutos, curvas e caixas de derivação da minuteria.
  for(let i=0;i<3;i++){
    const x=-2.12+i*.105;
    tubo(i===1?cobre:ferro,.037,[x,3.5,3.57],[x,3.5,-3.42],
      [x,3.41,-3.51],[x,.53,-3.51]);
    for(const z of [2.61,.47,-1.35,-3.24])tubo(metal,.053,[x,3.5,z],[x,3.5,z+.04]);
  }
  for(const z of [2.61,.47,-1.35,-3.24])bloco(ferro,-2.025,3.43,z,.57,.062,.08);
  tubo(ferro,.025,[-2.06,3.38,-1.55],[0,3.62,-1.55],[0,3.21,-1.55]);
  tubo(ferro,.014,[-2.06,3.4,-1.54],[-1.42,3.24,-1.54],[-.90,3.21,-1.54],
    [-.32,3.28,-1.54],[0,3.40,-1.54]);
  bloco(ferro,0,3.61,-1.55,.21,.21,.20);
  tubo(cobre,.086,[0,3.14,-1.55],[0,3.32,-1.55]);
  tubo(ferro,.15,[0,3.09,-1.55],[0,3.18,-1.55]);
  tubo(ferro,.282,[0,3.06,-1.55],[0,3.105,-1.55]);
  tubo(cobre,.292,[0,3.047,-1.55],[0,3.07,-1.55]);
  const lampada = new T.MeshBasicMaterial();
  por(new T.Mesh(new T.CylinderGeometry(.27,.244,.041,32),lampada),0,3.035,-1.55);
  const pera=por(new T.Mesh(new T.SphereGeometry(.102,16,10),lampada),0,3.03,-1.55);
  pera.scale.y=.86;
  const halo=textura(128,128,(g,w,h)=>{
    const grad=g.createRadialGradient(64,64,0,64,64,64);
    grad.addColorStop(0,"#fff5da");
    grad.addColorStop(.21,"#ffb45b72");
    grad.addColorStop(.54,"#ff813e23");
    grad.addColorStop(1,"#ff713300");
    g.fillStyle=grad;g.fillRect(0,0,w,h);
  });
  const brilho=new T.SpriteMaterial({map:halo,depthWrite:false,blending:T.AdditiveBlending});
  const realce=brilho.clone();
  por(new T.Sprite(realce),1.977,1.66,-2.212).scale.set(.72,.45,1);
  por(new T.Sprite(brilho),0,2.99,-1.48).scale.set(1.72,1.72,1);
  const emergencia=new T.MeshBasicMaterial({color:0xff9f67});
  bloco(ferro,-1.89,2.59,-3.61,.45,.22,.15);
  face(emergencia,-1.89,2.59,-3.529,.353,.113);
  por(new T.Sprite(brilho.clone()),-1.89,2.59,-3.515).scale.set(1.03,.88,1);
  for(let i=0;i<4;i++)bloco(ferro,-2.02+i*.085,2.59,-3.516,.009,.16,.014);
  contato.quad("F",-1.96,2.58,-3.794,.78,.91,0xff9758,.40);
  for (const y of [1.03,2.16,3.04]){
    bloco(ferro,-2.015,y,-3.65,.39,.05,.292);
    bloco(metal,-2.015,y,-3.466,.35,.037,.014);
  }
  bloco(ferro,.02,3.38,-3.675,.13,.14,.19);
  bloco(metal,.02,3.38,-3.576,.112,.122,.012);
  contato.concluir();

  // O mesmo caixilho de quatro por três vidros é projetado no piso e na
  // parede esquerda. A chuva espalha os contornos. A luz some nos espelhos
  // verticais dos degraus, que estão de costas para a janela.
  const caixilho=textura(384,384,(g,w,h)=>{
    g.fillStyle="#c5e7ff";
    g.filter="blur(6px)";
    for(let i=0;i<4;i++)for(let j=0;j<3;j++)
      g.fillRect(i*w/4+7,j*h/3+9,w/4-14,h/3-18);
    g.filter="none";
    // O contorno externo é amostrado também fora da janela.
    g.clearRect(0,0,w,3);g.clearRect(0,h-3,w,3);
    g.clearRect(0,0,3,h);g.clearRect(w-3,0,3,h);
  });
  const reflexo=new T.MeshBasicMaterial({
    map:caixilho,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  });
  const luzDeFora=manchas(reflexo,true);
  luzDeFora.quad("E",-2.347,1.23,-.01,2.08,2.46);
  luzDeFora.quad("P",-.91,.4525,-1.65,2.87,1.40);
  luzDeFora.quad("P",-1.49,.3025,-.80,1.72,.30);
  luzDeFora.quad("P",-1.49,.1525,-.50,1.72,.30);
  luzDeFora.quad("P",-1.49,.002,-.03,1.72,.64);
  luzDeFora.concluir();

  const solidos = new T.BufferGeometry();
  solidos.setIndex(indices);
  for (const [nome,dados] of [["position",p],["normal",n],["color",c]]) {
    solidos.setAttribute(nome,new T.Float32BufferAttribute(dados,3));
  }
  por(new T.Mesh(solidos,new T.MeshLambertMaterial({vertexColors:true})),0,0,0);
  caixa.dispose();
  cilindro.dispose();

  const ambiente = por(new T.HemisphereLight(0xc3d9ff,0x89799f,1),0,1,0);
  por(new T.DirectionalLight(0x9bcfff,1.35),3,4,-6);
  const frente = por(new T.DirectionalLight(0xffd7b0,1),-2,3,4);
  const foco = por(new T.PointLight(0xffbb72,1,6.9,2),0,2.86,-1.35);
  const fria = new T.Color(0x53475c), quente = new T.Color(0xffefba);
  function atualizar(t,luz,destaque=0) {
    const a = T.MathUtils.clamp(luz,0,1);
    const nivel=a*(.99+.01*Math.sin(24*t));
    foco.intensity=14.8*nivel;
    frente.intensity=.16+.84*a;
    ambiente.intensity=1.05+.27*a;
    lampada.color.lerpColors(fria,quente,nivel);
    brilho.opacity=.77*nivel;
    const prova=T.MathUtils.clamp(destaque,0,1);
    pivo.rotation.x=-.117-prova*.616;
    via.position.y=1.89-.308*prova;
    via.rotation.z=.043*prova;
    via.visible=prova>0;
    realce.opacity=prova*(.36+.06*Math.sin(2.9*t));
    sinal.emissiveIntensity=.04+prova*.44;
    reflexo.opacity=(.24-.129*a)*(.986+.014*Math.sin(2*t));
    horizonte.color.setRGB(.70+.3*a,.89+.11*a,1);
    piloto.color.setHex(a>.5?0xdebb86:0xff6339);
    tecla.rotation.x=.32-.64*a;
    chuva.position.y=-(t*3.8%3.6);
    outra.position.y=chuva.position.y+3.6;
  }
  atualizar(0,0);
  return {atualizar};
}
