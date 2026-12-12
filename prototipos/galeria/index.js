import * as THREE from "../../demo/assets/three.module.min.js";
import { criarAmbiente } from "./ambiente.js";
import { criarEnigma } from "./enigma.js";
import { criarArmario } from "./armario.js";

// Retângulos em planta já incluem a folga do corpo. O corredor à direita
// do disco permanece livre até o puxador. A porta gira para a direita.
const limites=[
  [-4,-.075,-2.29,.23],       // balcão da Cida
  [-.32,.28,-.66,.23],        // retorno
  [-.73,.73,-.17,.79],        // suporte do sincronizador
  [.205,2.49,-2.30,-1.035],   // guarda-volumes
  [1.405,1.965,-1.04,-.635],  // espaço de giro da porta 12
  [-4,-.27,-4,-1.86],         // divisória do quiosque
  [.16,1.515,-4,-2.825],      // degraus de serviço
  [2.79,4,-2.46,-1.41],       // vaso junto à janela
  [2.94,4,-1.43,.81],         // banco de espera
  [-4,-2.87,1.71,3], [2.87,4,1.71,3]
];

function mover(x,z,dx,dz,destino) {
  if(!Number.isFinite(dx+dz)) { destino.x=x; destino.z=z; return; }
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.07));
  for(let i=0;i<n;i++) {
    // A inclinação física pode levar os olhos para dentro da margem. Deixar
    // o jogador recuar com o analógico sem empurrá-lo no outro eixo.
    let a=THREE.MathUtils.clamp(x+dx/n,Math.min(x,-3.05),Math.max(x,2.95));
    let b=THREE.MathUtils.clamp(z+dz/n,Math.min(z,-3.4),Math.max(z,2.35));
    for(const [esq,dir,fundo,frente] of limites) {
      if(z<=fundo||z>=frente) continue;
      if(x<=esq&&a>esq) a=esq;
      if(x>=dir&&a<dir) a=dir;
    }
    // Raio de 52,4 cm da folha mais 14,6 cm de folga para os olhos.
    // Uma mira sentada fica abaixo do topo da porta durante todo o giro.
    if(x<1.405&&z>=-1.035&&z<-.68) {
      const margem=1.611-Math.sqrt(.67**2-(z+1.35)**2);
      a=Math.min(a,Math.max(x,margem));
    }
    for(const [esq,dir,fundo,frente] of limites) {
      if(a<=esq||a>=dir) continue;
      if(z<=fundo&&b>fundo) b=fundo;
      if(z>=frente&&b<frente) b=frente;
    }
    if(a>.941&&a<=1.405&&z>=-1.035) {
      const margem=-1.35+Math.sqrt(.67**2-(a-1.611)**2);
      b=Math.max(b,Math.min(z,margem));
    }
    x=a; z=b;
  }
  destino.x=x; destino.z=z;
}

export function criarGaleria({scene,camera,renderer,rig,canvas,aoConcluir}) {
  const ambiente=criarAmbiente(scene);
  const armario=criarArmario({scene,camera,renderer,canvas,aoConcluir},ambiente);
  const enigma=criarEnigma({scene,camera,renderer,rig,canvas,aoResolver:armario.resolver});
  let tempo=0, abertura=0, encerrada=false, via=null;
  const fita=enigma.memoria;
  const evidencias=[];
  const memoria={
    estado() {
      const estado=fita.estado();
      estado.notas.push(...evidencias);
      return estado;
    },
    buscar(segundos) {
      if (encerrada) return;
      fita.buscar(segundos);
      // A fita controla só o mecanismo. Chuva e porta mantêm seus relógios.
      ambiente.atualizar(tempo,enigma.golpe,abertura);
    },
    reproduzir:fita.reproduzir,
    examinar(ray) {
      if (encerrada || !ray?.ray) return "";
      const leitura=fita.examinar(ray);
      if (leitura) return leitura;
      const {prensa,porta12,envelope}=ambiente;
      if (ray.intersectObject(prensa,true).length) return "A prensa bate uma vez e depois duas seguidas.";
      if (envelope.visible && ray.intersectObject(envelope,true).length) return "O lacre identifica a manutenção da estação.";
      if (ray.intersectObject(porta12,true).length) {
        if (armario.fase==="enigma") return "O número 12 também está no verso do recibo.";
        if (armario.fase==="destravado") return "O trinco cedeu. Abra o armário pelo puxador.";
        return "O armário 12 fica junto à passagem de serviço.";
      }
      return "";
    }
  };
  function atualizar(dt,cabeca,direcao,maos=[]) {
    if(encerrada) return;
    tempo+=dt;
    const {golpe}=enigma.atualizar(dt,cabeca,direcao,maos);
    const consulta=!!canvas?.dataset?.ferramenta;
    abertura=armario.atualizar(dt,cabeca,direcao,consulta ? [] : maos);
    // A via fica em primeiro plano. Guardá-la enquanto o jogador lê o livro
    // ou usa a lente, sem repetir a coleta ao voltar.
    if (armario.fase==="leitura") {
      via??=scene.getObjectByName("Via retirada do envelope");
      if (via) via.visible=!consulta;
    }
    if (armario.fase==="envelope" && !evidencias.length) evidencias.push("O envelope estava no armário 12.");
    if (canvas?.dataset?.viaPronta==="sim" && evidencias.length===1) {
      evidencias.push("Mauro liberou o portão antes do conserto.");
    }
    if(!encerrada) ambiente.atualizar(tempo,golpe,abertura);
  }
  function clicar(raio) {
    if(encerrada || canvas?.dataset?.ferramenta) return false;
    if(armario.fase==="enigma"&&enigma.clicar(raio)) return true;
    return armario.clicar(raio);
  }
  function ativarAudio() {
    if(encerrada) return;
    enigma.ativarAudio();
    armario.ativarAudio();
  }
  function encerrar() {
    if(encerrada) return;
    encerrada=true;
    enigma.encerrar();
    armario.encerrar();
    // campanha.js descarta os demais materiais e geometrias da cena após remover o rig.
  }
  return {atualizar,clicar,ativarAudio,encerrar,mover,memoria};
}
