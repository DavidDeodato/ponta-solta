import * as Three from "../../demo/assets/three.module.min.js";

const Vec = (x=0,y=0,z=0) => new Three.Vector3(x,y,z);
const pale = new Three.Color("#cfaefb");
const violet = new Three.Color("#8b60b3");
const plum = new Three.Color("#583676");
const coral = new Three.Color("#ff906f");
const yellow = new Three.Color("#ffce8e");
const digits = [
  {indices:[1,2,3,4], radius:.154},
  {indices:[5,6,7,8], radius:.127},
  {indices:[9,10,11,12], radius:.132},
  {indices:[13,14,15,16], radius:.123},
  {indices:[17,18,19,20], radius:.105},
];

function meshGrid(rings,sides,material,palette) {
  const geometry = new Three.BufferGeometry();
  const positions = new Three.BufferAttribute(new Float32Array(rings*sides*3),3);
  const colors = [];
  const indices = [];
  positions.setUsage(Three.DynamicDrawUsage);
  for (let row=0;row<rings;row++) {
    const color = palette(row/(rings-1));
    for (let i=0;i<sides;i++) {
      colors.push(color.r,color.g,color.b);
      if (row === rings-1) continue;
      const a=row*sides+i,b=row*sides+(i+1)%sides;
      indices.push(a,b,a+sides,b,b+sides,a+sides);
    }
  }
  geometry.setAttribute("position",positions);
  geometry.setAttribute("color",new Three.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  const mesh = new Three.Mesh(geometry,material);
  mesh.frustumCulled = false;
  return {mesh,positions,rings,sides};
}

function finish({mesh,positions}) {
  positions.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
}

function surfaceOfFinger(tube,path,normal,radius) {
  const curve = new Three.CatmullRomCurve3(path);
  for (let row=0;row<tube.rings;row++) {
    const t=row/(tube.rings-1);
    const center=curve.getPoint(t);
    const direction=curve.getTangent(t);
    const side=Vec().crossVectors(normal,direction);
    if (side.lengthSq() < .0001) side.crossVectors(Math.abs(direction.x) < .8 ? Vec(1) : Vec(0,1),direction);
    side.normalize();
    const top=Vec().crossVectors(direction,side).normalize();
    // Taper the finger and close the tube with a rounded fingertip.
    const cap=Math.sqrt(Math.max(.001,1-Math.pow(Math.max(0,(t-.81)/.19),2)));
    const knuckles=1 + .085*Math.exp(-Math.pow((t-.49)/.10,2));
    const width=radius*(1-t*.34)*cap*knuckles;
    for (let i=0;i<tube.sides;i++) {
      const angle=2*Math.PI*i/tube.sides;
      const p=center.clone().addScaledVector(side,Math.cos(angle)*width)
        .addScaledVector(top,Math.sin(angle)*width*.92);
      tube.positions.setXYZ(row*tube.sides+i,p.x,p.y,p.z);
    }
  }
  finish(tube);
}

function rig(scene,material) {
  const group = new Three.Group();
  group.visible = false;
  const tubes = digits.map(() => meshGrid(21,14,material,t =>
    violet.clone().lerp(plum,.22*Math.sin(t*Math.PI))
      .lerp(pale,Three.MathUtils.smoothstep(t,.79,1)*.72)
  ));
  const palm = meshGrid(11,32,material,t => violet.clone().lerp(plum,Math.abs(t-.5)*.24));
  const cuff = meshGrid(9,20,material,t => t>.43 && t<.68 ? yellow : t<.35 ? coral : plum);
  group.add(palm.mesh,cuff.mesh,...tubes.map(({mesh}) => mesh));
  scene.add(group);

  function update(landmarks,aspect) {
    group.visible = !!landmarks;
    if (!landmarks) return;
    const points=landmarks.map(({x,y,z})=>Vec((.5-x)*aspect,.5-y,Number.isFinite(z)?-z*aspect:0));
    const wrist=points[0];
    const spread=points[5].clone().sub(points[17]);
    const width=Math.max(spread.length(),.015);
    const up=points[9].clone().sub(wrist).normalize();
    const side=spread.clone().normalize();
    const normal=Vec().crossVectors(side,up).normalize();
    if (normal.lengthSq() < .1) normal.set(0,0,1);

    tubes.forEach((tube,i) => {
      const {indices,radius}=digits[i];
      const path=indices.map(index=>points[index]);
      const base=path[0].clone().lerp(wrist,i===0 ? .23 : .25);
      const end=path[3].clone().addScaledVector(path[3].clone().sub(path[2]).normalize(),width*.025);
      surfaceOfFinger(tube,[base,...path.slice(0,3),end],normal,width*radius);
    });

    const rim=[
      wrist.clone().addScaledVector(side,width*.34).addScaledVector(up,-width*.09),
      points[1].clone().lerp(points[5],.15).addScaledVector(side,width*.09),
      points[5].clone().addScaledVector(side,width*.12),
      points[9].clone().addScaledVector(up,width*.075),
      points[13].clone().addScaledVector(up,width*.055),
      points[17].clone().addScaledVector(side,-width*.12),
      wrist.clone().lerp(points[17],.43).addScaledVector(side,-width*.23),
      wrist.clone().addScaledVector(side,-width*.33).addScaledVector(up,-width*.085),
    ];
    const outline=new Three.CatmullRomCurve3(rim,true);
    const palmRim=Array.from({length:palm.sides},(_,i)=>outline.getPoint(i/palm.sides));
    const middle=wrist.clone().lerp(points[9],.55);
    for (let row=0;row<palm.rings;row++) {
      const arch=Math.PI*row/(palm.rings-1);
      palmRim.forEach((point,i) => {
        const p=middle.clone().lerp(point,Math.max(.01,Math.sin(arch)))
          .addScaledVector(normal,Math.cos(arch)*width*.21);
        palm.positions.setXYZ(row*palm.sides+i,p.x,p.y,p.z);
      });
    }
    finish(palm);

    const cuffStart=wrist.clone().addScaledVector(up,-width*.45);
    const cuffEnd=wrist.clone().addScaledVector(up,width*.13);
    for (let row=0;row<cuff.rings;row++) {
      const t=row/(cuff.rings-1);
      const center=cuffStart.clone().lerp(cuffEnd,t);
      const size=width*(.355-t*.025)*(row===0||row===cuff.rings-1 ? .94 : 1);
      for (let i=0;i<cuff.sides;i++) {
        const angle=2*Math.PI*i/cuff.sides;
        const p=center.clone().addScaledVector(side,Math.cos(angle)*size)
          .addScaledVector(normal,Math.sin(angle)*size*.65);
        cuff.positions.setXYZ(row*cuff.sides+i,p.x,p.y,p.z);
      }
    }
    finish(cuff);
  }
  return {update};
}

export function createGloves(canvas,{mapToStage=false}={}) {
  const renderer=new Three.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:mapToStage});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
  const scene=new Three.Scene();
  const camera=new Three.OrthographicCamera(-.5,.5,.5,-.5,.05,10);
  camera.position.z=3;
  const key=new Three.DirectionalLight("#ffe9d9",2.3);
  key.position.set(-1,2,3);
  const rim=new Three.DirectionalLight("#c0adff",2.4);
  rim.position.set(2,1,-1);
  scene.add(new Three.HemisphereLight("#f5e4ff","#67507a",1.42),key,rim);
  const material=new Three.MeshStandardMaterial({vertexColors:true,roughness:.67,side:Three.DoubleSide});
  const gloves=[rig(scene,material),rig(scene,material)];
  let aspect=1;
  function resize() {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if (!w || !h) return;
    const frameAspect=w/h;
    const halfHeight=mapToStage ? .5 : Math.max(.5,aspect/frameAspect/2);
    camera.top=halfHeight;camera.bottom=-halfHeight;
    camera.left=-halfHeight*frameAspect;camera.right=halfHeight*frameAspect;
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
    renderer.render(scene,camera);
  }
  new ResizeObserver(resize).observe(canvas);
  return {
    draw(hands,width,height) {
      const nextAspect=mapToStage ? canvas.clientWidth/canvas.clientHeight : width/height;
      if (aspect !== nextAspect) {aspect=nextAspect;resize();}
      gloves.forEach((glove,i)=>glove.update(hands[i],aspect));
      canvas.dataset.hands=String(hands.length);
      renderer.render(scene,camera);
    }
  };
}
