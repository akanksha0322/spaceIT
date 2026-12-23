// Optional: Google's photorealistic 3D cities. Only runs with the owner's own Google Maps key,
// which is typed into spaceIT and kept in that browser.
import * as THREE from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { TilesRenderer, GlobeControls, CAMERA_FRAME } from '3d-tiles-renderer';
import { GoogleCloudAuthPlugin, GLTFExtensionsPlugin, TilesFadePlugin } from '3d-tiles-renderer/plugins';
import { rad } from './math.js';
const $ = id => document.getElementById(id); let S = null;
export const google = { on: false };
export function openGoogle({ lat, lon, km }, key, { onclose, onerror }) {
  const cv = $('g3d'), box = $('gbox'); box.hidden = false; google.on = true;
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, logarithmicDepthBuffer: false }); r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setClearColor(0x9cc3ea);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(45, 1, 1, 1.6e8), t = new TilesRenderer(); scene.add(new THREE.AmbientLight(0xffffff, 3));
  t.registerPlugin(new GoogleCloudAuthPlugin({ apiToken: key, autoRefreshToken: true })); const d = new DRACOLoader().setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/gltf/'); t.registerPlugin(new GLTFExtensionsPlugin({ dracoLoader: d })); t.registerPlugin(new TilesFadePlugin());
  t.group.rotation.x = -Math.PI / 2; scene.add(t.group); t.group.updateMatrixWorld(true); t.setCamera(cam);
  const size = () => { const w = innerWidth, h = innerHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); t.setResolutionFromRenderer(cam, r); }; size(); addEventListener('resize', size);
  const h = Math.min(Math.max(km * 1000, 350), 3e6), back = h < 4000 ? h * 1.1 / 111320 : 0; const m = new THREE.Matrix4(); t.ellipsoid.getObjectFrame((lat - back) * rad, lon * rad, h + 60, 0, h < 4000 ? -38 * rad : -89 * rad, 0, m, CAMERA_FRAME); m.premultiply(t.group.matrixWorld); m.decompose(cam.position, cam.quaternion, cam.scale); cam.updateMatrixWorld();
  const ctl = new GlobeControls(scene, cam, cv); ctl.setEllipsoid(t.ellipsoid, t.group); ctl.enableDamping = true;
  let bad = 0; t.addEventListener('load-error', () => { if (!t.root && !bad++) { close(); onerror?.(); } });
  const loop = () => { if (!google.on) return; requestAnimationFrame(loop); ctl.update(); cam.updateMatrixWorld(); t.setResolutionFromRenderer(cam, r); t.update(); r.render(scene, cam); const a = t.getAttributions([]).filter(x => x.type === 'string').map(x => x.value).join(' '); const e = $('gattr'); if (e._t !== a) e.textContent = e._t = a; };
  const close = () => { if (!google.on) return; google.on = false; removeEventListener('resize', size); ctl.dispose(); t.dispose(); r.dispose(); r.forceContextLoss(); box.hidden = true; const n = cv.cloneNode(); cv.replaceWith(n); onclose?.(); };
  S = { close, t, cam }; loop(); return S;
}
export const closeGoogle = () => S?.close();
