import * as T from "../../demo/assets/three.module.min.js";
import {buildShop, buildWitness} from "./padaria.js";
import {criarJogador} from "./jogador.js";

export function createCafe(canvas, room) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.outputColorSpace=T.SRGBColorSpace;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(53,1,.05,70);
  scene.background=new T.Color(0xc7afc6);
  scene.fog=new T.FogExp2(0xbfa7bf,.019);
  buildShop(scene);
  const focusZ=-.70,witness=buildWitness(scene,focusZ),pose=witness.pose;
  const player=criarJogador(scene,canvas);
  const receiptPrint=room.querySelector("#receipt-print");
  if(receiptPrint){
    const paper=witness.receipt.getObjectByProperty("isMesh",true).material.map.image;
    receiptPrint.width=paper.width;
    receiptPrint.height=paper.height;
    receiptPrint.getContext("2d").drawImage(paper,0,0);
  }
  const fill=new T.HemisphereLight(0xffede4,0xb89cc8,1.65);
  const sun=new T.DirectionalLight(0xffe1c7,1.45);
  const rim=new T.DirectionalLight(0xbda8ea,.59);
  sun.position.set(-4.5,7,4);rim.position.set(3,3,-4);scene.add(fill,sun,rim);
  let yaw=0, eye=new T.Vector3(-1.12,1.57,2.53), dragging=false, start=0;
  let previous=null, reconstruction=false;
  const keys=new Set();
  function resize(){const w=room.clientWidth,h=room.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  new ResizeObserver(resize).observe(room);resize();
  function view(dt=0) {
    if(reconstruction){
      camera.position.copy(eye);
      camera.lookAt(eye.x-Math.sin(yaw)*4,eye.y-.48,eye.z-Math.cos(yaw)*4);
    } else player.camera(camera,eye,yaw,dt);
    camera.updateMatrixWorld();
  }
  function move(dt) {
    if(reconstruction)return;
    if(keys.has("arrowleft"))yaw+=dt;if(keys.has("arrowright"))yaw-=dt;
    const forward=Number(keys.has("w")||keys.has("arrowup"))-Number(keys.has("s")||keys.has("arrowdown"));
    const side=Number(keys.has("d"))-Number(keys.has("a"));
    player.atualizar(eye,yaw,forward,side,dt);
  }
  canvas.addEventListener("pointerdown",e=>{dragging=true;start=e.clientX;canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener("pointermove",e=>{if(dragging&&!reconstruction)yaw-=(e.clientX-start)*.005;start=e.clientX;});
  canvas.addEventListener("pointerup",()=>dragging=false);canvas.addEventListener("pointercancel",()=>dragging=false);
  addEventListener("keydown",e=>{if(document.activeElement?.tagName==="INPUT")return;const k=e.key.toLowerCase();if(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"].includes(k)){keys.add(k);if(!reconstruction)e.preventDefault();}});
  addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));addEventListener("blur",()=>keys.clear());
  function mode(on) {
    if(on===reconstruction)return;
    if(on){previous={pos:eye.clone(),yaw};eye.set(.76,1.55,2.95);yaw=.19;}
    else if(previous){eye.copy(previous.pos);yaw=previous.yaw;}
    reconstruction=on;player.mostrar(!on);keys.clear();zoomAt(1);view();
  }
  function zoomAt(zoom, anchor={x:.5,y:.5}) {
    if (zoom === 1) {
      camera.clearViewOffset();
      return;
    }
    // Keep the selected detail at the same point in both renders as the view magnifies.
    const offset = 1 - 1 / zoom;
    camera.setViewOffset(camera.aspect,1,anchor.x*camera.aspect*offset,anchor.y*offset,camera.aspect/zoom,1/zoom);
  }
  function project(point){view();point.project(camera);return {x:(point.x+1)/2,y:(1-point.y)/2};}
  function projectAnchor(x,y,z) {
    view();
    const ndc=new T.Vector3(x,y,z).project(camera);
    const visible=Math.abs(ndc.x)<=1 && Math.abs(ndc.y)<=1 && Math.abs(ndc.z)<=1;
    return {x:(ndc.x+1)/2,y:(1-ndc.y)/2,visible};
  }
  function focus(){return project(new T.Vector3(0,1.025,focusZ+.465));}
  function actorFocus(time){return project(witness.getBand(time));}
  function draw(time,corrected,lens,dt) {
    move(dt);view(dt);pose(time,false,corrected);
    renderer.setScissorTest(false);renderer.render(scene,camera);
    if(lens&&reconstruction){
      pose(time,true,false);const w=room.clientWidth,h=room.clientHeight;
      renderer.setScissor(lens.left*w,(1-lens.top-lens.h)*h,lens.w*w,lens.h*h);
      renderer.setScissorTest(true);renderer.render(scene,camera);renderer.setScissorTest(false);
    }
    canvas.dataset.x=eye.x.toFixed(2);canvas.dataset.z=eye.z.toFixed(2);
  }
  function listener(){return {x:eye.x,z:eye.z,yaw};}
  yaw=-.27;player.mostrar(true);view();return {draw,mode,focus,actorFocus,zoomAt,projectAnchor,listener};
}
