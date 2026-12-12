import * as T from '../../demo/assets/three.module.min.js';
import { criarEntrada } from '../efeitos-memoria/entrada.js';
import { criarOnda } from '../efeitos-memoria/onda.js';

const etapas = {
  poscafe: ['O recibo', recibo],
  galeria: ['Ruído metálico', chave],
  corredor: ['Passos no corredor', vidro],
  escada: ['Mudança de luz', degraus],
  fim: ['O relato', voz],
};

const tinta = '#321e37', ouro = '#ffc36f', luz = '#fff1be', bronze = '#ad5b40';
const coral = '#ff9071', menta = '#9fe7d5', lilas = '#c2a4db';
const suave = T.MathUtils.smoothstep;

// Uma impressão estática. As bordas se perdem no cenário, sem criar uma
// placa que pareça interativa. O relevo de cada fragmento é uma malha à parte.
function legenda(titulo) {
  if (typeof OffscreenCanvas === 'undefined') return null;
  const papel = new OffscreenCanvas(1024, 288);
  const c = papel.getContext('2d');
  if (!c) return null;
  c.translate(512, 144);
  c.save();
  c.scale(1, .28);
  const fundo = c.createRadialGradient(0, 40, 0, 0, 0, 508);
  fundo.addColorStop(0, '#23152bca');
  fundo.addColorStop(.60, '#23152bb7');
  fundo.addColorStop(1, '#23152b00');
  c.fillStyle = fundo;
  c.fillRect(-512, -514, 1024, 1028);
  c.restore();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold 74px Georgia, serif';
  c.fillStyle = '#ffefd5';
  c.shadowBlur = 10;
  c.shadowColor = '#160f20';
  c.shadowOffsetY = 3;
  c.lineWidth = 3;
  c.strokeStyle = '#27192d90';
  c.strokeText(titulo, 0, 55, 785);
  c.fillText(titulo, 0, 55, 785);
  const textura = new T.CanvasTexture(papel);
  textura.colorSpace = T.SRGBColorSpace;
  const placa = new T.Mesh(new T.PlaneGeometry(1.40, .39375), new T.MeshBasicMaterial({
    map: textura, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false,
  }));
  placa.name = titulo;
  placa.renderOrder = 71;
  placa.raycast = ignorar;
  return placa;
}

function ignorar() {}

// Desenho em milímetros a partir do fio. Juntamos as pequenas faces em uma
// única geometria. Só cor e posição dos intervalos móveis mudam na animação.
function gravura(desenhar) {
  const xyz = [], rgba = [], indices = [], partes = [];
  const pigmento = new T.Color();
  function face(cor, z, pontos, alfa = 1) {
    pigmento.set(cor);
    const primeiro = xyz.length / 3;
    for (let i = 0; i < pontos.length; i += 2) {
      xyz.push(pontos[i], pontos[i + 1], z);
      rgba.push(pigmento.r, pigmento.g, pigmento.b, alfa);
      if (i >= 4) indices.push(primeiro, primeiro + i / 2 - 1, primeiro + i / 2);
    }
  }
  function traco(cor, z, x, y, a, b, espessura, alfa) {
    const razao = espessura / (2 * Math.hypot(b - y, a - x));
    const h = (b - y) * razao, v = (a - x) * razao;
    face(cor, z, [x - h, y + v, x + h, y - v, a + h, b - v, a - h, b + v], alfa);
  }
  function parte(inicio, duracao, dx, dy, pintar, final = Infinity) {
    const de = xyz.length / 3;
    pintar();
    partes.push({de, ate: xyz.length / 3, inicio, duracao, dx, dy, final, progresso: -1, alfa: -1});
  }
  const pena = {face, traco, parte};
  fio(pena);
  desenhar(pena);
  const geo = new T.BufferGeometry();
  const pos = new T.Float32BufferAttribute(xyz, 3).setUsage(T.DynamicDrawUsage);
  const cor = new T.Float32BufferAttribute(rgba, 4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', pos);
  geo.setAttribute('color', cor);
  geo.setIndex(indices);
  const relevo = new T.Mesh(geo, new T.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    fog: false, side: T.DoubleSide, forceSinglePass: true,
  }));
  relevo.name = 'Fio da lembrança';
  relevo.scale.setScalar(.001);
  relevo.position.y = .061;
  relevo.renderOrder = 72;
  relevo.raycast = ignorar;
  function formar(t) {
    for (const p of partes) {
      const f = suave(t, p.inicio, p.inicio + p.duracao);
      const a = f * (1 - suave(t, p.final, p.final + .27));
      if (p.progresso === f && p.alfa === a) continue;
      for (let i = p.de; i < p.ate; i++) {
        if (p.dx || p.dy) {
          pos.setX(i, xyz[i * 3] + (1 - f) * p.dx);
          pos.setY(i, xyz[i * 3 + 1] + (1 - f) * p.dy);
        }
        cor.setW(i, rgba[i * 4 + 3] * a);
      }
      if (p.dx || p.dy) pos.needsUpdate = true;
      cor.needsUpdate = true;
      p.progresso = f;
      p.alfa = a;
    }
  }
  return {relevo, formar};
}

