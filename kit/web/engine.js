// Redlens reel engine: sunny toon 3D (three r160) with ink outlines, toon people, props, Redlens box + phone.
// A story module (../stories/<slug>/story.js) exports: TOTAL, build(E) -> { frame(f) } where frame poses the scene and sets E.cam.
import * as THREE from '../node_modules/three/build/three.module.js';
export { THREE };

export const W = 1080, H = 1920;
const canvas = document.getElementById('c');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 400);

// ---------- sky + light (bright warm daylight) ----------
const skyGeo = new THREE.SphereGeometry(300, 32, 16);
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color('#3f8fe0') }, hor: { value: new THREE.Color('#cfe8ff') }, warm: { value: new THREE.Color('#ffe3b0') } },
  vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 warm; varying vec3 vp; void main(){ float h = clamp(vp.y,0.0,1.0); vec3 c = mix(hor, top, pow(h,0.6)); c = mix(c, warm, smoothstep(0.25,0.0,h)*0.5); gl_FragColor = vec4(c,1.0); }' });
export const sky = new THREE.Mesh(skyGeo, skyMat); scene.add(sky);
scene.fog = new THREE.Fog('#e9eef0', 60, 220);
export const hemi = new THREE.HemisphereLight('#dff0ff', '#b08a5a', 1.15); scene.add(hemi);
export const sun = new THREE.DirectionalLight('#fff0d6', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; const sc = sun.shadow.camera; sc.left = sc.bottom = -14; sc.right = sc.top = 14; sc.near = 1; sc.far = 80;
scene.add(sun, sun.target);
export function sunAt(target, az = 50, el = 42) { const a = az * Math.PI / 180, e = el * Math.PI / 180; sun.target.position.set(...target); sun.position.set(target[0] + Math.cos(e) * Math.sin(a) * 30, target[1] + Math.sin(e) * 30, target[2] + Math.cos(e) * Math.cos(a) * 30); sun.target.updateMatrixWorld(); }

// ---------- toon materials + ink outline ----------
const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const mats = new Map();
export function toon(color, opts = {}) { const k = color + JSON.stringify(opts); if (!opts.map && mats.has(k)) return mats.get(k); const m = new THREE.MeshToonMaterial({ color, gradientMap: grad, ...opts }); if (!opts.map) mats.set(k, m); return m; }
export const flat = (color, opts = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...opts });
const inkMat = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { w: { value: 0.022 } },
  vertexShader: 'uniform float w; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vec3 n = normalize(normalMatrix*normal); float s = w*clamp(-mv.z*0.08, 0.35, 2.2); mv.xyz += n*s; gl_Position = projectionMatrix*mv; }',
  fragmentShader: 'void main(){ gl_FragColor = vec4(0.11,0.08,0.1,1.0); }' });
export function ink(mesh, scale = 1) { if (scale <= 0) return mesh; const m = new THREE.Mesh(mesh.geometry, scale === 1 ? inkMat : (() => { const x = inkMat.clone(); x.uniforms.w.value = 0.022 * scale; return x; })()); m.castShadow = false; m.receiveShadow = false; m.userData.isInk = true; mesh.add(m); return mesh; }
export function mesh(geo, mat, pos = [0, 0, 0], parent = scene, o = {}) { const m = new THREE.Mesh(geo, mat); m.position.set(...pos); if (o.rot) m.rotation.set(...o.rot); if (o.scale) (Array.isArray(o.scale) ? m.scale.set(...o.scale) : m.scale.setScalar(o.scale));
  m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; if (o.ink !== false) ink(m, o.ink || 1); parent.add(m); return m; }
export const box = (w, h, d, mat, pos, parent, o) => mesh(roundBox(w, h, d, o && o.r !== undefined ? o.r : Math.min(w, h, d) * 0.12), mat, pos, parent, o);
export const group = (pos = [0, 0, 0], parent = scene, ry = 0) => { const g = new THREE.Group(); g.position.set(...pos); g.rotation.y = ry; parent.add(g); return g; };
export function roundBox(w, h, d, r) { r = Math.max(0.0001, Math.min(r, w / 2, h / 2, d / 2)); const s = new THREE.Shape(); const x = w / 2 - r, y = h / 2 - r;
  s.moveTo(-x, -h / 2); s.lineTo(x, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -y); s.lineTo(w / 2, y); s.quadraticCurveTo(w / 2, h / 2, x, h / 2); s.lineTo(-x, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, y); s.lineTo(-w / 2, -y); s.quadraticCurveTo(-w / 2, -h / 2, -x, -h / 2);
  const b = Math.min(r, d / 2 * 0.9); const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0001, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.6, bevelSegments: 3, curveSegments: 4 }); g.translate(0, 0, -(d - 2 * b) / 2); g.computeVertexNormals(); return g; }
