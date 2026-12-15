// Legendas alinhadas às vozes gravadas. Os tempos estão em segundos.
export const duracoesMedica = {
  "cartuchos": 10.64,
  "central": 39.36,
  "consentir": 17.28,
  "duvida": 5.04,
  "estranha": 3.92,
  "pergunta": 8.88,
  "pergunta-exame": 4.72,
  "pista": 11.2,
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
    {"inicio": 0, "texto": "A gente tá testando um aparelho pra reconstruir lembranças."},
    {"inicio": 3.88, "texto": "O nome dele é Central."},
    {"inicio": 5.95, "texto": "Quando você ouve um som, seu cérebro ainda pode reconhecer aquele momento.", "foco": "fragmentos"},
    {"inicio": 11.76, "texto": "A inteligência artificial usa esses sinais pra montar a cena.", "foco": "fragmentos"},
    {"inicio": 17.2, "texto": "Só você pode entrar nela. É da sua memória que vêm os sinais."},
    {"inicio": 22.74, "texto": "Mas tem um risco. Quando falta um pedaço, a Central inventa.", "foco": "hipotese"},
    {"inicio": 27.84, "texto": "E você pode sair de lá jurando que viu uma coisa que nunca aconteceu."},
    {"inicio": 33.6, "texto": "Posso te mostrar como funciona antes de você decidir. Vem comigo?"},
  ],
  "consentir": [
    {"inicio": 0, "texto": "É por isso que você vai comparar a montagem com os trechos que ficaram."},
    {"inicio": 4.8, "texto": "Você tem oito minutos antes de a cena se desfazer."},
    {"inicio": 9.09, "texto": "Se o tempo acabar, dá pra restaurar a cena. Suas anotações ficam."},
    {"inicio": 14.53, "texto": "Quer tentar com as suas lembranças?"},
  ],
  "duvida": [
    {"inicio": 0, "texto": "Eu ia jurar que tinha sido a da direita."},
    {"inicio": 2.56, "texto": "E se eu acabar culpando a pessoa errada?"},
  ],
  "estranha": [
    { inicio: 0, texto: "Fui eu que mandei isso?" },
    { inicio: 1.76, texto: "Eu nem lembro de ter entrado num café." },
  ],
  "pergunta": [
    {"inicio": 0, "texto": "Téo? Você tá no Hospital Santa Luzia."},
    {"inicio": 3.17, "texto": "Te trouxeram machucado ontem à noite."},
    {"inicio": 6.18, "texto": "Qual é a última coisa de que você lembra?"},
  ],
  "pergunta-exame": [
    {"inicio": 0, "texto": "Doutora, eu nem sei como vim parar aqui."},
    {"inicio": 3.26, "texto": "Por favor, me conta."},
  ],
  "pista": [
    {"inicio": 0, "texto": "Foi. Sua irmã me mostrou a conversa."},
    {"inicio": 2.61, "texto": "Você achou que alguém tava te seguindo."},
    {"inicio": 5.31, "texto": "Olha... tem uma coisa que talvez ajude."},
    {"inicio": 8.84, "texto": "Só não sei se é uma boa ideia agora."},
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
