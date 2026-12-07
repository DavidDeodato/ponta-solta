import * as T from "../../demo/assets/three.module.min.js";
import {criarPersonagemAnimado} from "./personagens-animados.js";

// Table and chair centres from buildShop. The counter is wide with a free aisle in front.
const mobilia = [
  [-3.48,-2.64,.81],[-1.63,-2.76,.81],[-3.57,.40,.81],[3.90,-.72,.81],[.075,-1.70,.81],
  [-3.5,-1.84,.46],[-1.62,-1.85,.46],[-4.28,.50,.46],[-3.46,1.25,.46],
  [3.34,.05,.46],[4.54,-.49,.46],[0,-.55,.48],
];
const PI2 = Math.PI*2;
const clamp=T.MathUtils.clamp;

function passagemLivre(x,z) {
  if(x>-.04 && z< -2.57)return false;
  return mobilia.every(([cx,cz,r])=>(x-cx)**2+(z-cz)**2>r*r);
}

function roupaDoJogador(base) {
  const material=base.clone();
  material.onBeforeCompile=shader=>{
    shader.vertexShader=`varying float modeloY;\n${shader.vertexShader}`.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\nmodeloY = position.y;"
    );
    shader.fragmentShader=`varying float modeloY;\n${shader.fragmentShader}`.replace("#include <map_fragment>", `
      #include <map_fragment>
      vec3 cor = diffuseColor.rgb;
      float valor = dot(cor,vec3(.2126,.7152,.0722));
      float tecido = smoothstep(.001,.009,cor.b-cor.g)*smoothstep(-.025,-.004,cor.b-cor.r);
      float bone = smoothstep(.88,.93,modeloY);
      float camisa = smoothstep(.48,.53,modeloY)*(1.0-smoothstep(.73,.80,modeloY));
      vec3 verde = vec3(.56,1.35,1.20)*(valor*1.60);
      vec3 telha = vec3(1.75,.70,.44)*(valor*1.52);
      diffuseColor.rgb = mix(cor,mix(verde,telha,bone),tecido*max(camisa,bone));
    `);
  };
  return material;
}

function sombraNoChao() {
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext("2d");
  const tinta=ctx.createRadialGradient(32,32,3,32,32,31);
  tinta.addColorStop(0,"#211529a8");
  tinta.addColorStop(.49,"#2115296b");
  tinta.addColorStop(1,"#21152900");
  ctx.fillStyle=tinta;ctx.fillRect(0,0,64,64);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const shadow=new T.Mesh(new T.PlaneGeometry(.81,.88),
    new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));
  shadow.position.y=.004;
  shadow.rotation.x=-Math.PI/2;
  return shadow;
}

export function criarJogador(scene,canvas) {
  const rig=criarPersonagemAnimado(globalThis.PersonagemCafe,{altura:1.73});
  const group=rig.root;
  group.name="Jogador";
  group.visible=false;
  rig.mesh.material=roupaDoJogador(rig.mesh.material);
  group.add(sombraNoChao());
  scene.add(group);
  const cameraPosition=new T.Vector3(), look=new T.Vector3();
  let facing, distance=0, blend=0, time=0;
  let cameraActive=false;

  function atualizar(eye,yaw,forward,side,dt) {
    const angle=yaw+Math.PI;
    facing??=angle;
    const requested=Math.hypot(forward,side);
    const passo=1.50*dt/Math.max(1,requested);
    const nextX=clamp(eye.x+(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*passo,-5.5,5.56);
    const nextZ=clamp(eye.z+(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*passo,-3.48,5.72);
    const x=passagemLivre(nextX,eye.z)?nextX:eye.x;
    const z=passagemLivre(x,nextZ)?nextZ:eye.z;
    const dx=x-eye.x,dz=z-eye.z,andou=Math.hypot(dx,dz);
    if(andou>1e-5) {
      const delta=T.MathUtils.euclideanModulo(Math.atan2(dx,dz)-facing+Math.PI,PI2)-Math.PI;
      facing+=delta*(1-Math.exp(-dt*13));
    }
    eye.x=x;eye.z=z;
    time+=dt;distance+=andou;
    blend=T.MathUtils.damp(blend,andou>1e-5?1:0,12,dt);
    rig.posarCaminhando(distance,blend,time);
    group.position.set(eye.x,0,eye.z);
    group.rotation.y=facing;
    canvas.dataset.gait=blend>.12?"walk":"idle";
    canvas.dataset.playerYaw=facing.toFixed(3);
    canvas.dataset.stride=distance.toFixed(3);
  }

  function camera(camera,eye,yaw,dt=0) {
    const sin=Math.sin(yaw),cos=Math.cos(yaw);
    const x=clamp(eye.x+sin*3.12+cos*.34,-5.79,5.82);
    const z=clamp(eye.z+cos*3.12-sin*.34,-4.27,6.18);
    if(!cameraActive)cameraPosition.set(x,2.33,z);
    else if(dt>0)cameraPosition.lerp(look.set(x,2.33,z),1-Math.exp(-dt*10));
    cameraActive=true;
    camera.position.copy(cameraPosition);
    camera.lookAt(eye.x-sin*.85+cos*.25,1.09,eye.z-cos*.85-sin*.25);
  }

  function mostrar(on) {
    group.visible=on;
    cameraActive=false;
    canvas.dataset.camera=on?"terceira-pessoa":"memoria";
  }

  return {atualizar,camera,mostrar};
}
