/* ---------------------------------------------------------------
   Engine. Everything in the world is a box with FOUR extents: x, y, z and w.
   The vertex shader intersects each 4D box with the player's 3D slice, so the
   graphics card does the fourth dimension, and a turn is just an angle.
   --------------------------------------------------------------- */
const M4 = {
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++) {
        let s = 0;
        for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
        o[c * 4 + r] = s;
      }
    return o;
  },
  persp(fy, asp, n, f) {
    const t = 1 / Math.tan(fy / 2),
      o = new Float32Array(16);
    o[0] = t / asp;
    o[5] = t;
    o[10] = (f + n) / (n - f);
    o[11] = -1;
    o[14] = (2 * f * n) / (n - f);
    return o;
  },
  ortho(s, n, f) {
    const o = new Float32Array(16);
    o[0] = 1 / s;
    o[5] = 1 / s;
    o[10] = -2 / (f - n);
    o[14] = -(f + n) / (f - n);
    o[15] = 1;
    return o;
  },
  look(e, a, u) {
    let zx = e[0] - a[0],
      zy = e[1] - a[1],
      zz = e[2] - a[2],
      l = Math.hypot(zx, zy, zz);
    zx /= l;
    zy /= l;
    zz /= l;
    let xx = u[1] * zz - u[2] * zy,
      xy = u[2] * zx - u[0] * zz,
      xz = u[0] * zy - u[1] * zx;
    l = Math.hypot(xx, xy, xz);
    xx /= l;
    xy /= l;
    xz /= l;
    const yx = zy * xz - zz * xy,
      yy = zz * xx - zx * xz,
      yz = zx * xy - zy * xx;
    return new Float32Array([
      xx,
      yx,
      zx,
      0,
      xy,
      yy,
      zy,
      0,
      xz,
      yz,
      zz,
      0,
      -(xx * e[0] + xy * e[1] + xz * e[2]),
      -(yx * e[0] + yy * e[1] + yz * e[2]),
      -(zx * e[0] + zy * e[1] + zz * e[2]),
      1,
    ]);
  },
  inv(m) {
    const o = new Float32Array(16),
      a = m,
      b = [];
    b[0] = a[0] * a[5] - a[1] * a[4];
    b[1] = a[0] * a[6] - a[2] * a[4];
    b[2] = a[0] * a[7] - a[3] * a[4];
    b[3] = a[1] * a[6] - a[2] * a[5];
    b[4] = a[1] * a[7] - a[3] * a[5];
    b[5] = a[2] * a[7] - a[3] * a[6];
    b[6] = a[8] * a[13] - a[9] * a[12];
    b[7] = a[8] * a[14] - a[10] * a[12];
    b[8] = a[8] * a[15] - a[11] * a[12];
    b[9] = a[9] * a[14] - a[10] * a[13];
    b[10] = a[9] * a[15] - a[11] * a[13];
    b[11] = a[10] * a[15] - a[11] * a[14];
    const d = 1 / (b[0] * b[11] - b[1] * b[10] + b[2] * b[9] + b[3] * b[8] - b[4] * b[7] + b[5] * b[6]);
    o[0] = (a[5] * b[11] - a[6] * b[10] + a[7] * b[9]) * d;
    o[1] = (a[2] * b[10] - a[1] * b[11] - a[3] * b[9]) * d;
    o[2] = (a[13] * b[5] - a[14] * b[4] + a[15] * b[3]) * d;
    o[3] = (a[10] * b[4] - a[9] * b[5] - a[11] * b[3]) * d;
    o[4] = (a[6] * b[8] - a[4] * b[11] - a[7] * b[7]) * d;
    o[5] = (a[0] * b[11] - a[2] * b[8] + a[3] * b[7]) * d;
    o[6] = (a[14] * b[2] - a[12] * b[5] - a[15] * b[1]) * d;
    o[7] = (a[8] * b[5] - a[10] * b[2] + a[11] * b[1]) * d;
    o[8] = (a[4] * b[10] - a[5] * b[8] + a[7] * b[6]) * d;
    o[9] = (a[1] * b[8] - a[0] * b[10] - a[3] * b[6]) * d;
    o[10] = (a[12] * b[4] - a[13] * b[2] + a[15] * b[0]) * d;
    o[11] = (a[9] * b[2] - a[8] * b[4] - a[11] * b[0]) * d;
    o[12] = (a[5] * b[7] - a[4] * b[9] - a[6] * b[6]) * d;
    o[13] = (a[0] * b[9] - a[1] * b[7] + a[2] * b[6]) * d;
    o[14] = (a[13] * b[1] - a[12] * b[3] - a[14] * b[0]) * d;
    o[15] = (a[8] * b[3] - a[9] * b[1] + a[10] * b[0]) * d;
    return o;
  },
  /* translate · rotateY · rotateX · rotateZ · scale, the only transform the figures need */
  trs(x, y, z, ry, rx, rz, sx, sy, sz) {
    const cy = Math.cos(ry),
      sy_ = Math.sin(ry),
      cx = Math.cos(rx),
      sx_ = Math.sin(rx),
      cz = Math.cos(rz),
      sz_ = Math.sin(rz);
    const r00 = cy * cz + sy_ * sx_ * sz_,
      r01 = -cy * sz_ + sy_ * sx_ * cz,
      r02 = sy_ * cx,
      r10 = cx * sz_,
      r11 = cx * cz,
      r12 = -sx_,
      r20 = -sy_ * cz + cy * sx_ * sz_,
      r21 = sy_ * sz_ + cy * sx_ * cz,
      r22 = cy * cx;
    return new Float32Array([r00 * sx, r10 * sx, r20 * sx, 0, r01 * sy, r11 * sy, r21 * sy, 0, r02 * sz, r12 * sz, r22 * sz, 0, x, y, z, 1]);
  },
  pt(m, x, y, z) {
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    return [
      (m[0] * x + m[4] * y + m[8] * z + m[12]) / w,
      (m[1] * x + m[5] * y + m[9] * z + m[13]) / w,
      (m[2] * x + m[6] * y + m[10] * z + m[14]) / w,
    ];
  },
};

