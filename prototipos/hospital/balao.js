import * as T from "../../demo/assets/three.module.min.js";

// O bico fica na origem do sprite. O resto do balão se estende para longe do rosto.
export function criarBalao(scene, juntoAoObjeto=false, primeiraPessoa=false) {
  const art = document.createElement("canvas");
  art.width = 960; art.height = 336;
  const c = art.getContext("2d");
  const map = new T.CanvasTexture(art);
  map.colorSpace = T.SRGBColorSpace;
  const obj = new T.Sprite(new T.SpriteMaterial({map, transparent:true, depthTest:false, depthWrite:false}));
  obj.renderOrder = 8;
  obj.name = primeiraPessoa ? "Legenda de Téo" : juntoAoObjeto ? "Legenda do recado" : "Fala da médica";
  scene.add(obj);
  obj.visible = false;
  const ponto = new T.Vector3(), olhos = new T.Vector3();
  const canto = new T.Vector3(), direita = new T.Vector3(), acima = new T.Vector3();
  const minimo = new T.Vector2(), maximo = new T.Vector2();
  const cantos=[[-.5,-.5],[-.5,.5],[.5,-.5],[.5,.5]];
  function inicioHorizontal(esquerda, escala, largura, afastamento){
    return ponto.x + escala*(esquerda ? -afastamento-928/960*largura : afastamento-32/960*largura);
  }
  function sobrepoe(x,largura){return x<maximo.x+.015 && x+largura>minimo.x-.015}
  let texto = "", lado;
  function desenhar() {
    c.clearRect(0,0,960,336);
    if(primeiraPessoa){
      c.lineWidth=5;c.strokeStyle="#ceae99";c.fillStyle="rgba(35,25,44,.94)";
      c.beginPath();c.roundRect(10,38,940,260,32);c.fill();c.stroke();
      c.font="700 38px system-ui";c.fillStyle="#ffc685";c.textBaseline="middle";c.fillText("TÉO",48,88);
      c.fillStyle="#fff1dd";c.font="600 52px system-ui";
      const linhas=[""];
      for(const palavra of texto.split(" ")){
        const i=linhas.length-1,l=linhas[i]?linhas[i]+" "+palavra:palavra;
        if(linhas[i] && c.measureText(l).width>858)linhas.push(palavra);else linhas[i]=l;
      }
      linhas.forEach((l,i)=>c.fillText(l,48,157+i*55));
      map.needsUpdate=true;obj.center.set(.5,.5);return;
    }
    c.lineWidth=7; c.strokeStyle="#392538"; c.fillStyle="#fff0d3";
    const tip = lado ? 928 : 32, base = lado ? 848 : 112;
    c.beginPath(); c.moveTo(base-25,235); c.lineTo(tip,323); c.lineTo(base+25,235);
    c.fill(); c.stroke();
    c.beginPath(); c.roundRect(10,14,940,240,38); c.fill(); c.stroke();
    c.fillStyle="#452e42"; c.textBaseline="middle";
    let corpo=70, linhas;
    do {
      c.font=`650 ${corpo}px system-ui`;
      linhas=[""];
      for(const palavra of texto.split(" ")){
        const i=linhas.length-1, tentativa=linhas[i] ? linhas[i]+" "+palavra : palavra;
        if(linhas[i] && c.measureText(tentativa).width>850)linhas.push(palavra);
        else linhas[i]=tentativa;
      }
      if(linhas.length*(corpo+3)<=219 || corpo<=44)break;
      corpo-=2;
    } while(true);
    linhas.forEach((l,i)=>c.fillText(l,55,134+(i-(linhas.length-1)/2)*(corpo+3)));
    map.needsUpdate=true;
    obj.center.set(tip/960,1-323/336);
  }
  return {
    falar(t){texto=t;obj.visible=!!t;if(t)desenhar()},
    acompanhar(boca, camera, xr, painel, instrucaoCentral=false) {
      if(!obj.visible)return;
      if(primeiraPessoa){
        camera.getWorldPosition(obj.position);
        camera.getWorldDirection(ponto);acima.setFromMatrixColumn(camera.matrixWorld,1);
        const meiaAltura=1/camera.projectionMatrix.elements[5];
        const meiaLargura=1/camera.projectionMatrix.elements[0];
        const largura=Math.min(.68,meiaLargura*1.55);
        obj.position.addScaledVector(ponto,1).addScaledVector(acima,-Math.min(.34,meiaAltura*.63));
        obj.scale.set(largura,largura*336/960,1);return;
      }
      ponto.copy(boca).project(camera);
      let esquerda=lado ?? ponto.x>=0;
      const distancia=camera.getWorldPosition(olhos).distanceTo(boca);
      const largura=xr ? Math.min(1.05,Math.max(.18,distancia*.54)) : Math.min(.96,Math.max(.31,distancia*.98*camera.aspect*.47));
      obj.scale.set(largura,largura*336/960,1);
      obj.position.copy(boca);
      direita.setFromMatrixColumn(camera.matrixWorld,0);
      acima.setFromMatrixColumn(camera.matrixWorld,1);
      const afastamento=juntoAoObjeto ? 0 : .095;
      if(!juntoAoObjeto)obj.position.addScaledVector(acima,.025);
      ponto.copy(obj.position).project(camera);
      canto.copy(obj.position).add(direita).project(camera);
      const porMetroX=canto.x-ponto.x;
      canto.copy(obj.position).add(acima).project(camera);
      const porMetroY=canto.y-ponto.y;
      const w=largura*porMetroX;
      if(ponto.z>-1 && ponto.z<1 && porMetroX>0 && porMetroY>0){
        const margem=.94;
        const inicio=inicioHorizontal(esquerda,porMetroX,largura,afastamento);
        const outro=inicioHorizontal(!esquerda,porMetroX,largura,afastamento);
        if((inicio < -margem || inicio+w > margem) && outro >= -margem && outro+w <= margem)esquerda=!esquerda;
      }
      if(!juntoAoObjeto){
        // Enquanto explica a bancada, deixar a superfície do monitor à vista.
        if(painel && ponto.z>-1 && ponto.z<1){
          minimo.set(Infinity,Infinity);maximo.set(-Infinity,-Infinity);
          const {width,height,depth}=painel.geometry.parameters;
          for(const [x,y] of cantos){
            canto.set(x*width*(instrucaoCentral?.58:1),y*height*(instrucaoCentral?.42:1),depth/2).applyMatrix4(painel.matrixWorld).project(camera);
            minimo.min(canto);maximo.max(canto);
          }
          if(porMetroX>0 && porMetroY>0 && maximo.x>-1 && minimo.x<1){
            const outro=inicioHorizontal(!esquerda,porMetroX,largura,afastamento);
            if(sobrepoe(inicioHorizontal(esquerda,porMetroX,largura,afastamento),w) && !sobrepoe(outro,w) && outro>-.94 && outro+w<.94)esquerda=!esquerda;
            if(sobrepoe(inicioHorizontal(esquerda,porMetroX,largura,afastamento),w) && ponto.y<maximo.y && ponto.y+obj.scale.y*porMetroY>minimo.y){
              const folgaNoTopo=(.92-ponto.y)/porMetroY-obj.scale.y;
              const altura=Math.max(0,Math.min(.17,folgaNoTopo,(maximo.y-ponto.y)/porMetroY));
              obj.position.addScaledVector(acima,altura);
            }
          }
        }
        obj.position.addScaledVector(direita,esquerda?-.095:.095);
      }
      if(lado!==esquerda){lado=esquerda;desenhar()}
    }
  };
}
