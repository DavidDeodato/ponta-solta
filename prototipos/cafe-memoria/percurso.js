// Centros das mesas e cadeiras do salão. O corredor em frente ao balcão fica livre.
const mobilia = [
  [-3.48,-2.64,.81],[-1.63,-2.76,.81],[-3.57,.40,.81],[3.90,-.72,.81],[.075,-1.70,.81],
  [-3.5,-1.84,.46],[-1.62,-1.85,.46],[-4.28,.50,.46],[-3.46,1.25,.46],
  [3.34,.05,.46],[4.54,-.49,.46],[0,-.55,.48],
];

function passagemLivre(x, z) {
  if (x > -.04 && z < -2.57) return false;
  return mobilia.every(([cx, cz, raio]) => (x - cx) ** 2 + (z - cz) ** 2 > raio * raio);
}

export function moverNoCafe(x, z, dx, dz, destino) {
  const nextX = Math.max(-5.5, Math.min(5.56, x + dx));
  const nextZ = Math.max(-3.48, Math.min(5.72, z + dz));
  destino.x = passagemLivre(nextX, z) ? nextX : x;
  destino.z = passagemLivre(destino.x, nextZ) ? nextZ : z;
}
