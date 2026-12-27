import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
// Drawing. The focus point is always at the scene origin and the camera is always 1 unit away,
// so nothing jitters: only camera-relative numbers ever reach the graphics card.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AU, LY, DAY, rad, add, sub, mul, len, dot, norm, sc, smooth, clamp, radec, cross } from './math.js';
import { W, P, basis, S, orbitPoints, satState, satsValid, get } from './world.js';

export const asset = p => (window.SPACEIT_ASSETS && window.SPACEIT_ASSETS[p]) || p;
export const V3 = v => new THREE.Vector3(...sc(v));
export const layers = { orbits: 1, labels: 1, moons: 1, small: 1, belts: 1, sats: 1, craft: 1, trails: 1, sites: 1, stars: 1, exo: 1, bh: 1, galaxy: 1, clouds: 1, borders: 1, pads: 1 };
export const R = { trueScale: false, maxEnlarge: 1, w: 1, h: 1 };

let renderer, scene, camera, sunLight, loader, texLoader;
const NOISE = `
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const CUT = 'uniform float cutOn;uniform vec3 cA,cB,cC;\n', CUTF = 'if(cutOn>.5){vec3 cw=cameraPosition-v-cC;if(dot(cw,cA)>0.&&dot(cw,cB)>0.)discard;}\n';
const cutU = () => ({ cutOn: { value: 0 }, cA: { value: new THREE.Vector3() }, cB: { value: new THREE.Vector3() }, cC: { value: new THREE.Vector3() } });
const LOGV = '#include <common>\n#include <logdepthbuf_pars_vertex>\n', LOGF = '#include <common>\n#include <logdepthbuf_pars_fragment>\n';

export function init(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setClearColor(0x04060c);
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(45, 1, 1e-5, 1e13);
  sunLight = new THREE.DirectionalLight(0xfff4e2, 3.2); scene.add(sunLight, sunLight.target, new THREE.AmbientLight(0x8fa8d8, .22));
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .22;
  loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); texLoader = new THREE.TextureLoader();
  return { renderer, scene, camera };
}
export function resize(w, h, shiftX, shiftY) {
  R.w = w; R.h = h; renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.setViewOffset(w, h, shiftX, shiftY, w, h); camera.updateProjectionMatrix(); R.sx = shiftX; R.sy = shiftY;
}
const texCache = {};
function tex(name, cb, color = true) {
  if (texCache[name]) { if (cb) texCache[name].image ? cb(texCache[name]) : texCache[name].cbs.push(cb); return texCache[name]; }
  const t = texCache[name] = texLoader.load(asset('textures/' + name), x => { x.cbs.forEach(f => f(x)); x.cbs = []; });
  t.cbs = cb ? [cb] : []; if (color) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const px1 = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255]), 1, 1); px1.needsUpdate = true;
const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
const clear = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); clear.needsUpdate = true;
const GEO = [new THREE.SphereGeometry(1, 48, 32), new THREE.SphereGeometry(1, 160, 96)];

// ---- planets and moons with real maps
const bodyMat = () => new THREE.ShaderMaterial({
  uniforms: { ...cutU(), map: { value: px1 }, night: { value: black }, clouds: { value: black }, ring: { value: clear }, sun: { value: new THREE.Vector3(1, 0, 0) }, sunL: { value: new THREE.Vector3(1, 0, 0) }, tint: { value: new THREE.Color(1, 1, 1) }, earth: { value: 0 }, cloudOn: { value: 1 }, ringOn: { value: 0 }, rim: { value: new THREE.Color(0, 0, 0) }, amb: { value: .018 }, det: { value: clear }, db: { value: new THREE.Vector4(0, 0, 1, 1) }, near: { value: 0 }, soft: { value: .05 } },
  vertexShader: LOGV + `varying vec2 u;varying vec3 n,v,l;void main(){u=uv;l=position;n=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);v=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
  #include <logdepthbuf_vertex>
  }`,
  fragmentShader: LOGF + CUT + `uniform sampler2D map,night,clouds,ring,det;uniform vec4 db;uniform float near;uniform vec3 sun,sunL,tint,rim;uniform float earth,cloudOn,ringOn,amb,soft;varying vec2 u;varying vec3 n,v,l;
  void main(){
  #include <logdepthbuf_fragment>
  ${CUTF}vec3 N=normalize(n),E=normalize(v);float d=dot(N,sun),day=smoothstep(-soft,soft*1.6,d)*max(d,0.)+smoothstep(-soft*2.,soft,d)*.02;
  vec3 c=texture2D(map,u).rgb*tint;
  if(earth>.5){float sea=smoothstep(.02,.12,c.b-c.r);vec3 H=normalize(sun+E);float sp=pow(max(dot(N,H),0.),60.)*sea*.5;
    if(near>0.){vec2 q=(u-db.xy)/db.zw;q.x-=floor(q.x);vec2 e=smoothstep(vec2(0.),vec2(.07),q)*smoothstep(vec2(0.),vec2(.07),1.-q);float a=q.y>0.&&q.y<1.?e.x*e.y:0.;vec4 g=texture2D(det,clamp(q,0.,1.));float gs=smoothstep(.09,.02,g.r)*smoothstep(.0,.02,g.b-g.r);g.rgb=mix(g.rgb,pow(c*.8,vec3(1.16)),gs*.92);c=mix(c,pow(g.rgb,vec3(.86))*1.25,a*near*g.a);}
    float k=texture2D(clouds,u).r*cloudOn*(1.-.93*near);float sh=texture2D(clouds,u+vec2(-.0012,.0008)).r*cloudOn*(1.-.93*near);
    c=c*1.12*(1.-.45*sh);c=mix(c,vec3(.93),smoothstep(.12,.95,k)*.95);vec3 lit=c*(max(day*1.25,near*.5)+amb)+sp*(1.-k)*day*vec3(1.,.9,.72);
    vec3 dusk=vec3(1.,.45,.2)*smoothstep(-.12,.02,d)*(1.-smoothstep(.02,.24,d))*.10;
    vec3 nt=texture2D(night,u).rgb;lit+=pow(nt,vec3(1.35))*vec3(1.5,1.15,.72)*1.6*(1.-smoothstep(-.12,.04,d))*(1.-.75*k)*(1.-.8*near)+dusk*c;c=lit;}
  else{float sh=1.;if(ringOn>.5){float k=-l.y/(abs(sunL.y)<1e-4?1e-4:sunL.y);if(k>0.){vec3 q=l+k*sunL;float r=length(q.xz);if(r>1.236&&r<2.327)sh=1.-.82*texture2D(ring,vec2((r-1.236)/1.091,.5)).a;}}
    c=c*(day*1.3*sh+amb);}
  float f=pow(1.-max(dot(N,E),0.),3.5);c+=rim*f*smoothstep(-.25,.45,d);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }`
});
// ---- worlds nobody has photographed
const procMat = (o) => new THREE.ShaderMaterial({
  uniforms: { sun: { value: new THREE.Vector3(1, 0, 0) }, cls: { value: o.cls ?? 0 }, T: { value: o.teq ?? 260 }, seed: { value: o.seed ?? 3 }, base: { value: new THREE.Color(o.color) }, plain: { value: o.kind === 'exo' ? 0 : 1 }, rim: { value: new THREE.Color(0, 0, 0) } },
  vertexShader: LOGV + `varying vec3 n,v,l;void main(){l=position;n=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);v=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
  #include <logdepthbuf_vertex>
  }`,
  fragmentShader: LOGF + NOISE + `uniform vec3 sun,base,rim;uniform float cls,T,seed,plain;varying vec3 n,v,l;
  void main(){
  #include <logdepthbuf_fragment>
  vec3 N=normalize(n),E=normalize(v),p=normalize(l),q=p*2.2+seed;float d=dot(N,sun),day=smoothstep(-.06,.1,d)*max(d,0.);vec3 c,glow=vec3(0.);float a=fbm(q),b=fbm(q*3.1+a*2.);
  if(plain>.5){float cr=smoothstep(.55,.62,n3(p*9.+seed))*.18;c=base*(.45+.75*b-cr);}
  else if(cls<1.5){float land=smoothstep(.47,.53,a+.12*b);
    if(T>1000.){c=mix(vec3(.05,.035,.03),vec3(.16,.10,.08),b);float k=1.-smoothstep(.0,.07,abs(a-.5));glow=vec3(1.,.28,.05)*k*k*(.6+.8*b)+vec3(.5,.08,.01)*smoothstep(1500.,2600.,T)*max(d,0.);}
    else if(T>340.){c=mix(vec3(.62,.42,.27),vec3(.86,.70,.48),a+.3*b-.1);c*=.75+.5*b;}
    else if(T>185.){c=mix(vec3(.03,.12,.28),mix(vec3(.20,.30,.14),vec3(.52,.44,.30),b),land);float cl=smoothstep(.5,.72,fbm(q*2.+vec3(0.,p.y*3.,9.)));c=mix(c,vec3(.92),cl*.85);c=mix(c,vec3(.9,.95,1.),smoothstep(.78,.9,abs(p.y)+.1*b));}
    else{c=mix(vec3(.62,.74,.86),vec3(.93,.96,1.),b);c-=.25*(1.-smoothstep(0.,.03,abs(b-.5)))*vec3(.5,.3,.1);}}
  else{float w=fbm(vec3(q.x*1.5,p.y*3.,q.z*1.5)),y=p.y*(cls>2.5?11.:5.)+w*(cls>2.5?1.7:.8)+seed,s=.5+.5*sin(y*1.7),s2=.5+.5*sin(y*4.3+2.);
    vec3 A,B;if(cls>2.5){if(T>1100.){A=vec3(.11,.09,.13);B=vec3(.30,.15,.12);glow=vec3(.9,.22,.05)*pow(max(d,0.),1.5)*.55*(.6+.6*s);}else if(T>500.){A=vec3(.30,.42,.62);B=vec3(.62,.68,.78);}else{A=vec3(.72,.52,.36);B=vec3(.93,.84,.70);}}
    else{if(T>800.){A=vec3(.42,.34,.46);B=vec3(.62,.50,.55);}else if(T>300.){A=vec3(.30,.55,.62);B=vec3(.55,.75,.78);}else{A=vec3(.20,.38,.72);B=vec3(.42,.62,.86);}}
    c=mix(A,B,s*.7+s2*.3*w);if(cls>2.5)c*=.85+.3*b;}
  c=c*(day*1.35+.02)+glow;float f=pow(1.-max(dot(N,E),0.),3.);c+=rim*f*smoothstep(-.2,.4,d);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }`
});
const airMat = (color, k) => new THREE.ShaderMaterial({
  side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { sun: { value: new THREE.Vector3() }, col: { value: new THREE.Color(color) }, c: { value: new THREE.Vector3() }, r: { value: 1 }, k: { value: k }, warm: { value: 1 } },
  vertexShader: LOGV + `varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;
  #include <logdepthbuf_vertex>
  }`,
  fragmentShader: LOGF + `uniform vec3 sun,col,c;uniform float r,k,warm;varying vec3 w;void main(){
  #include <logdepthbuf_fragment>
  vec3 o=(cameraPosition-c)/r,d=normalize(w-cameraPosition);float t=max(-dot(o,d),0.);vec3 p=o+d*t;float b=length(p),s=dot(normalize(p),sun);
  float a=exp(-max(b-1.,0.)*k)*smoothstep(-.28,.25,s);a*=1.-smoothstep(1.+2.2/k,1.+3.8/k,b);vec3 C=mix(vec3(1.,.42,.18),col,mix(1.,smoothstep(-.12,.16,s),warm));
  gl_FragColor=vec4(C*a*.9,a);
  #include <colorspace_fragment>
  }`
});
const starMat = teff => new THREE.ShaderMaterial({
  uniforms: { ...cutU(), col: { value: kelvin(teff) }, map: { value: black }, hasMap: { value: 0 }, time: { value: 0 } },
  vertexShader: LOGV + `varying vec3 n,v,l;varying vec2 u;void main(){u=uv;l=position;n=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);v=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
  #include <logdepthbuf_vertex>
  }`,
  fragmentShader: LOGF + CUT + NOISE + `uniform vec3 col;uniform sampler2D map;uniform float hasMap,time;varying vec3 n,v,l;varying vec2 u;void main(){
  #include <logdepthbuf_fragment>
  ${CUTF}float m=max(dot(normalize(n),normalize(v)),0.),g=fbm(l*7.+vec3(time*.04,0.,time*.03));vec3 c=hasMap>.5?texture2D(map,u).rgb*1.5+vec3(.18,.09,.01):col*(.72+.62*g);
  c*=.45+.75*pow(m,.55);c+=col*pow(1.-m,2.)*.35;gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }`
});
export function kelvin(T) {
  const t = clamp(T, 1800, 30000) / 100; let r, g, b;
  if (t <= 66) { r = 255; g = 99.47 * Math.log(t) - 161.12; b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04; }
  else { r = 329.7 * (t - 60) ** -.1332; g = 288.12 * (t - 60) ** -.0755; b = 255; }
  return new THREE.Color().setRGB(clamp(r, 0, 255) / 255, clamp(g, 0, 255) / 255, clamp(b, 0, 255) / 255, THREE.SRGBColorSpace);
}
function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), G = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [s, a] of [[0, 1], [.08, .75], [.18, .34], [.35, .12], [.6, .035], [1, 0]]) G.addColorStop(s, `rgba(255,255,255,${a})`);
  g.fillStyle = G; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let glowT; const glow = color => new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT ||= glowTex(), color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));

const AIR = { Earth: ['#5fa8ff', 70, '#2f6fd8'], Venus: ['#f0d9a0', 60, '#8a7440'], Mars: ['#e0a080', 110, '#6b3a26'], Titan: ['#e8a95a', 40, '#8a5a20'], Uranus: ['#a9e2e4', 150, '#3f6c70'], Neptune: ['#6aa2f0', 150, '#264a86'], Pluto: ['#7fa6d8', 120, '#223044'] };

const views = new Map();
function view(o) {
  let v = views.get(o); if (v) return v;
  v = { g: new THREE.Group(), o }; let m;
  if (o.kind === 'star') {
    m = starMat(o.teff || 5000); v.glow = glow(kelvin(o.teff || 5000)); v.glow.renderOrder = 5; scene.add(v.glow);
  } else if (o.kind === 'bh') { m = new THREE.ShaderMaterial({ vertexShader: LOGV + `void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`, fragmentShader: LOGF + `void main(){\n#include <logdepthbuf_fragment>\ngl_FragColor=vec4(0.,0.,0.,1.);}` }); v.disc = disc(); v.g.add(v.disc); v.glow = glow(new THREE.Color('#ff9a50')); scene.add(v.glow); }
  else if (o.tex) m = bodyMat(); else m = procMat(o);
  v.mesh = new THREE.Mesh(GEO[0], m); v.g.add(v.mesh); const ob = o.ob || 0; v.mesh.scale.set(1, 1 - ob, 1); if (o.stretch) v.mesh.scale.set(...o.stretch);
  const air = AIR[o.name] || (o.kind === 'exo' && (o.cls > 1 || (o.teq > 185 && o.teq < 340)) ? [o.teq > 1000 ? '#c98a7a' : '#8fbaff', 80, o.teq > 1000 ? '#3a1c18' : '#24406e'] : null);
  if (air) { v.air = new THREE.Mesh(GEO[1], airMat(air[0], air[1])); v.air.scale.set(1.06, 1.06 * (1 - ob), 1.06); v.airK = air[1]; v.g.add(v.air); if (m.uniforms.rim) m.uniforms.rim.value.set(air[2]); if (o.name !== 'Earth' && o.name !== 'Mars') v.air.material.uniforms.warm.value = 0; }
  if (o.name === 'Earth') { m.uniforms.earth.value = 1; tex('earth-night.webp', t => m.uniforms.night.value = t); tex('earth-clouds.webp', t => m.uniforms.clouds.value = t, false); }
  if (['Venus', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Titan'].includes(o.name) && m.uniforms.soft) m.uniforms.soft.value = .14;
  if (o.name === 'Mars') m.uniforms.tint.value.setRGB(.86, .98, 1.02);
  if (o.name === 'Titan') m.uniforms.tint.value.set('#ffd9a0');
  if (o.name === 'Saturn') { v.ring = ring(); v.g.add(v.ring); m.uniforms.ringOn.value = 1; tex('saturn-ring.png', t => { m.uniforms.ring.value = t; v.ring.material.uniforms.map.value = t; }); }
  scene.add(v.g); views.set(o, v); return v;
}
const HI = new Set(['earth', 'moon', 'mars', 'jupiter', 'saturn', 'mercury', 'venus', 'sun']);
function ring() {
  const g = new THREE.RingGeometry(1.236, 2.327, 180, 1); g.rotateX(-Math.PI / 2);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { map: { value: clear }, sunL: { value: new THREE.Vector3() }, camL: { value: new THREE.Vector3() } },
    vertexShader: LOGV + `varying vec3 l;void main(){l=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`,
    fragmentShader: LOGF + `uniform sampler2D map;uniform vec3 sunL,camL;varying vec3 l;void main(){
    #include <logdepthbuf_fragment>
    float r=length(l.xz);vec4 t=texture2D(map,vec2((r-1.236)/1.091,.5));float k=dot(l,sunL),q=length(l-sunL*k),sh=k<0.?smoothstep(.93,1.,q):1.;
    float same=sign(sunL.y)*sign(camL.y)>0.?1.:.35;gl_FragColor=vec4(t.rgb*vec3(1.,.93,.80)*(.05+1.75*sh*same),t.a);
    #include <colorspace_fragment>
    }` }));
}
function disc() {
  const g = new THREE.RingGeometry(2.6, 9, 160, 24); g.rotateX(-Math.PI / 2);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: { value: 0 }, camL: { value: new THREE.Vector3() } },
    vertexShader: LOGV + `varying vec3 l;void main(){l=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`,
    fragmentShader: LOGF + NOISE + `uniform float time;uniform vec3 camL;varying vec3 l;void main(){
    #include <logdepthbuf_fragment>
    float r=length(l.xz),a=atan(l.z,l.x)-time*2.2/pow(r,1.5);float n=fbm(vec3(cos(a)*r*1.3,r*3.,sin(a)*r*1.3));vec3 dir=normalize(vec3(-l.z,0.,l.x));float dop=1.+.65*dot(dir,normalize(vec3(camL.x,0.,camL.z)));
    float f=smoothstep(2.6,3.1,r)*(1.-smoothstep(5.,9.,r));vec3 c=mix(vec3(1.,.86,.66),vec3(1.,.36,.08),smoothstep(2.8,7.5,r));gl_FragColor=vec4(c*f*(.35+1.3*n)*dop*1.5,1.);
    #include <colorspace_fragment>
    }` }));
}

