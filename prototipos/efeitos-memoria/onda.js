import * as T from "../../demo/assets/three.module.min.js";

// A frente existe em coordenadas do café, inclusive no estéreo. Os mesmos
// uniforms atravessam todas as superfícies sem renderizar uma segunda cena.
const ANTECIPACAO = .64, EXPANSAO = 4.25, REPOUSO = .48;
const DURACAO = ANTECIPACAO + EXPANSAO + REPOUSO;
const trechoFragmento = `
  #include <fog_fragment>
  if (pontaRaio > -1.) {
    vec3 deltaPonta = pontaMundo - pontaOrigem;
    float frentePonta = length(deltaPonta) - pontaRaio;
    float fixadoPonta = 1. - smoothstep(-.39, -.025, frentePonta);
    vec3 corPonta = gl_FragColor.rgb;
    float luzPonta = dot(corPonta, vec3(.2126, .7152, .0722));
    gl_FragColor.rgb = mix(corPonta, vec3(luzPonta * .88 + .019), fixadoPonta);
    if (abs(frentePonta) < .47) {
      // Filete dourado, uma borda fria mais fina e a sombra curta deixada na trilha.
      float nervura = .018 * sin(deltaPonta.y * 15. + deltaPonta.x * 2.7 + deltaPonta.z * 1.4);
      float filete = 1. - smoothstep(.012,.072,abs(frentePonta + nervura));
      float eco = 1. - smoothstep(.008,.031,abs(frentePonta + .19 + nervura));
      float sulco = 1. - smoothstep(.028,.21,abs(frentePonta + .11));
      gl_FragColor.rgb *= 1. - .26 * sulco;
      gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1., .86, .57), .86 * filete);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.74, .91, .88), .52 * eco);
    }
  }
`;

