/** Fire-and-forget instanced quads: stars, rings, slashes, cracks, ripples. Two draw calls (ground decals below, flashes above). Same idea as particles: written once, animated on the GPU. */
import * as THREE from 'three'; import { mat } from './glsl';
export const enum St { STAR, RING, CRACK, SLASH, SPLAT, GLOW, STAR2, SHATTER, CAGE, RIPPLE, BAR, SCORCH, GLYPHRING, /** star with an open middle */ STARH }
const STRIDE = 20;
const VS = /* glsl */`
attribute vec4 a0,a1,a2,a3,a4; varying vec2 vUv; varying vec3 vCol; flat varying vec4 vI; flat varying vec2 vS; varying float vA;
void main(){ float t=uT-a0.w,life=a1.w; if(t<0.||t>=life){gl_Position=vec4(0.,0.,3.,1.);return;} float age=t/life; float e=1.-pow(1.-age,3.); float s=mix(a2.x,a2.y,e); vec2 c=position.xy; vUv=c*2.;
 vec3 p=a0.xyz,q; float mode=a4.y; float ca=cos(a4.x),sa=sin(a4.x); vec2 d=vec2(c.x*ca-c.y*sa,c.x*sa+c.y*ca);
 if(mode==1.){ q=vec3(d.x,0.,d.y)*s; }
 else { vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
  if(mode==2.){ vec3 vd=normalize(cameraPosition-p),a=normalize(a1.xyz),sd=normalize(cross(a,vd)+1e-4); q=a*c.y*s+sd*c.x*s*a4.z; } else q=(R*d.x+Up*d.y)*s; p+=normalize(cameraPosition-p)*min(a4.w,length(cameraPosition-p)*.5); }
 vCol=a3.rgb; vA=a3.a; vI=vec4(a2.z,a2.w,age,t); vS=vec2(s*.5,life); gl_Position=projectionMatrix*viewMatrix*vec4(p+q,1.); }`;
