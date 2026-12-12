import * as T from '../../demo/assets/three.module.min.js';
import {criarAmbiente} from './ambiente.js';
import {criarElenco} from './elenco.js';
import {criarInterruptor} from './interruptor.js';
import {criarSons} from './sons.js';
import {criarJantar} from './jantar.js';
import {criarInvestigacao} from './investigacao.js';
import {grupo,descartar,v,suave} from './formas.js';

const trechos = {
  antes:{
    duracao:8.65, titulo:'LUZ ACESA',
    som:[[.03,'radio'],[.62,'passos'],[1.92,'busca'],[2.66,'vidro'],[2.83,'impacto'],[3.15,'passos'],[5.34,'busca'],[6.58,'passos'],[8.06,'escuro']],
    legenda:[[0,'Mauro, no rádio. O mesmo do corredor.'],[1.14,'“Me dá esse celular!”'],[2.41,'Ele me empurrou.'],[3.58,'O celular caiu no degrau.'],[4.8,'Ele pegou o celular com a filmagem.'],[6.14,'Revistou minha bolsa e saiu sem o envelope.']]
  },
  depois:{
    duracao:6.92,titulo:'LUZ APAGADA',
    som:[[.14,'passos'],[1.31,'chave'],[2.06,'passos'],[3.66,'busca']],
    legenda:[[0,'Eu já estava no chão.'],[1.38,'Foi ele quem acendeu a luz.'],[2.9,'Rafael. O rapaz da maleta.'],[4.26,'“Cida! Me ajuda a levar ele pro hospital!”']]
  },
  jantar:{
    duracao:9.22, titulo:'NAQUELA MANHÃ',
    som:[[.55,'irma'],[4.52,'teo']],
    legenda:[[0,'O jantar que eu prometi.'],[.55,'“Oito horas aqui, hein! Vou fazer aquele escondidinho.”'],[4.52,'“Oito horas. Prometo. Guarda o pedaço maior pra mim!”']]
  }
};

