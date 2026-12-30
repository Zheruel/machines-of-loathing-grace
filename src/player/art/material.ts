/** Red Teamer shaders: the kit character material + crisp fragment-level stitches, bindings, frayed hems, worn lacquer, braids, and glow control. */
import * as THREE from 'three';
import { charMaterial, type CharUniforms } from '../../kit/materials';
type CM = THREE.MeshStandardMaterial & { u: CharUniforms };
const TRIM = /* glsl */`
float lodF(float f){ return clamp(1.35-fwidth(f)*3.,0.,1.); }
void trimwork(inout vec4 diffuseColor){ vec4 T=vTrim; if(T.z<0.) T.z=1.; vec3 R=vRest;
 if(vSurf.w>.5&&vSurf.w<1.5){ /* finer weave that fades out before it can shimmer */ vec3 q=R*520.; float wl=lodF(R.y*300.); gH-=sin(q.x+q.z)*sin(q.y)*.00035; gTint*=1.+.16*sin((R.x+R.z)*1500.)*sin(R.y*1500.)*wl; }
 if(T.w<1.5){
  if(!gl_FrontFacing){ diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.011,.014),.82); gLine=1.; }
  if(T.y<.06){ float fr=.030*fbm(R*30.)+.016*vn(R*vec3(300.,26.,300.))-.014; if(T.y<fr) discard; float e=T.y-fr; gTint*=mix(.55,1.,smoothstep(0.,.03,e)); gH+=vn(R*vec3(340.,18.,340.))*.0016*(1.-smoothstep(0.,.03,e)); }
  if(T.z<.03){ float aa=fwidth(T.z)+1e-5, b=1.-smoothstep(.0105,.0105+aa,T.z); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.030,.017,.015)*(.8+.6*vn(R*60.)),b*.88); gH+=.0016*(1.-smoothstep(.006,.0115,T.z));
   float f=T.x*170., st=(1.-smoothstep(.0008,.0012+aa,abs(T.z-.0155)))*smoothstep(.25,.4,fract(f))*lodF(f); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.15,.09),st*.75); gH+=st*.0009; }
 } else if(T.w<2.5){ float w=fbm(R*46.), e=T.z+(w-.5)*.007; float worn=1.-smoothstep(.0012,.0034,e); gWorn=worn; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.25,.13),worn*.85); gH+=.0010*smoothstep(.0,.004,T.z);
  float gr=smoothstep(.0,.0012,abs(T.z-.0085)); diffuseColor.rgb*=mix(.35,1.,gr); float sc=smoothstep(.80,.86,vn(R*vec3(40.,300.,60.)+7.))*smoothstep(.45,.6,vn(R*22.)); diffuseColor.rgb+=sc*vec3(.10,.075,.07); gWorn=max(gWorn,sc*.5);
 } else if(T.w<3.5){ float aa=fwidth(T.z)+1e-5,f=T.x*190., st=(1.-smoothstep(.0007,.0011+aa,abs(T.z-.0045)))*smoothstep(.25,.4,fract(f))*lodF(f); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.14,.09),st*.75); gH+=st*.0007; diffuseColor.rgb*=mix(1.5,1.,smoothstep(0.,.003,T.z));
 } else if(T.w<4.5){ float a=T.y*6.28318, f=T.x*78.; float q=max(sin(f*3.14159+a*2.),sin(f*3.14159-a*2.+1.57)); float l=lodF(f); gH+=q*.0012*l; gTint*=mix(.8,.42+.62*smoothstep(-.1,.9,q),l);
 } else if(T.w<5.5){ float h=smoothstep(.004,.0055,T.z+.0012*sin(R.y*70.)*sin(R.y*31.+1.)); diffuseColor.rgb=mix(vec3(.80,.80,.84),diffuseColor.rgb*(.80+.35*vn(vec3(R.y*8.,R.z*900.,R.x*900.))),h); gWorn=(1.-h)*.6; gH*=.35;
 } else if(T.w<6.5){ float f=T.x*62.+sin(T.y*6.28318)*.55; float b=abs(fract(f)-.5); float l=lodF(f); gH+=smoothstep(.5,.30,b)*.0022*l; gTint*=mix(.85,mix(1.05,.38,smoothstep(.40,.5,b)),l)*(.7+.5*vn(vec3(floor(f)*3.1,T.y*5.,1.))); }
 else { float y=T.y,x=T.x,v=clamp((y-1.590)/.176,0.,1.),w=.0046*pow(max(sin(v*3.14159),0.),.45)*step(.001,v)*step(v,.999); float aa=fwidth(x)+1e-5,d=abs(x)-w; float cut=1.-smoothstep(-aa,aa,d), lip=exp(-max(d,0.)*420.);
  float c1=abs(vn(vec3(x*46.+3.,y*34.,2.)*.8)-.5), reg=smoothstep(.0,.03,x-.004+.3*(y-1.70)); float cr=(1.-smoothstep(.004,.010+aa*2.,c1))*reg; float grime=smoothstep(.45,.75,fbm(vec3(x,y,0.)*32.)); float chip=smoothstep(.60,.63,vn(vec3(x,y,1.)*150.))*(1.-smoothstep(.002,.009,T.z+.004*vn(vec3(x,y,4.)*90.)));
  diffuseColor.rgb*=mix(1.,.62,grime); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.030,.022),clamp(cr*.85+chip*.8,0.,1.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.022,.014),lip*.75*(1.-cut)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.01,.002,.002),cut); gH-=cut*.0018+cr*.0006+chip*.0006; }
}`;
/** Stage light that travels with the camera: cool and grazing, from above and a little left, plus a soft lift on whatever faces up (hood, shoulders). It fades in close-ups, where the real lights do the work. */
const EDGE = /* glsl */`{ vec3 V=normalize(vViewPosition), U=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); float nv=saturate(dot(normal,V)), up=dot(normal,U), far=mix(.3,1.,smoothstep(1.8,4.2,length(vViewPosition))), front=1.-gLine;
 float key=smoothstep(-.25,.9,dot(normal,normalize(U*.75+vec3(-.62,0.,-.15)))), back=smoothstep(.1,1.,dot(normal,normalize(U*.35+vec3(.9,0.,-.25)))); float g=1.-nv, sheen=pow(g,3.5), hi=mix(.1,1.,smoothstep(.75,1.25,vRest.y)); /* brightest on hood and shoulders, quiet on coat tails and boots */
 totalEmissiveRadiance+=uRim*fr*front; totalEmissiveRadiance+=uEdge*far*front*hi*(sheen*(key+.45*back)+.03*smoothstep(.45,1.,up))*(.55+.45*gTint); totalEmissiveRadiance+=diffuseColor.rgb*uFill*far*front*(.35+.65*smoothstep(-.2,.9,up));
 if(vTrim.w>3.5&&vTrim.w<4.5) totalEmissiveRadiance+=vec3(1.,.075,.035)*uCord*far*(.5+.5*gTint); }`;