// ---- a planet sliced open: two flat faces showing the layers, and the innermost one left whole
let cut = null; export const cutState = () => cut;
export function setCut(o, layers) {
  if (cut) { scene.remove(cut.g); cut.g.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); }); const u = views.get(cut.o)?.mesh.material.uniforms; if (u?.cutOn) u.cutOn.value = 0; cut = null; }
  if (!o) return; const n = layers.length, rb = [], a = [], b = [], h = []; for (let i = 0; i < 7; i++) { const l = layers[Math.min(i, n - 1)]; rb.push(i < n ? l.ro / o.r : -1); a.push(new THREE.Color(l.a)); b.push(new THREE.Color(l.b)); h.push(l.glow); }
  const mk = () => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { rb: { value: rb }, a: { value: a }, b: { value: b }, h: { value: h }, time: { value: 0 }, sel: { value: -1 }, ball: { value: 0 } },
    vertexShader: LOGV + `varying vec3 l,n,v;void main(){l=position;n=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);v=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;\n#include <logdepthbuf_vertex>\n}`,
    fragmentShader: LOGF + NOISE + `uniform float rb[7],h[7],time,sel,ball;uniform vec3 a[7],b[7];varying vec3 l,n,v;void main(){\n#include <logdepthbuf_fragment>
    float r=length(l),i0=0.,H=0.,ro=1.,ri=0.;vec3 A=a[0],B=b[0];for(int i=0;i<7;i++){if(rb[i]>0.&&r<=rb[i]+1e-4){A=a[i];B=b[i];H=h[i];ro=rb[i];ri=0.;i0=float(i);}else if(rb[i]>0.&&r>rb[i])ri=max(ri,rb[i]);}
    float t=clamp((ro-r)/max(ro-ri,1e-4),0.,1.),f=fbm(l*7.+vec3(0.,time*.03,0.)),g=fbm(l*26.);vec3 c=mix(A,B,t*.55+f*.6-.1)*(.55+.5*g);c+=B*H*(.35+.9*f*f);
    float e=smoothstep(0.,.006,abs(r-ro))*smoothstep(0.,.006,r<ri+.03&&ri>0.?abs(r-ri):1.);c*=mix(.35,1.,ball>.5?1.:e);if(sel>=0.)c*=abs(sel-i0)<.5?1.25:.42;
    if(ball>.5){float m=max(dot(normalize(n),normalize(v)),0.);c*=.55+.65*m;}else c*=.86;gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` });
  const g = new THREE.Group(), c = camera.position.clone().sub(new THREE.Vector3()), N3 = new THREE.Vector3(...sc(basis(o)[1])), h0 = c.addScaledVector(N3, -c.dot(N3)).normalize(), rt = new THREE.Vector3().crossVectors(N3, h0);
  const A3 = h0.clone().addScaledVector(rt, 1).normalize(), B3 = h0.clone().addScaledVector(rt, -1).normalize(), ob = 1 - (o.ob || 0);
  const face = X => { const q = new THREE.CircleGeometry(.9992, 96, -Math.PI / 2, Math.PI), m = new THREE.Mesh(q, mk()); m.applyMatrix4(new THREE.Matrix4().makeBasis(X, N3.clone().multiplyScalar(ob), new THREE.Vector3().crossVectors(X, N3))); return m; };
  const last = layers[n - 1].ro / o.r, core = new THREE.Mesh(new THREE.SphereGeometry(last, 64, 48), mk()); core.material.uniforms.ball.value = 1; core.applyMatrix4(new THREE.Matrix4().makeBasis(rt, N3.clone().multiplyScalar(ob), h0)); g.add(face(A3), face(B3), core); scene.add(g);
  const back = v => [v.x, -v.z, v.y]; cut = { o, g, A3, B3, n, sel: -1, pts: layers.map((l, i) => { const m = i === n - 1 ? l.ro * .55 : (l.ro + l.ri) / 2, th = (n === 1 ? 0 : 66 - i * 92 / (n - 1)) * rad, X = back(A3), U = back(N3); return { l, i, p: add(mul(X, Math.cos(th) * m), mul(U, Math.sin(th) * m * ob)) }; }) };
}
export const selectCut = i => { if (cut) { cut.sel = cut.sel === i ? -1 : i; cut.g.children.forEach(m => m.material.uniforms.sel.value = cut.sel); } };