/* Materials the fragment shader knows. */
const MAT = { MATTE: 0, LEAF: 1, SNOW: 2, WATER: 3, ICE: 4, SOIL: 5, GLOW: 6, COSMIC: 7, GLOSS: 8, CLOUD: 9 };
const STRIDE = 40;

/* A growing list of 4D boxes, packed the way the graphics card wants them. */
class Boxes {
  constructor(cap) {
    this.n = 0;
    this.alloc(cap || 1024);
  }
  alloc(cap) {
    const b = new ArrayBuffer(cap * STRIDE);
    if (this.buf) new Uint8Array(b).set(new Uint8Array(this.buf, 0, this.n * STRIDE));
    this.buf = b;
    this.f = new Float32Array(b);
    this.u = new Uint8Array(b);
    this.cap = cap;
  }
  /* extents: x0,x1, y0,y1, z0,z1, w0,w1. c: [r,g,b] 0..255. */
  add(x0, x1, y0, y1, z0, z1, w0, w1, c, mat, sway, glow) {
    if (this.n === this.cap) this.alloc(this.cap * 2);
    const i = this.n++,
      f = i * 10,
      u = i * STRIDE + 32,
      F = this.f,
      U = this.u;
    F[f] = x0;
    F[f + 1] = y0;
    F[f + 2] = z0;
    F[f + 3] = w0;
    F[f + 4] = x1;
    F[f + 5] = y1;
    F[f + 6] = z1;
    F[f + 7] = w1;
    U[u] = c[0];
    U[u + 1] = c[1];
    U[u + 2] = c[2];
    U[u + 3] = 255;
    U[u + 4] = mat || 0;
    U[u + 5] = (sway || 0) * 255;
    U[u + 6] = (i * 97) & 255;
    U[u + 7] = (glow || 0) * 255;
    return i;
  }
}

const GLSL_COMMON = `
uniform float uTime, uHyper, uAsp; uniform vec3 uSkyT, uSkyB, uSkyG;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float h31(vec3 p){ p=fract(p*vec3(.1031,.11369,.13787)); p+=dot(p,p.yzx+19.19); return fract((p.x+p.y)*p.z); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
/* The space between the seasons: ink, a little ember, and stars. */
vec3 hyperSky(vec2 uv, float dens){
  float y=uv.y*.5+.5;
  vec3 c=mix(vec3(.0035,.013,.026),vec3(.006,.034,.050),y);
  vec2 a=(uv-vec2(.62,-.55))*vec2(uAsp,1.), b=(uv-vec2(-.7,.62))*vec2(uAsp,1.);
  float n=vnoise(uv*vec2(uAsp,1.)*2.3+uTime*.012), m=vnoise(uv*vec2(uAsp,1.)*5.1-uTime*.01);
  c+=vec3(.105,.030,.016)*exp(-dot(a,a)*1.1)*(.45+n*.9);
  c+=vec3(.004,.072,.082)*exp(-dot(b,b)*.9)*(.35+m*1.0);
  for(int i=0;i<3;i++){
    vec2 g=uv*vec2(uAsp,1.)*(dens*(1.+float(i)*.75))+float(i)*7.3; vec2 id=floor(g); float h=h21(id+float(i)*13.7), k=fract(h*71.7);
    vec2 f=fract(g)-.5-(vec2(fract(h*31.1),fract(h*57.7))-.5)*.75;
    float s=smoothstep(.035+.05*k*k,0.,length(f))*step(.62,h)*(.55+.45*sin(uTime*(1.+2.*k)+h*40.));
    c+=s*mix(vec3(.45,.8,.95),vec3(1.,.78,.55),step(.8,k))*(.25+.9*k);
  }
  return c;
}
vec3 daySky(vec2 uv){
  float y=clamp(uv.y*.5+.5,0.,1.); vec3 c=mix(uSkyB,uSkyT,smoothstep(.12,1.05,y))*1.9;
  vec2 s=(uv-vec2(-.72,.78))*vec2(uAsp,1.); c+=uSkyG*(exp(-length(s)*1.5)*.9+exp(-dot(s,s)*9.)*.5);
  float n=vnoise(vec2(uv.x*uAsp*1.6+uTime*.01,uv.y*5.)); c*=.975+.05*n;
  return c;
}
vec3 sky(vec2 uv){ return mix(daySky(uv),hyperSky(uv,6.),uHyper); }
vec3 tone(vec3 c){ c*=1.30; c=c*(1.+c/10.)/(1.+c*.92); return pow(clamp(c,0.,1.),vec3(1./2.2)); }
float bay2(vec2 a){ a=floor(a); return fract(a.x*.5+a.y*a.y*.75); }
float bayer(vec2 a){ return bay2(.5*a)*.25+bay2(a)+.03; }
`;

