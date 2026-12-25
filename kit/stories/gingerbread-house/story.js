// engine: studio  —  "What if you asked AI for a gingerbread house?" Twenty rendering keywords, one at a time, on a candy house;
// ends on the after-dinner scroll with the Redlens box. No phone opener, no presenter.
import { THREE, scene, camera, key, rim, hemi, phys, mesh, group, rbox, canvasTex, instanced, rng, phone, redlensBox, setCam, ease, ramp, lerp, lerp3, clamp } from '../../web/studio.js';

const WORDS = await (await fetch(new URL('./words.json', import.meta.url))).json();
const low = WORDS.map((w) => w.w.toLowerCase().replace(/[^a-z0-9'-]/g, ''));
const at = (w, after = 0, off = -2) => { const i = low.indexOf(w, after); if (i < 0) throw new Error('word ' + w); return Math.max(0, Math.round(WORDS[i].s * 30) + off); };
const iB = low.indexOf('bevel');
const STEPS = [['bevel', 'Bevel + Subdivision'], ['pbr', 'PBR Materials'], ['procedural', 'Procedural Textures'], ['normal', 'Normal Maps'], ['roughness', 'Roughness Maps'], ['instancing', 'Instancing'], ['clearcoat', 'Clearcoat'],
  ['reflections', 'Reflections'], ['emissive', 'Emissive Lighting'], ['soft', 'Soft Shadows'], ['ambient', 'Ambient Occlusion'], ['subsurface', 'Subsurface Scattering'], ['volumetric', 'Volumetric Light'], ['particles', 'Particles'], ['caustics', 'Caustics'],
  ['depth', 'Depth of Field'], ['bloom', 'Bloom'], ['lens', 'Lens Flare'], ['film', 'Film Grain'], ['color', 'Color Grading']];
export const B = {}; STEPS.forEach(([w]) => (B[w] = at(w, iB)));
Object.assign(B, { now: at('now'), same: at('same'), gift: at('and', low.indexOf('same')), red: at('redlens', 0, 0), temp: at('screen', low.indexOf('redlens')) });
B.end = Math.round(WORDS[WORDS.length - 1].e * 30) + 45; export const TOTAL = B.end;

// ---------- procedural texture painters (seeded, painted once) ----------
const noiseFill = (g, w, h, n, a, seed, col = '0,0,0', size = 2) => { const r = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${col},${r() * a})`; const s = size * (0.5 + r()); g.fillRect(r() * w, r() * h, s, s); } };
function woodPaint(g, w, h, gray) { const r = rng(5); g.fillStyle = gray ? '#808080' : '#6b4429'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const y0 = r() * h, amp = 4 + r() * 18, fr = 0.002 + r() * 0.006, ph = r() * 6, lw = 0.6 + r() * 2.6, dark = r() < 0.6;
    g.strokeStyle = gray ? (dark ? `rgba(0,0,0,${0.15 + r() * 0.3})` : `rgba(255,255,255,${0.1 + r() * 0.2})`) : (dark ? `rgba(40,20,8,${0.15 + r() * 0.35})` : `rgba(200,140,90,${0.08 + r() * 0.18})`); g.lineWidth = lw; g.beginPath();
    for (let x = 0; x <= w; x += 8) { const y = y0 + Math.sin(x * fr + ph) * amp + Math.sin(x * fr * 3.1 + ph * 2) * amp * 0.3; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  for (let k = 0; k < 3; k++) { const cx = r() * w, cy = r() * h; for (let j = 0; j < 14; j++) { g.strokeStyle = gray ? 'rgba(0,0,0,.25)' : 'rgba(35,18,6,.35)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(cx, cy, 6 + j * 5, 3 + j * 2.2, 0, 0, 6.29); g.stroke(); } }
  noiseFill(g, w, h, 9000, gray ? 0.12 : 0.1, 6, gray ? '0,0,0' : '30,15,5', 1.4); }
function roughPaint(g, w, h, base = 150) { g.fillStyle = `rgb(${base},${base},${base})`; g.fillRect(0, 0, w, h); const r = rng(77);
  for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h, s = 20 + r() * 70; const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, `rgba(255,255,255,${0.15 + r() * 0.2})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2); }
  for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(255,255,255,${0.08 + r() * 0.2})`; g.lineWidth = 0.6 + r(); g.beginPath(); const x = r() * w, y = r() * h, a = r() * 6.28, l = 20 + r() * 120; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }
const plaster = (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#3b3f4a'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 30000, gray ? 0.35 : 0.12, 8, gray ? '255,255,255' : '255,255,255', 2.2); noiseFill(g, w, h, 30000, gray ? 0.35 : 0.15, 9, '0,0,0', 2.5); };
const felt = (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#2c2f36'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 40000, 0.2, 10, '255,255,255', 1.2); noiseFill(g, w, h, 40000, 0.25, 11, '0,0,0', 1.2);
  g.setLineDash([10, 8]); g.strokeStyle = gray ? '#fff' : '#9aa0aa'; g.lineWidth = 4; g.strokeRect(18, 18, w - 36, h - 36); g.setLineDash([]); };
const terracotta = (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#b8613f'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 20000, 0.3, 12, gray ? '255,255,255' : '240,180,140', 1.6); noiseFill(g, w, h, 12000, 0.35, 13, '60,20,10', 1.8);
  g.fillStyle = gray ? 'rgba(0,0,0,.3)' : 'rgba(90,40,20,.35)'; g.fillRect(0, 0, w, h * 0.12); };
const speckle = (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#e8e2d6'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 6000, 0.6, 14, '70,55,40', 2.4); };
const brushed = (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#b9bcc2'; g.fillRect(0, 0, w, h); const r = rng(15); for (let i = 0; i < 1600; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.12})`; g.lineWidth = 1; const y = r() * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (r() - 0.5) * 4); g.stroke(); } };
function crema(g, w, h) { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, '#c58a4e'); gr.addColorStop(0.7, '#8a5328'); gr.addColorStop(1, '#4a2a12'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(245,215,170,.75)'; g.lineWidth = 7; g.beginPath(); for (let t = 0; t < 40; t += 0.1) { const rr = 10 + t * 5.2; g.lineTo(w / 2 + Math.cos(t) * rr * 0.9, h / 2 + Math.sin(t) * rr); } g.stroke(); noiseFill(g, w, h, 3000, 0.25, 16, '255,230,190', 1.5); }
function leafPaint(g, w, h) { g.clearRect(0, 0, w, h); g.save(); g.beginPath(); g.moveTo(w / 2, 4); g.bezierCurveTo(w * 0.98, h * 0.25, w * 0.95, h * 0.75, w / 2, h - 4); g.bezierCurveTo(w * 0.05, h * 0.75, w * 0.02, h * 0.25, w / 2, 4); g.clip();
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#5fae4e'); gr.addColorStop(1, '#2c6b34'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(210,240,170,.75)'; g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, 6); g.lineTo(w / 2, h - 6); g.stroke(); g.lineWidth = 1.6;
  for (let i = 1; i < 9; i++) { const y = h * i / 9.5; g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w * 0.75, y - 10, w * 0.92, y - 26); g.moveTo(w / 2, y); g.quadraticCurveTo(w * 0.25, y - 10, w * 0.08, y - 26); g.stroke(); } noiseFill(g, w, h, 2500, 0.15, 17, '0,30,0', 1.5); g.restore(); }
