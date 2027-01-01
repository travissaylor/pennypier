import { AdditiveBlending, DataTexture, DoubleSide, GLSL3, LinearFilter, LinearMipmapLinearFilter, Matrix4, NotEqualStencilFunc, ReplaceStencilOp, RepeatWrapping, RGBAFormat, ShaderMaterial, Texture, UnsignedByteType, Vector2, Vector3, Vector4 } from 'three';
import { Rng } from '../sim/rng.ts';
import { SHADE } from './probe.ts';

/** One set of dials for the whole picture. Every material points at these. */
export const U = {
  uTime: { value: 0 }, uSun: { value: new Vector3(0.4, 0.8, 0.4) }, uSunCol: { value: new Vector3(1.6, 1.4, 1.1) }, uSky: { value: new Vector3(0.6, 0.7, 0.8) }, uGround: { value: new Vector3(0.4, 0.35, 0.3) }, uFogCol: { value: new Vector3(0.7, 0.8, 0.85) }, uFog: { value: new Vector2(60, 0.004) },
  uNight: { value: 0 }, uLampOn: { value: 0 }, uWet: { value: 0 }, uWind: { value: 0.4 }, uCloud: { value: 0.25 }, uExpo: { value: 1 }, uDetail: { value: null as Texture | null }, uSigns: { value: null as Texture | null }, uLamps: { value: null as Texture | null }, uMarks: { value: null as Texture | null }, uRect: { value: new Vector4(-16, -20, 32, 120) },
  uShadow: { value: null as Texture | null }, uShadowMat: { value: new Matrix4() }, uShadowOn: { value: SHADE === 'none' ? 0 : 1 }, uTexel: { value: 1 / 2048 }, uFocus: { value: new Vector3() }, uShallow: { value: new Vector3(0.36, 0.74, 0.69) }, uDeep: { value: new Vector3(0.11, 0.41, 0.52) }, uSand: { value: new Vector3(0.91, 0.83, 0.63) }, uGlint: { value: 1 }, uFlash: { value: 0 }, uShoreZ: { value: 0 },
};
const uniforms = `
uniform float uTime,uNight,uLampOn,uWet,uWind,uCloud,uExpo,uShadowOn,uTexel,uGlint,uFlash,uShoreZ; uniform vec3 uSun,uSunCol,uSky,uGround,uFogCol,uFocus,uShallow,uDeep,uSand; uniform vec2 uFog; uniform vec4 uRect; uniform mat4 uShadowMat;
uniform sampler2D uDetail,uSigns,uLamps,uMarks; uniform highp ${SHADE === 'chip' ? 'sampler2DShadow' : 'sampler2D'} uShadow;`;
/** Five soft looks by the chip, or nine plain ones weighed by hand. */
const CHIP = 'float a=texture(uShadow,s)*2.; a+=texture(uShadow,vec3(s.xy+vec2(t,t*.4),s.z)); a+=texture(uShadow,vec3(s.xy+vec2(-t*.4,t),s.z)); a+=texture(uShadow,vec3(s.xy+vec2(-t,-t*.4),s.z)); a+=texture(uShadow,vec3(s.xy+vec2(t*.4,-t),s.z)); return a/6.;';
const HAND = 'vec2 g=s.xy/uTexel-.5, c=floor(g+.5), f=g+.5-c; ivec2 o=ivec2(c); float a=0.; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ float w=(x<0?1.-f.x:x>0?f.x:1.)*(y<0?1.-f.y:y>0?f.y:1.); a+=w*step(s.z,texelFetch(uShadow,o+ivec2(x,y),0).r); } return a*.25;';
/** Shared by everything that is lit: shadow, lamp light, haze and the way film sees color. */
export const LIGHT = `
vec3 lin(vec3 c){ return c*c*(c*0.305306+0.682171)+c*0.012523; }
float shadowAt(vec3 P, vec3 N){ if(uShadowOn<.5) return 1.; vec4 q=uShadowMat*vec4(P+N*0.045,1.); vec3 s=q.xyz/q.w; if(s.x<.002||s.y<.002||s.x>.998||s.y>.998||s.z>1.) return 1.; float t=uTexel*1.15; s.z-=0.0009; ${SHADE==='chip'?CHIP:HAND} }
vec2 mapUv(vec3 P){ return vec2((P.x-uRect.x)/uRect.z, (-P.z-uRect.y)/uRect.w); }
vec3 lampAt(vec3 P, vec3 N){ if(uLampOn<.01) return vec3(0.); vec3 c=texture(uLamps,mapUv(P+vec3(N.x,0.,N.z)*.7)).rgb; float up=.62+.38*N.y; float h=exp(-max(0.,P.y-2.6)*.42); vec3 l=c*c*up*h*uLampOn*2.3; return l/(1.+.28*max(l.r,l.g)); }
float cloudAt(vec3 P){ float n=texture(uDetail,P.xz*.0045+uTime*vec2(.0016,.0009)).g; return 1.-uCloud*smoothstep(.42,.66,n); }
vec3 film(vec3 c){ c*=uExpo; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.2)); }
vec3 haze(vec3 c, vec3 P){ float d=max(0.,distance(P,uFocus)-uFog.x*.45); return mix(c,uFogCol,1.-exp(-d*uFog.y)); }
`;
const vert = `
in vec4 tone; in vec4 kind; out vec4 vTone; out vec3 vN; out vec3 vP; out vec2 vUv; flat out float vMat; out vec3 vA; out vec3 vB; out float vY; out float vH;
#ifdef CROWD
in vec4 iPos; in vec4 iMove; in vec4 iA; in vec4 iB; in vec4 iC;
#endif
${uniforms}
void main(){
  vec3 p=position; vec3 n=normal.xyz; vTone=tone; vMat=kind.x; vUv=uv; vY=p.y; vA=vec3(0.); vB=vec3(0.); vH=0.;
#ifdef CROWD
  // A peg doll waddles: it rocks from side to side and hops a little on each step.
  float s=iMove.w, ph=iMove.x, am=iMove.y; if(iC.a>0.){ float w=max(0.,abs(p.x)-.06); p.y+=w*sin(ph)*iC.a; p.x*=1.-.16*abs(sin(ph))*iC.a; } p*=s; float rock=sin(ph)*.13*am, hop=abs(cos(ph))*.075*am*s, lean=iMove.z; float cr=cos(rock), sr=sin(rock); p.xy=mat2(cr,sr,-sr,cr)*p.xy; n.xy=mat2(cr,sr,-sr,cr)*n.xy; float cl=cos(lean), sl=sin(lean); p.yz=mat2(cl,sl,-sl,cl)*p.yz; n.yz=mat2(cl,sl,-sl,cl)*n.yz; p.y+=hop; float c=cos(iPos.w), q=sin(iPos.w); p.xz=mat2(c,-q,q,c)*p.xz; n.xz=mat2(c,-q,q,c)*n.xz; vec4 w=vec4(p+iPos.xyz,1.);
  if(vMat>7.5&&vMat<8.5){ vTone.rgb=iA.rgb*tone.rgb; vH=iA.a; vA=iB.rgb; } else if(vMat>8.5&&vMat<9.5) vTone.rgb=iB.rgb*tone.rgb; else if(vMat>9.5&&vMat<10.5) vTone.rgb=iC.rgb*tone.rgb; else if(vMat>10.5&&vMat<11.5){ float k=iB.a; vTone.rgb=tone.rgb*mix(mix(vec3(1.,.81,.66),vec3(.86,.6,.43),smoothstep(0.,.5,k)),vec3(.47,.3,.22),smoothstep(.5,1.,k)); }
#else
  float sw=kind.y/255.; vec4 w=modelMatrix*vec4(p,1.); n=mat3(modelMatrix)*n; if(sw>0.){ float f=uTime*(2.2+uWind*1.6)+w.x*1.7+w.z*1.3; w.xyz+=vec3(sin(f),.35*sin(f*1.7),cos(f*.8))*sw*(.03+.07*uWind); }
#endif
  vN=normalize(n); vP=w.xyz;
#ifdef FLAT
  // The shadow of a small figure, laid on the planks along the sun.
  float h=max(0.,w.y-iPos.y); w.xz-=uSun.xz/max(.3,uSun.y)*h; w.y=iPos.y+.012; vP=w.xyz; vN=vec3(0.,1.,0.);
#endif
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
const frag = `
precision highp float; precision highp int; in vec4 vTone; in vec3 vN; in vec3 vP; in vec2 vUv; flat in float vMat; in vec3 vA; in vec3 vB; in float vY; in float vH; out vec4 outColor;
uniform vec3 uTint; uniform float uFade; uniform float uGlow;
${uniforms}
${LIGHT}
void main(){
  int m=int(vMat+.5);
#ifdef FLAT
  float s0=shadowAt(vP,vec3(0.,1.,0.)); float a0=.42*s0*(1.-uNight*.8)*clamp(dot(uSunCol,vec3(.33)),0.,1.); if(a0<.02) discard; outColor=vec4(.07,.07,.16,a0); return;
#endif
  vec3 N=normalize(vN); vec3 V=normalize(cameraPosition-vP); vec3 base=vTone.rgb; float ao=vTone.a; vec3 emit=vec3(0.); float spec=.12, gloss=22.; vec4 d=texture(uDetail,vUv*vec2(.33,.5));
  if(m==8&&vH>.25&&vH<.6){ float st=step(.5,fract(vY*7.)); base=mix(base,vA,st); } else if(m==8&&vH>.6){ vec2 g=step(.5,fract(vec2(vY*6.,atan(vN.x,vN.z)*1.6))); base=mix(base,vA,(g.x+g.y)*.4); }
  if(m==6){ vec4 t=texture(uSigns,vUv); if(t.a<.4) discard; base=t.rgb/max(t.a,.01); emit=lin(base)*uLampOn*.32; }
  base=lin(base);
  if(m==1&&vP.y<.06&&vP.y>-.2&&vN.y>.5) ao*=mix(.42,1.,texture(uMarks,mapUv(vP)).b);
  if(m==1){ base*=.72+.56*d.r; base=mix(base,base*vec3(.82,.72,.62),smoothstep(.6,.78,d.g)*.5); spec=.07; }
  else if(m==0||m==8||m==9||m==10){ base*=.93+.14*d.g; float w=texture(uDetail,vUv*vec2(.55,1.3)+.37).a; float chip=smoothstep(.72,.8,w)*step(float(m),.5); base=mix(base,base*.55+vec3(.2,.13,.075),chip*.55); spec=.16; gloss=30.; }
  else if(m==2){ base*=.9+.2*texture(uDetail,vUv*2.2).b; spec=.02; float back=max(0.,dot(-N,uSun)); emit+=base*uSunCol*back*.3; }
  else if(m==3||m==12){ spec=m==12?.95:.5; gloss=46.; base*=.85+.3*d.g; }
  else if(m==4){ emit=base*(uLampOn*2.9+.22); }
  else if(m==5){ vec3 r=reflect(-V,N); float f=pow(1.-max(0.,dot(N,V)),3.); base=mix(base*.32,uSky*.9,.3+.5*f); float fl=.86+.14*sin(vP.x*9.+uTime*2.); emit=vec3(1.,.66,.28)*uLampOn*1.15*fl*(.55+.45*vTone.a); spec=.7; gloss=60.; }
  else if(m==7){ base*=.82+.36*d.g; spec=.03; }
  base*=uTint; float ndl=dot(N,uSun), sh=ndl>-.05?shadowAt(vP,N):0.; float cl=cloudAt(vP); float dif=m==2?max(0.,ndl*.8+.2)*sh:max(0.,ndl)*sh; vec3 amb=mix(uGround,uSky,N.y*.5+.5); float a=mix(1.,ao,.92); vec3 bounce=uGround*.35*max(0.,-N.y+.2)*a;
  vec3 c=base*(uSunCol*dif*cl*mix(1.,ao,.35)+amb*a*a+bounce+lampAt(vP,N)*(.35+.65*a)); vec3 H=normalize(uSun+V); float sp=pow(max(0.,dot(N,H)),gloss)*(1.+uWet*2.5)*spec; c+=uSunCol*sp*sh*cl*(m==12?base*2.2:vec3(1.)); if(m==12) c+=base*uSky*.4;
  float rim=pow(1.-max(0.,dot(N,V)),3.); c+=base*uSky*rim*.35*a; c*=1.-uWet*.16*max(0.,N.y); c+=emit; c+=uGlow*vec3(1.,.86,.5)*(.25+.5*rim); c+=uFlash*base*.8;
  outColor=vec4(film(haze(c,vP)),uFade);
}`;
export type Lit = ShaderMaterial & { uniforms: typeof U & { uTint: { value: Vector3 }; uFade: { value: number }; uGlow: { value: number } } };
export function lit(o: { crowd?: boolean; flat?: boolean; two?: boolean; ghost?: boolean } = {}): Lit {
  const m = new ShaderMaterial({ glslVersion: GLSL3, vertexShader: vert, fragmentShader: frag, defines: { ...(o.crowd ? { CROWD: 1 } : {}), ...(o.flat ? { FLAT: 1 } : {}) }, transparent: !!(o.flat || o.ghost), depthWrite: true }) as unknown as Lit;
  m.uniforms = { ...U, uTint: { value: new Vector3(1, 1, 1) }, uFade: { value: 1 }, uGlow: { value: 0 } } as Lit['uniforms']; if (o.two) m.side = DoubleSide; if (o.flat) { m.side = DoubleSide; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -8; m.stencilWrite = true; m.stencilRef = 1; m.stencilFunc = NotEqualStencilFunc; m.stencilZPass = ReplaceStencilOp; } return m;
}
/** Depth only, for the shadow of everything but the crowd. */
export function caster(): ShaderMaterial { return new ShaderMaterial({ glslVersion: GLSL3, side: DoubleSide, vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'precision mediump float; out vec4 o; void main(){ o=vec4(1.); }' }); }

const seaFrag = `
precision highp float; in vec3 vP; out vec4 outColor; ${uniforms} ${LIGHT}
uniform float uCurve;
float shore(vec3 P){ return (-P.z-uShoreZ)+sin(P.x*.21)*1.1+sin(P.x*.07+1.7)*2.2+sin(P.x*.63)*.25; }
void main(){
  vec2 q=vP.xz; float t=uTime; vec3 V=normalize(cameraPosition-vP); float far=smoothstep(30.,140.,distance(vP,uFocus));
  vec2 a=texture(uDetail,q*.021+vec2(t*.006,t*.011)).gb, b=texture(uDetail,q*.055+vec2(-t*.013,t*.009)).gb, e=texture(uDetail,q*.16+vec2(t*.02,-t*.017)).gb;
  vec2 g=(vec2(a.x,b.x)-.5)*1.1+(vec2(b.y,e.x)-.5)*.55+(vec2(e.y,e.x)-.5)*.35; float k=.32+.36*uWind; vec3 N=normalize(vec3(g.x*k,1.,g.y*k)); N=normalize(mix(N,vec3(0.,1.,0.),far*.65));
  float depth=shore(vP); vec4 mk=texture(uMarks,mapUv(vP)); vec2 mu=mapUv(vP); if(mu.x<0.||mu.x>1.||mu.y<0.||mu.y>1.) mk=vec4(1.,0.,0.,1.);
  float dd=clamp(depth/34.,0.,1.); vec3 body=mix(uShallow,uDeep,pow(dd,.62)); body=mix(uSand*vec3(.72,.9,.8),body,smoothstep(-.5,6.,depth)); body*=.88+.3*a.x; body*=mix(.62,1.,mk.r);
  float sh=shadowAt(vP,vec3(0.,1.,0.)), cl=cloudAt(vP); float f=.03+.97*pow(1.-max(0.,dot(N,V)),5.); vec3 light=uSky*.62+uSunCol*.42*max(0.,uSun.y)*mix(.42,1.,sh)*cl; vec3 c=body*light;
  vec3 R=reflect(-V,N); vec3 sky=mix(uFogCol,uSky*1.05,clamp(R.y*1.4,0.,1.)); c=mix(c,sky,clamp(f*1.1+.05,0.,.75)*mix(.55,1.,mk.r));
  float gl=pow(max(0.,dot(R,uSun)),190.)*2.6+pow(max(0.,dot(R,uSun)),28.)*.16; c+=uSunCol*gl*uGlint*sh*cl; float sp1=texture(uDetail,q*1.5+vec2(t*.05,-t*.041)).g, sp2=texture(uDetail,q*1.9+vec2(-t*.047,t*.053)).g; float band=smoothstep(.45,.75,texture(uDetail,q*.05+vec2(t*.004,0.)).g); float sparkle=smoothstep(.6,.7,sp1*sp2)*uGlint*(1.-far)*band; c+=uSunCol*sparkle*.55*sh*cl;
  // Lamps run down the water toward whoever is looking.
  if(uLampOn>.01){ vec2 dir=normalize(vP.xz-cameraPosition.xz+vec2(.0001)); vec3 l=vec3(0.); for(int i=0;i<7;i++){ float s=1.+float(i)*1.15; vec2 o=dir*s+(vec2(a.x,b.x)-.5)*(1.4+s*.5); l+=texture(uLamps,mapUv(vP+vec3(o.x,0.,o.y))).rgb*(1.-float(i)*.11); } l/=7.;
    vec2 al=vec2(dot(q,dir),dot(q,vec2(-dir.y,dir.x))); float w1=texture(uDetail,al*vec2(.34,.07)+vec2(t*.021,t*.006)).g, w2=texture(uDetail,al*vec2(.19,.045)+vec2(-t*.016,t*.004)).g, lit=smoothstep(.44,.62,w1*.55+w2*.45); c+=l*l*uLampOn*(.34+2.3*lit)*(1.-.5*far); }
  // Foam at the sand, round the posts, and on the tops of the bigger waves.
  float w=sin(t*.55+q.x*.05)*.9, line=depth-1.4-w-(b.x-.5)*2.4; float foam=smoothstep(.55,.0,abs(line))*smoothstep(.2,.55,e.x+.12); foam=max(foam,smoothstep(1.4,.0,depth-w*.6-(e.x-.5)*1.6)); float two=depth-5.6+sin(t*.42+q.x*.09)*1.5-(a.x-.5)*7.; foam=max(foam,smoothstep(.5,.0,abs(two))*smoothstep(.46,.72,e.x)*.75); foam=max(foam,mk.g*smoothstep(.3,.62,e.x+.35*sin(t*1.4+q.x*2.+q.y*2.)*.5+.1)); float cap=texture(uDetail,q*vec2(.075,.27)+vec2(t*.008,t*.021)).g; foam=max(foam,smoothstep(.90-uWind*.13,1.02-uWind*.12,cap+(e.x-.5)*.35)*.6*(1.-far));
  c=mix(c,(uSky*.75+uSunCol*.55*mix(.4,1.,sh)*max(.15,uSun.y))*vec3(.93,.97,.95)+lampAt(vP,vec3(0.,1.,0.))*.4,clamp(foam,0.,1.)*.88); c+=uFlash*.35*uSky;
  outColor=vec4(film(haze(c,vP)),1.);
}`;
const sandFrag = `
precision highp float; in vec3 vP; out vec4 outColor; ${uniforms} ${LIGHT}
float shore(vec3 P){ return (-P.z-uShoreZ)+sin(P.x*.21)*1.1+sin(P.x*.07+1.7)*2.2+sin(P.x*.63)*.25; }
void main(){
  float s=shore(vP); if(s>2.6) discard; vec2 q=vP.xz; vec4 d=texture(uDetail,q*.09), e=texture(uDetail,q*.43+.2); float r=sin(q.y*3.1+d.g*9.+sin(q.x*.7)*1.2); vec3 N=normalize(vec3((e.g-.5)*.5,1.,r*.07+(e.b-.5)*.5)); float ndl=max(0.,dot(N,uSun)); float w=sin(uTime*.55+q.x*.05)*.9;
  float wet=smoothstep(-3.6,.6,s-w*.7+(d.g-.5)*2.); vec4 mk=texture(uMarks,mapUv(vP)); vec2 mu=mapUv(vP); if(mu.x<0.||mu.x>1.||mu.y<0.||mu.y>1.) mk=vec4(1.); vec3 base=uSand*(.86+.26*e.g)*(1.-.13*smoothstep(.5,.7,d.g)); base=mix(base,base*vec3(.62,.56,.52),max(wet,uWet*.7)); base*=mix(1.,.6,mk.b*.0);
  float sh=shadowAt(vP,vec3(0.,1.,0.)), cl=cloudAt(vP); vec3 c=base*(uSunCol*ndl*sh*cl+uSky*mix(.5,1.,mk.r)+uGround*.1+lampAt(vP,N)); vec3 V=normalize(cameraPosition-vP); float sp=pow(max(0.,dot(reflect(-V,vec3(0.,1.,0.)),uSun)),30.)*wet; c+=uSunCol*sp*.35*sh+uSky*wet*.13; c+=uFlash*base*.6;
  outColor=vec4(film(haze(c,vP)),1.);
}`;
/** Halos round the bulbs, added on top of everything after dark. */
export function haloMaterial(): ShaderMaterial { const m = new ShaderMaterial({ glslVersion: GLSL3, transparent: true, depthWrite: false, blending: AdditiveBlending, vertexShader: `in vec3 corner; in vec4 tone; out vec2 vQ; out vec3 vC; uniform float uLampOn,uTime; void main(){ float s=.10+corner.z*4.6; vec4 w=modelMatrix*vec4(position,1.); vec4 v=viewMatrix*w; v.z+=.25; v.xy+=corner.xy*s; vQ=corner.xy; vC=pow(tone.rgb,vec3(1.6))*uLampOn*(.9+.1*sin(uTime*(1.3+tone.a*2.)+tone.a*40.)); gl_Position=projectionMatrix*v; }`, fragmentShader: `precision highp float; in vec2 vQ; in vec3 vC; out vec4 o; void main(){ float d=length(vQ); if(d>1.) discard; float g=pow(1.-d,2.4)*.62+smoothstep(.34,.12,d)*.75; o=vec4(vC*g,1.); }` }); m.uniforms = { ...U }; return m; }
const plainVert = `out vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
export function seaMaterial(): ShaderMaterial { const m = new ShaderMaterial({ glslVersion: GLSL3, vertexShader: plainVert, fragmentShader: seaFrag }); m.uniforms = { ...U, uCurve: { value: 0 } }; return m; }
export function sandMaterial(): ShaderMaterial { const m = new ShaderMaterial({ glslVersion: GLSL3, vertexShader: plainVert, fragmentShader: sandFrag }); m.uniforms = { ...U }; return m; }

