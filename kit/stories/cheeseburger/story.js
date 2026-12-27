// engine: studio  —  "What if you asked AI for a cheeseburger?" Twenty rendering keywords on a diner burger, every surface detailed;
// ends on "while you wait for your order, you're scrolling" with the Redlens box. No phone opener, no presenter.
import { THREE, scene, camera, key, rim, hemi, phys, mesh, group, rbox, canvasTex, instanced, rng, phone, redlensBox, setCam, ease, ramp, lerp, lerp3, clamp } from '../../web/studio.js';

const WORDS = await (await fetch(new URL('./words.json', import.meta.url))).json();
const low = WORDS.map((w) => w.w.toLowerCase().replace(/[^a-z0-9'-]/g, ''));
const at = (w, after = 0, off = -2) => { const i = low.indexOf(w, after); if (i < 0) throw new Error('word ' + w); return Math.max(0, Math.round(WORDS[i].s * 30) + off); };
const iB = low.indexOf('bevel');
const STEPS = [['bevel', 'Bevel + Subdivision'], ['pbr', 'PBR Materials'], ['procedural', 'Procedural Textures'], ['normal', 'Normal Maps'], ['roughness', 'Roughness Maps'], ['instancing', 'Instancing'], ['displacement', 'Displacement'],
  ['clearcoat', 'Clearcoat'], ['reflections', 'Reflections'], ['emissive', 'Emissive Lighting'], ['soft', 'Soft Shadows'], ['ambient', 'Ambient Occlusion'], ['subsurface', 'Subsurface Scattering'], ['volumetric', 'Volumetric Light'], ['particles', 'Particles'],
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

// ---------- diner painters ----------
const bunPaint = (g, w, h, gray) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, gray ? '#909090' : '#b8661f'); gr.addColorStop(0.6, gray ? '#808080' : '#d0893a'); gr.addColorStop(1, gray ? '#b0b0b0' : '#f0d3a0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  noiseFill(g, w, h, 30000, gray ? 0.4 : 0.18, 131, gray ? '0,0,0' : '90,40,10', 1.6); noiseFill(g, w, h, 20000, gray ? 0.4 : 0.15, 132, gray ? '255,255,255' : '255,220,170', 1.4); };
const pattyPaint = (g, w, h, gray) => { g.fillStyle = gray ? '#606060' : '#4a2a18'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 40000, 0.6, 133, gray ? '0,0,0' : '20,8,4', 2.4); noiseFill(g, w, h, 30000, 0.5, 134, gray ? '255,255,255' : '140,80,50', 2);
  g.strokeStyle = gray ? 'rgba(0,0,0,.9)' : 'rgba(15,6,3,.85)'; g.lineWidth = 16; for (let x = -h; x < w; x += 90) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h * 0.5, h); g.stroke(); } };
const cheesePaint = (g, w, h, gray) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.7); gr.addColorStop(0, gray ? '#909090' : '#ffb21e'); gr.addColorStop(1, gray ? '#707070' : '#f08a10'); g.fillStyle = gr; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 8000, gray ? 0.3 : 0.08, 135, '255,255,255', 2); };
function tomatoPaint(g, w, h, gray) { g.fillStyle = gray ? '#808080' : '#d8261c'; g.fillRect(0, 0, w, h); g.fillStyle = gray ? '#b0b0b0' : '#f04a2a'; for (let k = 0; k < 5; k++) { const a = k * 1.2566; g.beginPath(); g.ellipse(w / 2 + Math.cos(a) * w * 0.24, h / 2 + Math.sin(a) * h * 0.24, w * 0.14, h * 0.09, a, 0, 6.29); g.fill(); }
  g.fillStyle = gray ? '#e0e0e0' : '#f6d86a'; const r = rng(136); for (let k = 0; k < 5; k++) for (let s = 0; s < 6; s++) { const a = k * 1.2566 + (r() - 0.5) * 0.5, rr = w * (0.18 + r() * 0.1); g.beginPath(); g.ellipse(w / 2 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr, 6, 4, a, 0, 6.29); g.fill(); }
  g.strokeStyle = gray ? '#404040' : '#a8140e'; g.lineWidth = 18; g.beginPath(); g.arc(w / 2, h / 2, w * 0.47, 0, 6.29); g.stroke(); }
