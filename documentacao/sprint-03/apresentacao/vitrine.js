(() => {
 const el = id => document.getElementById(id);
 const catalogo = [
  ["livro","Livro aberto","mesa","Mesa da janela","A leitora segura o livro aberto enquanto o rapaz se levanta.","mesa/livro.jpg"],
  ["fechado","Livro fechado","mesa","Mesa da janela","O segundo livro fica sobre o tampo, junto ao caderno.","mesa/fechado.jpg"],
  ["caderno","Caderno e lápis","mesa","Mesa da janela","O caderno e o lápis ficam ao lado do segundo livro da leitora.","mesa/caderno.jpg"],
  ["xicara","Xícara e pires","mesa","Mesa principal","A xícara, o pires e o café ajudam a ler a escala da mesa.","mesa/xicara.jpg"],
  ["cardapio","Cardápio","mesa","Mesa lateral","O cardápio dobrado fica de pé para o cliente ler os pedidos da casa.","cardapio.png"],
  ["guardanapos","Porta-guardanapos","mesa","Mesa do cardápio","As folhas dobradas ficam ao alcance da mão, junto ao cardápio.","mesa/guardanapos.jpg"],
  ["acucareiro","Açucareiro","mesa","Mesa do pedido","O pote de açúcar acompanha a bandeja do cliente.","mesa/acucareiro.jpg"],
  ["celular","Celular","mesa","Mesa do pedido","O aparelho repousa ao lado da bandeja, com as lentes da câmera à vista.","mesa/celular.jpg"],
  ["pedido","Bandeja de café","mesa","Mesa do pedido","O croissant chegou à mesa do cliente na bandeja de madeira.","pedido.png"],
  ["cadeira","Cadeira","pistas","Mesa do rapaz","É no encosto que o jogador prende a janela para comparar as duas versões.","cadeira.png"],
  ["casaco","Casaco","pistas","Encosto da cadeira","A faixa amarela permite seguir o casaco quando o rapaz sai da mesa.","casaco.png"],
  ["comprovante","Comprovante","pistas","Bolso do casaco","Ao corrigir a lembrança, o jogador pode abrir o bolso e ler a próxima pista.","comprovante.png"],
  ["protagonista","Protagonista","pessoas","Mesa principal","Você reconstrói o dia do acidente a partir das lembranças que restaram.","catalogo/protagonista.jpg"],
  ["leitora","Leitora","pessoas","Mesa da janela","Sentada perto da janela, ela mantém o livro aberto nas mãos.","leitora.png"],
  ["cliente","Cliente","pessoas","Mesa do pedido","O cliente sentado ajuda a reconhecer a mesa da bandeja.","cliente.png"],
  ["barista","Barista","pessoas","Balcão","O barista trabalha atrás do balcão do Café da Estação.","catalogo/barista.jpg"]
 ];
 const refs = Object.fromEntries(["leitora","cliente","barista"].map(id=>[id,"media/referencias/"+id+".jpg"]));
 const idsPessoas=["protagonista","leitora","cliente","barista"];
 const requisicoes=new Map();
 const temDados=id=>id==="protagonista" ? Boolean(window.PersonagemCafe) : Boolean(window.PersonagensCafe?.[id]);
 function carregarPessoa(id) {
  if(temDados(id))return Promise.resolve();
  if(!requisicoes.has(id)){
   const pedido=new Promise((resolve,reject)=>{
    const s=document.createElement("script"); s.src="../../../prototipos/cafe-memoria/personagens/"+id+".js";
    s.onload=()=>temDados(id) ? resolve() : reject(new Error("Modelo ausente: "+id));
    s.onerror=reject;document.head.append(s);
   }).catch(error=>{requisicoes.delete(id);throw error;});
   requisicoes.set(id,pedido);
  }
  return requisicoes.get(id);
 }
 const modelos = new Map(catalogo.map(p => [p[0],p]));
 const slide = el("salao");
 let selecionado = "livro", categoria = "mesa", modo = "peca", motor, carregando;
 function botoes(atributo,valor) {
  slide.querySelectorAll("[data-"+atributo+"]").forEach(b => b.setAttribute("aria-pressed",String(b.dataset[atributo]===valor)));
 }
 function menu() {
  const itens = el("v-itens");
  itens.replaceChildren();
  catalogo.filter(p => p[2]===categoria).forEach(([id,nome]) => {
   const b=document.createElement("button"), img=document.createElement("img"), label=document.createElement("span");
   b.type="button"; b.className="v-item"; b.dataset.modelo=id;
   img.src="media/catalogo/"+id+".jpg"; img.alt=""; label.textContent=nome;
   b.append(img,label); b.addEventListener("click",() => escolher(id)); itens.append(b);
  });
 }
 function exibir() {
  const [id,nome,,local,descricao,arquivo]=modelos.get(selecionado);
  el("v-nome").textContent=nome; el("v-local").textContent=local; el("v-descricao").textContent=descricao;
  const referencia=modo==="referencia";
  const poster=el("v-poster"), aviso=el("v-aviso");
  poster.src=referencia ? refs[id] : "media/"+arquivo;
  poster.alt=referencia ? "Referência visual do personagem "+nome : nome;
  poster.classList.toggle("v-ref",referencia);
  el("v-canvas").hidden=referencia;
  el("v-modos").querySelector('[data-modo="referencia"]').hidden=!refs[id];


  slide.querySelector(".v-actions").hidden=referencia;
  el("v-play").hidden=id!=="protagonista" || !motor;
  el("v-play").textContent="Rever o movimento";
  el("v-wide").hidden=modo!=="cena" || !motor;
  el("v-wide").textContent="Visão do salão";
  el("v-instrucao").textContent=modo==="cena" ? "Arraste para girar · Role para aproximar · WASD para explorar" : "Arraste para girar · Role para aproximar";
  botoes("cat",categoria); botoes("modelo",selecionado); botoes("modo",modo);
  if(referencia) {
   motor?.ativar(false);poster.hidden=false;aviso.hidden=true;
   el("v-instrucao").textContent="Referência visual do personagem";
   return;
  }
  if (!motor || slide.hidden) return;
  const vista=modo;
  const necessarios=modo==="cena" ? idsPessoas : idsPessoas.includes(id) ? [id] : [];
  if (necessarios.some(personagem=>!temDados(personagem))) {
   motor.ativar(false);poster.hidden=false;aviso.hidden=false;aviso.textContent="Carregando modelos…";
   Promise.all(necessarios.map(carregarPessoa)).then(()=>{if(selecionado===id && modo===vista)exibir();}).catch(()=>{
    if(selecionado===id && modo===vista){aviso.hidden=false;aviso.textContent="Falha ao carregar. Clique novamente para tentar.";}
   });return;
  }
  aviso.hidden=true;motor.ativar(true);motor.mostrar(id,modo);motor.ajustar();poster.hidden=true;
 }
 function escolher(id) {
  if (modelos.get(id)[2]!==categoria) {categoria=modelos.get(id)[2];menu();}
  if(modo==="referencia" && !refs[id]) modo="peca";
  selecionado=id; exibir();
 }
 async function obterMotor() {
  if (location.protocol!=="file:") return import("./vitrine-motor.js");
  return new Promise((resolve,reject) => {
   const s=document.createElement("script");s.src="vendor/vitrine-offline.js";
   s.onload=() => window.VitrineCafe ? resolve(window.VitrineCafe) : reject(new Error("Arquivo 3D incompleto"));
   s.onerror=reject; document.head.append(s);
  });
 }
 async function atualizar() {
  if (slide.hidden) {motor?.ativar(false);return;}
  if (!carregando) {
   el("v-aviso").hidden=false;el("v-aviso").textContent="Carregando modelo 3D…";
   carregando=obterMotor().then(api => {motor=api.criarVitrine(el("v-canvas"));}).catch(err => {
    console.error("Falha ao abrir a vitrine 3D",err);
    el("v-aviso").textContent="3D indisponível neste navegador. Exibindo a captura da peça.";
    slide.querySelectorAll("[data-modo],.v-actions button").forEach(b => b.disabled=true);
   });
  }
  await carregando;
  if (motor) {el("v-aviso").hidden=true;motor.ativar(!slide.hidden);if(!slide.hidden)exibir();}
 }
 slide.querySelectorAll("[data-cat]").forEach(b => b.addEventListener("click",() => {
  if (b.dataset.cat!==categoria) escolher(catalogo.find(p => p[2]===b.dataset.cat)[0]);
 }));
 slide.querySelectorAll("[data-modo]").forEach(b => b.addEventListener("click",() => {
  modo=b.dataset.modo;exibir();
 }));
 document.querySelectorAll("[data-abrir-modelo]").forEach(b => b.addEventListener("click",() => {
  modo="peca"; escolher(b.dataset.abrirModelo); location.hash="salao";
 }));
 el("v-mais").onclick=()=>motor?.zoom(1.25); el("v-menos").onclick=()=>motor?.zoom(.8);
 el("v-wide").onclick=()=>{
  const wide=el("v-wide");
  if(wide.textContent==="Visão do salão") {motor?.verSalao();wide.textContent="Localizar a peça";}
  else {motor?.reiniciar();wide.textContent="Visão do salão";}
 };
 el("v-reset").onclick=()=>{motor?.reiniciar();el("v-wide").textContent="Visão do salão";}; el("v-play").onclick=()=>{if(motor && el("v-poster").hidden)motor.animar();};
 document.addEventListener("keydown",e => {
  if (slide.hidden || modo!=="cena" || el("roteiro").hidden===false || e.altKey || e.ctrlKey || e.metaKey) return;
  const delta={w:[0,1],a:[-1,0],s:[0,-1],d:[1,0]}[e.key.toLowerCase()];
  if (delta) {e.preventDefault();motor?.mover(...delta);}
 });
 new MutationObserver(atualizar).observe(slide,{attributes:true,attributeFilter:["hidden"]});
 menu();
 const inicial=new URLSearchParams(location.search).get("pessoa");
 if(modelos.get(inicial)?.[2]==="pessoas") escolher(inicial);else exibir();
 atualizar();
})();