/** Sky, for the times the camera looks up. */
export function skyMaterial(): ShaderMaterial {
  const m = new ShaderMaterial({ glslVersion: GLSL3, depthWrite: false, side: DoubleSide, vertexShader: `out vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`, fragmentShader: `precision highp float; in vec3 vD; out vec4 outColor; ${uniforms} uniform vec3 uTop; uniform vec3 uLow; ${LIGHT}
  void main(){ vec3 d=normalize(vD); float h=clamp(d.y,0.,1.); vec3 c=mix(uLow,uTop,pow(h,.55)); float s=max(0.,dot(d,uSun)); c+=uSunCol*(pow(s,900.)*6.+pow(s,18.)*.16+pow(s,4.)*.07); vec2 q=d.xz/(d.y+.16); float n=texture(uDetail,q*.05+uTime*.0009).g*.62+texture(uDetail,q*.15+uTime*.0014).g*.38; float cl=smoothstep(.54-uCloud*.2,.74-uCloud*.12,n)*smoothstep(.02,.2,d.y); vec3 cc=uSky*.55+uSunCol*(.36+.3*s)+uLow*.3; c=mix(c,cc,cl*.82); if(uNight>.2){ vec2 g=floor(q*46.); float r=fract(sin(dot(g,vec2(12.9898,78.233)))*43758.5453); vec2 f=fract(q*46.)-.5; c+=step(.985,r)*smoothstep(.22,.0,length(f))*uNight*(1.-cl)*(.5+.5*sin(uTime*2.+r*90.))*1.1; } outColor=vec4(film(c),1.); }` });
  m.uniforms = { ...U, uTop: { value: new Vector3(0.3, 0.55, 0.75) }, uLow: { value: new Vector3(0.8, 0.85, 0.85) } }; return m;
}