const FS = /* glsl */`
varying vec2 vUv; varying vec3 vCol; flat varying vec4 vI; flat varying vec2 vS; varying float vA;
float ray(vec2 u,float w){return w/(abs(u.x)*90.*(1.+abs(u.y)*2.)+w)*pow(max(0.,1.-abs(u.y)),2.);}
void main(){ float k=vI.x,seed=vI.y,age=vI.z; vec2 u=vUv; float r=length(u),an=atan(u.y,u.x); vec3 o=vec3(0.); float al=0.; float f=1.-age;
 if(k==0.||k==6.||k==13.){ vec2 v=mat2(.7071,-.7071,.7071,.7071)*u; float m=ray(u,1.)+ray(u.yx,1.); m+=.5*(ray(v*1.9,.8)+ray(v.yx*1.9,.8)); m=min(m,1.6); float c=exp(-r*r*190.)*.8;
  if(k==13.){ m*=smoothstep(.10,.42,r); c=0.; }
  if(k==6.){ for(int i=0;i<3;i++){float a=.39+float(i)*.7854+(i>1?.4:0.);vec2 w=mat2(cos(a),-sin(a),sin(a),cos(a))*u;m+=.35*(ray(w*1.4,.7)+ray(w.yx*1.4,.7));} c*=.9; }
  o=(vCol*m*1.3+(vCol*.6+vec3(2.2))*c)*f*f; o*=smoothstep(1.,.8,r); }
 else if(k==1.){ float w=mix(.10,.006,sqrt(age)); float n=vn(vec2(an*3.+seed*20.,seed*9.))*.5+.5*vn(vec2(an*9.,seed*30.)); float d=abs(r-(.97-w)); float m=smoothstep(w,0.,d)*smoothstep(0.,.35,n+.55-age); float edge=smoothstep(.02,0.,abs(r-.96)); float ac=abs(an),br=smoothstep(.30,.62,vn(vec2(ac*2.4+seed*40.,seed*9.))+.32-age*.5); m*=br; o=vCol*(m*.45+edge*.75*br)*f*f*step(r,.99); al=vA*m*f*f; }
 else if(k==2.||k==11.){ float n=11.,cx=an/(2.*PI)*n+seed*7.,id=floor(cx); float h=h11(id+seed*77.),len=.45+.55*h; float dA=(fract(cx)-.5-(h-.5)*.5)*2.*PI/n+(vn(vec2(r*9.+id*13.,seed*40.))-.5)*.55*smoothstep(0.,.5,r)+(vn(vec2(r*34.,id*7.))-.5)*.12; float w=.028*min(1.,.35+.9/max(vS.x,.1))*(1.-r/len)*step(r,len); float d=abs(dA)*r-w; 
  float rr=.33+.2*(vn(vec2(an*2.,seed*9.))-.5); float d2=abs(r-rr+(vn(vec2(an*9.,3.))-.5)*.08)-.008*step(.5,h); float cr=max(1.-smoothstep(-.004,.01,d),(1.-smoothstep(-.004,.008,d2))*step(.45,h)); cr=max(cr,smoothstep(.11,.05,r+.05*vn(u*14.)));
  float fade=smoothstep(1.,.7,age); float grow=step(r,min(1.,vI.w*14.)); float heat=exp(-vI.w*2.6); float dust=smoothstep(1.,.1,r+.4*fbm(u*4.+seed*9.))*.45; al=max(cr*.85,dust)*fade*grow; o=vec3(.012,.01,.014)*al+vCol*cr*heat*grow*(1.-r*.6); }
 else if(k==3.){ float x=u.y,y=u.x+.35*(x*x-.3)*(seed>.5?1.:-1.); float wip=smoothstep(-1.,-.2,x+2.6*min(1.,vI.w/ .06)-1.7); float w=.42*pow(max(0.,1.-x*x),1.6)*(1.-age*.75); float br=vn(vec2(x*3.+seed*20.,y*38.)); float d=abs(y)/max(w,.001); float core=smoothstep(.35,0.,d); float ink=smoothstep(1.,.8,d+br*.55*(.3+age)); o=vCol*core*f*f*wip*2.2+vCol*.5*smoothstep(.12,0.,abs(d-.85))*ink*f*f*wip; al=ink*vA*f*wip*(1.-core); }
 else if(k==4.){ float e=.4+.35*vn(vec2(an*2.5+seed*30.,seed))+.25*pow(vn(vec2(an*7.+seed*10.,2.)),2.); float m=aa(r,e); vec2 g=u*6.+seed*20.; vec2 id=floor(g); vec2 h=h22(id); float dd=length(fract(g)-.25-h*.5)-.28*h.x*step(.55,h.y); m=max(m,aa(dd,0.)*step(r,.95)); al=m*vA*smoothstep(1.,.6,age); o=vCol*al+vec3(2.,.4,.08)*m*smoothstep(e-.12,e,r)*exp(-vI.w*4.); }
 else if(k==5.){ float m=max(0.,1.-r); o=vCol*m*m*m*f; }
 else if(k==7.){ float n=26.,cx=an/(2.*PI)*n,id=floor(cx); float h=h11(id+seed*50.),h2=h11(id*3.3+seed); float rr=mix(.42,.62+.3*h,smoothstep(0.,1.,age)); vec2 c=vec2(cos((id+.5)/n*2.*PI+(h2-.5)*age),sin((id+.5)/n*2.*PI+(h2-.5)*age))*rr; vec2 q=u-c; float a=(id+.5)/n*2.*PI+age*(h-.5)*9.; q=mat2(cos(a),-sin(a),sin(a),cos(a))*q; float d=max(abs(q.x)/(.035+.05*h),abs(q.y)/(.05+.02*h2)+abs(q.x)*4.*h); float m=aa(d,1.)*smoothstep(1.,.5,age); float gl=.35+1.8*pow(.5+.5*sin(age*22.*(h+.3)+id*3.),8.); o=vCol*m*gl; al=m*vA; o+=vCol*smoothstep(.02,0.,abs(r-mix(.4,.97,sqrt(age))))*smoothstep(.35,.65,vn(vec2(an*2.5,seed*9.))+.2)*f*f*.6; }
 else if(k==8.||k==12.){ float o1=aa(abs(r-.95),.012)+aa(abs(r-.72),.006); float n=24.,tw=an+(k==8.?uT*.6:-uT*.4),cx=tw/(2.*PI)*n; vec2 g=vec2(fract(cx)-.5,(r-.835)*n/(2.*PI)/.835*1.); float gd=glyph(vec2(g.x,g.y)*2.9,floor(mod(cx,n))+seed*90.); float m=o1+aa(gd,.13)*step(abs(r-.835),.1); float rev=smoothstep(0.,.25,age-fract((an/(2.*PI))+.5)*.25+.1); if(k==8.){ float sp=abs(sin(an*6.)); m+=aa(abs(sp*r),.012)*step(r,.72)*step(.3,r)*.7; } o=vCol*m*rev*smoothstep(1.,.75,age); al=vA*m*rev*smoothstep(1.,.75,age); }
 else if(k==9.){ float d=0.;for(int i=0;i<3;i++){float a=age*1.25-float(i)*.16;if(a>0.&&a<1.)d+=smoothstep(.05,0.,abs(r-a))*(1.-a)*(1.-float(i)*.28);} o=vCol*d*f; }
 else if(k==10.){ float m=exp(-abs(u.x)*9.)*smoothstep(1.,.85,abs(u.y))*smoothstep(0.,.12,age)*smoothstep(1.,.8,age); float core=aa(abs(u.x),.1)*step(abs(u.y),.96); o=vCol*(m*.5+core)*smoothstep(0.,.12,age)*smoothstep(1.,.8,age); }
 if(max(max(o.r,o.g),max(o.b,al))<.002)discard; gl_FragColor=vec4(o,min(al,1.)); }`;
