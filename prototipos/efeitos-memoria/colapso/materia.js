import * as T from "../../../demo/assets/three.module.min.js";

// O salão é entregue em um lote com cores de vértices e a cadeira do replay
// é um corpo independente. O recorte usa só essas superfícies. A máscara
// trabalha em metros, sem acesso à imagem de nenhum dos olhos.
const fragmento=`
#include <fog_fragment>
{
  vec3 p = ruinaPonto;
  vec3 n = abs(cross(dFdx(p),dFdy(p)));
  vec2 papel = n.x>max(n.z,n.y) ? p.zy : (n.y>n.z ? p.xz : p.xy);
  float inicio = 2.0;
  float escala = 2.35;
  #ifdef RASGO_CAMPANHA
    // A arquitetura se desfaz do teto ao piso em cada trecho da estação.
    inicio=.10+.62*(1.-smoothstep(.0,3.1,p.y))+.095*sin(p.x*2.1+p.z*1.7);
    escala=3.2;
  #elif defined(RASGO_ENCOSTO)
    if (p.y>.94) {
      // Só a beirada do encosto, nunca a alça, a mão ou o crachá.
      inicio = .62 + (.28-p.x)*.98 + (1.18-p.y)*.82;
      escala = 10.;
    }
  #else
    float borde = max(abs(p.x)-5.5,abs(p.z-.91)-5.15);
    if (p.y>1.03 && (borde>-.03 || p.y>4.4)) {
      // O vazio começa nos encontros entre as paredes e o forro. No
      // fundo o recorte nasce à direita e avança por trás do letreiro.
      inicio = .25 + max(0.,4.26-p.y)*.193;
      inicio += .084*sin(p.x*1.73+p.z*.88) + .104*sin(p.z*2.4-p.x*.81+p.y*.65);
      if (p.y>4.4) inicio += max(0.,-borde)*.22;
      if (p.z< -4.2 && p.x<.18) inicio+=.12;
    } else if (p.y>.17 && p.y<1.21 && p.x>.14 && p.x<4.7 && p.z< -2.72 && p.z> -3.13) {
      // Atravessa a face do balcão. O trilho e as comandas são outros objetos.
      inicio = .56 + (1.12-p.y)*.28 + abs(p.x-.53)*.13;
      escala = 3.6;
    } else if (p.y>.77 && p.y<.88 && distance(p.xz,vec2(.075,-1.7))<.65) {
      inicio = .67 + (.7-p.x)*.55;
      escala = 7.5;
    } else if (p.x< -1.3 && p.x> -1.98 && p.y>.85 && p.z> -1.9 && p.z< -1.3) {
      inicio = .46 + abs(p.x+1.35)*.64 + (1.18-p.y)*.52;
      escala = 7.5;
    }
  #endif
  vec2 folha = papel*escala;
  vec2 esp = clamp(fwidth(folha),vec2(.002),vec2(.19));
  if (inicio<1.1) {
    vec2 cel=floor(folha),d=fract(folha);
    // Alternar o corte de cada pedaço evita um mesmo dente repetido
    // na parede toda. Atenuar a pauta em superfícies vistas de raspão.
    float lado=step(.51,fract(dot(cel,vec2(.233,.594))));
    float diagonal=mix(d.x,1.-d.x,lado)+d.y;
    float faceta=step(1.,diagonal);
    float fase=fract(dot(cel,vec2(.381,.711))+faceta*.42);
    float distancia=ruinaAvanco-inicio-(fase-.33)*.245;
    float abriu=smoothstep(-.10,.07,distancia);
    vec2 linha = 1.-smoothstep(vec2(0.),esp*1.26,min(d,1.-d));
    float costura = 1.-smoothstep(0.,(esp.x+esp.y)*.58,abs(diagonal-1.));
    float ponto = 1.-smoothstep(.01,.022+esp.x,length(min(d,1.-d)));
    float foco = 1.-smoothstep(.05,.19,max(esp.x,esp.y));
    float risco = (max(linha.x,linha.y)*.14 + costura*.05 + ponto*.42)*foco;
    // Entre a pintura e o vazio aparece a espessura do reboco. A face
    // superior recebe luz, a inferior fica em sombra. Só onde uma metade
    // da placa já cedeu e a vizinha ainda sustenta o revestimento.
    float vizinha=fract(fase+(1.-2.*faceta)*.42);
    float resta=1.-smoothstep(-.10,.07,ruinaAvanco-inicio-(vizinha-.33)*.245);
    float vinco=abs(diagonal-1.);
    float largura=.090+esp.x*.36;
    float borda=abriu*resta*foco;
    float dobra=1.-smoothstep(largura*.52,largura,vinco);
    float sombra=1.-smoothstep(.06,.24,vinco);
    vec3 ausente = mix(vec3(.096,.068,.144),vec3(.195,.135,.224),fase);
    ausente += risco*vec3(.87,.62,.62);
    gl_FragColor.rgb = mix(gl_FragColor.rgb,ausente,abriu);
    gl_FragColor.rgb *= 1.-.58*borda*sombra;
    vec3 reboco=mix(vec3(.52,.30,.32),vec3(.94,.71,.57),faceta);
    gl_FragColor.rgb = mix(gl_FragColor.rgb,reboco,borda*dobra);
    #if !defined(RASGO_CAMPANHA) && !defined(RASGO_ENCOSTO)
      // A linha de corte surge antes de ceder a placa. Não pulsa nem se
      // move com a cabeça. Na altura dos olhos o contraste fica atenuado.
      float aviso=smoothstep(-.24,-.10,distancia)*(1.-abriu);
      float filete=max(costura,max(linha.x,linha.y)*.72)*foco;
      gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.72,.52),
         filete*aviso*smoothstep(1.48,2.5,p.y)*.74*smoothstep(.0,.18,ruinaAvanco));
    #endif
  }
}
`;

