// Keyframes-ad look: dark cinematic studio, realistic glossy PBR objects, macro framing, bloom + vignette,
// generic white fact cards and a small cartoon presenter (our own design) in the bottom-right corner.
// A story module exports TOTAL and build(K) -> { frame(f) -> { presenter?, card? } }.
import * as THREE from '../node_modules/three/build/three.module.js';
export { THREE };
export const W = 1080, H = 1920;
const out = document.getElementById('c'); const ctx = out.getContext('2d');
const glc = document.createElement('canvas'); glc.width = W; glc.height = H;
export const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
export const scene = new THREE.Scene(); scene.background = new THREE.Color('#07080b'); scene.fog = new THREE.Fog('#07080b', 12, 40);
export const camera = new THREE.PerspectiveCamera(32, W / H, 0.01, 400);

// studio environment (softboxes) for reflections
{ const env = new THREE.Scene(); const em = (c, i) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide });
  const panel = (w, h, x, y, z, ry, rx, m) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); env.add(p); };
  panel(6, 3, 0, 6, 0, 0, Math.PI / 2, em('#ffffff', 2.2)); panel(3, 5, -6, 2, 1, Math.PI / 2, 0, em('#ffe2c4', 1.6)); panel(2, 6, 6, 2, -1, -Math.PI / 2, 0, em('#bcd4ff', 1.3)); panel(8, 2, 0, 1, -7, 0, 0, em('#20232c', 1));
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0.04).texture; }
export const key = new THREE.SpotLight('#fff1e0', 90, 40, 0.5, 0.6, 1.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; scene.add(key, key.target);
export const rim = new THREE.SpotLight('#9fc2ff', 60, 40, 0.6, 0.7, 1.6); scene.add(rim, rim.target);
export const hemi = new THREE.HemisphereLight('#2a3040', '#050506', 0.35); scene.add(hemi);
export function lightAt(t, k = 90, r = 60) { key.target.position.set(...t); key.position.set(t[0] + 2.5, t[1] + 5, t[2] + 4); key.intensity = k; rim.target.position.set(...t); rim.position.set(t[0] - 4, t[1] + 3, t[2] - 4); rim.intensity = r; key.target.updateMatrixWorld(); rim.target.updateMatrixWorld(); }

// materials + geometry helpers
export const phys = (color, rough = 0.4, metal = 0, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: metal, ...o });
export const glow = (map, i = 1.2) => new THREE.MeshBasicMaterial({ map, color: new THREE.Color(i, i, i), toneMapped: false });
export function mesh(geo, mat, pos = [0, 0, 0], parent = scene, o = {}) { const m = new THREE.Mesh(geo, mat); m.position.set(...pos); if (o.rot) m.rotation.set(...o.rot); if (o.scale) (Array.isArray(o.scale) ? m.scale.set(...o.scale) : m.scale.setScalar(o.scale)); m.castShadow = o.cast !== false; m.receiveShadow = true; parent.add(m); return m; }
export const group = (pos = [0, 0, 0], parent = scene) => { const g = new THREE.Group(); g.position.set(...pos); parent.add(g); return g; };
export function rbox(w, h, d, r, seg = 5) { r = Math.max(0.0005, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4)); const s = new THREE.Shape(); s.moveTo(-w / 2, -h / 2 + r); s.lineTo(-w / 2, h / 2 - r); s.quadraticCurveTo(-w / 2, h / 2, -w / 2 + r, h / 2); s.lineTo(w / 2 - r, h / 2); s.quadraticCurveTo(w / 2, h / 2, w / 2, h / 2 - r); s.lineTo(w / 2, -h / 2 + r); s.quadraticCurveTo(w / 2, -h / 2, w / 2 - r, -h / 2); s.lineTo(-w / 2 + r, -h / 2); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2, -h / 2 + r);
  const bv = Math.min(r * 0.6, d * 0.3); const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(1e-4, d - 2 * bv), bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: seg, curveSegments: seg }); g.translate(0, 0, -(d - 2 * bv) / 2); g.computeVertexNormals(); return g; }
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { c, g }; return t; }
export function redraw(t, draw) { const { c, g } = t.userData; g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height); t.needsUpdate = true; }
export const rng = (seed = 1) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export function instanced(geo, mat, n, place, parent = scene) { const im = new THREE.InstancedMesh(geo, mat, n); im.castShadow = true; im.receiveShadow = true; const d = new THREE.Object3D(); for (let i = 0; i < n; i++) { place(d, i); d.updateMatrix(); im.setMatrixAt(i, d.matrix); } parent.add(im); return im; }