export function criarEscada({scene,camera,renderer,rig,canvas,aoConcluir}) {
  const original={background:scene.background,fog:scene.fog};
  const fundo=new T.Color(0x273243), nevoa=new T.FogExp2(0x273243,.045);
  scene.background=fundo;scene.fog=nevoa;
  const raiz=grupo(scene,'Escada de serviço'), local=grupo(raiz,'Patamar');
  const ambiente=criarAmbiente(local);
  const elenco=criarElenco(local);
  const livro=criarInvestigacao(local);
  const controle=criarInterruptor(raiz,camera);
  const som=criarSons();
  const jantar=criarJantar(raiz);
  const olhos=v(0,1.6,1.75),olhar=v(0,0,-1);
  const lados=new Map();
  let visto=0,estado='carga',erro='',t=0,relogio=0,bloco='antes',travado=0;
  let fechado=false,concluido=false,comMao=false;
  let tempo=0,pausa=true,previa=false,retorno='luz';
  // O livro segue a parte assistida sem saltos. Rebobinar não apaga o que
  // já foi visto e avançar por uma lacuna não torna o trecho concluído.
  const assistido={antes:0,depois:0};
  const disponivel=()=>!fechado&&!concluido&&['luz','filme','hipotese','prova'].includes(estado);
  const ativarAudio=()=>{if(!fechado && !concluido) som.ativar();};
  function transitar(destino,explicacao='') {
    previa=false;
    estado=destino;t=0;erro=explicacao;travado=.22;
    controle.dizer('','');
    controle.painelDe(estado,visto,erro,comMao);
    controle.posicionar(0,olhos,olhar,comMao);
  }
  function acionar(acao) {
    if(!acao || fechado || concluido || travado>0) return false;
    ativarAudio();
    if(estado==='luz' && (acao==='antes' || acao==='depois')){
      bloco=acao;
      tempo=0;pausa=false;retorno='luz';
      som.efeito('chave');
      controle.pressionar(acao);
      transitar('filme');
    } else if(estado==='falha' && acao==='recuperar') {
      elenco.carregar();
      transitar('carga');
    } else if(estado==='hipotese' && acao==='rever') {
      som.efeito('chave');
      transitar('luz');
    } else if(estado==='hipotese' && acao==='rafael') {
      som.efeito('erro');
      transitar('hipotese','Rafael chegou. Eu já estava no chão.');
    } else if(estado==='hipotese' && acao==='mauro') {
      livro.notas.add('Mauro levou a filmagem. Rafael veio me socorrer.');
      som.efeito('acerto');
      transitar('prova');
    } else if(estado==='prova' && acao==='armario') {
      som.efeito('erro');
      transitar('prova','Rafael tirou o envelope do 12 e me entregou no corredor.');
    } else if(estado==='prova' && acao==='placa') {
      livro.notas.add('A via assinada está atrás da placa de saída no patamar 01.');
      som.efeito('papel');
      transitar('lembrar');
    } else if(estado==='fim' && acao==='voltar') {
      concluido=true;
      som.encerrar();
      aoConcluir();
    } else return false;
    return true;
  }
  function clicar(raycaster) {
    if(fechado || concluido)return false;
    const tecla=controle.tocar(raycaster);
    if(tecla)return acionar(tecla);
    // O objeto real e a tecla ao alcance da mão abrem a mesma lembrança.
    // A placa só aceita a escolha depois da identificação dos dois homens.
    if(estado!=='luz' && estado!=='prova')return false;
    const alvo=livro.mirar(raycaster);
    if(estado==='luz' && alvo==='celular')return acionar('antes');
    if(estado==='luz' && alvo==='chave')return acionar('depois');
    return estado==='prova' && alvo==='placa' && acionar('placa');
  }
  function maosNoPainel(maos,dt) {
    let perto,acao;
    for(const a of lados.values()) a.falta+=dt;
    for(const mao of maos){
      if(!mao || mao.frameReady===false)continue;
      const id=mao.side || 'unica';
      const anterior=lados.get(id),alvo=controle.contato(mao);
      if(alvo) perto=alvo;
      // A mão que chegou apertada, ou passou um quadro sem pose, não é um novo clique.
      if(alvo && anterior && !anterior.presa && anterior.falta<.24 && mao.closed) acao=alvo;
      lados.set(id,{presa:!!mao.closed,falta:0});
    }
    controle.realcar(perto);
    if(acao) acionar(acao);
  }
  function somETexto(trecho,anterior,agora=t) {
    const parte=trechos[trecho];
    for(const [quando,id] of parte.som) if(anterior<quando && agora>=quando) som.efeito(id);
    let texto='';
    for(const [quando,fala] of parte.legenda) if(agora>=quando) texto=fala;
    let titulo=parte.titulo;
    if(trecho==='depois' && agora>=1.38) titulo='LUZ REACESA';
    if(trecho==='jantar' && agora>=.55) titulo=agora<4.52?'MINHA IRMÃ   ·   DE MANHÃ':'EU   ·   DE MANHÃ';
    controle.dizer(titulo,texto,trecho==='jantar'?'#ffcc6d':undefined);
  }
  function mostrarQuadro() {
    const luz=bloco==='antes'?1-suave(tempo,7.94,8.24):suave(tempo,1.31,1.44);
    ambiente.atualizar(tempo,luz);
    elenco.atualizar(bloco,tempo);
  }
  const memoria={
    estado() {
      const ativo=disponivel();
      return {tempo:ativo?tempo:0,duracao:ativo?trechos[bloco].duracao:0,
        tocando:ativo&&estado==='filme'&&!pausa,notas:[...livro.notas],
        titulo:ativo?(bloco==='antes'?'Antes de apagar':'Ao reacender'):'Escada de serviço'};
    },
    buscar(segundos) {
      if(!disponivel() || !Number.isFinite(segundos))return;
      tempo=T.MathUtils.clamp(segundos,0,trechos[bloco].duracao);
      previa=estado!=='filme';pausa=true;
      som.interromperTrecho();
      mostrarQuadro();
      somETexto(bloco,tempo,tempo);
      local.updateWorldMatrix(true,true);
    },
    reproduzir(tocar) {
      if(!disponivel())return;
      if(!tocar) {
        if(!pausa)som.interromperTrecho();
        pausa=true;
        return;
      }
      if(estado==='filme' && !pausa)return;
      ativarAudio();
      if(tempo>=trechos[bloco].duracao)tempo=0;
      if(estado!=='filme'){retorno=estado;transitar('filme');}
      pausa=false;
      mostrarQuadro();
      somETexto(bloco,tempo,tempo);
    },
    examinar(ray) {
      if(fechado || concluido || !elenco.pronto)return '';
      return livro.examinar(ray,bloco,tempo);
    }
  };
  function rodarFita(dt) {
    if(pausa)return;
    const de=tempo,duracao=trechos[bloco].duracao;
    tempo=Math.min(duracao,de+dt);
    somETexto(bloco,de,tempo);
    if(de<=assistido[bloco]+.0001){
      livro.registrar(bloco,de,tempo);
      assistido[bloco]=Math.max(assistido[bloco],tempo);
    }
    if(tempo<duracao)return;
    pausa=true;
    if(assistido[bloco]>=duracao)visto|=bloco==='antes'?1:2;
    const destino=retorno!=='luz'?retorno:visto===3?'hipotese':'luz';
    const aviso=assistido[bloco]<duracao?'Faltou um trecho. Toque na tecla para rever.':'';
    transitar(destino,aviso);
  }
  function atualizar(dt,cabeca,direcao,maos=[]) {
    if(fechado || concluido) return;
    dt=T.MathUtils.clamp(Number.isFinite(dt)?dt:0,0,.12);
    if(cabeca) olhos.copy(cabeca);
    if(direcao) olhar.copy(direcao);
    comMao=!!(renderer?.xr?.isPresenting || maos?.some(m=>m?.frameReady));
    relogio+=dt;travado=Math.max(0,travado-dt);
    const anterior=t;
    t+=dt;
    if(estado==='carga' && elenco.pronto) {transitar('luz');travado=0;}
    if(estado==='carga' && elenco.falha) transitar('falha');
    if(estado==='filme')rodarFita(dt);
    if(estado==='lembrar') {
      controle.dizer('PATAMAR 01','A via assinada ficou atrás da placa de saída.');
      if(t>=3.55) {
        local.visible=false;
        fundo.setHex(0x201727);nevoa.color.copy(fundo);
        jantar.entrar(olhos,olhar);som.efeito('jantar');transitar('jantar');
      }
    }
    if(estado==='jantar') {
      somETexto('jantar',anterior);
      jantar.atualizar(t);
      if(t>=trechos.jantar.duracao) transitar('fim');
    }
    if(estado==='fim') {
      jantar.atualizar(t+trechos.jantar.duracao);
      controle.dizer('TÉO','Vou ligar pra minha irmã. Hoje a gente janta junto.','#ffcc6d');
    }
    if(estado==='filme'||previa)mostrarQuadro();
    else if(local.visible) {
      const luz=estado==='lembrar'?.85:tempo===0?.68:bloco==='antes'?0:.85;
      const encaixe=estado==='lembrar'?suave(t,0,.67)*(1-suave(t,2.28,3.28)):0;
      ambiente.atualizar(relogio,luz,encaixe);
      elenco.atualizar(bloco,tempo);
    }
    controle.painelDe(estado,visto,erro,comMao);
    controle.posicionar(dt,olhos,olhar,comMao,disponivel() && canvas?.dataset?.ferramenta);
    maosNoPainel(maos || [],dt);
  }
  function mover(x,z,dx,dz,destino) {
    const pausa=estado==='jantar'||estado==='fim'||fechado||concluido;
    destino.x=pausa?x:T.MathUtils.clamp(x+dx,-1.61,1.61);
    destino.z=pausa?z:T.MathUtils.clamp(z+dz,.55,2.65);
    return destino;
  }
  function encerrar() {
    if(fechado)return;
    fechado=true;
    lados.clear();elenco.encerrar();som.encerrar();livro.encerrar();
    descartar(raiz);
    if(scene.background===fundo)scene.background=original.background;
    if(scene.fog===nevoa)scene.fog=original.fog;
  }
  return {atualizar,clicar,ativarAudio,encerrar,mover,memoria};
}
