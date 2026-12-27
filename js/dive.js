// Falling into a planet. One full-screen shader on its own canvas: real spherical layers,
// with patterns that keep rushing past at every scale so you always feel the fall.
import { profile, INSIDE, ISRC } from './interiors.js';
import { kelvin } from './render.js';
import { clamp, nf } from './math.js';

const STYLE = { space: 0, air: 1, ground: 2, rock: 3, soft: 4, metal: 5, crystal: 6, ice: 7, water: 8, gas: 9, plasma: 10 };
const VS = `attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}`;
const FS = `precision highp float;varying vec2 v;
uniform vec2 res;uniform mat3 look;uniform float r,hIn,time,ph,frac,dep,seed,spd;
uniform vec3 A,B,dA,dB,uA,uB,hot,dHot;uniform float S,dS,uS,edge,expo;
const float LU=90.;
float h1(float n){return fract(sin(n)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){return vec3(h3(p),h3(p+19.7),h3(p+41.3));}
vec2 h22(vec2 p){return vec2(h2(p),h2(p+17.3));}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s;}
float fb3(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n3(p);p=p.yzx*2.03+5.1;a*=.5;}return s;}
vec3 vor(vec2 p){vec2 g=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y)),q=o+h22(g+o)-f;float d=dot(q,q);if(d<a){b=a;a=d;id=h2(g+o+5.);}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b)-sqrt(a),id);}
vec3 vo3(vec3 p){vec3 g=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 o=vec3(float(x),float(y),float(z)),q=o+h33(g+o)-f;float d=dot(q,q);if(d<a){b=a;a=d;id=h3(g+o+7.);}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b)-sqrt(a),id);}
bool solid(float s){return (s>2.5&&s<4.5)||(s>5.5&&s<7.5);}
// the surface of a layer, seen from above
vec3 face(float s,vec2 p,vec3 a,vec3 b,vec3 e){
  if(s<1.5){float n=fbm(p*.5),m=fbm(p*1.7+n*2.5);return mix(a*.35,b,smoothstep(.25,.75,n*.5+m*.5));}
  if(s<2.5){float n=fbm(p*.6),m=fbm(p*2.6+n*3.),k=fbm(p*11.);return mix(b,a,smoothstep(.455,.52,n+.30*(m-.5)))*(.40+.8*m)*(.7+.6*k);}
  if(s<3.5||(s>5.5&&s<6.5)){vec3 w=vor(p*.8+fbm(p*2.)*.4);float g=fbm(p*5.);return mix(a,b,w.z)*(.15+.75*g)+e*(1.-smoothstep(0.,.07,w.y))*1.6+e*.10;}
  if(s<4.5){float n=fbm(p*.6),m=fbm(p*1.8+n*3.);return mix(a*.25,b*.6,m)*.5+e*pow(smoothstep(.38,.72,m),1.6)*1.9;}
  if(s<5.5){vec2 q=p*.6+1.2*vec2(fbm(p*.5+time*.05),fbm(p*.5+7.-time*.05));float m=fbm(q*1.6),k=pow(1.-abs(2.*m-1.),6.);return a*.22+b*.35*m+e*(.35*m+1.5*k);}
  if(s<7.5){vec3 w=vor(p*.7+.3*fbm(p*1.5));return mix(a,b,.2+.8*w.z)*(.30+.5*fbm(p*4.))+vec3(.5,.75,.95)*(1.-smoothstep(0.,.05,w.y))*.7;}
  if(s<8.5){float n=fbm(p*.7+time*.03);return mix(a*.6,b*.7,n*n*1.4)+e*n*.5;}
  if(s<9.5){float n=fbm(p*vec2(.4,1.)+time*.02);return mix(a*.5,b*.8,n)+e*n*.5;}
  vec3 w=vor(p*.9+.35*vec2(fbm(p+time*.05),fbm(p+4.-time*.05)));return mix(b*1.1,a*.45,smoothstep(.1,.75,w.x))+e*(1.-w.x)*.5;}
// walls of the shaft through a solid layer
vec3 wall(vec3 P,float t,float below){
  float g=fb3(P*4.5);vec3 c;
  float lamp=2.1*exp(-t*.16)+.10,up=below;
  if(S<3.5){float st=fb3(P*vec3(.35,.35,1.5)+3.);vec3 w=vo3(P*vec3(.95,.95,1.35)+.45*g);float ck=1.-smoothstep(0.,.055,w.y);
    c=mix(A,B,clamp(st*1.5-.3+.35*(w.z-.5),0.,1.))*(.22+1.05*g)*mix(1.,.35,ck);c*=lamp+up*dHot*1.6+hot*.35;return c+hot*ck*2.3*(.6+.6*sin(time*1.3+w.z*9.)*.3);}
  if(S<4.5){vec3 q=P*.55+1.5*vec3(fb3(P*.45+vec3(0,0,time*.05)),fb3(P*.45+7.),g*.3);float f=fb3(q*2.1),k=smoothstep(.44,.66,f);
    c=mix(A*.20,B*.55,g)*(lamp+up*dHot);return c*(1.-.6*k)+hot*(pow(k,1.7)*2.5+.10)*(.7+.6*g);}
  if(S<6.5){vec3 w=vo3(P*.62),z=vo3(P*1.7+4.);float l=fract(w.z*5.3+z.z*.4);
    c=mix(A,B,l)*(.10+1.0*l*l)*(lamp*.8+hot*1.3);return c+hot*(.10+.9*(1.-smoothstep(0.,.05,w.y))+.8*pow(l,8.));}
  vec3 w=vo3(P*.75+.35*g),z=vo3(P*2.6);float ck=1.-smoothstep(0.,.05,w.y),dk=mix(1.,.16,frac);
  c=mix(A*.55,B,w.z*.7+.3*z.z)*(.18+.55*g+.35*z.z)*(lamp+.9*dk);return c+vec3(.55,.8,1.)*ck*(.55*dk+.35*lamp)+A*.12*dk;}
void main(){
  vec2 q=(v-vec2(0.,.12))*vec2(res.x/res.y,1.)*.66;if(res.x<res.y)q*=1.25;vec3 d=look*normalize(vec3(q,-1.));
  float dn=smoothstep(.3,-1.,d.z),rem=(1.-frac)*LU,abv=frac*LU;vec3 c;
  vec3 dGlow=dHot*1.15+mix(dA,dB,.6)*.16;
  if(S<2.5&&hIn>=0.){ // the way down to the surface, over a curved horizon
    bool sp=S<.5;float bz=r*d.z,cc=hIn*(2.*r-hIn),k=bz*bz-cc,day=sp?0.:1.;
    vec3 zen=A*mix(.05,.55,frac*frac),hor=B*mix(.35,1.05,frac);
    c=sp?vec3(.002,.003,.006):mix(hor,zen,pow(clamp(d.z+.12,0.,1.),.45));
    if(sp||frac<.5){vec2 g=vec2(atan(d.y,d.x)*34.,d.z*46.);float n=h2(floor(g));if(n>.975&&d.z>-.35)c+=vec3(.9,.95,1.)*smoothstep(.28,.0,length(fract(g)-.5))*(n-.97)*34.*(sp?1.:1.-2.*frac);}
    if(d.z<0.&&k>0.){float t=cc/(-bz+sqrt(k)),h=max(hIn,1e-6);vec2 p=d.xy*t/max(h,.0012)*1.1;vec2 w=d.xy*t*90.+seed;
      vec3 g=mix(face(dS,w*.35,dA,dB,dHot),face(dS,w*5.,dA,dB,dHot),.45);float l=smoothstep(.02,.0012,h);g=mix(g,g*(.55+.9*fbm(w*60.)),l);
      float hz=1.-exp(-t/max(h*7.,.0008));c=sp?g*1.25:mix(g*1.1,hor*.95,clamp(hz*(.25+.75*frac)+.12,0.,1.));
      if(!sp){float n=fbm(p*1.2+vec2(time*.02,seed));c=mix(c,vec3(1.)*(.55+.45*dot(B,vec3(.33))),smoothstep(.52,.85,n)*.55*smoothstep(1.,.35,frac));}}
    float rim=smoothstep(.10,.0,abs(sqrt(max(k,0.))/max(r,1.)))*(k<0.||d.z>0.?0.:1.);c+=hor*rim*.35*day;
  }else if(solid(S)){
    float R0=1.75,L=max(length(d.xy),1e-4),t=R0/L,z=t*d.z;
    float an=atan(d.y,d.x);t*=1.+.16*(fb3(vec3(cos(an)*1.6,sin(an)*1.6,(z-dep)*.55))-.5);z=t*d.z;
    float below=d.z<0.?exp(-max(rem+z,0.)*.075):0.;
    if(d.z<0.&&-z>rem){float t2=rem/-d.z;c=face(dS,d.xy*t2*.35+seed,dA,dB,dHot)*(1.15)+dHot*.12;float f=exp(-t2*.012);c=mix(dGlow,c,f);c*=1.+.5*exp(-rem*.1);}
    else if(d.z>0.&&z>abv){c=(uB*.5+uA*.2)*exp(-abv*.02)*1.2;}
    else{c=wall(vec3(d.xy*t,z-dep),t,below);float f=exp(-t*.032);vec3 fg=d.z<0.?hot*.42+dGlow*exp(-rem*.022)*.9+mix(A,B,.5)*.03:uB*exp(-abv*.05)*.5+hot*.05;c=mix(fg,c,f);}
    c+=(hot*.5+dGlow*exp(-rem*.03))*pow(max(-d.z,0.),22.)*.55;
  }else{
    bool wa=S>7.5&&S<8.5,air=S<1.5,me=S>4.5&&S<5.5,pl=S>9.5;
    vec3 lo=air?mix(B,A,frac)*.55:wa?A*.18:me?A*.05+hot*.16:pl?A*.45+hot*.25:A*.12+hot*.18,hi=air?mix(B*1.05,A*.45,frac):wa?mix(B*.55,A*.10,min(frac*2.2,1.)):me?A*.03+hot*.05:pl?A*.25:A*.06;
    c=mix(hi,lo,smoothstep(.55,-.7,d.z));
    if(d.z<0.){float t=rem/-d.z;vec3 f=face(dS,d.xy*t*.10+seed,dA,dB,dHot);c=mix(c,f*1.1+dHot*.1,exp(-t*(air?.020:.026))*(solid(dS)||dS<2.5?1.:.85));}
    float z=abs(d.z),dw=d.z<0.?1.:0.;
    for(int i=0;i<6;i++){float f=ph+float(i)/6.,s=fract(f),id=floor(f)+float(i)*13.,k=dw>.5?s:1.-s,y=pow(.012,k);vec2 p=d.xy/max(z,.06)*y*9.+vec2(id*3.71,id*1.93);
      float al=(dw>.5?smoothstep(0.,.25,s)*(1.-smoothstep(.86,1.,s)):smoothstep(1.,.8,s)*smoothstep(0.,.1,s)*.6)*smoothstep(.05,.42,z);vec3 m;float o;
      if(air){float n=fbm(p*.45+id),m2=fbm(p*1.3+n*2.4);o=smoothstep(.46,.78,n*.6+m2*.5)*.8;m=mix(A*.35,B*1.15,smoothstep(.35,.75,m2))*mix(1.,.38,frac);}
      else if(wa){float n=fbm(p*.6+time*.02);o=.22*n;m=mix(A*.5,B*.6,n)+hot*n*.6;}
      else if(me){vec2 w=p*.42+1.1*vec2(fbm(p*.35+time*.06),fbm(p*.35+9.-time*.05));float n=fbm(w*1.7),k2=pow(1.-abs(2.*n-1.),9.);o=.30*n+.62*k2;m=A*.10+hot*(.16+1.9*k2)+B*k2*.35;}
      else if(pl){vec3 w=vor(p*.5+.3*vec2(fbm(p*.5+time*.05),fbm(p*.5+4.)));float g=1.-smoothstep(.1,.72,w.x);o=.30+.30*g;m=mix(A*.35,B*1.05,g)+hot*g*.35;}
      else{float n=fbm(p*vec2(.30,.8)+vec2(time*.02,id)),m2=fbm(p*.7+n*3.);o=smoothstep(.35,.75,m2)*.55;m=mix(A*.25,B*.65,m2)+hot*m2*m2*.8;}
      c=mix(c,m,al*o);}
    c+=(hot*.35+dHot*exp(-rem*.03)*.5)*pow(max(-d.z,0.),10.)*(air?.0:.6);
    // drifting specks: snow, droplets, sparks
    for(int j=0;j<3;j++){float R0=2.2+float(j)*2.6,t=R0/max(length(d.xy),1e-3),zz=t*d.z-dep*(1.+.0*float(j)),an=atan(d.y,d.x)/6.2831853+.5;float N=26.+float(j)*13.;vec2 g=vec2(an*N,zz*.42+float(j)*31.),i=floor(g),f=fract(g)-.5;i.x=mod(i.x,N);float n=h2(i+3.);if(n>.86){vec2 o2=(h22(i)-.5)*.6;float w=.05+.05*h2(i+9.);float dd=length((f-o2)*vec2(1.,1./(1.+spd*3.)));c+=(wa?vec3(.55,.85,1.):air?B*.7:hot*1.6+B*.5)*smoothstep(w*2.,0.,dd)*exp(-t*.055)*(air?.25:1.1);}}
  }
  c=mix(c,dA*.25+dB*.35+dHot*.9,edge*.8);
  c*=1.-.40*dot(v*.74,v*.74);c=max(c,0.)*expo;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
  c=pow(clamp(c,0.,1.),vec3(.4545));c+=(h2(gl_FragCoord.xy+fract(time)*61.)-.5)*.014;gl_FragColor=vec4(c,1.);}`;

