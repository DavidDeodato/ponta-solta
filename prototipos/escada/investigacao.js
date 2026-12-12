import * as T from '../../demo/assets/three.module.min.js';

// A lente compara o objeto com o instante observado. O livro só recebe
// fatos vistos na reprodução, nunca os quadros atravessados com a barra.
export function criarInvestigacao(local) {
  const notas=new Set();
  const centro=new T.Vector3(),perto=new T.Vector3(),esfera=new T.Sphere();
  const posicao=new T.Vector3();
  let alvos;
  function registrar(bloco,de,ate) {
    const pistas=bloco==='antes' ? [
      [1.06,'O rádio no cinto de Mauro fez o mesmo chamado do corredor.'],
      [2.65,'Mauro me empurrou enquanto eu filmava.'],
      [4.94,'Mauro recolheu meu celular com a gravação.'],
      [6.47,'Ele revistou a bolsa e saiu sem o envelope.']
    ] : [
      [1.65,'Eu já estava caído quando a luz voltou.'],
      [5.1,'Rafael chamou Cida para me levar ao hospital.']
    ];
    for(const [quando,texto] of pistas)if(de<quando && ate>=quando)notas.add(texto);
  }
  function pistas() {
    const achar=n=>local.getObjectByName(n);
    const mauro=achar('Mauro'), rafael=achar('Rafael');
    if(!mauro || !rafael)return [];
    // Raios em metros. O centro dos objetos carregados acompanha o osso.
    alvos=[
      [achar('Celular de Téo'),.115,'celular'],
      [achar('Rádio de Mauro'),.102,'radio'],
      [mauro.getObjectByName('Crachá'),.126,'supervisor'],
      [rafael.getObjectByName('Crachá'),.126,'manutencao'],
      [achar('Envelope da Cida'),.208,'envelope'],
      [achar('Bolsa aberta'),.206,'bolsa'],
      [achar('Placa solta do patamar 01'),.408,'placa',-.37],
      [achar('Tecla do patamar'),.169,'chave']
    ];
    return alvos;
  }
  function mirar(raycaster) {
    if(!local.visible || !raycaster?.ray)return '';
    const raio=raycaster.ray;
    let melhor=Infinity,achado='';
    for(const [alvo,raioAlvo,id,altura=0] of alvos||pistas()) {
      if(!alvo)continue;
      let visivel=true;
      for(let obj=alvo;obj && obj!==local;obj=obj.parent)if(!obj.visible){visivel=false;break;}
      if(!visivel)continue;
      centro.copy(alvo.localToWorld(posicao.set(0,altura,0)));
      esfera.set(centro,raioAlvo);
      if(!raio.intersectSphere(esfera,perto))continue;
      const d=raio.origin.distanceTo(perto);
      if(d<(raycaster.near||0)||d>(raycaster.far??Infinity)||d>=melhor)continue;
      melhor=d;achado=id;
    }
    return achado;
  }
  function examinar(raycaster,bloco,tempo) {
    switch(mirar(raycaster)) {
      case 'celular':
        if(tempo<2.66)return 'O ponto vermelho indica que eu estava filmando.';
        if(tempo<4.37)return 'O vidro trincou no degrau. A gravação continuou.';
        return 'É o mesmo vidro trincado. Mauro levou a filmagem.';
      case 'radio':return 'Rádio no cinto. Dois sinais curtos e um longo, como no corredor.';
      case 'supervisor':return 'No crachá de Mauro está escrito “Supervisão”.';
      case 'manutencao':return 'Rafael trabalha na manutenção. É o rapaz da maleta.';
      case 'envelope':return 'Via original assinada por Mauro. O envelope é para Cida.';
      case 'bolsa':return bloco==='antes' && tempo>5.26?'Mauro procura o envelope dentro da minha bolsa.':'O fecho está aberto. A bolsa caiu no segundo degrau.';
      case 'placa':return 'Patamar 01. A placa tem uma dobradiça em cima e uma fresta embaixo.';
      case 'chave':return bloco==='depois' && tempo>1.31?'Foi Rafael que tocou a tecla. Eu já estava no chão.':'A luz piloto marca a tecla mesmo no escuro.';
      default:return '';
    }
  }
  return {registrar,examinar,mirar,notas,encerrar(){alvos=[];notas.clear();}};
}
