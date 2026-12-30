// Adapted from coolmixeu/public/store/js/home-packing-scene.js.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export async function createPackingScene({ hero, stage, canvas }) {
const D={"R":[[0.711067,0.060899,-0.700482],[0.301666,-0.926316,0.225692],[-0.635123,-0.371794,-0.677043]],"cam":[8.8755,5.1695,9.5064],"f":10332.1,"H":0.2733,"L":2.0472,"rel":{"lid":1.0,"bottom":0.99,"tray":0.97436,"phone":1.17094},"exp":{"lid":[0.0,0.0],"bottom":[17.63,1336.53],"tray":[58.12,882.05],"phone":[164.1,642.74]},"rest":{"bottom":[17.63,1336.53],"lid":[-1.67,1330.14],"tray":[44.51,1414.34],"phone":[143.8,1388.38]},"wall":[[11.0,322.0],[492.5,560.0],[1551.0,199.0],[1549.0,377.0],[487.0,739.0],[2.0,502.0]],"hex":{"A":[1086.0,4.0],"B":[1568.0,191.0],"C":[1564.0,380.0],"D":[514.0,740.0],"E":[7.0,510.0],"F":[11.0,315.0],"G":[518.0,548.0]},"size":{"lid":[1576,747],"bottom":[1554,741],"tray":[1543,547],"phone":[1110,444]},"t":[0.03318,-0.0344,13.99532],"cx":788.0,"cy":373.5};
const LOGO = '/media/packing/logo.png';
const LOGO_WHITE = '/media/packing/logo-white.png';
const ICON = '/media/packing/icon.png';
const isSmall = () => stage.clientWidth < 760;
const BLUE = '#0076d6';
const caps = [...hero.querySelectorAll('[data-packing-cap]')].map(el => ({el, a: +el.dataset.a, b: +el.dataset.b}));
const countEl = hero.querySelector('[data-packing-count]'), hud = hero.querySelector('[data-packing-hud]'), cue = hero.querySelector('[data-packing-cue]');
const lay = hero.querySelector('.packing-photo-layers'), lctx = lay.getContext('2d');
/* ---------- helpers ---------- */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (p, a, b) => clamp((p - a) / (b - a));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const smoothClose = t => t * t * t * (t * (t * 6 - 15) + 10);
const eOut = t => 1 - Math.pow(1 - t, 3);
const eBack = t => { const c = 1.4, c3 = c + 1; return 1 + c3 * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const img = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
const LAYERS = {};
const [logo, logoWhite, icon] = await Promise.all([img(LOGO), img(LOGO_WHITE), img(ICON),
  ...['bottom', 'tray', 'phone'].map(k => img(`/media/packing/layers/${k}.webp`).then(i => { LAYERS[k] = i; }))]);
try { await Promise.all(['700 80px Manrope', '600 40px Manrope', '500 30px Inter'].map(f => document.fonts.load(f))); } catch {}
const drawImg = (x, im, X, Y, h) => { if (im) x.drawImage(im, X, Y, h * im.width / im.height, h); };

/* ---------- renderer ---------- */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
catch (e) { throw e; }
const DPR = Math.min(devicePixelRatio, isSmall() ? 1.5 : 2);
renderer.setPixelRatio(DPR);
// Keep the carton and phone textures clear of projected black shadows.
renderer.shadowMap.enabled = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .82;
const scene = new THREE.Scene();
renderer.setClearColor(0x000000, 0); /* transparent: the photo layers sit behind the 3D lid */
scene.fog = new THREE.Fog(0x000000, 22, 56);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
const camera = new THREE.PerspectiveCamera(36, 1, .1, 160);

/* ---------- textures ---------- */
const loader = new THREE.TextureLoader();
const photo = async src => {
  const texture = await loader.loadAsync(src);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};
const [boxTop, boxSide, boxEnd] = await Promise.all(
  ['top', 'side', 'end'].map(face => photo(`/media/packing/retail/${face}.jpg`))
);
function kraft(w, h, draw, base = '#b5875a') {
  return tex(w, h, (x) => {
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 2) { x.fillStyle = `rgba(${Math.random() < .5 ? '70,40,15' : '255,236,205'},${Math.random() * .045})`; x.fillRect(i, 0, 2, h); }
    for (let i = 0; i < w * h / 90; i++) { x.fillStyle = `rgba(80,45,18,${Math.random() * .1})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 4, 1); }
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(60,35,15,.16)'); g.addColorStop(.06, 'rgba(0,0,0,0)'); g.addColorStop(.94, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(60,35,15,.2)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    if (draw) draw(x, w, h);
  });
}
const kraftTex = kraft(512, 512);
const ink = '#2b1e13';
const frontTex = kraft(1600, 470, (x) => {
  drawImg(x, logo, 90, 120, 150);
  x.fillStyle = ink; x.font = '600 32px Manrope'; x.fillText('Apple wholesale  ·  Europe since 2014', 96, 350);
  x.fillStyle = '#f7f5f0'; x.fillRect(1120, 90, 400, 290);
  x.fillStyle = '#111'; x.font = '700 34px Manrope'; x.fillText('iPhone 18 Pro', 1150, 150);
  x.font = '500 26px Inter'; x.fillStyle = '#444'; x.fillText('50 units  ·  Master carton', 1150, 192);
  for (let i = 0, X = 1150; X < 1490; i++) { const bw = [3, 6, 2, 8, 4][i % 5]; x.fillStyle = '#111'; x.fillRect(X, 230, bw, 120); X += bw + [5, 3, 6, 4][i % 4]; }
});
const endTex = kraft(1400, 470, (x) => {
  if (icon) x.drawImage(icon, 110, 100, 260, 260 * icon.height / icon.width);
  x.fillStyle = ink; x.font = '700 120px Manrope'; x.fillText('50 PCS', 450, 280);
  x.font = '600 30px Manrope'; x.fillText('THIS SIDE UP  ·  HANDLE WITH CARE', 456, 345);
  for (const ax of [1190, 1270]) { x.beginPath(); x.moveTo(ax, 130); x.lineTo(ax + 30, 180); x.lineTo(ax - 30, 180); x.fill(); x.fillRect(ax - 8, 180, 16, 90); }
});
const tapeTex = tex(1600, 256, (x, w, h) => {
  x.fillStyle = BLUE; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(255,255,255,.1)'; x.fillRect(0, 0, w, 6); x.fillRect(0, h - 6, w, 6);
  drawImg(x, logoWhite, 140, 78, 100); drawImg(x, logoWhite, 940, 78, 100);
});
tapeTex.wrapS = THREE.RepeatWrapping;
const labelTex = tex(512, 300, (x, w) => {
  x.fillStyle = '#fbfbfa'; x.fillRect(0, 0, w, 300);
  drawImg(x, logo, 28, 26, 46);
  x.fillStyle = '#111'; x.font = '700 34px Manrope'; x.fillText('Packed & sealed', 28, 128);
  x.font = '500 22px Inter'; x.fillStyle = '#555'; x.fillText('iPhone 18 Pro  ·  50 / 50  ·  QC passed', 28, 162);
  for (let i = 0, X = 28; X < w - 30; i++) { const bw = [3, 5, 2, 7, 3][i % 5]; x.fillStyle = '#111'; x.fillRect(X, 190, bw, 80); X += bw + [4, 3, 6, 3, 5][i % 4]; }
});

/* ---------- materials ---------- */
const std = o => new THREE.MeshStandardMaterial(o);
/* photo faces: shown exactly as photographed (same colours as the opening layers); live shading is added per face on the falling box */
const photoMat = map => new THREE.MeshBasicMaterial({ map, toneMapped: false });
const M = {
  top: photoMat(boxTop), side: photoMat(boxSide), end: photoMat(boxEnd),
  white: new THREE.MeshBasicMaterial({ color: 0xe6e6e4, toneMapped: false }),
  kraft: std({ map: kraftTex, roughness: .93 }), kraftIn: std({ map: kraftTex, color: 0x9c8c7c, roughness: .96 }),
  front: std({ map: frontTex, roughness: .9 }), cend: std({ map: endTex, roughness: .9 }),
  tape: new THREE.MeshBasicMaterial({ map: tapeTex, toneMapped: false }), tapePlain: new THREE.MeshBasicMaterial({ color: 0x0076d6, toneMapped: false }),
  core: std({ color: 0xd9d4cc, roughness: .8 }), label: std({ map: labelTex, roughness: .5 }),
  wood: std({ color: 0x8a6a48, roughness: .85 }), floor: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0 }),
};
/* face order: +x, -x, +y, -y, +z, -z  (+x = "iPhone" side, +z = logo end, top = phone print, phone top toward -z) */
/* clean card faces: even colour + the printed phone, wordmark and logo from the photo */
const boxMats = [M.side, M.side, M.top, M.white, M.end, M.end];
const add = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };

/* ---------- the retail box (same proportions as the photo) ---------- */
const BW = .95, BH = D.H, BL = D.L;
/* rounded-edge box with plain planar mapping on every face */
function makeBoxGeo() {
  const g = new RoundedBoxGeometry(BW, BH, BL, 3, .016);
  const pos = g.attributes.position, uv = g.attributes.uv, idx = g.index, done = new Uint8Array(pos.count);
  const hw = BW / 2, hh = BH / 2, hl = BL / 2;
  for (const gr of g.groups) {
    const f = gr.materialIndex;
    for (let k = gr.start; k < gr.start + gr.count; k++) {
      const v = idx ? idx.getX(k) : k; if (done[v]) continue; done[v] = 1;
      const x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v);
      const U = [(hl - z) / BL, (z + hl) / BL, (x + hw) / BW, (x + hw) / BW, (x + hw) / BW, (hw - x) / BW][f];
      const V = [(y + hh) / BH, (y + hh) / BH, (hl - z) / BL, (z + hl) / BL, (y + hh) / BH, (y + hh) / BH][f];
      uv.setXY(v, clamp(U), clamp(V));
    }
  }
  return g;
}
const boxGeo = makeBoxGeo();
const HERO = new THREE.Vector3(0, 8, 0);
const fallMats = boxMats.map(m => m.clone());
const fallBox = add(scene, boxGeo, fallMats, HERO.x, HERO.y, HERO.z);
/* relative shading: 1.0 in the photo's pose, lighter/darker as each face turns toward or away from the light */
const FACE_N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(a => new THREE.Vector3(...a));
const LIGHT = new THREE.Vector3(.35, 1, .55).normalize(), nW = new THREE.Vector3();
function shadeFallBox() {
  FACE_N.forEach((n, i) => {
    nW.copy(n).applyQuaternion(fallBox.quaternion);
    const f = clamp(1 + .55 * (nW.dot(LIGHT) - n.dot(LIGHT)), .5, 1.08);
    fallMats[i].color.setScalar(f);
  });
}

/* ---------- master carton: 5 x 2 x 5 = 50 boxes ---------- */
const PITCHX = .97, PITCHZ = BL + .03;
const CW = 5 * PITCHX + .14, CD = 2 * PITCHZ + .14, CH = .06 + 5 * BH + .04, T = .05;
const K = M.kraft, KI = M.kraftIn;
const carton = new THREE.Group(); scene.add(carton);
add(carton, new THREE.BoxGeometry(CW, .06, CD), K, 0, .03, 0);
add(carton, new THREE.BoxGeometry(CW, CH, T), [K, K, K, K, M.front, KI], 0, CH / 2, CD / 2 - T / 2);
add(carton, new THREE.BoxGeometry(CW, CH, T), [K, K, K, K, KI, M.front], 0, CH / 2, -CD / 2 + T / 2);
add(carton, new THREE.BoxGeometry(T, CH, CD - 2 * T), [M.cend, KI, K, K, K, K], CW / 2 - T / 2, CH / 2, 0);
add(carton, new THREE.BoxGeometry(T, CH, CD - 2 * T), [KI, M.cend, K, K, K, K], -CW / 2 + T / 2, CH / 2, 0);
const XS = [-2, -1, 0, 1, 2].map(i => i * PITCHX), ZS = [-PITCHZ / 2, PITCHZ / 2], LY = l => .06 + BH / 2 + l * BH;
const SLOT = new THREE.Vector3(XS[4], LY(4), ZS[1]);
const lower = new THREE.InstancedMesh(boxGeo, boxMats, 40); lower.castShadow = lower.receiveShadow = true;
{ const m = new THREE.Matrix4(); let i = 0; for (let L = 0; L < 4; L++) for (const x of XS) for (const z of ZS) lower.setMatrixAt(i++, m.makeTranslation(x, LY(L), z)); }
carton.add(lower);
const topLayer = [];
for (const x of XS) for (const z of ZS) {
  if (x === SLOT.x && z === SLOT.z) continue;
  topLayer.push({ m: add(carton, boxGeo, boxMats, x, LY(4), z), d: Math.hypot(x - SLOT.x, z - SLOT.z) });
}
const OPEN = Math.PI / 2 + .42;
function flap(px, pz, geo, mx, my, mz) { const p = new THREE.Group(); p.position.set(px, CH, pz); carton.add(p); add(p, geo, [K, K, K, KI, K, K], mx, my, mz); return p; }
const ld = CD / 2 - .01, sw = 1.0;
const longG = new THREE.BoxGeometry(CW - .02, .03, ld), shortG = new THREE.BoxGeometry(sw, .025, CD - .1);
const fFront = flap(0, CD / 2, longG, 0, .04, -ld / 2), fBack = flap(0, -CD / 2, longG, 0, .04, ld / 2);
const fRight = flap(CW / 2, 0, shortG, -sw / 2, .0125, 0), fLeft = flap(-CW / 2, 0, shortG, sw / 2, .0125, 0);
const TOP = CH + .055;
const tapeLen = CW + .04;
const tape = add(carton, new THREE.BoxGeometry(1, .006, .5).translate(.5, 0, 0), M.tape, -tapeLen / 2, TOP + .004, 0);
const dropG = new THREE.BoxGeometry(.006, .4, .5).translate(0, -.2, 0);
const dropL = add(carton, dropG, M.tapePlain, -CW / 2 - .004, TOP + .007, 0);
const dropR = add(carton, dropG, M.tapePlain, CW / 2 + .004, TOP + .007, 0);
const roll = new THREE.Group(); carton.add(roll);
add(roll, new THREE.CylinderGeometry(.2, .2, .5, 48).rotateX(Math.PI / 2), M.tapePlain);
add(roll, new THREE.CylinderGeometry(.08, .08, .52, 32).rotateX(Math.PI / 2), M.core);
const label = add(carton, new THREE.PlaneGeometry(.9, .53).rotateX(-Math.PI / 2), M.label, 1.55, TOP + .006, CD / 4);

/* ---------- more sealed cartons + pallet ---------- */
const SH = CH + .07;
function sealedCarton() {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(CW, SH, CD), [M.cend, M.cend, K, K, M.front, M.front]);
  add(g, new THREE.BoxGeometry(CW + .01, .006, .5), M.tape, 0, SH / 2 + .003, 0);
  add(g, new THREE.BoxGeometry(.006, .4, .5), M.tapePlain, CW / 2 + .004, SH / 2 - .2, 0);
  return g;
}
const ox = CW + .1, oz = -(CD + .1);
const others = [[ox, 0, 0], [0, 0, oz], [ox, 0, oz], [0, 1, oz], [ox, 1, oz], [0, 1, 0], [ox, 1, 0]].map(([x, l, z]) => {
  const g = sealedCarton(), y = SH / 2 + l * SH; g.position.set(x, y, z); g.userData.y = y; g.visible = false; scene.add(g); return g;
});
const pallet = new THREE.Group(); pallet.position.set(ox / 2, 0, oz / 2); scene.add(pallet);
const PX = 2 * CW + .3, PZ = 2 * CD + .3;
for (let i = 0; i < 9; i++) add(pallet, new THREE.BoxGeometry(PX, .05, .6), M.wood, 0, -.025, -PZ / 2 + .3 + i * (PZ - .6) / 8);
for (const x of [-PX / 2 + .3, 0, PX / 2 - .3]) add(pallet, new THREE.BoxGeometry(.55, .25, PZ), M.wood, x, -.175, 0);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), M.floor); floor.position.y = -.3; floor.receiveShadow = false; scene.add(floor);

/* ---------- studio lights ---------- */
scene.add(new THREE.HemisphereLight(0xe6ebf2, 0x17130f, .45));
const key = new THREE.SpotLight(0xffffff, 1.85, 0, .6, .9, 0); key.position.set(7, 18, 11); key.target.position.set(1, 0, -1);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.camera.near = 8; key.shadow.camera.far = 45; key.shadow.bias = -.0003; key.shadow.normalBias = .02;
scene.add(key, key.target);
const rim = new THREE.DirectionalLight(0x86adff, .9); rim.position.set(-6, 10, -8); scene.add(rim);

/* ---------- camera: starts exactly where the product photo was taken, then follows the box ---------- */
const CAM0 = new THREE.Vector3(...D.cam), DIST0 = CAM0.length(), DIR0 = CAM0.clone().normalize();
const START = HERO.clone().add(CAM0);
const upWanted = new THREE.Vector3(-D.R[1][0], -D.R[1][1], -D.R[1][2]);
const cz = CH / 2;
const DIR1 = new THREE.Vector3(1, .9, 1.3).normalize(), DIR2 = new THREE.Vector3(.95, 1.05, 1.35).normalize();
const FOCUS = new THREE.Vector3(SLOT.x * .45, CH * .6, SLOT.z * .35);
const LAND_P = FOCUS.clone().addScaledVector(DIR2, 9.8);
const KF = [
  [.56, LAND_P.toArray(), FOCUS.toArray()], [.66, [7.2, 8.2, 10.2], [0, cz, 0]],
  [.8, [6, 6.2, 8.6], [.2, cz + .3, 0]], [.88, [5.2, 4.8, 7.2], [.8, cz + .4, .6]], [1, [17, 12, 18], [2.5, 1.4, -2.2]],
];
const cr = (a, b, c, d, t) => .5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3(), camDir = new THREE.Vector3();
function camSpline(p) {
  let i = 0; while (i < KF.length - 2 && p > KF[i + 1][0]) i++;
  let t = clamp((p - KF[i][0]) / (KF[i + 1][0] - KF[i][0])); t = lerp(t, ease(t), .6);
  const A = KF[Math.max(i - 1, 0)], B = KF[i], C = KF[i + 1], E = KF[Math.min(i + 2, KF.length - 1)];
  camPos.set(...[0, 1, 2].map(k => cr(A[1][k], B[1][k], C[1][k], E[1][k], t)));
  camTgt.set(...[0, 1, 2].map(k => cr(A[2][k], B[2][k], C[2][k], E[2][k], t)));
}

/* ---------- layout: the exploded layers live in "photo pixels" of the lid image ---------- */
let SW = 1, SHh = 1, fov0 = 15, k0 = .3, roll0 = 0, pxPerPhoto = 1;
const U0 = new THREE.Vector3(), R0v = new THREE.Vector3();
const STACK_H = D.rest.lid[1] + D.size.lid[1];       /* exploded stack height, photo px */
function layoutStart() {
  /* how big one photo pixel is on screen at the start */
  const small = isSmall();
  k0 = Math.min((small ? .5 : .76) * SHh / STACK_H, (small ? .84 : .44) * SW / D.size.lid[0]);
  // Enlarge the mobile unboxing while preserving desktop framing.
  k0 *= small ? 1.02 : .80;
  const f = D.f * k0;                                   /* focal length in screen px */
  fov0 = THREE.MathUtils.radToDeg(2 * Math.atan(SHh / 2 / f));
}
const cv = new THREE.Vector3();
function viewOffset(p) {
  /* keep the whole exploded stack centred, glide to the closed box as it shuts */
  const q = smoothClose(seg(p, .02, .27));
  const stackShift = (STACK_H / 2 - (D.size.lid[1] / 2)) * k0 * (1 - q);
  const openingSpace = (isSmall() ? SHh * .07 : SHh * .075) * (1 - ease(seg(p, .02, .10)));
  const openingClearance = isSmall() ? SHh * .05 * (1 - q) : 0;
  const x = isSmall() ? 0 : -SW * (stage.clientWidth < 1100 ? .16 : .1), y = (isSmall() ? SHh * .1 : 0) - stackShift - openingSpace + openingClearance;
  camera.setViewOffset(SW, SHh, x, y, SW, SHh);
}
/* fit the photo's lid outline onto the 3D box as the camera currently sees it */
const HEXW = { A: [-1, 1, -1], B: [1, 1, -1], C: [1, -1, -1], D: [1, -1, 1], E: [-1, -1, 1], F: [-1, 1, 1], G: [1, 1, 1] };
function fit() {
  let px = 0, py = 0, qx = 0, qy = 0; const P = [], Q = [];
  for (const n of 'ABCDEFG') {
    const [a, b, c] = HEXW[n];
    cv.set(HERO.x + a * BW / 2, HERO.y + b * BH / 2, HERO.z + c * BL / 2).project(camera);
    const X = (cv.x + 1) / 2 * SW, Y = (1 - cv.y) / 2 * SHh, h = D.hex[n];
    P.push(h); Q.push([X, Y]); px += h[0]; py += h[1]; qx += X; qy += Y;
  }
  px /= 7; py /= 7; qx /= 7; qy /= 7;
  let num = 0, den = 0;
  for (let i = 0; i < 7; i++) { const ax = P[i][0] - px, ay = P[i][1] - py; num += ax * (Q[i][0] - qx) + ay * (Q[i][1] - qy); den += ax * ax + ay * ay; }
  const s = num / den;
  return { s, tx: qx - s * px, ty: qy - s * py };
}
/* photo-pixel position of each layer for closing progress q */
function layerPos(q) {
  const tp = ease(seg(q, .08, .38)), tt = ease(seg(q, .36, .66));
  const tl = smoothClose(seg(q, .16, .99));
  const E = D.exp, R = D.rest;
  const tray = lerp2(E.tray, R.tray, tt);
  // Seat the phone slightly inward from the front rim.
  const onTray = [R.phone[0] - R.tray[0], R.phone[1] - R.tray[1] - 24];
  const ph = lerp2(E.phone, [E.tray[0] + onTray[0], E.tray[1] + onTray[1]], tp);
  // One eased descent avoids a separate repositioning movement before closing.
  const lid = lerp2(E.lid, R.lid, tl);
  return { bottom: R.bottom, tray, phone: [ph[0] + tray[0] - E.tray[0], ph[1] + tray[1] - E.tray[1]], lid };
}
function drawLayers(p) {
  lctx.setTransform(1, 0, 0, 1, 0, 0);
  lctx.clearRect(0, 0, lay.width, lay.height);
  /* the lid is the real 3D box from the first frame; these photo layers sit behind it and are covered once it closes */
  if (p >= .265) return;
  const q = seg(p, .02, .27), pos = layerPos(q), F = fit(), R0 = D.rest.lid;
  lctx.setTransform(F.s * DPR, 0, 0, F.s * DPR, F.tx * DPR, F.ty * DPR);
  const put = k => {
    const im = LAYERS[k]; if (!im) return;
    const r = D.rel[k], [x, y] = pos[k];
    const width = D.size[k][0] * r, height = D.size[k][1] * r;
    if (k === 'phone') {
      // A small rigid rotation aligns the side rail with the insert without resizing.
      const angle = .035 * ease(seg(q, .08, .38));
      lctx.save();
      lctx.translate(x - R0[0] + width / 2, y - R0[1] + height / 2);
      lctx.rotate(angle);
      lctx.translate(-width / 2, -height / 2);
      if (isSmall()) {
        // A single draw avoids antialiased seams between clipped corner patches.
        lctx.drawImage(im, 0, 0, width, height);
      } else {
        // Deform only the marked charging-port corner; all patch boundaries stay fixed.
        const corners = [[-80, 150], [200, 150], [200, 355], [-80, 355]].map(([u, v]) => [u * r, v * r]);
        const center = [12 * r, 250 * r];
        const amount = ease(seg(q, .08, .38));
        const moved = [center[0] - 22 * r * amount, center[1] + 10 * r * amount];
        lctx.save(); lctx.beginPath();
        lctx.rect(0, 0, width, height);
        lctx.rect(corners[0][0], corners[0][1], 280 * r, 205 * r);
        lctx.clip('evenodd'); lctx.drawImage(im, 0, 0, width, height); lctx.restore();
        for (let i = 0; i < 4; i++) {
          const a = corners[i], b = corners[(i + 1) % 4];
          const ux = b[0] - a[0], uy = b[1] - a[1];
          const vx = center[0] - a[0], vy = center[1] - a[1];
          const dx = moved[0] - center[0], dy = moved[1] - center[1];
          const det = ux * vy - uy * vx;
          const gx = -uy / det, gy = ux / det;
          lctx.save(); lctx.beginPath();
          lctx.moveTo(a[0], a[1]); lctx.lineTo(b[0], b[1]); lctx.lineTo(moved[0], moved[1]);
          lctx.closePath(); lctx.clip();
          lctx.transform(1 + dx * gx, dy * gx, dx * gy, 1 + dy * gy,
            -dx * (gx * a[0] + gy * a[1]), -dy * (gx * a[0] + gy * a[1]));
          lctx.drawImage(im, 0, 0, width, height); lctx.restore();
        }
      }
      lctx.restore();
    } else {
      lctx.drawImage(im, x - R0[0], y - R0[1], width, height);
    }
  };
  put('bottom'); put('tray'); put('phone');
  const b = pos.bottom, r = D.rel.bottom;
  lctx.save(); lctx.beginPath();
  D.wall.forEach(([x, y], i) => { const X = b[0] - R0[0] + x * r, Y = b[1] - R0[1] + y * r; if (i) lctx.lineTo(X, Y); else lctx.moveTo(X, Y); });
  lctx.closePath(); lctx.clip(); put('bottom'); lctx.restore();
}

/* ---------- scene state per scroll progress ---------- */
const P1 = new THREE.Vector3(2.8, 7.2, 2.6), bz = new THREE.Vector3();
let landT = -10, wasLanded = false;
const camUp = new THREE.Vector3(), camRight = new THREE.Vector3();

// Keep the shipping scene solid throughout the camera transition.
carton.visible = pallet.visible = true;

function update(p, t) {
  /* where the box is: lid of the opening, then the drop */
  const q = seg(p, .02, .27), lp = layerPos(q).lid, R0 = D.rest.lid;
  const f = seg(p, .33, .53), fg = .25 * f + .75 * f * f, u = 1 - fg;
  bz.copy(HERO).multiplyScalar(u * u).addScaledVector(P1, 2 * u * fg).addScaledVector(SLOT, fg * fg);
  const hs = seg(p, .53, .565), hop = .05 * Math.sin(Math.PI * hs) * (1 - hs);
  const lift = Math.sin(Math.PI * seg(p, .3, .36)) * .25;
  fallBox.position.set(bz.x, bz.y + hop + lift, bz.z)
    .addScaledVector(R0v, (lp[0] - R0[0]) * pxPerPhoto).addScaledVector(U0, -(lp[1] - R0[1]) * pxPerPhoto);
  fallBox.rotation.set(Math.PI * 2 * ease(f), Math.sin(Math.PI * f) * .5, Math.sin(Math.PI * f) * .25);
  shadeFallBox();

  /* camera: photo pose → follow the box down → settle on the carton → keyframes */
  const kk = camera.aspect < 1 ? clamp(1.15 / camera.aspect, 1, 1.9) : 1;
  const a = ease(seg(p, .3, .45)), b2 = ease(seg(p, .45, .56));
  // The taller mobile opening needs the shipping scene below the notes.
  // Settle it into place with the same eased camera progress, before landing.
  const shippingOffset = isSmall() ? -8 * (1 - a) : 0;
  carton.position.y = shippingOffset;
  pallet.position.y = shippingOffset;
  // Keep the ground below the carton throughout its mobile entrance.
  floor.position.y = shippingOffset - .3;
  if (p < .56) {
    if (p <= .3) camTgt.copy(HERO); else camTgt.copy(fallBox.position).lerp(FOCUS, b2);
    camDir.copy(DIR0).lerp(DIR1, a).lerp(DIR2, b2).normalize();
    const dist = lerp(lerp(DIST0, 7.4, a), 9.8, b2) * lerp(1, kk, a);
    camera.position.copy(camTgt).addScaledVector(camDir, dist);
  } else {
    camSpline(p);
    camera.position.copy(camTgt).addScaledVector(camPos.sub(camTgt), kk);
  }
  camera.fov = lerp(fov0, 36, a);
  camera.lookAt(camTgt);
  camera.rotateZ(roll0 * (1 - a));
  viewOffset(p);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  if (isSmall() && p < .055) {
    const notes = hero.querySelector('.packing-opening-notes');
    const heading = hero.querySelector('.packing-opening-heading');
    if (notes && heading) {
      const projection = fit();
      const layers = layerPos(q);
      const imageTop = projection.ty + (layers.lid[1] - D.rest.lid[1]) * projection.s;
      const bottom = layers.bottom[1] + D.size.bottom[1] * D.rel.bottom;
      const imageBottom = projection.ty + (bottom - D.rest.lid[1]) * projection.s;
      const stageTop = stage.getBoundingClientRect().top;
      const headingBottom = heading.getBoundingClientRect().bottom - stageTop;
      const notesTop = notes.getBoundingClientRect().top - stageTop;
      const adjustment = (imageTop + imageBottom - headingBottom - notesTop) / 2;
      camera.setViewOffset(SW, SHh, camera.view.offsetX,
        camera.view.offsetY + adjustment * (1 - ease(seg(p, .02, .055))), SW, SHh);
      camera.updateProjectionMatrix();
    }
  }
  floor.material.opacity = seg(p, .3, .42); floor.visible = p > .3;

  const landed = p >= .53;
  if (landed && !wasLanded) landT = t;
  wasLanded = landed;
  const lt = t - landT;
  for (const g of topLayer) { const dt = lt - g.d * .06; g.m.position.y = LY(4) + (landed && dt > 0 && dt < .3 ? Math.sin(dt / .3 * Math.PI) * .018 * Math.exp(-g.d * .3) : 0); }

  const s = ease(seg(p, .565, .63)), l = ease(seg(p, .62, .685)), r = ease(seg(p, .645, .71));
  fRight.rotation.z = lerp(-OPEN, 0, s); fLeft.rotation.z = lerp(OPEN, 0, s);
  fBack.rotation.x = lerp(-OPEN, 0, l); fFront.rotation.x = lerp(OPEN, 0, r);

  const ts = ease(seg(p, .735, .82));
  tape.visible = ts > .001; tape.scale.x = Math.max(ts * tapeLen, .001); tapeTex.repeat.x = ts * tapeLen / 2.4;
  dropL.visible = p > .728; dropL.scale.y = Math.max(seg(p, .728, .738), .001);
  dropR.visible = p > .82; dropR.scale.y = Math.max(seg(p, .82, .845), .001);
  const rv = seg(p, .715, .735) * (1 - seg(p, .845, .87));
  roll.visible = rv > .001; roll.scale.setScalar(Math.max(rv, .001));
  roll.position.set(-tapeLen / 2 + ts * tapeLen, TOP + .2 + (1 - seg(p, .715, .735)) * 1.2 + ease(seg(p, .82, .86)) * 1.2, 0);
  roll.rotation.z = -(ts * tapeLen) / .2;
  const lb = seg(p, .835, .865); label.visible = lb > 0; label.scale.setScalar(Math.max(eBack(lb), .001));

  others.forEach((g, i) => { const k = seg(p, .88 + i * .012, .925 + i * .012); g.visible = k > 0; g.position.y = g.userData.y + (1 - eOut(k)) * 7; });

  drawLayers(p);
  const openingCopy = hero.querySelector('.packing-opening-notes');
  if (openingCopy) {
    if (stage.clientWidth >= 768 && p < .055) {
      const projection = fit();
      const layers = layerPos(seg(p, .02, .27));
      const top = layers.lid[1];
      const bottom = layers.bottom[1] + D.size.bottom[1] * D.rel.bottom;
      const notesCenter = projection.ty + ((top + bottom) / 2 - D.rest.lid[1]) * projection.s;
      openingCopy.style.top = `${notesCenter}px`;
    } else if (stage.clientWidth < 768) {
      openingCopy.style.top = '';
    }
  }

  const openingHeading = hero.querySelector('.packing-opening-heading');
  if (openingHeading) openingHeading.style.opacity = String(1 - ease(seg(p, .02, .055)));
  for (const c of caps) {
    const o = c.el.classList.contains('packing-opening-notes')
      ? 1 - ease(seg(p, .02, .055))
      : (c.a === 0 ? 1 : seg(p, c.a, c.a + .025)) * (1 - seg(p, c.b - .025, c.b));
    c.el.style.opacity = o.toFixed(3);
    c.el.style.transform = `translateY(calc(${isSmall() ? '0px' : '-50%'} + ${((1 - o) * (p < c.a + .03 ? 20 : -20)).toFixed(1)}px))`;

    c.el.style.pointerEvents = o > .6 ? 'auto' : 'none';
    c.el.inert = o < .01;
    c.el.setAttribute('aria-hidden', String(o < .01));
  }
  const txt = p > .82 ? 'Sealed' : landed ? '50 / 50' : '49 / 50';
  if (countEl && countEl.textContent !== txt) { countEl.textContent = txt; countEl.classList.toggle('done', landed); }
  if (hud) hud.style.opacity = p > .34 && p < .9 ? 1 : 0;
  if (cue) cue.style.opacity = 1 - seg(p, 0, .03);
}

/* ---------- loop ---------- */
function resize() {
  SW = stage.clientWidth; SHh = stage.clientHeight;
  renderer.setSize(SW, SHh, false);
  lay.width = Math.round(SW * DPR); lay.height = Math.round(SHh * DPR);
  camera.aspect = SW / SHh;
  layoutStart();
  /* roll that makes the 3D camera match the photo exactly */
  camera.position.copy(START); camera.up.set(0, 1, 0); camera.lookAt(HERO); camera.updateMatrixWorld();
  camUp.set(0, 1, 0).applyQuaternion(camera.quaternion); camRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
  roll0 = Math.atan2(-upWanted.dot(camRight), upWanted.dot(camUp));
  camera.rotateZ(roll0); camera.fov = fov0; viewOffset(1); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  U0.set(0, 1, 0).applyQuaternion(camera.quaternion); R0v.set(1, 0, 0).applyQuaternion(camera.quaternion);
  /* world units per photo pixel along the screen, at the start pose */
  const F = fit(); cv.copy(HERO).project(camera); const x0 = cv.x, y0 = cv.y;
  cv.copy(HERO).add(U0).project(camera); const pxu = Math.hypot((cv.x - x0) / 2 * SW, (cv.y - y0) / 2 * SHh);
  pxPerPhoto = F.s / pxu;
}
resize();
return {
  resize,
  handoffBounds() {
    const points = [[-CW / 2, -CD / 2 + oz], [ox + CW / 2, -CD / 2 + oz],
      [-CW / 2, CD / 2], [ox + CW / 2, CD / 2]].map(([x, z]) => {
      const v = new THREE.Vector3(x, 2 * SH, z).project(camera);
      return { x: (v.x + 1) * SW / 2, y: (1 - v.y) * SHh / 2 };
    });
    return { left: Math.min(...points.map(p => p.x)), top: Math.min(...points.map(p => p.y)),
      right: Math.max(...points.map(p => p.x)), bottom: Math.max(...points.map(p => p.y)) };
  },
  render(progress) { update(clamp(progress), performance.now() / 1000); renderer.render(scene, camera); },
  dispose() {
    const mats = new Set(), maps = new Set();
    scene.traverse(o => { o.geometry?.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => mats.add(m)); });
    mats.forEach(m => { if (m.map) maps.add(m.map); m.dispose(); });
    maps.forEach(t => t.dispose()); scene.environment.dispose(); pmrem.dispose(); renderer.dispose();
  }
};
}