// modern phone with a redrawable screen and the Redlens sheet (clear layer + red multiply tint)
export function phone(o = {}) { const g = new THREE.Group(); const Wp = o.w || 1.0, Hp = o.h || 2.1;
  mesh(rbox(Wp, Hp, 0.11, 0.16, 8), phys('#6a6e78', 0.25, 0.9), [0, 0, 0], g); mesh(rbox(Wp - 0.04, Hp - 0.04, 0.02, 0.15, 8), phys('#000', 0.05, 0, { clearcoat: 1 }), [0, 0, 0.05], g);
  const scr = canvasTex(600, 1300, o.draw || ((x, w, h) => { x.fillStyle = '#111'; x.fillRect(0, 0, w, h); }));
  mesh(new THREE.PlaneGeometry(Wp - 0.1, Hp - 0.15), glow(scr, 1.25), [0, 0, 0.062], g, { cast: false });
  const glass = new THREE.Group(); g.add(glass);
  mesh(rbox(Wp - 0.03, Hp - 0.03, 0.012, 0.15, 8), phys('#ffffff', 0.02, 0, { transparent: true, opacity: 0.1, clearcoat: 1, depthWrite: false }), [0, 0, 0.075], glass, { cast: false });
  const tint = mesh(new THREE.PlaneGeometry(Wp - 0.08, Hp - 0.13), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.44, 0.34), blending: THREE.MultiplyBlending, transparent: true, premultipliedAlpha: true, depthWrite: false, toneMapped: false }), [0, 0, 0.07], glass, { cast: false }); tint.renderOrder = 5;
  glass.visible = false; g.userData = { scr, glass, H: Hp };
  g.setGlass = (k) => { glass.visible = k !== null && k !== undefined; if (glass.visible) { glass.position.set(0, k * Hp * 1.2, k * 0.4); glass.rotation.x = -k * 0.4; } };
  return g; }
const boxImg = new Image(); const boxLoaded = new Promise((r) => { boxImg.onload = r; boxImg.onerror = r; }); boxImg.src = '../assets/box_front.jpg';
export function redlensBox(scale = 1) { const t = new THREE.Texture(boxImg); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; boxLoaded.then(() => (t.needsUpdate = true));
  const g = new THREE.Group(); const w = 1.2 * scale, h = 0.548 * scale, d = 0.11 * scale; const blk = phys('#111', 0.45, 0, { clearcoat: 0.5 }), red = phys('#c8202e', 0.45, 0, { clearcoat: 0.5 });
  mesh(new THREE.BoxGeometry(w, h, d), [blk, blk, red, blk, new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, envMapIntensity: 0.35 }), blk], [0, h / 2, 0], g); return g; }
export function floorAndPedestal(y = 0) { const fl = mesh(new THREE.CircleGeometry(40, 64), phys('#0b0c10', 0.32), [0, y, 0], scene, { rot: [-Math.PI / 2, 0, 0], cast: false });
  const ped = mesh(new THREE.CylinderGeometry(1.1, 1.15, 0.18, 64), phys('#14161c', 0.5, 0.5), [0, y + 0.09, 0]); return { fl, ped }; }

// camera
export const ease = { io: (t) => t * t * (3 - 2 * t), out: (t) => 1 - (1 - t) * (1 - t), in: (t) => t * t, back: (t, s = 1.7) => { t -= 1; return t * t * ((s + 1) * t + s) + 1; } };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)); export const ramp = (f, a, b) => clamp((f - a) / (b - a)); export const lerp = (a, b, t) => a + (b - a) * t;
export const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export function setCam(pos, look, fov = 32) { camera.position.set(...pos); camera.lookAt(...look); camera.fov = fov; camera.updateProjectionMatrix(); }
export function shotCam(f, a, b, from, to, fov = 32, e = ease.io) { const t = e(ramp(f, a, b)); setCam(lerp3(from[0], to[0], t), lerp3(from[1], to[1], t), typeof fov === 'number' ? fov : lerp(fov[0], fov[1], t)); }

