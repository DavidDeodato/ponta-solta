// O caderno acompanha a partida. Reabrir uma cena já resolvida não antecipa
// a resposta dessa cena nem as páginas dos capítulos seguintes.
const capitulos = new Map([
  ["cafe", "Café da Estação"],
  ["galeria", "Galeria da Estação"],
  ["corredor", "Corredor de serviço"],
  ["escada", "Escada de emergência"],
]);

function linhas(notas) {
  if (!Array.isArray(notas)) return [];
  return [...new Set(notas.filter(n => typeof n === "string")
    .map(n => n.trim().slice(0, 200)).filter(Boolean))].slice(0, 24);
}

export function criarArquivo(perfis) {
  const paginas = new Map();
  // Sem perfil, os dados vivem só na travessia atual, inclusive no Vertical Slice.
  const jogador = perfis?.identificador?.();
  const chave = etapa => "ponta-solta:caderno:v1:" + jogador + ":" + etapa;

  function registrar(etapa, notas) {
    if (!capitulos.has(etapa)) return;
    const pagina = linhas(notas);
    if (!pagina.length) return;
    paginas.set(etapa, pagina);
    if (!jogador) return;
    try { localStorage.setItem(chave(etapa), JSON.stringify(pagina)); }
    catch { /* O visor pode permitir apenas a sessão em memória. */ }
  }
  function anteriores(etapa) {
    if (!capitulos.has(etapa) && etapa !== "fim") return [];
    const resultado = [];
    for (const [id, titulo] of capitulos) {
      if (id === etapa) break;
      if (!paginas.has(id) && jogador) {
        try { paginas.set(id, linhas(JSON.parse(localStorage.getItem(chave(id))))); }
        catch { /* Uma página inválida não impede abrir o restante do livro. */ }
      }
      const notas = paginas.get(id);
      if (notas?.length) resultado.push({titulo, notas: notas.slice()});
    }
    return resultado;
  }
  return {registrar, anteriores};
}
