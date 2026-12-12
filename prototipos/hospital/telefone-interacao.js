import { agora as instante } from "./relogio.js";
import * as T from "../../demo/assets/three.module.min.js";
import { criarCelular, trechosDoRecado } from "./celular.js";
import { criarPega } from "./pega-xr.js";
import { pousoCelular } from "./quarto.js";

export function montarTelefone(scene, canvas, camera, recado, acionar, vibrar) {
  const {objeto,alvo,tela}=criarCelular();
  scene.add(objeto);
  const mesa=new T.Vector3().copy(pousoCelular);
  const repouso=new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2,-.18,0,"YXZ"));
  const q=new T.Quaternion();
  const frente=new T.Vector3(), ateOlhos=new T.Vector3(), pos=new T.Vector3(), toque=new T.Vector3();
  const rotacaoEstado={apoio:"mesa",mao:"mao",exame:"leitura",transicao:"voltando"};
  let estado, mensagem=false, jaOuvido=false, lembrete=Infinity, pulsos=0, pulso=-Infinity;
  let face=false, ultimoDesenho="", audivel=false, trechosOuvidos=0, aguardandoNaMesa=false;
  let leituraCompleta=false, pulsoVisual=null, pegouEm=0, soltouEm=0;
  const agora=()=>instante()/1000;
  const motor=criarPega(objeto,{
    repouso:mesa,orientacao:repouso,alcance:.15,
    offset(lado,destino){
      destino.set(lado==="left"?.046:-.046,.055,.024);
    },
    mudou(valor){
      const voltou=estado==="voltando" && valor==="apoio";
      estado=rotacaoEstado[valor];canvas.dataset.celular=estado;
      canvas.style.cursor=estado==="leitura"?"grab":"";
      if(voltou && mensagem && !jaOuvido && !leituraCompleta){
        pulsos=0;lembrete=agora()+5;
      }
    }
  });
  function mostrar(valor){
    if(valor && !mensagem && !jaOuvido && !leituraCompleta){lembrete=agora()+1.2;pulsos=0}
    mensagem=valor;
  }
  function devolver(){
    const t=agora();
    if(motor.devolver(t) && pulsoVisual){
      soltouEm=t;rotacaoSolta.copy(pulsoVisual.quaternion);posicaoSolta.copy(pulsoVisual.position);
    }
  }
  function pegar(lado,posicao,rotacao){
    if(objeto.userData.habilitado===false)return false;
    const t=agora();
    if(!motor.pegar(lado,posicao,rotacao,t))return false;
    pegouEm=t;
    pulsoVisual=scene.getObjectByName("Mão "+lado)?.getObjectByName("pulso") ?? null;
    return true;
  }
  // A orientação de leitura gira o telefone junto com o pulso visual.
  // A pose dos dedos e o controle rastreado permanecem intactos.
  const olho=new T.Vector3(),alvoTela=new T.Vector3(),cimaMundo=new T.Vector3(0,1,0),m4=new T.Matrix4();
  const posicaoSolta=new T.Vector3();
  const orientacaoPulso=new T.Quaternion(),local=new T.Quaternion(),rotacaoSolta=new T.Quaternion();
  const inclinacao=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-.08);
  const semEncaixe={celularNoPulso:new T.Quaternion(),pulsoNoCelular:new T.Vector3()};
  let temOlho=false;
  // Ao virar a peça perto do pouso, a ponta inferior pode atravessar a bandeja.
  // Projeta a caixa girada no eixo vertical e afasta a correção na borda da mesa.
  const {width,height,depth}=alvo.geometry.parameters;
  function apoiarNaBandeja(){
    const p=objeto.position,dx=p.x-mesa.x,dz=p.z-mesa.z;
    const peso=1-T.MathUtils.smoothstep(dx*dx+dz*dz,.16**2,.24**2);
    if(!peso)return 0;
    const e=m4.makeRotationFromQuaternion(objeto.quaternion).elements;
    const metade=(Math.abs(e[1])*width+Math.abs(e[5])*height+Math.abs(e[9])*depth)/2;
    const ajuste=peso*T.MathUtils.clamp(mesa.y-depth/2+metade-p.y,0,.08);
    p.y+=ajuste;
    return ajuste;
  }
  function mover(lado,posicao,rotacao,encaixe){
    if(lado!==motor.dono)return;
    const t=agora();
    if(!temOlho){motor.seguir(lado,posicao,rotacao,t,encaixe);return}
    alvoTela.set(0,.035,-.075).applyQuaternion(rotacao).add(posicao);
    q.setFromRotationMatrix(m4.lookAt(olho,alvoTela,cimaMundo)).multiply(inclinacao);
    if(!encaixe){motor.seguir(lado,alvoTela,q,t,semEncaixe);apoiarNaBandeja();return}
    // Recalcula o centro a partir do canto de apoio da mão que pegou o aparelho.
    alvoTela.copy(encaixe.pulsoNoCelular).negate().applyQuaternion(q).add(posicao);
    q.setFromRotationMatrix(m4.lookAt(olho,alvoTela,cimaMundo)).multiply(inclinacao);
    orientacaoPulso.copy(encaixe.celularNoPulso).invert().premultiply(q);
    if(pulsoVisual){
      pulsoVisual.parent.getWorldQuaternion(local).invert().multiply(orientacaoPulso);
      pulsoVisual.quaternion.slerp(local,T.MathUtils.smoothstep(t-pegouEm,0,.15));
    }
    motor.seguir(lado,posicao,orientacaoPulso,t,encaixe);
    const ajuste=apoiarNaBandeja();
    if(pulsoVisual) pulsoVisual.position.y+=ajuste;
  }
  function comandoNaTela(p){
    if(Math.abs(p.x)>.033)return;
    const fase=canvas.dataset.estado;
    if(mensagem || fase==="recado" || fase==="transcricao"){
      if(p.y>-.066 && p.y<-.045)return "ler-recado";
      if(fase!=="transcricao" && p.y>-.002 && p.y<.029)return "telefone";
    }
  }
  function tocar(ponto){
    if(!face || (estado!=="mao" && estado!=="leitura"))return;
    const comando=ponto && comandoNaTela(objeto.worldToLocal(toque.copy(ponto)));
    if(comando){acionar(comando);return true}
    return false;
  }
  function tocarComDedo(lado,ponta,pressionado){
    if(estado!=="mao" || lado===motor.dono)return false;
    objeto.updateWorldMatrix(true,false);objeto.worldToLocal(toque.copy(ponta));
    // Depois do contato, é preciso retirar o dedo antes de outro toque.
    if(pressionado)return Math.abs(toque.x)<.058 && Math.abs(toque.y)<.10 && Math.abs(toque.z)<.065;
    return face && !!comandoNaTela(toque) && toque.z>=.001 && toque.z<.023;
  }
  function inspecionar(){
    if(objeto.userData.habilitado===false)return;
    const retomar=canvas.dataset.estado==="transcricao" || canvas.dataset.estado==="recado";
    motor.examinar(agora(),retomar?0:Math.PI);
  }
  function atualizar(vista){
    const t=agora();
    motor.atualizar(t,camera,.23);
    if(estado==="voltando")apoiarNaBandeja();
    if(pulsoVisual && estado!=="mao"){
      const k=T.MathUtils.smoothstep(t-soltouEm,0,.14);
      if(k===1)pulsoVisual=null;
      else {
        pulsoVisual.quaternion.slerp(rotacaoSolta,1-k);
        pulsoVisual.position.lerp(posicaoSolta,1-k);
      }
    }
    const pausado=canvas.dataset.estado==="recado"&&!recado.ended&&recado.paused;
    const lendo=canvas.dataset.estado==="transcricao";
    const interrompido=(pausado || lendo) && estado==="mesa" && !jaOuvido && !leituraCompleta;
    if(interrompido&&!aguardandoNaMesa){lembrete=t+5;pulsos=0}
    aguardandoNaMesa=interrompido;
    if(estado==="mesa"){
      if((mensagem||interrompido) && !jaOuvido && !leituraCompleta && pulsos<3 && t>=lembrete){pulsos++;pulso=t;lembrete=t+(pulsos===1?8:16);vibrar()}
      const tempo=t-pulso;
      const pacote=tempo<.18?tempo:tempo-.32;
      const onda=tempo<.50 && pacote>=0 && pacote<.18?Math.sin(pacote/.18*Math.PI)*Math.sin(pacote*125):0;
      objeto.position.copy(mesa);objeto.position.x+=onda*.0025;
      objeto.quaternion.copy(repouso).multiply(q.setFromAxisAngle(frente.set(0,1,0),onda*.014));
    }
    vista.getWorldPosition(pos);ateOlhos.subVectors(pos,objeto.position).normalize();
    olho.copy(pos);temOlho=true;
    face=frente.set(0,0,1).applyQuaternion(objeto.quaternion).dot(ateOlhos)>.24;
    canvas.dataset.faceCelular=face?"frente":"verso";
    if(!recado.paused)audivel=true;
    if(audivel && recado.ended)jaOuvido=true;
    if(jaOuvido || leituraCompleta)trechosOuvidos=trechosDoRecado.length;
    else if(audivel && recado.currentTime>=trechosDoRecado[1].inicio)trechosOuvidos=1;
    const som=!recado.paused && !recado.ended;
    const visual=lendo?"transcricao":som?"tocando":pausado?"pausado":jaOuvido?(mensagem?"repetir":"ouvido"):leituraCompleta&&!mensagem?"lido":(mensagem||canvas.dataset.estado==="recado")?"mensagem":"apagado";
    const dur=Number.isFinite(recado.duration)?recado.duration:4;
    const progresso=som||pausado?Math.floor(recado.currentTime*6)/6/dur:0;
    const modo=estado==="mao" || estado==="leitura" ? estado : "";
    const chave=visual+progresso+dur+" "+trechosOuvidos+modo;
    if(chave!==ultimoDesenho){ultimoDesenho=chave;tela(visual,progresso,dur,lendo?trechosDoRecado.length:trechosOuvidos,modo)}
  }
  return {alvo,mostrar,pegar,mover,devolver,tocar,tocarComDedo,inspecionar,rodar:motor.girar,atualizar,
    recolher(){mostrar(false);objeto.userData.habilitado=false;devolver()},
    confirmarLeitura(){leituraCompleta=true},
    get dono(){return motor.dono},get estado(){return estado}};
}