// ---------- 2D overlays: fact card + presenter ----------
function card(c) { // { t: 0..1 appear, big, small, y }
  const s = Math.min(1, ease.back(clamp(c.t))); if (s <= 0.001) return; const w = 760, h = 300, x = W / 2, y = (c.y || 0.62) * H;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 34); ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#8a8f98'; ctx.font = '600 30px "DM Sans"'; ctx.textAlign = 'left'; ctx.fillText(c.tag || 'FACT', -w / 2 + 44, -h / 2 + 62);
  ctx.fillStyle = '#111318'; ctx.font = '120px "Archivo Black"'; ctx.fillText(c.big, -w / 2 + 40, 40);
  ctx.fillStyle = '#4a4f58'; ctx.font = '500 34px "DM Sans"'; ctx.fillText(c.small || '', -w / 2 + 44, h / 2 - 40); ctx.restore(); }
function presenter(p) { // our own cartoon guy: round glasses, curly hair, orange hoodie. p: { t: 0..1 in, pose: 'point'|'wow'|'wave'|'think', f }
  const k = clamp(p.t); if (k <= 0) return; const sl = ease.back(k); const s = 1.0, bx = W - 210, by = H + 40 - sl * 330; const f = p.f || 0;
  ctx.save(); ctx.translate(bx, by); ctx.scale(s, s); const ink = '#1b1416'; ctx.lineWidth = 7; ctx.strokeStyle = ink; ctx.lineJoin = 'round';
  // body (hoodie)
  ctx.fillStyle = '#f08a2c'; ctx.beginPath(); ctx.moveTo(-150, 360); ctx.quadraticCurveTo(-140, 150, 0, 140); ctx.quadraticCurveTo(140, 150, 150, 360); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d9731c'; ctx.beginPath(); ctx.moveTo(-60, 150); ctx.quadraticCurveTo(0, 210, 60, 150); ctx.stroke();
  // arms by pose
  const arm = (x0, y0, x1, y1, x2, y2) => { ctx.strokeStyle = ink; ctx.lineWidth = 46; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x1, y1, x2, y2); ctx.stroke(); ctx.strokeStyle = '#f08a2c'; ctx.lineWidth = 32; ctx.stroke();
    ctx.fillStyle = '#f2c29b'; ctx.lineWidth = 7; ctx.strokeStyle = ink; ctx.beginPath(); ctx.arc(x2, y2, 26, 0, 7); ctx.fill(); ctx.stroke(); };
  const wig = Math.sin(f * 0.5) * 10;
  if (p.pose === 'point') { arm(-110, 220, -190, 140, -220, 10 + wig); ctx.fillStyle = '#f2c29b'; ctx.beginPath(); ctx.roundRect(-232, -46 + wig, 22, 50, 10); ctx.fill(); ctx.stroke(); }
  else if (p.pose === 'wow') { arm(-110, 220, -200, 120, -170, -10 + wig); arm(110, 220, 200, 120, 170, -10 - wig); }
  else if (p.pose === 'wave') { arm(110, 220, 210, 120, 190 + wig, -20); }
  else { arm(-90, 230, -60, 160, -30, 120); }
  // head
  ctx.fillStyle = '#f2c29b'; ctx.beginPath(); ctx.ellipse(0, 40, 105, 115, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3a2418'; for (let i = 0; i < 9; i++) { const a = Math.PI * (1.05 + i * 0.1); ctx.beginPath(); ctx.arc(Math.cos(a) * 92, -40 + Math.sin(a) * 70, 34, 0, 7); ctx.fill(); }
  // glasses + eyes
  const blink = (f % 90) < 4 ? 0.15 : 1;
  for (const sx of [-1, 1]) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(sx * 42, 40, 30, 30 * blink, 0, 0, 7); ctx.fill(); ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(sx * 42 + (p.pose === 'point' ? -8 : 0), 42, 12 * blink, 0, 7); ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = '#2b2b33'; ctx.beginPath(); ctx.arc(sx * 42, 40, 40, 0, 7); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-4, 38); ctx.lineTo(4, 38); ctx.stroke();
  // mouth
  ctx.lineWidth = 7; ctx.strokeStyle = ink; ctx.fillStyle = '#7a2230';
  if (p.pose === 'wow') { ctx.beginPath(); ctx.ellipse(0, 110, 22, 30, 0, 0, 7); ctx.fill(); ctx.stroke(); } else { ctx.beginPath(); ctx.arc(0, 92, 34, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
  ctx.restore(); }

// ---------- driver ----------
const small = document.createElement('canvas'); small.width = W / 4; small.height = H / 4; const sctx = small.getContext('2d');
const blur = document.createElement('canvas'); blur.width = W; blur.height = H; const bctx = blur.getContext('2d');
function stepTitle(st) { // { t: 0..1 pop, label, n, of }: a level-up step title with a counter pill, below the captions
  const k = clamp(st.t); if (k <= 0) return; const s = 0.7 + 0.3 * Math.min(1, ease.back(k)); ctx.save(); ctx.globalAlpha = Math.min(1, k * 3); ctx.translate(W / 2, st.y || 560); ctx.scale(s, s);
  ctx.font = '84px "Archivo Black"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = 14; ctx.strokeStyle = 'rgba(7,8,11,.85)'; ctx.strokeText(st.label, 0, 0); ctx.fillStyle = '#ffffff'; ctx.fillText(st.label, 0, 0);
  if (st.n) { const txt = `${st.n} / ${st.of}`; ctx.font = '700 38px "DM Sans"'; const w = ctx.measureText(txt).width + 44; ctx.fillStyle = '#2f80ff'; ctx.beginPath(); ctx.roundRect(-w / 2, 58, w, 56, 28); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(txt, 0, 88); }
  ctx.restore(); }
const GRAIN = [0, 1, 2, 3].map((i) => { const c = document.createElement('canvas'); c.width = 540; c.height = 960; const g = c.getContext('2d'); const im = g.createImageData(540, 960); let x = 1234567 + i * 7777;
  for (let p = 0; p < im.data.length; p += 4) { x = (x * 1103515245 + 12345) & 0x7fffffff; const v = 128 + ((x >> 8) % 120) - 60; im.data[p] = im.data[p + 1] = im.data[p + 2] = v; im.data[p + 3] = 255; } g.putImageData(im, 0, 0); return c; });
const caC = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; });
function chroma(k) { // split RGB: red pushed out, blue pulled in, from the frame center
  const snap = caC[0].getContext('2d'); snap.globalCompositeOperation = 'source-over'; snap.drawImage(ctx.canvas, 0, 0);
  const chan = (i, col) => { const g = caC[i].getContext('2d'); g.globalCompositeOperation = 'source-over'; g.drawImage(caC[0], 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, W, H); return caC[i]; };
  const r = chan(1, '#ff0000'); const d = 0.012 * k;
  ctx.globalCompositeOperation = 'source-over'; const gg = chan(2, '#00ff00'); ctx.drawImage(gg, 0, 0);
  ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(r, -W * d / 2, -H * d / 2, W * (1 + d), H * (1 + d));
  const b = caC[2].getContext('2d'); b.globalCompositeOperation = 'source-over'; b.drawImage(caC[0], 0, 0); b.globalCompositeOperation = 'multiply'; b.fillStyle = '#0000ff'; b.fillRect(0, 0, W, H);
  ctx.drawImage(caC[2], W * d / 2, H * d / 2, W * (1 - d), H * (1 - d)); ctx.globalCompositeOperation = 'source-over'; }
