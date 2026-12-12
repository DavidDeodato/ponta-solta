import * as T from '../../demo/assets/three.module.min.js';
import {grupo,por,suave} from './formas.js';
import {criarCozinha} from './cozinha.js';
import {criarMesa} from './mesa.js';

// A mesa e o apartamento são uma lembrança de Téo.
// A bancada da campanha cuida do quarto e do relato no presente.
export function criarJantar(pai) {
  const raiz=grupo(pai,'A promessa das oito');
  raiz.visible=false;
  const luz=por(raiz,new T.PointLight(0xffc781,1.3,3.9,2),-.21,.59,-1.13);
  por(raiz,new T.HemisphereLight(0xffd1b4,0x57435b,.82));
  por(raiz,new T.DirectionalLight(0x8dbbfa,.96),1,2,-3);
  const mesa=criarMesa(raiz);
  const cozinha=criarCozinha(raiz);
  function entrar(cabeca,dir) {
    raiz.visible=true;
    raiz.position.copy(cabeca);
    raiz.rotation.y=Math.atan2(-dir.x,-dir.z);
  }
  function atualizar(t) {
    luz.intensity=1.94*suave(t,0,1.15);
    luz.position.x=-.21+.42*suave(t,4.83,7.23);
    cozinha.atualizar(t);
    mesa(t);
  }
  return {entrar,atualizar};
}
