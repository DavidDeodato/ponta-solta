const pistasNecessarias = "xicaraTeo placa4 comanda comandaTeo cracha fala1 fala2 voce ordens recibo".split(" ");
const falhasNecessarias = ["maleta","vulto","relogio"];
export function completa(e) {
  return pistasNecessarias.every(id=>e.pistas.has(id)) && falhasNecessarias.every(id=>e.falhas.has(id));
}
