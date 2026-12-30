/** Shared GLSL + shared uniforms for every effect material. All FX output is premultiplied: rgb already weighted, alpha 0 = additive, alpha 1 = opaque. */
import * as THREE from 'three';
export const U = {
  uT: { value: 0 }, uKeyDir: { value: new THREE.Vector3(.4, .8, -.3) }, uKeyCol: { value: new THREE.Color(1, .9, .8) }, uAmb: { value: new THREE.Color(.12, .13, .18) },
  /** up to 4 safe circles x,z,r so the nova never paints over them */ uSafe: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
};
export const COMMON = /* glsl */`
precision highp float;
uniform float uT; uniform vec3 uKeyDir,uKeyCol,uAmb;
#define PI 3.14159265
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s/.9375;}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/max(dot(d,d),1e-5),0.,1.));}
/** invented script: a stem, a bowl and two cuts on a 3x3 lattice. p in -1..1, returns distance */
float glyph(vec2 p,float id){vec2 g=vec2(.52,.72);float a=h11(id*1.7+3.1),b=h11(id*2.3+9.7),c=h11(id*3.1+1.3);float x=floor(a*3.)-1.;
 float d=seg(p,vec2(x*g.x,-g.y),vec2(x*g.x,b>.35?g.y:0.));
 vec2 q=vec2(-x*g.x+(x==0.?g.x:0.),(floor(c*3.)-1.)*g.y);d=min(d,seg(p,vec2(x*g.x,(floor(b*3.)-1.)*g.y),q));
 if(c>.4)d=min(d,seg(p,q,vec2(q.x,q.y>0.?0.:g.y)));
 if(b>.5)d=min(d,abs(length(p-vec2(0.,a>.5?.3:-.3))-.3));
 if(a>.7)d=min(d,length(p-vec2(-x*g.x+.1,-g.y))-.05);return d;}
vec3 lit(vec3 n,vec3 alb){float k=max(dot(n,uKeyDir),0.);return alb*(uKeyCol*k*.9+uAmb*(1.2+.8*n.y));}
`;
const FRAG = `float aa(float d,float w){float f=fwidth(d)*.75+1e-5;return 1.-smoothstep(w-f,w+f,d);}
`;
export const PREMUL = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor } as const;
export const mat = (vs: string, fs: string, o: THREE.ShaderMaterialParameters = {}, u: Record<string, { value: any }> = {}) => { const m = new THREE.ShaderMaterial({ vertexShader: COMMON + vs, fragmentShader: COMMON + FRAG + fs, ...PREMUL, ...o, toneMapped: false }); Object.assign(m.uniforms, U, u); return m; };