const VS_BOX = actor => `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
layout(location=2) in vec4 iA; layout(location=3) in vec4 iB; layout(location=4) in vec4 iC; layout(location=5) in vec4 iM;
uniform mat4 uVP; uniform vec4 uSlice, uOff; uniform float uTime, uIntro, uWind; uniform vec2 uHeroUZ;
${actor ? 'uniform mat4 uM; uniform float uActW;' : ''}
out vec3 vP, vN, vL, vH; out vec4 vC; flat out vec4 vM; out float vW, vU;
void main(){
  vec2 c=uSlice.xy, d=uSlice.zw; vP=vL=vH=vec3(0.); vW=vU=0.; vC=iC; vM=vec4(floor(iM.x*255.+.5),iM.yzw); vN=aN;
  ${
    actor
      ? `
  vec3 a=iA.xyz, b=iB.xyz, h=(b-a)*.5, m=(a+b)*.5; vec3 l=m+aP*2.*h;
  vec4 p4=uM*vec4(l,1.); vec3 p=p4.xyz; vN=normalize(mat3(uM)*aN);
  vL=aP*2.*h; vH=h; vW=c.y+uActW; vU=dot(c,d)+p.x;`
      : `
  vec4 A=iA+uOff, B=iB+uOff; float t0=-60., t1=60.;
  if(abs(d.x)>1e-4){ float a=(A.x-c.x)/d.x,b=(B.x-c.x)/d.x; t0=max(t0,min(a,b)); t1=min(t1,max(a,b)); } else if(c.x<A.x||c.x>B.x) t1=-61.;
  if(abs(d.y)>1e-4){ float a=(A.w-c.y)/d.y,b=(B.w-c.y)/d.y; t0=max(t0,min(a,b)); t1=min(t1,max(a,b)); } else if(c.y<A.w||c.y>B.w) t1=-61.;
  if(t1-t0<.0008){ gl_Position=vec4(0.,0.,3.,1.); return; }
  vec3 p=vec3(mix(t0,t1,aP.x+.5),mix(A.y,B.y,aP.y+.5),mix(A.z,B.z,aP.z+.5));
  vH=vec3(t1-t0,B.y-A.y,B.z-A.z)*.5; vL=aP*2.*vH;
  float cu=(t0+t1)*.5, cz=(A.z+B.z)*.5, an=dot(c,d);
  float sw=iM.y*uWind; if(sw>0.){ float q=uTime*1.6+(cu+an)*.9+cz*.7; p.x+=sin(q)*sw*.16; p.z+=cos(q*.8+1.)*sw*.10; p.y+=sin(q*1.3+2.)*sw*.05; }
  if(uIntro<1.){ float k=clamp(uIntro*2.1-length(vec2(cu,cz-uHeroUZ.y))*.085-iM.z*.22,0.,1.); if(k<=0.){ gl_Position=vec4(0.,0.,3.,1.); return; } float e=1.-pow(1.-k,3.); p.y-=(1.-e)*6.5; p.x=mix(cu,p.x,e); p.z=mix(cz,p.z,e); }
  vW=c.y+p.x*d.y; vU=an+p.x;`
  }
  vP=p; gl_Position=uVP*vec4(p,1.);
}`;

/* Shapes made of triangles, for a game that models its world in Blender. They go through the same light as the boxes. */
const VERTEX = 24; // bytes: place (3 floats), normal, colour, then material, sway, chance, glow
const VS_MESH = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 iC; layout(location=3) in vec4 iM;
uniform mat4 uVP, uM; uniform vec4 uSlice; uniform float uTime, uWind;
out vec3 vP, vN, vL, vH; out vec4 vC; flat out vec4 vM; out float vW, vU;
void main(){
  vec3 p=(uM*vec4(aP,1.)).xyz; vN=normalize(mat3(uM)*aN); vL=vec3(0.); vH=vec3(1.); vC=iC; vM=vec4(floor(iM.x*255.+.5),iM.yzw);
  float sw=iM.y*uWind; if(sw>0.){ float q=uTime*1.6+p.x*.9+p.z*.7; p+=vec3(sin(q)*.10,sin(q*1.3+2.)*.02,cos(q*.8+1.)*.06)*sw*max(aP.y,0.); }
  vW=uSlice.y; vU=p.x; vP=p; gl_Position=uVP*vec4(p,1.);
}`;

/* Cut a soft window through anything standing between the camera and the hero. */
const GLSL_WINDOW = `
uniform vec3 uEye, uHero; uniform float uWin;
bool hides(vec3 P, vec2 fc){
  if(uWin<.01) return false;
  vec2 h=uHero.xz-uEye.xz; float L=length(h); h/=L; vec2 q=P.xz-uEye.xz; float f=dot(q,h); if(f>L-.55) return false;
  float s=L/f, y=uEye.y+(P.y-uEye.y)*s, x=(q.x*h.y-q.y*h.x)*s;
  if(y<uHero.y+.02) return false;
  float r=length(vec2(x*2.05,(y-uHero.y-.55)*.95)); return (1.-smoothstep(.74,.98,r))*uWin>bayer(fc);
}`;

const FS_MAIN = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vP, vN, vL, vH; in vec4 vC; flat in vec4 vM; in float vW, vU; out vec4 o;
${GLSL_COMMON}${GLSL_WINDOW}
uniform sampler2DShadow uSh; uniform mat4 uLVP; uniform sampler2D uAO; uniform vec2 uRes; uniform vec3 uL;
uniform vec3 uSunC[4], uAmbC[4], uBncC[4]; uniform vec4 uTint; uniform float uFar;
vec3 S3(vec3 a[4], float w){ float s=w+.5, f=fract(s); int i=int(mod(floor(s),4.)); vec3 c=a[i]; float e=.10;
  if(f<e) c=mix(a[(i+3)%4],c,.5+.5*f/e); else if(f>1.-e) c=mix(c,a[(i+1)%4],.5*(f-1.+e)/e); return c; }
float shadow(vec3 p){
  vec4 q=uLVP*vec4(p,1.); vec3 s=q.xyz*.5+.5; if(s.x<.01||s.y<.01||s.x>.99||s.y>.99||s.z>1.) return 1.;
  float r=0.; vec2 t=vec2(1.15/2048.); s.z-=.0009;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) r+=textureLod(uSh,vec3(s.xy+vec2(x,y)*t,s.z),0.);
  return r/9.;
}
void main(){
  if(hides(vP,gl_FragCoord.xy)) discard;
  int m=int(vM.x+.5); vec3 N=normalize(vN), G=N;
  vec2 suv=gl_FragCoord.xy/uRes; vec3 V=normalize(uEye-vP);
  /* rounded edges, faked in the normal */
  float r=min(.045,min(vH.x,min(vH.y,vH.z))*.55); vec3 e=max(abs(vL)-(vH-r),0.)/max(r,1e-4)*sign(vL);
  if(m!=3&&m!=9) N=normalize(N+e*.55*(1.-abs(vN)));
  vec3 alb=pow(vC.rgb,vec3(2.2)); float ao=textureLod(uAO,suv,0.).r, em=0., gloss=0., wrap=0.;
  vec3 sun=S3(uSunC,vW), amb=S3(uAmbC,vW), bnc=S3(uBncC,vW);
  if(m==5){ float y=floor(vP.y*6.+h21(vec2(floor(vU*1.0),floor(vP.z)))*2.); alb*=.86+.26*h31(vec3(y,floor(vU*2.3+y*.7),floor(vP.z*2.3))); alb*=mix(.42,1.,smoothstep(-3.2,1.,vP.y)); }
  if(m==2){ alb*=1.; wrap=.35; float g=h31(floor(vec3(vU,vP.y,vP.z)*26.)); gloss=.12; if(G.y>.5&&g>.988) alb+=.5*max(0.,sin(uTime*2.+g*900.)); }
  if(m==1) wrap=.45;
  if(m==9) wrap=.6;
  if(m==3&&G.y>.5){
    vec2 q=vec2(vU,vP.z); float t=uTime;
    vec2 g=vec2(cos(q.x*4.+t*1.1+sin(q.y*2.))+.7*cos(q.x*7.3-q.y*5.+t*1.7), cos(q.y*5.-t*.9+sin(q.x*2.3))+.7*cos(q.y*8.1+q.x*4.4+t*1.4));
    N=normalize(vec3(g.x*.075,1.,g.y*.075));
    float f=sin(q.x*6.+sin(q.y*3.1+t*.5)*1.7)*sin(q.y*8.+sin(q.x*2.2-t*.35)*2.1); alb=mix(alb,vec3(.86,.95,.96),smoothstep(.80,.93,f)*.55); gloss=.9;
  }
  if(m==4&&G.y>.5){
    vec2 q=vec2(vU,vP.z); float n=vnoise(q*3.1)+.5*vnoise(q*7.7+3.); float cr=abs(vnoise(q*2.1+7.)-.5); alb=mix(alb,vec3(.93,.98,1.),smoothstep(.028,.0,cr)*.8+smoothstep(.95,1.4,n)*.45); gloss=.75;
  }
  if(m==8) gloss=.5;
  float nl=dot(N,uL), sh=shadow(vP+G*.035), dif=max((nl+wrap)/(1.+wrap),0.)*mix(1.,sh,1.);
  if(nl<0.&&wrap==0.) dif=0.;
  vec3 ambient=mix(bnc,amb,N.y*.5+.5)*(ao*ao*.35+ao*.65);
  vec3 col=alb*(sun*dif+ambient);
  if(m==1) col+=alb*sun*pow(max(dot(-V,uL)*.5+.5,0.),2.)*.22*sh;
  float fr=pow(1.-max(dot(N,V),0.),4.);
  if(gloss>0.){ vec3 H=normalize(uL+V); float sp=pow(max(dot(N,H),0.),m==3?160.:60.); col+=sun*sp*gloss*(m==3?1.6:.5)*sh; vec3 rs=mix(daySky(vec2(suv.x*2.-1.,.75)),amb,.45); col=mix(col,rs,fr*gloss*.75*(1.-uHyper*.5)+(m==3?.10:0.)*gloss); }
  if(m==6){ em=max(vM.w-.17,0.)*1.2; col=alb*(1.2+2.2*vM.w); }
  if(m==7){ vec2 u=suv*2.-1.; col=hyperSky(u+N.xy*.06,17.)*1.1; col+=max(col-.07,0.)*2.6; col+=vec3(.05,.20,.24)*fr*1.6+vec3(.02,.05,.06)*max(N.y,0.); col+=alb*.02; em=.12; }
  /* a tiny cool rim so figures lift off the ground */
  col+=amb*fr*.10*ao;
  vec2 uv=suv*2.-1.; vec3 S=sky(uv);
  float fg=max(smoothstep(uFar*.62,uFar,abs(vP.x))*uHyper, smoothstep(-1.6,-7.5,vP.y)*.96);
  if(m==9){ col=mix(col,vec3(1.75,1.72,1.70)*(.62+.38*N.y),.55); fg=mix(.52+.30*smoothstep(-8.6,-11.5,vP.y),1.,smoothstep(.0,.75,uHyper)); }
  col=mix(col,S,fg);
  col=mix(col,uTint.rgb,uTint.a);
  o=vec4(tone(col),em*(1.-fg)*.9+.02);
}`;