// ---- 3D models of spacecraft. '@name' is a shape built here, anything else is a NASA file.
const files = {}, inst = new Map();
function template(f) {
  if (files[f]) return files[f]; const h = files[f] = { g: new THREE.Group(), ready: false, n: 0 };
  const fit = x => { const b = new THREE.Box3().setFromObject(x), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = 1 / Math.max(s.x, s.y, s.z); x.position.sub(c).multiplyScalar(k); x.scale.multiplyScalar(k); h.g.add(x); h.ready = true; };
  if (f[0] === '@' || f === 'tiangong') fit(SHAPES[f.replace('@', '')]());
  else loader.load(asset('models/' + f + '.glb'), m => { m.scene.traverse(q => { if (q.isMesh) { q.material.side = THREE.DoubleSide; if (q.material.metalness > .8) q.material.metalness = .8; if (q.material.roughness < .3) q.material.roughness = .3; } }); fit(m.scene); }, undefined, () => fit(SHAPES.box()));
  return h;
}
function model(o) { // one copy per object, sharing geometry
  let i = inst.get(o); if (i) return i; const h = template(o.model || '@box'); if (!h.ready) return null;
  i = h.n++ ? h.g.clone() : h.g; i.visible = false; scene.add(i); inst.set(o, i); return i;
}
const mat = (c, m = .3, r = .55) => new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: r });
const box = (x, y, z, w, h, d, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
const tube = (x, y, z, r, l, ax, m) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 24), m); b.position.set(x, y, z); if (ax === 'x') b.rotation.z = Math.PI / 2; if (ax === 'z') b.rotation.x = Math.PI / 2; return b; };
const mesh = (geo, m, p = [0, 0, 0], r = [0, 0, 0]) => { const b = new THREE.Mesh(geo, m); b.position.set(...p); b.rotation.set(...r); return b; };
const cells = (nx, ny, base = '#16264f') => { const c = document.createElement('canvas'); c.width = 256; c.height = Math.max(32, Math.round(256 * ny / nx)); const x = c.getContext('2d'), w = c.width / nx, h = c.height / ny; x.fillStyle = '#56648a'; x.fillRect(0, 0, c.width, c.height); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { x.fillStyle = base; x.globalAlpha = .88 + .12 * ((i * 7 + j * 13) % 5) / 5; x.fillRect(i * w + .8, j * h + .8, w - 1.6, h - 1.6); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, metalness: .35, roughness: .38, side: THREE.DoubleSide }); };
const dish = (r, m) => new THREE.Mesh(new THREE.SphereGeometry(r, 40, 12, 0, Math.PI * 2, 0, .85), m);
const FOIL = () => mat('#a8762a', .75, .38), WHITE = () => { const m = mat('#e4e7ec', .1, .6); m.side = THREE.DoubleSide; return m; }, DARK = () => mat('#23262d', .3, .6);
const wing = (g, s, x0, n, w, h, m, t = .05) => { for (let k = 0; k < n; k++) g.add(box(s * (x0 + w / 2 + k * (w + .06)), 0, 0, w, h, t, m)); };
const SHAPES = {
  box() { const g = new THREE.Group(), p = cells(8, 10); g.add(box(0, 0, 0, 1.4, 1.7, 1.4, FOIL()), box(0, 0, .72, 1.1, 1.3, .04, WHITE()), tube(0, 0, 0, .05, 5, 'x', WHITE())); for (const s of [-1, 1]) wing(g, s, 1.15, 3, 1.15, 1.5, p); const d = dish(.6, WHITE()); d.rotation.x = Math.PI; d.position.y = 1.75; g.add(d, tube(0, 1.05, 0, .05, .7, 'y', WHITE())); return g; },
  starlink() { const g = new THREE.Group(), p = cells(14, 6, '#141c30'); g.add(box(0, 0, 0, 4.1, 2.7, .2, mat('#c9ced6', .55, .35)), box(0, 0, .12, 3.7, 2.3, .04, WHITE())); for (const x of [-1.2, 0, 1.2]) g.add(box(x, .2, .17, .95, 1.6, .05, mat('#8f97a5', .4, .5))); for (const s of [-1, 1]) wing(g, s, 2.6, 4, 2.6, 3.6, p, .04); g.add(tube(0, 0, 0, .06, 5.6, 'x', DARK())); return g; },
  gps() { const g = new THREE.Group(), p = cells(10, 8); g.add(box(0, 0, 0, 2, 2.4, 2, FOIL())); for (const s of [-1, 1]) { wing(g, s, 1.7, 3, 2, 2.2, p); g.add(tube(s * 1.4, 0, 0, .06, .9, 'x', WHITE())); } for (let i = 0; i < 12; i++) { const a = i / (i < 4 ? 4 : 8) * Math.PI * 2, r = i < 4 ? .35 : .78; g.add(tube(Math.cos(a) * r, Math.sin(a) * r, 1.35, .11, .7, 'z', WHITE())); } g.add(box(0, 0, 1.02, 1.95, 2.3, .06, WHITE())); return g; },
  dragon() { const g = new THREE.Group(), w = WHITE(), k = DARK(), p = cells(12, 10, '#101728'); p.side = THREE.DoubleSide; g.add(mesh(new THREE.CylinderGeometry(1.1, 2, 3.2, 48), w, [0, 3.1, 0]), mesh(new THREE.SphereGeometry(1.1, 40, 14, 0, 7, 0, Math.PI / 2), w, [0, 4.7, 0]), mesh(new THREE.CylinderGeometry(2.02, 1.95, .35, 48), k, [0, 1.35, 0]), mesh(new THREE.CylinderGeometry(1.85, 1.85, 3.6, 48, 1, false, 0, Math.PI), p, [0, -.65, 0]), mesh(new THREE.CylinderGeometry(1.85, 1.85, 3.6, 48, 1, false, Math.PI, Math.PI), w, [0, -.65, 0])); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a), f = box(c * 2.2, -1.7, s * 2.2, .9, 1.4, .1, w); f.rotation.y = -a; const e = box(c * 1.72, 2.7, s * 1.72, .5, 1.7, .9, w); e.rotation.y = -a; e.rotation.order = 'YXZ'; e.rotation.z = .27; g.add(f, e); } for (const a of [-.35, .35]) g.add(mesh(new THREE.CircleGeometry(.22, 24), k, [Math.sin(a) * 1.62, 3.55, Math.cos(a) * 1.62], [-.27, a, 0])); return g; },
  cygnus() { const g = new THREE.Group(), p = cells(16, 16, '#1b3a5e'); g.add(tube(0, 0, 0, 1.53, 5.1, 'z', mat('#cfd3d8', .35, .5)), tube(0, 0, -3.3, 1.2, 1.5, 'z', FOIL()), tube(0, 0, 2.75, .9, .45, 'z', WHITE()), mesh(new THREE.ConeGeometry(.42, .7, 24, 1, true), DARK(), [0, 0, -4.3], [Math.PI / 2, 0, 0])); for (const s of [-1, 1]) { const a = mesh(new THREE.CircleGeometry(1.9, 10), p, [s * 3.7, 0, -3.3], [Math.PI / 2.4, 0, 0]); g.add(a, tube(s * 1.6, 0, -3.3, .06, 1.2, 'x', WHITE())); } return g; },
  lucy() { const g = new THREE.Group(), p = cells(20, 20, '#1c2b57'); g.add(box(0, 0, 0, 1.5, 1.8, 1.5, FOIL())); const d = dish(1.05, WHITE()); d.rotation.x = Math.PI / 2 + Math.PI; d.position.z = 1.75; g.add(d); for (const s of [-1, 1]) g.add(mesh(new THREE.CircleGeometry(3.65, 10), p, [s * 4.6, 0, 0], [.25, 0, 0]), tube(s * 1, 0, 0, .06, 1, 'x', WHITE())); g.add(box(0, 1.5, 0, .5, 1.2, .5, DARK())); return g; },
  psyche() { const g = new THREE.Group(), p = cells(8, 8, '#1b2a58'); g.add(box(0, 0, 0, 2.2, 3, 2.4, FOIL())); for (const s of [-1, 1]) { wing(g, s, 2.6, 3, 2.9, 2.6, p); for (const t of [-1, 1]) g.add(box(s * (2.6 + 2.96 + 1.45), t * 2.65, 0, 2.9, 2.6, .05, p)); g.add(tube(s * 1.8, 0, 0, .07, 1.6, 'x', WHITE())); } const d = dish(1, WHITE()); d.rotation.x = -Math.PI / 2; d.position.z = 2.1; g.add(d, tube(0, 2.5, 0, .05, 2.2, 'y', WHITE())); return g; },
  juice() { const g = new THREE.Group(), p = cells(8, 8, '#17224a'); g.add(box(0, 0, 0, 2.4, 3.4, 2.4, DARK())); for (const s of [-1, 1]) { wing(g, s, 2.3, 3, 3.4, 2.5, p); for (const t of [-1, 1]) g.add(box(s * (2.3 + 3.46 + 1.7), t * 2.56, 0, 3.4, 2.5, .05, p)); g.add(tube(s * 1.8, 0, 0, .07, 1.4, 'x', WHITE())); } const d = dish(1.7, WHITE()); d.rotation.x = -Math.PI / 2; d.position.z = 2.4; g.add(d, tube(0, 6.2, 0, .05, 9, 'y', WHITE())); return g; },
  car() { const g = new THREE.Group(), r = mat('#9c1420', .45, .28), k = DARK(), gl = mat('#101318', .2, .15), top = new THREE.Shape(); top.moveTo(-1.95, .25); top.lineTo(-1.9, .68); top.quadraticCurveTo(-1.3, .86, -.75, .86); top.lineTo(.45, .84); top.quadraticCurveTo(1.6, .78, 1.98, .45); top.lineTo(1.95, .22); top.lineTo(-1.95, .25); const b = mesh(new THREE.ExtrudeGeometry(top, { depth: 1.5, bevelEnabled: true, bevelSize: .1, bevelThickness: .12, bevelSegments: 4 }), r, [0, 0, -.75]); g.add(b, box(-.2, .86, 0, 1.15, .06, 1.25, k)); const ws = box(.52, 1.02, 0, .04, .42, 1.3, gl); ws.rotation.z = .75; g.add(ws, box(-.78, 1, 0, .16, .3, 1.2, r)); for (const x of [-1.25, 1.25]) for (const z of [-.82, .82]) g.add(mesh(new THREE.CylinderGeometry(.32, .32, .24, 32), k, [x, .3, z], [Math.PI / 2, 0, 0]), mesh(new THREE.CylinderGeometry(.2, .2, .26, 10), mat('#b8bcc4', .8, .3), [x, .3, z], [Math.PI / 2, 0, 0])); const w = WHITE(); g.add(mesh(new THREE.SphereGeometry(.17, 24, 16), w, [-.25, 1.18, .33]), box(-.3, .9, .33, .28, .42, .42, w), mesh(new THREE.SphereGeometry(.12, 20, 12), gl, [-.18, 1.19, .33])); return g; },
  tiangong: () => tiangong()
};
function tiangong() {
  const g = new THREE.Group(), w = mat('#dfe3e6', .15, .55), b = mat('#8c3b2e', .3, .4), gy = mat('#9aa3ab', .3, .5);
  g.add(tube(0, 0, 0, 2.1, 10, 'x', w), tube(-6.4, 0, 0, 1.4, 4, 'x', w), new THREE.Mesh(new THREE.SphereGeometry(1.6, 24, 16), gy), tube(5.6, 0, 9.6, 2.1, 15, 'z', w), tube(5.6, 0, -9.6, 2.1, 15, 'z', w), tube(9.5, 0, 0, 1.4, 6, 'x', gy), tube(-11, 0, 0, 1.6, 8, 'x', gy));
  g.children[2].position.x = 5.6; for (const s of [-1, 1]) for (const t of [-1, 1]) g.add(box(5.6 + t * 14, 0, s * 17.5, 22, .15, 3.4, b));
  for (const s of [-1, 1]) g.add(box(-6.4, 0, s * 7, 2.6, .12, 10, b)); return g;
}