export const cyl = (r0, r1, h, mat, pos, parent, o = {}) => mesh(new THREE.CylinderGeometry(r0, r1, h, o.seg || 24), mat, pos, parent, o);
export const sphere = (r, mat, pos, parent, o = {}) => mesh(new THREE.SphereGeometry(r, o.seg || 24, Math.max(8, (o.seg || 24) / 2)), mat, pos, parent, o);
export const capsule = (r, len, mat, pos, parent, o = {}) => mesh(new THREE.CapsuleGeometry(r, len, 6, 14), mat, pos, parent, o);

// ---------- canvas textures ----------
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { c, g, draw }; return t; }
export function redraw(t, draw) { const { c, g } = t.userData; g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height); t.needsUpdate = true; }
export function signTex(text, { w = 512, h = 256, bg = '#fbf4e4', fg = '#2a1d1a', border = '#6b4a32', font = '"Archivo Black"', size = 0.42 } = {}) {
  return canvasTex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); if (border) { g.strokeStyle = border; g.lineWidth = h * 0.07; g.strokeRect(h * 0.035, h * 0.035, w - h * 0.07, h * 0.07 > 0 ? h - h * 0.07 : h); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const lines = String(text).split('\n'); let px = h * size / Math.max(1, lines.length * 0.75);
    g.font = `${px}px ${font}`; const mw = Math.max(...lines.map((l) => g.measureText(l).width)); if (mw > w * 0.86) { px *= (w * 0.86) / mw; g.font = `${px}px ${font}`; }
    lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * px * 1.05)); }); }
export function sign(text, wd, ht, pos, parent = scene, o = {}) { const t = signTex(text, { w: Math.round(512 * wd / ht * 0.5) * 2, h: 512, ...o }); const g = group(pos, parent, o.ry || 0);
  box(wd + 0.06, ht + 0.06, 0.05, toon(o.frame || '#6b4a32'), [0, 0, -0.03], g); mesh(new THREE.PlaneGeometry(wd, ht), toon('#ffffff', { map: t }), [0, 0, 0.002], g, { ink: false, cast: false });
  if (o.post) { cyl(0.04, 0.04, pos[1], toon(o.frame || '#6b4a32'), [0, -pos[1] / 2, -0.06], g); } g.userData.tex = t; return g; }