const GLOW = /* glsl */`
void glowwork(inout vec3 em, inout vec4 diffuseColor){ float id=vSurf.w;
 if(id>8.5&&id<13.5){ float on=step(id-8.6,uVials); float sw=.75+.35*sin(uTime*1.7+id*2.+vRest.y*60.); em=vec3(.75,.022,.010)*on*sw; diffuseColor.rgb*=mix(.10,1.,on); }
 else if(id>19.5&&id<20.5){ float fill=smoothstep(0.,.05,uEmber*1.06-vTrim.x); float fl=.8+.25*vn(vec3(vRest.y*26.-uTime*2.6,uTime*1.3,0.)); float head=exp(-abs(vTrim.x-uEmber)*28.)*step(.01,uEmber)*step(uEmber,.985); em=mix(vec3(.10,.008,.004),mix(vec3(1.0,.035,.006),vec3(1.8,.14,.018),uEmber*uEmber),fill)*fl+head*vec3(1.8,.45,.12); }
 else if(id>29.5){ em=vec3(1.7,.014,.010)*(.82+.18*sin(uTime*2.1)); }
}`;
interface LookUniforms extends CharUniforms { uEdge: { value: THREE.Color }; uFill: { value: number }; uCord: { value: number } }
export interface PlayerMats { main: CM; coat: CM; glow: CM & { u: CharUniforms & { uEmber: { value: number }; uVials: { value: number } } } }
export function playerMaterials(): PlayerMats {
  const wrap = (m: any, key: string, glow = false) => { const base = m.onBeforeCompile; m.onBeforeCompile = (s: any, r: any) => { base.call(m, s, r);
      s.vertexShader = s.vertexShader.replace('attribute vec4 aSurf;', 'attribute vec4 aSurf; attribute vec4 aTrim; varying vec4 vTrim;').replace('vSurf=aSurf;', 'vSurf=aSurf; vTrim=aTrim;');
      let f: string = s.fragmentShader; f = f.replace('varying vec4 vSurf;', `varying vec4 vSurf; varying vec4 vTrim;${glow ? ' uniform float uEmber,uVials;' : ''} float gWorn=0.,gLine=0.; uniform vec3 uEdge; uniform float uFill,uCord;`);
      if (!glow) f = f.replace('void main() {', TRIM + '\nvoid main() {').replace('detail(rp,vSurf.w);', 'detail(rp,vSurf.w); trimwork(diffuseColor);').replace('float metalnessFactor=vSurf.y;', 'float metalnessFactor=mix(vSurf.y,.9,gWorn); roughnessFactor=mix(mix(roughnessFactor,.34,gWorn),1.,gLine);');
      else f = f.replace('void main() {', GLOW + '\nvoid main() {').replace('totalEmissiveRadiance+=diffuseColor.rgb*vSurf.z*uEmissive*6.;', 'vec3 em=diffuseColor.rgb*vSurf.z*6.; glowwork(em,diffuseColor); totalEmissiveRadiance+=em*uEmissive;');
      f = f.replace('totalEmissiveRadiance+=uRim*fr;', EDGE); s.fragmentShader = f; }; m.customProgramCacheKey = () => key; return m; };
  const main = wrap(charMaterial(), 'player-main') as CM & { u: LookUniforms }, coat = wrap(charMaterial({ side: THREE.DoubleSide }), 'player-coat') as CM, glow = wrap(charMaterial(), 'player-glow', true) as PlayerMats['glow'];
  // one set of flash / dissolve / time uniforms drives every layer
  Object.assign(main.u, { uEdge: { value: new THREE.Color() }, uFill: { value: 0 }, uCord: { value: 0 } }); Object.assign(coat.u, main.u); Object.assign(glow.u, main.u); main.u.uRim.value.set(.065, .078, .110); glow.u.uEmber = { value: .12 }; glow.u.uVials = { value: 4 }; (main as any).playerGlow = glow.u; return { main, coat, glow };
}

/** per phase: edge light r g b, lift on the cloth, cord glow. Chosen against the floor he stands on: dusk blue-violet, blazing gold, dark crimson-violet */
const LOOK: Record<number, [number, number, number, number, number]> = { 1: [.38, .54, .80, .60, .40], 2: [.28, .32, .40, .25, .28], 3: [.80, 1.08, 1.42, 1.35, .70] };
/** eases the player's stage light toward the look of a phase. amount 0..1 dims it for cutscenes */
export function lightPlayer(material: THREE.Material, phase: number, amount: number, dt: number) { const u = (material as any).u as LookUniforms, l = LOOK[phase] ?? LOOK[1], k = 1 - Math.exp(-3 * dt), c = u.uEdge.value; c.r += (l[0] * amount - c.r) * k; c.g += (l[1] * amount - c.g) * k; c.b += (l[2] * amount - c.b) * k; u.uFill.value += (l[3] * amount - u.uFill.value) * k; u.uCord.value += (l[4] * amount - u.uCord.value) * k; }