// ---- lines
const lineMat = (color, opt = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { col: { value: new THREE.Color(color) }, head: { value: 0 }, op: { value: .5 }, flat_: { value: opt.flat ? 1 : 0 } },
  vertexShader: LOGV + `attribute float ph;varying float f;void main(){f=ph;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`,
  fragmentShader: LOGF + `uniform vec3 col;uniform float head,op,flat_;varying float f;void main(){\n#include <logdepthbuf_fragment>\nfloat t=fract(f-head);float a=flat_>.5?(f<head?.75:.22):mix(.16,1.,t*t*t);gl_FragColor=vec4(col,a*op);\n#include <colorspace_fragment>\n}` });
function line(pts, unit, m) {
  const g = new THREE.BufferGeometry(), a = new Float32Array(pts.length * 3), p = new Float32Array(pts.length);
  pts.forEach((q, i) => { const s = sc(q); a[3 * i] = s[0] / unit; a[3 * i + 1] = s[1] / unit; a[3 * i + 2] = s[2] / unit; p[i] = i / (pts.length - 1); });
  g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('ph', new THREE.BufferAttribute(p, 1));
  const l = new THREE.Line(g, m); l.frustumCulled = false; l.unit = unit; scene.add(l); return l;
}
const orbits = new Map(), trails = new Map();
function orbit(o) {
  let l = orbits.get(o); if (l) return l;
  const t0 = W.t, pts = orbitPoints(o, o.el?.e > .8 ? 1200 : 360); l = line(pts, Math.max(...pts.map(len)), lineMat(o.kind === 'planet' ? o.color : o.kind === 'moon' ? '#8d9bb8' : o.kind === 'exo' ? '#a28bdb' : o.kind === 'comet' ? '#7fc4d8' : '#7f8aa3'));
  l.t0 = t0; l.a = l.unit; if (o.el) { l.el = 1; } orbits.set(o, l); return l;
}
function trail(o) {
  let l = trails.get(o); if (l) return l; const t = W.tracks[o.name], pts = []; for (let i = 0; i < t.p.length; i += 3) pts.push([t.p[i], t.p[i + 1], t.p[i + 2]]);
  // the last stretch is drawn finer near the Sun by the track itself
  l = line(pts, Math.max(...pts.map(len)), lineMat(o.status === 'Ended' ? '#7d879c' : '#6fa0ff', { flat: 1 })); l.t = t; trails.set(o, l); return l;
}