export function criarMateria(scene,campanha=false) {
  const avanco={value:0},pecas=[];
  let preparada=false,aplicada=false;
  function receber(obj,encosto=false) {
    const original=obj.material;
    const copia=original.clone();
    const chave=original.customProgramCacheKey();
    const compilar=original.onBeforeCompile;
    copia.customProgramCacheKey=()=>chave+"/materia-5-"+Number(encosto)+Number(campanha);
    copia.onBeforeCompile=function(shader,renderer){
      compilar.call(this,shader,renderer);
      shader.uniforms.ruinaAvanco=avanco;
      shader.vertexShader="varying vec3 ruinaPonto;\n"+shader.vertexShader.replace("#include <fog_vertex>",
        "#include <fog_vertex>\nruinaPonto=(modelMatrix*vec4(transformed,1.)).xyz;");
      shader.fragmentShader=(campanha?"#define RASGO_CAMPANHA\n":encosto?"#define RASGO_ENCOSTO\n":"")+
        "varying vec3 ruinaPonto; uniform float ruinaAvanco;\n"+
        shader.fragmentShader.replace("#include <fog_fragment>",fragmento);
    };
    pecas.push({obj,original,copia});
  }
  function preparar() {
    preparada=true;
    if(campanha){
      scene.traverse(o=>{
        const m=o.material;
        if(!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !m || m.transparent ||
           !(m.isMeshBasicMaterial || m.isMeshLambertMaterial || m.isMeshStandardMaterial || m.isMeshPhongMaterial))return;
        if(!m.depthTest || !m.visible)return;
        for(let pai=o;pai;pai=pai.parent)if(pai.userData.imuneOnda || pai.name==="Téo")return;
        const g=o.geometry;
        if(!g.boundingSphere)g.computeBoundingSphere();
        if(g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis()>.8)receber(o);
      });
      return;
    }
    for(const o of scene.children) {
      if(!o.isMesh || !o.material?.isMeshLambertMaterial || !o.material.vertexColors || !o.geometry.attributes.color)continue;
      // A rua compartilha o tipo de material e fica fora dos limites do salão.
      const esfera=o.geometry.boundingSphere;
      if(esfera && Math.abs(esfera.center.z-.9)<2 && esfera.radius>7 && esfera.radius<11)receber(o);
    }
    const cadeira=scene.getObjectByName("Cadeira do encosto");
    cadeira?.traverse(o=>{
      if(o.isMesh && o.geometry.type==="ExtrudeGeometry" && o.material?.isMaterial && !o.material.transparent)receber(o,true);
    });
  }
  function atualizar(p) {
    if(p<(campanha?.58:.48))return;
    if(!preparada)preparar();
    if(!aplicada){
      for(const {obj,original,copia} of pecas)if(obj.material===original)obj.material=copia;
      aplicada=true;
    }
    avanco.value=T.MathUtils.clamp(campanha?(p-.66)/.34:(p-.52)/.48,0,1);
  }
  function limpar(){
    avanco.value=0;
    for(const {obj,original,copia} of pecas)if(obj.material===copia)obj.material=original;
    aplicada=false;
  }
  function encerrar(){
    limpar();
    for(const {copia} of pecas)copia.dispose();
    pecas.length=0;
  }
  return {atualizar,limpar,encerrar};
}