// As pontas sobem formando o arco dourado que vinha do piso do café.
function fio({face, traco, parte}) {
  for (const s of [-1, 1]) {
    for (let i = 0; i < 16; i++) {
      const x = 102 + i * 27, y = -i * i * .077;
      const b = -(i + 1) * (i + 1) * .077;
      parte(.10 + i * .027, .35, 0, -7, () => {
        traco(tinta, 0, x * s, y, (x + 27) * s, b, 9, .58 - i * .034);
        traco(ouro, 1, x * s, y, (x + 27) * s, b, 4.2 - i * .11, .94 - i * .052);
      });
    }
    for (const x of [192, 328]) {
      const y = x === 192 ? -.9 : -5.4;
      parte(x / 630, .45, 0, -6, () => {
        face(tinta, 2, [(x - 16) * s, y, x * s, y + 11, (x + 16) * s, y, x * s, y - 11]);
        face(x < 300 ? luz : ouro, 3, [(x - 11) * s, y, x * s, y + 7, (x + 11) * s, y, x * s, y - 7]);
      });
    }
  }
}

function recibo({face, traco, parte}) {
  // Papel dobrado, tinta e picote do talão do café.
  traco(ouro, 2, -104, 0, 103, 0, 4);
  face(tinta, 3, [-61, 57, 29, 71, 54, 53, 70, -55, -43, -72]);
  face('#d8865a', 4, [-56, 53, 30, 65, 50, 49, 65, -51, -40, -67]);
  face('#ffe6ac', 5, [-54, 54, 29, 66, 49, 50, 62, -44, -40, -60]);
  face(luz, 6, [-54, 54, 29, 66, 49, 50, 54, 13, -47, -3]);
  face('#ebb877', 7, [29, 66, 49, 50, 31, 46]);
  traco(bronze, 8, -46, -3, 53, 13, 2, .55);
  for (let i = 0; i < 7; i++) {
    const x = -40 + 14.5 * i, y = -60 + i * 2.3;
    face('#ffe6ac', 6, [x, y + 1, x + 14.5, y + 3, x + 8, y - 6]);
  }
  for (let i = 0; i < 3; i++) {
    const x = -36 + i * 2, y = 38 - i * 13;
    parte(.26 + i * .19, .32, -6, 0, () => traco(tinta, 9, x, y, x + (i === 0 ? 39 : 61), y + (i === 0 ? 6 : 10), i === 0 ? 7 : 4));
  }
  parte(.83, .3, 0, 10, () => {
    face(bronze, 10, [1, -17, 42, -8, 48, -30, 7, -40]);
    traco(luz, 11, 13, -24, 34, -19, 4);
  });
}