// ---------- toon person ----------
export const PALETTE = { skin: ['#f5c9a3', '#e0a57a', '#b87a50', '#8a5636', '#f2d0b4'], shirt: ['#e94f37', '#3f88c5', '#f6ae2d', '#44bba4', '#8e6fd1', '#ef8fa0'], pants: ['#2d3a4a', '#5a4632', '#3b3b46'] };
export function person(o = {}) {
  const g = new THREE.Group(); const skin = toon(o.skin || '#f5c9a3'), shirt = toon(o.shirt || '#e94f37'), pants = toon(o.pants || '#2d3a4a'), shoe = toon('#2a2024'), hairM = toon(o.hair || '#3a2a22');
  const s = o.size || 1; g.scale.setScalar(s);
  const hip = new THREE.Group(); hip.position.y = 0.78; g.add(hip);
  const torso = capsule(0.22, 0.32, shirt, [0, 0.36, 0], hip, { scale: [1, 1, 0.78] });
  if (o.coat) { mesh(new THREE.CylinderGeometry(0.235, 0.29, 0.5, 20, 1, true), toon(o.coat), [0, 0.2, 0], hip, { ink: 1 }); }
  const neck = new THREE.Group(); neck.position.y = 0.72; hip.add(neck);
  const head = sphere(0.3, skin, [0, 0.27, 0], neck, { seg: 32 });
  // face
  const eyeW = toon('#ffffff'), pup = flat('#1b1416');
  const eyes = []; for (const x of [-0.105, 0.105]) { const e = sphere(0.075, eyeW, [x, 0.04, 0.255], head, { ink: 0.5, seg: 16, scale: [1, 1.15, 0.6] }); const p = sphere(0.038, pup, [0, -0.005, 0.06], e, { ink: false, seg: 12 }); eyes.push({ e, p }); }
  const brows = []; for (const x of [-0.105, 0.105]) brows.push(box(0.11, 0.025, 0.02, toon(o.hair || '#3a2a22'), [x, 0.15, 0.27], head, { ink: false, r: 0.01 }));
  const mouthM = flat('#5a1f24'); const mouth = mesh(new THREE.TorusGeometry(0.07, 0.02, 8, 20, Math.PI), mouthM, [0, -0.11, 0.27], head, { ink: false, rot: [0, 0, Math.PI] });
  const mouthO = sphere(0.05, mouthM, [0, -0.11, 0.27], head, { ink: false, seg: 12, scale: [1, 1.2, 0.5] }); mouthO.visible = false;
  sphere(0.05, skin, [0, -0.02, 0.29], head, { ink: 0.5, seg: 12 }); // nose
  if (o.moustache) mesh(new THREE.TorusGeometry(0.07, 0.025, 8, 16, Math.PI), toon(o.moustache), [0, -0.06, 0.285], head, { ink: 0.6, rot: [0, 0, 0] });
  // hair / hat
  if (o.hat === 'top') { cyl(0.2, 0.2, 0.34, toon('#1f1a1d'), [0, 0.42, 0], head); cyl(0.32, 0.32, 0.03, toon('#1f1a1d'), [0, 0.26, 0], head); cyl(0.205, 0.205, 0.06, toon('#b23a3a'), [0, 0.3, 0], head, { ink: false }); }
  else if (o.hat === 'cap') { sphere(0.31, toon(o.hatColor || '#2f5f9e'), [0, 0.06, -0.01], head, { scale: [1, 0.8, 1] }).geometry; box(0.3, 0.03, 0.2, toon(o.hatColor || '#2f5f9e'), [0, 0.13, 0.27], head, { r: 0.01 }); }
  else if (o.hat === 'goggles') { sphere(0.31, toon('#6b4a32'), [0, 0.07, -0.01], head, { scale: [1, 0.75, 1] }); for (const x of [-0.11, 0.11]) cyl(0.07, 0.07, 0.05, toon('#c9a54a'), [x, 0.17, 0.24], head, { rot: [Math.PI / 2 - 0.3, 0, 0] }); }
  else { sphere(0.31, hairM, [0, 0.07, -0.03], head, { scale: [1, 0.85, 1] }); }
  // arms
  const arms = []; for (const sd of [-1, 1]) { const sh = new THREE.Group(); sh.position.set(sd * 0.27, 0.58, 0); hip.add(sh); capsule(0.075, 0.26, shirt, [0, -0.17, 0], sh); const el = new THREE.Group(); el.position.y = -0.34; sh.add(el); capsule(0.07, 0.22, shirt, [0, -0.14, 0], el); sphere(0.08, skin, [0, -0.3, 0], el, { seg: 14 }); arms.push({ sh, el }); }
  // legs
  const legs = []; for (const sd of [-1, 1]) { const lg = new THREE.Group(); lg.position.set(sd * 0.11, 0, 0); hip.add(lg); capsule(0.09, 0.5, pants, [0, -0.34, 0], lg); box(0.15, 0.08, 0.26, shoe, [0, -0.72, 0.05], lg, { r: 0.04 }); legs.push(lg); }
  g.userData = { hip, torso, neck, head, eyes, brows, mouth, mouthO, arms, legs, o };
  g.pose = (p = {}) => poseP(g, p); g.pose({});
  return g;
}
const A = { hang: [[0.05, 0, 0.12], [0, 0, 0]], up: [[0, 0, 2.7], [0, 0, 0.2]], wave: [[0, 0, 2.5], [0, 0, 0.6]], point: [[-1.4, 0, 0.15], [0, 0, 0]], hip: [[0, 0, 0.6], [0, 0, -1.6]], cheer: [[0, 0, 2.9], [0, 0, 0.1]],
  wheel: [[-1.1, 0, 0.25], [-0.5, 0, -0.3]], phone: [[-0.5, 0, 0.35], [-1.6, 0, -0.5]], cross: [[-0.4, 0, -0.2], [-1.6, 0, 0.9]], shrug: [[0, 0, 0.8], [-1.2, 0, 0.6]], hold: [[-0.9, 0, 0.2], [-0.9, 0, -0.2]] };
