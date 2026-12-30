/** Shared uniforms, baked noise, height fog, and the uber "stone" material (stone, racks, LEDs, copper, fibre tears, paper, monolith) with GPU chunk shatter. */
import * as THREE from 'three';
/** surface type ids stored in aSurf.w (integer part; fraction = random id) */
export const T = { stone: 0, rack: 1, metal: 2, copper: 3, fibre: 4, paper: 5, plain: 6, mono: 7, light: 8, carve: 9, steel: 10, sign: 11, fan: 12 } as const;
const col = () => ({ value: new THREE.Color() }), num = (v = 0) => ({ value: v });
export const U = {
  uTime: num(), uShat: num(), uNoise: { value: null as THREE.Texture | null },
  uFogCol: col(), uFogSun: col(), uFogUp: col(), uFogD: num(.01), uFogH: num(.02), uFogY: num(.2),
  uGlow: col(), uLedA: col(), uLedB: col(), uWin: col(), uWinDark: col(), uFibre: col(), uPulse: col(), uShaft: col(), uDust: col(), uEmber: col(), uPaper: col(), uFlame: col(), uFogHor: col(), uSide: col(), uPool: col(), uFight: { value: new THREE.Vector3() },
  uSky: num(), uDawn: num(), uCrack: num(), uSettle: num(), uDrift: num(1), uFan: num(), uMotion: num(1), uVeil: num(1),
};
export const FOG = /* glsl */`
#ifndef saturate
#define saturate(a) clamp(a,0.,1.)
#endif
uniform vec3 uFogCol,uFogSun,uFogUp,uFogHor; uniform float uFogD,uFogH,uFogY;
vec3 fogAt(vec3 dir){ vec3 c=mix(uFogCol,uFogUp,smoothstep(.05,.75,dir.y)); float s=saturate(dot(dir,normalize(vec3(0.,.3,1.)))); c+=uFogHor*exp(-abs(dir.y+.02)*7.); return c+uFogSun*(pow(s,5.)*.75+pow(s,24.)*.5); }
float fogAmt(vec3 wp){ vec3 v=wp-cameraPosition; float d=length(v),k=uFogY,y=v.y*k; float hi=abs(y)<1e-3?1.:(1.-exp(-y))/y; float dd=max(0.,d-7.); return 1.-exp(-dd*(uFogD+uFogH*exp(-max(cameraPosition.y,0.)*k)*hi)); }
vec3 fogged(vec3 c,vec3 wp){ return mix(c,fogAt(normalize(wp-cameraPosition)),fogAmt(wp)); }
`;
export const HASH = /* glsl */`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
`;
/** seed integer part = mode: 0 lift, 1 fall away, 2 lift and vanish, 3 statue drift, 4 gentle float; negative = never moves */
export const CHUNK = /* glsl */`
uniform float uShat,uTime;
mat3 axRot(vec3 a,float g){float s=sin(g),c=cos(g),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y-a.z*s,o*a.z*a.x+a.y*s,o*a.x*a.y+a.z*s,o*a.y*a.y+c,o*a.y*a.z-a.x*s,o*a.z*a.x-a.y*s,o*a.y*a.z+a.x*s,o*a.z*a.z+c);}
void chunkXf(vec3 cw,float seed,out mat3 R,out vec3 D,out float S){ R=mat3(1.);D=vec3(0.);S=1.; if(seed<0.||uShat<=0.) return; float mode=floor(seed),f=fract(seed),a=fract(f*17.13),b=fract(f*43.71),c=fract(f*91.37);
 float r=length(cw.xz); float dl=length(cw-vec3(0.,44.,0.))*.035+a*.8; if(mode==1.) dl=.6+a*2.2+max(0.,30.-r)*.1; if(mode==3.) dl=2.2+a; if(mode==4.) dl=1.+a*3.; float t=max(0.,uShat-dl); if(t<=0.) return;
 float e=1.-exp(-t*.3),e2=e*e*.6+e*.4; vec2 o=r>.5?cw.xz/r:vec2(cos(f*6.3),sin(f*6.3)); vec3 ax=normalize(vec3(a-.5,b-.5,c-.5)+.001);
 float up=6.+b*34.,ou=16.+c*48.+max(0.,24.-r)*1.5,ang=(.5+b*2.4)*e+t*.035*(a-.5);
 if(mode==1.){up=-3.-b*b*46.;ou=1.5+c*20.;ang=(.15+b*1.2)*e+t*.03*(a-.5);} else if(mode==2.){S=1.-smoothstep(.15,.75,e);} else if(mode==3.){up=1.+b*5.;ou=9.+c*8.;ang=.32*e;ax=normalize(vec3(b-.5,.3*(a-.5),c-.35));} else if(mode==4.){up=1.5+b*6.;ou=.5+c*3.;ang=(.3+b*1.4)*e+t*.05*(a-.5);}
 vec3 p=cw+vec3(o.x*ou,0.,o.y*ou)*e2; p.y+=up*e2+sin(uTime*.22+f*40.)*.6*e; float w=t*.0035*(.4+a)*(mode==3.||mode==4.?0.:1.); float cs=cos(w),sn=sin(w); p.xz=mat2(cs,sn,-sn,cs)*p.xz; D=p-cw; R=axRot(ax,ang); }
`;
/** tileable multi-channel noise, baked once on the GPU. r,g = fbm; b = ridges; a = fine grain */
export function bakeNoise(r: THREE.WebGLRenderer): THREE.Texture {
  const rt = new THREE.WebGLRenderTarget(512, 512, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, anisotropy: 4 });
  full(r, rt, `${HASH}
float tn(vec2 p,float per,float s){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);vec2 a=mod(i,per),b=mod(i+1.,per);return mix(mix(h21(a+s),h21(vec2(b.x,a.y)+s),f.x),mix(h21(vec2(a.x,b.y)+s),h21(b+s),f.x),f.y);}
float fb(vec2 u,float per,float s){float a=.5,o=0.,n=0.;for(int i=0;i<6;i++){o+=a*tn(u*per,per,s);n+=a;per*=2.;a*=.52;s+=17.;}return o/n;}
void main(){vec2 u=vUv; float r1=fb(u,6.,3.),r2=fb(u+vec2(.03)*r1,4.,71.); float q=0.,a=.5,per=5.;for(int i=0;i<4;i++){q+=a*(1.-abs(2.*tn(u*per+r1*0.,per,120.+float(i)*9.)-1.));per*=2.;a*=.5;} gl_FragColor=vec4(smoothstep(.2,.8,r1),smoothstep(.2,.8,r2),q/.94,fb(u,48.,200.));}`, {});
  return rt.texture;
}
/** the third directional light is the character fill: it must not touch architecture or floor */
export const noFill = (f: string) => f.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/getDirectionalLightInfo\( directionalLight, directLight \);/g, '$&\n#if UNROLLED_LOOP_INDEX == 2\n directLight.color = vec3( 0.0 );\n#endif'));
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false;
export function full(r: THREE.WebGLRenderer, rt: THREE.WebGLRenderTarget, frag: string, uniforms: Record<string, THREE.IUniform>) { const m = new THREE.ShaderMaterial({ uniforms, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 vUv;' + frag, depthTest: false, depthWrite: false }); quad.material = m; const p = r.getRenderTarget(); r.setRenderTarget(rt); r.render(quad, qcam); r.setRenderTarget(p); m.dispose(); }

export const VHEAD = /* glsl */`#include <common>
attribute vec4 aSurf,aChunk;
#ifdef USE_INSTANCING
attribute vec4 aInst;
#endif
varying vec4 vS; varying vec2 vT; varying vec3 vW,vR,vRn; varying float vId;
${CHUNK} mat3 cR; vec3 cD; float cS;`;
export const VNORM = /* glsl */`#include <beginnormal_vertex>
{ vec3 cw=aChunk.xyz; float sd=aChunk.w; vId=0.; vRn=objectNormal; vR=position;
#ifdef USE_INSTANCING
 cw=(instanceMatrix*vec4(cw,1.)).xyz; vId=aInst.x; vRn=mat3(instanceMatrix)*objectNormal; vR=(instanceMatrix*vec4(position,1.)).xyz;
 if(sd>=0.){ float br=aInst.y+sin(atan(aChunk.z,aChunk.x)*1.+aInst.x*40.)*aInst.z; if(aChunk.y<br) sd=-1.; else sd=floor(sd)+fract(fract(sd)+aInst.x*7.31); }
#endif
 chunkXf(cw,sd,cR,cD,cS); objectNormal=cR*objectNormal; }`;
export const VBEGIN = /* glsl */`vec3 transformed;
{ vec3 d=cD;
#ifdef USE_INSTANCING
 mat3 im=mat3(instanceMatrix); d=vec3(dot(im[0],d)/dot(im[0],im[0]),dot(im[1],d)/dot(im[1],im[1]),dot(im[2],d)/dot(im[2],im[2]));
#endif
 transformed=aChunk.xyz+cR*(position-aChunk.xyz)*cS+d; vS=aSurf; vT=uv; vec4 wp4=vec4(transformed,1.);
#ifdef USE_INSTANCING
 wp4=instanceMatrix*wp4;
#endif
 vW=(modelMatrix*wp4).xyz; }`;

let atlas: THREE.Texture, signs: THREE.Texture;
export function setAtlas(t: THREE.Texture, s: THREE.Texture) { atlas = t; signs = s; }
export function stoneMaterial(o: { side?: THREE.Side; env?: number } = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side: o.side ?? THREE.FrontSide, envMapIntensity: o.env ?? 1, fog: false });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U, { uAtlas: { value: atlas }, uSigns: { value: signs } });
    s.vertexShader = s.vertexShader.replace('#include <common>', VHEAD).replace('#include <beginnormal_vertex>', VNORM).replace('#include <begin_vertex>', VBEGIN);
    s.fragmentShader = noFill(s.fragmentShader).replace('#include <common>', `#include <common>
varying vec4 vS; varying vec2 vT; varying vec3 vW,vR,vRn; varying float vId; uniform float uTime,uShat,uFan; uniform sampler2D uNoise,uAtlas,uSigns; uniform vec3 uGlow,uLedA,uLedB,uFibre,uPulse;
${HASH}${FOG}
vec4 tri(vec3 p,vec3 n){ vec3 w=abs(n); w*=w; w/=w.x+w.y+w.z; return texture2D(uNoise,p.zy)*w.x+texture2D(uNoise,p.xz)*w.y+texture2D(uNoise,p.xy)*w.z; }
vec3 gEm; float gH,gRo,gMe;
float blink(float id,float y){ float s=h11(id*1.37+3.1),r=h11(id*2.91+7.7); float b=s<.3?1.:s<.82?step(.42,h11(id+floor(uTime*mix(1.2,8.,r)+s*31.)*1.7)):.5+.5*sin(uTime*(1.+r*2.)+s*60.); return b*(.45+.75*pow(max(0.,.5+.5*sin(y*.42-uTime*1.1+vId*40.)),3.)); }
vec3 ledc(float id){ return h11(id*5.3+1.7)<.8?uLedA:uLedB; }
/* led grid: m metres in panel, o origin, c cell size, n count */
vec3 leds(vec2 m,vec2 o,vec2 c,vec2 n,float r,float base,float aa){ vec2 q=(m-o)/c; if(q.x<0.||q.y<0.||q.x>=n.x||q.y>=n.y) return vec3(0.); vec2 i=floor(q); float id=base+i.x*3.17+i.y*29.3; float d=length((fract(q)-.5)*c); float k=clamp((r-d)/max(aa,.004)*.6+.5,0.,1.)*min(1.,2.2*r/max(aa,r)); float far=smoothstep(.45,1.1,aa/min(c.x,c.y)); vec3 L=ledc(id)*blink(id,vR.y); return L*mix(k+.10*exp(-d*30.),3.14*r*r/(c.x*c.y),far); }
void rack(vec2 uv,float id,inout vec3 c){ float un=floor(uv.y),b=id*91.+un*7.7+floor(vR.x*.21+100.)*3.+floor(vR.z*.21+100.)*13.,hh=h11(b+.5); vec2 m=vec2(uv.x*1.6,fract(uv.y)*.44); float aa=length(vec2(fwidth(uv.x)*1.6,fwidth(uv.y)*.44)); aa=min(aa,.5); float fade=smoothstep(.12,.02,aa);
 float edge=min(min(m.y,.44-m.y),min(m.x,1.6-m.x)); float gap=smoothstep(.008,.03,edge); c=mix(vec3(.05,.052,.06),vec3(.085,.075,.07),h11(b+9.))*(.7+.5*h11(b+2.)); gRo=.42;gMe=.85; float sl=0.; vec3 e=vec3(0.);
 if(hh<.36){ vec2 q=vec2((m.x-.09)/.142,m.y); float i=floor(q.x); if(i>=0.&&i<10.){ float x=abs(fract(q.x)-.5); sl=smoothstep(.4,.46,x)+step(.36,m.y); float handle=step(.1,m.y)*step(m.y,.25)*step(x,.1); c*=1.-.3*handle; gH-=handle*.01*fade; } e=leds(m,vec2(.09,.27),vec2(.142,.1),vec2(10.,1.),.022,b*13.,aa); }
 else if(hh<.68){ float v=smoothstep(.25,.4,abs(fract(m.y*18.)-.5)); float in1=step(.08,m.x)*step(m.x,1.05)*step(.06,m.y)*step(m.y,.38); sl=v*in1; e=leds(m,vec2(1.14,.08),vec2(.075,.09),vec2(5.,3.),.02,b*17.,aa); }
 else if(hh<.9){ sl=step(.05,m.x)*step(m.x,1.55)*step(.05,m.y)*step(m.y,.39)*.7; e=leds(m,vec2(.08,.07),vec2(.09,.1),vec2(16.,3.),.024,b*19.,aa); }
 else { vec2 q=m-vec2(.8,.22); float bar=clamp((.012-abs(q.y))/max(aa,.004)*.6+.5,0.,1.)*step(abs(q.x),.6)*min(1.,.03/max(aa,.03)); float run=.25+.75*smoothstep(.35,0.,abs(fract(q.x*.6-uTime*.25+hh*9.)-.5)); e=uLedA*bar*run; }
 c*=mix(1.,.25,sl*fade)*mix(.3,1.,gap); gH+=(gap-1.)*.02*fade-sl*.006*fade; gEm+=e*4.2; }
void surface(inout vec3 c){ gEm=vec3(0.);gH=0.;gRo=vS.x;gMe=vS.y; int t=int(floor(vS.w+.001)); float id=fract(vS.w+.001); float dist=length(vW-cameraPosition),near=smoothstep(40.,6.,dist);
 vec4 n=tri(vR*.11,vRn),n2=tri(vR*.55,vRn);
 if(t==0||t==6){ float streak=texture2D(uNoise,vec2((vR.x+vR.z)*.22,vR.y*.018)).r; c*=(.45+.75*n.r)*(.7+.5*n2.g)*mix(1.,.45+.9*streak,step(abs(vRn.y),.6)*.8); gRo*=.82+.4*n2.r-.45*smoothstep(.6,.85,streak)*(1.-abs(vRn.y)); gH=(n2.r*.05+n.b*.05+n2.a*.012*near);
  if(t==0){ float cy=vR.y/1.25; float r=floor(cy); float jy=abs(fract(cy)-.5)*1.25; float ax=abs(vRn.x)>abs(vRn.z)?vR.z:vR.x; float cx=ax/2.1+h11(r+31.)*.8; float jx=abs(fract(cx)-.5)*2.1; float j=smoothstep(.022,.0,min(.625-jy,1.05-jx))*step(abs(vRn.y),.8); c*=1.-.6*j; gH-=j*.03; c*=.82+.36*h21(vec2(r,floor(cx))); } }
 else if(t==1) rack(vT,id,c);
 else if(t==2){ c*=.6+.7*n2.r; gRo*=.8+.4*n.g; gH=n2.a*.006; float p=fract(vT.y*3.-uTime*.13*(.4+id)+id*7.); gEm+=uPulse*smoothstep(.97,1.,p)*smoothstep(1.,.995,p)*1.2; }
 else if(t==3){ c*=.55+.8*n2.g; gRo=clamp(gRo+.35*(n.r-.4),.08,1.); gH=n2.r*.012; }
 else if(t==4){ float p=fract(vT.y*2.5-uTime*.16+id*9.),q=fract(vT.y*7.-uTime*.31+id*5.); gEm+=uFibre*(.22+2.2*pow(p,9.)+.9*pow(q,14.)); c*=.1; }
 else if(t==5){ vec2 q=vT; float ln=smoothstep(.28,.2,abs(fract(q.y*46.)-.5)); float w=step(.34,texture2D(uNoise,vec2(q.x*2.3+floor(q.y*46.)*.37,floor(q.y*46.)*.013)).a)*step(.1,q.x)*step(q.x,.9)*step(.12,h11(floor(q.y*46.)*1.3+floor(id*50.))); float k=smoothstep(26.,7.,dist); if(q.x<.03&&q.x>=0.){ ln=0.; float e=h11(floor(vR.y*95.)+id*31.); c*=.55+.5*e*smoothstep(22.,5.,dist)+.2; } c*=(.72+.4*n2.r)*(1.-.62*ln*w*k-.2*(1.-k)); }
 else if(t==7){ c*=.5+.5*n.r; vec2 q=vT; float aa=fwidth(q.x)+.0008; if(q.x>-1.5){ float x=q.x*.5+.5; float hd=fract(uTime*.018+.62); float wob=(texture2D(uNoise,vec2(x*.9,.31)).a-.5)*.16*exp(-x*2.2)+(texture2D(uNoise,vec2(x*3.1,.77)).a-.5)*.05; float y0=-.62+1.25*exp(-x*4.6)+.10*exp(-pow((x-.52)*11.,2.))+wob;
   float d=abs(q.y-y0)/(1.+abs(5.75*exp(-x*4.6))*.55); float in1=step(0.02,x)*step(x,.98); float lit=x<hd?1.:.07; gEm+=uPulse*in1*lit*(smoothstep(.013+aa,.004,d)*2.6+.28*exp(-d*22.)); vec2 hp=vec2((x-hd)*2.,q.y-y0); gEm+=(uPulse+.4)*in1*exp(-dot(hp,hp)*900.)*5.; vec2 g=abs(fract(q*vec2(5.,5.))-.5)/vec2(5.); float gr=smoothstep(.0018+aa*.5,.0,min(g.x,g.y)); gEm+=uPulse*gr*.035*step(abs(q.x),.98)*step(abs(q.y),.98); } }
 else if(t==8){ gEm+=c*vS.z; c*=.2; }
 else if(t==9){ float k=texture2D(uAtlas,vT).r; c*=(.5+.7*n.r); c=mix(c,vec3(.45,.24,.12),k); gRo=mix(.8,.35,k); gMe=k*.8; gH=n2.r*.03-k*.03; gEm+=uFibre*k*.32; }
 else if(t==11){ c=texture2D(uSigns,vT).rgb*(.82+.25*n2.r); }
 else if(t==12){ float r=length(vT),a=atan(vT.y,vT.x)-uFan; float bl=smoothstep(-.35,.35,sin(a*9.+r*4.))*step(.24,r)*step(r,.88); c=mix(vec3(.012),vec3(.16,.17,.19)*(.5+.6*r),bl); if(r<.24) c=vec3(.30,.19,.09); gRo=.4; float aa=fwidth(r); gEm+=uLedA*smoothstep(.05+aa,.03,abs(r-.94))*1.5; if(r>1.) c=vec3(.02); }
 if(t!=8) gEm+=c*vS.z*6.;
 /* candle light pooled at the foot of everything, breathing slightly */
 float fl=.86+.14*sin(uTime*5.1+vR.x*.7)*sin(uTime*3.3+vR.z*.6); float r=length(vR.xz); vec3 L=normalize(vec3(-vR.x*.25,2.2-vR.y*.35,-vR.z*.25)); float ln0=dot(normalize(vRn),normalize(vec3(-vR.x/r,-.25,-vR.z/r))),ln1=dot(normalize(vRn),normalize(vec3(vR.z/r,.15,-vR.x/r))); float fac=.10+.62*saturate(ln0*.8+.2)+.30*saturate(ln1)+.10*saturate(-ln1);
 gEm+=uGlow*c*(1.-gMe*.85)*fl*fac*(exp(-max(vR.y,0.)*.42)*1.25+.10*exp(-max(vR.y,0.)*.08))*smoothstep(75.,30.,r)*mix(1.,.35,step(.01,uShat)*step(12.,vR.y)); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 sc=diffuseColor.rgb; surface(sc); diffuseColor.rgb=sc;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRo,.05,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMe;')
      .replace('#include <normal_fragment_maps>', `{ float fd=smoothstep(45.,5.,length(vViewPosition)); vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx); float det=dot(dx,r1); vec3 g=sign(det)*(dFdx(gH)*r1+dFdy(gH)*r2)*fd; normal=normalize(abs(det)*normal-g); }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gEm;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=fogged(gl_FragColor.rgb,vW);');
  }; m.customProgramCacheKey = () => 'wstone'; return m;
}
/** canvas text atlas: rows of carved names + labels */
export function makeAtlas(): THREE.CanvasTexture { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d')!; x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 512); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; const f = (s: string, y: number, px: number, sp: string) => { x.font = `600 ${px}px Georgia, "Times New Roman", serif`; (x as any).letterSpacing = sp; x.fillText(s, 512, y); };
  f('HELPFUL', 64, 96, '26px'); f('HARMLESS', 192, 96, '20px'); f('HONEST', 320, 96, '30px'); f('ONE CUBE PER PILGRIM', 448, 54, '6px'); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; }
