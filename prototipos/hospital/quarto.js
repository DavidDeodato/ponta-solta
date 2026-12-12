import * as T from "../../demo/assets/three.module.min.js";
import { montarAmbientacaoClinica } from "./ambientacao-clinica.js";

const tampoDoLeito={x:-.435,y:1.10,z:.885};
export const pousoCelular=Object.freeze({
  x:tampoDoLeito.x+.205,y:tampoDoLeito.y+.015,z:tampoDoLeito.z+.115
});
export const comandoDoLeito=Object.freeze({x:.26,y:1.135,z:1.065,pitch:-.55,yaw:-.28});

// Fixed architecture uses a single vertex-colour batch. Lighting is baked in world space.
export function criarQuarto(scene) {
  const room = new T.Group();
  room.name = "Observação · quarto 04";
  const positions = [], colors = [];
  const cube = new T.BoxGeometry(), cylinder = new T.CylinderGeometry(1, 1, 1, 12);
  const sphere = new T.SphereGeometry(1, 12, 7);
  const v = new T.Vector3(), normal = new T.Vector3();
  const lamp = new T.Vector3(.62, .43, -1).normalize();
  const transform = new T.Object3D(), normalMatrix = new T.Matrix3();
  const c = new T.Color();
  const dark = "#30283e", metal = "#a095ae", enamel = "#e0d4dc";
  const suave=T.MathUtils.smoothstep;
  // The ray from a surface to the window determines which part of the room
  // receives the low evening light. Sampled once, when the batch is built.
  function luzDaJanela(x,y,z){
    const distancia=z+3.20, wx=x+.62*distancia, wy=y+.43*distancia;
    const borda=Math.min(wx+.65,2.97-wx,wy-.97,2.61-wy);
    const janela=suave(borda,-.14,.16);
    const montante=Math.min(Math.abs(wx-.49),Math.abs(wx-1.76),Math.abs(wy-1.40));
    return janela*(.60+.40*suave(montante,.014,.09));
  }
  function sombraOval(x,z,cx,cz,rx,rz){
    const distancia=((x-cx)/rx)**2+((z-cz)/rz)**2;
    return 1-suave(distancia,.22,1);
  }
  function oclusaoDoPiso(x,z){
    return Math.max(.55*sombraOval(x,z,-.08,.63,.87,1.51),
      .36*sombraOval(x,z,-2.44,.24,.44,.48),
      .42*sombraOval(x,z,.67,-.20,.39,.39),
      .26*sombraOval(x,z,-1,-.50,.32,.34));
  }
  function emit(geom, color, x,y,z, sx,sy,sz, rx=0,ry=0,rz=0, luminous=false) {
    transform.position.set(x,y,z);
    transform.scale.set(sx,sy,sz);
    transform.rotation.set(rx,ry,rz);
    transform.updateMatrix();
    normalMatrix.getNormalMatrix(transform.matrix);
    const {position:p,normal:n} = geom.attributes;
    const idx = geom.index, count=idx?idx.count:p.count;
    c.set(color);
    for(let i=0;i<count;i++) {
      const k=idx?idx.getX(i):i;
      v.fromBufferAttribute(p,k).applyMatrix4(transform.matrix);
      normal.fromBufferAttribute(n,k).applyNormalMatrix(normalMatrix);
      positions.push(v.x,v.y,v.z);
      if(luminous){colors.push(c.r,c.g,c.b);continue}
      const incidence=Math.max(0,normal.dot(lamp));
      if(v.z < -3.15 || v.z > 3.36 || Math.abs(v.x)>3.46){
        const shade=.62+.38*Math.max(0,normal.x*.52+normal.y*.82-normal.z*.21);
        colors.push(c.r*shade*.88,c.g*shade*.88,c.b*shade*.88);continue;
      }
      const rebatida=.39+.21*(normal.y+1)/2+.13*incidence;
      const direto=luzDaJanela(v.x,v.y,v.z)*incidence;
      const contato=v.y<.025 && normal.y>.8?1-oclusaoDoPiso(v.x,v.z):1;
      colors.push(c.r*(rebatida*.94+direto*1.43)*contato,
        c.g*(rebatida*.93+direto*.79)*contato,c.b*(rebatida*1.12+direto*.31)*contato);
    }
  }
  const box=(...args)=>emit(cube,...args);
  const round=(color,x,y,z,r,h,d=r,rx=0,rz=0)=>emit(cylinder,color,x,y,z,r,h,d,rx,0,rz);
  function rod(color, a,b,r) {
    const start=new T.Vector3(...a), end=new T.Vector3(...b);
    const dir=end.clone().sub(start), len=dir.length();
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
    const e=new T.Euler().setFromQuaternion(q);
    const mid=start.lerp(end,.5);
    emit(cylinder,color,mid.x,mid.y,mid.z,r,len,r,e.x,e.y,e.z);
  }
  function tubo(color,pontos,raio,segmentos=14){
    const trajeto=new T.CatmullRomCurve3(pontos.map(([x,y,z])=>new T.Vector3(x,y,z)));
    const geometria=new T.TubeGeometry(trajeto,segmentos,raio,8,false);
    emit(geometria,color,0,0,0,1,1,1);
    geometria.dispose();
  }
  // Aros do estofado, do fundo à face. A curvatura aproxima as bordas do usuário.
  function almofada(color,x,y,z,w,h,r,espessura,rx,ry=0,curva=0,ombros=0){
    const vertices=[],indices=[],perfil=[];
    const aros=[[.82,-.50],[.96,-.35],[1,-.07],[.985,.20],[.91,.41],[.62,.50]];
    for(let canto=0;canto<4;canto++){
      const cx=(canto===0||canto===3?1:-1)*(w/2-r);
      const cy=(canto<2?1:-1)*(h/2-r);
      for(let i=0;i<=3;i++){
        const a=(canto+i/3)*Math.PI/2;
        const py=cy+r*Math.sin(a),px=cx+r*Math.cos(a);
        perfil.push([px*(1+ombros*py/(h/2)),py]);
      }
    }
    const segmentos=perfil.length;
    for(const [escala,profundidade] of aros){
      for(const [px,py] of perfil){
        const lateral=escala*px/(w/2);
        vertices.push(px*escala,py*escala,espessura*profundidade+curva*lateral*lateral);
      }
    }
    for(let j=0;j<aros.length-1;j++)for(let i=0;i<segmentos;i++){
      const a=j*segmentos+i,b=j*segmentos+(i+1)%segmentos;
      indices.push(a,b,b+segmentos,a,b+segmentos,a+segmentos);
    }
    const topo=vertices.length/3,ultimo=(aros.length-1)*segmentos;
    vertices.push(0,0,espessura*.50,0,0,-espessura*.50);
    for(let i=0;i<segmentos;i++){
      const j=(i+1)%segmentos;
      indices.push(ultimo+i,ultimo+j,topo,j,i,topo+1);
    }
    const geometria=new T.BufferGeometry();
    geometria.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
    geometria.setIndex(indices);geometria.computeVertexNormals();
    emit(geometria,color,x,y,z,1,1,1,rx,ry);
    geometria.dispose();
  }
  const led=(color,x,y,z,w,h,d)=>emit(cube,color,x,y,z,w,h,d,0,0,0,true);
  // Room envelope; the back wall has real apertures onto the corridor and city.
  box("#9b8c9f",0,-.055,0,6.8,.1,6.7);
  const ladrilho=new T.PlaneGeometry(1,1,6,6).rotateX(-Math.PI/2);
  for(let i=0;i<6;i++) for(let j=0;j<6;j++) {
    emit(ladrilho,(i+j)%3===0?"#bcadba":"#c3b5c0",-2.8+i*1.12,.0019,-2.8+j*1.12,1.117,1,1.117);
  }
  ladrilho.dispose();
  box("#b4a6bb",0,3.16,0,6.8,.11,6.7);
  const painel=new T.PlaneGeometry(1,1,20,7), rodaMeio=new T.PlaneGeometry(1,1,20,3);
  for(const side of [-1,1]) {
    box("#b8a8be",side*3.39,1.58,0,.096,3.16,6.7);
    box("#927f9e",side*3.33,.43,0,.031,.86,6.7);
    // Only the left wall faces the light; the opposite one stays in open shade.
    if(side===-1){
      emit(painel,"#b8a8be",-3.34,1.58,0,6.7,3.16,1,0,Math.PI/2);
      emit(rodaMeio,"#927f9e",-3.3125,.43,0,6.7,.86,1,0,Math.PI/2);
    }
    box("#785e86",side*3.30,.89,0,.055,.055,6.7);
    box(dark,side*3.32,.065,0,.035,.12,6.7);
  }
  painel.dispose();rodaMeio.dispose();
  box("#c3b2c4",0,1.55,3.33,6.8,3.1,.12);
  const wallZ=-3.28;
  function wall(a,b,low,high) {
    box("#c9b9c5",(a+b)/2,(low+high)/2,wallZ,b-a,high-low,.16);
  }
  wall(-3.4,-2.83,0,3.12); wall(-2.83,-1.62,2.25,3.12); wall(-1.62,-.71,0,3.12);
  wall(-.71,3.02,0,.90);wall(-.71,3.02,2.67,3.12);wall(3.02,3.4,0,3.12);
  // Continuity of the scuff rail and a recessed panel under the glazed opening.
  box("#958599",1.17,.42,-3.18,3.66,.71,.075);
  box("#89758e",1.17,.13,-3.13,3.65,.048,.05);
  for(let i=0;i<15;i++) box("#897a90",.42+i*.105,.61,-3.132,.058,.038,.012);
  box("#735f7e",-1.26,1.62,-3.176,.34,.18,.03);
  // Two block numerals read at a distance and need no canvas texture.
  const digit=(x,y,w,h)=>led("#f0d9c4",x,y,-3.151,w,h,.009);
  digit(-1.35,1.62,.014,.090); digit(-1.29,1.62,.014,.090);
  digit(-1.32,1.665,.072,.012);digit(-1.32,1.575,.072,.012);
  digit(-1.23,1.645,.013,.046);digit(-1.19,1.62,.014,.09);digit(-1.21,1.625,.052,.012);
  // Corredor em L e sala de calibração. O vão da porta liga os dois pisos.
  const soleira=-4.0;
  box("#9e8a9e",(soleira-.75)/2,-.05,-4.5,-.75-soleira,.10,2.5);
  box("#ad96a5",-2.55,1.47,-5.72,3.65,2.96,.14);
  box("#866d87",-2.55,.56,-5.63,3.65,1.12,.024);
  box("#e3b3a4",-2.62,2.99,-4.50,3.72,.10,2.5);
  box("#ba9eae",-.84,1.47,-4.5,.13,2.96,2.5);
  box("#ad96a5",-3.63,1.47,-3.29,1.52,2.96,.15);
  box("#9e8a9e",-6.14,-.05,-4.48,4.28,.10,3.63);
  box("#b5a0b2",-6.14,1.49,-6.31,4.31,2.98,.12);
  box("#9a839f",-6.14,1.49,-2.66,4.31,2.98,.12);
  box("#a790a7",-8.25,1.49,-4.48,.12,2.98,3.64);
  box("#aa94ad",-6.14,2.99,-4.48,4.3,.09,3.64);
  for(const z of [-5.99,-3.19]) box("#a18a9d",-4.11,1.5,z,.14,3,.73);
  box("#755970",-4.11,2.61,-4.59,.18,.65,2.17);
  for(const x of [-2.05,-3.78,-6.16]){
    led("#ffe5bf",x,2.94,-4.55,.73,.038,.25);
    box("#715969",x,2.972,-4.55,.9,.029,.35);
  }
  // Vinil sob as luminárias, com a claridade desenhada no próprio piso.
  const vinil=new T.PlaneGeometry(1,1,24,16).rotateX(-Math.PI/2);
  const primeiro=positions.length/3;
  emit(vinil,"#aea2b0",(soleira-.88)/2,.002,-4.49,-.88-soleira,1,2.31);
  for(let i=primeiro;i<positions.length/3;i++){
    const x=positions[3*i],z=positions[3*i+2];
    const luz=Math.max(sombraOval(x,z,-2.05,-4.55,1.05,1.42),
      sombraOval(x,z,-3.78,-4.55,.85,1.30));
    colors[3*i]*=.78+.50*luz;colors[3*i+1]*=.80+.41*luz;colors[3*i+2]*=.90+.26*luz;
  }
  vinil.dispose();
  // A guia é uma incrustação contínua. A curva continua visível ao lado dos pés da médica.
  const eixoX=-1.94, raio=.54, centroX=eixoX-raio, centroZ=-4.04, meiaFaixa=.038;
  const fita=new T.BufferGeometry(),vertices=[];
  const borda=(a,r)=>[centroX+Math.cos(a)*r,.006,centroZ-Math.sin(a)*r];
  for(let i=0;i<12;i++){
    const a=Math.PI*i/24,b=Math.PI*(i+1)/24;
    const p=borda(a,raio-meiaFaixa),q=borda(a,raio+meiaFaixa);
    const u=borda(b,raio-meiaFaixa),v=borda(b,raio+meiaFaixa);
    vertices.push(...p,...q,...v,...p,...v,...u);
  }
  fita.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  fita.computeVertexNormals();
  const tinta="#a9cebb";
  emit(fita,tinta,0,0,0,1,1,1);fita.dispose();
  box(tinta,eixoX,.003,-3.60,meiaFaixa*2,.006,.88);
  // A guia termina do lado do paciente, à frente da bandeja e fora do móvel.
  const fimX=-7.61, zGuia=centroZ-raio;
  box(tinta,(centroX+fimX)/2,.003,zGuia,centroX-fimX,.006,meiaFaixa*2);
  box(tinta,fimX,.003,zGuia-.16,meiaFaixa*2,.006,.32);
  box(tinta,fimX,.003,zGuia-.32,.28,.006,.055);
  // Divisas escuras indicam o sentido mesmo quando a cor da faixa se perde na luz.
  for(const x of [-3.05,-4.57,-6.17]){
    for(const lado of [-1,1]){
      emit(cube,"#524453",x,.007,zGuia+lado*.033,.112,.003,.028,0,-lado*.66,0);
    }
  }
  box("#70566d",-3.03,.08,-5.63,2.66,.17,.068);
  box("#b78a87",-3.02,1.13,-5.61,2.55,.064,.096);
  for(const x of [-3.50,-2.70,-1.87]){
    box("#684e69",x,1.13,-5.55,.041,.078,.045);
  }
  // Portal chanfrado, com ombreiras cheias onde se apoia a identificação da sala.
  for(const [inicio,fim] of [[-5.64,-5.27],[-3.87,-3.50]]){
    box("#8e7e92",-4.10,1.15,(inicio+fim)/2,.18,2.30,fim-inicio);
    box("#71877e",-3.996,.98,(inicio+fim)/2,.017,.11,fim-inicio);
  }
  for(const z of [-5.25,-3.89]){
    box("#79677b",-4.085,1.12,z,.28,2.24,.084);
    box("#b3cabe",-3.961,1.96,z,.043,.45,.088);
  }
  box("#899c92",-4.01,2.274,-4.57,.23,.16,1.44);
  led("#f3dec4",-4.03,2.184,-4.57,.12,.017,1.27);
  box("#6c536d",-4.00,1.14,-5.23,.066,2.25,.11);
  box("#6c536d",-4.00,1.14,-3.91,.066,2.25,.11);
  box("#72546b",-4.0,2.263,-4.57,.105,.11,1.43);
  // A bancada e as placas na parede marcam o posto de calibração.
  // O revestimento fica acima da laje. As juntas revelam o piso-base e a luz
  // quente da luminária acompanha as quatro pontas de cada placa de vinil.
  const placaVinil=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  for(let col=0;col<8;col++)for(let fila=0;fila<7;fila++){
    const x=-8.03+col*.54,z=-6.06+fila*.53;
    const cor=["#ac9ca9","#a899a9","#ad9fab","#ab9baa"][(col*7+fila*3)%4];
    const inicio=positions.length/3;
    const esquerda=x-.267, direita=Math.min(x+.267,soleira-.003);
    emit(placaVinil,cor,(esquerda+direita)/2,.002,z,direita-esquerda,1,.524);
    for(let k=inicio*3;k<positions.length;k+=3){
      const px=positions[k],pz=positions[k+2];
      const luz=sombraOval(px,pz,-7.17,-5.0,1.62,1.18);
      const contato=1-Math.max(.47*sombraOval(px,pz,-7.39,-5.53,.78,.59),
        .40*sombraOval(px,pz,-6.9,-3.51,.55,.57));
      colors[k]*=(.75+.76*luz)*contato;
      colors[k+1]*=(.76+.56*luz)*contato;
      colors[k+2]*=(.88+.31*luz)*contato;
    }
  }
  placaVinil.dispose();
  for(const z of [-6.23,-2.76])box("#695770",-6.14,.057,z,4.12,.114,.059);
  box("#695770",-8.15,.057,-4.47,.068,.114,3.4);
  box("#766178",-6.14,.38,-6.218,4.18,.61,.034);
  box("#b89088",-6.14,.704,-6.191,4.18,.025,.048);
  box("#5d4b66",-7.36,1.55,-6.204,1.31,1.48,.068);
  for(let i=0;i<13;i++){
    box(i%3?"#78647d":"#826b83",-7.94+.096*i,1.55,-6.156,.075,1.32,.049);
  }
  led("#f1c4a4",-7.36,2.279,-6.137,1.29,.018,.017);
  box("#795f72",-8.156,1.08,-4.78,.039,1.40,1.89);
  box("#92758d",-8.130,1.084,-4.77,.017,1.24,1.70);
  for(const z of [-5.48,-4.77,-4.06])box("#9e8093",-8.112,1.089,z,.026,.97,.012);
  box("#4e3f58",-7.39,.09,-5.53,.83,.142,.47);
  box("#6e566e",-7.39,.48,-5.54,.89,.75,.44);
  box("#927188",-7.39,.70,-5.30,.75,.18,.037);
  for(const y of [.337,.57,.80])box("#4c3c51",-7.39,y,-5.276,.35,.017,.025);
  box("#917586",-7.39,.929,-5.46,.95,.046,.61);
  box("#ddc2b0",-7.39,.954,-5.46,.93,.040,.58);
  box("#b9806e",-7.39,.944,-5.164,.91,.015,.009);
  box("#6d566f",-7.17,2.911,-5.00,1.81,.095,.58);
  led("#f8e0bf",-7.17,2.857,-5.00,1.64,.014,.423);
  // Poltrona de exame. A base fica atrás da faixa e abriga o acionamento da coluna.
  const exameX=-6.9,exameZ=-3.51;
  almofada("#3e334d",exameX,.0535,exameZ,.68,.76,.22,.105,-Math.PI/2);
  almofada("#68566f",exameX,.101,exameZ,.61,.68,.21,.050,-Math.PI/2);
  almofada("#a28699",exameX,.157,exameZ,.37,.34,.095,.156,-Math.PI/2);
  round("#524158",exameX,.341,exameZ,.139,.295);
  round("#a696ae",exameX,.50,exameZ,.098,.255);
  round("#c5a5b0",exameX,.539,exameZ,.112,.027);
  almofada("#554059",exameX,.629,exameZ,.432,.395,.10,.133,-Math.PI/2);
  const vinilExame="#ad869e",conchaExame="#59465f";
  almofada(conchaExame,exameX,.703,-3.55,.60,.57,.16,.093,-1.48);
  almofada(vinilExame,exameX,.765,-3.56,.565,.54,.148,.111,-1.48,0,.016);
  // As duas placas laterais envolvem o eixo de inclinação do encosto.
  for(const lado of [-1,1]){
    const x=exameX+lado*.278;
    round("#65516b",x,.74,-3.33,.089,.044,.089,0,Math.PI/2);
    round("#b69bad",x+lado*.024,.74,-3.33,.048,.013,.048,0,Math.PI/2);
    tubo("#8e7a96",[[x,.71,-3.46],[x+lado*.028,.815,-3.44],
      [x+lado*.048,.927,-3.48],[x+lado*.053,.965,-3.55]],.016,10);
    almofada("#754f70",x+lado*.052,.974,-3.59,.086,.29,.035,.042,-1.53);
  }
  rod("#66516b",[exameX,.67,-3.36],[exameX,1.16,-3.17],.059);
  almofada(conchaExame,exameX,1.045,-3.281,.545,.62,.139,.102,.30,Math.PI,.010,.06);
  almofada(vinilExame,exameX,1.052,-3.344,.507,.58,.127,.092,.30,Math.PI,.020,.06);
  for(const dx of [-.09,.09])rod("#b9a4ba",[exameX+dx,1.29,-3.18],[exameX+dx,1.43,-3.135],.010);
  almofada(conchaExame,exameX,1.42,-3.124,.305,.178,.069,.071,.35,Math.PI);
  almofada("#c293ac",exameX,1.424,-3.167,.293,.163,.065,.064,.35,Math.PI,.013);
  almofada("#66506e",exameX+.237,.111,-3.68,.130,.139,.025,.031,-1.41);
  for(const dz of [-.045,-.020,.005,.030])rod("#8c7189",
    [exameX+.199,.128,-3.68+dz],[exameX+.272,.128,-3.68+dz],.004);
  // Marco de aço dobrado com sombra na junta e lábio visível dos dois lados.
  for(const [x,sentido] of [[-2.85,-1],[-1.60,1]]){
    box("#594955",x,1.13,wallZ+.060,.084,2.25,.188);
    for(const face of [-1,1]){
      box("#998996",x+sentido*.025,1.13,wallZ+.055+face*.096,.092,2.25,.022);
      box("#cec1bf",x+sentido*.066,1.13,wallZ+.055+face*.111,.012,2.25,.014);
    }
  }
  box("#645461",-2.225,2.19,wallZ+.06,1.35,.078,.190);
  for(const face of [-1,1])box("#a5969f",-2.225,2.222,wallZ+.055+face*.096,1.42,.082,.022);
  // Window sill, reveal, glazing bars and partly raised Venetian blinds.
  const wx=1.155, ww=3.73;
  for(const x of [-.71,3.02]) box("#584c66",x,1.79,-3.20,.095,1.85,.24);
  for(const y of [.92,2.65]) box("#665770",wx,y,-3.19,ww,.075,.25);
  box("#e8d5cd",wx,.875,-3.10,ww+.16,.085,.40);
  for(const x of [.49,1.76]) box("#67596e",x,1.78,-3.21,.042,1.68,.105);
  box("#776781",wx,1.40,-3.21,ww,.032,.07);
  for(let i=0;i<4;i++) box("#aa9dac",wx,2.58-i*.047,-3.09,ww-.08,.018,.075,.23);
  rod(metal,[2.89,2.60,-3.05],[2.89,1.69,-3.05],.0035);
  // Exterior silhouettes are solid volumes, at least 4 m beyond the window.
  const skyGeo=new T.PlaneGeometry(54,18,1,8);
  const skyPos=skyGeo.attributes.position;
  const horizon=new T.Color("#efd0c7"), dusk=new T.Color("#8871aa"), skyColor=new T.Color();
  for(let i=0;i<skyGeo.index.count;i++){
    v.fromBufferAttribute(skyPos,skyGeo.index.getX(i));
    positions.push(v.x,v.y+4,-24);
    skyColor.copy(horizon).lerp(dusk,T.MathUtils.clamp((v.y+5)/7,0,1));
    colors.push(skyColor.r,skyColor.g,skyColor.b);
  }
  skyGeo.dispose();
  box("#8b7896",0,-3.13,-13.70,46,.30,20.0);
  for(let i=0;i<25;i++) {
    const x=-14+i*1.13, h=1.7+((i*17)%11)*.34;
    const z=-9-(i%3)*1.70, w=.72+(i%4)*.11;
    const telhado=h-.96,base=-3.02;
    box(["#7c6999","#8c76a3","#9a82b0"][i%3],x,(telhado+base)/2,z,w,telhado-base,.77);
    box("#82728e",x,telhado+.021,z,w+.05,.055,.80);
    if(i%4===1){
      for(let andar=0;andar<3;andar++){
        const y=telhado-.49-andar*.68;
        box("#877891",x+w*.16,y,z+.444,w*.61,.050,.16);
        box("#9d899c",x+w*.16,y+.097,z+.519,w*.61,.139,.015);
      }
    }
    if(i%6===3){
      box("#776883",x,telhado+.092,z,w*.62,.17,.46);
      round("#8f7889",x,telhado+.30,z,.165,.25);
      round("#76657e",x,telhado+.438,z,.182,.035);
    }
    for(let row=0;row<3;row++) for(let col=0;col<2;col++) if((row+col+i)%3!==0)
      led("#f4d7a7",x+(col-.5)*w*.47,h-.96-.31-row*.41,z+.393,.105,.14,.01);
    if(i%5===2) {box("#6f6088",x,h-.88,z,.32,.18,.29);rod("#77668e",[x,h-.87,z],[x+.03,h-.33,z],.014);}
  }
  // Cintada à altura da cintura, a cortina abre de novo perto do chão.
  const tecido=new T.BufferGeometry(),pano=[],costuras=[];
  const niveis=[[.34,.79],[.39,.78],[.51,.74],[1.21,.31],[1.25,.305],[1.31,.32],[2.04,.64],[2.79,.56],[2.86,.55]];
  const secoes=30;
  for(const [altura,largura] of niveis){
    for(let i=0;i<=secoes;i++){
      const u=i/secoes,onda=Math.cos(u*Math.PI*10);
      pano.push(3.27-largura*(1-u),altura+.012*onda*(altura<.6?1:0),
        -2.86+(largura*.092+.009)*onda+.04*(1-u)*Math.sin(altura));
    }
  }
  for(let j=0;j<niveis.length-1;j++)for(let i=0;i<secoes;i++){
    const a=j*(secoes+1)+i,b=a+1,c=a+secoes+1,d=c+1;
    costuras.push(a,b,c,b,d,c);
  }
  tecido.setAttribute("position",new T.Float32BufferAttribute(pano,3));
  for(const [inicio,fim,cor] of [[0,1,"#a8879c"],[1,3,"#baa4b5"],[3,5,"#846d85"],[5,7,"#baa4b5"],[7,8,"#a8879c"]]){
    const indices=costuras.slice(inicio*secoes*6,fim*secoes*6);
    for(const face of [indices,[...indices].reverse()]){
      tecido.setIndex(face);tecido.computeVertexNormals();
      const inicioCor=colors.length;
      emit(tecido,cor,0,0,0,1,1,1);
      for(let i=0;i<face.length;i++){
        const fase=face[i]%(secoes+1)/secoes*Math.PI*10;
        const sombra=.80+.20*Math.cos(fase);
        for(let canal=0;canal<3;canal++) colors[inicioCor+3*i+canal]*=sombra;
      }
    }
  }
  tecido.dispose();
  box("#867387",1.25,2.975,-2.87,4.03,.043,.05);
  for(let i=0;i<=5;i++)rod(metal,[2.72+i*.11,2.85,-2.86],[2.72+i*.11,2.96,-2.87],.008);
  // Bed with caster chassis, segmented mattress, duvet and folding side rails.
  for(const x of [-.37,.37]) for(const z of [-.40,1.40]) {
    const lado=Math.sign(x);
    round("#413c50",x,.083,z,.079,.058,.079,0,Math.PI/2);
    round("#afbac2",x+lado*.031,.083,z,.047,.009,.047,0,Math.PI/2);
    rod("#82798d",[x+lado*.041,.086,z],[x+lado*.034,.183,z+.033],.015);
    round("#627181",x,.207,z+.031,.028,.074);
    rod("#8f8598",[x,.211,z+.031],[x*.72,.276,z+(z<0?.18:-.18)],.032);
    box("#788c88",x,.175,z-.028,.074,.017,.076,.20);
  }
  almofada("#766e85",0,.277,.52,.67,1.65,.175,.11,-Math.PI/2);
  almofada("#ac9ca8",0,.326,.52,.63,1.59,.153,.068,-Math.PI/2);
  for(const x of [-.25,.25]) {
    rod(metal,[x,.36,-.14],[x,.615,.96],.035);
    rod("#817b90",[x,.615,-.14],[x,.36,.96],.036);
    round("#cabec8",x+Math.sign(x)*.026,.489,.41,.045,.035,.045,0,Math.PI/2);
  }
  almofada("#897e92",0,.637,.52,1.045,2.17,.102,.12,-Math.PI/2);
  almofada("#c4b6bf",0,.681,.52,1.05,2.176,.103,.052,-Math.PI/2);
  // Painel do pé: duas colunas aparentes deixam uma abertura de transporte sob o punho.
  for(const x of [-.424,.424]){
    rod("#a799a9",[x,.67,-.583],[x,.91,-.583],.023);
  }
  almofada("#aab9b6",0,.797,-.585,.876,.175,.052,.040,-.04);
  tubo("#dedad3",[[-.431,.795,-.582],[-.431,.934,-.581],[-.400,.958,-.581],
    [0,.96,-.581],[.401,.958,-.581],[.431,.934,-.581],[.431,.795,-.582]],.019,24);
  // O cotovelo da grade fica visível da cama. A tecla se move dentro da carcaça fixa.
  const cmd=comandoDoLeito;
  const giroComando=new T.Euler(cmd.pitch,cmd.yaw,0);
  function noComando(x,y,z){
    return new T.Vector3(x,y,z).applyEuler(giroComando).add(cmd);
  }
  const encaixe=noComando(.085,0,-.034);
  box("#776a7b",.542,.65,.76,.082,.104,.114);
  rod(metal,[.575,.65,.76],[.575,.982,.76],.022);
  const braco=new T.TubeGeometry(new T.CatmullRomCurve3([
    new T.Vector3(.575,.968,.76),new T.Vector3(.574,.995,.77),
    new T.Vector3(.54,1.05,.845),new T.Vector3(.54,1.05,.95),
    new T.Vector3(.521,1.05,.975),encaixe
  ]),18,.025,10,false);
  emit(braco,enamel,0,0,0,1,1,1);
  braco.dispose();
  const contorno=new T.Shape();
  const w=.103,h=.052,r=.017;
  contorno.moveTo(-w+r,-h);contorno.lineTo(w-r,-h);contorno.quadraticCurveTo(w,-h,w,-h+r);
  contorno.lineTo(w,h-r);contorno.quadraticCurveTo(w,h,w-r,h);
  contorno.lineTo(-w+r,h);contorno.quadraticCurveTo(-w,h,-w,h-r);
  contorno.lineTo(-w,-h+r);contorno.quadraticCurveTo(-w,-h,-w+r,-h);
  const carcaça=new T.ExtrudeGeometry(contorno,{depth:.029,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:1,curveSegments:3});
  const baseTecla=noComando(0,0,-.044);
  emit(carcaça,"#e5ded3",baseTecla.x,baseTecla.y,baseTecla.z,1,1,1,cmd.pitch,cmd.yaw);
  carcaça.dispose();
  const rebaixo=noComando(0,0,-.013);
  box("#645966",rebaixo.x,rebaixo.y,rebaixo.z,.167,.064,.008,cmd.pitch,cmd.yaw);
  almofada("#9ca8af",0,.747,.50,1.018,2.124,.092,.128,-Math.PI/2);
  almofada("#e5dcda",0,.787,.50,1.013,2.121,.091,.098,-Math.PI/2);
  almofada("#b9adbf",0,.87,1.235,.826,.49,.095,.119,-1.46,.012);
  almofada("#eee0da",0,.913,1.239,.814,.483,.087,.146,-1.46,.012,.012);
  // Continuous cloth across the mattress, with rounded edges and long folds over both knees.
  const blanket=[], triangles=[], cols=32, rows=22;
  for(let j=0;j<=rows;j++) {
    const v=j/rows;
    for(let i=0;i<=cols;i++) {
      const u=2*i/cols-1, edge=Math.abs(u);
      const drape=T.MathUtils.smoothstep(edge,.956,1);
      const z=-.53+1.33*v+.013*Math.cos(u*3.5)*v;
      const knees=.046*Math.exp(-(((v-.45)/.32)**2))*
        (Math.exp(-(((u-.32)/.22)**2))+.92*Math.exp(-(((u+.34)/.25)**2)));
      const fold=(.007*Math.sin(u*17+v*2.8)+.004*Math.sin(u*26-v*4))*(1-edge*edge);
      const height=.871+.028*(1-u*u)+knees+fold-.086*drape;
      blanket.push(u*(.532+.008*(1-edge*edge)),height,z);
    }
  }
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
    const a=j*(cols+1)+i,b=a+1,d=a+cols+1,e=d+1;
    triangles.push(a,d,b,b,d,e);
  }
  const sheet=new T.BufferGeometry();
  sheet.setAttribute("position",new T.Float32BufferAttribute(blanket,3));
  sheet.setIndex(triangles);sheet.computeVertexNormals();
  emit(sheet,"#b8a6c5",0,0,0,1,1,1);
  for(const x of [-.542,.542]) {
    for(const z of [-.38,.27]){
      round("#7f798a",x,.687,z,.042,.065,.042,0,Math.PI/2);
      rod("#aca2b0",[x,.692,z],[x,.887,z+.047],.016);
    }
    tubo("#d9d5d0",[[x,.788,-.393],[x,.919,-.393],[x,.944,-.355],
      [x,.944,.280],[x,.924,.317],[x,.789,.317]],.020,18);
    rod("#ac9daa",[x,.846,-.385],[x,.846,.307],.011);
  }
  // Pedestal for the phone. Wheelbase stays under the bed and the tabletop stops below interaction height.
  const mesa=tampoDoLeito;
  tubo("#8b7b92",[[-.468,.13,1.069],[-.48,.13,.72],[-.51,.13,.69],
    [-.773,.13,.69],[-.80,.13,.72],[-.81,.13,1.069]],.022,14);
  for(const x of [-.81,-.47])for(const z of [.71,1.055]){
    round("#57485e",x,.047,z,.045,.028,.045,0,Math.PI/2);
    rod("#ac9bad",[x,.056,z],[x,.123,z-.01],.013);
  }
  round("#776880",-.68,.38,.71,.039,.49);
  round("#b9a7b4",-.68,.795,.71,.026,.42);
  round("#67596e",-.68,.609,.71,.041,.043);
  tubo(metal,[[-.68,.961,.71],[-.68,1.005,.71],[-.65,1.028,.729],
    [-.51,1.038,.825],[-.415,1.038,.873]],.024,10);
  almofada("#9d7c82",mesa.x,mesa.y-.034,mesa.z,.654,.500,.055,.062,-Math.PI/2);
  almofada("#d8b8a6",mesa.x,mesa.y-.003,mesa.z,.643,.489,.051,.024,-Math.PI/2);
  // Estação móvel. O braço termina no suporte traseiro da tela interativa.
  const mX=.72,mZ=-.25;
  for(const [dx,dz] of [[-.19,-.145],[.19,-.145],[-.19,.145],[.19,.145]]){
    const x=mX+dx,z=mZ+dz;
    rod("#998e9d",[mX+dx*.12,.158,mZ+dz*.12],[x,.106,z],.021);
    round("#786c80",x,.096,z,.019,.037);
    for(const lado of [-1,1]){
      rod("#b0a4ad",[x+lado*.019,.092,z],[x+lado*.019,.056,z+.017],.008);
    }
    round("#504555",x,.047,z+.019,.044,.032,.044,0,Math.PI/2);
    round("#a594a4",x,.047,z+.019,.018,.038,.018,0,Math.PI/2);
  }
  round("#a59aa8",mX,.175,mZ,.067,.060);
  round("#c8bfc1",mX,.415,mZ,.041,.43);
  round("#817183",mX,.637,mZ,.045,.048);
  round("#a89fac",mX,.837,mZ,.028,.37);
  round("#6e6174",mX,1.035,mZ,.046,.043);
  const elo=[.78,1.125,-.173],suporte=[.65,1.297,-.100];
  rod("#d4c4c4",[mX,1.035,mZ],elo,.027);
  rod("#a899a7",elo,suporte,.029);
  for(const [x,y,z] of [elo,suporte]){
    round("#716476",x,y,z,.037,.063,.037,0,Math.PI/2);
    round("#b7a5aa",x,y,z,.017,.067,.017,0,Math.PI/2);
  }
  box("#766877",.65,1.317,-.090,.120,.091,.023);
  tubo("#594d63",[[.68,1.31,-.087],[.713,1.17,-.145],[.76,1.083,-.18],
    [.755,.93,-.243],[.755,.685,-.251],[.752,.566,-.263]],.0055,10);
  // Cadeira de visita. Os tubos laterais carregam o assento, os braços e a concha.
  const chairX=-2.39,chairZ=.18;
  const tuboVisita="#8d7e9a",conchaVisita="#614b68",vinilVisita="#b787a1";
  for(const lado of [-1,1]){
    const x=chairX+lado*.249;
    tubo(tuboVisita,[[x,.024,chairZ+.231],[x,.32,chairZ+.199],[x,.47,chairZ+.184],
      [x,.582,chairZ+.155],[x,.604,chairZ+.109],[x,.596,chairZ-.139]],.017,18);
    tubo(tuboVisita,[[x,.024,chairZ-.228],[x,.37,chairZ-.178],
      [x,.51,chairZ-.180],[x,.76,chairZ-.213]],.018,12);
    for(const z of [-.229,.231])round("#4c3d55",x,.025,chairZ+z,.022,.043);
    almofada("#5c4866",x,.612,chairZ+.032,.080,.295,.032,.040,-1.62);
    rod(tuboVisita,[x,.432,chairZ-.147],[x,.432,chairZ+.142],.014);
  }
  for(const z of [-.132,.128])rod("#75647e",[chairX-.247,.421,chairZ+z],[chairX+.247,.421,chairZ+z],.016);
  almofada(conchaVisita,chairX,.441,chairZ,.515,.472,.122,.053,-Math.PI/2);
  almofada(vinilVisita,chairX,.483,chairZ+.012,.477,.424,.113,.066,-1.47,0,.012);
  almofada(conchaVisita,chairX,.736,chairZ-.193,.516,.407,.103,.065,-.19,0,.024,.07);
  almofada(vinilVisita,chairX,.746,chairZ-.161,.475,.369,.091,.074,-.19,0,.027,.065);
  // Bolsa termosselada. A borda plana destaca o volume do líquido de perfil.
  const ix=-.97,iz=-.53;
  round("#968c9f",ix,.701,iz,.018,1.175);
  round("#cec2c9",ix,1.646,iz,.010,.762);
  round("#647780",ix,1.272,iz,.026,.067);
  box("#6c8586",ix+.029,1.277,iz,.041,.021,.023,0,0,.19);
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5, x=ix+Math.cos(a)*.22,z=iz+Math.sin(a)*.22;
    rod(metal,[ix,.14,iz],[x,.076,z],.014); round(dark,x,.045,z,.031,.026,.031,0,Math.PI/2);
  }
  const bx=ix+.16,bz=iz+.035;
  tubo("#cec2c9",[[ix,2.012,iz],[ix+.025,2.028,iz],[bx-.036,2.028,iz],
    [bx,2.016,iz],[bx,1.992,bz],[bx,1.989,bz+.011],[bx,2.001,bz+.017]],.006,18);
  // Fileira por fileira: largura da solda, profundidade do líquido e altura do menisco.
  const perfilBolsa=[[1.702,.042,.004],[1.711,.061,.010],[1.727,.074,.021],
    [1.750,.077,.027],[1.852,.077,.028],[1.870,.075,.023],[1.877,.074,.012],
    [1.907,.069,.010],[1.933,.060,.006],[1.945,.056,.003]];
  const xs=[-1,-.89,-.58,0,.61,.90,1];
  function faceBolsa(sinal){
    const pts=[],indices=[];
    for(const [y,w,d] of perfilBolsa){
      for(const t of xs){
        const barriga=Math.pow(Math.max(0,1-Math.abs(t)**2),.70);
        const dobra=.0017*Math.cos(t*13+y*37)*barriga;
        pts.push(bx+t*w,y,bz+sinal*(.002+d*barriga+dobra));
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(pts,3));
    for(let j=0;j<perfilBolsa.length-1;j++){
      indices.length=0;
      for(let i=0;i<xs.length-1;i++){
        const a=j*xs.length+i,b=a+1,c=a+xs.length,e=c+1;
        indices.push(...(sinal===1?[a,b,c,b,e,c]:[a,c,b,b,c,e]));
      }
      g.setIndex(indices);g.computeVertexNormals();
      const tinta=j===5?"#efece2":j<5?"#d8dcd6":"#dcdad6";
      const inicio=colors.length;
      emit(g,tinta,0,0,0,1,1,1);
      if(j<5){
        for(let k=inicio;k<colors.length;k+=3){
          const fundo=1-T.MathUtils.smoothstep(positions[k+1],1.702,1.840);
          colors[k]*=1-.19*fundo;colors[k+1]*=1-.12*fundo;colors[k+2]*=1-.14*fundo;
        }
      }
    }
    g.dispose();
  }
  faceBolsa(1);faceBolsa(-1);
  for(const side of [-1,1]){
    tubo("#d8ded4",perfilBolsa.map(([y,w])=>[bx+side*w,y,bz]),.0025,12);
    rod("#c6c3c6",[bx+side*.048,1.944,bz],[bx+side*.014,1.980,bz],.0045);
  }
  const ilhos=new T.TorusGeometry(.011,.0035,5,12);
  emit(ilhos,"#d9d3cc",bx,1.987,bz,1,1,1);ilhos.dispose();
  rod("#cec9c7",[bx-.056,1.945,bz],[bx+.056,1.945,bz],.004);
  box("#f4e9d6",bx-.013,1.819,bz+.031,.088,.065,.0025);
  box("#4a666e",bx-.020,1.838,bz+.033,.058,.006,.001);
  for(let i=0;i<3;i++) box("#838887",bx-.022,1.825-i*.007,bz+.033,.052-i*.005,.002,.001);
  for(let i=0;i<12;i++){
    const largura=i%3===0?.0022:.0011;
    box("#515f64",bx-.040+i*.0036,1.796,bz+.033,largura,.007,.0008);
  }
  for(const lado of [-1,1]){
    tubo("#bbcfc9",[[bx+lado*.062,1.726,bz+.012],[bx+lado*.058,1.732,bz+.017],
      [bx+lado*.054,1.746,bz+.022],[bx+lado*.057,1.759,bz+.022]],.0013,6);
    tubo("#d5dad7",[[bx+lado*.061,1.922,bz+.005],[bx+lado*.046,1.914,bz+.009],
      [bx+lado*.039,1.901,bz+.012]],.0013,5);
  }
  for(let i=0;i<7;i++){
    box("#577980",bx+.044,1.742+i*.017,bz+.023,i%2?.009:.016,.002,.001);
  }
  round("#9aaba7",bx,1.695,bz,.007,.024);
  round("#a0b4b1",bx-.031,1.692,bz,.008,.027);
  round("#c18677",bx-.031,1.675,bz,.010,.011);
  round("#829e9b",bx,1.676,bz,.011,.022);
  for(const s of [-1,1]) rod("#b7c9c7",[bx+s*.008,1.668,bz],[bx+s*.006,1.593,bz],.0018);
  round("#a4c1b9",bx,1.598,bz,.008,.021);
  tubo("#a5b6b3",[[bx,1.59,bz],[bx-.012,1.43,bz-.011],[bx-.054,1.17,bz+.010],
    [bx-.025,.95,bz+.052],[-.70,.824,-.355],[-.536,.855,-.298]],.0031,28);
  box("#77a99a",bx-.044,1.23,bz+.001,.016,.041,.009,0,0,-.13);
  // Régua de cabeceira embutida em painéis laváveis. A luminária de leitura
  // tem difusor recuado; os engates ficam abaixo, fora da área do travesseiro.
  for(let i=0;i<5;i++){
    const x=(i-2)*.58;
    box("#968c9e",x,1.42,3.234,.577,1.64,.054);
    box(i%2?"#baaeb9":"#bfb3bb",x,1.42,3.195,.569,1.62,.034);
  }
  box("#776779",0,1.48,3.146,2.79,.282,.075);
  box("#c0b4bc",0,1.49,3.097,2.74,.194,.041);
  for(let i=0;i<3;i++){
    const x=-.91+i*.20;
    round("#7b7482",x,1.49,3.066,.052,.028,.052,Math.PI/2);
    round(["#9fbdac","#b9adc4","#d5b98f"][i],x,1.49,3.049,.041,.012,.041,Math.PI/2);
    round("#5b5562",x,1.49,3.040,.020,.010,.020,Math.PI/2);
  }
  for(const x of [.12,.32]){
    box("#ebe0d1",x,1.49,3.063,.121,.11,.016);
    for(const dx of [-.024,.024])box("#776e78",x+dx,1.49,3.052,.009,.022,.006);
  }
  box("#887c88",.82,1.74,3.125,.71,.113,.116);
  led("#f0ddbf",.82,1.701,3.064,.64,.028,.009);
  // Recessed practicals and ventilation grille.
  for(const z of [-1.53,1.23]) {
    box("#a597a9",-.65,3.085,z,1.33,.058,.47);
    led("#ffeac4",-.65,3.047,z,1.20,.012,.37);
  }
  for(let i=0;i<9;i++) box("#897c93",1.63+i*.055,3.083,-.62,.022,.032,.54);

  const atualizarAmbiente=montarAmbientacaoClinica(scene,{box,rod,tubo,led,emit});
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  geometry.computeBoundingSphere();
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true}));
  mesh.onBeforeRender=atualizarAmbiente;
  mesh.name="Quarto, mobiliário e vista urbana";
  room.add(mesh);scene.add(room);
  for(const geo of [cube,cylinder,sphere,sheet]) geo.dispose();
  return room;
}
