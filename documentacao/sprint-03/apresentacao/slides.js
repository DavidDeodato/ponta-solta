"use strict";

const id = key => document.getElementById(key);
const slides = [...document.querySelectorAll(".slide")];
const tempos = ["0:00 a 0:25", "0:25 a 1:00", "1:00 a 1:45", "1:45 a 2:25", "2:25 a 3:20", "3:20 a 3:38", "3:38 a 4:07", "4:07 a 4:45", "4:45 a 5:00"];
const roteiro = [
 "Em Ponta Solta, eu acordo no hospital sem lembrar do que aconteceu naquele dia. A Central tenta reconstruir esse dia com o que sobrou da minha memória. Nesta sprint eu trabalhei nas coisas que a gente vê e ouve na primeira lembrança, um café.",
 "O caminho pontilhado começa na entrada. O número dois marca o lugar que importa para o caso. Eu deixei a ação principal na mesa à frente. As mesas laterais e o balcão ajudam a reconhecer o café quando volto à mesma cena.",
 "A cadeira me dá um ponto fixo para comparar. No casaco, escolhi uma faixa amarela porque dá para seguir a peça mesmo de longe. O bolso e o comprovante precisam aguentar um close, porque eu vou olhar bem de perto depois de corrigir a lembrança.",
 "O livro aberto fica nas mãos da leitora. Aqui consigo girá-lo e, em Ver na cena, mostrar exatamente onde ela está sentada. Na categoria Pistas, o casaco tem outra função. Sua faixa amarela me permite seguir o que aconteceu quando o rapaz se levantou.",
 "Vou tocar O café em 9 segundos. Reparem na cadeira logo no começo. Eu ouço as conversas ao fundo, mas é o arrasto que me diz quando o rapaz se levantou. Se eu peço para voltar a esse instante, o som de Retorno confirma o comando. Para o salão, escolhi duas gravações reais de São Paulo. Dá para ouvir cada uma aqui. Já o recado à irmã é o que eu reouço no hospital antes de entrar nessa memória.",
 "O áudio pra minha irmã me traz até a mesa do rapaz. Lá eu tenho uma suspeita pra testar: ele levou o casaco? Eu revejo o momento em que ele levanta e confiro se a faixa muda de lugar no fragmento. A correção aparece no salão e me permite abrir o bolso.",
 "Aqui eu entro no café em terceira pessoa e encontro a mesa do rapaz. Na reconstrução, uso a webcam pra marcar o encosto com a palma. A janela mostra a parte que foi preservada. Uma pinça passa o tempo e duas aproximam o detalhe.",
 "Com a mão eu escolho onde olhar. Pra rever um instante, eu posso pedir à Central pra voltar até o barulho da cadeira. A cena recua inteira. Depois que o rapaz sai, a faixa ainda está no encosto. Corrijo a montagem e abro o bolso. Quando encontro o comprovante, lembro que saí vestindo aquela jaqueta.",
 "Agora eu quero testar o trecho com alguém que nunca jogou. Vou observar se a pessoa percebe o arrasto, encontra a faixa por conta própria e consegue me dizer o que o casaco tem a ver com o recibo."
];
const sons = [
 ["salao","Mesas do centro","Conversas na lanchonete","mundo","revisao-salao/mesas-do-centro.wav"],
 ["salao-cheio","Salão mais cheio","Conversas na Bella Paulista","mundo","revisao-salao/padaria-paulista.wav"],
 ["rua","Rua","Do outro lado do vidro","mundo"],
 ["maquina","Máquina","Bomba e vapor no balcão","mundo"],["louca","Louça","Xícara toca o pires","mundo"],
 ["arrasto","Arrasto","Cadeira no piso","mundo"],["passos","Passos do rapaz","Tênis no piso de cerâmica","mundo"],
 ["tecido","Tecido","Mão entra no bolso","mundo"],["papel","Papel","Comprovante se abre","mundo"],
 ["janela","Janela fixada","A área fica marcada","interface"],["retorno","Retorno","A memória recomeça","interface"],
 ["correcao","Correção","O bolso é liberado","interface"],
 ["cena-completa","O café em 9 segundos","Cadeira aos 1,20 s","contexto-audio","revisao-salao/cafe-completo.wav"],
 ["recado","Recado à irmã","Reouvido no hospital","contexto-audio","../../abertura-memoria/audio/recado.mp3"]
];
const player = new Audio();
let somAtual, posicao = -1;
const botoesSom = new Map();

