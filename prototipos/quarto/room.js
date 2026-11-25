import * as T from "../../demo/assets/three.module.min.js";

const renderer = new T.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
renderer.setClearColor("#122b2c");
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.24;
document.body.prepend(renderer.domElement);

const scene = new T.Scene();
const camera = new T.OrthographicCamera();
camera.position.set(7.9,7.15,10);
camera.lookAt(-.03,.91,-.15);
function resize() {
  const ratio = innerWidth/innerHeight;
  const height = Math.max(8.65,11.8/ratio);
  Object.assign(camera,{left:-height*ratio/2,right:height*ratio/2,top:height/2,bottom:-height/2,near:.1,far:45});
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
}
addEventListener("resize",resize); resize();

scene.add(new T.HemisphereLight("#c9e1ee","#4f3a42",1.40));
const sun = new T.DirectionalLight("#ffd3a0",2.5);
sun.position.set(-2,6,-.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.1,far:20});
sun.shadow.normalBias=.027;
scene.add(sun);
const fill=new T.DirectionalLight("#b9d8d5",.85);
fill.position.set(2.5,3,7);
scene.add(fill);
const deskLight = new T.PointLight("#ffbc7d",13,4.8);
deskLight.position.set(2.45,1.74,-1.88);
scene.add(deskLight);
const monitorLight = new T.PointLight("#5ef1db",5,3.2);
monitorLight.position.set(1.95,1.64,-2.28);
scene.add(monitorLight);

const geometry = {
  box:new T.BoxGeometry(1,1,1), sphere:new T.SphereGeometry(.5,22,16),
  cylinder:new T.CylinderGeometry(.5,.5,1,30)
};
const paints = new Map();
function paint(color,glow=0){
  const key=color+":"+glow;
  if(!paints.has(key)) paints.set(key,new T.MeshStandardMaterial({color,roughness:.79,emissive:color,emissiveIntensity:glow}));
  return paints.get(key);
}
function part(parent, shape, color, x,y,z,w,h,d){
  const mesh=new T.Mesh(geometry[shape],paint(color));
  mesh.position.set(x,y,z);
  mesh.scale.set(w,h,d);
  mesh.receiveShadow=true;
  parent.add(mesh);
  return mesh;
}
const room = await fetch("./Assets/Resources/Room.json").then(r=>r.json());
const batches = new Map();
for(const p of room.parts){
  const key=[p.shape,p.color,p.glow].join(":");
  if(!batches.has(key)) batches.set(key,[]);
  batches.get(key).push(p);
}
const pose=new T.Object3D();
for(const group of batches.values()){
  const {shape,color,glow} = group[0];
  const mesh=new T.InstancedMesh(geometry[shape],paint(color,glow),group.length);
  group.forEach((p,i)=>{
    pose.position.set(p.x,p.y,p.z);
    pose.rotation.set(...[p.rx,p.ry,p.rz].map(T.MathUtils.degToRad));
    pose.scale.set(p.w,p.h,p.d);pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);
  });
  mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);
}

const actor = new T.Group();
scene.add(actor);
actor.position.set(-.6,0,1.83);
const coat="#cf6445", trousers="#243e49", skin="#b87954", hair="#302833";
part(actor,"sphere",coat,0,.79,0,.46,.58,.31);
part(actor,"sphere","#e69c63",0,1.006,-.035,.32,.25,.29);
part(actor,"sphere",skin,0,1.17,0,.385,.393,.355);
part(actor,"sphere",hair,0,1.29,-.047,.394,.265,.38);
part(actor,"sphere",hair,-.104,1.292,.079,.215,.106,.235).rotation.z=-.35;
const legs=[],arms=[];
for(const side of [-1,1]){
  part(actor,"sphere",skin,side*.194,1.145,-.004,.066,.104,.08);
  part(actor,"sphere","#231e25",side*.085,1.178,.163,.026,.034,.025);
  const leg=new T.Group();actor.add(leg);leg.position.set(side*.112,.59,0);legs.push(leg);
  part(leg,"sphere",trousers,0,-.225,0,.159,.48,.175);
  part(leg,"sphere","#e0bc8e",0,-.476,.04,.175,.105,.27);
  const arm=new T.Group();actor.add(arm);arm.position.set(side*.267,.937,0);arm.rotation.z=side*.13;arms.push(arm);
  part(arm,"sphere",coat,0,-.135,0,.14,.28,.157);
  part(arm,"sphere",skin,0,-.274,0,.115,.12,.117);
}
part(actor,"sphere",skin,0,1.144,.179,.070,.059,.065);
part(actor,"box","#f9d69b",.098,.856,.151,.069,.038,.018);
const shadowTexture=document.createElement("canvas");
shadowTexture.width=shadowTexture.height=64;
const shade=shadowTexture.getContext("2d");
const gradient=shade.createRadialGradient(32,32,2,32,32,31);
gradient.addColorStop(0,"#291e20a8");gradient.addColorStop(1,"#291e2000");
shade.fillStyle=gradient;shade.fillRect(0,0,64,64);
const shadow=new T.Mesh(new T.PlaneGeometry(.74,.61),new T.MeshBasicMaterial({
  map:new T.CanvasTexture(shadowTexture),transparent:true,depthWrite:false
}));
shadow.rotation.x=-Math.PI/2;
scene.add(shadow);

