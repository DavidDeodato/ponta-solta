import * as T from "../../demo/assets/three.module.min.js";

export const fingers = ["thumb", "index-finger", "middle-finger", "ring-finger", "pinky-finger"];
export const joints = ["wrist"];
const chains = fingers.map((finger, index) => {
  const names = index === 0 ? ["metacarpal", "phalanx-proximal", "phalanx-distal", "tip"] :
    ["metacarpal", "phalanx-proximal", "phalanx-intermediate", "phalanx-distal", "tip"];
  return names.map(name => joints.push(`${finger}-${name}`) - 1);
});

export const thumbTip = chains[0].at(-1);
export const indexTip = chains[1].at(-1);
export const poses = {
  relaxed: [.20, .22, .28, .34, .42],
  grab: [.92, .88, .96, 1, 1],
};

const segments = 8;
const samples = 8;
const shell = new T.SphereGeometry(1, 16, 10);
const sleeve = new T.CylinderGeometry(.83, 1, 1, 14, 1);
const fabric = new T.MeshStandardMaterial({ color: 0x5b3766, roughness: .87 });
const leather = new T.MeshStandardMaterial({ color: 0xa56f94, roughness: .65 });
const trim = new T.MeshStandardMaterial({ color: 0xf5b482, roughness: .67 });
const fingerMaterial = new T.MeshStandardMaterial({ color: 0x89608c, roughness: .77, side: T.DoubleSide });

function pad(parent, material) {
  const mesh = new T.Mesh(shell, material);
  parent.add(mesh);
  return mesh;
}

export function createGlove(rig, side) {
  const group = new T.Group();
  group.name = `Luva ${side}`;
  group.visible = false;
  rig.add(group);
  const palm = pad(group, fabric);
  const back = pad(group, leather);
  const cuff = new T.Mesh(sleeve, fabric);
  const seam = new T.Mesh(sleeve, trim);
  group.add(cuff, seam);
  const thumbWeb = pad(group, fabric);
  const fingerMesh = new T.BufferGeometry();
  const vertices = new T.BufferAttribute(new Float32Array(chains.length * samples * segments * 3), 3);
  vertices.setUsage(T.DynamicDrawUsage);
  fingerMesh.setAttribute("position", vertices);
  const indices = [];
  for (let f = 0; f < chains.length; f++) {
    for (let ring = 0; ring < samples - 1; ring++) {
      for (let a = 0; a < segments; a++) {
        const base = (f * samples + ring) * segments;
        const b = (a + 1) % segments;
        indices.push(base + a, base + segments + a, base + b,
          base + b, base + segments + a, base + segments + b);
      }
    }
  }
  fingerMesh.setIndex(indices);
  const fingersMesh = new T.Mesh(fingerMesh, fingerMaterial);
  fingersMesh.frustumCulled = false;
  group.add(fingersMesh);

  const axis = new T.Vector3();
  const widthAxis = new T.Vector3();
  const normal = new T.Vector3();
  const point = new T.Vector3();
  const tangent = new T.Vector3();
  const right = new T.Vector3();
  const up = new T.Vector3();
  const boneFrame = new T.Matrix4();
  const rotation = new T.Quaternion();
  const poseRotation = new T.Quaternion();
  const poseOrigin = new T.Vector3();
  const sideSign = side === "right" ? 1 : -1;
  const curls = [...poses.relaxed];

  function fromController(transform, targetPose, points) {
    poseRotation.copy(transform.orientation);
    poseOrigin.copy(transform.position);
    points[0].set(0, -.006, .069).applyQuaternion(poseRotation).add(poseOrigin);
    for (const [f, chain] of chains.entries()) {
      curls[f] = T.MathUtils.lerp(curls[f], targetPose[f], .34);
      const curl = curls[f];
      const thumb = f === 0;
      const spread = thumb ? -.036 : [-.026, -.007, .013, .031][f - 1];
      const length = [.061, .087, .098, .090, .073][f];
      for (const [i, j] of chain.entries()) {
        const v = i / (chain.length - 1);
        const bend = curl * v * 1.67;
        points[j].set(
          (spread + (thumb ? -.019 * v + .051 * curl * v : (f - 2.5) * .006 * v)) * sideSign,
          -.008 - (thumb ? .019 : .004) * v - length * .65 * v * Math.sin(bend),
          (thumb ? .021 : -.023) - length * v * Math.cos(bend * .77),
        ).applyQuaternion(poseRotation).add(poseOrigin);
      }
    }
  }

  function draw(points) {
    const wrist = points[0];
    const knuckles = points[chains[2][1]];
    axis.subVectors(knuckles, wrist);
    const length = axis.length();
    axis.normalize();
    const pinky = points[chains[4][1]], index = points[chains[1][1]];
    widthAxis.subVectors(pinky, index);
    const width = widthAxis.length();
    widthAxis.normalize().multiplyScalar(sideSign);
    normal.crossVectors(widthAxis, axis).normalize();
    widthAxis.crossVectors(axis, normal).normalize();
    if (normal.lengthSq() < .1) return;
    rotation.setFromRotationMatrix(boneFrame.makeBasis(widthAxis, axis, normal));

    const w = T.MathUtils.clamp(width * .78, .029, .045);
    const l = T.MathUtils.clamp(length * .62, .034, .060);
    for (const mesh of [palm, back, cuff, seam, thumbWeb]) mesh.quaternion.copy(rotation);
    palm.position.copy(wrist).lerp(knuckles, .51);
    palm.scale.set(w, l, .019);
    back.position.copy(palm.position).addScaledVector(normal, .014).addScaledVector(axis, .010);
    back.scale.set(w * .86, l * .70, .0105);
    cuff.position.copy(wrist).addScaledVector(axis, -.026);
    cuff.scale.set(.031, .076, .021);
    seam.position.copy(wrist).addScaledVector(axis, -.049);
    seam.scale.set(.031, .007, .0215);
    thumbWeb.position.copy(palm.position).lerp(points[chains[0][1]], .57);
    thumbWeb.scale.set(.025, .025, .015);

    for (const [f, chain] of chains.entries()) {
      for (let ring = 0; ring < samples; ring++) {
        const u = ring / (samples - 1);
        const t = 1 + u * (chain.length - 2);
        const segment = Math.min(Math.floor(t), chain.length - 2);
        const a = points[chain[segment]], b = points[chain[segment + 1]];
        point.copy(a).lerp(b, t - segment);
        if (ring === 0) point.addScaledVector(axis, -.018);
        tangent.subVectors(b, a).normalize();
        right.crossVectors(tangent, normal).normalize();
        if (right.lengthSq() < .01) right.copy(widthAxis);
        up.crossVectors(right, tangent).normalize();
        const radius = ring === samples - 1 ? .0005 : [.016, .012, .0125, .011, .010][f] * (1 - .43 * u);
        for (let i = 0; i < segments; i++) {
          const angle = i / segments * Math.PI * 2;
          const r = Math.cos(angle) * radius;
          const h = Math.sin(angle) * radius * .89;
          vertices.setXYZ((f * samples + ring) * segments + i,
            point.x + right.x * r + up.x * h,
            point.y + right.y * r + up.y * h,
            point.z + right.z * r + up.z * h);
        }
      }
    }
    vertices.needsUpdate = true;
    fingerMesh.computeVertexNormals();
  }

  return { group, draw, fromController };
}