function silenciar() {
 player.pause();
 if (somAtual) {
  const anterior = botoesSom.get(somAtual);
  anterior.setAttribute("aria-pressed","false");
  anterior.querySelector(".play").textContent = "▶";
 }
 somAtual = null;
 id("audio-estado").textContent = "Selecione um som para ouvir.";
}
for (const [arquivo,nome,legenda,grupo,caminho] of sons) {
 const b = document.createElement("button");
 b.type = "button";
 b.className = "amostra";
 b.dataset.audio = arquivo;
 b.setAttribute("aria-pressed","false");
 b.setAttribute("aria-label", "Ouvir " + nome + ". " + legenda);
 b.innerHTML = '<span class="play" aria-hidden="true">▶</span><span><strong></strong><small></small></span>';
 b.querySelector("strong").textContent = nome;
 b.querySelector("small").textContent = legenda;
 botoesSom.set(arquivo,b);
 id(grupo).append(b);
 b.addEventListener("click", async () => {
  const parar = somAtual === arquivo;
  silenciar();
  if (parar) return;
  somAtual = arquivo;
  b.setAttribute("aria-pressed","true");
  b.querySelector(".play").textContent = "■";
  id("audio-estado").textContent = "Tocando agora: " + nome;
  player.src = "../../../prototipos/cafe-memoria/audio/" + (caminho || "clipes/" + arquivo + ".wav");
  try { await player.play(); } catch(error) {
   if (somAtual !== arquivo || error.name === "AbortError") return;
   silenciar();
   id("audio-estado").textContent = "Não foi possível abrir o áudio de " + nome + ".";
  }
 });
}
player.addEventListener("ended",silenciar);
function mostrarTrecho(botao) {
 const quadro=botao.closest("[data-cafe-demo]");
 const imagem=quadro.querySelector("img");
 imagem.src=botao.dataset.cafeClip;
 imagem.alt=botao.dataset.alt;
 quadro.querySelectorAll("[data-cafe-clip]").forEach(item=>item.setAttribute("aria-pressed",String(item===botao)));
}
for (const botao of document.querySelectorAll("[data-cafe-clip]")) {
 botao.addEventListener("click",()=>mostrarTrecho(botao));
}
const detalhe = id("detalhe");
for (const b of document.querySelectorAll("[data-ampliar]")) {
 b.addEventListener("click", () => {
  detalhe.querySelector("img").src = b.dataset.ampliar;
  detalhe.querySelector("img").alt = b.dataset.legenda;
  detalhe.querySelector("p").textContent = b.dataset.legenda;
  detalhe.showModal();
 });
}
detalhe.querySelector("button").addEventListener("click",() => detalhe.close());
detalhe.addEventListener("click", e => { if (e.target === detalhe) detalhe.close(); });

function ajustar() {
 const area = id("projecao");
 area.style.setProperty("--escala", Math.min(area.clientWidth / 1440, area.clientHeight / 810));
}
function ir(indice, guardar = true) {
 const destino = Math.max(0,Math.min(slides.length-1,indice));
 if (destino === posicao) return;
 if (detalhe.open) detalhe.close();
 silenciar();
 posicao = destino;
 slides.forEach((s,i) => { s.classList.toggle("ativa",i === destino); s.hidden = i !== destino; });
 const trecho=slides[destino].querySelector('[data-cafe-clip][aria-pressed="true"]');
 if(trecho)mostrarTrecho(trecho);
 const titulo = slides[destino].querySelector("header h2, h1, .texto-final h2").textContent.replace(/\s+/g," ");
 id("contador").textContent = (posicao+1) + " / " + slides.length;
 id("contador").setAttribute("aria-label","Slide " + (posicao+1) + " de " + slides.length + ". " + titulo);
 id("tempo").textContent = tempos[posicao];
 id("fala").textContent = roteiro[posicao];
 id("voltar").disabled = posicao === 0;
 id("avancar").disabled = posicao === slides.length-1;
 if (guardar) history.replaceState(null,"","#" + slides[posicao].id);
}
function mudarNotas() {
 id("roteiro").hidden = !id("roteiro").hidden;
 id("notas").setAttribute("aria-expanded",String(!id("roteiro").hidden));
}
async function telaCheia() {
 try {
  if (document.fullscreenElement) await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
 } catch { id("tela").textContent = "Use F11"; }
}
document.addEventListener("fullscreenchange",() => {
 id("tela").textContent = document.fullscreenElement ? "Sair da tela cheia" : "Tela cheia";
 ajustar();
});
id("tela").addEventListener("click",telaCheia);
id("notas").addEventListener("click",mudarNotas);
id("roteiro").querySelector("button").addEventListener("click",mudarNotas);
id("voltar").addEventListener("click",() => ir(posicao-1));
id("avancar").addEventListener("click",() => ir(posicao+1));
document.addEventListener("keydown",e => {
 if (e.altKey || e.metaKey || e.ctrlKey || detalhe.open || e.defaultPrevented) return;
 if (e.key === "Escape" && !id("roteiro").hidden) { mudarNotas(); return; }
 if (e.key === "ArrowRight" || e.key === "PageDown" || (e.key === " " && !e.target.closest("button,a"))) { e.preventDefault(); ir(posicao+1); }
 if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); ir(posicao-1); }
 if (e.key === "Home") { e.preventDefault(); ir(0); }
 if (e.key === "End") { e.preventDefault(); ir(slides.length-1); }
 if (e.key.toLowerCase() === "f") telaCheia();
 if (e.key.toLowerCase() === "n") mudarNotas();
});
function viaHash(){ir(Math.max(0,slides.findIndex(s=>"#"+s.id===location.hash)),false);}
window.addEventListener("hashchange",viaHash);
window.addEventListener("resize",ajustar);
ajustar();
viaHash();