const deskRing = new T.Mesh(new T.RingGeometry(.35,.375,60),new T.MeshBasicMaterial({color:"#ffd292",side:T.DoubleSide}));
deskRing.position.set(1.98,.027,-1.16);
deskRing.rotation.x=-Math.PI/2;
scene.add(deskRing);

const keys=new Set(), call=document.querySelector("#call"), frame=call.querySelector("iframe");
const enter=document.querySelector("#enter"),hint=document.querySelector("#hint");
function nearDesk(){return Math.hypot(actor.position.x-1.98,actor.position.z+1.41)<1.12;}
function openCall(){
  if(!nearDesk()||!call.hidden)return;
  keys.clear();call.hidden=false;frame.src="../../demo/?cena=portal";
}
function closeCall(){frame.src="about:blank";call.hidden=true;keys.clear();}
enter.onclick=openCall;
document.querySelector("#back").onclick=closeCall;
addEventListener("keydown",event=>{
  const key=event.key.toLowerCase();
  if(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"].includes(key))event.preventDefault();
  if(key==="e"&&!event.repeat)openCall();
  if(key==="escape"&&!call.hidden)closeCall();
  keys.add(key);
});
addEventListener("keyup",event=>keys.delete(event.key.toLowerCase()));
addEventListener("blur",()=>keys.clear());

function blocked(x,z){
  return x< -4.0||x>4.03||z< -2.98||z>3.02
    ||(x< -1.84&&z<1.19&&z> -2.23)
    ||(x>.57&&x<3.59&&z< -1.91)
    ||(x< -2.76&&z>1.21&&z<2.12)
    ||(Math.hypot(x-3.65,z-.85)<.46);
}
const clock=new T.Clock();
function tick(){
  const dt=Math.min(clock.getDelta(),.10), t=clock.elapsedTime;
  let x=Number(keys.has("d")||keys.has("arrowright"))-Number(keys.has("a")||keys.has("arrowleft"));
  let z=Number(keys.has("s")||keys.has("arrowdown"))-Number(keys.has("w")||keys.has("arrowup"));
  const step=Math.hypot(x,z);
  if(step&&call.hidden){
    x/=step;z/=step;
    const px=actor.position.x+x*dt*2.15,pz=actor.position.z+z*dt*2.15;
    if(!blocked(px,actor.position.z))actor.position.x=px;
    if(!blocked(actor.position.x,pz))actor.position.z=pz;
    actor.rotation.y=Math.atan2(x,z);
  }
  const stride=step&&call.hidden ? Math.sin(t*13)*.46:0;
  legs.forEach((leg,i)=>leg.rotation.x=T.MathUtils.lerp(leg.rotation.x,stride*(i?1:-1),.25));
  arms.forEach((arm,i)=>arm.rotation.x=T.MathUtils.lerp(arm.rotation.x,-stride*(i?1:-1),.25));
  enter.hidden=!nearDesk();hint.hidden=nearDesk();
  deskRing.scale.setScalar(1+Math.sin(t*2.6)*.09);
  shadow.position.set(actor.position.x,.053,actor.position.z);
  if(call.hidden) renderer.render(scene,camera);
  requestAnimationFrame(tick);
}
renderer.shadowMap.needsUpdate=true;
tick();