const rgb = h => { const n = parseInt(h.length === 4 ? h.replace(/#(.)(.)(.)/, '#$1$1$2$2$3$3').slice(1) : h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].map(v => (v / 255) ** 2.2); };
const glow = T => { if (!T || T < 750) return [0, 0, 0]; const k = kelvin(Math.max(1350, Math.min(T * .82, 6500))), s = clamp((T - 750) / 3200, .05, 1) ** 1.1 * .62; return [k.r * s, k.g * s, k.b * s]; };
const fmtT = T => { if (T == null) return 'no air'; const c = T - 273.15; return c >= 99500 ? nf(c / 1e6, c < 1e6 ? 2 : 1) + ' million °C' : nf(Math.round(c / (Math.abs(c) > 1000 ? 10 : 1)) * (Math.abs(c) > 1000 ? 10 : 1), 0) + ' °C'; };
const fmtP = P => { const a = P / 101325; if (P <= 0) return ['none', 'a vacuum']; if (a < .01) return ['almost none', 'close to a vacuum']; if (a < 1000) return [nf(a, a < 10 ? 2 : 0) + ' ×', a < 1.2 ? '' : 'like ' + nf((a - 1) * 10, 0) + ' m under the sea']; if (a < 1e6) return [nf(+a.toPrecision(3), 0) + ' ×', nf(a / 1072, a < 1e4 ? 1 : 0) + ' × the deepest ocean trench']; return [nf(+(a / 1e6).toPrecision(3), 2) + ' million ×', a > 1e9 ? '' : nf(+(a / 1072).toPrecision(2), 0) + ' × the deepest ocean trench']; };
export { fmtT };

export const dive = { on: false };
let gl, prog, U = {}, cv, hud, onExit, st, scale = 1, slow = 0;
const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };

function setup() {
  cv = document.getElementById('dive'); gl = cv.getContext('webgl', { antialias: false, powerPreference: 'high-performance' }); if (!gl) return false;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  for (let i = 0; i < gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(prog, i).name; U[n] = gl.getUniformLocation(prog, n); }
  let q = null; cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); q = [e.clientX, e.clientY]; });
  cv.addEventListener('pointermove', e => { if (!q) return; if (e.pointerType === 'touch') { st.yaw -= (e.clientX - q[0]) * .004; push((q[1] - e.clientY) * .0022); q = [e.clientX, e.clientY]; return; } st.auto = false; st.yaw -= (e.clientX - q[0]) * .004; st.pitch = clamp(st.pitch - (e.clientY - q[1]) * .004, -1.55, 1.3); q = [e.clientX, e.clientY]; });
  const off = () => q = null; cv.addEventListener('pointerup', off); cv.addEventListener('pointercancel', off);
  // the same gesture that zooms in from space keeps taking you deeper; the other way brings you back up and out
  cv.addEventListener('wheel', e => { e.preventDefault(); const y = e.deltaY * (e.deltaMode ? 30 : 1), notch = Math.abs(y) >= 100 && !e.ctrlKey; if (!st.sign && y) st.sign = Math.sign(y); push((notch ? Math.sign(y) * .09 : clamp(y, -90, 90) * (e.ctrlKey ? .005 : .0009)) * st.sign); }, { passive: false });
  let pd = 0; const gap = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  cv.addEventListener('touchstart', e => { if (e.touches.length === 2) { pd = gap(e); q = null; } }, { passive: true }); cv.addEventListener('touchmove', e => { if (e.touches.length === 2 && pd) { q = null; const d = gap(e); push(Math.log(d / pd) * 1.1); pd = d; } }, { passive: true });
  return true;
}
export function push(du) { if (!dive.on || st.time < st.hold) return; // a short hold, so one long flick doesn't take you straight to the core
  if (st.play && du) { st.play = false; ui(); } if (st.u <= st.min + .001 && du < 0) { st.out -= du; if (st.out > .22) stop(); return; } st.out = 0; st.sc = clamp(st.sc + du, -.5, .5); }