// ---- skies: stars, exoplanet hosts, galaxy, belts, satellites
const skyPts = (geo, frag, size, extra = {}) => { const p = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: false, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { cam: { value: new THREE.Vector3() }, dpr: { value: renderer.getPixelRatio() }, op: { value: 1 }, time: { value: 0 }, ...extra }, vertexShader: size, fragmentShader: frag })); p.frustumCulled = false; scene.add(p); return p; };
const PROJ = `vec3 rel=position-cam;float d=max(length(rel),1e-9);vec3 s=vec3(rel.x,rel.z,-rel.y)/d;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*s*100.,1.);`;
const DOT = `varying vec3 c;varying float a;uniform float op;void main(){float r=length(gl_PointCoord-.5)*2.;float k=smoothstep(1.,.0,r);gl_FragColor=vec4(c,a*op*k*(.55+.9*k));\n#include <colorspace_fragment>\n}`;
let stars, hosts, gal, core, belts, sats, sky;
export function buildStars() {
  const n = S.stars.length / 5, p = new Float32Array(3 * (n + 1)), m = new Float32Array(n + 1), c = new Float32Array(3 * (n + 1));
  for (let i = 0; i < n; i++) { p.set(S.stars.subarray(i * 5, i * 5 + 3), i * 3); m[i] = S.stars[i * 5 + 3]; const b = S.stars[i * 5 + 4], k = kelvin(4600 * (1 / (.92 * b + 1.7) + 1 / (.92 * b + .62))); c.set([k.r, k.g, k.b], i * 3); }
  m[n] = 4.83; c.set([1, .93, .82], n * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('m', new THREE.BufferAttribute(m, 1)); g.setAttribute('col', new THREE.BufferAttribute(c, 3));
  stars = skyPts(g, DOT, `uniform vec3 cam;uniform float dpr,time;attribute float m;attribute vec3 col;varying vec3 c;varying float a;void main(){${PROJ}
    float v=m+5.*log(d/32.6156)/log(10.);float b=clamp((7.6-v)/7.6,.0,1.6);float tw=1.+.09*sin(time*2.3+position.x*41.+position.y*17.);c=mix(col,vec3(1.),.25);a=clamp(.12+1.15*b,0.,1.)*tw*step(.015,d)*step(v,9.5);gl_PointSize=dpr*(1.3+4.6*b*b);}`);
  stars.renderOrder = -10;
}
export function buildHosts() {
  const g = new THREE.BufferGeometry(), p = new Float32Array(S.hosts.length * 3); S.hosts.forEach((h, i) => p.set(h.pos.map(x => x / LY), i * 3)); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  hosts = skyPts(g, DOT, `uniform vec3 cam;uniform float dpr,op;varying vec3 c;varying float a;void main(){${PROJ} c=vec3(.52,.40,.95);a=.85*step(.015,d);gl_PointSize=dpr*clamp(2.2+30./d,2.4,6.);}`); hosts.renderOrder = -9;
}
export function buildSky() {
  const gx = radec(266.405, -28.936), gz = radec(192.8595, 27.1283), gy = cross(gz, gx), M = new THREE.Matrix3().set(...gx, ...gy, ...gz);
  sky = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, depthWrite: false, uniforms: { map: { value: black }, M: { value: M }, op: { value: .5 } },
    vertexShader: `varying vec3 d;void main(){d=vec3(position.x,-position.z,position.y);gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,
    fragmentShader: `uniform sampler2D map;uniform mat3 M;uniform float op;varying vec3 d;void main(){vec3 g=M*normalize(d);float l=atan(g.y,g.x),u=.5-l/6.2831853;vec2 q=vec2(u,.5+asin(clamp(g.z,-1.,1.))/3.14159265);vec3 c=textureGrad(map,q,vec2(.0005,0.),vec2(0.,.0008)).rgb;gl_FragColor=vec4(c*op,1.);\n#include <colorspace_fragment>\n}` }));
  sky.frustumCulled = false; sky.renderOrder = -30; scene.add(sky); tex('milkyway.webp', t => sky.material.uniforms.map.value = t);
  // an illustration of the whole galaxy: four arms, a bar and a bulge
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, ga = () => { let s = 0; for (let i = 0; i < 6; i++) s += rnd(); return (s - 3) / .707; };
  const n = 70000, p = new Float32Array(n * 3), c = new Float32Array(n * 3), z = new Float32Array(n), G = 26996, K = v => add(mul(gx, G + v[0]), add(mul(gy, v[1]), mul(gz, v[2])));
  for (let i = 0; i < n; i++) {
    let v, k, sz = 1; const u = rnd();
    if (u < .17) { const r = Math.abs(ga()) * 4200, t = rnd() * 6.283, f = ga(); v = [r * Math.cos(t) * 1.5, r * Math.sin(t) * .75, f * 1500 * Math.exp(-r / 7000)]; const a = .47; v = [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]]; k = [1, .78, .5]; sz = 1.1; }
    else {
      const r = u < .36 ? 9000 + 42000 * Math.sqrt(rnd()) : 9000 - 15500 * Math.log(1 - .93 * rnd()), arm = Math.floor(rnd() * 4), th = u < .36 ? rnd() * 6.283 : arm * Math.PI / 2 + Math.log(r / 9000) / Math.tan(12.8 * rad) + .47 + ga() * .2 + (rnd() < .25 ? ga() * .35 : 0);
      v = [r * Math.cos(-th), r * Math.sin(-th), ga() * 420]; const h = rnd(); k = u < .36 ? [.85, .76, .68] : h < .07 ? [1, .38, .5] : h < .55 ? [.55, .70, 1] : [.92, .92, 1]; sz = h < .07 && u >= .36 ? 2 : .9;
      const f = Math.exp(-r / 34000); k = k.map(x => x * (.35 + .9 * f));
    }
    if (i % 7 === 0) sz = 11; p.set(K(v), i * 3); c.set(k, i * 3); z[i] = sz;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('col', new THREE.BufferAttribute(c, 3)); g.setAttribute('z', new THREE.BufferAttribute(z, 1));
  gal = skyPts(g, DOT, `uniform vec3 cam;uniform float dpr;attribute vec3 col;attribute float z;varying vec3 c;varying float a;void main(){${PROJ} c=col;a=z>9.?.05:.55;gl_PointSize=dpr*z*clamp(190000./d,1.3,4.);}`); gal.renderOrder = -12;
  core = glow(new THREE.Color('#ffd49a')); core.renderOrder = -11; core.material.depthTest = false; core.material.transparent = false; scene.add(core);
}
export function buildBelts(chunks) {
  const a = chunks.flat(), n = a.length / 7, e1 = new Float32Array(n * 4), e2 = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const [k, A, e, inc, om, w, M] = a.slice(i * 7, i * 7 + 7); e1.set([A, e, inc * rad, om * rad], i * 4); e2.set([w * rad, M * rad, k], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('e1', new THREE.BufferAttribute(e1, 4)); g.setAttribute('e2', new THREE.BufferAttribute(e2, 3));
  belts = skyPts(g, DOT, `uniform vec3 cam;uniform float dpr,dt;attribute vec4 e1;attribute vec3 e2;varying vec3 c;varying float a;void main(){float M=mod(e2.y+dt*.01720209895/pow(e1.x,1.5),6.2831853),e=e1.y,x=M+e*sin(M);for(int i=0;i<6;i++)x-=(x-e*sin(x)-M)/(1.-e*cos(x));
    float X=e1.x*(cos(x)-e),Y=e1.x*sqrt(1.-e*e)*sin(x),o=e2.x,O=e1.w,I=e1.z;vec3 q=vec3((cos(o)*cos(O)-sin(o)*sin(O)*cos(I))*X+(-sin(o)*cos(O)-cos(o)*sin(O)*cos(I))*Y,(cos(o)*sin(O)+sin(o)*cos(O)*cos(I))*X+(-sin(o)*sin(O)+cos(o)*cos(O)*cos(I))*Y,sin(o)*sin(I)*X+cos(o)*sin(I)*Y);
    vec3 rel=q-cam;float d=max(length(rel),1e-9);vec3 s=vec3(rel.x,rel.z,-rel.y)/d;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*s*100.,1.);c=e2.z<.5?vec3(.82,.72,.58):e2.z<1.5?vec3(.66,.78,.52):vec3(.52,.66,.92);a=.62;gl_PointSize=dpr*1.7;}`, { dt: { value: 0 } }); belts.renderOrder = -8;
}
let satN = 0, satI = 0, satT = null, satV = 0;
export function buildSats() {
  if (sats) { scene.remove(sats); sats.geometry.dispose(); sats.material.dispose(); satT = null; satI = satV = 0; }
  const n = W.sats.length, g = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['vel', 3], ['t0', 1], ['col', 3]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage));
  W.sats.forEach((s, i) => { g.attributes.col.array.set(s.name.startsWith('STARLINK') ? [.42, .62, 1] : s.mm < 1.1 ? [1, .78, .42] : [.95, .97, 1], i * 3); g.attributes.position.array[i * 3] = NaN; }); satN = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
  sats = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { off: { value: new THREE.Vector3() }, inv: { value: 1 }, t: { value: 0 }, dpr: { value: renderer.getPixelRatio() }, op: { value: 1 }, big: { value: 1 }, km: { value: 1 } },
    vertexShader: LOGV + `uniform vec3 off;uniform float inv,t,dpr,big;attribute vec3 vel,col;uniform float km;attribute float t0;varying vec3 c;varying float z;void main(){c=col;vec3 q=position+vel*(t-t0);vec3 p=vec3(q.x,q.z,-q.y)*inv+off;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);float w=gl_Position.w*km;z=clamp(26000./w,1.,4.6)*big;gl_PointSize=dpr*z*(z>4.2?1.5:1.);
    if(!(position.x>-1e9))gl_Position=vec4(2.,2.,2.,1.);
    #include <logdepthbuf_vertex>
    }`, fragmentShader: LOGF + `uniform float op;varying vec3 c;varying float z;void main(){\n#include <logdepthbuf_fragment>\nvec2 p=(gl_PointCoord-.5)*mat2(.88,.48,-.48,.88)*2.;float r=length(p),a=smoothstep(1.,.35,r);vec3 k=c;if(z>4.2){vec2 q=abs(p);float b=step(q.x,.2)*step(q.y,.27),w=step(.27,q.x)*step(q.x,.96)*step(q.y,.21),m=step(q.x,.3)*step(q.y,.05);a=max(max(b,w),m)*1.25;k=mix(c*vec3(.42,.6,1.),vec3(1.,.9,.7),b);}gl_FragColor=vec4(k,min(1.,op*a));\n#include <colorspace_fragment>\n}` })); sats.frustumCulled = false; scene.add(sats);
}
export function stepSats(rate) { // refresh a slice each frame; the shader glides the rest along their velocity
  if (!sats) return; if (satT === null || Math.abs(W.t - satT) > 6e5 || !satsValid()) { satT = W.t; satV = 0; satI = 0; }
  const a = sats.geometry.attributes, k = satV < satN ? 1400 : Math.min(1400, 300 + Math.abs(rate) * 6);
  for (let j = 0; j < k; j++) { const s = W.sats[satI], q = satState(s); if (q && len(q[0]) > 6300) { a.position.array.set(q[0], satI * 3); a.vel.array.set(q[1], satI * 3); a.t0.array[satI] = (W.t - satT) / 1000; } else a.position.array[satI * 3] = NaN; satI = (satI + 1) % satN; satV++; }
  a.position.needsUpdate = a.vel.needsUpdate = a.t0.needsUpdate = true;
}
export function pickSat(x, y, F, D) {
  if (!sats || !sats.visible) return null; const a = sats.geometry.attributes, E = P(get('Earth')), t = (W.t - satT) / 1000; let best = null, bd = 12;
  for (let i = 0; i < satN; i++) { const p = a.position.array; if (!(p[3 * i] > -1e9)) continue; const dt = t - a.t0.array[i], q = [0, 1, 2].map(k => p[3 * i + k] + a.vel.array[3 * i + k] * dt), s = project(add(E, q)); if (!s) continue; const d = Math.hypot(s[0] - x, s[1] - y); if (d < bd && !hiddenBy(add(E, q), get('Earth'))) { bd = d; best = W.sats[i]; } }
  return best;
}