function lettucePaint(g, w, h, gray) { g.fillStyle = gray ? '#808080' : '#6cbf3a'; g.fillRect(0, 0, w, h); g.strokeStyle = gray ? 'rgba(255,255,255,.6)' : 'rgba(220,250,180,.7)'; g.lineWidth = 3; for (let k = 0; k < 28; k++) { const a = k * 0.2244; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.cos(a) * w * 0.5, h / 2 + Math.sin(a) * h * 0.5); g.stroke(); } noiseFill(g, w, h, 10000, 0.2, 137, gray ? '0,0,0' : '30,80,10', 1.6); }
const formica = (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#e7e0d0'; g.fillRect(0, 0, w, h); const r = rng(138); for (let i = 0; i < 900; i++) { g.fillStyle = gray ? `rgba(0,0,0,${r() * 0.5})` : ['rgba(200,60,50,.5)', 'rgba(60,120,180,.45)', 'rgba(90,90,90,.4)'][i % 3]; g.beginPath(); g.ellipse(r() * w, r() * h, 3 + r() * 9, 1 + r() * 3, r() * 6, 0, 6.29); g.fill(); } };
const paper = (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#efe6cf'; g.fillRect(0, 0, w, h); g.strokeStyle = gray ? 'rgba(0,0,0,.3)' : 'rgba(200,40,40,.35)'; g.lineWidth = 10; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } noiseFill(g, w, h, 6000, 0.1, 139, '0,0,0', 1.5); };
const friePaint = (g, w, h, gray) => { g.fillStyle = gray ? '#a0a0a0' : '#f2c25a'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 3000, 0.4, 140, gray ? '0,0,0' : '180,110,30', 1.4); g.fillStyle = gray ? 'rgba(0,0,0,.3)' : 'rgba(170,100,30,.5)'; g.fillRect(0, 0, w, h * 0.06); g.fillRect(0, h * 0.94, w, h * 0.06); };
const subway = (g, w, h, gray) => { g.fillStyle = gray ? '#404040' : '#2a3a3a'; g.fillRect(0, 0, w, h); for (let y = 0, row = 0; y < h; y += 48, row++) for (let x = -(row % 2) * 48; x < w; x += 96) { g.fillStyle = gray ? '#c0c0c0' : '#e6efe9'; g.fillRect(x + 3, y + 3, 90, 42); } noiseFill(g, w, h, 6000, 0.12, 141, '0,0,0', 1.5); };
const chrome = (g, w, h, gray) => brushed(g, w, h, gray);

export function build() {
  const R = rng(141); const S = group([0, 0, 0]);
  // counter, tiled wall, window with daylight, neon OPEN sign, pendant lamp
  surface(pair(new THREE.PlaneGeometry(8, 6), new THREE.PlaneGeometry(8, 6), [0, 0, 0.5], S, { rot: [-Math.PI / 2, 0, 0], cast: false }), '#cfc7b6', 0.5, 0, formica, { bump: 1, rep: [4, 3], cc: 0.4 });
  surface(pair(new THREE.BoxGeometry(8, 0.05, 0.06), rbox(8, 0.05, 0.06, 0.02, 3), [0, -0.02, 1.4], S), '#c9ccd2', 0.2, 1, chrome, { size: 256, bump: 0.5 });
  surface(pair(new THREE.PlaneGeometry(8, 6), new THREE.PlaneGeometry(8, 6), [0, 3, -1.3], S, { cast: false }), '#2a3a3a', 0.5, 0, subway, { bump: 3, rep: [6, 4], cc: 0.6 });
  const skyT = canvasTex(256, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc2ff'); gr.addColorStop(0.7, '#e8f3ff'); gr.addColorStop(1, '#ffe8c8'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,130,150,.6)'; for (let i = 0; i < 6; i++) g.fillRect(i * 46, h * (0.55 + (i % 3) * 0.08), 38, h); });
  const win = mesh(new THREE.PlaneGeometry(1.2, 1.4), new THREE.MeshBasicMaterial({ map: skyT, color: '#000', toneMapped: false }), [-0.95, 1.1, -1.29], S, { cast: false });
  const neonT = canvasTex(512, 200, (g, w, h) => { g.clearRect(0, 0, w, h); g.font = '120px "Archivo Black"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#ff3a4a'; g.strokeText('OPEN', w / 2, h / 2 + 6); g.lineWidth = 3; g.strokeStyle = '#ffd0d4'; g.strokeText('OPEN', w / 2, h / 2 + 6); });
  const neonM = new THREE.MeshBasicMaterial({ map: neonT, transparent: true, color: '#202020', toneMapped: false, depthWrite: false }); mesh(new THREE.PlaneGeometry(0.9, 0.35), neonM, [0.75, 1.15, -1.28], S, { cast: false });
  const neonL = new THREE.PointLight('#ff3a4a', 0, 2.5, 1.6); neonL.position.set(0.75, 1.1, -1.0); scene.add(neonL);
  const lampS = surface(pair(new THREE.ConeGeometry(0.32, 0.26, 6, 1, true), new THREE.ConeGeometry(0.32, 0.26, 64, 1, true), [0.05, 1.55, -0.1], S), '#c8202e', 0.35, 0.6, null, { side: THREE.DoubleSide, cc: 0.8 });
  mesh(new THREE.CylinderGeometry(0.006, 0.006, 1.5, 6), phys('#222', 0.5), [0.05, 2.4, -0.1], S, { cast: false }); const bulb = mesh(new THREE.SphereGeometry(0.07, 24, 16), new THREE.MeshBasicMaterial({ color: '#333', toneMapped: false }), [0.05, 1.45, -0.1], S, { cast: false });
  const lampL = new THREE.PointLight('#ffc070', 0, 3, 1.5); lampL.position.set(0.05, 1.38, -0.1); scene.add(lampL);
  // wooden board + checked paper
  surface(pair(new THREE.BoxGeometry(1.1, 0.8, 0.04), rbox(1.1, 0.8, 0.04, 0.04, 4), [0.05, 0.02, 0.05], S, { rot: [-Math.PI / 2, 0, 0.05] }), '#7a5030', 0.5, 0, woodPaint, { size: 512, bump: 2.5, cc: 0.3 });
  const papG = new THREE.PlaneGeometry(0.8, 0.72, 20, 20); { const p = papG.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.006 * Math.sin(p.getX(i) * 20) * Math.cos(p.getY(i) * 17)); papG.computeVertexNormals(); }
  surface(pair(new THREE.PlaneGeometry(0.8, 0.72), papG, [0.05, 0.045, 0.05], S, { rot: [-Math.PI / 2, 0, 0.25], cast: false }), '#efe6cf', 0.85, 0, paper, { size: 512, bump: 1 });
  // the burger (scaled stack): buns, patty with displacement, drooping cheese, tomato, ruffled lettuce, pickles, sesame seeds, sauce drips
  const Bg = group([0.05, 0.05, 0.05], S); Bg.scale.setScalar(0.62); Bg.rotation.y = 0.3;
  const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
  const botP = [[0, 0], [0.47, 0], [0.52, 0.04], [0.53, 0.12], [0.49, 0.17], [0.3, 0.18], [0, 0.18]], topP = [[0, 0], [0.48, 0], [0.53, 0.04], [0.52, 0.14], [0.45, 0.25], [0.3, 0.33], [0.12, 0.36], [0, 0.365]];
  const bunMeshes = [...pair(lathe(botP, 6), lathe(botP, 96), [0, 0, 0], Bg), ...pair(lathe(topP, 6), lathe(topP, 96), [0, 0.44, 0], Bg)]; const bunS = surface(bunMeshes, '#d0893a', 0.6, 0, bunPaint, { size: 512, bump: 2, cc: 0.6 });
  const pattyP = [[0, 0], [0.5, 0], [0.55, 0.03], [0.565, 0.075], [0.55, 0.11], [0.5, 0.135], [0, 0.135]];
  const [pA, pB] = pair(lathe(pattyP, 6), lathe(pattyP.flatMap((p, i) => i === 0 ? [p] : [[(p[0] + pattyP[i - 1][0]) / 2, (p[1] + pattyP[i - 1][1]) / 2], p]), 160), [0, 0.18, 0], Bg); surface([pA, pB], '#4a2a18', 0.75, 0, pattyPaint, { size: 512, bump: 4 });
  const pp = pB.geometry.attributes.position; const pBase = pp.array.slice(), pDisp = pp.array.slice(); for (let i = 0; i < pp.count; i++) { const x = pBase[i * 3], y = pBase[i * 3 + 1], z = pBase[i * 3 + 2]; const a = Math.atan2(z, x), r = Math.hypot(x, z);
    const n = 0.018 * Math.sin(a * 9 + y * 30) + 0.012 * Math.sin(a * 23) + 0.008 * Math.sin(a * 51 + y * 80); const k = r > 0.3 ? 1 : r / 0.3; pDisp[i * 3] = x * (1 + n * k); pDisp[i * 3 + 2] = z * (1 + n * k); pDisp[i * 3 + 1] = y + (y > 0.06 ? 1 : -1) * 0.01 * Math.sin(x * 40) * Math.cos(z * 37) * k; }
  const chG = new THREE.PlaneGeometry(1.0, 1.0, 30, 30); chG.rotateX(-Math.PI / 2); { const p = chG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const d = Math.max(Math.abs(x), Math.abs(z)); p.setY(i, d > 0.47 ? -(d - 0.47) * 0.55 - (d - 0.47) ** 2 * 1.5 : 0); } chG.computeVertexNormals(); }
  const cheeseS = surface(pair(new THREE.BoxGeometry(0.98, 0.02, 0.98), chG, [0, 0.33, 0], Bg, { rot: [0, 0.6, 0] }), '#ffb21e', 0.35, 0, cheesePaint, { size: 256, bump: 0.8, cc: 0.3, side: THREE.DoubleSide });
  const tomS = surface([...pair(new THREE.CylinderGeometry(0.42, 0.42, 0.045, 6), new THREE.CylinderGeometry(0.42, 0.42, 0.045, 64), [0.12, 0.36, 0.05], Bg), ...pair(new THREE.CylinderGeometry(0.42, 0.42, 0.045, 6), new THREE.CylinderGeometry(0.42, 0.42, 0.045, 64), [-0.14, 0.37, -0.06], Bg)], '#d8261c', 0.3, 0, tomatoPaint, { size: 256, bump: 1, cc: 0.6 });
  const lgeo = new THREE.RingGeometry(0.02, 0.58, 160, 10); lgeo.rotateX(-Math.PI / 2); { const p = lgeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x); p.setY(i, 0.03 * Math.sin(a * 13) * (r / 0.58) ** 2 + 0.012 * Math.sin(a * 41) * (r / 0.58) ** 3 - (r > 0.5 ? (r - 0.5) * 0.5 : 0)); } lgeo.computeVertexNormals(); }
  const lettS = surface(pair(new THREE.CylinderGeometry(0.6, 0.6, 0.02, 6), lgeo, [0, 0.41, 0], Bg), '#6cbf3a', 0.45, 0, lettucePaint, { size: 256, bump: 1.5, cc: 0.4, side: THREE.DoubleSide });
  surface([[0.25, 0.1], [-0.2, 0.22], [0.02, -0.28]].flatMap(([x, z]) => pair(new THREE.CylinderGeometry(0.08, 0.08, 0.015, 6), new THREE.CylinderGeometry(0.08, 0.08, 0.015, 32), [x, 0.425, z], Bg)), '#5a8a2a', 0.35, 0,
    (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#5a8a2a'; g.fillRect(0, 0, w, h); g.strokeStyle = gray ? '#fff' : '#cfe08a'; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, h / 2, w * 0.3, 0, 6.29); g.stroke(); noiseFill(g, w, h, 1000, 0.4, 142, '255,255,200', 2); }, { size: 128, bump: 1, cc: 0.6 });
  const profAt = (y) => { for (let i = 1; i < topP.length; i++) if (topP[i][1] >= y) { const [x0, y0] = topP[i - 1], [x1, y1] = topP[i]; return x0 + (x1 - x0) * (y - y0) / Math.max(1e-6, y1 - y0); } return 0; };
  const seedM = phys('#f6e6b8', 0.4, 0); seedM.envMapIntensity = 0; const NSd = 360, sd = []; for (let i = 0; i < NSd; i++) { const y = 0.12 + Math.sqrt(R()) * 0.235, a = R() * 6.28, r = profAt(y) + 0.004; sd.push([Math.cos(a) * r, 0.44 + y, Math.sin(a) * r, a]); }
  const vv = new THREE.Vector3(); const seeds = instanced(new THREE.SphereGeometry(0.014, 10, 6).scale(1, 0.45, 1.7), seedM, NSd, (d, i) => { const [x, y, z] = sd[i]; d.position.set(x, y, z); vv.set(x * 2, (y - 0.44) * 2.6 + 0.44, z * 2); d.lookAt(vv); d.rotateX(Math.PI / 2); d.rotateY(R() * 3); }, Bg); seeds.visible = false; seeds.castShadow = false;
  const sauceM = phys('#c8301e', 0.15, 0, { clearcoat: 1 }); sauceM.envMapIntensity = 0; const drips = []; [[0.52, 0.32, 0.2], [-0.4, 0.33, 0.35], [0.1, 0.33, 0.55]].forEach(([x, y, z]) => { const c = new THREE.CatmullRomCurve3([[x, y, z], [x * 1.04, y - 0.05, z * 1.04], [x * 1.05, y - 0.11, z * 1.05]].map((p) => new THREE.Vector3(...p))); drips.push(mesh(new THREE.TubeGeometry(c, 12, 0.018, 10), sauceM, [0, 0, 0], Bg)); }); drips.forEach((d) => (d.visible = false));
  // fries in a paper cup, soda with ice + straw + condensation, ketchup, chrome napkin dispenser
  const Fr = group([0.72, 0, -0.35], S); surface(pair(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 6, 1, true), new THREE.CylinderGeometry(0.16, 0.12, 0.3, 48, 1, true), [0, 0.15, 0], Fr), '#ffffff', 0.7, 0, (g, w, h, gray) => { g.fillStyle = gray ? '#d0d0d0' : '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = gray ? '#404040' : '#c8202e'; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 32, h); }, { size: 256, bump: 0.5, side: THREE.DoubleSide });
  const fries = instanced(new THREE.BoxGeometry(0.022, 0.24, 0.022), clay, 42, (d, i) => { const a = R() * 6.28, r = R() * 0.11; d.position.set(Math.cos(a) * r, 0.3 + R() * 0.06, Math.sin(a) * r); d.rotation.set((R() - 0.5) * 0.6, R() * 3, (R() - 0.5) * 0.6); }, Fr); const fryS = surface([fries], '#f2c25a', 0.6, 0, friePaint, { size: 128, bump: 1.5 });
  const Sd = group([-0.6, 0, -0.42], S); const glassM = phys('#e8f2ff', 0.05, 0, { transparent: true, opacity: 0.28, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }); const glassA = mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.46, 6, 1, true), clay, [0, 0.23, 0], Sd), glassB = mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.46, 64, 1, true), clay, [0, 0.23, 0], Sd); glassB.visible = false; swaps.push([glassA, glassB]);
  const colaM = phys('#2a0e06', 0.1, 0, { clearcoat: 1 }); const cola = mesh(new THREE.CylinderGeometry(0.14, 0.115, 0.38, 64), clay, [0, 0.2, 0], Sd);
  const iceM = phys('#ffffff', 0.08, 0, { transparent: true, opacity: 0.6, clearcoat: 1 }); const ice = [0, 1, 2].map((i) => mesh(rbox(0.08, 0.08, 0.08, 0.015, 3), clay, [Math.cos(i * 2) * 0.05, 0.39, Math.sin(i * 2) * 0.05], Sd, { rot: [R(), R(), R()] }));
  const strawS = surface(pair(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 6), new THREE.CylinderGeometry(0.012, 0.012, 0.7, 24), [0.04, 0.5, 0], Sd, { rot: [0, 0, -0.25] }), '#ffffff', 0.3, 0, (g, w, h, gray) => { g.fillStyle = gray ? '#d0d0d0' : '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = gray ? '#404040' : '#c8202e'; for (let y = 0; y < h; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 20); g.lineTo(w, y + 36); g.lineTo(0, y + 16); g.fill(); } }, { size: 128, bump: 0.3, cc: 0.6, rep: [1, 4] });
  const NDr = 260, drs = []; for (let i = 0; i < NDr; i++) { const a = Math.PI / 2 + (R() - 0.5) * 2.6, y = 0.03 + R() * 0.4, r = 0.12 + (0.03 * y / 0.46) + 0.004; drs.push([Math.cos(a) * r, y, Math.sin(a) * r, 0.5 + R()]); }
  const drops = instanced(new THREE.SphereGeometry(0.006, 8, 6).scale(1, 1.3, 0.5), phys('#ffffff', 0.02, 0, { transparent: true, opacity: 0.8, clearcoat: 1 }), NDr, (d, i) => { const [x, y, z, s] = drs[i]; d.position.set(x, y, z); d.lookAt(x * 3, y, z * 3); d.scale.setScalar(s); }, Sd); drops.visible = false; drops.castShadow = false;
  const Kc = group([-0.95, 0, 0.1], S); surface([...pair(new THREE.CylinderGeometry(0.07, 0.08, 0.36, 6), new THREE.CylinderGeometry(0.07, 0.08, 0.36, 48, 3), [0, 0.18, 0], Kc), ...pair(new THREE.ConeGeometry(0.07, 0.1, 6), new THREE.ConeGeometry(0.07, 0.1, 48), [0, 0.41, 0], Kc)], '#c8201a', 0.2, 0, null, { cc: 1 });
  const capS = surface(pair(new THREE.CylinderGeometry(0.02, 0.025, 0.05, 6), new THREE.CylinderGeometry(0.02, 0.025, 0.05, 24), [0, 0.48, 0], Kc), '#f2f2f2', 0.4, 0, null, {});
  surface(pair(new THREE.BoxGeometry(0.34, 0.28, 0.16), rbox(0.34, 0.28, 0.16, 0.03, 4), [-0.25, 0.14, -0.85], S), '#d0d3d9', 0.12, 1, chrome, { size: 256, bump: 0.3, cc: 1 });
  // AO, light shaft from the window, steam
  const blobT = canvasTex(128, 128, blob); const aoM = new THREE.MeshBasicMaterial({ map: blobT, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  [[0.05, 0.05, 0.9, 0.05], [0.72, -0.35, 0.45, 0.003], [-0.6, -0.42, 0.45, 0.003], [-0.95, 0.1, 0.28, 0.003], [-0.25, -0.85, 0.5, 0.003]].forEach(([x, z, s, y]) => mesh(new THREE.PlaneGeometry(s, s), aoM, [x, y + 0.002, z], S, { rot: [-Math.PI / 2, 0, 0], cast: false }));
  const shaftT = canvasTex(256, 512, shaftPaint); const shaftM = new THREE.MeshBasicMaterial({ map: shaftT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, color: '#fff0d8' });
  [0, 1].forEach((i) => { const m = mesh(new THREE.PlaneGeometry(1.1, 2.6), shaftM, [-0.75 + i * 0.12, 0.9, -0.6], S, { cast: false }); m.rotation.set(-0.85, -0.5 - i * 0.12, -0.3); });
  const steamT = canvasTex(128, 512, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 3; i++) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 16; g.beginPath(); for (let y = h; y > 0; y -= 8) g.lineTo(w / 2 + Math.sin(y * 0.03 + i * 2) * 26, y); g.stroke(); }
    g.globalCompositeOperation = 'destination-in'; const m = g.createLinearGradient(0, h, 0, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(0.2, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, w, h); });
  steamT.wrapT = THREE.RepeatWrapping; const steamM = new THREE.MeshBasicMaterial({ map: steamT, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }); const steam = [0, 1, 2].map((i) => mesh(new THREE.PlaneGeometry(0.3, 0.8), steamM, [0.05 + (i - 1) * 0.08, 0.75, 0.05], S, { rot: [0, i * 1.05, 0], cast: false }));
  const crumbs = instanced(new THREE.IcosahedronGeometry(0.008, 0), phys('#c88a40', 0.7), 90, (d) => { const a = R() * 6.28, r = 0.38 + R() * 0.25; d.position.set(0.05 + Math.cos(a) * r, 0.05, 0.05 + Math.sin(a) * r * 0.8); d.scale.setScalar(0.5 + R()); }, S); crumbs.visible = false; crumbs.castShadow = false;
  const lampWorld = new THREE.Vector3(0.05, 1.45, -0.1);
  const giftG = group([0.3, 0.0, 0.62], S); const box = redlensBox(0.4); giftG.add(box); giftG.rotation.y = -0.2; giftG.visible = false;
  let lastDisp = -1;

  key.castShadow = false;
  return { frame(f) {
    const on = (n, d = 10) => ramp(f, B[n], B[n] + d);
    const bev = f >= B.bevel, pbr = on('pbr', 6), tex = f >= B.procedural, nrm = f >= B.normal, rgh = f >= B.roughness, inst = on('instancing', 16), disp = on('displacement', 14), cc = on('clearcoat', 10), refl = on('reflections', 14), emis = on('emissive', 16), soft = f >= B.soft, ao = on('ambient', 12),
      sss = on('subsurface', 14), vol = on('volumetric', 16), part = on('particles', 18), dof = on('depth', 14), bloom = on('bloom', 14), flare = on('lens', 12), grain = on('film', 8), grade = on('color', 16);
    swaps.forEach(([a, b]) => { a.visible = !bev; b.visible = bev; });
    const tier = pbr < 0.5 ? 0 : 1 + (tex ? 1 : 0) + (nrm ? 1 : 0) + (rgh ? 1 : 0);
    for (const s of surfaces) { const m = s.v[tier]; s.meshes.forEach((x) => { x.material = m; }); if (m !== clay) { m.envMapIntensity = 0.05 + refl * 1.1; m.clearcoat = s.cc * cc; m.clearcoatRoughness = 0.15; } }
    cola.material = pbr > 0.5 ? colaM : clay; ice.forEach((m) => (m.material = pbr > 0.5 ? iceM : clay)); [glassA, glassB].forEach((m) => (m.material = pbr > 0.5 ? glassM : clay)); [colaM, iceM, glassM, sauceM].forEach((m) => { m.envMapIntensity = 0.1 + refl * 1.4; m.clearcoat = cc; });
    seeds.visible = drops.visible = crumbs.visible = inst > 0; seeds.count = Math.floor(NSd * ease.out(inst)); drops.count = Math.floor(NDr * ease.out(inst)); drips.forEach((d) => (d.visible = false));
    if (disp !== lastDisp) { lastDisp = disp; const k = ease.io(disp); for (let i = 0; i < pp.array.length; i++) pp.array[i] = pBase[i] + (pDisp[i] - pBase[i]) * k; pp.needsUpdate = true; pB.geometry.computeVertexNormals(); }
    // subsurface: cheese, tomato, lettuce glow softly from inside
    [[cheeseS, '#ff9a10', 0.35], [tomS, '#ff3a1a', 0.25], [lettS, '#8aff40', 0.18], [bunS, '#ff9a40', 0.06]].forEach(([s, c, k]) => s.v.forEach((m) => { if (m !== clay) { m.emissive = m.emissive || new THREE.Color(); m.emissive.set(c); m.emissiveIntensity = k * sss; } }));
    // lighting: flat clay light, then warm diner light, window daylight and the neon
    hemi.color.set('#ffffff').lerp(new THREE.Color('#bcd0ff'), emis); hemi.groundColor.set('#4a4d55'); hemi.intensity = lerp(1.6, 0.3, emis);
    const kk = ramp(f, B.gift, B.red + 6); key.color.set('#ffffff').lerp(new THREE.Color('#fff0d8'), emis);
    key.position.set(lerp(1.4, -1.8, emis), lerp(2.6, 2.4, emis), lerp(2.2, -0.6, emis)); key.target.position.set(0.05, 0.2, 0.1); key.target.updateMatrixWorld(); key.angle = 0.7; key.penumbra = 0.8;
    key.intensity = lerp(26, 24, emis); key.castShadow = soft; key.shadow.radius = 6; key.shadow.bias = -0.0004;
    rim.position.set(lerp(-1.6, 0.6, kk), lerp(1.4, 1.1, kk), lerp(1.8, 2.6, kk)); rim.target.position.set(lerp(0, 0.5, kk), 0.2, lerp(0, 0.6, kk)); rim.target.updateMatrixWorld(); rim.intensity = 10 * emis + 8 * kk; rim.color.set(kk > 0.5 ? '#ffffff' : '#ffd0a0');
    neonM.color.set('#202020').lerp(new THREE.Color('#ffffff').multiplyScalar(1.8), emis); neonL.intensity = 2.5 * emis; lampL.intensity = 3.5 * emis; bulb.material.color.set('#333').lerp(new THREE.Color('#fff0c8').multiplyScalar(2), emis); win.material.color.setScalar(0.3 + 1.0 * emis);
    aoM.opacity = 0.7 * ao; shaftM.opacity = 0.14 * vol; steamM.opacity = 0.5 * part; steamT.offset.y = -f * 0.005; steam.forEach((m, i) => (m.rotation.y = i * 1.05 + f * 0.004));
    giftG.visible = f >= B.red - 4; if (giftG.visible) giftG.scale.setScalar(Math.max(0.001, Math.min(1.04, ease.back(ramp(f, B.red - 4, B.red + 10)))));
    // camera: wide, then holds on what each keyword changes, then back out, then the box
    const hold = (a, b, p, l) => [[B[a] + 10, p, l], [B[b] - 6, p, l]];
    const W = [0.1, 0.85, 2.9], WL = [0.05, 0.3, -0.15];
    const K = [[0, W, WL], [B.procedural - 6, [0.2, 0.75, 2.4], [0.05, 0.28, 0]],
      ...hold('procedural', 'normal', [0.35, 0.42, 1.0], [0.05, 0.3, 0.05]), ...hold('normal', 'roughness', [-0.3, 0.45, 1.0], [-0.08, 0.3, 0.05]), ...hold('roughness', 'instancing', [0.55, 0.32, 1.2], [0.2, 0.1, 0.2]),
      ...hold('instancing', 'displacement', [0.2, 0.62, 0.75], [0.05, 0.43, 0.0]), ...hold('displacement', 'clearcoat', [0.42, 0.22, 0.8], [0.08, 0.17, 0.05]), ...hold('clearcoat', 'reflections', [-0.15, 0.35, 0.9], [0.05, 0.25, 0.1]),
      ...hold('reflections', 'emissive', [-0.45, 0.45, 0.6], [-0.45, 0.25, -0.6]), ...hold('emissive', 'soft', [0.35, 0.9, 2.7], [0.25, 0.55, -0.6]), ...hold('soft', 'ambient', [0.6, 0.7, 2.2], [0.05, 0.2, 0]),
      ...hold('ambient', 'subsurface', [0.4, 0.3, 1.4], [0.05, 0.12, 0.05]), ...hold('subsurface', 'volumetric', [0.32, 0.3, 0.8], [0.05, 0.25, 0.05]), ...hold('volumetric', 'particles', [-0.3, 0.8, 2.6], [-0.4, 0.6, -0.6]),
      ...hold('particles', 'depth', [0.15, 0.6, 1.5], [0.05, 0.42, 0.05]), [B.depth + 12, [0.25, 0.55, 1.6], [0.05, 0.3, 0.05]], [B.same, W, WL], [B.gift + 4, W, WL], [B.temp + 10, [0.18, 0.66, 2.75], [0.18, 0.26, 0.25]]];
    let ki = 0; while (ki < K.length - 2 && f >= K[ki + 1][0]) ki++; const [f0, p0, l0] = K[ki], [f1, p1, l1] = K[ki + 1]; const kt = ease.io(clamp((f - f0) / Math.max(1, f1 - f0)));
    const pos = lerp3(p0, p1, kt), look = lerp3(l0, l1, kt); const ek = ramp(f, B.gift, B.temp + 10);
    const sway = Math.sin(f * 0.011) * 0.02 * (1 - ek); setCam([pos[0] + sway, pos[1] + Math.sin(f * 0.017) * 0.006, pos[2]], look, 34);
    let flareFx = null; if (flare > 0) { camera.updateMatrixWorld(); const v = lampWorld.clone().project(camera); if (v.z < 1) flareFx = { x: (v.x + 1) / 2, y: (1 - v.y) / 2, k: flare * 0.45 * (1 - ramp(f, B.gift, B.red)) }; }
    let step = null; STEPS.forEach(([n, label], i) => { const nxt = i < STEPS.length - 1 ? B[STEPS[i + 1][0]] : B.same; if (f >= B[n] && f < nxt) step = { t: ramp(f, B[n], B[n] + 6), label, n: i + 1, of: 20, y: 250 }; });
    if (f >= B.red - 4 && f < B.temp + 6) step = { t: ramp(f, B.red - 4, B.red + 4) * (1 - ramp(f, B.temp - 4, B.temp + 6)), label: 'Redlens', y: 250 };
    const dofK = dof * (1 - ramp(f, B.same, B.same + 12));
    return { step, fx: { bloom: bloom * 0.55, vignette: grade, dof: dofK, focusY: 0.52, focusR: 0.2, grade, grain: grain * 0.7, flare: flareFx } };
  } };
}