const FS_PRE = `#version 300 es
precision highp float;
in vec3 vP, vN, vL, vH; in vec4 vC; flat in vec4 vM; in float vW, vU; out vec4 o; uniform mat4 uV;
${GLSL_COMMON}${GLSL_WINDOW}
void main(){ if(hides(vP,gl_FragCoord.xy*2.)) discard; o=vec4(normalize(mat3(uV)*vN)*.5+.5,vM.x>8.5?0.:1.); }`;

const FS_SHADOW = `#version 300 es
precision highp float; in vec3 vP; flat in vec4 vM; out vec4 o; void main(){ if(vM.x>8.5) discard; o=vec4(1.); }`;

const VS_QUAD = `#version 300 es
out vec2 v; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); v=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;

const FS_SKY = `#version 300 es
precision highp float; in vec2 v; out vec4 o; ${GLSL_COMMON}
void main(){ vec3 c=sky(v*2.-1.); o=vec4(tone(c)+(h21(gl_FragCoord.xy+fract(uTime))-.5)/255.,.0); }`;

const FS_AO = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uD, uN; uniform mat4 uIP; uniform vec2 uRad; uniform float uR;
vec3 P(vec2 u){ vec4 p=uIP*vec4(vec3(u,textureLod(uD,u,0.).r)*2.-1.,1.); return p.xyz/p.w; }
void main(){
  if(texture(uD,v).r>=1.){ o=vec4(1.); return; }
  vec4 nn=texture(uN,v); if(nn.a<.5){ o=vec4(1.); return; }
  vec3 p=P(v), n=normalize(nn.xyz*2.-1.); vec2 g=floor(mod(gl_FragCoord.xy,4.)); float a=fract((g.x*4.+g.y+.5)/16.*7.)*6.2832, s=0.; const int C=11;
  for(int i=0;i<C;i++){ float r=(float(i)+.6)/float(C), t=a+r*14.45; vec3 d=P(v+vec2(cos(t),sin(t))*r*uRad)-p; float vv=dot(d,d), f=max(uR*uR-vv,0.); s+=f*f*f*max((dot(d,n)-.025)/(vv+.012),0.); }
  float R2=uR*uR; o=vec4(max(0.,1.-s*2.15/(R2*R2*uR*float(C))));
}`;
const FS_AOBLUR = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uT, uD; uniform vec2 uPx; uniform float uNear;
float Z(vec2 u){ return uNear/(1.0001-textureLod(uD,u,0.).r); }
void main(){ float z=Z(v), s=0., k=0.; for(int y=-2;y<2;y++) for(int x=-2;x<2;x++){ vec2 u=v+(vec2(x,y)+.5)*uPx; float w=exp(-abs(Z(u)-z)*2.2)+.001; s+=textureLod(uT,u,0.).r*w; k+=w; } o=vec4(s/k); }`;

const FS_BRIGHT = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uT; uniform vec2 uPx;
void main(){ vec4 c=vec4(0.); for(int y=-1;y<=1;y+=2) for(int x=-1;x<=1;x+=2) c+=texture(uT,v+vec2(x,y)*uPx)*.25;
  float l=max(c.r,max(c.g,c.b)); o=vec4(c.rgb*(c.rgb*smoothstep(.93,1.,l)*.22+c.a*1.15),1.); }`;