function chave({face, traco, parte}) {
  // O intervalo longo e os dois golpes próximos têm o mesmo espaçamento
  // temporal da prensa. As fitas e a ordem das falas ainda são desconhecidas.
  traco(tinta, 2, -51, 0, 122, 0, 36);
  traco(ouro, 3, -51, 1, 118, 1, 25);
  traco(luz, 4, -51, 10, 118, 10, 5);
  traco(bronze, 5, -47, -4, 114, -4, 5);
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, b = a + Math.PI / 8;
    const ponto = (r, rad) => [-72 + Math.cos(rad) * r, Math.sin(rad) * r];
    face(tinta, 6, [...ponto(19, a), ...ponto(50, a), ...ponto(50, b), ...ponto(19, b)]);
    face(i < 8 ? luz : ouro, 7, [...ponto(24, a), ...ponto(45, a), ...ponto(45, b), ...ponto(24, b)]);
    face(i < 8 ? ouro : bronze, 8, [...ponto(24, a), ...ponto(30, a), ...ponto(30, b), ...ponto(24, b)]);
  }
  traco(tinta, 8, -13, -19, -13, 20, 17);
  traco(ouro, 9, -13, -16, -13, 18, 11);
  for (const [x, tempo, h] of [[5, .40, 27], [77, 1.20, 39], [100, 1.45, 32]]) {
    parte(tempo - .14, .14, 0, 23, () => {
      face(coral, 10, [x - 10, 43, x + 10, 43, x + 7, 20, x - 7, 20]);
      traco(luz, 11, x - 11, 20, x + 11, 20, 5);
    }, tempo + .015);
    parte(tempo - .02, .13, 0, 13, () => {
      face(tinta, 1, [x - 13, -11, x + 13, -11, x + 12, -h - 8, x - 11, -h - 8]);
      face(ouro, 2, [x - 9, -9, x + 9, -9, x + 8, -h - 4, x - 8, -h - 4]);
      traco(bronze, 3, x + 6, -12, x + 6, -h - 3, 4);
    });
  }
}

function vidro({face, traco, parte}) {
  // O mesmo risco luminoso volta invertido nos dois panos da vitrine.
  face(tinta, 0, [-92, 59, 92, 59, 92, -59, -92, -59]);
  for (const s of [-1, 1]) {
    face(s < 0 ? '#66668a' : '#37556d', 2, [s * 4, 50, s * 84, 50, s * 84, -50, s * 4, -50]);
    face(s < 0 ? '#9586a7' : '#5c91a2', 3, [s * 4, 50, s * 84, 50, s * 4, -28]);
    traco(menta, 4, s * 86, 55, s * 86, -54, 4);
    traco(ouro, 5, s * 104, 0, s * 5, -21, 5);
    parte(s < 0 ? .23 : .66, .64, s * 13, 0, () => {
      traco(luz, 6, s * 61, 35, s * 22, -27, 10, .86);
      traco(luz, 6, s * 67, 17, s * 36, -33, 4, .75);
    });
  }
  traco(menta, 7, -89, 55, 89, 55, 5);
  traco(lilas, 7, -99, -55, 99, -55, 8);
  traco(luz, 7, 0, -51, 0, 54, 4);
}

function degraus({face, traco, parte}) {
  for (let i = 0; i < 4; i++) {
    const x = -103 + 43 * i, y = -46 + 24 * i;
    face(tinta, 1, [x, y, x + 27, y + 16, x + 76, y + 16, x + 76, y - 12, x + 46, y - 29, x, y - 29]);
    face('#795064', 2, [x + 3, y - 2, x + 42, y - 2, x + 42, y - 24, x + 3, y - 24]);
    face('#4f3b59', 2, [x + 46, y, x + 72, y + 15, x + 72, y - 9, x + 46, y - 24]);
    face(lilas, 3, [x, y, x + 27, y + 15, x + 73, y + 15, x + 45, y], .54);
    parte(.22 + i * .25, .42, 0, -4, () => {
      face(ouro, 4, [x, y, x + 27, y + 15, x + 73, y + 15, x + 45, y]);
      traco(luz, 5, x, y, x + 45, y, 6);
    });
  }
  traco(ouro, 6, -87, -35, -87, -1, 5);
  traco(ouro, 6, 42, 37, 42, 71, 5);
  traco(tinta, 7, -89, -2, 45, 73, 11);
  traco(luz, 8, -89, -2, 45, 73, 5);
}