/** Tiling noise painted once: wood grain, blotches, weave and worn paint. */
export function detail(size = 256): DataTexture {
  const r = new Rng(77), D = new Uint8Array(size * size * 4), lat = (n: number, m: number) => { const g = new Float32Array(n * m); for (let i = 0; i < g.length; i++) g[i] = r.next(); return (x: number, y: number) => { const X = x * n, Y = y * m, i = Math.floor(X), j = Math.floor(Y), f = X - i, h = Y - j, u = f * f * (3 - 2 * f), v = h * h * (3 - 2 * h), q = (a: number, b: number) => g[(((b % m) + m) % m) * n + (((a % n) + n) % n)]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; }; };
  const g1 = lat(4, 40), g2 = lat(9, 96), g3 = lat(3, 14), b = [lat(5, 5), lat(11, 11), lat(23, 23), lat(47, 47)], c1 = lat(10, 40), c2 = lat(30, 90), fine = lat(128, 128);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size, wob = (g3(u, v) - 0.5) * 0.05, grain = g1(u, v + wob) * 0.5 + g2(u, v + wob) * 0.35 + fine(u, v) * 0.15, blot = b[0](u, v) * 0.45 + b[1](u, v) * 0.28 + b[2](u, v) * 0.17 + b[3](u, v) * 0.1, weave = 0.5 + 0.22 * Math.sin(x * Math.PI / 2) * Math.cos(y * Math.PI / 2) + (fine(u, v) - 0.5) * 0.5, chip = c1(u, v) * 0.55 + c2(u, v) * 0.3 + fine(u, v) * 0.15, i = (y * size + x) * 4;
    D[i] = grain * 255; D[i + 1] = Math.max(0, Math.min(255, (blot - 0.5) * 1.6 * 255 + 128)); D[i + 2] = Math.max(0, Math.min(255, weave * 255)); D[i + 3] = Math.max(0, Math.min(255, (chip - 0.5) * 1.5 * 255 + 128));
  }
  const t = new DataTexture(D, size, size, RGBAFormat, UnsignedByteType); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