const FS_BLUR = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uT; uniform vec2 uPx;
void main(){ vec4 c=texture(uT,v)*.227; c+=(texture(uT,v+uPx*1.385)+texture(uT,v-uPx*1.385))*.316; c+=(texture(uT,v+uPx*3.231)+texture(uT,v-uPx*3.231))*.0703; o=c; }`;
const FS_FINAL = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uT, uB, uS; uniform float uTime, uWarp, uFade, uTilt, uAsp; uniform vec3 uFadeC;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){
  vec2 q=v-.5; vec2 u=v; float w=uWarp; u-=q*dot(q,q)*w*.10; vec3 c;
  if(w>.01){ vec2 k=q*w*.011; c=vec3(texture(uT,u-k).r,texture(uT,u).g,texture(uT,u+k).b); } else c=texture(uT,u).rgb;
  float t=smoothstep(.20,.52,abs(v.y-.47))*uTilt; vec3 s=texture(uS,u).rgb; c=mix(c,s,t);
  c+=texture(uB,u).rgb*(1.+w*.5);
  float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.07); 
  float vg=1.-dot(q*vec2(1.05,1.),q)*.62; c*=vg; c+=(h21(gl_FragCoord.xy+fract(uTime)*91.)-.5)*.016;
  c=mix(c,uFadeC,uFade); o=vec4(c,1.);
}`;

/* Snow, petals, fireflies and leaves: the kind depends on which season that spot belongs to. */
const VS_FLAKE = `#version 300 es
precision highp float; uniform mat4 uVP, uV; uniform vec4 uSlice; uniform float uTime, uHeroZ, uCount, uIntro; out vec2 vQ; out vec4 vCol; flat out float vK;
float h(float n){ return fract(sin(n)*43758.5453); }
void main(){
  float i=float(gl_InstanceID), a=h(i*1.31+.7), b=h(i*2.17+3.1), c=h(i*3.71+5.3), e=h(i*5.13+9.1);
  float an=dot(uSlice.xy,uSlice.zw); float u=mod(a*26.-an+13.,26.)-13.; float w=uSlice.y+u*uSlice.w; int s=int(mod(floor(w+.5),4.));
  float t=uTime, f=s==0?.45:s==1?.30:s==2?-.10:.62; float y=mod(b*11.-t*f*(.7+.6*e),11.)-2.; float z=(c-.5)*17.+uHeroZ;
  u+=sin(t*(.5+e)+i)*(s==2?.7:.45); z+=cos(t*(.4+c)+i*2.)*.4; if(s==2) y+=sin(t*.9+i*3.)*.5;
  float sz=s==0?.030+.030*e:s==1?.045+.030*e:s==2?.022+.018*e:.060+.045*e; vec4 p=uV*vec4(u,y,z,1.);
  vec2 q=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1); float r=t*(1.+2.*e)+i; vec2 qq=q; if(s==1||s==3){ q=vec2(cos(r)*q.x-sin(r)*q.y,(sin(r)*q.x+cos(r)*q.y)*(.35+.65*abs(cos(t*1.7+i)))); } 
  p.xy+=q*sz*(s==2?2.6:1.); vQ=qq; vK=float(s);
  vec3 col=s==0?vec3(1.):s==1?mix(vec3(1.,.72,.82),vec3(1.,.93,.95),c):s==2?vec3(1.,.86,.42):mix(vec3(.93,.42,.13),vec3(.80,.20,.12),c);
  float al=smoothstep(-2.,-.6,y)*smoothstep(9.,7.,y)*smoothstep(13.,9.,abs(u))*uIntro; if(s==2) al*=.35+.65*pow(max(0.,sin(t*(.8+e)+i*7.)),2.);
  vCol=vec4(col,al); mat4 pj=uVP*inverse(uV); gl_Position=pj*p;
}`;
const FS_FLAKE = `#version 300 es
precision highp float; in vec2 vQ; in vec4 vCol; flat in float vK; out vec4 o;
void main(){ float r=length(vQ), a; if(vK<.5) a=smoothstep(1.,.55,r); else if(vK<1.5) a=smoothstep(1.,.8,length(vQ*vec2(1.,1.5)+vec2(0.,.25*vQ.x*vQ.x))); else if(vK<2.5) a=exp(-r*r*5.)+smoothstep(.35,.1,r); else a=smoothstep(1.,.85,length(vQ*vec2(1.,1.7))+.25*abs(vQ.x*vQ.y));
  a=clamp(a,0.,1.)*vCol.a; if(a<.01) discard; o=vec4(vCol.rgb*(vK>1.5&&vK<2.5?1.:.96),a); }`;

/* Thin glowing lines: the hypercube that turns behind the seasons, and hint trails. */
const VS_LINE = `#version 300 es
precision highp float; layout(location=0) in vec4 aL; layout(location=1) in vec2 aQ; uniform vec2 uRes; uniform float uWid; out float vE;
void main(){ vec2 a=aL.xy,b=aL.zw,d=normalize((b-a)*uRes+1e-5),n=vec2(-d.y,d.x)/uRes; vec2 p=mix(a,b,aQ.x)+n*aQ.y*uWid*2.; vE=aQ.y; gl_Position=vec4(p,.999,1.); }`;
const FS_LINE = `#version 300 es
precision highp float; in float vE; out vec4 o; uniform vec4 uCol; void main(){ o=vec4(uCol.rgb,uCol.a*(1.-vE*vE)); }`;

