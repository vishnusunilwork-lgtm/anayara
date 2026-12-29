/* Outside view: a true 3D model with the light of the photos painted on it. Turns freely in every direction. */
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const phone=innerWidth<800,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,B='b/';
export async function start(cv,onProgress){
 const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance',alpha:false});
 R.outputColorSpace=THREE.LinearSRGBColorSpace;R.toneMapping=THREE.NoToneMapping;R.sortObjects=true;
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();api.lost=true});cv.addEventListener('webglcontextrestored',()=>{api.lost=false;dirty=2});
 const gpu=(()=>{try{const g=R.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):''}catch(_){return ''}})();
 const lite=R.capabilities.maxTextureSize<4096||(navigator.deviceMemory&&navigator.deviceMemory<4);
 const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(38,1,.8,420),C0=new THREE.Vector3(5.2,4.35,6.4);
 /* ---- files, with one honest progress number */
 const want={'m':2.0,'ext_s':.8,'gnear':1.6,'gfar':.3,'leaf':.28,'sky':.1,'int_s':.3,'ring':.5,'twr':.2};let tot=0,got=0;for(const k in want)tot+=want[k];
 const tick=k=>{got+=want[k]||0;onProgress&&onProgress(Math.min(1,got/tot))};
 const bmp=async(n,o={})=>{const r=await fetch(B+n+'.webp');if(!r.ok)throw new Error(n);const b=await r.blob();const i=await createImageBitmap(b,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'}).catch(()=>createImageBitmap(b));
  const t=new THREE.Texture(i);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=o.mip!==false;t.minFilter=o.mip===false?THREE.LinearFilter:THREE.LinearMipmapLinearFilter;t.anisotropy=o.an||Math.min(phone?4:8,R.capabilities.getMaxAnisotropy());if(o.wrap)t.wrapS=THREE.RepeatWrapping;t.needsUpdate=true;tick(n);return t};
 const bin=async()=>{let a;if('DecompressionStream' in window){try{const r=await fetch(B+'m.bin.gz');if(r.ok){const b=new Uint8Array(await r.arrayBuffer());a=b[0]===31&&b[1]===139?await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b.buffer}}catch(_){a=null}}if(!a)a=await(await fetch(B+'m.bin')).arrayBuffer();tick('m');return a};
 const[buf,tExt,tNear,tFar,tLeaf,tSky,tInt,tRing,tTwr]=await Promise.all([bin(),bmp('ext_s'),bmp('gnear'),bmp('gfar'),bmp('leaf',{an:2}),bmp('sky',{mip:false,wrap:true}),bmp('int_s'),bmp('ring',{wrap:true}),bmp('twr')]);
 const n=new Uint32Array(buf,0,1)[0],H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))),o0=4+n;
 const TY={f:Float32Array,H:Uint16Array,I:Uint32Array,b:Int8Array,B:Uint8Array,h:Int16Array},A=q=>new TY[q[2]](buf,o0+q[0],q[1]);
 const geo=d=>{const g=new THREE.BufferGeometry();g.setAttribute('position',d.sc?new THREE.BufferAttribute(A(d.p),4,true):new THREE.BufferAttribute(A(d.p),3));if(d.u)g.setAttribute('uv',new THREE.BufferAttribute(A(d.u),2,true));if(d.n)g.setAttribute('normal',new THREE.BufferAttribute(A(d.n),4,true));if(d.c)g.setAttribute('col',new THREE.BufferAttribute(A(d.c),4,true));if(d.c2)g.setAttribute('col2',new THREE.BufferAttribute(A(d.c2),4,true));g.setIndex(new THREE.BufferAttribute(A(d.i),1));return g};
 /* ---- shaders. All colours are already the photo's own colours */
 const nt={value:0},sky={sk:{value:tSky},sb:{value:tSky},hb:{value:0},rg:{value:tRing},nt},ROT=5.685+.75;
 const ENV=`uniform sampler2D sk,sb;uniform float nt,hb;float hs(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
 vec3 skyd(vec3 d,float fine){float a=atan(-d.z,d.x)+${ROT.toFixed(4)};float e=clamp(asin(clamp(d.y,0.,1.))/1.5707963,0.,1.);float u=fract(.5-a/6.2831853);vec3 c=textureLod(sk,vec2(u,.012+e*.988),0.).rgb;if(fine*hb>0.){float k=smoothstep(.49,.44,e);if(k>0.)c=mix(c,textureLod(sb,vec2(u,e*2.),0.).rgb,k);}return c;}
 vec3 night(vec3 d,vec3 c,float fine){float cl=clamp((min(c.r,c.b)-.42)*2.0,0.,1.);vec3 n=mix(vec3(.085,.105,.185),vec3(.018,.030,.080),smoothstep(0.,.75,d.y));n+=cl*vec3(.045,.055,.080);if(fine>0.){vec3 g=d*170.,f=floor(g);float h=hs(f);if(h>.9965){float s=smoothstep(.42,.0,length(fract(g)-.5));n+=s*(1.-cl)*smoothstep(.05,.3,d.y)*(.35+.65*hs(f+3.))*vec3(.8,.88,1.);}}return n;}
 vec3 skyc(vec3 d){vec3 c=skyd(d,0.);return nt>0.?mix(c,night(d,c,0.),nt):c;}
 vec3 skyf(vec3 d){vec3 c=skyd(d,1.);return nt>0.?mix(c,night(d,c,1.),nt):c;}
 vec3 env(vec3 d){vec3 s=skyc(vec3(d.x,max(d.y,.02),d.z));vec3 t=vec3(.15,.19,.11)*(1.-.85*nt);vec3 g=vec3(.33,.38,.26)*(1.-.82*nt);return d.y<0.?mix(t,g,smoothstep(0.,-.35,d.y)):mix(t,s,smoothstep(.10,.30,d.y));}`;
 const VS=x=>`${x.pre||''} varying vec2 u;varying vec4 c;varying vec3 w,nn;attribute vec4 col,col2;uniform float nt;uniform vec3 lo;uniform float sc;void main(){vec3 p=position*sc+lo;u=uv;c=vec4(${x.two?'mix(col.rgb,col2.rgb,nt)':'col.rgb'},col.a);nn=normal;w=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
 const mat=(d,fs,o={})=>new THREE.ShaderMaterial({uniforms:{lo:{value:new THREE.Vector3(...(d.lo||[0,0,0]))},sc:{value:d.sc||1},nt,...(o.u||{})},vertexShader:VS(o),fragmentShader:'varying vec2 u;varying vec4 c;varying vec3 w,nn;'+fs,side:THREE.DoubleSide,...(o.m||{})});
 const add=(k,m,ro=0)=>{const d=H.m[k],g=geo(d);const e=new THREE.Mesh(g,m(d));e.frustumCulled=false;e.matrixAutoUpdate=false;e.renderOrder=ro;scene.add(e);return e};
 const uE={t:{value:tExt},t2:{value:tExt}},uI={t:{value:tInt},t2:{value:tInt}},uG={a:{value:tNear},b:{value:tFar},a2:{value:tNear},b2:{value:tFar}};const TWO='uniform sampler2D t,t2;uniform float nt;void main(){vec2 q=vec2(u.x,1.-u.y);vec3 o=nt<1.?texture2D(t,q).rgb:vec3(0.);if(nt>0.)o=mix(o,texture2D(t2,q).rgb,nt);gl_FragColor=vec4(o,1.);}';
 add('EXT',d=>mat(d,TWO,{u:uE}));
 add('INT',d=>mat(d,TWO,{u:uI}));
 const uT={t:{value:tTwr},t2:{value:tTwr}};add('TWR',d=>mat(d,TWO,{u:uT}));
 const GR=`uniform sampler2D a,b,a2,b2;uniform float nt;vec3 g1(sampler2D a,sampler2D b,vec2 p){vec2 q=(p-vec2(5.,8.))/40.+.5,r=(p-vec2(5.,8.))/150.+.5;vec2 e=abs(q-.5);float k=smoothstep(.498,.44,max(e.x,e.y));vec3 f=texture2D(b,vec2(r.x,1.-r.y)).rgb;return k>0.?mix(f,texture2D(a,vec2(q.x,1.-q.y)).rgb,k):f;}vec3 gr(vec2 p){return nt<=0.?g1(a,b,p):nt>=1.?g1(a2,b2,p):mix(g1(a,b,p),g1(a2,b2,p),nt);}`;
 const land=[],under=[];land.push(add('SITE',d=>mat(d,GR+'void main(){gl_FragColor=vec4(gr(w.xz),1.);}',{u:uG})));
 {const g=new THREE.PlaneGeometry(150,150).rotateX(-Math.PI/2);g.translate(5,-.36,8);const m=mat({},GR+`void main(){float d=length(w.xz-vec2(5.2,6.4));gl_FragColor=vec4(mix(gr(w.xz),mix(vec3(.245,.29,.165),vec3(.030,.042,.040),nt),smoothstep(38.,64.,d)),1.);}`,{u:uG});const e=new THREE.Mesh(g,m);e.frustumCulled=false;scene.add(e);land.push(e)}
 /* seen from below: the ground opens and a plain foundation slab closes the ground floor */
 {const g=new THREE.BoxGeometry(10.62,.16,8.24).translate(5.25,-.11,4.055),m=mat({},'uniform float nt;void main(){vec2 q=abs(fract(w.xz/vec2(2.655,2.06))-.5);float l=smoothstep(.492,.497,max(q.x,q.y));vec3 k=mix(vec3(.60,.59,.57),vec3(.50,.49,.47),l);k*=w.y<-.18?1.:.8;gl_FragColor=vec4(k*mix(vec3(1.),vec3(.16,.19,.27),nt),1.);}'),e=new THREE.Mesh(g,m);e.frustumCulled=false;e.visible=false;scene.add(e);under.push(e)}
 {const s=new THREE.Shape(),x0=6.07,x1=10.63,z0=11.55,z1=14.66,r=.62;s.moveTo(x0,z0);s.lineTo(x1,z0);s.lineTo(x1,z1-r);s.quadraticCurveTo(x1,z1,x1-r,z1);s.lineTo(x0+r,z1);s.quadraticCurveTo(x0,z1,x0,z1-r);const g=new THREE.ShapeGeometry(s,10).rotateX(Math.PI/2).translate(0,2.80,0),e=new THREE.Mesh(g,mat({},'uniform float nt;void main(){gl_FragColor=vec4(vec3(.72,.71,.69)*mix(vec3(1.),vec3(.30,.27,.24),nt),1.);}'));e.frustumCulled=false;e.visible=false;scene.add(e);under.push(e)}
 add('POTS',d=>mat(d,'void main(){gl_FragColor=vec4(c.rgb,1.);}',{two:1}));
 for(let i=0;i<3;i++)add('car'+i,d=>mat(d,ENV+`void main(){vec3 n=normalize(nn),v=normalize(w-cameraPosition);if(dot(n,v)>0.)n=-n;float f=pow(1.-abs(dot(n,v)),4.);float k=c.a*255.;vec2 g=k>210.?vec2(.42,.4):k>180.?vec2(.10,.75):k>100.?vec2(.05,.5):vec2(.0,.06);vec3 r=reflect(v,n);vec3 e=env(r);if(r.y>0.){vec3 h=w+r*((2.8-w.y)/max(r.y,.01));if(h.y>w.y&&h.x>.6&&h.x<10.7&&h.z<11.9)e=mix(e,mix(vec3(.42,.38,.33),vec3(.40,.31,.22),nt),.85);}float m=g.x+g.y*f;gl_FragColor=vec4(c.rgb*(1.-m*.6)+e*m,1.);}`,{u:sky,two:1}));
 add('GLASS',d=>mat(d,ENV+`void main(){vec3 n=normalize(nn),v=normalize(w-cameraPosition);if(dot(n,v)>0.)n=-n;float rl=c.a;float f=mix(.10,.055,rl)+.85*pow(1.-abs(dot(n,v)),5.);float a=f+(1.-f)*mix(.16,.07,rl)*(1.-.6*nt);vec3 e=env(reflect(v,n));gl_FragColor=vec4((e*f+vec3(.10,.13,.13)*(1.-.9*nt)*(a-f))/a,a);}`,{u:sky,m:{transparent:true,depthWrite:false}}),5);
 {const g=new THREE.SphereGeometry(300,40,24),m=new THREE.ShaderMaterial({uniforms:sky,side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+vec3(cameraPosition.x,0.,cameraPosition.z),1.);}',fragmentShader:'varying vec3 d;'+ENV+'void main(){vec3 v=normalize(d);vec3 h=skyf(normalize(vec3(v.x,max(v.y,0.),v.z)));gl_FragColor=vec4(v.y<0.?mix(vec3(.245,.29,.165),vec3(.030,.042,.040),nt):h,1.);}'}),e=new THREE.Mesh(g,m);e.frustumCulled=false;e.renderOrder=9;m.depthFunc=THREE.LessEqualDepth;scene.add(e)}
 /* a ring of far woodland closes the horizon */
 {const g=new THREE.CylinderGeometry(72,72,H.ring?H.ring[1]-H.ring[0]:22,64,1,true);g.translate(5.2,H.ring?(H.ring[0]+H.ring[1])/2:10.6,6.4);const m=new THREE.ShaderMaterial({uniforms:sky,side:THREE.BackSide,alphaTest:.5,vertexShader:'varying vec2 u;varying vec3 w;void main(){u=uv;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D rg;uniform float nt;varying vec2 u;varying vec3 w;void main(){float a=atan(w.x-5.2,w.z-6.4)/6.2831853;vec4 t=texture2D(rg,vec2(a,u.y));if(t.a<.45)discard;gl_FragColor=vec4(mix(t.rgb,t.rgb*vec3(.13,.19,.28),nt),1.);}'}),e=new THREE.Mesh(g,m);e.frustumCulled=false;e.renderOrder=6;scene.add(e)}
 /* ---- trees and hedges */
 const lut=new THREE.DataTexture(new Uint8Array(H.curve.flatMap(q=>[q,q,q,255])),256,1);lut.minFilter=lut.magFilter=THREE.LinearFilter;lut.needsUpdate=true;
 const uV={tx:{value:tLeaf},lt:{value:lut},nt,eye:{value:new THREE.Vector3()},ctr:{value:new THREE.Vector3()}};const veg=[];
 for(const k in H.v){const d=H.v[k],g=geo(d),it=new THREE.InstancedBufferGeometry();for(const a in g.attributes)it.setAttribute(a,g.attributes[a]);it.setIndex(g.index);const I=new THREE.InstancedInterleavedBuffer(A(d.inst),8);it.setAttribute('ip',new THREE.InterleavedBufferAttribute(I,4,0));it.setAttribute('it',new THREE.InterleavedBufferAttribute(I,4,4));it.instanceCount=d.k;
  const tall=/tree|palm|shrub/.test(k),hi=/shrub/.test(k)?'3.,6.':'9.,14.';
  const m=new THREE.ShaderMaterial({uniforms:{lo:{value:new THREE.Vector3(...d.lo)},sc:{value:d.sc},...uV},side:THREE.DoubleSide,alphaToCoverage:true,vertexShader:`attribute vec4 col,ip,it;uniform vec3 lo,eye,ctr;uniform float sc,nt;varying vec2 u;varying vec3 c;varying float k;
  void main(){vec3 q=position.xyz*sc+lo;float cs=cos(it.w),sn=sin(it.w);q=vec3(q.x*cs+q.z*sn,q.y,-q.x*sn+q.z*cs)*ip.w+ip.xyz;u=uv;c=col.rgb*col.rgb*8.;if(nt>0.){float av=dot(c,vec3(.34));vec3 e=vec3(max(abs(q.x-5.2)-5.6,0.),max(q.y-6.,0.)*.8,max(abs(q.z-6.4)-8.2,0.));float dd=dot(e,e);float gl=(q.z>10.?1.:.5)/(1.+dd*.10);c=mix(c,vec3(.45,.62,1.)*(.045+av*.046)+vec3(1.,.74,.46)*gl*(.10+av*.16),nt);}c*=it.rgb;k=1.;
  ${tall?`vec2 a=ip.xz-ctr.xz,b=eye.xz-ctr.xz;float la=length(a),lb=max(length(b),.01);float y=ctr.y+(eye.y-ctr.y)*la/lb;float f=smoothstep(.38,.72,dot(a,b)/(la*lb))*(1.-smoothstep(${hi},y))*(1.-smoothstep(4.,9.,la-lb));f=max(f,1.-smoothstep(5.,10.,distance(eye.xz,ip.xz)+max(0.,eye.y-9.)));k=1.-smoothstep(col.a*.8,col.a*.8+.2,f*1.001);if(k<.02){gl_Position=vec4(2.,2.,2.,1.);return;}`:`k=smoothstep(1.5,3.5,distance(eye,ip.xyz));if(k<.02){gl_Position=vec4(2.,2.,2.,1.);return;}`}
  gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,
  fragmentShader:`uniform sampler2D tx,lt;varying vec2 u;varying vec3 c;varying float k;vec3 lin(vec3 s){return s*s*(s*.305306+.682171)+s*.012523;}float cu(float v){return texture2D(lt,vec2((log2(max(v,.0005))+11.)/16.,.5)).r;}
  void main(){vec2 q=vec2(u.x,1.-u.y);vec4 t=texture2D(tx,q,-.6);vec2 z=fwidth(u)*1024.;float l=max(0.,.5*log2(max(dot(z,z)*.5,1e-4)));float a=t.a*(1.+l*.13)*k;a=clamp((a-.42)/max(fwidth(a),.08)+.5,0.,1.);if(a<.06)discard;vec3 e=lin(t.rgb)*c;vec3 o=vec3(cu(e.r),cu(e.g),cu(e.b));o=mix(vec3(dot(o,vec3(.3,.59,.11))),o,.80);gl_FragColor=vec4(o,a);}`});
  const e=new THREE.Mesh(it,m);e.frustumCulled=false;e.renderOrder=3;scene.add(e);veg.push(e)}
 /* ---- camera */
 const ct=new OrbitControls(cam,cv);ct.enableDamping=!calm;ct.dampingFactor=.075;ct.minPolarAngle=.0001;ct.maxPolarAngle=Math.PI-.0001;ct.minDistance=7;ct.zoomSpeed=.9;ct.panSpeed=.8;ct.screenSpacePanning=true;ct.touches={ONE:THREE.TOUCH.ROTATE,TWO:THREE.TOUCH.DOLLY_PAN};ct.target.copy(C0);
 let D=27.5,PR=1,dirty=2,on=false,slow=0,fs=[],W=0,Hh=0,mv=false,rest=0;
 const maxPR=()=>Math.min(devicePixelRatio||1,phone?2.25:2);
 const size=()=>{W=innerWidth;Hh=innerHeight;const a=W/Hh;cam.aspect=a;cam.fov=a<1?56:38;D=a<1?Math.min(46,9.9/Math.tan(Math.atan(Math.tan(cam.fov*Math.PI/360)*a))):27.5;ct.maxDistance=D*1.45;ct.rotateSpeed=a<1?1.05:.85;cam.updateProjectionMatrix();PR=maxPR();R.setPixelRatio(PR);R.setSize(W,Hh,false);dirty=2};
 const place=(az,el,d,t=C0)=>{const c=Math.cos(el);return new THREE.Vector3(t.x+d*c*Math.sin(az),t.y+d*Math.sin(el),t.z+d*c*Math.cos(az))};
 let fly=null;const sph=()=>{const v=cam.position.clone().sub(ct.target),r=v.length();return{az:Math.atan2(v.x,v.z),el:Math.asin(v.y/r),d:r,t:ct.target.clone()}};
 const go=(az,el,k=1,t=C0,ms=900)=>{ct.enableDamping=false;ct.update();ct.enableDamping=!calm;const s=sph();let da=az-s.az;da=Math.atan2(Math.sin(da),Math.cos(da));const e={az:s.az+da,el,d:D*k,t:t.clone()};if(calm)ms=1;ct.enabled=false;fly={s,e,t0:performance.now(),ms}};
 cv.addEventListener('pointerdown',()=>{if(fly){fly=null;ct.enabled=true}},true);
 ct.addEventListener('change',()=>{dirty=Math.max(dirty,1)});
 const pr=p=>{if(Math.abs(p-PR)>.01){PR=p;R.setPixelRatio(p);R.setSize(W,Hh,false)}};
 const draw=()=>{const lowr=cam.position.y<-.33;for(const e of land)e.visible=!lowr;for(const e of under)e.visible=lowr;uV.eye.value.copy(cam.position);uV.ctr.value.copy(ct.target);R.render(scene,cam);/* keep the picture solid, so the page never shows through leaf edges */const g=R.getContext();g.colorMask(false,false,false,true);g.clearColor(0,0,0,1);g.clear(g.COLOR_BUFFER_BIT);g.colorMask(true,true,true,true);R.state.buffers.color.reset()};
 let tl=0;const loop=now=>{if(!on)return;requestAnimationFrame(loop);const dt=now-tl;tl=now;
  if(fly){const q=Math.min(1,(now-fly.t0)/fly.ms),e=q<.5?4*q*q*q:1-Math.pow(-2*q+2,3)/2,{s,e:z}=fly,L=(a,b)=>a+(b-a)*e;ct.target.lerpVectors(s.t,z.t,e);cam.position.copy(place(L(s.az,z.az),L(s.el,z.el),L(s.d,z.d),ct.target));cam.lookAt(ct.target);dirty=1;if(q>=1){fly=null;ct.enabled=true;ct.update()}}
  else{ct.update();const t=ct.target;const c=new THREE.Vector3(Math.max(-3,Math.min(13,t.x)),Math.max(.6,Math.min(12,t.y)),Math.max(-2,Math.min(15,t.z)));if(c.distanceToSquared(t)>1e-8){cam.position.add(c.clone().sub(t));t.copy(c);dirty=1}}
  if(dirty){if(mv&&dt<200){fs.push(dt);if(fs.length>24){const a=fs.slice().sort((x,y)=>x-y)[12];fs=[];if(a>23&&slow<3){slow++;}}}mv=true;rest=0;const lim=[9,1.6,1.25,1][slow];pr(Math.min(maxPR(),lim));dirty--;draw()}
  else if(mv){if(++rest>5){mv=false;fs=[];if(PR<maxPR()-.01){pr(maxPR());draw()}}}};
 const api={lost:false,gpu,cam,ct,scene,R,H,get slow(){return slow},dirty(){dirty=2},go,draw,size,
  view(n,ms){if(n==='tower'){go(.95,.42,10.5/D,new THREE.Vector3(1.7,10.6,2.5),ms||1300);return}const V={front:[0,.10],left:[-.62,.18],right:[.62,.18],side:[Math.PI/2,.16],rear:[Math.PI,.16],stairs:[-Math.PI/2,.16],top:[0,1.5705,1.02],drone:[-.55,.72,1.05],below:[-.5,-.95,1.02]}[n]||[-.62,.18];go(V[0],V[1],V[2]||1,C0,ms)},
  set(az,el,k=1){fly=null;ct.enabled=true;ct.target.copy(C0);cam.position.copy(place(az,el,D*k));cam.lookAt(C0);ct.update();dirty=2},
  show(){if(on)return;on=true;size();tl=performance.now();requestAnimationFrame(loop)},hide(){on=false},
  free(){api.hide();for(const u of[uE,uI,uG,uT])for(const k in u)u[k].value.dispose();sky.sb.value.dispose()}};
 size();api.set(-.62,.18);R.compile(scene,cam);draw();
 /* the sharpest pictures follow once the view is up; day and night share the small ones */
 const small={d:[tExt,tInt],n:null};let big=[],isN=false,gen=0;
 const sharpen=async()=>{if(lite)return;const g=++gen,s=isN?'_n':'',key=isN?'t2':'t';try{for(const[n,u]of[['ext',uE],['int',uI]]){const t=await bmp(n+s);if(g!==gen){t.dispose();return}R.initTexture(t);u[key].value=t;big.push(t);dirty=2}}catch(e){console.warn(e)}};
 const dropBig=()=>{uE.t.value=small.d[0];uI.t.value=small.d[1];if(small.n){uE.t2.value=small.n[0];uI.t2.value=small.n[1]}for(const t of big)t.dispose();big=[]};
 api.night=async(on_,quick)=>{if(on_&&!small.n){const[a,b,c,d]=await Promise.all([bmp('ext_n_s'),bmp('int_n_s'),bmp('gnear_n'),bmp('gfar_n')]);uT.t2.value=await bmp('twr_n');R.initTexture(uT.t2.value);small.n=[a,b];uE.t2.value=a;uI.t2.value=b;uG.a2.value=c;uG.b2.value=d;for(const t of[a,b,c,d])R.initTexture(t)}
  if(on_===isN)return;isN=on_;gen++;const f=nt.value,to=on_?1:0,t0=performance.now(),ms=quick||calm?1:700;await new Promise(ok=>{const st=()=>{if(isN!==on_)return ok();const k=Math.min(1,(performance.now()-t0)/ms);nt.value=f+(to-f)*k;dirty=2;k<1&&on?requestAnimationFrame(st):(nt.value=to,ok())};st()});if(isN===on_){dropBig();dirty=2;await sharpen()}};
 api.sharp=(async()=>{await sharpen();if(!lite&&R.capabilities.maxTextureSize>=8192)try{const t=await bmp('skyb',{mip:false,wrap:true});R.initTexture(t);sky.sb.value=t;sky.hb.value=1;dirty=2}catch(e){console.warn(e)}})();
 addEventListener('resize',()=>{if(on)size()});
 return api}