function lensFlare(fl) { // { x, y in 0..1 screen, k strength }: sun glow, streak, ghosts toward the center
  const x = fl.x * W, y = fl.y * H, k = clamp(fl.k); ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const glowG = ctx.createRadialGradient(x, y, 0, x, y, 420); glowG.addColorStop(0, `rgba(255,236,200,${0.55 * k})`); glowG.addColorStop(0.25, `rgba(255,170,90,${0.22 * k})`); glowG.addColorStop(1, 'rgba(255,120,60,0)'); ctx.fillStyle = glowG; ctx.fillRect(x - 420, y - 420, 840, 840);
  const st = ctx.createLinearGradient(0, y, W, y); st.addColorStop(0, 'rgba(255,190,140,0)'); st.addColorStop(Math.min(0.99, Math.max(0.01, fl.x)), `rgba(255,220,180,${0.35 * k})`); st.addColorStop(1, 'rgba(255,190,140,0)'); ctx.fillStyle = st; ctx.fillRect(0, y - 3, W, 6);
  const cx = W / 2, cy = H / 2; [[0.5, 60, '120,180,255', 0.18], [0.85, 110, '255,140,200', 0.12], [1.25, 40, '150,255,200', 0.2], [1.6, 150, '255,200,120', 0.08]].forEach(([t, r, c, a]) => { const gx = x + (cx - x) * t * 1.2, gy = y + (cy - y) * t * 1.2;
    const gr = ctx.createRadialGradient(gx, gy, r * 0.6, gx, gy, r); gr.addColorStop(0, `rgba(${c},${a * k})`); gr.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(gx, gy, r, 0, 6.29); ctx.fill(); });
  ctx.restore(); }
