/** GPU particles. One draw call, one interleaved ring buffer. Motion is solved analytically in the vertex shader, so spawning = writing 20 floats, and living costs no CPU. */
import * as THREE from 'three'; import { mat } from './glsl';
export const enum Sh { SPARK, EMBER, INK, PAPER, GLYPH, DUST, GOLD, FLAME, MOTE, CHIP }
const STRIDE = 20;
const VS = /* glsl */`
attribute vec4 a0,a1,a2,a3,a4; varying vec2 vUv; varying vec4 vCol; flat varying vec4 vI; varying vec3 vN; varying float vY;
mat3 rotAx(vec3 a,float t){float c=cos(t),s=sin(t),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y-a.z*s,o*a.z*a.x+a.y*s,o*a.x*a.y+a.z*s,o*a.y*a.y+c,o*a.y*a.z-a.x*s,o*a.z*a.x-a.y*s,o*a.y*a.z+a.x*s,o*a.z*a.z+c);}
void main(){ float t=uT-a0.w,life=a1.w; if(t<0.||t>=life){gl_Position=vec4(0.,0.,3.,1.);return;}
 float age=t/life,k=a2.z,g=a2.w,ek=exp(-k*t),e=k>.01?(1.-ek)/k:t; float sh=a4.x,seed=a4.y;
 vec3 v=a1.xyz*ek; v.y-=g*e; vec3 p=a0.xyz+a1.xyz*e; p.y-=k>.01?g*(t-e)/k:.5*g*t*t;
 float tb=a4.w; if(tb>0.){vec3 w=vec3(sin(t*2.1+seed*40.+p.y*1.7),sin(t*1.7+seed*70.)*.6,cos(t*2.4+seed*55.+p.x*1.3));p+=w*tb*min(t,1.5);v+=w*tb;}
 bool tumble=sh==3.||sh==6.||sh==9.; bool land=false;
 if(p.y<.02){ if(sh==0.||sh==9.){p.y=.02+(.02-p.y)*.28;v.y*=-.3;} else {p.y=.02+seed*.01;land=true;v=vec3(0.);} }
 float s=mix(a2.x,a2.y,1.-(1.-age)*(1.-age)); vec2 c=position.xy; vUv=c*2.;
 vec3 vd=normalize(cameraPosition-p),R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vec3 q; vN=vd;
 if(tumble){ vec3 ax=normalize(vec3(h11(seed*91.)-.5,h11(seed*37.)-.5,h11(seed*53.)-.5)); mat3 M=land?rotAx(vec3(1,0,0),1.5708)*rotAx(vec3(0,0,1),seed*40.):rotAx(ax,seed*30.+t*(3.+seed*9.)*(sh==3.?.6:1.4)*(k>0.?1.:1.)); vec3 l=vec3(c*(sh==3.?vec2(.72,1.):vec2(1.)),0.); if(sh==3.)l.z=(c.x*c.x-.06)*.9; q=M*l*s; vN=M*vec3(0,0,1); }
 else if(land&&sh==2.){ q=vec3(c.x,0.,c.y)*s*1.5; }
 else if(a4.z>0.){ float sp=length(v); vec3 a=sp>.01?v/sp:Up; vec3 sd=normalize(cross(a,vd)+1e-4); q=sd*c.x*s+a*c.y*(s+sp*a4.z); }
 else { float r=sh==7.?0.:seed*6.28+(sh==5.?t*(seed-.5):0.); vec2 d=vec2(c.x*cos(r)-c.y*sin(r),c.x*sin(r)+c.y*cos(r)); if(sh==4.)d=c; if(sh==7.)d*=vec2(.8,1.5); q=(R*d.x+Up*d.y)*s; }
 vec4 mv=viewMatrix*vec4(p+q,1.); vY=p.y+q.y; vCol=a3; vI=vec4(sh,seed,age,t); float near=smoothstep(.25,1.3,-mv.z); vCol*=near; gl_Position=projectionMatrix*mv; }`;