// ---- Earth close up: a window of NASA imagery, pieced together around whatever you're over
const tiles = {}; let win = null;
export const over = () => { const E = get('Earth'), [a, n, e] = basis(E), d = norm(sub(camKm, P(E))); return [dot(d, a), dot(d, n), dot(d, e)]; };
function closeUp(E) {
  const v = views.get(E); if (!v || !v.g.visible) return; const u = v.mesh.material.uniforms, h = len(sub(camKm, P(E))) / E.r, nearV = (1 - smooth(1.3, 2.3, h)) * (cut ? 0 : 1); u.near.value = nearV; if (nearV <= 0 || window.SPACEIT_LITE) return;
  const c = over(), lat = Math.asin(c[1]) / rad, lon = Math.atan2(c[2], c[0]) / rad;
  if (!win) { const cv = document.createElement('canvas'); cv.width = cv.height = 2048; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.anisotropy = 8; win = { cv, t, x: cv.getContext('2d'), lat: 999, lon: 999 }; u.det.value = t; }
  const span = h > 1.17 ? 62 : 26, wide = Math.min(360, span / Math.max(Math.cos(Math.min(Math.abs(lat), 80) * rad), .1)), dl = Math.abs(((lon - win.lon + 540) % 360) - 180); if (span === win.span && Math.abs(lat - win.lat) < span * .17 && dl < wide * .17 && !win.dirty) return;
  if (span !== win.span || Math.abs(lat - win.lat) >= span * .17 || dl >= wide * .17) { win.span = span; win.lat = Math.max(-77, Math.min(77, lat)) === lat ? lat : lat; win.lon = lon; win.wide = wide; win.x.clearRect(0, 0, 2048, 2048); win.done = {}; }
  win.dirty = false; const w0 = win.lon - win.wide / 2, s0 = Math.max(-90, Math.min(90 - span, win.lat - span / 2)); u.db.value.set((w0 + 180) / 360, (s0 + 90) / 180, win.wide / 360, span / 180); let drew = 0;
  for (let i = Math.floor((w0 + 180) / 22.5); i <= Math.floor((w0 + win.wide + 180) / 22.5); i++) for (let j = Math.max(0, Math.floor((90 - s0 - span) / 22.5)); j <= Math.min(7, Math.floor((90 - s0) / 22.5)); j++) {
    const k = ((i % 16) + 16) % 16 + '_' + j; if (win.done[i + '/' + j]) continue; let im = tiles[k]; if (!im) { im = tiles[k] = new Image(); im.onload = () => { im.ok = 1; win.dirty = true; }; im.src = asset('earth/' + k + '.webp'); } if (!im.ok) continue;
    win.done[i + '/' + j] = 1; drew = 1; win.x.drawImage(im, (i * 22.5 - 180 - w0) / win.wide * 2048, (s0 + span - (90 - j * 22.5)) / span * 2048, 22.5 / win.wide * 2048 + .6, 22.5 / span * 2048 + .6); }
  if (drew || !Object.keys(win.done).length) win.t.needsUpdate = true; const ks = Object.keys(tiles); if (ks.length > 40) for (const k of ks.slice(0, ks.length - 40)) delete tiles[k];
}