export async function run(storyPath) {
  await document.fonts.load('80px "Archivo Black"'); await document.fonts.load('600 40px "DM Sans"');
  const S = await import(storyPath); const K = await import('./studio.js'); const st = await S.build(K); await boxLoaded;
  window.TOTAL = S.TOTAL;
  window.renderFrame = (f) => {
    const o = st.frame(f) || {}; renderer.render(scene, camera); const fx = { bloom: 1, vignette: 1, dof: 0, grade: 0, ...(o.fx || {}) };
    ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none'; ctx.drawImage(glc, 0, 0);
    sctx.clearRect(0, 0, small.width, small.height); sctx.drawImage(glc, 0, 0, small.width, small.height);
    if (fx.dof > 0) { // depth of field: blurred frame everywhere except an elliptical focus zone
      const fy = (fx.focusY || 0.5) * H, fr = (fx.focusR || 0.22) * H;
      bctx.globalCompositeOperation = 'source-over'; bctx.clearRect(0, 0, W, H); bctx.filter = `blur(${(3 * fx.dof).toFixed(2)}px)`; bctx.drawImage(small, 0, 0, W / 4, H / 4, 0, 0, W, H); bctx.filter = 'none';
      bctx.globalCompositeOperation = 'destination-out'; const m = bctx.createRadialGradient(W / 2, fy, fr * 0.55, W / 2, fy, fr * 1.25); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)');
      bctx.fillStyle = m; bctx.fillRect(0, 0, W, H); bctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, fx.dof); ctx.drawImage(blur, 0, 0); ctx.globalAlpha = 1; }
    if (fx.bloom > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, fx.bloom); ctx.filter = 'blur(14px) brightness(0.5) contrast(1.7)'; ctx.drawImage(small, 0, 0, W, H); ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    if (fx.grade > 0) { ctx.globalAlpha = 0.5 * fx.grade; ctx.globalCompositeOperation = 'soft-light'; const gg = ctx.createLinearGradient(0, 0, 0, H); gg.addColorStop(0, '#1f4a7a'); gg.addColorStop(0.55, '#c8782f'); gg.addColorStop(1, '#2a1a3a'); ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    if (fx.vignette > 0) { const vg = ctx.createRadialGradient(W / 2, H * 0.55, H * 0.25, W / 2, H * 0.55, H * 0.8); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${0.6 * fx.vignette})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H); }
    const tg = ctx.createLinearGradient(0, 0, 0, 600); tg.addColorStop(0, 'rgba(7,8,11,.88)'); tg.addColorStop(1, 'rgba(7,8,11,0)'); ctx.fillStyle = tg; ctx.fillRect(0, 0, W, 600);
    if (fx.flare && fx.flare.k > 0) lensFlare(fx.flare);
    if (fx.ca > 0) chroma(fx.ca);
    if (fx.grain > 0) { ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = Math.min(1, fx.grain) * 0.55; ctx.drawImage(GRAIN[f % GRAIN.length], 0, 0, W, H); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    if (o.step) stepTitle(o.step);
    if (o.card) card(o.card); if (o.presenter) presenter({ ...o.presenter, f });
    return true; };
  window.grab = () => out.toDataURL('image/jpeg', 0.92);
  window.ready = true;
}
