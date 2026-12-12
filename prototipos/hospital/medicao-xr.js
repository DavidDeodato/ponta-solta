const chave = "ponta-solta.medicao-xr.v1";

function novaFase(nome) {
  return {nome, n: 0, total: 0, maior: 0, acima: 0, comTaxa: 0, taxas: new Set(), histograma: new Map()};
}

function resumir(fase) {
  const valores = [...fase.histograma].sort(([a], [b]) => a - b);
  function ordem(alvo) {
    let acumulado = 0;
    for (const [decimos, quantidade] of valores) {
      acumulado += quantidade;
      if (acumulado >= alvo) return decimos / 10;
    }
    return null;
  }
  return {
    nome: fase.nome, intervalos: fase.n, ativoMs: Math.round(fase.total),
    medianaMs: fase.n ? (ordem(Math.floor((fase.n + 1) / 2)) + ordem(Math.ceil((fase.n + 1) / 2))) / 2 : null,
    p95Ms: ordem(Math.ceil(fase.n * .95)), maiorMs: fase.n ? Math.round(fase.maior * 10) / 10 : null,
    intervalosComTaxa: fase.comTaxa, acimaDoLimite: fase.comTaxa ? fase.acima : null,
    taxasHz: [...fase.taxas].sort((a, b) => a - b)
  };
}

export function criarMedicaoXR(renderer) {
  if (new URLSearchParams(location.search).get("medir") !== "1") return null;
  let sessao = null, fases = new Map(), atual = null, anterior = null, ultimaTaxa = null;

  function pausar() { anterior = null; ultimaTaxa = null; }

  function salvar(motivo) {
    if (!fases.size) return;
    const dados = {versao: 1, salvoEm: new Date().toISOString(), motivo, fases: [...fases.values()].map(resumir)};
    try { localStorage.setItem(chave, JSON.stringify(dados)); } catch { /* Armazenamento privado ou indisponível. */ }
  }

  function encerrar() {
    salvar("sessão encerrada");
    sessao?.removeEventListener("end", encerrar);
    sessao?.removeEventListener("visibilitychange", pausar);
    sessao = atual = null;
    fases = new Map();
    pausar();
  }

  function quadro(tempo, frame, fase, ativo) {
    const proxima = frame?.session;
    if (!proxima || proxima !== renderer.xr.getSession()) { pausar(); return; }
    if (proxima !== sessao) {
      if (sessao) encerrar();
      sessao = proxima;
      sessao.addEventListener("end", encerrar);
      sessao.addEventListener("visibilitychange", pausar);
    }
    if (!ativo || sessao.visibilityState !== "visible" || !Number.isFinite(tempo)) { pausar(); return; }
    if (atual?.nome !== fase) {
      if (atual) salvar("mudança de etapa");
      atual = fases.get(fase) ?? novaFase(fase);
      fases.set(fase, atual);
      pausar();
    }
    const taxa = sessao.frameRate > 0 && Number.isFinite(sessao.frameRate) ? sessao.frameRate : null;
    if (anterior !== null && tempo > anterior) {
      const delta = tempo - anterior;
      atual.n++;
      atual.total += delta;
      atual.maior = Math.max(atual.maior, delta);
      const decimos = Math.round(delta * 10);
      atual.histograma.set(decimos, (atual.histograma.get(decimos) ?? 0) + 1);
      if (taxa && taxa === ultimaTaxa) {
        atual.taxas.add(taxa);
        atual.comTaxa++;
        if (delta > 1500 / taxa) atual.acima++;
      }
    }
    anterior = tempo;
    ultimaTaxa = taxa;
  }

  window.addEventListener("pagehide", () => { salvar("saída da página"); pausar(); });
  return {quadro, pausar};
}

function lerResumo() {
  try {
    const dados = JSON.parse(localStorage.getItem(chave));
    if (dados?.versao === 1 && Array.isArray(dados.fases) && dados.fases.every(f => f && Array.isArray(f.taxasHz))) return dados;
  } catch { /* Nenhum resumo legível neste navegador. */ }
  return null;
}

export function mostrarUltimaMedicao(container = document.body) {
  const resumo = lerResumo();
  const criar = (tag, texto, pai) => {
    const elemento = document.createElement(tag);
    if (texto != null) elemento.textContent = texto;
    pai.append(elemento);
    return elemento;
  };
  container.replaceChildren();
  const main = container;
  if (!resumo) {
    criar("p", "Ainda não há medição salva neste navegador. Inicie o percurso de teste, entre em VR e encerre a sessão para ver os resultados.", main);
    return;
  }
  criar("p", new Date(resumo.salvoEm).toLocaleString("pt-BR") + " · " + resumo.motivo, main);
  const area = criar("div", null, main);
  area.className = "rolagem";
  const tabela = criar("table", null, area);
  const cab = criar("tr", null, criar("thead", null, tabela));
  const titulos = ["Etapa", "Tempo ativo", "Intervalos", "Mediana", "P95", "Maior", "Taxa do headset", "Acima do limite"];
  for (const titulo of titulos) criar("th", titulo, cab).scope = "col";
  const corpo = criar("tbody", null, tabela);
  const nomes = {leito:"Leito", convite:"Convite da médica", levantando:"Saída do leito", seguindo:"Corredor", laboratorio:"Sala experimental", montagem:"Amostra no leitor", comparacao:"Comparação das luzes", pronto:"Confirmação da sessão"};
  const ms = n => n == null ? "—" : n.toLocaleString("pt-BR", {maximumFractionDigits: 1}) + " ms";
  for (const f of resumo.fases) {
    const linha = criar("tr", null, corpo);
    const colunas = [nomes[f.nome] ?? f.nome, (f.ativoMs / 1000).toLocaleString("pt-BR") + " s", f.intervalos,
      ms(f.medianaMs), ms(f.p95Ms), ms(f.maiorMs), f.taxasHz.length ? f.taxasHz.join(" / ") + " Hz" : "Indisponível",
      f.acimaDoLimite == null ? "Desconhecido" : f.acimaDoLimite + " de " + f.intervalosComTaxa];
    for (const valor of colunas) criar("td", String(valor), linha);
  }
  criar("p", "Cada intervalo mede o tempo entre dois quadros consecutivos entregues ao jogo. O P95 indica o tempo dentro do qual chegaram 95% dos intervalos. Pausas e mudanças de etapa interrompem a contagem.", main);
  criar("p", "O limite corresponde a 1,5 vez o tempo previsto pela taxa informada pelo headset. Só entram nessa comparação os intervalos com taxa conhecida e estável. O relatório fica neste navegador.", main);
}