export function start(name, R, exit, seedU = 0, opt = {}) {
  if (!gl && !setup()) return false; const p = profile(name, R); if (!p) return false; onExit = exit;
  st = { p, n: p.layers.length + 1, u: seedU, speed: 1, play: !opt.scroll, sc: 0, out: 0, min: opt.min || 0, hold: opt.scroll ? .7 : 0, sign: opt.scroll ? -1 : 0, back: opt.back || 'Back to space', yaw: .3, pitch: -.62, auto: true, ph: 0, time: 0, last: -2, R };
  dive.on = true; document.body.classList.add('diving'); cv.hidden = false; buildHud(); requestAnimationFrame(() => cv.classList.add('in')); return true;
}
export function stop() { if (!dive.on) return; dive.on = false; cv.classList.remove('in'); document.body.classList.remove('diving'); hud.hidden = true; setTimeout(() => { if (!dive.on) cv.hidden = true; }, 500); onExit?.(st.p.name); }
export const state = () => st && { u: st.u, n: st.n, r: radius(), play: st.play };
export const seek = u => { st.u = clamp(u, 0, st.n); };
export const pause = () => { st.play = false; };

// u runs 0..n: the sky first, then one step per layer
const radius = () => { const { p, u, R } = st; if (u < 1) return R + p.sky.h * (1 - u) ** 1.25; const i = Math.min(Math.floor(u) - 1, p.layers.length - 1), l = p.layers[i], x = Math.min(u - 1 - i, 1); return l.ro + (l.ri - l.ro) * x; };

