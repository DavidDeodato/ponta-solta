const prefixo = "ponta-solta:perfil:v1:";
const nomesDosMarcos = {
  inicio: "A noite do jantar",
  leito: "Despertar no hospital",
  sala: "Sala de reconstrução",
  cafe: "Café da Estação",
  poscafe: "O endereço no recibo",
  galeria: "Galeria da Estação",
  corredor: "Corredor de serviço",
  escada: "Escada de emergência",
  fim: "De volta ao hospital",
};
const marcos = Object.keys(nomesDosMarcos);
const idValido = /^[\w-]{1,72}$/;

function dadosDoPerfil(valor) {
  try {
    const perfil = JSON.parse(valor);
    if (typeof perfil.nome === "string" && Number.isFinite(perfil.criadoEm)) {
      return { nome: perfil.nome.slice(0, 32), criadoEm: perfil.criadoEm };
    }
  } catch { /* Entradas inválidas são ignoradas. */ }
  return null;
}

function criarArquivoDePerfis() {
  const perfis = new Map();
  const progresso = new Map();
  let acessivel = true;

  function guardarMarco(id, marco) {
    const atingido = marcos.indexOf(marco);
    progresso.set(id, Math.max(progresso.get(id) ?? 0, atingido));
  }

  function lerEntrada(chave, valor) {
    if (!chave?.startsWith(prefixo) || valor === null) return;
    const [id, campo, marco] = chave.slice(prefixo.length).split(":");
    if (!idValido.test(id)) return;
    if (campo === "dados") {
      const perfil = dadosDoPerfil(valor);
      if (perfil) perfis.set(id, perfil);
    } else if (campo === "marco" && marco === valor && marcos.includes(valor)) {
      guardarMarco(id, valor);
    }
  }

  function atualizar() {
    try {
      const armazenamento = window.localStorage;
      for (let i = 0; i < armazenamento.length; i++) {
        const chave = armazenamento.key(i);
        if (chave?.startsWith(prefixo)) lerEntrada(chave, armazenamento.getItem(chave));
      }
    } catch {
      acessivel = false;
    }
  }

  function gravar(chave, valor) {
    try {
      window.localStorage.setItem(chave, valor);
      return true;
    } catch {
      acessivel = false;
      return false;
    }
  }

  function criar(nome) {
    const id = globalThis.crypto?.randomUUID?.() ??
      "j-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
    const perfil = { nome, criadoEm: Date.now() };
    perfis.set(id, perfil);
    gravar(prefixo + id + ":dados", JSON.stringify(perfil));
    return id;
  }

  function avancar(id, marco) {
    if (!perfis.has(id) || !marcos.includes(marco)) return;
    guardarMarco(id, marco);
    const base = prefixo + id + ":";
    // Cada marco tem sua própria chave. Abas diferentes só acrescentam conquistas.
    if (gravar(base + "dados", JSON.stringify(perfis.get(id)))) {
      gravar(base + "marco:" + marco, marco);
    }
  }

  atualizar();
  return {
    atualizar, lerEntrada, criar, avancar,
    listar: () => [...perfis.entries()].sort((a, b) => a[1].criadoEm - b[1].criadoEm || a[0].localeCompare(b[0])),
    ultimo: id => progresso.get(id) ?? 0,
    acessivel: () => acessivel,
  };
}

export function criarPerfis() {
  const painel = document.querySelector("#perfis");
  if (!painel || new URLSearchParams(location.search).get("historia") !== "1") {
    return { marco: () => "inicio", avancar() {}, travar() {}, destravar() {} };
  }

  const arquivo = criarArquivoDePerfis();
  const jogador = painel.querySelector("#perfil-jogador");
  const destino = painel.querySelector("#perfil-marco");
  const rotuloDestino = painel.querySelector('label[for="perfil-marco"]');
  const descricao = painel.querySelector("#perfis-descricao");
  const criacao = painel.querySelector("#perfil-criacao");
  const nome = painel.querySelector("#perfil-nome");
  const aviso = painel.querySelector("#perfis-aviso");
  let id = "", ponto = "inicio", travado = false;

  function avisar(mensagem = "") {
    aviso.textContent = mensagem;
    aviso.hidden = !mensagem;
  }

  function atualizarDestinos() {
    destino.hidden = rotuloDestino.hidden = !id;
    const ajuda = id ? "O progresso deste perfil fica neste navegador." : "Escolha um perfil para salvar neste navegador.";
    descricao.textContent = arquivo.acessivel() ? ajuda : "O navegador não conseguiu salvar. Você ainda pode jogar.";
    if (!id) return;
    const ultimo = arquivo.ultimo(id);
    const opcoes = marcos.slice(0, ultimo + 1).map((marco, indice) => {
      const sufixo = indice === ultimo && ultimo > 0 ? " · salvo" : "";
      return new Option(nomesDosMarcos[marco] + sufixo, marco);
    });
    if (ultimo > 0) opcoes.unshift(new Option("Selecione um ponto", ""));
    destino.replaceChildren(...opcoes);
    destino.value = ponto;
  }

  function atualizarPerfis() {
    const opcoes = arquivo.listar().map(([chave, perfil], indice) => {
      const rotulo = perfil.nome ? perfil.nome + " · Perfil " + (indice + 1) : "Jogador " + (indice + 1);
      return new Option(rotulo, chave);
    });
    jogador.replaceChildren(new Option("Jogar sem salvar", ""), ...opcoes);
    jogador.value = id;
    atualizarDestinos();
  }

  jogador.addEventListener("change", () => {
    id = jogador.value;
    ponto = id && arquivo.ultimo(id) > 0 ? "" : "inicio";
    atualizarDestinos();
    avisar();
  });
  destino.addEventListener("change", () => {
    ponto = destino.value;
    avisar();
  });
  painel.querySelector("#perfil-form").addEventListener("submit", evento => {
    evento.preventDefault();
    id = arquivo.criar(nome.value.trim().replace(/\s+/g, " "));
    ponto = "inicio";
    nome.value = "";
    criacao.open = false;
    atualizarPerfis();
    avisar("Perfil selecionado. Você vai começar do início.");
    jogador.focus();
  });

  for (const botao of document.querySelectorAll("#acordar, #entrar-vr")) {
    botao.addEventListener("click", evento => {
      if (!travado && id && !ponto) {
        evento.stopImmediatePropagation();
        avisar("Escolha onde quer começar com este perfil.");
        destino.focus();
      }
    }, true);
  }
  window.addEventListener("storage", evento => {
    if (!evento.key?.startsWith(prefixo)) return;
    arquivo.lerEntrada(evento.key, evento.newValue);
    if (!travado) atualizarPerfis();
  });
  window.addEventListener("pageshow", evento => {
    if (!evento.persisted || travado) return;
    arquivo.atualizar();
    atualizarPerfis();
  });

  atualizarPerfis();
  painel.hidden = false;
  return {
    identificador: () => id,
    marco: () => ponto || "inicio",
    avancar(marco) {
      if (!id) return;
      arquivo.avancar(id, marco);
      if (!travado) atualizarPerfis();
    },
    travar() { travado = true; painel.hidden = true; },
    destravar() { travado = false; painel.hidden = false; atualizarPerfis(); },
  };
}