function poseP(g, p) {
  const u = g.userData, t = p.t || 0;
  const bob = p.walk ? Math.abs(Math.sin(p.walk * Math.PI * 2)) * 0.04 : Math.sin(t * 2.2 + (u.o.seed || 0)) * 0.008;
  u.hip.position.y = 0.78 + bob + (p.jump || 0); u.hip.rotation.z = Math.sin(t * 1.7 + (u.o.seed || 0)) * 0.015;
  u.neck.rotation.set(p.nod || 0, p.look || 0, p.tilt || 0);
  for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1; const k = (i ? p.R : p.L) || 'hang'; const [s, e] = A[k] || A.hang; const a = u.arms[i];
    let sx = s[0], sz = s[2] * sd, ex = e[0], ez = e[2] * sd; if (k === 'wave' || k === 'cheer') ez += Math.sin(t * 9) * 0.35 * sd; if (p.walk) sx += Math.sin(p.walk * Math.PI * 2 + i * Math.PI) * 0.5;
    a.sh.rotation.set(sx, 0, sz); a.el.rotation.set(ex, 0, ez); }
  for (let i = 0; i < 2; i++) { u.legs[i].rotation.x = p.walk ? Math.sin(p.walk * Math.PI * 2 + i * Math.PI) * 0.55 : (p.sit ? -1.5 : 0); }
  if (p.sit) u.hip.position.y = 0.5 + (p.jump || 0);
  const ex = p.expr || 'smile'; u.mouth.visible = !['o', 'shock'].includes(ex); u.mouthO.visible = !u.mouth.visible;
  u.mouth.rotation.z = ex === 'frown' ? 0 : Math.PI; u.mouth.position.y = ex === 'frown' ? -0.15 : -0.11; u.mouth.scale.set(ex === 'grin' ? 1.35 : 1, ex === 'grin' ? 1.3 : 1, 1);
  u.mouthO.scale.set(ex === 'shock' ? 1.3 : 0.8, ex === 'shock' ? 1.7 : 1.1, 0.5);
  const blink = p.blink ? 0.12 : 1; u.eyes.forEach(({ e, p: pu }) => { e.scale.set(1, 1.15 * blink * (ex === 'shock' ? 1.25 : 1), 0.6); pu.position.x = (p.eyeX || 0) * 0.025; });
  const by = ex === 'shock' ? 0.19 : ex === 'angry' ? 0.13 : 0.15; u.brows.forEach((b, i) => { b.position.y = by; b.rotation.z = ex === 'angry' ? (i ? 0.35 : -0.35) : ex === 'worried' ? (i ? -0.3 : 0.3) : 0; });
}
export const blinkAt = (f, seed = 0) => ((f + seed * 37) % 97) < 4;