function voz({traco, parte}) {
  const alturas = [6, 10, 19, 34, 25, 15, 21, 41, 63, 46, 24, 33, 22, 8, 13, 36, 49, 29, 13, 18, 11, 6];
  alturas.forEach((h, i) => {
    const x = (i - 10.5) * 12;
    parte(.13 + i * .051, .34, 0, 0, () => {
      traco(tinta, 3, x, -h - 4, x, h + 4, 11);
      traco(i < 9 ? ouro : coral, 4, x, -h, x, h, 7);
      traco(luz, 5, x, h * .3, x, h, 7);
    });
  });
}

function ancorar(grupo, etapa, camera, cabeca, direcao) {
  // Separar a inscrição da área de ação. O visor da bancada ocupa o
  // centro e o armário do corredor ocupa a esquerda. Nos dois casos
  // reservamos espaço para a mão e para as instruções da própria cena.
  const abertura = camera ? camera.aspect * Math.tan(camera.fov * Math.PI / 360) : 1;
  let lateral = 0, elevacao = .248, escala = .87;
  if (etapa === 'poscafe' || etapa === 'fim') {
    // Antes do primeiro desenho em XR a câmera ainda pode informar o
    // campo da janela de espelhamento. Também cabe ao lado em 1080 × 740.
    const aoLado = abertura >= .85;
    lateral = aoLado ? Math.min(.775, abertura * .97 - .12) : 0;
    elevacao = aoLado ? .255 : .47;
    escala = aoLado ? .69 : .55;
  } else if (etapa === 'corredor') {
    lateral = Math.min(.27, Math.max(0, abertura * .94 - .33));
    elevacao = .34;
  } else if (etapa === 'escada') {
    elevacao = .376;
  }
  const yaw = Math.atan2(-direcao.x, -direcao.z);
  const inclinacao = T.MathUtils.clamp(Math.asin(T.MathUtils.clamp(direcao.y, -1, 1)), -.27, .20);
  // A inscrição do café está na altura dos olhos. Olhar para a mão ao
  // entrar em XR não deve colar o título do fragmento nessa mesma linha.
  const pitch = etapa==='poscafe' || etapa==='fim' ? elevacao+inclinacao
    : T.MathUtils.clamp(elevacao+inclinacao,.185,.43);
  grupo.scale.setScalar(Math.min(escala, abertura * 2.35));
  grupo.rotation.set(pitch, yaw, 0, 'YXZ');
  grupo.position.set(lateral * 1.55, 0, -1.55).applyQuaternion(grupo.quaternion).add(cabeca);
}

function criarLetreiro({scene, etapa}) {
  const [titulo, simbolo] = etapas[etapa];
  const reduzido = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const duracao = reduzido ? 1.82 : 2.28;
  const origem = new T.Vector3();
  let grupo = new T.Group(), placa = legenda(titulo), motivo = gravura(simbolo);
  grupo.name = 'Passagem · ' + titulo;
  grupo.userData.imuneOnda = true;
  grupo.visible = false;
  if (placa) grupo.add(placa);
  grupo.add(motivo.relevo);
  scene.add(grupo);

  let tempo = 0, ancorada = false;
  function encerrar() {
    if (!grupo) return;
    grupo.removeFromParent();
    for (const p of grupo.children) {
      p.material.map?.dispose();
      p.material.dispose();
      p.geometry.dispose();
    }
    grupo.clear();
    grupo = placa = motivo = null;
  }

  function atualizar(dt, cabeca, direcao) {
    if (!grupo) return;
    tempo += Math.max(0, dt);
    if (tempo >= duracao) return encerrar();
    if (!ancorada) {
      if (!cabeca || !direcao || direcao.lengthSq() < .001) return;
      // Só a primeira pose define a orientação. O fio fica no mundo mesmo
      // com giro, mudança de altura ou deslocamento físico depois da entrada.
      ancorar(grupo, etapa, scene.getObjectByProperty('isPerspectiveCamera', true), cabeca, direcao);
      origem.copy(cabeca);
      ancorada = grupo.visible = true;
      if (reduzido) motivo.formar(1.82);
    }
    if (!reduzido) motivo.formar(tempo);
    // O texto não é recortado pelos objetos. Ao sair da posição inicial
    // com o corpo, a impressão desaparece antes de atravessar uma peça.
    const distancia = cabeca ? cabeca.distanceTo(origem) : 0;
    const alfa = suave(tempo, 0, .32) * (1 - suave(tempo, duracao - .50, duracao))
      * (1 - suave(distancia, .11, .42));
    if (placa) placa.material.opacity = alfa;
    motivo.relevo.material.opacity = alfa;
  }

  return {atualizar, encerrar, get ativa() { return !!grupo; }};
}

