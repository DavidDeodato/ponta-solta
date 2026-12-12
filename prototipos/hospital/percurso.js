import { agora as instante } from "./relogio.js";
import { criarGiroXR, criarPasso } from "../giro-xr.js";
import * as T from "../../demo/assets/three.module.min.js";

export const saidaDoLeito = new T.Vector3(-1.17, 0, .78);
const zonas = [
  [-3.15,3.15,-3.01,3.07],
  [-2.58,-1.86,-3.56,-2.94],
  [-3.99,-1.07,-5.42,-3.50],
  [-4.39,-3.91,-5.09,-4.05],
  [-7.99,-4.31,-6.04,-2.93],
];
const obstaculos = [
  [-.69,.69,-.71,1.69],
  [-.99,-.39,.36,1.22],
  [-2.70,-2.06,-.17,.50],
  [-1.25,-.70,-.77,-.29],
  [.64,1.04,-.54,.04], // suporte móvel à direita do leito
  [-8,-6.74,-5.88,-5.03],
  [-6.79,-5.805,-6.04,-5.708], // gaveteiro do microscópio
  [-7.35,-6.46,-3.98,-2.93],
];
function dentro(x,z,[x0,x1,z0,z1]){return x>=x0 && x<=x1 && z>=z0 && z<=z1}
export function pisoLivre(x,z){
  return zonas.some(regiao=>dentro(x,z,regiao)) && !obstaculos.some(regiao=>dentro(x,z,regiao));
}
const diagonal=Math.SQRT1_2;
const saidas=[[1,0],[-1,0],[0,1],[0,-1],[diagonal,diagonal],[-diagonal,diagonal],
  [diagonal,-diagonal],[-diagonal,-diagonal]];
