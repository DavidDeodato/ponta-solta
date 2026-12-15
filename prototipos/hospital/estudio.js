// Maquete da calibração. Eixos locais relativos aos olhos, em metros.
export function criarEstudio(T, grupo) {
  function malha(pai, geo, mat, x, y, z) {
    const obj = new T.Mesh(geo, mat);
    obj.position.set(x,y,z);
    pai.add(obj);
    return obj;
  }
  const basico = op => new T.MeshBasicMaterial({fog:false, toneMapped:false, ...op});
  const ceu = new T.SphereGeometry(22,32,24);
  const tons = [];
  for(let i=0;i<ceu.attributes.position.count;i++){
    const h = Math.abs(ceu.attributes.position.getY(i)/22);
    new T.Color(0xf0f2f5).lerp(new T.Color(0xffffff),Math.min(h*2,1)).toArray(tons,i*3);
  }
  ceu.setAttribute("color",new T.Float32BufferAttribute(tons,3));
  malha(grupo,ceu,basico({side:T.BackSide,vertexColors:true}),0,0,0);
  const piso=basico({color:0xf0f2f5});
  piso.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace("#include <color_fragment>",`
      vec2 p = vUv * 40. - 20.;
      vec2 grade = abs(fract(p * 1.5 + .5) - .5) / max(fwidth(p*1.5),vec2(.001));
      float r = length(p);
      float traco = 1. - smoothstep(.0,1.2,min(grade.x,grade.y));
      float anel = 1. - smoothstep(.002,.002+fwidth(r),abs(r-1.25));
      diffuseColor.rgb += vec3(.08 - .08 * traco - .18 * anel) * (1.-smoothstep(1.,7.,r));
    `);
  };
  piso.defines={USE_UV:1};
  malha(grupo,new T.PlaneGeometry(40,40),piso,0,-1.55,0).rotation.x=-Math.PI/2;

  const corte={value:-.4};
  const esmalte=basico({vertexColors:true});
  esmalte.onBeforeCompile=s=>{
    s.uniforms.altura=corte;
    s.vertexShader='varying vec2 localXY;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nlocalXY = position.xy;');
    s.fragmentShader='uniform float altura; varying vec2 localXY;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float d = altura-localXY.y+.005*sin(localXY.x*58.+altura*16.);
      if(d<0.)discard;
      diffuseColor.rgb = mix(vec3(.55,1.,.98),diffuseColor.rgb,smoothstep(.004,.034,d));
    `);
  };
  // Cada conjunto estático vira uma malha. Luz de estúdio gravada nas faces
  // para preservar o relevo mesmo quando as luzes do quarto estão ocultas.
  const luz=new T.Vector3(-.45,.7,.9).normalize();
  function construir(lado) {
    const porta=new T.Group();
    porta.name=lado<0?'Porta 01':'Porta 02';
    porta.position.set(lado*.24,0,-1.14);
    grupo.add(porta);
    const xyz=[],cores=[],normal=new T.Vector3(),cor=new T.Color();
    function incluir(geo,tinta){
      const {position,normal:n}=geo.attributes;
      for(let j=0;j<(geo.index?.count??position.count);j++){
        const i=geo.index?geo.index.getX(j):j;
        xyz.push(position.getX(i),position.getY(i),position.getZ(i));
        const brilho=.49+.72*Math.max(0,normal.fromBufferAttribute(n,i).dot(luz));
        cor.setHex(tinta).multiplyScalar(brilho*(1+position.getY(i)*.47));
        cores.push(cor.r,cor.g,cor.b);
      }
      geo.dispose();
    }
    function placa(c,x,y,z,w,h,d,r=0){
      if(!r)return incluir(new T.BoxGeometry(w,h,d).translate(x,y,z),c);
      const p=new T.Shape(),a=w/2,b=h/2;
      p.moveTo(-a+r,-b);p.lineTo(a-r,-b);p.quadraticCurveTo(a,-b,a,-b+r);
      p.lineTo(a,b-r);p.quadraticCurveTo(a,b,a-r,b);p.lineTo(-a+r,b);
      p.quadraticCurveTo(-a,b,-a,b-r);p.lineTo(-a,-b+r);p.quadraticCurveTo(-a,-b,-a+r,-b);
      incluir(new T.ExtrudeGeometry(p,{depth:d,curveSegments:3,bevelEnabled:false}).translate(x,y,z-d/2),c);
    }
    const ameixa=0x594962, inox=0xdfdbd3, sombra=0x402f43;
    placa(ameixa,0,-.145,-.066,.34,.47,.066,.016);
    placa(0xc1b6bc,0,-.145,-.032,.333,.463,.012,.014);
    placa(sombra,0,-.153,-.025,.292,.449,.009,.005);
    placa(0xc16e61,0,-.152,-.019,.278,.437,.015,.004);
    placa(inox,-.013,-.049,-.011,.092,.139,.006,.022);
    placa(ameixa,-.013,-.049,-.007,.083,.131,.004,.019);
    placa(0x91b1b6,-.013,-.049,-.004,.074,.122,.003,.016);
    placa(0xcde2dd,-.013,-.055,-.002,.071,.106,.002,.014);
    placa(0xe7f3ee,-.038,-.04,0,.006,.062,.001,.002);
    placa(0xb9b5ab,0,-.331,-.009,.263,.061,.006,.004);
    placa(0xa95b55,0,-.214,-.009,.247,.021,.007,.006);
    placa(0xe19280,0,-.213,-.005,.236,.008,.004,.003);
    for(const x of [-.119,.119])for(const y of [-.31,-.352])
      placa(ameixa,x,y,-.005,.004,.004,.002);
    for(const y of [-.32,-.16,.028])placa(ameixa,-.141,y,-.013,.008,.025,.015,.002);
    placa(inox,.105,-.163,-.008,.021,.046,.009,.005);
    placa(ameixa,.105,-.162,.001,.014,.014,.019,.005);
    placa(inox,.087,-.162,.013,.047,.009,.009,.004);
    placa(0x897688,0,-.382,-.045,.34,.012,.123,.005);
    placa(ameixa,.095,-.006,-.009,.058,.043,.008,.005);
    // Plaquetas esmaltadas, numeração em segmentos.
    function numero(x,segmentos){
      const arr=[[0,1],[1,.5],[1,-.5],[0,-1],[-1,-.5],[-1,.5],[0,0]];
      for(const i of segmentos){
        const [a,b]=arr[i];
        placa(0xffefd3,x+a*.006,-.006+b*.011,-.004,a?.0035:.014,a?.012:.0035,.002);
      }
    }
    numero(.084,[0,1,2,3,4,5]);
    numero(.102,lado<0?[1,2]:[0,1,6,4,3]);
    placa(ameixa,0,.093,-.051,.036,.033,.034);
    for(const [r,z,c] of [[.048,-.032,ameixa],[.042,-.013,inox],[.037,-.009,sombra]]){
      incluir(new T.CylinderGeometry(r,r,.016,32).rotateX(Math.PI/2).translate(0,.125,z),c);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(cores,3));
    malha(porta,geo,esmalte,0,0,0);
    const lente=malha(porta,new T.CircleGeometry(.032,40),basico({color:0x655771}),0,.125,0);
    lente.name='Luz';
    const haloMat=basico({color:0xffac29,transparent:true,depthWrite:false});
    haloMat.defines={USE_UV:1};
    haloMat.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
        float raio=length(vUv-.5)*2.;
        diffuseColor.a=.7*pow(max(0.,1.-raio),2.)*smoothstep(.29,.32,raio);
      `);
    };
    const halo=malha(porta,new T.PlaneGeometry(.21,.21),haloMat,0,.125,.001);
    return {porta,lente,halo};
  }
  const itens=[construir(-1),construir(1)];
  function atualizar(dt,tempo,etapa,fator=1){
    corte.value=-.4+.63*Math.min(1,Math.max(0,fator));
    for(const [i,{porta,lente,halo}] of itens.entries()){
      porta.visible=etapa!=='vazio' && fator>0;
      lente.visible=corte.value>=.157;
      const acesa=i===1 && !porta.userData.conferida && tempo>=2.4 && tempo<=3.6;
      lente.material.color.setHex(acesa?0xffdc64:0x655771);
      halo.visible=lente.visible&&acesa;
    }
  }
  atualizar(0,0,'vazio',0);
  return {atualizar,portas:itens.map(item=>item.porta)};
}
