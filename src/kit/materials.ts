/** Character/prop PBR material: reads vertex color + aSurf(rough, metal, emissive, tex) and adds procedural micro-detail in rest-pose space. No textures. */
import * as THREE from 'three';
export interface CharUniforms { uFlash: { value: number }; uFlashColor: { value: THREE.Color }; uDissolve: { value: number }; uDissolveColor: { value: THREE.Color }; uEmissive: { value: number }; uTime: { value: number }; uDetail: { value: number }; uRim: { value: THREE.Color } }
export const NOISE = /* glsl */`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
`;
/** see-through window: whatever hangs between the lens and the player thins out around him. xy = player on the view plane at distance 1, z = his view depth (0 = off), w = radius in metres */
export const WINDOW = { value: new THREE.Vector4() };
export function charMaterial(o: { side?: THREE.Side; scale?: number /* detail scale; 1 = human-size */; transparent?: boolean; opacity?: number; env?: number } = {}): THREE.MeshStandardMaterial & { u: CharUniforms } {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side: o.side ?? THREE.FrontSide, opacity: o.opacity ?? 1, envMapIntensity: o.env ?? 1 }) as any;
  if (o.transparent) m.transparent = true; const u: CharUniforms = m.u = { uFlash: { value: 0 }, uFlashColor: { value: new THREE.Color(1, .9, .8) }, uDissolve: { value: 0 }, uDissolveColor: { value: new THREE.Color(4, 1.6, .5) }, uEmissive: { value: 1 }, uTime: { value: 0 }, uDetail: { value: o.scale ?? 1 }, uRim: { value: new THREE.Color(.10, .13, .18) } };
  m.onBeforeCompile = (s: any) => { Object.assign(s.uniforms, u, { uWindow: WINDOW });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSurf; varying vec4 vSurf; varying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf=aSurf; vRest=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vSurf; varying vec3 vRest; uniform float uFlash,uDissolve,uEmissive,uTime,uDetail; uniform vec3 uFlashColor,uDissolveColor,uRim; uniform vec4 uWindow;
${NOISE}
float gH; float gTint;
void detail(vec3 p,float id){ gH=0.; gTint=1.;
 if(id<.5){gH=vn(p*420.)*.00025+vn(p*90.)*.0006;gTint=.9+.2*vn(p*25.);}
 else if(id<1.5){vec3 q=p*520.;gH=(sin(q.x+q.z)*sin(q.y))*.00035+fbm(p*22.)*.004;gTint=.72+.5*fbm(p*14.);}
 else if(id<2.5){float c=vn(p*160.);gH=c*.0012+fbm(p*30.)*.004;gTint=.7+.55*fbm(p*18.);}
 else if(id<3.5){gH=vn(p*vec3(60.,400.,60.))*.0004+smoothstep(.62,.7,vn(p*35.))*-.0012;gTint=.65+.6*fbm(p*20.);}
 else if(id<4.5){gH=fbm(p*vec3(60.,14.,60.))*.006;gTint=.6+.75*fbm(p*16.);}
 else if(id<5.5){gH=fbm(p*28.+fbm(p*9.)*3.)*.009;gTint=.55+.85*fbm(p*11.);}
 else if(id<6.5){gH=vn(p*vec3(240.,30.,240.))*.0022;gTint=.6+.7*vn(p*vec3(160.,18.,160.));}
 else if(id<7.5){gH=fbm(p*9.)*.02;gTint=.6+.7*fbm(p*5.);}
 else if(id<8.5){float l=smoothstep(.2,.4,abs(fract(p.y*55.)-.5))*step(.28,vn(p*vec3(70.,55.,70.)));gH=fbm(p*30.)*.003;gTint=mix(.45,1.,l)*(.8+.3*fbm(p*12.));}
}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nif(uWindow.z>0.){ float wd=length((-vViewPosition.xy/vViewPosition.z-uWindow.xy)*vec2(1.,.72))*uWindow.z/uWindow.w; float wf=smoothstep(1.,.5,wd)*smoothstep(1.,2.,uWindow.z-vViewPosition.z)*.86; if(wf>fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; }\nvec3 rp=vRest/uDetail; detail(rp,vSurf.w); diffuseColor.rgb*=gTint;\nfloat ds=fbm(rp*7.)+.12*vn(rp*60.); if(uDissolve>0.&&ds<uDissolve*1.15) discard;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vSurf.x*(.8+.35*gTint),.05,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vSurf.y;')
      .replace('#include <normal_fragment_maps>', `{ float dist=clamp(1.6-length(vViewPosition)*.045/uDetail,.15,1.); vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx); float det=dot(dx,r1); float hx=dFdx(gH)*uDetail*dist,hy=dFdy(gH)*uDetail*dist; vec3 g=sign(det)*(hx*r1+hy*r2); vec3 bn=abs(det)*normal-g; if(dot(bn,bn)>1e-24) normal=normalize(bn); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 totalEmissiveRadiance+=diffuseColor.rgb*vSurf.z*uEmissive*6.; totalEmissiveRadiance+=uFlashColor*uFlash; float fr=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.); totalEmissiveRadiance+=uRim*fr; if(uFlash>0.){ float fe=1.-saturate(dot(normalize(vViewPosition),normal)); totalEmissiveRadiance+=uFlashColor*uFlash*(mix(.16+diffuseColor.g*.35+1.5*fe*fe,1.,smoothstep(1.,1.7,uFlash))-1.); } /* a hit lights the edges, only a big flash floods */ if(uDissolve>0.) totalEmissiveRadiance+=uDissolveColor*smoothstep(.08,0.,ds-uDissolve*1.15);`);
  }; m.customProgramCacheKey = () => 'char1'; return m;
}
