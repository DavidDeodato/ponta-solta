const nomes = ["protagonista","leitora","cliente","barista"];
let emCarga;

async function malha(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Malha indisponível: " + url.pathname);
  // Um servidor pode aplicar Content-Encoding à extensão .gz automaticamente.
  const recebido = await res.blob();
  const prefixo = new Uint8Array(await recebido.slice(0,2).arrayBuffer());
  const buffer = prefixo[0]===31 && prefixo[1]===139
    ? await new Response(recebido.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()
    : await recebido.arrayBuffer();
  const header = new DataView(buffer);
  const n = header.getUint32(4,true), indices = header.getUint32(8,true);
  if (header.getUint32(0,true)!==0x31535850 || buffer.byteLength!==12+56*n+4*indices)
    throw new Error("Geometria de personagem inválida.");
  let offset=12;
  function ler(Tipo, quantidade) {
    const valores = new Tipo(buffer,offset,quantidade);
    offset += valores.byteLength;
    return valores;
  }
  return {
    positions:ler(Float32Array,n*3), normals:ler(Float32Array,n*3), uvs:ler(Float32Array,n*2),
    indices:ler(Uint32Array,indices), ossos:{index:ler(Uint16Array,n*4),weights:ler(Float32Array,n*4)}
  };
}
async function imagem(url) {
  const img = new Image();
  img.decoding="async";
  img.src=url;
  await img.decode();
  return img;
}
async function personagem(nome) {
  const url = extensao => new URL(nome+extensao,import.meta.url);
  const [dados, baseColor, normalMap, metallicRoughness] = await Promise.all([
    malha(url(".malha.gz")), imagem(url(".cor.jpg")), imagem(url(".normal.png")), imagem(url(".rugosidade.jpg"))
  ]);
  return Object.assign(dados,{baseColor,normalMap,metallicRoughness});
}
export function carregarPersonagensXR() {
  if (!emCarga) emCarga=Promise.all(nomes.map(personagem)).then(([principal,leitora,cliente,barista])=>{
    globalThis.PersonagemCafe=principal;
    globalThis.PersonagensCafe={...globalThis.PersonagensCafe,leitora,cliente,barista};
  }).catch(erro=>{emCarga=undefined;throw erro;});
  return emCarga;
}
