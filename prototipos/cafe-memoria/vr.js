import * as T from "../../demo/assets/three.module.min.js";
import { buildShop, buildWitness } from "./padaria.js";

const canvas = document.querySelector("#cafe");
const enter = document.querySelector("#enter");
const status = document.querySelector("#status");
const buttons = [...document.querySelectorAll("[data-spot]")];
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType("local-floor");
renderer.xr.setFramebufferScaleFactor(.85);

const scene = new T.Scene();
scene.background = new T.Color(0xc7afc6);
scene.fog = new T.FogExp2(0xbfa7bf, .019);
buildShop(scene);
const witness = buildWitness(scene, -.70);
const sun = new T.DirectionalLight(0xffe1c7, 1.45);
sun.position.set(-4.5, 7, 4);
scene.add(sun, new T.HemisphereLight(0xffede4, 0xb89cc8, 1.65));

const rig = new T.Group();
const camera = new T.PerspectiveCamera(63, 1, .05, 70);
rig.add(camera);
scene.add(rig);
const spots = [
  { name: "Entrada", x: -1.05, z: 4.65, yaw: -.21 },
  { name: "Mesas", x: -2.25, z: .68, yaw: .25 },
  { name: "Cadeira", x: .96, z: 1.08, yaw: .52 },
];
let active = 0;
let replayStart = null;
let replayTime = 0;
let lastFrame = null;
const trackedHead = new T.Vector3();

function sign(text, width) {
  const image = document.createElement("canvas");
  image.width = 512;
  image.height = 140;
  const ctx = image.getContext("2d");
  ctx.fillStyle = "#2a2039";
  ctx.fillRect(0, 0, 512, 140);
  ctx.strokeStyle = "#ffc974";
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 6, 500, 128);
  ctx.fillStyle = "#ffe5ae";
  ctx.font = "bold 50px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 70);
  const texture = new T.CanvasTexture(image);
  texture.colorSpace = T.SRGBColorSpace;
  const sprite = new T.Sprite(new T.SpriteMaterial({ map: texture }));
  sprite.scale.set(width, width * 140 / 512, 1);
  return sprite;
}

const targets = spots.map((spot, index) => {
  const ring = new T.Mesh(new T.RingGeometry(.29, .37, 32),
    new T.MeshBasicMaterial({ color: 0xffcf78, side: T.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(spot.x, .015, spot.z);
  const pad = new T.Mesh(new T.CircleGeometry(.38, 32),
    new T.MeshBasicMaterial({ color: 0x7659be, opacity: .38, transparent: true, side: T.DoubleSide }));
  pad.rotation.copy(ring.rotation);
  pad.position.set(spot.x, .012, spot.z);
  const title = sign(spot.name, .85);
  title.position.set(spot.x, .27, spot.z);
  for (const target of [pad, title]) target.userData.spot = index;
  scene.add(pad, ring, title);
  spot.indicators = [pad, ring, title];
  return [pad, title];
}).flat();

const playback = sign("Rever gesto", .98);
playback.position.set(.78, 1.25, -.60);
scene.add(playback);

function goTo(index) {
  active = index;
  const spot = spots[index];
  if (renderer.xr.isPresenting) {
    rig.position.set(spot.x - trackedHead.x, 0, spot.z - trackedHead.z);
  } else {
    rig.position.set(spot.x, 0, spot.z);
    camera.position.set(0, 1.62, 0);
    camera.rotation.set(-.10, spot.yaw, 0, "YXZ");
  }
  spots.forEach((item, number) => {
    for (const indicator of item.indicators) indicator.visible = number !== index;
    buttons[number].setAttribute("aria-pressed", String(number === index));
  });
  canvas.dataset.ponto = spot.name;
}

function play() {
  replayStart = performance.now();
  replayTime = 0;
  canvas.dataset.replay = "playing";
}

const ray = new T.Raycaster();
const rotation = new T.Matrix4();
const mouse = new T.Vector2();

function pick() {
  const candidates = targets.filter(object => object.visible);
  return ray.intersectObjects([...candidates, playback], false)[0];
}

function select(hit) {
  if (!hit) return;
  if (hit.object === playback) play();
  else goTo(hit.object.userData.spot);
}

function controllerHit(controller) {
  controller.updateWorldMatrix(true, false);
  ray.camera = camera;
  rotation.extractRotation(controller.matrixWorld);
  ray.ray.origin.setFromMatrixPosition(controller.matrixWorld);
  ray.ray.direction.set(0, 0, -1).applyMatrix4(rotation);
  return pick();
}

const controllers = [0, 1].map(index => {
  const controller = renderer.xr.getController(index);
  const line = new T.Line(
    new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(0, 0, -1)]),
    new T.LineBasicMaterial({ color: 0xffdf9a }),
  );
  controller.add(line);
  rig.add(controller);
  controller.addEventListener("select", () => select(controllerHit(controller)));
  return { controller, line };
});

function resize() {
  if (renderer.xr.isPresenting) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false);
}
resize();
addEventListener("resize", resize);
goTo(0);

