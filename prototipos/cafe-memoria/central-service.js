const BASE = "http://127.0.0.1:8771";
async function call(path, options = {}, timeout = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const result = await fetch(BASE + path, { ...options, signal: controller.signal });
    if (!result.ok) throw new Error("Serviço respondeu " + result.status);
    return result;
  } finally {
    clearTimeout(timer);
  }
}
export const statusService = () => call("/api/status", {}, 1800).then(r => r.json());
export const interpret = (texto, contexto) => call("/api/comando", {
  method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify({texto, contexto})
}).then(r => r.json());
export const transcribe = blob => call("/api/transcrever", {
  method:"POST", headers: {"Content-Type": blob.type || "audio/webm"}, body:blob
}, 17000).then(r => r.json());
export const voiceResponse = texto => call("/api/falar", {
  method:"POST", headers: {"Content-Type":"application/json"}, body:JSON.stringify({texto})
}).then(r => r.blob());

export function localCommand(input) {
  const text = input.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const action = (acao, alvo="nenhum") => ({acao,alvo,origem:"local"});
  if (/bolsa|chave|outra cena|outro lugar|outro dia|outra vez|de novo em|quem.*(agred|segui|culpa)|onibus|sino|hospital/.test(text)) return action("inconclusivo");
  if (/por que|porque|origem|de onde|base|colocou|montou/.test(text)) return action("origem","faixa");
  if (/isol|tira.*(tudo|complet)|so.*origina|apenas.*origina/.test(text)) return action("isolar");
  if (/compar|lado a lado|confront/.test(text)) return action("comparar","faixa");
  const alvo = /arrast|barulho|cadeira/.test(text) ? "arrasto" : /levant/.test(text) ? "levantar" : "nenhum";
  if (/volta|volte|retroced|repit|repet|retorn|refaz|rebobin/.test(text)) return action("voltar",alvo);
  if (/paus|congel|segura|\bpara\b|\bpare\b/.test(text)) return action("pausar",alvo);
  if (/avanc|adiant/.test(text)) return action("avancar",alvo);
  if (/toca|reprodu|continu|rod[ae]|play|inicia/.test(text)) return action("reproduzir",alvo);
  return action("inconclusivo");
}
