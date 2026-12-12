import { agora as instante } from "./relogio.js";
import * as T from "../../demo/assets/three.module.min.js";
import { montarLeitor } from "./leitor.js";
import { comandoDoLeito } from "./quarto.js";
import { amostraDoCorredor, criarAmostraVisual } from "./amostra-visual.js";
import { criarChamadoCorredor } from "./chamado-corredor.js";
const caminho=[
  {x:1.37,z:.12,contorno:true},
  {x:1.37,z:-1.19,contorno:true},
  {x:-1.09,z:-1.61,contorno:true},
  {x:-2.15,z:-2.74,porta:true},
  {x:-2.32,z:-4.15,espera:true},
  {x:-2.32,z:-4.67},
  // A médica usa o lado da dobradiça e contorna o posto por fora.
  // A faixa e a frente da bandeja ficam livres para o paciente.
  {x:-3.65,z:-4.89},
  {x:-4.35,z:-4.91},
  {x:-4.98,z:-5.62},
  {x:-5.81,z:-5.78},
  // Deixar a manga e a mão em repouso do lado de fora da quina da bancada.
  {x:-6.51,z:-5.46},
];
// O lado livre entre a cama e a porta permite à médica contornar quem chegou antes.
const lateralDaPorta={x:-1.36,z:-2.78};
function distanciaAoTrecho(x,z,de,ate){
  const dx=ate.x-de.x,dz=ate.z-de.z;
  const t=T.MathUtils.clamp(((x-de.x)*dx+(z-de.z)*dz)/(dx*dx+dz*dz||1),0,1);
  return Math.hypot(x-de.x-t*dx,z-de.z-t*dz);
}
export function criarAlaExperimental(scene, targets, canvas, percurso, porta, entrarCafe) {
  const estado={fase:"leito",alvo:0,passo:0,pegouEm:null};
  const chamado=criarChamadoCorredor(scene,canvas);
  const pos=new T.Vector3(),direcao=new T.Vector3(),ponto=new T.Vector3();
  const objetivo = placa("Siga a médica",.54,.095);
  objetivo.group.visible=false;
  const levantar = placa("",.158,.056,"levantar");
  levantar.group.position.copy(comandoDoLeito);
  levantar.group.rotation.set(comandoDoLeito.pitch,comandoDoLeito.yaw,0);
  levantar.group.userData.habilitado=false;
  const topoComando=levantar.group.position.clone();
  const normalComando=new T.Vector3(0,0,1).applyQuaternion(levantar.group.quaternion);
  const projecaoComando=new T.Vector3();
  function textoParaEncontrarComando(vista,olhos){
    function legivel(camera){
      projecaoComando.copy(topoComando).project(camera);
      return projecaoComando.z>=-1 && projecaoComando.z<=1 &&
        Math.abs(projecaoComando.x)<.90 && Math.abs(projecaoComando.y)<.88;
    }
    if(olhos?.length ? olhos.every(legivel) : legivel(vista))return "Toque em Levantar";
    const angulo=rumo(vista,topoComando);
    if(Math.abs(angulo)>2.4)return "Olhe atrás de você";
    if(Math.abs(angulo)>.68)return angulo>0?"Olhe à direita":"Olhe à esquerda";
    return "Botão na grade da cama";
  }
  let apertoEm=null;
  // As duas placas fazem parte do mesmo setor. A primeira fica acima da guia
  // vista pela porta do quarto; a segunda identifica o vão depois da curva.
  const direcaoPesquisa=sinalDaAla("←", "RECONSTRUÇÃO", "Unidade de memória",1.26,.32);
  direcaoPesquisa.position.set(-2.29,2.55,-5.615);
  const entradaPesquisa=sinalDaAla("R", "SALA 01", "Reconstrução de memória",.96,.25);
  entradaPesquisa.position.set(-3.997,2.55,-4.57);
  entradaPesquisa.rotation.y=Math.PI/2;
  const painel=criarAmostraVisual();
  scene.add(painel.grupo);
  const comparar=placa("Ver trecho preservado",.42,.082,"comparar");
  comparar.group.position.set(-7.35,1.268,-5.253);
  targets.push(painel.abrir,...painel.alvos);
  const repetir=placa("Rever as luzes",.345,.082,"rever");
  const consentir=placa("Iniciar varredura",.365,.082,"sessao");
  const ouvirRecado=placa("Ouvir recado",.345,.082,"recado-da-bancada");
  ouvirRecado.group.position.set(-7.55,1.268,-5.253);
  repetir.group.position.copy(ouvirRecado.group.position);
  consentir.group.position.set(-7.15,1.268,-5.253);
  const controles=[comparar,repetir,consentir,ouvirRecado];
  controles.forEach(b=>b.group.visible=false);
  const monitor=new T.Mesh(new T.BoxGeometry(.89,.42,.042),new T.MeshStandardMaterial({color:0x564359,roughness:.82}));
  monitor.position.set(-7.35,1.45,-5.41);scene.add(monitor);
  // A régua avança a partir do aro inferior do monitor, acima da carenagem do leitor.
  const regua=new T.Mesh(new T.BoxGeometry(.84,.106,.151),new T.MeshStandardMaterial({color:0x4c4154,roughness:.78}));
  regua.position.set(-7.35,1.265,-5.339);scene.add(regua);
  const suporteTela=new T.Mesh(new T.CylinderGeometry(.028,.045,.40,14),new T.MeshStandardMaterial({color:0x6d5d70,roughness:.76}));
  suporteTela.position.set(-7.35,1.175,-5.53);scene.add(suporteTela);
  function sinalDaAla(simbolo,titulo,descricao,w,h){
    const c=document.createElement("canvas");
    c.width=768;c.height=Math.round(c.width*h/w);
    const g=c.getContext("2d"),altura=c.height;
    g.fillStyle="#353045";g.fillRect(0,0,c.width,altura);
    g.fillStyle="#a8d0bd";g.fillRect(0,0,altura,altura);
    g.fillStyle="#26382f";g.font="bold "+altura*.64+"px system-ui";
    g.textAlign="center";g.textBaseline="middle";g.fillText(simbolo,altura*.5,altura*.47);
    g.textAlign="left";g.fillStyle="#fbefdc";g.font="bold "+altura*.35+"px system-ui";
    g.fillText(titulo,altura*1.13,altura*.37,c.width-altura*1.25);
    g.fillStyle="#c4d9cc";g.font=altura*.235+"px system-ui";
    g.fillText(descricao,altura*1.13,altura*.73,c.width-altura*1.25);
    const mapa=new T.CanvasTexture(c);mapa.colorSpace=T.SRGBColorSpace;
    const face=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:mapa}));
    scene.add(face);return face;
  }
  function placa(texto,w,h,nome){
    const group=new T.Group(),c=document.createElement("canvas");
    c.width=640;c.height=Math.round(640*h/w);
    const ctx=c.getContext("2d"),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    const box=new T.Mesh(new T.BoxGeometry(w,h,.018),new T.MeshBasicMaterial({color:0x38283b}));
    const face=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
    face.position.z=.011;group.add(box,face);scene.add(group);
    if(nome){group.userData.action=nome;targets.push(box)}
    function escrever(msg){
      if(nome==="levantar"){
        const ativo=Boolean(msg);
        ctx.fillStyle=ativo?"#a7dbc3":"#aaa0a0";
        ctx.fillRect(0,0,c.width,c.height);
        ctx.save();
        ctx.translate(ativo?30:225,37);
        ctx.strokeStyle=ativo?"#273c38":"#615961";
        ctx.lineWidth=10;ctx.lineCap="round";ctx.lineJoin="round";
        // Pictograma de um leito articulado, impresso também na tecla apagada.
        ctx.beginPath();ctx.moveTo(16,91);ctx.lineTo(16,125);ctx.lineTo(154,125);ctx.lineTo(154,91);
        ctx.moveTo(20,54);ctx.lineTo(64,96);ctx.lineTo(150,96);ctx.stroke();
        ctx.beginPath();ctx.moveTo(92,65);ctx.lineTo(92,21);
        ctx.moveTo(73,40);ctx.lineTo(92,21);ctx.lineTo(111,40);ctx.stroke();
        ctx.restore();
        if(ativo){
          ctx.fillStyle="#233630";ctx.font="bold 93px system-ui";ctx.textBaseline="middle";
          ctx.textAlign="left";ctx.fillText(msg,212,c.height/2,405);
        }
        map.needsUpdate=true;
        return;
      }
      const linhas=msg.split("\n");
      ctx.font="650 100px system-ui";
      const largura=Math.max(1,...linhas.map(l=>ctx.measureText(l).width));
      const t=Math.min(c.height*.54/linhas.length,58200/largura);
      const principal=nome==="sessao";
      ctx.fillStyle=principal?"#cae7cf":"#38283b";ctx.fillRect(0,0,c.width,c.height);
      ctx.strokeStyle=principal?"#628576":"#d5a383";ctx.lineWidth=6;ctx.strokeRect(6,6,c.width-12,c.height-12);
      ctx.fillStyle=principal?"#243b35":"#fff0d8";ctx.font="650 "+t+"px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";
      linhas.forEach((linha,i)=>ctx.fillText(linha,c.width/2,c.height/2+(i-(linhas.length-1)/2)*t*1.26,600));
      map.needsUpdate=true;
    }
    escrever(texto);return {group,escrever};
  }
  function fase(nome){estado.fase=nome;canvas.dataset.percursoHospital=nome}
  fase("leito");
  painel.programar("mensagem","Calibração","Em espera");
  let atriz, falar, tocarSom, explicar, mostrarEscolhasEm=Infinity;
  const bandeja = new T.Vector3(-7.62,.992,-5.25);
  const rumoDoOlhar = new T.Vector3(), rumoDaBancada = new T.Vector3();
  let chegadaAoPosto = null, apresentou = false, atencao = 0, inicioDoGesto=0;
  let pesoDoGesto = 0, textoObjetivo = "Siga a médica";
  let foraDeVistaDesde=null, conviteDesde=null, indicandoLeito=false;
  let afastadoDoPostoDesde=null;
  const vaoDoQuarto=new T.Vector3(-2.23,1.35,-3.22);
  const entradaDaSala=new T.Vector3(-4.16,1.35,-4.55);
  let esperandoDesde=null, aguardandoAlcance=false, inicioEscolta=0;
  let emEscolta=false, resultadoComentado=false;
  // Um paciente pode atravessar a porta antes da guia. Ela deve alcançá-lo
  // pelo caminho, mesmo quando uma parede separa suas posições em linha reta.
  function pacienteAdiantado(atual){
    let inicio=atual, percorrido=0;
    for(let i=estado.alvo;i<caminho.length;i++){
      const fim=caminho[i], dx=fim.x-inicio.x, dz=fim.z-inicio.z;
      const comprimento=Math.hypot(dx,dz);
      if(comprimento>.01){
        const t=T.MathUtils.clamp(((pos.x-inicio.x)*dx+(pos.z-inicio.z)*dz)/(comprimento*comprimento),0,1);
        const x=inicio.x+t*dx, z=inicio.z+t*dz;
        const mesmoAmbiente=(z< -3.25)===(pos.z< -3.25) && (x< -4.15)===(pos.x< -4.15);
        if(mesmoAmbiente && percorrido+t*comprimento>.50 && Math.hypot(pos.x-x,pos.z-z)<1.05)return true;
        percorrido+=comprimento;
      }
      inicio=fim;
    }
    return false;
  }
  const frente=new T.Vector3(), ateAlvo=new T.Vector3(), rotacaoDaCabeca=new T.Quaternion();
  function rumo(vista,alvo){
    vista.getWorldDirection(frente);frente.y=0;
    ateAlvo.subVectors(alvo,pos);ateAlvo.y=0;
    // Perto da vertical, usar o eixo lateral da cabeça para conservar o rumo.
    if(frente.lengthSq()<.01){
      frente.set(1,0,0).applyQuaternion(rotacaoDaCabeca);
      frente.set(frente.z,0,-frente.x);
    }
    return Math.atan2(frente.x*ateAlvo.z-frente.z*ateAlvo.x,frente.dot(ateAlvo));
  }
  function colocarObjetivo(vista){
    vista.getWorldQuaternion(rotacaoDaCabeca);
    objetivo.group.position.set(0,.385,-1.25).applyQuaternion(rotacaoDaCabeca).add(pos);
    objetivo.group.quaternion.copy(rotacaoDaCabeca);
  }
  function orientarPercurso(texto){
    if(texto===textoObjetivo)return;
    textoObjetivo=texto;
    objetivo.escrever(texto);
    canvas.dataset.orientacaoHospital=texto;
  }
  function direcaoDaPorta(vista){
    const angulo=rumo(vista,vaoDoQuarto);
    if(Math.abs(angulo)>2.50)return "A porta está atrás";
    if(Math.abs(angulo)>.80)return angulo>0?"Porta à direita →":"← Porta à esquerda";
    return "Atravesse a porta";
  }
  function voltaAoPosto(vista,tempo){
    const distancia=Math.hypot(pos.x-bandeja.x,pos.z-bandeja.z);
    if(distancia<2.15)afastadoDoPostoDesde=null;
    else if(distancia>2.85)afastadoDoPostoDesde??=tempo;
    objetivo.group.visible=afastadoDoPostoDesde!==null && tempo-afastadoDoPostoDesde>1600;
    if(!objetivo.group.visible)return;
    colocarObjetivo(vista);
    if(pos.x>-3.95 && pos.z>-3.48)orientarPercurso(direcaoDaPorta(vista));
    else if(pos.x>-3.95){
      const angulo=rumo(vista,entradaDaSala);
      orientarPercurso(Math.abs(angulo)>2.50?"A faixa continua atrás":Math.abs(angulo)>.80?
        (angulo>0?"Siga a faixa à direita →":"← Siga a faixa à esquerda"):"Siga a faixa até a Sala 01");
    }else orientarPercurso("Volte à bancada");
  }
  function pronto(){fase("convite");levantar.escrever("Levantar");levantar.group.userData.habilitado=true}
  let calibracaoConcluida=false,fimVarredura=Infinity,entregaDoCartucho=Infinity,fragmentoEmFoco=1;
  let audioDoPosto=null,recadoAberto=false;
  function pausarReescuta(){
    if(!recadoAberto)return;
    recadoAberto=false;audioDoPosto?.pause();
    canvas.dataset.recadoBancada="fechado";ouvirRecado.escrever("Ouvir recado");
    if(estado.fase==="fragmentos")mostrarRegistros();
  }
  function abrirRecado(){
    recadoAberto=true;
    ouvirRecado.escrever("Voltar aos trechos");
    canvas.dataset.recadoBancada="transcricao";
    painel.programar("recado","","");
    canvas.dispatchEvent(new Event("hospital:reescuta"));
    if(!audioDoPosto){
      audioDoPosto=new Audio(new URL("../abertura-memoria/audio/recado.mp3",import.meta.url).href);
      audioDoPosto.volume=.78;
      audioDoPosto.onplaying=()=>{if(recadoAberto)canvas.dataset.recadoBancada="tocando"};
      audioDoPosto.onerror=audioDoPosto.onended=()=>{if(recadoAberto)canvas.dataset.recadoBancada="transcricao"};
    }
    audioDoPosto.currentTime=0;
    audioDoPosto.play().catch(()=>{});
  }
  function mostrarRegistros(numero=fragmentoEmFoco){
    fragmentoEmFoco=numero;
    canvas.dataset.fragmentoConsultado=String(numero);
    painel.programar("fragmentos",String(numero),leitor.disponivel?leitor.sinal:"emitindo");
  }
  function abrirCafe(){
    pausarReescuta();ouvirRecado.group.visible=false;
    fase("carregando");consentir.group.visible=repetir.group.visible=false;
    painel.programar("mensagem","Café da Estação","Abrindo o trecho do salão…");
    entrarCafe();
  }
  function prepararSessao(){
    fase("pronto");verResultado();comparar.group.visible=false;
    repetir.group.visible=true;consentir.group.visible=!emEscolta;
  }
  function montagem(){
    if(canvas.dataset.cartuchoTipo==="cafe"){
      if(estado.fase==="fragmentos")abrirCafe();
      return;
    }
    if(calibracaoConcluida){prepararSessao();return}
    fase("montagem");
    repetir.group.visible=consentir.group.visible=false;
    painel.programar("montagem","Você passou por essas portas","Toque na que chamou ou reveja o trecho.");
    comparar.escrever("Ver trecho preservado");
    comparar.group.visible=true;
  }
  function compararPortas(dica){
    fase("comparacao");
    painel.programar("comparar","Toque na porta que acendeu na gravação",dica);
    comparar.escrever("Rever o instante");
    comparar.group.visible=false;
    delete canvas.dataset.escolhasCalibracao;
    mostrarEscolhasEm=instante()+920;
  }
  function verResultado(){
    painel.programar("resultado","A Central trocou o lado da luz",emEscolta?"A médica está chegando.":"E se você só tivesse visto a montagem?");
  }
  function retirar(){
    if(canvas.dataset.cartuchoTipo==="cafe"){
      if(estado.fase==="falha-sessao"){
        fase("fragmentos");consentir.group.visible=false;
        ouvirRecado.group.visible=true;mostrarRegistros();
      }
      return;
    }
    fase("laboratorio");
    controles.forEach(b=>b.group.visible=false);
    if(calibracaoConcluida)painel.programar("mensagem","Sessão em espera","Reencaixe a amostra quando quiser.");
    else painel.programar("preparar","","Reencaixe o cartucho");
  }
  const leitor=montarLeitor(scene,canvas,montagem,retirar);
  function entrarNoLaboratorio(tempo){
    fase("laboratorio");objetivo.group.visible=false;
    painel.programar("preparar","","Encaixe o cartucho");
    leitor.mostrar();chegadaAoPosto=tempo;
    canvas.dispatchEvent(new Event("hospital:laboratorio"));
  }
  function retomarLaboratorio(aposVarredura=false){
    const posto=caminho.at(-1);
    estado.alvo=caminho.length-1;
    atriz.posicao.set(posto.x,atriz.posicao.y,posto.z);
    atriz.guiar(instante(),0,false,direcao.set(-.89,0,.86).normalize(),1);
    atriz.alcancar(null,0);
    const tempo=instante();
    porta.abrir(tempo-2000,"medica");
    percurso.retomarLaboratorio();
    if(aposVarredura){
      calibracaoConcluida=true;
      fase("fragmentos");mostrarRegistros(1);
      ouvirRecado.group.visible=true;
      leitor.prepararCafeNaBancada();
      canvas.dispatchEvent(new Event("hospital:laboratorio"));
    }else entrarNoLaboratorio(tempo);
  }
  let ultimoSinalExibido=null;
  targets.push(leitor.alvo,leitor.mira);
  function agir(nome){
    if(nome==="levantar"&&estado.fase==="convite"){
      levantar.group.userData.habilitado=false;levantar.escrever("");apertoEm=instante();
      objetivo.group.visible=false;atriz.alcancar(null,0);percurso.levantar();fase("levantando");return true;
    }
    if(nome==="rever"&&estado.fase==="pronto"){verResultado();return true}
    if(nome==="comparar"&&(estado.fase==="montagem"||estado.fase==="comparacao")){
      compararPortas("Compare o mesmo instante nas duas imagens.");return true;
    }
    const porLembranca=estado.fase==="montagem" && nome?.startsWith("lembranca-");
    const porComparacao=estado.fase==="comparacao"&&mostrarEscolhasEm===Infinity&&["esquerda","direita"].includes(nome);
    if(porLembranca || porComparacao){
      const lado=porLembranca?nome.slice("lembranca-".length):nome;
      if(lado!==amostraDoCorredor.preservado){
        compararPortas(porLembranca?"Veja o que a montagem mudou.":"Veja as duas outra vez.");return true;
      }
      canvas.dataset.respostaCorredor=porLembranca?"lembranca":"comparacao";
      calibracaoConcluida=true;
      prepararSessao();
      return true;
    }
    if(nome==="sessao"&&estado.fase==="falha-sessao"){abrirCafe();return true}
    if(nome==="sessao"&&estado.fase==="pronto"&&!emEscolta){
      fase("varredura");consentir.group.visible=repetir.group.visible=false;
      const t=instante();fimVarredura=t+4000;
      leitor.ejetarTeste(t/1000);
      painel.programar("varredura","");
      canvas.dispatchEvent(new Event("hospital:varredura"));
      return true;
    }
    if(estado.fase==="fragmentos"&&/^fragmento-[123]$/.test(nome)){
      pausarReescuta();
      mostrarRegistros(Number(nome.slice(-1)));
      return true;
    }
    if(estado.fase==="fragmentos"&&nome==="recado-da-bancada"){
      if(recadoAberto)pausarReescuta();else abrirRecado();
      return true;
    }
    return false;
  }
  const maoPorta=new T.Vector3();
  function gestosDaPorta(atual,tempo,distancia){
    porta.mao(maoPorta);
    if(distancia>1.95 && estado.pegouEm===null)return false;
    if(estado.pegouEm===null && porta.estado==="fechada")estado.pegouEm=tempo;
    if(estado.pegouEm!==null){
      const t=(tempo-estado.pegouEm)/1000;
      const peso=T.MathUtils.smoothstep(t,0,.42)*(1-T.MathUtils.smoothstep(t,.68,1.05));
      atriz.alcancar(maoPorta,peso);
      if(t>.47 && (atriz.distanciaMao<.085 || t>.81) && porta.abrir(tempo,"medica")){
        canvas.dataset.guiaDistanciaMao=atriz.distanciaMao.toFixed(3);
      }
    }
    direcao.subVectors(maoPorta,atual);direcao.y=0;
    return porta.passagemLivre;
  }
  function atualizar(vista,dt,tempo,olhos){
    if(estado.fase==="varredura"&&tempo>=fimVarredura){
      fase("fragmentos");mostrarRegistros(1);
      entregaDoCartucho=tempo+900;
      ouvirRecado.group.visible=true;
      canvas.dispatchEvent(new Event("hospital:fragmentos"));
    }
    if(estado.fase==="fragmentos"&&tempo>=entregaDoCartucho){
      entregaDoCartucho=Infinity;
      leitor.liberarCafe(tempo/1000);
    }
    if(apertoEm!==null){
      const t=(tempo-apertoEm)/1000;
      const curso=.009*T.MathUtils.smoothstep(t,0,.07)*(1-T.MathUtils.smoothstep(t,.09,.23));
      levantar.group.position.copy(topoComando).addScaledVector(normalComando,-curso);
      if(t>=.23)apertoEm=null;
    }
    if(estado.fase==="laboratorio"&&leitor.sinal&&leitor.sinal!==ultimoSinalExibido){
      ultimoSinalExibido=leitor.sinal;
      if(calibracaoConcluida && ["repouso","aproximar"].includes(leitor.sinal))
        painel.programar("mensagem","Sessão em espera","Reencaixe a amostra quando quiser.");
      else if(leitor.sinal==="repouso")painel.programar("preparar","",olhos?.length?"Segure o botão lateral":"Clique na amostra");
      else if(leitor.sinal!=="lido")painel.programar("encaixe",leitor.sinal,"");
    }else if(estado.fase==="fragmentos"&&!recadoAberto&&leitor.disponivel){
      if(ultimoSinalExibido!==leitor.sinal){
        ultimoSinalExibido=leitor.sinal;
        mostrarRegistros();
      }
    }else if(estado.fase!=="laboratorio")ultimoSinalExibido=null;
    if(painel.atualizar(tempo))tocarSom?.("chamado",painel.grupo.position,vista);
    vista.getWorldPosition(pos);
    chamado.atualizar(pos,tempo,emEscolta,fonte=>tocarSom?.("chamado",fonte,vista));
    if(estado.fase==="convite"){
      const emSilencio=canvas.dataset.estado==="convite";
      if(!emSilencio)conviteDesde=null;
      else conviteDesde??=tempo;
      const espera=emSilencio?(tempo-conviteDesde)/1000:0;
      const gesto=T.MathUtils.smoothstep(espera,.4,1.15)*(1-T.MathUtils.smoothstep(espera,2.8,3.6));
      indicandoLeito=gesto>.08;
      atriz.alcancar(levantar.group.position,gesto*.85,-1);
      objetivo.group.visible=espera>8.5;
      if(objetivo.group.visible){
        vista.getWorldPosition(pos);
        colocarObjetivo(vista);
        orientarPercurso(textoParaEncontrarComando(vista,olhos));
      }
    }
    if(estado.fase==="comparacao"&&tempo>=mostrarEscolhasEm){
      mostrarEscolhasEm=Infinity;
      comparar.group.visible=true;
      canvas.dataset.escolhasCalibracao="visiveis";
    } else if(estado.fase!=="comparacao" && canvas.dataset.escolhasCalibracao) {
      delete canvas.dataset.escolhasCalibracao;
    }
    if(estado.fase==="levantando"&&percurso.andando){fase("seguindo");emEscolta=true;inicioEscolta=tempo;objetivo.group.visible=true}
    if(emEscolta){
      vista.getWorldPosition(pos);
      // A parede do quarto esconde a bancada. Mostre-a antes da curva,
      // para que o jogador já encontre o equipamento ao olhar pela porta.
      if(pos.z < -3.1&&!leitor.objeto.visible)leitor.revelar();
      if(estado.fase==="seguindo" && Math.hypot(pos.x-bandeja.x,pos.z-bandeja.z)<1.15)entrarNoLaboratorio(tempo);
      const {x,z,porta:naPorta,espera,contorno}=caminho[estado.alvo];
      const atual=atriz.posicao;
      ponto.set(x,0,z);
      if(naPorta && distanciaAoTrecho(pos.x,pos.z,atual,ponto)<.57 &&
          distanciaAoTrecho(pos.x,pos.z,atual,lateralDaPorta)>.57 &&
          distanciaAoTrecho(pos.x,pos.z,lateralDaPorta,ponto)>.57){
        ponto.set(lateralDaPorta.x,0,lateralDaPorta.z);
      }
      direcao.subVectors(ponto,atual);
      const aoJogador=Math.hypot(pos.x-atual.x,pos.z-atual.z);
      const chegou=Math.hypot(atual.x-x,atual.z-z)<.045;
      const adiantado=estado.fase!=="seguindo" || (aoJogador>1.2 && pacienteAdiantado(atual));
      if(contorno || adiantado || aoJogador<2.75)aguardandoAlcance=false;
      else if(aoJogador>=3.17)aguardandoAlcance=true;
      const virando=estado.alvo===0 && tempo-inicioEscolta<620;
      const distanciaPasso=Math.min(Math.hypot(direcao.x,direcao.z),dt*.92);
      direcao.y=0;direcao.normalize();
      const separacao=Math.hypot(atual.x+direcao.x*distanciaPasso-pos.x,atual.z+direcao.z*distanciaPasso-pos.z);
      const dandoPassagem=!chegou && !virando && separacao<.53 && separacao<aoJogador;
      const movendo=!aguardandoAlcance&&!chegou&&!virando&&!dandoPassagem;
      let liberado=true,gesto=false;
      if(chegou && naPorta){
        liberado=gestosDaPorta(atual,tempo,adiantado?0:aoJogador);gesto=estado.pegouEm!==null&&!liberado;
        canvas.dataset.guiaHospital=liberado?"cruzando":"macaneta";
      }else{
        atriz.alcancar(null,0);
        if(chegou && espera)liberado=estado.fase!=="seguindo" || pos.z < -3.52;
        canvas.dataset.guiaHospital=dandoPassagem?"dando-passagem":chegou&&espera&&!liberado?"esperando-corridor":aguardandoAlcance?"esperando-jogador":"andando";
      }
      if(movendo){
        const anterior=Math.floor(estado.passo/.43);
        atual.addScaledVector(direcao,distanciaPasso);estado.passo+=distanciaPasso;
        if(Math.floor(estado.passo/.43)>anterior)tocarSom?.("passo",atual,vista);
      }
      atriz.guiar(tempo,estado.passo,movendo,movendo||virando||gesto?direcao:direcao.subVectors(pos,atual),dt);
      const aguardaPaciente=!movendo&&!gesto&&!adiantado&&(aguardandoAlcance||(chegou&&(!liberado||aoJogador>=1.85)));
      if(aguardaPaciente){
        esperandoDesde??=tempo;
        const s=(tempo-esperandoDesde)/1000;
        const peso=T.MathUtils.smoothstep(s,1.2,1.65)*(1-T.MathUtils.smoothstep(s,2.9,3.4));
        if(peso>0){
          const rumo=rumoDoOlhar.subVectors(pos,atual).setY(0).normalize();
          const recolhe=T.MathUtils.smoothstep(s,1.9,2.55);
          ponto.copy(atual).addScaledVector(rumo,.52-.20*recolhe);
          ponto.x+=rumo.z*.19; ponto.z-=rumo.x*.19; ponto.y=1.21+.14*recolhe;
          atriz.alcancar(ponto,peso*.86);
        }else atriz.alcancar(null,0);
        canvas.dataset.chamadoGuia=peso>.4?"chamando":"esperando";
      }else{
        esperandoDesde=null;
        delete canvas.dataset.chamadoGuia;
      }
      objetivo.group.visible=!chamado.foco&&(estado.fase==="seguindo"||dandoPassagem);
      colocarObjetivo(vista);
      const angulo=rumo(vista,atual);
      if(Math.abs(angulo)>1.15)foraDeVistaDesde??=tempo;
      else foraDeVistaDesde=null;
      const perdeuGuia=foraDeVistaDesde!==null&&tempo-foraDeVistaDesde>1700;
      let pista="Siga a médica";
      if(dandoPassagem)pista="Dê espaço à médica";
      else if(pos.x>-3.95 && pos.z>-3.48 && atual.z<-3.50)pista=direcaoDaPorta(vista);
      else if(pos.x < -4.1 && pos.z < -3.52)pista="Vá até a bancada";
      else if(adiantado && pos.z < -3.52)pista="Siga a faixa até a Sala 01";
      else if(perdeuGuia)pista=Math.abs(angulo)>2.62?"A médica está atrás":angulo>0?"Médica à direita →":"← Médica à esquerda";
      else if(chegou&&espera&&!liberado)pista="Atravesse a porta";
      else if(aguardandoAlcance)pista="Alcance a médica";
      orientarPercurso(pista);
      const paradaDeEncontro=naPorta || espera || estado.alvo===caminho.length-1;
      if(chegou && liberado && (!paradaDeEncontro || aoJogador<1.85 || estado.fase!=="seguindo" || adiantado && estado.alvo<caminho.length-1)){
        if(estado.alvo+1<caminho.length)estado.alvo++;
        else {
          emEscolta=false;objetivo.group.visible=false;
          if(estado.fase==="seguindo")entrarNoLaboratorio(tempo);
          else if(estado.fase==="pronto"){verResultado();consentir.group.visible=true}
          chegadaAoPosto=tempo;
        }
      }
    }else if(["laboratorio","montagem","comparacao","pronto","varredura","fragmentos","falha-sessao"].includes(estado.fase)){
      vista.getWorldPosition(pos);
      voltaAoPosto(vista,tempo);
      vista.getWorldDirection(rumoDoOlhar);
      const noPosto=pos.distanceToSquared(bandeja)<2.1**2;
      if(estado.fase==="pronto" && noPosto && !resultadoComentado){
        resultadoComentado=true;explicar?.();
      }
      ponto.copy(atriz.posicao);ponto.y+=1.5;
      if(estado.fase==="laboratorio"&&!apresentou){
        const observa=alvo=>rumoDoOlhar.dot(rumoDaBancada.subVectors(alvo,pos).normalize())>.55;
        atencao=noPosto&&(observa(ponto)||observa(bandeja))?atencao+dt:0;
        if(atencao>.32 || (noPosto&&tempo-chegadaAoPosto>6500) || leitor.nivel==="mao" || leitor.nivel==="exame"){
          apresentou=true;
          inicioDoGesto=tempo;
          falar?.(leitor.nivel==="mao" || leitor.nivel==="exame");
        }
      }else if(estado.fase!=="laboratorio")apresentou=true;
      // A médica deixa a mão do jogador ocupar o espaço assim que ele pega a amostra.
      const indicar=estado.fase==="laboratorio"&&apresentou&&leitor.nivel==="apoio"&&tempo-inicioDoGesto<4000;
      pesoDoGesto=T.MathUtils.damp(pesoDoGesto,indicar?1:0,4,dt);
      direcao.subVectors(pos,atriz.posicao).setY(0).normalize();
      rumoDaBancada.subVectors(bandeja,atriz.posicao).setY(0).normalize();
      direcao.lerp(rumoDaBancada,.62*pesoDoGesto);
      atriz.guiar(tempo,estado.passo,false,direcao,dt);
      ponto.copy(atriz.posicao).addScaledVector(rumoDaBancada,.49);
      ponto.y=1.16;
      atriz.alcancar(ponto,pesoDoGesto,-1);
      canvas.dataset.guiaHospital=indicar?"indicando-bandeja":"aguardando-jogador";
    }

  }
  return {pronto,agir,atualizar,leitor,monitor,retomarLaboratorio,pausarReescuta,
    get luzDoCorredor(){return chamado.foco},
    // A tecla de comparação também surge sob os dedos ao soltar a amostra.
    // O mesmo teste de afastar e aproximar vale para a tecla ativa da régua.
    get botaoDaSessao(){
      return (comparar.group.visible?comparar:ouvirRecado.group.visible?ouvirRecado:consentir).group.children[0];
    },
    repetirEntrada(){
      fase("falha-sessao");consentir.escrever("Tentar de novo");consentir.group.visible=true;
      painel.programar("mensagem","O café não abriu","Seu cartucho continua no leitor.");
    },ligarNPC(npc,linha,aoEntender){atriz=npc;falar=linha;explicar=aoEntender}, ouvirAmbiente(fn){tocarSom=fn},
    get posicaoNPC(){return atriz?.posicao},
    get alvoDoGesto(){return estado.fase==="convite"&&indicandoLeito?levantar.group.position:null},
    get levantou(){return !["leito","convite","levantando"].includes(estado.fase)}};
}
