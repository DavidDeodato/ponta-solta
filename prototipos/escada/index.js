import * as T from '../../demo/assets/three.module.min.js';
import {criarAmbiente} from './ambiente.js';
import {criarElenco} from './elenco.js';
import {criarInterruptor} from './interruptor.js';
import {criarSons} from './sons.js';
import {criarJantar} from './jantar.js';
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
  const controle=criarInterruptor(raiz,camera);
  const som=criarSons();
  const jantar=criarJantar(raiz);
  const olhos=v(0,1.6,1.75),olhar=v(0,0,-1);
  const lados=new Map();
  let visto=0,estado='carga',erro='',t=0,relogio=0,bloco='antes',travado=0;
  let fechado=false,concluido=false,comMao=false;
  const ativarAudio=()=>{if(!fechado && !concluido) som.ativar();};
  function transitar(destino,explicacao='') {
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
      som.efeito('acerto');
      transitar('prova');
    } else if(estado==='prova' && acao==='armario') {
      som.efeito('erro');
      transitar('prova','Rafael tirou o envelope do 12 e me entregou no corredor.');
    } else if(estado==='prova' && acao==='placa') {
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
    return !fechado && !concluido && acionar(controle.tocar(raycaster));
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
  function somETexto(trecho,anterior) {
    const parte=trechos[trecho];
    for(const [quando,id] of parte.som) if(anterior<quando && t>=quando) som.efeito(id);
    let texto='';
    for(const [quando,fala] of parte.legenda) if(t>=quando) texto=fala;
    let titulo=parte.titulo;
    if(trecho==='depois' && t>=1.38) titulo='LUZ REACESA';
    if(trecho==='jantar' && t>=.55) titulo=t<4.52?'MINHA IRMÃ   ·   DE MANHÃ':'EU   ·   DE MANHÃ';
    controle.dizer(titulo,texto,trecho==='jantar'?'#ffcc6d':undefined);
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
    if(estado==='filme') {
      somETexto(bloco,anterior);
      if(t>=trechos[bloco].duracao) {
        visto|=bloco==='antes'?1:2;
        transitar(visto===3?'hipotese':'luz');
      }
    }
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
    if(local.visible) {
      const filme=estado==='filme';
      let luz=.68;
      if(filme) luz=bloco==='antes'?1-suave(t,7.94,8.24):suave(t,1.31,1.44);
      else if(visto===1) luz=0;
      else if(visto) luz=.85;
      const a=filme?bloco:visto&2?'depois':'antes';
      const instante=filme?t:visto&2?6.89:visto?8.56:0;
      const encaixe=estado==='lembrar'?suave(t,0,.67)*(1-suave(t,2.28,3.28)):0;
      ambiente.atualizar(relogio,luz,encaixe);
      elenco.atualizar(a,instante);
    }
    controle.painelDe(estado,visto,erro,comMao);
    controle.posicionar(dt,olhos,olhar,comMao);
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
    lados.clear();elenco.encerrar();som.encerrar();
    descartar(raiz);
    if(scene.background===fundo)scene.background=original.background;
    if(scene.fog===nevoa)scene.fog=original.fog;
  }
  return {atualizar,clicar,ativarAudio,encerrar,mover};
}
