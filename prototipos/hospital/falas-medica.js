// Legendas alinhadas às vozes gravadas. Os tempos estão em segundos.
export const duracoesMedica = {
  "cartuchos": 10.64,
  "central": 11.36,
  "consentir": 6.72,
  "duvida": 3.60,
  "estranha": 3.92,
  "pergunta": 6.00,
  "pergunta-exame": 2.80,
  "pista": 7.20,
  "resultado": 4.56,
  "retomar": 8.32,
  "telefone": 8.56,
  "teste": 7.68,
  "ultima": 7.20,
  "voltar": 4.64,
};

export const vozDeTeo = new Set(["duvida", "estranha", "pergunta-exame", "ultima", "voltar"]);

export const falasMedica = {
  "cartuchos": [
    { inicio: 0, texto: "Olha o letreiro nesse primeiro trecho." },
    { inicio: 2.43, texto: "Café da Estação. Te parece familiar?" },
    { inicio: 6.28, texto: "Dos outros dois, só veio um som e um clarão." },
  ],
  "central": [
    { inicio: 0, texto: "Dá pra tentar. A Central junta o que sobrou daquele dia.", foco: "fragmentos" },
    { inicio: 4.16, texto: "Quando falta um pedaço, ela tenta completar.", foco: "hipotese" },
    { inicio: 7.76, texto: "Na bancada eu te mostro. Quer vir comigo?" },
  ],
  "consentir": [
    { inicio: 0, texto: "É por isso que você vai poder comparar os trechos lá dentro." },
    { inicio: 4.16, texto: "Quer tentar com os seus?" },
  ],
  "duvida": [
    { inicio: 0, texto: "Se eu só visse essa versão, ia jurar que foi a da direita." },
  ],
  "estranha": [
    { inicio: 0, texto: "Fui eu que mandei isso?" },
    { inicio: 1.76, texto: "Eu nem lembro de ter entrado num café." },
  ],
  "pergunta": [
    { inicio: 0, texto: "Téo? Você tá no Hospital Santa Luzia." },
    { inicio: 3.31, texto: "Qual é a última coisa que você lembra?" },
  ],
  "pergunta-exame": [
    { inicio: 0, texto: "E dá pra ver o que aconteceu entre uma coisa e outra?" },
  ],
  "pista": [
    { inicio: 0, texto: "Foi. Sua irmã me mostrou a conversa." },
    { inicio: 2.74, texto: "Você disse que alguém vinha atrás de você." },
    { inicio: 5.25, texto: "Eu ia te perguntar quem era." },
  ],
  "resultado": [
    { inicio: 0, texto: "A luz acendeu à esquerda." },
    { inicio: 2.28, texto: "A Central pôs do outro lado." },
  ],
  "retomar": [
    { inicio: 0, texto: "No áudio que você mandou pra sua irmã, sua voz tava assustada." },
    { inicio: 4.92, texto: "Vamos ver se ficou algum trecho daquela hora." },
  ],
  "telefone": [
    { inicio: 0, texto: "Ela veio ontem, depois que te trouxeram." },
    { inicio: 2.91, texto: "Deixou o celular dela aqui.", foco: "telefone" },
    { inicio: 4.83, texto: "Queria que você ouvisse a última mensagem que mandou.", foco: "telefone" },
  ],
  "teste": [
    { inicio: 0, texto: "Esse cartucho cinza é só um teste.", foco: "bandeja" },
    { inicio: 2.62, texto: "Tem a gravação do chamado que tocou no corredor.", foco: "bandeja" },
    { inicio: 6.21, texto: "Encaixa no leitor.", foco: "leitor" },
  ],
  "ultima": [
    { inicio: 0, texto: "Eu tava saindo de casa pra buscar meu fone." },
    { inicio: 2.36, texto: "Falei pra minha irmã guardar meu pedaço do jantar." },
    { inicio: 5.28, texto: "Depois… nada." },
  ],
  "voltar": [
    { inicio: 0, texto: "Então vamos voltar pro café." },
    { inicio: 1.84, texto: "Quero ver por que achei que ele tava me seguindo." },
  ],
};
