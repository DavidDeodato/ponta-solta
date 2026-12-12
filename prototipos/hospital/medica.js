import * as T from "../../demo/assets/three.module.min.js";
import { prepararCorpo } from "./direcao-npc.js";

// This asset contains a single static primitive with packed float attributes and 16-bit indices.
export async function criarMedica(scene) {
  const response = await fetch(new URL("./medica.glb", import.meta.url));
  if (!response.ok) throw new Error("Não foi possível carregar a doutora.");
  const bytes = await response.arrayBuffer();
  const header = new DataView(bytes);
  const jsonSize = header.getUint32(12, true);
  const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, jsonSize)));
  const binaryOffset = 28 + jsonSize;
  function attribute(index, ArrayType, components) {
    const accessor = doc.accessors[index];
    const view = doc.bufferViews[accessor.bufferView];
    const offset = binaryOffset + view.byteOffset + (accessor.byteOffset || 0);
    return new T.BufferAttribute(new ArrayType(bytes, offset, components * accessor.count), components);
  }
  const primitive = doc.meshes[0].primitives[0];
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", attribute(primitive.attributes.POSITION, Float32Array, 3));
  geometry.setAttribute("normal", attribute(primitive.attributes.NORMAL, Float32Array, 3));
  geometry.setAttribute("uv", attribute(primitive.attributes.TEXCOORD_0, Float32Array, 2));
  geometry.setIndex(attribute(primitive.indices, Uint16Array, 1));
  const image = doc.images[0];
  const view = doc.bufferViews[image.bufferView];
  const atlas = new Blob([new Uint8Array(bytes, binaryOffset + view.byteOffset, view.byteLength)], { type: image.mimeType });
  const imageUrl = URL.createObjectURL(atlas);
  let map;
  try {
    map = await new T.TextureLoader().loadAsync(imageUrl);
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
  map.flipY = false;
  map.colorSpace = T.SRGBColorSpace;
  const doctor = prepararCorpo(geometry, new T.MeshStandardMaterial({
    map, roughness: .88, metalness: 0,
  }));
  doctor.name = "Doutora";
  doctor.scale.setScalar(1.66);
  doctor.position.set(.35, 0, -.92);
  doctor.rotation.y = Math.atan2(-.35, 2.32);
  scene.add(doctor);
  return doctor;
}