function skyPaint(g, w, h) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#22356e'); gr.addColorStop(0.45, '#e2677d'); gr.addColorStop(0.68, '#ffb45c'); gr.addColorStop(0.8, '#ffe4a6'); gr.addColorStop(1, '#f6a070'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff3d4'; g.beginPath(); g.arc(w * 0.38, h * 0.7, 30, 0, 6.29); g.fill(); g.fillStyle = 'rgba(40,30,60,.9)'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 16) g.lineTo(x, h * 0.84 - Math.abs(Math.sin(x * 0.03)) * 30 - Math.sin(x * 0.011) * 25); g.lineTo(w, h); g.fill(); }
function causticPaint(g, w, h) { g.clearRect(0, 0, w, h); const r = rng(19); const pts = []; for (let i = 0; i < 260; i++) pts.push([r() * w, r() * h]);
  g.lineWidth = 3; for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]); if (d < 48) { g.strokeStyle = `rgba(255,236,200,${1 - d / 48})`; g.beginPath(); g.moveTo(...pts[i]); g.quadraticCurveTo(pts[i][0] + 12, pts[j][1] - 8, ...pts[j]); g.stroke(); } }
  g.globalCompositeOperation = 'destination-in'; const m = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
function shaftPaint(g, w, h) { g.clearRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const x = w * (0.08 + i * 0.1); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,200,140,.9)'); gr.addColorStop(1, 'rgba(255,170,110,0)'); g.fillStyle = gr; g.fillRect(x, 0, w * 0.055, h); }
  g.globalCompositeOperation = 'destination-in'; const m = g.createLinearGradient(0, 0, w, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(0.2, 'rgba(0,0,0,1)'); m.addColorStop(0.8, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
const blob = (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(0,0,0,.85)'); gr.addColorStop(0.6, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); };
function feed(g, w, h) { g.fillStyle = '#0f1218'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '700 54px "DM Sans"'; g.textAlign = 'center'; g.fillText('6:41', w / 2, 82);
  const R = rng(3); for (let i = 0; i < 5; i++) { const y = 140 + i * 230; const gr = g.createLinearGradient(30, y, w - 30, y + 200); gr.addColorStop(0, ['#ff8a5c', '#5cc8ff', '#b78cff', '#ffd25c', '#5cffb0'][i]); gr.addColorStop(1, ['#ff4f7a', '#3a6bff', '#ff6fd8', '#ff8a3a', '#2fb7ff'][i]);
    g.fillStyle = gr; g.beginPath(); g.roundRect(30, y, w - 60, 200, 26); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(60, y + 150, 160 + R() * 180, 16); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(60, y + 120, 90 + R() * 120, 12); } }

// ---------- surfaces: each has clay -> flat PBR -> +texture -> +normal -> +roughness variants ----------
const clay = phys('#9c9ea3', 0.85, 0, { envMapIntensity: 0, side: THREE.DoubleSide });
const surfaces = [], swaps = [];
function surface(meshes, col, rough, metal, paint, opts = {}) { // paint(g,w,h,gray) gives color + (gray) normal source
  const S = opts.size || 1024, rep = opts.rep || [1, 1];
  const cm = paint ? canvasTex(S, S, (g, w, h) => paint(g, w, h, false)) : null, bm = paint ? canvasTex(S, S, (g, w, h) => paint(g, w, h, true)) : null, rm = canvasTex(512, 512, (g, w, h) => roughPaint(g, w, h, Math.round(rough * 255)));
  [cm, bm, rm].forEach((t) => { if (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } }); if (bm) bm.colorSpace = THREE.NoColorSpace; rm.colorSpace = THREE.NoColorSpace;
  const base = { side: opts.side || THREE.FrontSide, clearcoat: opts.cc || 0, clearcoatRoughness: 0.25, transparent: !!opts.alpha, alphaTest: opts.alpha ? 0.5 : 0, alphaMap: opts.alphaMap || null };
  const v = [clay, phys(col, rough, metal, { ...base })];
  v.push(cm ? phys('#ffffff', rough, metal, { ...base, map: cm }) : v[1]);
  v.push(cm ? phys('#ffffff', rough, metal, { ...base, map: cm, bumpMap: bm, bumpScale: opts.bump || 3 }) : v[2]);
  v.push(phys(cm ? '#ffffff' : col, 1, metal, { ...base, map: cm, bumpMap: bm, bumpScale: opts.bump || 3, roughnessMap: rm }));
  if (opts.alphaMap) { const cl = clay.clone(); cl.alphaMap = opts.alphaMap; cl.alphaTest = 0.5; cl.transparent = true; v[0] = cl; }
  v.forEach((m) => { if (m !== clay) m.envMapIntensity = 0; }); const s = { meshes: [].concat(meshes), v, tier: -1, cc: opts.cc || 0 }; surfaces.push(s); return s; }
function pair(sharp, smooth, pos, parent, o = {}) { const a = mesh(sharp, clay, pos, parent, o), b = mesh(smooth, clay, pos, parent, o); b.visible = false; swaps.push([a, b]); return [a, b]; }

// ---------- candy painters ----------
function ginger(g, w, h, gray) { g.fillStyle = gray ? '#808080' : '#a8642e'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 26000, gray ? 0.5 : 0.35, 71, gray ? '0,0,0' : '70,32,10', 2.2); noiseFill(g, w, h, 14000, gray ? 0.45 : 0.3, 72, gray ? '255,255,255' : '220,150,90', 1.8);
  const r = rng(73); for (let i = 0; i < 260; i++) { g.fillStyle = gray ? 'rgba(0,0,0,.55)' : 'rgba(50,22,6,.5)'; g.beginPath(); g.arc(r() * w, r() * h, 1.5 + r() * 3, 0, 6.29); g.fill(); }
  const e = g.createLinearGradient(0, 0, 0, h); e.addColorStop(0, gray ? 'rgba(0,0,0,.25)' : 'rgba(80,35,10,.35)'); e.addColorStop(0.1, 'rgba(0,0,0,0)'); e.addColorStop(0.9, 'rgba(0,0,0,0)'); e.addColorStop(1, gray ? 'rgba(0,0,0,.25)' : 'rgba(80,35,10,.35)'); g.fillStyle = e; g.fillRect(0, 0, w, h); }
const icing = (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#fbf8f2'; g.fillRect(0, 0, w, h); const r = rng(74); for (let i = 0; i < 400; i++) { g.strokeStyle = `rgba(${gray ? '255,255,255' : '255,255,255'},${0.2 + r() * 0.4})`; g.lineWidth = 3 + r() * 8; const x = r() * w, y = r() * h; g.beginPath(); g.arc(x, y, 10 + r() * 30, r() * 6, r() * 6 + 1.5); g.stroke(); }
  noiseFill(g, w, h, 8000, gray ? 0.3 : 0.06, 75, '0,0,0', 1.5); };
const stripes = (c1, c2) => (g, w, h, gray) => { g.fillStyle = gray ? '#d0d0d0' : c1; g.fillRect(0, 0, w, h); g.fillStyle = gray ? '#404040' : c2; for (let x = -h; x < w; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 20, 0); g.lineTo(x + 20 + h * 0.6, h); g.lineTo(x + h * 0.6, h); g.fill(); } noiseFill(g, w, h, 3000, 0.1, 76, '255,255,255', 1.2); };
function peppermint(g, w, h) { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let k = 0; k < 8; k++) { g.fillStyle = '#d4202f'; g.beginPath(); g.moveTo(w / 2, h / 2); for (let t = 0; t <= 1; t += 0.05) { const a = k * 0.785 + t * 0.6, rr = t * w / 2; g.lineTo(w / 2 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr); } for (let t = 1; t >= 0; t -= 0.05) { const a = k * 0.785 + 0.3 + t * 0.6, rr = t * w / 2; g.lineTo(w / 2 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr); } g.fill(); } }
const choco = (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#4a2616'; g.fillRect(0, 0, w, h); g.strokeStyle = gray ? 'rgba(0,0,0,.6)' : 'rgba(20,8,4,.8)'; g.lineWidth = 6; for (let x = w / 3; x < w; x += w / 3) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = h / 4; y < h; y += h / 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.strokeStyle = gray ? 'rgba(255,255,255,.4)' : 'rgba(140,80,50,.5)'; g.lineWidth = 3; for (let x = w / 3 + 4; x < w; x += w / 3) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } };
const tiles = (g, w, h, gray) => { g.fillStyle = gray ? '#303030' : '#14161b'; g.fillRect(0, 0, w, h); for (let y = 0, row = 0; y < h; y += 64, row++) for (let x = -(row % 2) * 64; x < w; x += 128) { g.fillStyle = gray ? '#c0c0c0' : '#2a2e37'; g.fillRect(x + 3, y + 3, 122, 58); } noiseFill(g, w, h, 8000, 0.15, 77, '255,255,255', 1.5); };

export function build() {
  const R = rng(101); const S = group([0, 0, 0]);
  // counter, tiled wall, wooden board
  surface(pair(new THREE.PlaneGeometry(8, 6), new THREE.PlaneGeometry(8, 6), [0, 0, 0.5], S, { rot: [-Math.PI / 2, 0, 0], cast: false }), '#2a2a30', 0.85, 0, (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#2a2a30'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 30000, 0.3, 78, '255,255,255', 1.6); }, { bump: 1, rep: [4, 3], cc: 0 });
  surface(pair(new THREE.PlaneGeometry(8, 6), new THREE.PlaneGeometry(8, 6), [0, 3, -1.4], S, { cast: false }), '#2a2e37', 0.5, 0, tiles, { bump: 4, rep: [6, 4], cc: 0.5 });
  surface(pair(new THREE.BoxGeometry(2.0, 1.3, 0.06), rbox(2.0, 1.3, 0.06, 0.04, 4), [0, 0.03, 0], S, { rot: [-Math.PI / 2, 0, 0] }), '#7a5030', 0.5, 0, woodPaint, { bump: 2.5, cc: 0.3 });
  const Y = 0.06; const H = group([0, Y, -0.15], S);
  // walls + gables (gingerbread)
  const wallMeshes = [...pair(new THREE.BoxGeometry(0.9, 0.55, 0.65), rbox(0.9, 0.55, 0.65, 0.025, 4), [0, 0.275, 0], H)];
  const gab = new THREE.Shape(); gab.moveTo(-0.45, 0); gab.lineTo(0.45, 0); gab.lineTo(0, 0.3); gab.lineTo(-0.45, 0);
  [0.305, -0.305].forEach((z) => wallMeshes.push(...pair(new THREE.ExtrudeGeometry(gab, { depth: 0.04, bevelEnabled: false }).translate(0, 0, -0.02), new THREE.ExtrudeGeometry(gab, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 3 }).translate(0, 0, -0.015), [0, 0.55, z], H)));
  const chim = pair(new THREE.BoxGeometry(0.12, 0.24, 0.12), rbox(0.12, 0.24, 0.12, 0.015, 3), [0.2, 0.8, -0.12], H); wallMeshes.push(...chim);
  surface(wallMeshes, '#a8642e', 0.75, 0, ginger, { size: 1024, bump: 5, rep: [1, 1] });
  // roof panels + icing snow on top + icing dots along the eaves
  const ang = Math.atan2(0.3, 0.45), sl = Math.hypot(0.45, 0.3) + 0.1; const roofMeshes = [], snowMeshes = [];
  [1, -1].forEach((s) => { roofMeshes.push(...pair(new THREE.BoxGeometry(sl, 0.04, 0.84), rbox(sl, 0.04, 0.84, 0.015, 3), [s * 0.225, 0.715, 0], H, { rot: [0, 0, -s * ang] }));
    snowMeshes.push(...pair(new THREE.BoxGeometry(sl - 0.04, 0.03, 0.8), rbox(sl - 0.04, 0.03, 0.8, 0.014, 3), [s * 0.236, 0.75, 0], H, { rot: [0, 0, -s * ang] })); });
  snowMeshes.push(...pair(new THREE.BoxGeometry(0.14, 0.03, 0.14), rbox(0.14, 0.03, 0.14, 0.012, 3), [0.2, 0.93, -0.12], H));
  surface(roofMeshes, '#a8642e', 0.75, 0, ginger, { size: 512, bump: 5 }); const snowS = surface(snowMeshes, '#fbf8f2', 0.55, 0, icing, { size: 512, bump: 3, cc: 0.3 });
  const dotsP = []; [1, -1].forEach((s) => { for (let z = -0.4; z <= 0.4; z += 0.04) dotsP.push([s * (0.45 + 0.035), 0.55 - 0.02, z]); }); for (let t = 0; t <= 1; t += 0.07) [0.33, -0.33].forEach((z) => { dotsP.push([-0.48 + t * 0.48, 0.55 + t * 0.32, z], [0.48 - t * 0.48, 0.55 + t * 0.32, z]); });
  const dotA = instanced(new THREE.IcosahedronGeometry(0.018, 0), clay, dotsP.length, (d, i) => d.position.set(...dotsP[i]), H), dotB = instanced(new THREE.SphereGeometry(0.018, 16, 10).scale(1, 0.8, 1), clay, dotsP.length, (d, i) => d.position.set(...dotsP[i]), H); dotB.visible = false; swaps.push([dotA, dotB]);
  const dotS = surface([dotA, dotB], '#fbf8f2', 0.5, 0, icing, { size: 128, bump: 1.5, cc: 0.4 });
  // gumdrops on the ridge (subsurface + clearcoat)
  const gdCols = ['#e8343f', '#2fbf5a', '#ffb72e', '#9b4dff', '#22a6f2', '#ff6fb1', '#e8343f', '#2fbf5a']; const gumdrops = [];
  gdCols.forEach((c, i) => { const z = -0.36 + i * 0.103; const [a, b] = pair(new THREE.ConeGeometry(0.04, 0.06, 6), new THREE.SphereGeometry(0.04, 24, 16, 0, 6.29, 0, 1.75).scale(1, 1.15, 1), [0, 0.935, z], H);
    const m = [clay, phys(c, 0.5, 0), phys(c, 0.45, 0, { bumpMap: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 4000, 1, 80 + i, '255,255,255', 1.4); }), bumpScale: 2 })];
    m.forEach((x) => { if (x !== clay) { x.envMapIntensity = 0; x.emissive = new THREE.Color(c); x.emissiveIntensity = 0; } }); gumdrops.push({ meshes: [a, b], m }); });
  // door (chocolate bar), knob, windows (candy panes) with icing frames
  const doorS = surface(pair(new THREE.BoxGeometry(0.16, 0.27, 0.015), rbox(0.16, 0.27, 0.015, 0.008, 2), [0, 0.135, 0.33], H), '#4a2616', 0.4, 0, choco, { size: 256, bump: 2, cc: 0.6 });
  const knob = mesh(new THREE.SphereGeometry(0.014, 16, 10), clay, [0.05, 0.13, 0.342], H);
  const paneCols = ['#ffb43a', '#ff6a3a', '#ffd25a', '#ffb43a']; const panes = [[-0.25, 0.32, 0.326, 0], [0.25, 0.32, 0.326, 0], [-0.452, 0.3, 0.12, 1.5708], [-0.452, 0.3, -0.15, 1.5708]];
  const paneM = paneCols.map((c) => phys('#555555', 0.15, 0, { emissive: new THREE.Color(c), emissiveIntensity: 0, transparent: true, opacity: 0.92 }));
  const frameMeshes = []; panes.forEach(([x, y, z, ry], i) => { mesh(new THREE.PlaneGeometry(0.14, 0.14), paneM[i], [x, y, z], H, { rot: [0, ry === 0 ? 0 : -ry, 0], cast: false });
    [[0, 0.075, 0.17, 0.02], [0, -0.075, 0.17, 0.02], [-0.075, 0, 0.02, 0.17], [0.075, 0, 0.02, 0.17], [0, 0, 0.012, 0.15], [0, 0, 0.15, 0.012]].forEach(([dx, dy, w, h]) => {
      const off = ry === 0 ? [x + dx, y + dy, z + 0.006] : [x - 0.006, y + dy, z + dx]; frameMeshes.push(...pair(new THREE.BoxGeometry(w, h, 0.014), rbox(w, h, 0.014, 0.006, 2), off, H, { rot: [0, ry === 0 ? 0 : -ry, 0] })); }); });
  const frameS = surface(frameMeshes, '#fbf8f2', 0.5, 0, icing, { size: 128, bump: 1.5, cc: 0.4 });
  // candy canes by the door
  const caneCurve = (s) => new THREE.CatmullRomCurve3([[0, 0, 0], [0, 0.22, 0], [0, 0.28, 0], [s * 0.03, 0.31, 0], [s * 0.06, 0.29, 0], [s * 0.065, 0.26, 0]].map((p) => new THREE.Vector3(...p)));
  const caneMeshes = []; [-1, 1].forEach((s) => caneMeshes.push(...pair(new THREE.TubeGeometry(caneCurve(-s), 20, 0.014, 4), new THREE.TubeGeometry(caneCurve(-s), 80, 0.014, 16), [s * 0.14, 0, 0.36], H)));
  const caneS = surface(caneMeshes, '#ffffff', 0.25, 0, stripes('#ffffff', '#d4202f'), { size: 256, bump: 0.5, cc: 1, rep: [1, 6] });
  // peppermints on the walls, gingerbread cookies leaning on the front, mini icing trees, wafer path
  const pepT = canvasTex(256, 256, peppermint); const pepM = [clay, phys('#ffffff', 0.25, 0, { map: pepT })]; const peps = [[-0.36, 0.12, 0.33], [0.36, 0.12, 0.33], [-0.36, 0.46, 0.33], [0.36, 0.46, 0.33]].map((p) => mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 32), clay, p, H, { rot: [Math.PI / 2, 0, 0] }));
  const man = new THREE.Shape(); man.absarc(0, 0.13, 0.035, 0, 6.29); const body = new THREE.Shape(); body.moveTo(-0.025, 0.1); body.lineTo(-0.075, 0.08); body.lineTo(-0.075, 0.055); body.lineTo(-0.025, 0.065); body.lineTo(-0.045, 0); body.lineTo(-0.02, 0); body.lineTo(0, 0.04); body.lineTo(0.02, 0); body.lineTo(0.045, 0); body.lineTo(0.025, 0.065); body.lineTo(0.075, 0.055); body.lineTo(0.075, 0.08); body.lineTo(0.025, 0.1); body.lineTo(-0.025, 0.1);
  const cookieMeshes = []; [[-0.62, 0.3, 0.25], [0.62, 0.3, -0.25]].forEach(([x, z, ry]) => [man, body].forEach((shp) => cookieMeshes.push(...pair(new THREE.ExtrudeGeometry(shp, { depth: 0.02, bevelEnabled: false }), new THREE.ExtrudeGeometry(shp, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 3 }), [x, Y, z], S, { rot: [-0.25, ry, 0] }))));
  surface(cookieMeshes, '#a8642e', 0.75, 0, ginger, { size: 256, bump: 3 });
  const treeMeshes = []; [[-0.72, -0.2, 0.32], [-0.58, -0.45, 0.24], [0.72, 0.05, 0.28]].forEach(([x, z, h]) => treeMeshes.push(...pair(new THREE.ConeGeometry(h * 0.35, h, 6), new THREE.ConeGeometry(h * 0.35, h, 48, 4), [x, Y + h / 2, z], S)));
  surface(treeMeshes, '#2f8a4a', 0.5, 0, (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#2f8a4a'; g.fillRect(0, 0, w, h); g.strokeStyle = gray ? '#fff' : 'rgba(250,250,245,.9)'; g.lineWidth = 7; for (let y = 60; y < h; y += 90) { g.beginPath(); for (let x = 0; x <= w; x += 20) g.lineTo(x, y + Math.sin(x * 0.12) * 14); g.stroke(); } }, { size: 256, bump: 2, cc: 0.5 });
  const wafM = [clay, phys('#e8c48a', 0.7, 0, { map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#e8c48a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c99a58'; g.lineWidth = 4; for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(w, x); g.stroke(); } }) })];
  const wafers = [0.32, 0.45, 0.58].map((z, i) => mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 32), clay, [Math.sin(i) * 0.04, Y + 0.006, z], S));
  // powdered-sugar snow on the board
  const sugarT = canvasTex(512, 512, (g, w, h) => { g.clearRect(0, 0, w, h); const r = rng(81); for (let i = 0; i < 160; i++) { const x = w / 2 + (r() - 0.5) * w * 0.8, y = h / 2 + (r() - 0.5) * h * 0.7, s = 20 + r() * 70; const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2); } noiseFill(g, w, h, 20000, 0.8, 82, '255,255,255', 1.4); });
  const sugar = mesh(new THREE.PlaneGeometry(1.9, 1.2), new THREE.MeshStandardMaterial({ map: sugarT, transparent: true, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, opacity: 0 }), [0, Y + 0.002, 0], S, { rot: [-Math.PI / 2, 0, 0], cast: false });
  // sprinkles (instancing): thousands on the board and roof icing
  const NS = 3200, spCols = ['#ff4a5a', '#ffd24a', '#4ad1ff', '#7aff6a', '#ff7ad8', '#ffffff'].map((c) => new THREE.Color(c)); const spM = phys('#ffffff', 0.35, 0, { clearcoat: 0.6 }); spM.envMapIntensity = 0;
  const sprinkles = instanced(new THREE.CapsuleGeometry(0.0035, 0.012, 2, 6), spM, NS, (d, i) => { if (i < 2400) { let x, z; do { x = (R() - 0.5) * 1.8; z = (R() - 0.5) * 1.15; } while (Math.abs(x) < 0.5 && z > -0.52 && z < 0.22); d.position.set(x, Y + 0.005, z); d.rotation.set(Math.PI / 2, 0, R() * 6.28); }
    else { const s = R() < 0.5 ? 1 : -1, t = R(), zz = (R() - 0.5) * 0.76; d.position.set(s * (0.05 + t * 0.36), Y + 0.77 - t * 0.24 - 0.15, zz - 0.15); d.rotation.set(R() * 3, R() * 3, R() * 3); } }, S);
  sprinkles.castShadow = false; for (let i = 0; i < NS; i++) sprinkles.setColorAt(i, spCols[i % 6]); sprinkles.instanceColor.needsUpdate = true; sprinkles.visible = false;
  // lights inside + AO + light beams + caustics + falling sugar
  const inL = new THREE.PointLight('#ffa04a', 0, 3, 1.5); inL.position.set(0, Y + 0.3, 0.1); scene.add(inL);
  const blobT = canvasTex(128, 128, blob); const aoM = new THREE.MeshBasicMaterial({ map: blobT, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  mesh(new THREE.PlaneGeometry(1.3, 1.0), aoM, [0, Y + 0.003, -0.15], S, { rot: [-Math.PI / 2, 0, 0], cast: false }); [[-0.72, -0.2, 0.3], [-0.58, -0.45, 0.24], [0.72, 0.05, 0.28], [-0.62, 0.3, 0.2], [0.62, 0.3, 0.2]].forEach(([x, z, s]) => mesh(new THREE.PlaneGeometry(s, s), aoM, [x, Y + 0.003, z], S, { rot: [-Math.PI / 2, 0, 0], cast: false }));
  const beamT = canvasTex(128, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,190,110,.9)'); gr.addColorStop(1, 'rgba(255,160,80,0)'); g.fillStyle = gr; g.fillRect(w * 0.15, 0, w * 0.7, h); g.globalCompositeOperation = 'destination-in'; const m = g.createLinearGradient(0, 0, w, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(0.5, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, w, h); });
  const beamM = new THREE.MeshBasicMaterial({ map: beamT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  [-0.25, 0.25].forEach((x) => { const m = mesh(new THREE.PlaneGeometry(0.2, 0.7), beamM, [x, Y + 0.2, -0.15 + 0.33 + 0.33], S, { cast: false }); m.rotation.set(-1.25, 0, 0); });
  const hazeT = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,170,90,.8)'); gr.addColorStop(1, 'rgba(255,120,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const hazeM = new THREE.MeshBasicMaterial({ map: hazeT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); mesh(new THREE.PlaneGeometry(2.2, 1.6), hazeM, [0, 0.5, 0.25], S, { cast: false });
  const caustT = canvasTex(512, 512, causticPaint); const caustM = new THREE.MeshBasicMaterial({ map: caustT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: new THREE.Color('#ffa64a').multiplyScalar(2.2) });
  const causts = [[-0.25, 0.45], [0.25, 0.45]].map(([x, z]) => mesh(new THREE.PlaneGeometry(0.32, 0.32), caustM, [x, Y + 0.004, z - 0.15 + 0.15], S, { rot: [-Math.PI / 2, 0, x * 4], cast: false }));
  const flM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, toneMapped: false, depthWrite: false }); const NF = 700, fseed = []; for (let i = 0; i < NF; i++) fseed.push([(R() - 0.5) * 2.2, R(), (R() - 0.5) * 1.8 - 0.1, R() * 6.28, 0.5 + R()]);
  const flakes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.004, 6, 4), flM, NF); flakes.frustumCulled = false; scene.add(flakes); const tmp = new THREE.Object3D();
  const winWorld = new THREE.Vector3(0.25, Y + 0.32, 0.18);
  // the gift
  const giftG = group([0, Y, 0.58], S); const box = redlensBox(0.42); giftG.add(box); const rbM = phys('#c8202e', 0.35, 0, { clearcoat: 0.6, sheen: 1, sheenColor: new THREE.Color('#ff8080') });
  mesh(new THREE.BoxGeometry(0.03, 0.235, 0.055), rbM, [0.13, 0.115, 0], giftG); [1, -1].forEach((s) => mesh(new THREE.TorusGeometry(0.034, 0.011, 12, 24), rbM, [0.13 + s * 0.03, 0.245, 0], giftG, { rot: [0, s * 0.4, s * 0.7] })); giftG.visible = false;

  key.castShadow = false;
  return { frame(f) {
    const on = (n, d = 10) => ramp(f, B[n], B[n] + d);
    const bev = f >= B.bevel, pbr = on('pbr', 6), tex = f >= B.procedural, nrm = f >= B.normal, rgh = f >= B.roughness, inst = on('instancing', 16), cc = on('clearcoat', 10), refl = on('reflections', 14), emis = on('emissive', 16), soft = f >= B.soft, ao = on('ambient', 12),
      sss = on('subsurface', 14), vol = on('volumetric', 16), part = on('particles', 18), caus = on('caustics', 14), dof = on('depth', 14), bloom = on('bloom', 14), flare = on('lens', 12), grain = on('film', 8), grade = on('color', 16);
    swaps.forEach(([a, b]) => { a.visible = !bev; b.visible = bev; });
    const tier = pbr < 0.5 ? 0 : 1 + (tex ? 1 : 0) + (nrm ? 1 : 0) + (rgh ? 1 : 0);
    for (const s of surfaces) { const m = s.v[tier]; s.meshes.forEach((x) => { x.material = m; }); if (m !== clay) { m.envMapIntensity = 0.05 + refl * 1.1; m.clearcoat = s.cc * cc; m.clearcoatRoughness = 0.12; } }
    gumdrops.forEach(({ meshes, m }) => { const mm = m[pbr < 0.5 ? 0 : nrm ? 2 : 1]; meshes.forEach((x) => (x.material = mm)); m.forEach((x) => { if (x !== clay) { x.clearcoat = cc; x.envMapIntensity = 0.05 + refl; x.emissiveIntensity = 0.35 * sss; } }); });
    knob.material = pbr > 0.5 ? caneS.v[1] : clay; peps.forEach((p) => (p.material = pepM[tex ? 1 : 0])); pepM[1].clearcoat = cc; pepM[1].envMapIntensity = 0.05 + refl; wafers.forEach((w) => (w.material = wafM[tex ? 1 : 0]));
    sugar.material.opacity = tex ? 0.85 : 0; sprinkles.visible = inst > 0; sprinkles.scale.setScalar(1); spM.clearcoat = cc; spM.envMapIntensity = 0.05 + refl; for (let i = 0; i < NS; i += 1) { if (i > NS * inst) break; }
    sprinkles.count = Math.floor(NS * ease.out(inst));
    // lighting: flat clay light, then a dark kitchen lit by the warm windows
    hemi.color.set('#ffffff').lerp(new THREE.Color('#3a3f66'), emis); hemi.groundColor.set('#4a4d55'); hemi.intensity = lerp(1.6, 0.2, emis);
    const kk = ramp(f, B.gift, B.red + 6); key.color.set('#ffffff').lerp(new THREE.Color('#b4c4ff'), emis).lerp(new THREE.Color('#ffd0a0'), kk);
    key.position.set(lerp(-1.4, 1.4, emis), 2.4, lerp(2.0, 1.2, emis)); key.target.position.set(0, 0.3, 0); key.target.updateMatrixWorld(); key.angle = 0.7; key.penumbra = 0.85;
    key.intensity = lerp(26, 18, emis) + 30 * kk; key.castShadow = soft; key.shadow.radius = 7; key.shadow.bias = -0.0004;
    rim.position.set(-1.6, 1.2, 1.8); rim.target.position.set(0, 0.4, 0); rim.target.updateMatrixWorld(); rim.intensity = 10 * emis; rim.color.set('#ffb070');
    inL.intensity = 4 * emis * (0.92 + 0.08 * Math.sin(f * 0.3)); paneM.forEach((m) => (m.emissiveIntensity = 2.2 * emis));
    aoM.opacity = 0.75 * ao; beamM.opacity = 0.28 * vol; hazeM.opacity = 0.1 * vol; caustM.opacity = 0.75 * caus; causts.forEach((m, i) => (m.rotation.z = i + Math.sin(f * 0.02 + i) * 0.08));
    flM.opacity = 0.9 * part; flakes.visible = part > 0;
    if (part > 0) { for (let i = 0; i < NF; i++) { const [x, p, z, a, sp] = fseed[i]; const t = (p + f * 0.0035 * sp) % 1; tmp.position.set(x + Math.sin(t * 7 + a) * 0.05, 1.6 - t * 1.55, z); tmp.scale.setScalar(0.6 + (i % 4) * 0.3); tmp.updateMatrix(); flakes.setMatrixAt(i, tmp.matrix); } flakes.instanceMatrix.needsUpdate = true; }
    giftG.visible = f >= B.red - 4; if (giftG.visible) giftG.scale.setScalar(Math.max(0.001, Math.min(1.04, ease.back(ramp(f, B.red - 4, B.red + 10)))));
    // camera: wide, then holds on what each keyword changes, then back out, then the gift
    const hold = (a, b, p, l) => [[B[a] + 10, p, l], [B[b] - 6, p, l]];
    const K = [[0, [0, 0.95, 3.7], [0, 0.45, -0.15]], [B.procedural - 6, [0.1, 0.9, 3.3], [0, 0.45, -0.15]],
      ...hold('procedural', 'normal', [0.42, 0.42, 0.85], [0.3, 0.35, 0.18]), ...hold('normal', 'roughness', [0.55, 0.9, 0.75], [0.3, 0.72, 0.0]), ...hold('roughness', 'instancing', [0.05, 0.3, 0.85], [0, 0.2, 0.18]),
      ...hold('instancing', 'clearcoat', [-0.45, 0.32, 0.75], [-0.55, 0.06, 0.25]), ...hold('clearcoat', 'reflections', [0.55, 1.14, 0.25], [0, 0.98, -0.15]), ...hold('reflections', 'emissive', [0.28, 0.32, 0.85], [0.14, 0.24, 0.21]),
      ...hold('emissive', 'soft', [0, 0.9, 3.5], [0, 0.42, -0.15]), ...hold('soft', 'ambient', [0.9, 0.85, 2.9], [0, 0.38, -0.15]), ...hold('ambient', 'subsurface', [0.45, 0.28, 1.2], [0.2, 0.1, 0.1]),
      ...hold('subsurface', 'volumetric', [-0.5, 1.12, -0.05], [0, 0.98, -0.2]), ...hold('volumetric', 'particles', [0, 0.36, 2.1], [0, 0.36, 0.0]), ...hold('particles', 'caustics', [0.35, 1.0, 3.2], [0, 0.5, -0.15]),
      ...hold('caustics', 'depth', [0.2, 0.42, 1.0], [0.1, 0.07, 0.3]), [B.depth + 12, [0.5, 0.85, 2.9], [0, 0.42, -0.15]], [B.same, [0, 0.95, 3.6], [0, 0.45, -0.15]], [B.gift + 4, [0, 0.95, 3.6], [0, 0.45, -0.15]], [B.temp + 10, [0.0, 0.85, 3.35], [0, 0.5, 0.2]]];
    let ki = 0; while (ki < K.length - 2 && f >= K[ki + 1][0]) ki++; const [f0, p0, l0] = K[ki], [f1, p1, l1] = K[ki + 1]; const kt = ease.io(clamp((f - f0) / Math.max(1, f1 - f0)));
    const pos = lerp3(p0, p1, kt), look = lerp3(l0, l1, kt); const ek = ramp(f, B.gift, B.temp + 10);
    const sway = Math.sin(f * 0.011) * 0.02 * (1 - ek); setCam([pos[0] + sway, pos[1] + Math.sin(f * 0.017) * 0.006, pos[2]], look, 34);
    let flareFx = null; if (flare > 0) { camera.updateMatrixWorld(); const v = winWorld.clone().project(camera); flareFx = { x: (v.x + 1) / 2, y: (1 - v.y) / 2, k: flare * 0.4 * (1 - ramp(f, B.gift, B.red)) }; }
    let step = null; STEPS.forEach(([n, label], i) => { const nxt = i < STEPS.length - 1 ? B[STEPS[i + 1][0]] : B.same; if (f >= B[n] && f < nxt) step = { t: ramp(f, B[n], B[n] + 6), label, n: i + 1, of: 20, y: 250 }; });
    if (f >= B.red - 4 && f < B.temp + 6) step = { t: ramp(f, B.red - 4, B.red + 4) * (1 - ramp(f, B.temp - 4, B.temp + 6)), label: 'Redlens', y: 250 };
    const dofK = dof * (1 - ramp(f, B.gift, B.red));
    return { step, fx: { bloom: bloom * 0.55, vignette: grade, dof: dofK, focusY: 0.52, focusR: 0.22, grade, grain: grain * 0.7, flare: flareFx } };
  } };
}
