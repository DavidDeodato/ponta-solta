let pausa = null;
let tempoFora = 0;

export function agora() {
  return (pausa ?? performance.now()) - tempoFora;
}

export function pausarRelogio() {
  if (pausa === null) pausa = performance.now();
}

export function retomarRelogio() {
  if (pausa === null) return;
  tempoFora += performance.now() - pausa;
  pausa = null;
}
