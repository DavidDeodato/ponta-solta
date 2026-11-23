import * as T from "./assets/three.module.min.js";
import {makePortal,makeMug} from "./room-events.js";

const ink = "#182422", jade = "#218d76", mint = "#8dd5ae", cream = "#ffe6a9", red = "#e95934", gold = "#ffac50";
const materials = new Map();
function shade(color) {
  if (!materials.has(color)) materials.set(color, new T.MeshToonMaterial({color, side:T.DoubleSide}));
  return materials.get(color);
}
const sphere = new T.SphereGeometry(1,32,24);
function joint(parent,x=0,y=0,z=0) {
  const g=new T.Group(); parent.add(g); g.position.set(x,y,z); return g;
}
function oval(parent,color,x,y,z,a,b,c) {
  const m=new T.Mesh(sphere,shade(color)); m.position.set(x,y,z); m.scale.set(a,b,c); parent.add(m); return m;
}
// A tapered stroke with real volume, for limbs, horns, feelers and curled tails.
function stroke(parent,color,points,widths) {
  const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
  const steps=32,sides=10,frames=curve.computeFrenetFrames(steps,false),verts=[],indices=[];
  for(let j=0;j<=steps;j++) {
    const t=j/steps, center=curve.getPointAt(t), f=t*(widths.length-1), lo=Math.floor(f);
    const w=T.MathUtils.lerp(widths[lo],widths[Math.min(lo+1,widths.length-1)],f-lo);
    for(let i=0;i<sides;i++) {
      const angle=i*2*Math.PI/sides;
      const p=center.clone().addScaledVector(frames.normals[j],w*Math.cos(angle)).addScaledVector(frames.binormals[j],w*Math.sin(angle));
      verts.push(p.x,p.y,p.z);
      if(j<steps){const a=j*sides+i,b=j*sides+(i+1)%sides;indices.push(a,b,a+sides,b,b+sides,a+sides);}
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(verts,3));geo.setIndex(indices);geo.computeVertexNormals();
  const m=new T.Mesh(geo,shade(color));parent.add(m);return m;
}
function plate(parent,color,start,curves,depth=.055) {
  const s=new T.Shape();s.moveTo(...start);for(const c of curves)s.bezierCurveTo(...c);s.closePath();
  const geo=new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:.023,bevelSize:.021,bevelSegments:3,curveSegments:16});
  const m=new T.Mesh(geo,shade(color));parent.add(m);return m;
}
function eye(parent,x,y,z,size,look=0) {
  oval(parent,ink,x,y,z,size*1.08,size*1.13,size*.66);
  oval(parent,cream,x,y,z+.025,size,size*1.07,size*.66);
  oval(parent,ink,x+look,y-.018,z+size*.58,size*.49,size*.66,size*.24);
  oval(parent,"#fff5d6",x+look-size*.14,y+size*.23,z+size*.78,size*.16,size*.17,size*.07);
}
function gecko(){
  const root=new T.Group(),body=joint(root);
  oval(body,jade,-.15,-.02,0,.66,.36,.31);
  stroke(body,jade,[[-.65,0,0],[-1.02,.15,0],[-1.04,.55,-.04],[-.79,.66,0],[-.65,.48,.03],[-.77,.39,.05]],[.20,.14,.10,.07,.045,.01]);
  for(const side of [-1,1]) for(const x of [-.49,.20]){
    const z=side*.21;
    stroke(body,jade,[[x,-.08,z],[x-.13,-.27,z+side*.13],[x+.01,-.40,z+side*.17]],[.115,.085,.047]);
    for(const dx of [-.12,0,.12])stroke(body,mint,[[x+.01,-.39,z+side*.17],[x+.07+dx,-.425,z+side*.23],[x+.12+dx,-.41,z+side*.26]],[.043,.031,.018]);
  }
  const head=joint(body,.40,.22,.05);head.rotation.y=.14;
  for(let i=0;i<7;i++){const x=-.85+i*.21,y=.17+Math.sin(i/7*Math.PI)*.13;stroke(body,red,[[x,y,-.06],[x-.04,y+.16,-.08],[x-.09,y+.23,-.09]],[.085,.055,.004]);}
  oval(head,mint,.03,.04,.00,.42,.34,.32);oval(head,jade,.19,-.08,.19,.33,.20,.24);
  eye(head,-.12,.17,.25,.19,.045);eye(head,.23,.16,.24,.16,.028);
  stroke(head,ink,[[.00,-.11,.41],[.15,-.15,.44],[.36,-.10,.38]],[.013,.017,.008]);
  for(let i=0;i<5;i++)oval(body,gold,-.58+i*.17,.09+Math.sin(i)*.055,.275,.041,.05,.018);
  return {root,animate(t){head.rotation.z=.075*Math.sin(2*t);body.rotation.y=.30*Math.sin(1.2*t);body.position.y=.035*Math.sin(3*t);}};
}
function moth(){
  const root=new T.Group(),wings=[];
  for(const side of [-1,1]){
    const hinge=joint(root,side*.08,.05,0);wings.push([hinge,side]);const wing=joint(hinge);wing.scale.x=side;
    plate(wing,ink,[0,.08],[[.15,.41,.72,.90,1.17,.86],[1.38,.78,1.18,.13,.78,-.02],[1.02,-.21,.74,-.56,.48,-.59],[.22,-.65,.22,-.26,0,-.12],[0,-.05,0,.02,0,.08]]);
    const panel=plate(wing,jade,[.08,.13],[[.42,.57,.83,.81,1.09,.78],[1.18,.60,1.08,.18,.73,.07],[.49,-.04,.36,.08,.08,.13]]);panel.position.z=.065;
    const lower=plate(wing,red,[.18,-.12],[[.4,-.03,.60,.02,.72,-.06],[.89,-.20,.62,-.51,.46,-.49],[.28,-.44,.22,-.25,.18,-.12]]);lower.position.z=.065;
    for(const [col,r,z] of [[cream,.236,.14],[red,.165,.16],[ink,.100,.18],[mint,.053,.20]])oval(wing,col,.8,.40,z,r,r*.8,.027);
    for(const [x,y] of [[.42,.30],[.57,.50],[1.03,.57],[.45,-.3],[.60,-.21]])oval(wing,cream,x,y,.15,.037,.052,.018);
  }
  oval(root,ink,0,-.10,.12,.17,.39,.18);oval(root,gold,0,.13,.14,.22,.22,.20);
  eye(root,-.105,.19,.30,.088);eye(root,.105,.19,.30,.088);
  for(const s of [-1,1])stroke(root,gold,[[s*.08,.28,.1],[s*.13,.48,.08],[s*.31,.63,.05],[s*.36,.59,.06]],[.044,.032,.023,.012]);
  return {root,animate(t){for(const [h,s] of wings)h.rotation.y=s*(.22+.42*Math.sin(t*5));root.rotation.z=.09*Math.sin(t*1.4);}};
}
function bat(){
  const root=new T.Group(),wings=[];
  for(const side of [-1,1]){
    const h=joint(root,side*.26,-.05,-.12);wings.push([h,side]);const g=joint(h);g.scale.x=side;
    plate(g,"#266c66",[0,0],[[.17,.16,.50,.44,.84,.47],[.8,.29,.93,.20,1.04,.14],[.79,.14,.72,-.08,.73,-.21],[.58,-.09,.41,-.16,.36,-.30],[.22,-.17,.09,-.18,0,-.16]]);
    stroke(g,mint,[[0,0,.08],[.40,.26,.09],[.82,.45,.08]],[.043,.030,.008]);
  }
  oval(root,"#254e4a",0,-.21,0,.31,.36,.28);oval(root,cream,0,-.24,.23,.18,.23,.07);
  const head=joint(root,0,.16,.11);oval(head,"#214b49",0,0,0,.43,.37,.30);
  for(const side of [-1,1]){
    const ear=joint(head,side*.25,.15,-.03);ear.scale.x=side;
    plate(ear,mint,[0,0],[[.01,.17,.14,.37,.25,.47],[.30,.28,.25,.02,.14,-.04],[.10,-.06,.04,-.04,0,0]]);
    const inner=plate(ear,red,[.07,.05],[[.09,.22,.16,.30,.20,.34],[.22,.20,.17,.09,.14,.05],[.12,.03,.09,.04,.07,.05]],.02);inner.position.z=.085;
    eye(head,side*.17,.06,.24,.127,-side*.017);oval(head,red,side*.27,-.08,.225,.068,.044,.032);
    oval(root,ink,side*.16,-.52,.09,.085,.10,.09);
  }
  oval(head,cream,0,-.11,.269,.15,.09,.071);oval(head,ink,0,-.07,.338,.054,.035,.029);
  for(const x of [-.075,.075])stroke(head,cream,[[x,-.15,.31],[x,-.205,.305]],[.03,.004]);
  return {root,animate(t){head.rotation.z=.10*Math.sin(t*1.55);for(const [h,s] of wings)h.rotation.z=s*.25*Math.sin(t*5.5);}};
}
export const species=[
  {name:"Fresta",type:"Portal",sceneAnchor:[.205,.50,1.0],line:"Essa parede sempre deu para outro lugar?",make:makePortal},
  {name:"Caneca",type:"Objeto instável",sceneAnchor:[.13,.827,1.20],line:"Você viu a caneca sumir da mesa também?",make:makeMug},
  {name:"Fagulha",type:"Lagarto",line:"Esse aí no seu ombro também veio para a entrevista?",make:gecko},
  {name:"Íris",type:"Mariposa",flying:true,left:true,line:"Um instante… essas asas atrás de você têm olhos?",make:moth},
  {name:"Nox",type:"Gato-morcego",flying:true,line:"Ele costuma aparecer nas suas reuniões?",make:bat}
];
export function createCreatures(canvas){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.setClearColor(0,0);renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-3,3,2,-2,.1,50);camera.position.z=8;
  scene.add(new T.HemisphereLight(0xfff0d6,0x507568,2.05));
  const light=new T.DirectionalLight(0xffedc5,2.05);light.position.set(-3,5,5);scene.add(light);
  const anchor=joint(scene);const models=species.map(x=>x.make());models.forEach(m=>anchor.add(m.root));
  // Draw only depth where the segmentation mask sees a person. Background objects
  // then fail the depth test there, leaving the live webcam visible in front.
  const maskCanvas=document.createElement("canvas");maskCanvas.width=256;maskCanvas.height=160;
  const maskContext=maskCanvas.getContext("2d"),maskTexture=new T.CanvasTexture(maskCanvas);
  maskTexture.generateMipmaps=false;maskTexture.minFilter=T.LinearFilter;
  const cutout=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{person:{value:maskTexture}},colorWrite:false,depthWrite:true,
    vertexShader:"varying vec2 coord; void main(){coord=uv;gl_Position=vec4(position.xy,-0.95,1.);}",
    fragmentShader:"uniform sampler2D person;varying vec2 coord;void main(){if(texture2D(person,coord).a<0.55)discard;gl_FragColor=vec4(0.);}"
  }));
  cutout.frustumCulled=false;cutout.renderOrder=-100;scene.add(cutout);
  let current=0,raf=0,start=0,tx=.72,ty=.62,scale=.37,px=tx,py=ty,w=0,h=0;
  let onWall=false;
  function select(i){current=i;onWall=Boolean(species[i].sceneAnchor);cutout.visible=onWall;models.forEach((m,k)=>m.root.visible=k===i);}
  function frame(now){
    const t=(now-start)/1000,cw=canvas.clientWidth,ch=canvas.clientHeight;
    if(cw&&ch){
      if(cw!==w||ch!==h){w=cw;h=ch;renderer.setSize(w,h,false);camera.left=-w/h*2;camera.right=w/h*2;camera.updateProjectionMatrix();}
      px+=(tx-px)*(onWall?1:.13);py+=(ty-py)*(onWall?1:.13);
      const flying=species[current].flying;
      anchor.position.set((px-.5)*4*w/h+(flying?.14*Math.sin(t*1.4):0),(.5-py)*4+(flying?.13*Math.sin(t*2.5):0),0);
      anchor.scale.setScalar(onWall?scale:scale*2.35);anchor.rotation.y=onWall?0:.28*Math.sin(t*.85)+.09;
      models[current].animate(t);renderer.render(scene,camera);
    }
    raf=requestAnimationFrame(frame);
  }
  select(0);
  return {select,start(){if(raf)return;start=performance.now();raf=requestAnimationFrame(frame);},
    stop(){cancelAnimationFrame(raf);raf=0;maskContext.clearRect(0,0,256,160);maskTexture.needsUpdate=true;},
    mask(source){maskContext.clearRect(0,0,256,160);maskContext.drawImage(source,0,0,256,160);maskTexture.needsUpdate=true;},
    anchor(x,y,s){tx=x;ty=y;scale=s;}};
}