// A bancada e o epílogo conservam só o fio do fragmento. Nas memórias,
// as duas frentes são as mesmas do café, sem seu painel de retorno.
export function criarPassagem({scene, etapa, rig, camera}) {
  const memoria = etapa==='galeria' || etapa==='corredor' || etapa==='escada';
  const letreiro = criarLetreiro({scene,etapa});
  const pes = new T.Vector3();
  let entrada, onda, aoFim;
  let estado = memoria ? 'aguardando' : 'livre';
  const recriando = () => estado==='aguardando' || estado==='recriando';
  // Somente as instruções da fase pausada. A porta, a prensa e os itens
  // físicos devem nascer junto com a arquitetura.
  const rotulos = etapa==='corredor' ? ['Memória 03 · voz de Téo']
    : etapa==='escada' ? ['Minuteria','Legenda da memória'] : [];
  const retirados = [];
  function ocultarInstrucoes() {
    for(const nome of rotulos) {
      const obj=scene.getObjectByName(nome);
      if(obj?.visible){obj.visible=false;retirados.push(obj)}
    }
  }
  function restaurarInstrucoes(){
    for(const obj of retirados)obj.visible=true;
    retirados.length=0;
  }
  function liberarEntrada() {
    entrada?.encerrar();
    entrada=null;
    restaurarInstrucoes();
  }
  function atualizar(dt,cabeca,direcao) {
    if(estado==='encerrada' || estado==='concluida')return;
    const passo=Number.isFinite(dt) && dt>0 ? dt : 0;
    if(estado==='fechando'){
      onda.atualizar(passo);
      if(onda.terminou){
        estado='concluida';
        const concluir=aoFim;
        aoFim=null;
        concluir();
      }
      return;
    }
    if(cabeca)pes.set(cabeca.x,0,cabeca.z);
    if(estado==='aguardando'){
      if(!cabeca || !direcao || direcao.lengthSq()<.001)return;
      camera ??= scene.getObjectByProperty('isPerspectiveCamera',true);
      rig ??= camera?.parent!==scene ? camera?.parent : null;
      ocultarInstrucoes();
      entrada=criarEntrada({scene,campanha:true,
        ignorar:obj=>obj===rig || obj===camera || obj.userData.imuneOnda});
      entrada.iniciar(pes,direcao,cabeca.y);
      estado='recriando';
    }
    letreiro.atualizar(passo,cabeca,direcao);
    if(entrada){
      entrada.atualizar(passo);
      if(etapa==='corredor' && !letreiro.ativa)restaurarInstrucoes();
      if(!entrada.ativo){liberarEntrada();estado='livre'}
    }
  }
  function fechar(concluir){
    if(!memoria || estado==='encerrada')return false;
    if(estado==='fechando' || estado==='concluida')return true;
    if(typeof concluir!=='function')return false;
    if(estado==='aguardando' && camera){camera.getWorldPosition(pes);pes.y=0}
    liberarEntrada();
    letreiro.encerrar();
    ocultarInstrucoes();
    estado='fechando';
    aoFim=concluir;
    onda=criarOnda({scene,rig,temporaria:true});
    onda.iniciar(pes);
    return true;
  }
  function encerrar(){
    if(estado==='encerrada')return;
    estado='encerrada';
    aoFim=null;
    liberarEntrada();
    letreiro.encerrar();
    onda?.encerrar();
    onda=null;
  }
  return {atualizar,fechar,encerrar,
    get ativa(){return recriando() || letreiro.ativa},
    get recriando(){return recriando()},
    get fechando(){return estado==='fechando'}
  };
}