let dragStart;
canvas.addEventListener("pointerdown", event => {
  dragStart = { x: event.clientX, y: event.clientY, moved: false };
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove", event => {
  if (!dragStart || renderer.xr.isPresenting) return;
  const dx = event.clientX - dragStart.x;
  const dy = event.clientY - dragStart.y;
  if (!dragStart.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
  camera.rotation.y -= dx * .005;
  camera.rotation.x = T.MathUtils.clamp(camera.rotation.x - dy * .005, -1.48, 1.48);
  dragStart = { x: event.clientX, y: event.clientY, moved: true };
});
canvas.addEventListener("pointerup", event => {
  if (dragStart && !dragStart.moved && !renderer.xr.isPresenting) {
    mouse.set(event.clientX * 2 / innerWidth - 1, 1 - event.clientY * 2 / innerHeight);
    ray.setFromCamera(mouse, camera);
    select(pick());
  }
  dragStart = null;
});
canvas.addEventListener("pointercancel", () => { dragStart = null; });
buttons.forEach((button, index) => button.addEventListener("click", () => goTo(index)));
document.querySelector("#replay").addEventListener("click", play);

async function checkVR() {
  try {
    const supported = isSecureContext && await navigator.xr?.isSessionSupported("immersive-vr");
    enter.disabled = !supported;
    status.textContent = supported ? "Pronto para entrar." : "Use os botões abaixo pra explorar no PC.";
  } catch {
    status.textContent = "O navegador não conseguiu verificar o modo VR.";
  }
}
checkVR();

enter.addEventListener("click", async () => {
  enter.disabled = true;
  let session;
  try {
    session = await navigator.xr.requestSession("immersive-vr", { requiredFeatures: ["local-floor"] });
    session.addEventListener("end", () => {
      lastFrame = null;
      resize();
      goTo(active);
      enter.disabled = false;
      status.textContent = "Sessão VR encerrada.";
    }, { once: true });
    camera.position.set(0, 0, 0);
    camera.rotation.set(0, 0, 0);
    await renderer.xr.setSession(session);
    lastFrame = null;
    status.textContent = "Sessão VR ativa.";
  } catch (error) {
    if (session) await session.end().catch(() => {});
    goTo(active);
    enter.disabled = false;
    status.textContent = "Não deu pra entrar em VR (" + error.name + ").";
  }
});

renderer.setAnimationLoop((time, frame) => {
  if (frame && renderer.xr.isPresenting) {
    const pose = frame.getViewerPose(renderer.xr.getReferenceSpace());
    if (pose) {
      trackedHead.copy(pose.transform.position);
      if (lastFrame === null) {
        goTo(active);
        lastFrame = time;
      }
    }
    for (const { controller, line } of controllers) {
      if (!controller.visible) continue;
      const hit = controllerHit(controller);
      line.scale.z = hit?.distance ?? 4;
      line.material.color.set(hit ? 0x9afad9 : 0xffdf9a);
    }
  }
  if (replayStart !== null) {
    replayTime = Math.min((performance.now() - replayStart) / 1000, 4);
    if (replayTime === 4) {
      replayStart = null;
      canvas.dataset.replay = "complete";
    }
  }
  witness.pose(replayTime, false, false);
  renderer.render(scene, camera);
});
