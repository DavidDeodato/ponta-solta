import * as T from "./assets/three.module.min.js";

// The oval is a window onto a second scene: sky, moons, distant ridges and a tiled floor.
// All layers are clipped by the same animated silhouette as its luminous rim.
export function makePortal(){
  const root=new T.Group();
  const material=new T.ShaderMaterial({
    uniforms:{time:{value:0}},transparent:true,depthWrite:false,
    vertexShader:`varying vec2 vUv;
      void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`precision highp float;
      uniform float time; varying vec2 vUv;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float line(float d,float w){return 1.-smoothstep(0.,w,abs(d));}
      void main(){
        vec2 p=(vUv-.5)*2.48; float angle=atan(p.y,p.x),rad=length(p);
        float edge=1.+.013*sin(7.*angle+time*1.9)+.008*sin(13.*angle-time*2.6);
        float d=rad-edge;
        vec3 navy=vec3(.018,.069,.107),teal=vec3(.035,.62,.53),mint=vec3(.47,1.,.81),cream=vec3(1.,.93,.65),red=vec3(1.,.33,.15);
        float inside=1.-smoothstep(-.012,.008,d);
        vec3 col=mix(teal*.65,navy,clamp(p.y*.8+.38,0.,1.));
        vec2 q=p+vec2(.024*sin(time*.7+p.y*5.),0.);
        float moon=length((q-vec2(.29,.39))*vec2(.79,1.));
        col+=vec3(.43,.18,.065)*exp(-5.*moon);
        col=mix(col,cream,1.-smoothstep(.146,.155,moon));
        vec2 cell=q*vec2(17.,18.);vec2 rnd=floor(cell);
        float stars=step(.83,hash(rnd))*line(length(fract(cell)-.5),.094)*(.6+.4*sin(time+hash(rnd)*27.));
        col+=vec3(stars)*smoothstep(-.1,.2,p.y);
        for(int k=0;k<3;k++){
          float i=float(k);
          float hill=-.05-.12*i+.13*sin(q.x*4.+i*2.)+.054*sin(q.x*9.+i)+.021*sin(q.x*20.+i);
          col=mix(col,mix(vec3(.08,.39,.39),navy,i*.38),1.-smoothstep(hill-.008,hill+.006,q.y));
        }
        if(p.y<-.36){
          float depth=(-p.y-.36);
          col=mix(navy,vec3(.02,.23,.23),depth);
          float grid=min(abs(fract((q.x+.15)/(depth+.06)*1.2)-.5),abs(fract(1.25/(depth+.06)-time*.23)-.5));
          col+=mint*.36*(1.-smoothstep(.008,.042,grid))*smoothstep(.015,.18,depth);
        }
        col*=1.-.42*smoothstep(.60,1.,rad);
        float glow=exp(-abs(d)*19.);
        vec3 rim=mix(mint,red,smoothstep(-.3,.8,sin(angle*2.-time*.70)));
        col=mix(col,rim,smoothstep(-.105,-.025,d));
        col=mix(col,cream,line(d,.034));
        float filament=line(d-.065-.023*sin(angle*4.-time*2.),.016)*smoothstep(-.4,.4,sin(angle*3.+time));
        col+=filament*cream*.85;
        float alpha=max(inside,max(glow*.76,filament*.92));
        if(alpha<.012)discard;
        gl_FragColor=vec4(col,alpha);
      }`
  });
  const aperture=new T.Mesh(new T.PlaneGeometry(1.68,2.48),material);
  root.add(aperture);root.rotation.y=-.17;root.rotation.z=-.042;
  return {root,animate(t){material.uniforms.time.value=t;}};
}

export function makeMug(){
  const root=new T.Group(),cup=new T.Group();root.add(cup);
  const ivory=new T.MeshStandardMaterial({color:0xffdb9b,roughness:.35,side:T.DoubleSide});
  const glaze=new T.MeshStandardMaterial({color:0x13837c,roughness:.27});
  const profile=[[.02,0],[.25,.015],[.30,.05],[.36,.51],[.36,.55],[.345,.565],[.319,.55],[.311,.48],[.245,.085],[.02,.08]];
  const shell=new T.Mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),64),ivory);cup.add(shell);
  function ring(radius,tube,y,mat){
    const m=new T.Mesh(new T.TorusGeometry(radius,tube,12,64),mat);m.rotation.x=Math.PI/2;m.position.y=y;cup.add(m);return m;
  }
  ring(.347,.016,.55,glaze);ring(.298,.013,.08,glaze);ring(.305,.011,.13,glaze);
  const handle=new T.Mesh(new T.TorusGeometry(.171,.049,12,48),glaze);handle.position.set(.34,.32,0);handle.scale.set(1,1.16,1);cup.add(handle);
  const coffee=new T.Mesh(new T.CircleGeometry(.318,56),new T.MeshStandardMaterial({color:0x40241c,roughness:.18}));coffee.rotation.x=-Math.PI/2;coffee.position.y=.512;cup.add(coffee);
  const badge=new T.Mesh(new T.CircleGeometry(.094,32),glaze);badge.position.set(0,.32,.335);badge.rotation.x=-.12;cup.add(badge);
  const slit=new T.Mesh(new T.CircleGeometry(.031,24),ivory);slit.scale.y=1.65;slit.position.set(0,.32,.342);cup.add(slit);
  const shadow=new T.Mesh(new T.CircleGeometry(.45,50),new T.MeshBasicMaterial({color:0x101517,transparent:true,opacity:.26,depthWrite:false}));shadow.position.set(.035,.01,.04);shadow.rotation.x=-1.32;root.add(shadow);
  root.rotation.set(.27,-.30,-.025);
  return {root,animate(t){const phase=t%3.8;const visible=phase<2.7||(phase>2.77&&phase<2.87)||phase>3.48;cup.visible=shadow.visible=visible;cup.position.x=phase>2.63&&phase<2.87?.035*Math.sin(t*103):0;}};
}