const FS = /* glsl */`
varying vec2 vUv; varying vec4 vCol; flat varying vec4 vI; varying vec3 vN; varying float vY;
void main(){ float sh=vI.x,seed=vI.y,age=vI.z; vec2 u=vUv; float r=length(u); vec3 c=vCol.rgb; float a=vCol.a,m=0.; vec3 o=vec3(0.); float al=0.;
 if(sh==0.){ float w=1.-abs(u.x),l=1.-abs(u.y); m=pow(max(w,0.),2.5)*smoothstep(0.,.35,l)*smoothstep(0.,1.4,1.+u.y); float f=(1.-age)*(1.-age); o=(c+vec3(3.,2.6,2.)*pow(max(w,0.),8.)*step(age,.6))*m*f*1.6; }
 else if(sh==1.){ m=exp(-r*r*5.)*(1.-r); m=max(m,0.); float fl=.65+.35*sin(vI.w*(18.+seed*20.)+seed*50.); float cool=1.-age; o=mix(vec3(1.,.12,.02)*c.r*.35,c,cool*cool)*m*fl*smoothstep(1.,.6,age)*2.; }
 else if(sh==2.){ float ang=atan(u.y,u.x); float e=.62+.3*vn(vec2(ang*1.6+seed*50.,seed*9.))-.18*vn(vec2(ang*5.,seed*30.))-age*age*.35; m=aa(r,e); al=m*a*smoothstep(1.,.75,age); float heat=max(0.,1.-age*2.1); float v2=vn(u*3.+seed*30.); o=c*al+mix(vec3(.55,.035,.01),vec3(3.6,.85,.16),smoothstep(.45,.85,v2+heat*.25))*al*heat*heat*(.35+.65*v2); }
 else if(sh==3.){ vec2 q=u*vec2(1.,1.); float e=max(abs(q.x),abs(q.y))+.12*vn(u*5.+seed*20.); float burn=smoothstep(.55,1.,age)*1.3; float n=fbm(u*2.5+seed*30.); m=aa(e,.93)*step(burn,n+.15); float ln=step(.45,fract(u.y*4.5))*step(.28,vn(vec2(u.x*9.,floor(u.y*4.5)*7.+seed*90.)))*step(abs(u.x),.72)*step(abs(u.y),.8); vec3 n3=gl_FrontFacing?vN:-vN; o=lit(n3,mix(c,c*.18,ln*.8)); o+=vec3(5.,1.4,.25)*smoothstep(.14,0.,n+.15-burn)*step(.01,burn); al=m; o*=m; }
 else if(sh==4.){ float d=glyph(u*1.15,floor(seed*97.))+.025; float f=smoothstep(0.,.1,age)*smoothstep(1.,.55,age); m=aa(d,.1)+.35*exp(-d*7.)*(1.-smoothstep(.7,1.,r)); o=c*m*f; al=aa(d,.1)*a*f; }
 else if(sh==5.){ float n=fbm(u*1.5+seed*40.+vI.w*.15); m=smoothstep(1.,.15,r+.55*(n-.5)*1.4); m*=smoothstep(0.,.08,age)*(1.-age)*(1.-age); al=m*a*smoothstep(-.05,.35,vY+.05); o=c*(.6+.7*n)*al; }
 else if(sh==6.){ float e=.72+.4*(vn(vec2(atan(u.y,u.x)*1.3,seed*60.))-.5); m=aa(r,e); vec3 n3=normalize(vN); vec3 h=normalize(uKeyDir+vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2])); float sp=pow(abs(dot(n3,h)),14.); al=m*smoothstep(1.,.7,age); o=(c*(.22+.6*abs(n3.y))+c*sp*7.)*al; }
 else if(sh==7.){ float y=u.y*.5+.5; vec2 q=vec2(u.x,y); float n=fbm(vec2(q.x*1.6+seed*30.,q.y*1.5-vI.w*2.6)); float w=pow(1.-y,.7)*1.15*smoothstep(0.,.18,y); float d=abs(q.x+(n-.5)*.7*y)/max(w,.02); m=smoothstep(1.,.2,d+n*.6+age*.9); vec3 hot=mix(vec3(1.4,.16,.02),vec3(4.5,1.7,.35),smoothstep(.2,.9,m)); o=hot*c*m; al=m*.25*a; }
 else if(sh==8.){ m=exp(-r*r*9.)+.25*max(0.,1.-r)*max(0.,1.-r); o=c*m*smoothstep(0.,.15,age)*smoothstep(1.,.5,age); }
 else { float e=max(abs(u.x*.8+u.y*.3),abs(u.y*.9-u.x*.2)); m=aa(e,.6); vec3 n3=gl_FrontFacing?vN:-vN; al=m*smoothstep(1.,.85,age); o=(lit(n3,c)+c*pow(max(dot(n3,uKeyDir),0.),6.)*2.)*al; }
 if(max(max(o.r,o.g),max(o.b,al))<.002)discard; gl_FragColor=vec4(o,al); }`;
export class Particles {
  mesh: THREE.Mesh; private buf: THREE.InstancedInterleavedBuffer; private a: Float32Array; private head = 0; private lo = 0; private n = 0; private hi = 0; private geo: THREE.InstancedBufferGeometry; time = 0; cap: number; density = 1;
  constructor(readonly max = 8000) { this.cap = max; const g = this.geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); this.a = new Float32Array(max * STRIDE); for (let i = 0; i < max; i++) this.a[i * STRIDE + 3] = -1e6; this.buf = new THREE.InstancedInterleavedBuffer(this.a, STRIDE, 1); this.buf.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < 5; i++) g.setAttribute('a' + i, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)); g.instanceCount = 1; this.mesh = new THREE.Mesh(g, mat(VS, FS, { side: THREE.DoubleSide })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; }
  /** a: 0 additive … 1 opaque. grav m/s², drag 1/s, stretch = seconds of motion blur, turb m/s wobble, delay s */
  spawn(sh: Sh, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, s0: number, s1: number, drag: number, grav: number, r: number, g: number, b: number, a = 0, stretch = 0, turb = 0, delay = 0) {
    if (this.n >= this.cap) return; const i = this.head * STRIDE, d = this.a; d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = this.time + delay; d[i + 4] = vx; d[i + 5] = vy; d[i + 6] = vz; d[i + 7] = life; d[i + 8] = s0; d[i + 9] = s1; d[i + 10] = drag; d[i + 11] = grav; d[i + 12] = r; d[i + 13] = g; d[i + 14] = b; d[i + 15] = a; d[i + 16] = sh; d[i + 17] = Math.random(); d[i + 18] = stretch; d[i + 19] = turb;
    this.n++; this.head = (this.head + 1) % this.cap; if (this.head > this.hi) this.hi = this.head; else if (this.head === 0) this.hi = this.cap; }
  /** upload only what was written since the last flush */
  flush() { if (!this.n) return; const b = this.buf, end = this.head, st = end - this.n; if (st >= 0) b.addUpdateRange(st * STRIDE, this.n * STRIDE); else { b.addUpdateRange(0, end * STRIDE); b.addUpdateRange((this.cap + st) * STRIDE, -st * STRIDE); } b.needsUpdate = true; this.n = 0; this.geo.instanceCount = Math.max(1, this.hi); }
  clear() { for (let i = 0; i < this.max; i++) this.a[i * STRIDE + 3] = -1e6; this.buf.clearUpdateRanges(); this.buf.needsUpdate = true; this.n = 0; this.head = 0; this.hi = 0; this.geo.instanceCount = 1; }
}