// ---- per-frame
let F = [0, 0, 0], D = 1, dir = [1, 0, 0], camKm = [0, 0, 0]; const tmp = new THREE.Vector3(), pv = new THREE.Matrix4();
export const cam = () => ({ F, D, camKm });
export function project(p) { const v = tmp.set(...sc(mul(sub(p, F), 1 / D))).applyMatrix4(pv); const w = pv.elements; const q = sc(mul(sub(p, F), 1 / D)), ww = w[3] * q[0] + w[7] * q[1] + w[11] * q[2] + w[15]; return ww <= 0 ? null : [(v.x + 1) / 2 * R.w, (1 - v.y) / 2 * R.h]; }
export function ray(x, y) { const a = new THREE.Vector3(x / R.w * 2 - 1, 1 - y / R.h * 2, .5).unproject(camera).sub(camera.position).normalize(); return [a.x, -a.z, a.y]; }
export const pxOf = (r, dist) => r / dist * R.h / .8284;
export function hiddenBy(p, b) { // is point p behind body b, seen from the camera?
  const c = P(b); if (!c) return false; const a = sub(p, camKm), L = len(a), d = mul(a, 1 / L), o = sub(c, camKm), t = dot(o, d); return t > 0 && t < L - b.r * .2 && len(sub(o, mul(d, t))) < b.r * .985;
}
const MINPX = { planet: 4.2, dwarf: 2.2, moon: 2.4, asteroid: 1.6, comet: 1.8, exo: 4 };
const M4 = new THREE.Matrix4();
function orient(g, o) { const [pm, n, e] = basis(o).map(sc); M4.makeBasis(new THREE.Vector3(...pm), new THREE.Vector3(...n), new THREE.Vector3(-e[0], -e[1], -e[2])); g.quaternion.setFromRotationMatrix(M4); }
export let shown = [];
let clock = 0;
// ---- country borders. Solid where both sides agree, dashed where they don't
let bord; export function buildBorders([a, b]) {
  bord = new THREE.Group(); [a, b].forEach((L, k) => { const v = []; for (const l of L) { let x = l[0], y = l[1], p = null; for (let i = 0; i < l.length; i += 2) { if (i) { x += l[i]; y += l[i + 1]; } const f = y / 5729.578, o = x / 5729.578, q = [Math.cos(f) * Math.cos(o), Math.sin(f), Math.cos(f) * Math.sin(o)]; if (p) v.push(...p, ...q); p = q; } }
    const g = new LineSegmentsGeometry(); g.setPositions(v); const m = new LineMaterial({ color: 0xffe3ad, linewidth: 1.5, transparent: true, opacity: .7, depthWrite: false, side: THREE.DoubleSide, dashed: !!k, dashSize: .006, gapSize: .005 }), l = new LineSegments2(g, m); if (k) l.computeLineDistances(); l.frustumCulled = false; bord.add(l); }); bord.visible = false; bord.matrixAutoUpdate = false; scene.add(bord);
}
function drawBorders(foc) {
  if (!bord) return; const E = get('Earth'), on = layers.borders && !cut && (foc === E || foc.parent === E), h = on ? len(sub(camKm, P(E))) / E.r : 99, op = (1 - smooth(4, 9, h)); bord.visible = on && op > .02; if (!bord.visible) return;
  const [a, n, e] = basis(E), k = E.r * 1.0015 / D, c = sc(mul(sub(P(E), F), 1 / D)), V = v => new THREE.Vector3(...sc(v)); bord.matrix.makeBasis(V(a), V(n), V(e)).scale(new THREE.Vector3(k, k, k)).setPosition(...c); bord.matrixWorldNeedsUpdate = true; for (const l of bord.children) { l.material.opacity = .72 * op; l.material.resolution.set(R.w, R.h); }
}