function buildHud() {
  hud = document.getElementById('divehud'); hud.textContent = ''; hud.hidden = false; const { p } = st;
  const g = el('div', 'gauge'); g.setAttribute('role', 'slider'); g.setAttribute('aria-label', 'Depth'); g.tabIndex = 0; const bar = el('div', 'gbar'); st.seg = [];
  const segs = [{ name: p.sky.name, a: p.sky.style === 'space' ? '#141a2a' : p.sky.b, b: p.sky.style === 'space' ? '#141a2a' : p.sky.a }, ...p.layers]; segs.forEach((l, i) => { const s = el('button', 'seg'); s.style.background = `linear-gradient(${l.b},${l.a})`; s.append(el('span', '', l.name)); s.title = 'Jump to ' + l.name; s.onclick = () => { st.u = i + .02; st.play = true; ui(); }; bar.append(s); st.seg.push(s); });
  st.mark = el('i', 'mark'); bar.append(st.mark); g.append(bar); hud.append(g);
  const c = el('div', 'dcard'); st.k = el('p', 'k'); st.h = el('h1'); st.t = el('p'); st.y = el('p', 'you'); st.unc = el('p', 'src'); c.append(st.k, st.h, st.t, st.y, st.unc); hud.append(c); st.card = c;
  const r = el('div', 'reads'); st.R4 = {}; for (const [k, t] of [['d', 'Depth'], ['T', 'Temperature'], ['P', 'Pressure, × Earth’s air'], ['g', 'Your weight']]) { const b = el('div', 'rd'), v = el('b'), s = el('small'); b.append(el('span', '', t), v, s); r.append(b); st.R4[k] = [v, s]; } hud.append(r);
  const x = el('div', 'dctl'); const mk = (t, f, cls) => { const b = el('button', cls, t); b.onclick = f; x.append(b); return b; }; const sn = document.getElementById('z-snd'); if (sn) { const lab = () => sn.getAttribute('aria-pressed') === 'true' ? 'Mute' : 'Unmute', b = mk(lab(), () => { sn.click(); b.textContent = lab(); }); }
  st.pb = mk('Pause', () => { if (st.u >= st.n) { st.u = 0; st.play = true; } else st.play = !st.play; ui(); }); st.sb = mk('Speed 1×', () => { st.speed = { 1: 2, 2: 4, 4: .5, .5: 1 }[st.speed]; ui(); }); mk(st.back, stop, 'main'); hud.append(x); st.last = -2; ui();
}
function ui() { st.pb.textContent = st.u >= st.n ? 'Dive again' : st.play ? 'Pause' : 'Keep falling'; st.sb.textContent = 'Speed ' + st.speed + '×'; }
const set = (e, v) => { if (e._v !== v) e.textContent = e._v = v; };
function text() {
  const { p, R4 } = st, r = radius(), q = p.at(Math.max(r, 0)), i = st.u >= st.n ? p.layers.length : Math.floor(st.u) - 1;
  const d = p.R - r; set(R4.d[0], d < 0 ? nf(-d, -d < 20 ? 1 : 0) + ' km up' : nf(d, d < 20 ? 1 : 0) + ' km'); set(R4.d[1], d < 0 ? (p.gas ? 'above the cloud tops' : 'above the ground') : nf(Math.min(d / p.R * 100, 100), d / p.R < .01 ? 1 : 0) + '% of the way down');
  set(R4.T[0], fmtT(q.T)); set(R4.T[1], q.T > 5200 && q.T < 6300 && !p.sun ? 'like the Sun’s surface' : q.T > 1450 && q.T < 1900 ? 'hot enough to melt steel' : q.T > 700 && q.T < 1000 ? 'glowing dull red' : q.T > 601 && q.T <= 700 ? 'melts lead' : ''); const [a, b] = fmtP(q.P); set(R4.P[0], a); set(R4.P[1], b);
  const w = q.g / 9.81; set(R4.g[0], r < p.R * .004 ? 'zero' : nf(w, w < 1 ? 2 : 1) + ' × normal'); set(R4.g[1], r < p.R * .004 ? 'pulled equally from all sides' : '70 kg would feel like ' + nf(w * 70, w * 70 < 10 ? 1 : 0) + ' kg');
  st.mark.style.top = st.u / st.n * 100 + '%';
  if (i === st.last) return; st.last = i; const end = i >= p.layers.length, l = i < 0 ? p.sky : p.layers[Math.min(i, p.layers.length - 1)];
  set(st.k, end ? p.name : i < 0 ? 'Falling towards ' + (p.name === 'Moon' || p.name === 'Sun' ? 'the ' : '') + p.name : p.name + ', layer ' + (i + 1) + ' of ' + p.layers.length); set(st.h, end ? 'You reached the centre' : l.name); set(st.t, end ? nf(p.R, 0) + ' km of ' + (p.gas ? 'gas, liquid and dissolved rock' : 'planet').replace('planet', p.name === 'Moon' || INSIDE[p.name].M < .15 && p.name !== 'Pluto' ? 'moon' : 'planet') + ' in every direction. There is no down any more: every way is up.' : l.text);
  set(st.y, end ? 'Gravity is zero here, because everything around you pulls equally.' : l.you); set(st.unc, 'Illustration. Nobody has photographed the inside of a planet. Temperatures and pressures come from published models.' + (p.uncertain ? ' ' + p.uncertain : ''));
  st.card.classList.remove('sw'); st.card.offsetWidth; st.card.classList.add('sw'); st.seg.forEach((s, k) => s.classList.toggle('on', k === (end ? st.n - 1 : i + 1))); if (end) { st.play = false; ui(); }
}
export function tick(dt) {
  if (!dive.on) return; const { p } = st; st.time += dt; const v = st.play && st.u < st.n ? st.speed * (st.u < 1 ? .15 : .125) : 0;
  const gl2 = st.sc * (1 - Math.exp(-dt * 8)); st.sc -= gl2; const u0 = st.u; st.u = clamp(st.u + v * dt + gl2, Math.min(st.u, st.min), st.n); st.ph += (v * 3.4 + .010) * dt + (st.u - u0 - v * dt) * 3.4;
  const w = innerWidth, h = innerHeight; if (dt > .03) slow++; else slow = Math.max(0, slow - .3); if (slow > 25 && scale > .4) { scale *= .75; slow = 0; }
  const k = Math.min(devicePixelRatio || 1, 1.25) * scale, W = Math.round(w * k), H = Math.round(h * k); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } gl.viewport(0, 0, W, H);
  if (st.auto) { const g = st.u < 1 ? -.60 - .66 * st.u ** 1.6 : -1.26; st.pitch += (g - st.pitch) * Math.min(1, dt * 3); }
  const r = radius(), i = st.u < 1 ? -1 : Math.min(Math.floor(st.u) - 1, p.layers.length - 1), L = p.layers, cur = i < 0 ? { ...p.sky, ro: p.R + p.sky.h, ri: p.R } : L[i], nx = L[i + 1], pv = i > 0 ? L[i - 1] : i === 0 ? p.sky : null;
  const ground = i < 0 && INSIDE[p.name].ground, R = p.R, x = st.u >= st.n ? 1 : st.u % 1, q = p.at(r), T = i < 0 && p.sky.style !== 'plasma' ? 0 : Math.max(q.T || 0, 0);
  const cy = Math.cos(st.yaw), sy = Math.sin(st.yaw), pt = st.pitch, cp = Math.cos(pt), sp = Math.sin(pt), fw = [cy * cp, sy * cp, sp], rt = [sy, -cy, 0], up = [-cy * sp, -sy * sp, cp];
  gl.uniformMatrix3fv(U.look, false, [...rt, ...up, -fw[0], -fw[1], -fw[2]]);
  const f = (n, ...a) => U[n] && gl['uniform' + a.length + 'f'](U[n], ...a);
  f('res', W, H); f('r', r / R); f('hIn', i < 0 ? Math.max(r - R, 1e-7 * R) / R : -1); f('time', st.time % 1000); f('ph', st.ph % 600); f('frac', nx || i < 0 ? x : x * .55); f('dep', (i + 1) * 100 + x * 90); f('spd', v ? Math.min(st.speed, 3) * .5 : 0); f('seed', (i + 3) * 7.31);
  f('A', ...rgb(cur.a)); f('B', ...rgb(cur.b)); f('S', STYLE[cur.style]); const tint = (g, b) => { const l = Math.max(...g), c = rgb(b), m = Math.max(...c, .01); return g.map((x, k) => x * .35 + l * .65 * (c[k] / m) ** 1.5); }; f('hot', ...tint(glow(T), cur.b)); f('expo', (cur.style === 'plasma' ? .62 : cur.style === 'crystal' ? .55 : cur.style === 'metal' ? .72 : cur.style === 'ice' ? .6 : cur.style === 'air' ? .8 : .95));
  const n2 = ground ? { a: ground[0], b: ground[1], style: 'ground' } : nx || cur, n2T = ground ? 0 : nx ? p.at(nx.ro * .9999).T : T; f('dA', ...rgb(n2.a)); f('dB', ...rgb(n2.b)); f('dS', STYLE[n2.style]); f('dHot', ...tint(glow(n2T), n2.b));
  const o = pv || cur; f('uA', ...rgb(o.a)); f('uB', ...rgb(o.b)); f('uS', STYLE[o.style]);
  const e = nx || i < 0 ? Math.max(0, 1 - (1 - x) / .05) : 0, e2 = st.u >= 1 ? Math.max(0, 1 - x / .05) : 0; if (e2 > 0) { f('dA', ...rgb(cur.a)); f('dB', ...rgb(cur.b)); f('dHot', ...tint(glow(T), cur.b)); } f('edge', Math.max(e * e, e2 * e2) * .96);
  gl.drawArrays(gl.TRIANGLES, 0, 3); text();
}