// ---------- props ----------
export function phone(o = {}) { // modern phone, screen texture redrawn by caller
  const g = new THREE.Group(); const Wp = o.w || 0.9, Hp = o.h || 1.9;
  box(Wp, Hp, 0.09, toon('#2a2c33'), [0, Hp / 2, 0], g, { r: 0.12 });
  const scr = canvasTex(540, 1140, o.draw || ((x, w, h) => { x.fillStyle = '#111'; x.fillRect(0, 0, w, h); }));
  const screen = mesh(new THREE.PlaneGeometry(Wp - 0.06, Hp - 0.06), flat('#ffffff', { map: scr }), [0, Hp / 2, 0.047], g, { ink: false, cast: false });
  const glass = new THREE.Group(); g.add(glass); // Redlens sheet: clear glossy layer + red multiply tint
  const tint = mesh(new THREE.PlaneGeometry(Wp - 0.04, Hp - 0.04), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.45, 0.38), blending: THREE.MultiplyBlending, transparent: true, premultipliedAlpha: true, depthWrite: false, toneMapped: false }), [0, Hp / 2, 0.052], glass, { ink: false, cast: false }); tint.renderOrder = 5;
  mesh(new THREE.PlaneGeometry(Wp - 0.04, Hp - 0.04), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.1, depthWrite: false }), [0, Hp / 2, 0.054], glass, { ink: false, cast: false });
  const shine = mesh(new THREE.PlaneGeometry(0.08, Hp * 1.1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, depthWrite: false }), [0, Hp / 2, 0.056], glass, { ink: false, cast: false, rot: [0, 0, -0.5] });
  glass.visible = false; g.userData = { scr, screen, glass, shine, H: Hp };
  g.setGlass = (k) => { glass.visible = k !== null && k !== undefined; if (glass.visible) glass.position.y = k * Hp * 1.15; }; // k: 1 = above, 0 = on
  return g;
}
const boxImg = new Image(); export const boxLoaded = new Promise((r) => { boxImg.onload = r; boxImg.onerror = r; }); boxImg.src = '../assets/box_front.jpg';
export function redlensBox(scale = 1) { // real packaging photo on the front face; red top band
  const t = new THREE.Texture(boxImg); t.colorSpace = THREE.SRGBColorSpace; boxLoaded.then(() => (t.needsUpdate = true));
  const g = new THREE.Group(); const w = 1.2 * scale, h = 0.548 * scale, d = 0.12 * scale; const blk = toon('#151515'), red = toon('#d8262b');
  const m = mesh(new THREE.BoxGeometry(w, h, d), [blk, blk, red, blk, new THREE.MeshBasicMaterial({ map: t }), blk], [0, h / 2, 0], g, { ink: 0.8 }); g.userData = { m }; return g;
}
export function tree(pos, parent = scene, s = 1, kind = 'round') { const g = group(pos, parent); g.scale.setScalar(s); cyl(0.12, 0.16, 1.4, toon('#7a5236'), [0, 0.7, 0], g, { seg: 10 });
  if (kind === 'poplar') mesh(new THREE.SphereGeometry(0.6, 14, 10), toon('#5e9a45'), [0, 2.6, 0], g, { scale: [0.8, 2.2, 0.8] }); else { sphere(0.9, toon('#6aa84f'), [0, 2.0, 0], g, { seg: 14 }); sphere(0.6, toon('#7dbb5c'), [0.5, 2.4, 0.2], g, { seg: 12 }); } return g; }
export function cloud(pos, s = 1) { const g = group(pos); g.scale.setScalar(s); const m = toon('#ffffff'); for (const [x, y, r] of [[0, 0, 1], [1.1, -0.2, 0.75], [-1.1, -0.25, 0.7], [0.5, 0.45, 0.65]]) sphere(r, m, [x, y, 0], g, { seg: 14, ink: false, cast: false }); return g; }
export function ground(color = '#9cc46a', size = 300) { const m = mesh(new THREE.PlaneGeometry(size, size), toon(color), [0, 0, 0], scene, { ink: false, cast: false, rot: [-Math.PI / 2, 0, 0] }); return m; }

// ---------- camera helpers ----------
export const ease = { io: (t) => t * t * (3 - 2 * t), out: (t) => 1 - (1 - t) * (1 - t), in: (t) => t * t, back: (t, s = 1.7) => { t -= 1; return t * t * ((s + 1) * t + s) + 1; } };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)); export const ramp = (f, a, b) => clamp((f - a) / (b - a)); export const lerp = (a, b, t) => a + (b - a) * t;
export const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export function shotCam(f, a, b, from, to, fov = 40, e = ease.io) { const t = e(ramp(f, a, b)); setCam(lerp3(from[0], to[0], t), lerp3(from[1], to[1], t), fov); }
export function setCam(pos, look, fov = 40, shake = 0, f = 0) { camera.position.set(pos[0] + Math.sin(f * 1.7) * shake, pos[1] + Math.cos(f * 2.3) * shake, pos[2]); camera.lookAt(...look); camera.fov = fov; camera.updateProjectionMatrix(); }

// ---------- frame driver ----------
export async function run(storyPath) {
  await document.fonts.load('80px "Archivo Black"'); await document.fonts.load('700 40px "DM Sans"');
  const S = await import(storyPath); const E = await import('./engine.js'); const st = await S.build(E); await boxLoaded;
  window.TOTAL = S.TOTAL;
  window.renderFrame = (f) => { st.frame(f); renderer.render(scene, camera); return true; };
  window.grab = () => canvas.toDataURL('image/jpeg', 0.92);
  window.ready = true;
}