class Engine {
  constructor(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('webgl2');
    this.gl = gl;
    this.canvas = canvas;
    this.scale = 1;
    this.msaa = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    this.shadowSize = 2048;
    this.quality = 1;
    this.setup();
    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      this.lost = true;
    });
    canvas.addEventListener('webglcontextrestored', () => {
      this.lost = false;
      this.T = null; // what was drawn into went with the old context
      this.setup();
      this.onrestore && this.onrestore();
    });
  }
  prog(vs, fs, label) {
    const gl = this.gl,
      p = gl.createProgram();
    for (const [t, s] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const h = gl.createShader(t);
      gl.shaderSource(h, s);
      gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(label + ': ' + gl.getShaderInfoLog(h));
      gl.attachShader(p, h);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(label + ' link: ' + gl.getProgramInfoLog(p));
    const u = {},
      n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < n; i++) {
      const a = gl.getActiveUniform(p, i),
        k = a.name.replace(/\[0\]$/, '');
      u[k] = gl.getUniformLocation(p, a.name);
    }
    return { p, u };
  }
  setup() {
    const gl = this.gl;
    this.P = {
      main: this.prog(VS_BOX(false), FS_MAIN, 'main'),
      mainA: this.prog(VS_BOX(true), FS_MAIN, 'mainA'),
      pre: this.prog(VS_BOX(false), FS_PRE, 'pre'),
      preA: this.prog(VS_BOX(true), FS_PRE, 'preA'),
      sh: this.prog(VS_BOX(false), FS_SHADOW, 'sh'),
      shA: this.prog(VS_BOX(true), FS_SHADOW, 'shA'),
      sky: this.prog(VS_QUAD, FS_SKY, 'sky'),
      ao: this.prog(VS_QUAD, FS_AO, 'ao'),
      aob: this.prog(VS_QUAD, FS_AOBLUR, 'aob'),
      bright: this.prog(VS_QUAD, FS_BRIGHT, 'bright'),
      blur: this.prog(VS_QUAD, FS_BLUR, 'blur'),
      fin: this.prog(VS_QUAD, FS_FINAL, 'final'),
      flake: this.prog(VS_FLAKE, FS_FLAKE, 'flake'),
      line: this.prog(VS_LINE, FS_LINE, 'line'),
    };
    const v = [],
      ix = [],
      face = (n, a, b, c, d) => {
        const o = v.length / 6;
        for (const p of [a, b, c, d]) v.push(p[0] / 2, p[1] / 2, p[2] / 2, ...n);
        ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
      };
    face([0, 1, 0], [-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]);
    face([0, 0, 1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]);
    face([1, 0, 0], [1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]);
    face([-1, 0, 0], [-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]);
    face([0, 0, -1], [1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]);
    face([0, -1, 0], [-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]);
    this.cube = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.cube);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    this.cubeI = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.cubeI);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
    this.vao = gl.createVertexArray();
    this.empty = gl.createVertexArray();
    this.lineVao = gl.createVertexArray();
    gl.bindVertexArray(this.lineVao);
    this.lineBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lineBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
    gl.vertexAttribDivisor(0, 1);
    this.lineQ = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lineQ);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 8, 0);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.cubeI);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.cube);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    for (let i = 2; i < 6; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
    this.shTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.shTex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.shadowSize, this.shadowSize);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.shFbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shTex, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.w = this.h = 0;
    this.stores = this.stores || [];
    for (const s of this.stores) s.mesh ? this.uploadMesh(s) : this.upload(s, s.boxes);
  }
  store(boxes) {
    const s = { boxes };
    this.stores.push(s);
    this.upload(s, boxes);
    return s;
  }
  /* mesh: { v: bytes, VERTEX for every vertex, i: triangles as a Uint32Array } */
  storeMesh(mesh) {
    const s = { mesh };
    this.stores.push(s);
    this.uploadMesh(s);
    return s;
  }
  uploadMesh(s) {
    const gl = this.gl,
      P = this.P;
    P.mainM ||= this.prog(VS_MESH, FS_MAIN, 'mainM');
    P.preM ||= this.prog(VS_MESH, FS_PRE, 'preM');
    P.shM ||= this.prog(VS_MESH, FS_SHADOW, 'shM');
    s.vao = gl.createVertexArray();
    gl.bindVertexArray(s.vao);
    s.buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, s.buf);
    gl.bufferData(gl.ARRAY_BUFFER, s.mesh.v, gl.STATIC_DRAW);
    s.ix = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, s.ix);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, s.mesh.i, gl.STATIC_DRAW);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, VERTEX, 0);
    gl.vertexAttribPointer(1, 3, gl.BYTE, true, VERTEX, 12);
    gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, VERTEX, 16);
    gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, VERTEX, 20);
    for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
    gl.bindVertexArray(null);
  }
  drop(s) {
    this.gl.deleteBuffer(s.buf);
    if (s.mesh) {
      this.gl.deleteBuffer(s.ix);
      this.gl.deleteVertexArray(s.vao);
    }
    this.stores = this.stores.filter(t => t !== s);
  }
  upload(s, boxes) {
    const gl = this.gl;
    s.boxes = boxes;
    s.buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, s.buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(boxes.buf, 0, boxes.n * STRIDE), gl.STATIC_DRAW);
  }
  tex(w, h, ifmt, fmt, type, filt) {
    const gl = this.gl,
      t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, ifmt, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  target(w, h, filt) {
    const gl = this.gl,
      t = this.tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, filt || gl.LINEAR),
      f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h };
  }
  resize() {
    const gl = this.gl,
      c = this.canvas,
      dpr = Math.min(window.devicePixelRatio || 1, 2);
    const k = this.scale * Math.min(1, Math.sqrt(2.9e6 / Math.max(1, c.clientWidth * c.clientHeight * dpr * dpr))),
      W = Math.max(2, Math.round(c.clientWidth * dpr * k)),
      H = Math.max(2, Math.round(c.clientHeight * dpr * k));
    if (W === this.w && H === this.h) return;
    this.w = W;
    this.h = H;
    c.width = W;
    c.height = H;
    if (this.T) {
      for (const k in this.T) {
        const t = this.T[k];
        t.t && gl.deleteTexture(t.t);
        t.d && gl.deleteTexture(t.d);
        t.f && gl.deleteFramebuffer(t.f);
        t.r && gl.deleteRenderbuffer(t.r);
        t.z && gl.deleteRenderbuffer(t.z);
      }
    }
    const T = (this.T = {}),
      hw = Math.max(2, W >> 1),
      hh = Math.max(2, H >> 1),
      qw = Math.max(2, W >> 2),
      qh = Math.max(2, H >> 2);
    T.ms = { f: gl.createFramebuffer(), r: gl.createRenderbuffer(), z: gl.createRenderbuffer() };
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms.f);
    gl.bindRenderbuffer(gl.RENDERBUFFER, T.ms.r);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.msaa, gl.RGBA8, W, H);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, T.ms.r);
    gl.bindRenderbuffer(gl.RENDERBUFFER, T.ms.z);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.msaa, gl.DEPTH_COMPONENT24, W, H);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, T.ms.z);
    T.col = this.target(W, H);
    T.pre = this.target(hw, hh, gl.NEAREST);
    T.pre.d = this.tex(hw, hh, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, T.pre.d, 0);
    T.ao = this.target(hw, hh);
    T.ao2 = this.target(hw, hh);
    T.s1 = this.target(hw, hh);
    T.s2 = this.target(hw, hh);
    T.b1 = this.target(qw, qh);
    T.b2 = this.target(qw, qh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  bindInst(s, first) {
    const gl = this.gl,
      o = first * STRIDE;
    gl.bindBuffer(gl.ARRAY_BUFFER, s.buf);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, STRIDE, o);
    gl.vertexAttribPointer(3, 4, gl.FLOAT, false, STRIDE, o + 16);
    gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, true, STRIDE, o + 32);
    gl.vertexAttribPointer(5, 4, gl.UNSIGNED_BYTE, true, STRIDE, o + 36);
  }
  /* One pass over everything: sliced things first, then the figures, then the meshes. */
  scene(pair, F, set) {
    const gl = this.gl;
    gl.bindVertexArray(this.vao);
    gl.useProgram(pair[0].p);
    let u = pair[0].u;
    set(u);
    for (const d of F.sliced) {
      if (d.noShadow && F.pass === 'sh') continue;
      gl.uniform4f(u.uOff, d.x || 0, d.y || 0, d.z || 0, d.w || 0);
      if (u.uTint) gl.uniform4f(u.uTint, ...(d.tint || [0, 0, 0, 0]));
      if (u.uIntro) gl.uniform1f(u.uIntro, d.intro === undefined ? F.intro : d.intro);
      this.bindInst(d.s, d.first);
      gl.drawElementsInstanced(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0, d.count);
    }
    let veil = 0; // a ghost covers only some of the samples of every pixel
    for (const [list, prog] of [
      [F.actors, pair[1]],
      [F.meshes || [], pair[2]],
    ]) {
      if (!list.length) continue;
      gl.useProgram(prog.p);
      u = prog.u;
      set(u);
      for (const d of list) {
        if ((d.noShadow && F.pass === 'sh') || (d.ghost && F.pass !== 'main')) continue;
        if ((d.ghost || 0) !== veil) {
          veil = d.ghost || 0;
          if (veil) {
            gl.enable(gl.SAMPLE_COVERAGE);
            gl.sampleCoverage(veil, false);
          } else gl.disable(gl.SAMPLE_COVERAGE);
        }
        gl.uniformMatrix4fv(u.uM, false, d.m);
        if (u.uTint) gl.uniform4f(u.uTint, ...(d.tint || [0, 0, 0, 0]));
        if (d.s.mesh) {
          gl.bindVertexArray(d.s.vao);
          gl.drawElements(gl.TRIANGLES, d.s.mesh.i.length, gl.UNSIGNED_INT, 0);
          continue;
        }
        gl.uniform1f(u.uActW, d.aw || 0);
        this.bindInst(d.s, d.first);
        gl.drawElementsInstanced(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0, d.count);
      }
    }
    if (veil) gl.disable(gl.SAMPLE_COVERAGE);
  }
  quad(P, fbo, w, h, set) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, w, h);
    gl.useProgram(P.p);
    set(P.u);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  bind(i, t) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, t);
  }
  render(F) {
    if (this.lost) return;
    this.resize();
    const gl = this.gl,
      T = this.T,
      W = this.w,
      H = this.h,
      P = this.P;
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.depthFunc(gl.LEQUAL);
    const base = u => {
      gl.uniform4f(u.uSlice, F.slice[0], F.slice[1], F.slice[2], F.slice[3]);
      u.uTime && gl.uniform1f(u.uTime, F.time);
      u.uWind && gl.uniform1f(u.uWind, F.wind);
      u.uHeroUZ && gl.uniform2f(u.uHeroUZ, 0, F.hero[2]);
      u.uEye && gl.uniform3fv(u.uEye, F.eye);
      u.uHero && gl.uniform3fv(u.uHero, F.hero);
      u.uWin && gl.uniform1f(u.uWin, F.win);
      u.uHyper && gl.uniform1f(u.uHyper, F.hyper);
      u.uAsp && gl.uniform1f(u.uAsp, W / H);
      u.uSkyT && gl.uniform3fv(u.uSkyT, F.sky.t);
      u.uSkyB && gl.uniform3fv(u.uSkyB, F.sky.b);
      u.uSkyG && gl.uniform3fv(u.uSkyG, F.sky.g);
    };
    const skyU = u => {
      gl.uniform1f(u.uTime, F.time);
      gl.uniform1f(u.uHyper, F.hyper);
      gl.uniform1f(u.uAsp, W / H);
      gl.uniform3fv(u.uSkyT, F.sky.t);
      gl.uniform3fv(u.uSkyB, F.sky.b);
      gl.uniform3fv(u.uSkyG, F.sky.g);
    };
    /* shadows */
    F.pass = 'sh';
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shFbo);
    gl.viewport(0, 0, this.shadowSize, this.shadowSize);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.6, 3);
    this.scene([P.sh, P.shA, P.shM], F, u => {
      base(u);
      gl.uniformMatrix4fv(u.uVP, false, F.lvp);
    });
    gl.disable(gl.POLYGON_OFFSET_FILL);
    /* normals and depth at half size, for the soft contact shading */
    F.pass = 'pre';
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.pre.f);
    gl.viewport(0, 0, T.pre.w, T.pre.h);
    gl.clearColor(0.5, 0.5, 1, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.scene([P.pre, P.preA, P.preM], F, u => {
      base(u);
      gl.uniformMatrix4fv(u.uVP, false, F.vp);
      gl.uniformMatrix4fv(u.uV, false, F.v);
    });
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.bindVertexArray(this.empty);
    const aoR = 0.62,
      rad = ((aoR * F.p[5]) / F.dist) * 0.5;
    this.quad(P.ao, T.ao.f, T.ao.w, T.ao.h, u => {
      this.bind(0, T.pre.d);
      this.bind(1, T.pre.t);
      gl.uniform1i(u.uD, 0);
      gl.uniform1i(u.uN, 1);
      gl.uniformMatrix4fv(u.uIP, false, F.ip);
      gl.uniform2f(u.uRad, (rad * H) / W, rad);
      gl.uniform1f(u.uR, aoR);
    });
    this.quad(P.aob, T.ao2.f, T.ao.w, T.ao.h, u => {
      this.bind(0, T.ao.t);
      this.bind(1, T.pre.d);
      gl.uniform1i(u.uT, 0);
      gl.uniform1i(u.uD, 1);
      gl.uniform2f(u.uPx, 1 / T.ao.w, 1 / T.ao.h);
      gl.uniform1f(u.uNear, F.near);
    });
    /* the picture itself, with multisampled edges */
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms.f);
    gl.viewport(0, 0, W, H);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(P.sky.p);
    skyU(P.sky.u);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (F.lines && F.lines.n) this.lines(F.lines, W, H);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    F.pass = 'main';
    this.bind(0, this.shTex);
    this.bind(1, T.ao2.t);
    this.scene([P.main, P.mainA, P.mainM], F, u => {
      base(u);
      gl.uniformMatrix4fv(u.uVP, false, F.vp);
      gl.uniform1i(u.uSh, 0);
      gl.uniform1i(u.uAO, 1);
      gl.uniformMatrix4fv(u.uLVP, false, F.lvp);
      gl.uniform2f(u.uRes, W, H);
      gl.uniform3fv(u.uL, F.L);
      gl.uniform1f(u.uFar, F.far);
      gl.uniform3fv(u.uSunC, F.light.sun);
      gl.uniform3fv(u.uAmbC, F.light.amb);
      gl.uniform3fv(u.uBncC, F.light.bnc);
    });
    gl.disable(gl.CULL_FACE);
    if (F.flakes) {
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      gl.depthMask(false);
      gl.bindVertexArray(this.empty);
      gl.useProgram(P.flake.p);
      const u = P.flake.u;
      gl.uniformMatrix4fv(u.uVP, false, F.vp);
      gl.uniformMatrix4fv(u.uV, false, F.v);
      gl.uniform4f(u.uSlice, ...F.slice);
      gl.uniform1f(u.uTime, F.time);
      gl.uniform1f(u.uHeroZ, F.hero[2]);
      gl.uniform1f(u.uIntro, F.flakeA);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, F.flakes);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms.f);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.col.f);
    gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(this.empty);
    /* glow and the miniature-photo blur */
    this.quad(P.bright, T.b1.f, T.b1.w, T.b1.h, u => {
      this.bind(0, T.col.t);
      gl.uniform1i(u.uT, 0);
      gl.uniform2f(u.uPx, 1 / W, 1 / H);
    });
    for (let i = 0; i < 2; i++) {
      const k = 1 + i * 1.6;
      this.quad(P.blur, T.b2.f, T.b1.w, T.b1.h, u => {
        this.bind(0, T.b1.t);
        gl.uniform1i(u.uT, 0);
        gl.uniform2f(u.uPx, k / T.b1.w, 0);
      });
      this.quad(P.blur, T.b1.f, T.b1.w, T.b1.h, u => {
        this.bind(0, T.b2.t);
        gl.uniform1i(u.uT, 0);
        gl.uniform2f(u.uPx, 0, k / T.b1.h);
      });
    }
    this.quad(P.blur, T.s1.f, T.s1.w, T.s1.h, u => {
      this.bind(0, T.col.t);
      gl.uniform1i(u.uT, 0);
      gl.uniform2f(u.uPx, 1.1 / T.s1.w, 0);
    });
    this.quad(P.blur, T.s2.f, T.s1.w, T.s1.h, u => {
      this.bind(0, T.s1.t);
      gl.uniform1i(u.uT, 0);
      gl.uniform2f(u.uPx, 0, 1.1 / T.s1.h);
    });
    this.quad(P.fin, null, W, H, u => {
      this.bind(0, T.col.t);
      this.bind(1, T.b1.t);
      this.bind(2, T.s2.t);
      gl.uniform1i(u.uT, 0);
      gl.uniform1i(u.uB, 1);
      gl.uniform1i(u.uS, 2);
      gl.uniform1f(u.uTime, F.time);
      gl.uniform1f(u.uWarp, F.warp);
      gl.uniform1f(u.uFade, F.fade || 0);
      gl.uniform3fv(u.uFadeC, F.fadeC || [0, 0, 0]);
      gl.uniform1f(u.uTilt, F.tilt);
      u.uAsp && gl.uniform1f(u.uAsp, W / H);
    });
  }
  lines(L, W, H) {
    const gl = this.gl;
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ZERO, gl.ONE);
    gl.bindVertexArray(this.lineVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lineBuf);
    gl.bufferData(gl.ARRAY_BUFFER, L.data, gl.DYNAMIC_DRAW);
    gl.useProgram(this.P.line.p);
    gl.uniform2f(this.P.line.u.uRes, W, H);
    gl.uniform1f(this.P.line.u.uWid, (L.wid * H) / 900);
    gl.uniform4f(this.P.line.u.uCol, ...L.col);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, L.n);
    gl.disable(gl.BLEND);
  }
}