function criarLinhas() {
  // Meridianos interrompidos e arcos paralelos desenham o volume no ar.
  // Um único lote de linhas, com oclusão de profundidade pelo mobiliário.
  const xyz = [], cores = [];
  function ponto(az, el, brilho) {
    const h = Math.cos(el);
    xyz.push(h * Math.cos(az), Math.sin(el), h * Math.sin(az));
    cores.push(.94 * brilho, .78 * brilho, .49 * brilho);
  }
  for (let faixa = 0; faixa < 6; faixa++) {
    const el = [.012, .058, .16, .31, .51, .76][faixa];
    for (let i = 0; i < 144; i++) {
      const fase = i * Math.PI / 72;
      const brilho = .53 + .44 * Math.sin(3 * fase + faixa * 1.3);
      if (faixa && brilho < .54) continue;
      ponto(fase, el, brilho);
      ponto(fase + Math.PI / 72, el, brilho);
    }
  }
  for (let i = 0; i < 29; i++) {
    const az = i * Math.PI * 2 / 29;
    for (let j = 0; j < 14; j++) {
      if ((i + j) % 5 > 1) continue;
      const el = j * .063;
      ponto(az + el * .11, el, .56);
      ponto(az + (el + .043) * .11, el + .043, .56);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(cores, 3));
  const linhas = new T.LineSegments(geo, new T.LineBasicMaterial({
    vertexColors: true, transparent: true, opacity: .54, depthWrite: false,
    toneMapped: false,
  }));
  linhas.name = "Frente de reconstrução";
  linhas.userData.imuneOnda = true;
  linhas.raycast = () => {};
  linhas.visible = false;
  return linhas;
}

export function criarOnda({scene, rig, temporaria=false}) {
  const dissolver=temporaria && globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const origem = {value: new T.Vector3()}, raio = {value: -2};
  const linhas = criarLinhas();
  scene.add(linhas);
  const pos = new T.Vector3(), preparados = new WeakMap(), imunes = new WeakMap();
  // Uma fase pode encerrar e abrir novamente na mesma sessão. Devolver os
  // materiais compartilhados antes de o motor liberar a cena anterior.
  const devolver = temporaria ? [] : null;
  let tempo = 0, ativa = false, terminou = false;
  const fundoOriginal = scene.background?.isColor ? scene.background.clone() : null;
  const nevoaOriginal = scene.fog?.color.clone();
  const cinza = new T.Color();

  function proteger(obj) {
    for (let p = obj; p; p = p.parent) {
      if (p === rig || p.userData.imuneOnda) return true;
    }
    return false;
  }
  function preparar(mat) {
    if (preparados.has(mat) || mat.isShaderMaterial) return;
    const anterior = mat.onBeforeCompile, chave = mat.customProgramCacheKey();
    preparados.set(mat, {anterior, chave});
    mat.onBeforeCompile = function(shader, renderer) {
      anterior.call(this, shader, renderer);
      shader.uniforms.pontaRaio = raio;
      if(dissolver){
        shader.fragmentShader="uniform float pontaRaio;\n"+shader.fragmentShader.replace("#include <fog_fragment>",
          `#include <fog_fragment>
          float pontaLuz=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722))*.88+.019;
          gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(pontaLuz),clamp(pontaRaio,0.,1.));`);
        return;
      }
      shader.uniforms.pontaOrigem = origem;
      const entrada = "#include <fog_vertex>";
      const mundo = mat.isSpriteMaterial ? "modelMatrix[3].xyz" : `(modelMatrix * pontaLocal).xyz`;
      const local = mat.isSpriteMaterial ? "" : `
        vec4 pontaLocal = vec4(transformed, 1.);
        #ifdef USE_BATCHING
          pontaLocal = batchingMatrix * pontaLocal;
        #endif
        #ifdef USE_INSTANCING
          pontaLocal = instanceMatrix * pontaLocal;
        #endif
      `;
      shader.vertexShader = "varying vec3 pontaMundo;\n" + shader.vertexShader.replace(entrada,
        entrada + "\n" + local + "\n pontaMundo = " + mundo + ";\n");
      shader.fragmentShader = "varying vec3 pontaMundo; uniform vec3 pontaOrigem; uniform float pontaRaio;\n" +
        shader.fragmentShader.replace("#include <fog_fragment>", trechoFragmento);
    };
    const chaveAnterior=mat.customProgramCacheKey, compilador=mat.onBeforeCompile;
    mat.customProgramCacheKey = () => chave + (dissolver?"/ponta-onda-suave":"/ponta-onda-1");
    devolver?.push(()=>{
      if(mat.onBeforeCompile!==compilador)return;
      mat.onBeforeCompile=anterior;
      mat.customProgramCacheKey=chaveAnterior;
      mat.needsUpdate=true;
    });
    mat.needsUpdate = true;
  }
  function prepararCena() {
    const protegidos = [];
    scene.traverse(obj => {
      if (!obj.material) return;
      if (proteger(obj)) protegidos.push(obj);
      else for (const mat of [].concat(obj.material)) preparar(mat);
    });
    for (const obj of protegidos) {
      function isolar(mat) {
        const gravado = preparados.get(mat);
        if (!gravado) return mat;
        if (!imunes.has(mat)) {
          const copia = mat.clone();
          copia.onBeforeCompile = gravado.anterior;
          copia.customProgramCacheKey = () => gravado.chave;
          imunes.set(mat, copia);
          devolver?.push(()=>copia.dispose());
        }
        return imunes.get(mat);
      }
      const anterior=obj.material;
      const separado=Array.isArray(anterior) ? anterior.map(isolar) : isolar(anterior);
      if(separado!==anterior){
        obj.material=separado;
        devolver?.push(()=>{if(obj.material===separado)obj.material=anterior});
      }
    }
  }
  // Na campanha, iniciar() é chamado em seguida no mesmo quadro.
  // O Café também usa a preparação antecipada durante a investigação.
  if(!temporaria)prepararCena();

  function dessaturarCeu(destino, original, fracao) {
    if (!original || !destino) return;
    const lum = original.r * .2126 + original.g * .7152 + original.b * .0722;
    destino.copy(original).lerp(cinza.setRGB(lum, lum, lum), fracao);
  }
  function iniciar(pes) {
    if (ativa || terminou) return false;
    prepararCena();
    origem.value.copy(pes);
    linhas.position.copy(pes);
    linhas.position.y += .009;
    linhas.visible = true;
    ativa = true;
    atualizar(0);
    return true;
  }
  function atualizar(dt) {
    if (!ativa) return;
    tempo = Math.min(DURACAO, tempo + Math.max(0, dt));
    const t = T.MathUtils.clamp((tempo - ANTECIPACAO) / EXPANSAO, 0, 1);
    const preludio = Math.min(1, tempo / ANTECIPACAO);
    // O primeiro arco comprime junto aos pés. A frente ganha terreno ao sair
    // das mesas e acelera depois da fachada até cobrir também o fundo da rua.
    const r = t === 0 ? .48 - .36 * preludio : .12 + 8.8*t + 4.4*t*t + 120*Math.pow(t,15);
    raio.value = t === 0 ? .12 * preludio : r;
    linhas.scale.setScalar(r);
    linhas.material.opacity = (.14 + .52 * preludio) * (1 - T.MathUtils.smoothstep(r, 8, 16));
    linhas.visible = !dissolver && r < 16;
    if(dissolver)raio.value=T.MathUtils.smoothstep(tempo,0,DURACAO-REPOUSO);
    const ceu = dissolver?raio.value:T.MathUtils.smoothstep(r, 6, 14);
    dessaturarCeu(scene.background, fundoOriginal, ceu);
    dessaturarCeu(scene.fog?.color, nevoaOriginal, ceu);
    if (tempo >= DURACAO) {
      raio.value = 100000;
      ativa = false;
      terminou = true;
      linhas.visible = false;
    }
  }
  function reiniciar() {
    tempo = 0;
    ativa = terminou = linhas.visible = false;
    raio.value = -2;
    dessaturarCeu(scene.background, fundoOriginal, 0);
    dessaturarCeu(scene.fog?.color, nevoaOriginal, 0);
  }
  function atingiu(obj) {
    if ((!ativa && !terminou) || !obj || proteger(obj)) return false;
    return terminou || obj.getWorldPosition(pos).distanceTo(origem.value) <= raio.value;
  }
  function encerrar(){
    if(!devolver)return;
    reiniciar();
    while(devolver.length)devolver.pop()();
    linhas.removeFromParent();
    linhas.geometry.dispose();
    linhas.material.dispose();
  }
  return {iniciar, atualizar, reiniciar, atingiu, encerrar, get terminou() { return terminou; }};
}