class Layer { mesh: THREE.Mesh; private a: Float32Array; private buf: THREE.InstancedInterleavedBuffer; private head = 0; private geo: THREE.InstancedBufferGeometry; private hi = 1; private dirty = false; until = 0;
  constructor(readonly cap: number, order: number, o: THREE.ShaderMaterialParameters) { const g = this.geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); this.a = new Float32Array(cap * STRIDE); this.buf = new THREE.InstancedInterleavedBuffer(this.a, STRIDE, 1); this.buf.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < 5; i++) g.setAttribute('a' + i, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)); this.clear(); this.mesh = new THREE.Mesh(g, mat(VS, FS, { side: THREE.DoubleSide, ...o })); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; }
  put(time: number, k: St, x: number, y: number, z: number, life: number, s0: number, s1: number, r: number, g: number, b: number, a: number, rot: number, mode: number, dx: number, dy: number, dz: number, aspect: number, push: number) { const i = this.head * STRIDE, d = this.a; d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = time; d[i + 4] = dx; d[i + 5] = dy; d[i + 6] = dz; d[i + 7] = life; d[i + 8] = s0; d[i + 9] = s1; d[i + 10] = k; d[i + 11] = Math.random(); d[i + 12] = r; d[i + 13] = g; d[i + 14] = b; d[i + 15] = a; d[i + 16] = rot; d[i + 17] = mode; d[i + 18] = aspect; d[i + 19] = push; this.head = (this.head + 1) % this.cap; this.hi = Math.max(this.hi, this.head || this.cap); this.dirty = true; this.until = Math.max(this.until, time + life); }
  flush() { if (this.dirty) { this.dirty = false; this.buf.needsUpdate = true; this.geo.instanceCount = this.hi; } }
  clear() { for (let i = 0; i < this.cap; i++) this.a[i * STRIDE + 3] = -1e6; this.buf.needsUpdate = true; this.head = 0; this.hi = 1; this.geo.instanceCount = 1; this.until = 0; } }
export class Stamps { time = 0; ground = new Layer(96, 4, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); air = new Layer(96, 24, {}); private yi = 0;
  /** flat on the floor, s = diameter */
  floor(k: St, x: number, z: number, life: number, s0: number, s1: number, r: number, g: number, b: number, a = 0, delay = 0, y = 0) { this.yi = (this.yi + 1) % 16; this.ground.put(this.time + delay, k, x, y + .012 + this.yi * .0012, z, life, s0, s1, r, g, b, a, Math.random() * 6.28, 1, 0, 1, 0, 1, 0); }
  /** camera facing, pushed towards the camera so bodies do not cut it */
  bill(k: St, p: THREE.Vector3, life: number, s0: number, s1: number, r: number, g: number, b: number, a = 0, rot = 0, push = .6, delay = 0) { this.air.put(this.time + delay, k, p.x, p.y, p.z, life, s0, s1, r, g, b, a, rot, 0, 0, 1, 0, 1, push); }
  /** aligned to a world direction, width = aspect * length */
  axis(k: St, p: THREE.Vector3, d: THREE.Vector3, life: number, s0: number, s1: number, aspect: number, r: number, g: number, b: number, a = 0, push = .6, delay = 0) { this.air.put(this.time + delay, k, p.x, p.y, p.z, life, s0, s1, r, g, b, a, 0, 2, d.x, d.y, d.z, aspect, push); }
  flush(warm: boolean) { this.ground.flush(); this.air.flush(); this.ground.mesh.visible = warm || this.ground.until > this.time; this.air.mesh.visible = warm || this.air.until > this.time; }
  clear() { this.ground.clear(); this.air.clear(); }
}