export function criarPercurso(scene,rig,camera,canvas,porta){
  const vista = new T.Vector3(), olhar = new T.Quaternion();
  const giro = criarGiroXR(rig);
  const passo = criarPasso(1.22);
  let controles = new WeakMap();
  // Uma falha de pose não é soltura. Só contar a partir da primeira amostra
  // sem pose, para um quadro lento com duas amostras válidas não perder a pega.
  function rastrearMao(mao,fonte,transform,tempo){
    let controle=controles.get(mao);
    if(!controle){
      // A primeira fonte, assim como uma reconexão, precisa de uma borda
      // nova de grip para pegar. Um botão já pressionado não é essa borda.
      controle={fonte:null,perda:null};
      controles.set(mao,controle);
    }
    const trocou=controle.fonte!==fonte;
    controle.fonte=fonte;
    if(!fonte || trocou){
      controle.perda=null;
      return "cancelar";
    }
    if(!transform){
      controle.perda??=tempo;
      return tempo-controle.perda<=180?"pausa":"cancelar";
    }
    const grip=fonte.gamepad?.buttons[1];
    const apertado=!!(grip?.pressed || grip?.value>(mao.aperto ? .25 : .52));
    const perdeu=controle.perda!==null &&
      (tempo-controle.perda>180 || Boolean(mao.aperto)!==apertado);
    controle.perda=null;
    return perdeu?"cancelar":"ok";
  }
  const mascara = new T.Mesh(new T.SphereGeometry(.55,12,8),new T.MeshBasicMaterial({
    color:0x100b19,side:T.BackSide,transparent:true,depthTest:false,depthWrite:false,toneMapped:false
  }));
  mascara.visible=false;mascara.renderOrder=120;scene.add(mascara);
  let ativo=false,corte=null,npc=null,retomadaPendente=false;
  function livre(x,z){
    return pisoLivre(x,z) && !porta.impede(x,z);
  }
  // Só há sobreposição depois de um movimento físico ou da animação da
  // folha. Procure o primeiro piso acessível considerando parede e folha
  // juntas. A câmera continua imóvel até o jogador comandar o recuo.
  function direcaoDeSaida(x,z){
    for(let raio=.02;raio<=1;raio+=.02){
      for(const sentido of saidas){
        if(livre(x+sentido[0]*raio,z+sentido[1]*raio))return sentido;
      }
    }
    // Longe da planta, por deslocamento físico, permita voltar à região
    // mais próxima sem limitar a pessoa à origem do espaço de rastreio.
    let menor=Infinity,saida;
    for(const [x0,x1,z0,z1] of zonas){
      const dx=T.MathUtils.clamp(x,x0,x1)-x,dz=T.MathUtils.clamp(z,z0,z1)-z;
      const d=dx*dx+dz*dz;
      if(d<menor){menor=d;saida=[dx,dz]}
    }
    return saida;
  }
  let recuo=null;
  function passagem(x,z){
    if(!livre(x,z)){
      if(!recuo || (x-vista.x)*recuo[0]+(z-vista.z)*recuo[1]<=0)return false;
    }else{
      recuo=null;
    }
    return !npc || Math.hypot(x-npc.x,z-npc.z)>.47 ||
      Math.hypot(x-npc.x,z-npc.z)>Math.hypot(vista.x-npc.x,vista.z-npc.z);
  }
  function apagar(){
    passo.limpar();
    giro.reset();
    // O visor pode voltar com as mesmas fontes e o botão já pressionado.
    // A primeira leitura sincroniza o grip sem gerar uma nova pegada.
    controles = new WeakMap();
  }
  function orientarXR(frame,pose,permitido){
    giro.atualizar(frame,pose,ativo && !corte && permitido);
  }
  window.addEventListener("blur",giro.reset);
  function moverPara(x,z){
    rig.position.x+=x-vista.x;rig.position.z+=z-vista.z;
    vista.x=x;vista.z=z;
  }
  function iniciarCorte(ponto,levantar){
    if(corte)return;
    corte={ponto:ponto.clone(),levantar,tempo:instante(),feito:false};
  }
  function atualizaCorte(observador,pose,time){
    if(!corte)return false;
    const t=(time-corte.tempo)/1000;
    if(t>=.13&&!corte.feito){
      moverPara(corte.ponto.x,corte.ponto.z);
      if(corte.levantar){
        if(pose)rig.position.y=Math.max(1.48,pose.position.y)-pose.position.y;
        else camera.position.y=1.62;
        ativo=true;
      }
      corte.feito=true;
    }
    mascara.position.copy(vista);mascara.position.y=pose?pose.position.y+rig.position.y:camera.position.y;
    mascara.material.opacity=t<.13?T.MathUtils.clamp(t/.13,0,1):1-T.MathUtils.smoothstep(t,.18,.41);
    mascara.visible=t<.41;
    if(t>=.41)corte=null;
    return true;
  }
  function atualizar(observador,frame,pose,time,dt,personagem){
    npc=personagem;
    observador.getWorldPosition(vista);
    if(retomadaPendente){
      if(frame&&!pose)return;
      moverPara(-7.55,-4.60);
      if(pose)rig.position.y=Math.max(1.48,pose.position.y)-pose.position.y;
      else {
        camera.position.y=1.62-rig.position.y;
        rig.updateMatrixWorld(true);
        camera.lookAt(-7.42,1.18,-5.32);
      }
      retomadaPendente=false;ativo=true;
    }
    if(atualizaCorte(observador,pose,time)||!ativo)return;
    observador.getWorldQuaternion(olhar);
    const delta=passo.ler(frame?.session,olhar,dt);
    if(delta){
      recuo=livre(vista.x,vista.z)?null:direcaoDeSaida(vista.x,vista.z);
      const n=Math.ceil(delta.length()/.025);
      const dx=delta.x/n, dz=delta.z/n;
      for(let i=0;i<n;i++){
        if(dx && passagem(vista.x+dx,vista.z))moverPara(vista.x+dx,vista.z);
        if(dz && passagem(vista.x,vista.z+dz))moverPara(vista.x,vista.z+dz);
      }
    }
    const posicao=vista.x.toFixed(2)+","+vista.z.toFixed(2);
    if(canvas.dataset.posicaoHospital!==posicao)canvas.dataset.posicaoHospital=posicao;
  }
  return {
    atualizar,
    orientarXR,
    rastrearMao,
    retomarLaboratorio(){apagar();corte=null;mascara.visible=false;retomadaPendente=true},
    limparTeclas:apagar,
    levantar(){if(!ativo)iniciarCorte(saidaDoLeito,true)},
    get andando(){return ativo},
    encerrar(){passo.encerrar();window.removeEventListener("blur",giro.reset)}
  };
}
