import { criarPersonagemAnimado } from "../../../prototipos/cafe-memoria/personagens-animados.js";

const alturas = {protagonista:1.73, leitora:1.65, cliente:1.76, barista:1.78};

export function criarModeloPessoa(id, atualizar) {
  const dados = id === "protagonista" ? window.PersonagemCafe : window.PersonagensCafe?.[id];
  if (!dados?.positions?.length) throw new Error("Modelo ainda não carregado: " + id);
  const pessoa = criarPersonagemAnimado(dados, {altura:alturas[id], atualizar});
  pessoa.posarEmPe();
  pessoa.root.name = id === "protagonista" ? "Protagonista" : id;
  return pessoa;
}