export function frame(st, dt) {
  clock += dt; F = st.F; D = st.D; dir = st.dir; camKm = add(F, mul(dir, D)); R.D = D;
  camera.position.set(...sc(dir)); camera.up.set(0, 1, 0); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(); pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const sun = get('Sun'), camSun = len(camKm), foc = st.focus; shown = []; R.maxEnlarge = 1;
  const solar = camSun < 3e4 * AU;
  for (const o of W.all) {
    const k = o.kind; if (k === 'site' || k === 'craft' || k === 'station' || k === 'sat' || k === 'hidden') continue;
    let v = views.get(o); const mine = foc === o || foc.parent === o || foc.parent === o.parent && k === 'exo' || o.parent === foc && k === 'exo';
    if ((k === 'star' && o !== sun || k === 'bh' || k === 'exo') && !mine) { if (v) { v.g.visible = false; if (v.glow) v.glow.visible = false; } const l = orbits.get(o); if (l) l.visible = false; continue; }
    if (o !== sun && !solar && !['star', 'bh', 'exo'].includes(k)) { if (v) v.g.visible = false; const l = orbits.get(o); if (l) l.visible = false; continue; }
    const p = P(o); if (!p) continue; const rel = sub(p, F), dist = len(sub(p, camKm)); let rp = pxOf(o.r, dist), vis = true;
    // distance to its parent on screen: hide it once it would sit on top of the parent
    const sep = o.parent ? pxOf(len(sub(p, P(o.parent))), dist) : 1e9;
    if (o.parent && sep < (k === 'planet' ? 7 : k === 'moon' ? 13 : 9)) vis = foc === o && sep > 3;
    if (k === 'moon' && !layers.moons && foc !== o) vis = false; if ((k === 'dwarf' || k === 'asteroid' || k === 'comet') && !layers.small && foc !== o) vis = false;
    const min = R.trueScale ? 0 : o === sun ? 7 : MINPX[k] || 0; let big = 1; if (min && rp < min) { big = min / rp; if (vis && k === 'planet') R.maxEnlarge = Math.max(R.maxEnlarge, big); }
    const rr = o.r * big / D, rpx = rp * big; o.scr = null; o.dist = dist; o.rpx = rpx; o.sep = sep;
    if (vis) shown.push(o);
    if (rpx < .6 && !v) { if (o.period && layers.orbits && vis) drawOrbit(o, sep, dist, foc); continue; }
    v = view(o); v.g.visible = vis && rpx > .35;
    if (v.g.visible) {
      v.g.position.set(...sc(mul(rel, 1 / D))); v.g.scale.setScalar(rr); orient(v.g, o); v.mesh.geometry = GEO[rpx > 60 ? 1 : 0];
      const par = k === 'exo' ? o.parent : sun, sd = o === par ? [1, 0, 0] : norm(sub(P(par), p)), u = v.mesh.material.uniforms;
      if (u?.sun) u.sun.value.set(...sc(sd)); if (u?.time) u.time.value = clock; if (u?.cloudOn) u.cloudOn.value = layers.clouds;
      if (v.air) { const a = v.air.material.uniforms; a.sun.value.set(...sc(sd)); a.c.value.copy(v.g.position); a.r.value = rr; v.air.visible = rpx > 8; }
      if (v.ring || v.disc) { const q = v.g.quaternion.clone().invert(), s = new THREE.Vector3(...sc(sd)).applyQuaternion(q), c = camera.position.clone().sub(v.g.position).normalize().applyQuaternion(q); if (v.ring) { v.ring.material.uniforms.sunL.value.copy(s); v.ring.material.uniforms.camL.value.copy(c); u.sunL.value.copy(s); } else { v.disc.material.uniforms.camL.value.copy(c); v.disc.material.uniforms.time.value = clock; } }
      if (o.tex && !v.lo && rpx > 1.5) { v.lo = 1; tex(o.tex + '.webp', t => { if (!v.hi2) u.map.value = t; if (u.hasMap) u.hasMap.value = 1; }); }
      if (HI.has(o.tex) && !v.hi && rpx > 110) { v.hi = 1; tex(o.tex + '-hi.webp', t => { v.hi2 = 1; u.map.value = t; }); }
    }
    if (v.glow) { const s = o === sun && !solar ? 0 : k === 'bh' ? 0 : Math.max(rr * 9, 46 / R.h * .8284 * dist / D); v.glow.visible = s > 0 && vis; v.glow.position.set(...sc(mul(rel, 1 / D))); v.glow.scale.setScalar(Math.min(s, rr * 9 + 46 / R.h * .8284 * dist / D)); v.glow.material.opacity = rpx > 60 ? .55 : .9; }
    if (o.period && layers.orbits) drawOrbit(o, sep, dist, foc, vis);
    else { const l = orbits.get(o); if (l) l.visible = false; }
  }
  if (cut) { const v = views.get(cut.o), ok = v && v.g.visible && foc === cut.o; cut.g.visible = !!ok; if (v) { const u = v.mesh.material.uniforms; u.cutOn.value = ok ? 1 : 0; u.cA.value.copy(cut.A3); u.cB.value.copy(cut.B3); u.cC.value.copy(v.g.position); if (v.air) v.air.visible = false; if (v.glow && ok) v.glow.material.opacity = .25; } if (ok) { cut.g.position.copy(v.g.position); cut.g.scale.copy(v.g.scale); cut.g.children.forEach(m => m.material.uniforms.time.value = clock); } }
  // spacecraft paths
  for (const o of W.all) if (o.kind === 'craft' && W.tracks[o.name]) {
    const t = W.tracks[o.name], on = layers.trails && layers.craft && solar && (foc === o || st.keepTrail === o || (o.status !== 'Ended' && t.ref === sun && D > 6e7 && D < 4e10 && st.showTrails)); let l = trails.get(o); if (!on) { if (l) l.visible = false; continue; }
    l = trail(o); l.visible = true; l.position.set(...sc(mul(sub(P(t.ref), F), 1 / D))); l.scale.setScalar(l.unit / D); l.material.uniforms.head.value = (W.jd - t.jd) / t.step / (t.p.length / 3 - 1); l.material.uniforms.op.value = foc === o || st.keepTrail === o ? .95 * smooth(l.unit * 2e-4, l.unit * 3e-3, D) : .28;
  }
  for (const o of W.all) if (o.fly) for (const f of o.fly) { const on = o.now === f && layers.trails && D < 6e7 && len(sub(P(f.at), F)) < 5 * D; if (!on) { if (f.l) f.l.visible = false; continue; }
    if (!f.l) { const pts = []; for (let i = 0; i < f.p.length; i += 3) pts.push([f.p[i], f.p[i + 1], f.p[i + 2]]); f.l = line(pts, Math.max(...pts.map(len)), lineMat('#8fb4ff', { flat: 1 })); }
    f.l.visible = true; f.l.position.set(...sc(mul(sub(P(f.at), F), 1 / D))); f.l.scale.setScalar(f.l.unit / D); f.l.material.uniforms.head.value = (W.jdt - f.jd) / f.step / (f.p.length / 3 - 1); f.l.material.uniforms.op.value = .95; }
  closeUp(get('Earth'));
  // models: the one in focus at true size, plus the well-known satellites around Earth, drawn larger than life
  for (const g of inst.values()) g.visible = false; R.bigSats = 0; for (const o of inst.keys()) o.big = 0;
  const L = norm(sub(P(sun), F[0] || F[1] || F[2] ? F : P(foc) || F)); sunLight.position.set(...sc(L)); sunLight.target.position.set(0, 0, 0);
  const pose = (g, o, p, k) => { g.visible = true; g.position.set(...sc(mul(sub(p, F), 1 / D))); if (o.sat) { const s = satState(o.sat); if (s) { const up = norm(s[0]), rt = norm(cross(s[1], up)), fw = cross(up, rt); M4.makeBasis(new THREE.Vector3(...sc(rt)), new THREE.Vector3(...sc(up)), new THREE.Vector3(...sc(mul(fw, -1)))); g.quaternion.setFromRotationMatrix(M4); } } else g.rotation.set(.35, clock * .06, .1); g.scale.setScalar(k); };
  if (foc.span || foc.model) {
    const p = P(foc), onSite = foc.kind === 'site', g = p && model(foc); if (g) {
      if (onSite) { const k = .3 * smooth(1.6 * foc.parent.r, .7 * foc.parent.r, D), n = foc.normal(); if (k > 1e-3) { g.visible = true; g.position.set(...sc(add(mul(sub(p, F), 1 / D), mul(n, k * .42)))); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...sc(n))); g.rotateY(clock * .25); g.scale.setScalar(k); sunLight.position.copy(camera.position).add(new THREE.Vector3(.4, .9, .1)); } }
      else { const k = foc.span / 1000 / D; if (k > 1e-3 && k * R.h > 3) pose(g, foc, p, k); }
    }
  }
  const earth = get('Earth'); if (layers.sats && !cut && !R.trueScale && (foc === earth || foc.parent === earth && D > 400) && D < 1.6e5 && len(sub(camKm, P(earth))) > 8600 && satsValid()) {
    const show = []; for (const o of W.all) if (o.kind === 'station' && o !== foc) { const p = P(o); if (!p) continue; const ds = len(sub(p, camKm)), q = project(p); if (!q || q[0] < -40 || q[1] < -40 || q[0] > R.w + 40 || q[1] > R.h + 40 || hiddenBy(p, earth)) continue; show.push([ds * (o.minor ? 1 : .5), o, p, ds]); }
    show.sort((x, y) => x[0] - y[0]); const px = (R.w < 700 ? 26 : 38) * (1 - smooth(9e4, 1.6e5, D)); let n = 0;
    for (const [, o, p, ds] of show) { if (n >= (R.w < 700 ? 7 : 16)) break; const g = model(o); if (!g) { n++; continue; } const k = Math.max(o.span / 1000, px * (o.minor ? 1 : 1.25) * clamp(1.5e4 / ds, .7, 1.5) * ds * .8284 / R.h) / D; if (px > 3) { pose(g, o, p, k); o.big = 1; } n++; } R.bigSats = n;
  }
  // skies
  const cl = mul(camKm, 1 / LY), far = Math.hypot(...cl); if (stars) { stars.material.uniforms.cam.value.set(...cl); stars.material.uniforms.time.value = clock; stars.material.uniforms.op.value = (1 - smooth(4e3, 5e4, far)); stars.visible = !!layers.stars; }
  if (hosts) { hosts.visible = !!layers.exo && far > .5; hosts.material.uniforms.cam.value.set(...cl); hosts.material.uniforms.op.value = smooth(.5, 6, far) * (1 - .8 * smooth(8e3, 6e4, far)); }
  if (sky) { sky.visible = far < 6000; sky.material.uniforms.op.value = 1.15 * (1 - smooth(300, 6000, far)); }
  if (gal) { const op = smooth(900, 12000, far); gal.visible = op > .001 && !!layers.galaxy; core.visible = gal.visible && D > 3e3 * LY; gal.material.uniforms.op.value = op; gal.material.uniforms.cam.value.set(...cl); const G = P(get('Sagittarius A*') || sun); core.position.set(...sc(mul(sub(G, F), 1 / D))); core.scale.setScalar(30000 * LY / D); core.material.opacity = .5 * op * smooth(3e3 * LY, 4e4 * LY, D); }
  if (belts) { const op = smooth(4e7, 4e8, D) * (1 - smooth(4e11, 2e12, D)); belts.visible = !!layers.belts && op > .01; belts.material.uniforms.cam.value.set(...mul(camKm, 1 / AU)); belts.material.uniforms.dt.value = W.jd - 2461397.5; belts.material.uniforms.op.value = op * .8; }
  if (sats) { const E = P(get('Earth')), de = len(sub(camKm, E)); const op = (1 - smooth(2.2e5, 6e5, de)) * (1 - smooth(900, 3600, Math.abs(st.rate))); sats.visible = !!layers.sats && !cut && op > .02 && satsValid(); if (sats.visible) { stepSats(st.rate); const u = sats.material.uniforms; u.off.value.set(...sc(mul(sub(E, F), 1 / D))); u.inv.value = 1 / D; u.km.value = D; u.t.value = (W.t - satT) / 1000; u.op.value = op * (D < 30 ? .45 : .7) * (1 - .62 * smooth(2.4e4, 1.3e4, de)) * (D < 2e3 ? .5 : 1) * (foc.kind === 'site' || foc === get('Earth') ? smooth(7300, 9600, de) : 1); u.big.value = clamp(2.6 * (2.5e4 / de) ** .35, 1.5, 3.2); } }
  drawBorders(foc); renderer.render(scene, camera);
}
function drawOrbit(o, sep, dist, foc, vis = true) {
  let l = orbits.get(o); const small = o.kind === 'dwarf' || o.kind === 'asteroid' || o.kind === 'comet', mine = foc === o;
  const on = layers.orbits && P(o.parent) && (vis || sep > 5) && (!small || mine || (layers.small && o.kind === 'dwarf' && sep > 40)) && !(o.kind === 'moon' && !mine && o.r < 150) && (o.kind !== 'moon' || layers.moons);
  if (!on) { if (l) l.visible = false; return; } l = orbit(o);
  const size = pxOf(l.a, len(sub(P(o.parent), camKm))), op = smooth(l.a * .012, l.a * .09, D) * (o.kind === 'moon' ? .5 : small ? .5 : .85) * (mine ? 1.4 : 1); l.visible = op > .01 && size > 9;
  l.position.set(...sc(mul(sub(P(o.parent), F), 1 / D))); l.scale.setScalar(l.unit / D); const u = l.material.uniforms; u.op.value = Math.min(op, 1);
  if (l.el && o.el.e > .8) { u.flat_.value = 1; u.head.value = 1; } else u.head.value = l.el ? headOf(o) : ((W.t - l.t0) / DAY / o.period) % 1;
}
function headOf(o) { const e = o.el; let M = ((e.ma + e.n * (W.jd - e.jd)) % 360) * rad, x = M; for (let i = 0; i < 6; i++) x -= (x - e.e * Math.sin(x) - M) / (1 - e.e * Math.cos(x)); return ((x / (2 * Math.PI)) % 1 + 1) % 1; }
