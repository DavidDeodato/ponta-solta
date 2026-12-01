import * as T from "../../demo/assets/three.module.min.js";
import {buildShop, buildWitness} from "./padaria.js";

export function createCafe(canvas, room) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.outputColorSpace=T.SRGBColorSpace;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(53,1,.05,70);
  scene.background=new T.Color(0xc7afc6);
  scene.fog=new T.FogExp2(0xbfa7bf,.019);
  buildShop(scene);
  const focusZ=-.70,witness=buildWitness(scene,focusZ),pose=witness.pose;
  const fill=new T.HemisphereLight(0xffede4,0xb89cc8,1.65);
  const sun=new T.DirectionalLight(0xffe1c7,1.45);
  const rim=new T.DirectionalLight(0xbda8ea,.59);
  sun.position.set(-4.5,7,4);rim.position.set(3,3,-4);scene.add(fill,sun,rim);
  let yaw=0, eye=new T.Vector3(-1.12,1.57,2.53), dragging=false, start=0;
  let previous=null, reconstruction=false;
  const keys=new Set();
  const clamp=T.MathUtils.clamp;
  function resize(){const w=room.clientWidth,h=room.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  new ResizeObserver(resize).observe(room);resize();
  function view() {
    camera.position.copy(eye);
    camera.lookAt(eye.x-Math.sin(yaw)*4,eye.y-(reconstruction?.48:.57),eye.z-Math.cos(yaw)*4);
    camera.updateMatrixWorld();
  }
  function move(dt) {
    if(reconstruction)return;
    if(keys.has("arrowleft"))yaw+=dt;if(keys.has("arrowright"))yaw-=dt;
    const forward=Number(keys.has("w")||keys.has("arrowup"))-Number(keys.has("s")||keys.has("arrowdown"));
    const side=Number(keys.has("d"))-Number(keys.has("a"));
    eye.x=clamp(eye.x+(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*dt*1.7,-4.90,4.8);
    eye.z=clamp(eye.z+(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*dt*1.7,.47,5.5);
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
    reconstruction=on;keys.clear();zoomAt(1);view();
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
  function focus(){return project(new T.Vector3(0,1.025,focusZ+.465));}
  function actorFocus(time){return project(witness.getBand(time));}
  function draw(time,corrected,lens,dt) {
    move(dt);view();pose(time,false,corrected);
    renderer.setScissorTest(false);renderer.render(scene,camera);
    if(lens&&reconstruction){
      pose(time,true,false);const w=room.clientWidth,h=room.clientHeight;
      renderer.setScissor(lens.left*w,(1-lens.top-lens.h)*h,lens.w*w,lens.h*h);
      renderer.setScissorTest(true);renderer.render(scene,camera);renderer.setScissorTest(false);
    }
    canvas.dataset.x=eye.x.toFixed(2);canvas.dataset.z=eye.z.toFixed(2);
  }
  yaw=-.45;view();return {draw,mode,focus,actorFocus,zoomAt};
}
