// engine: studio  —  "What if you asked AI for a Christmas tree?" A gray cone levels up through twenty rendering keywords,
// every surface detailed; ends with Redlens as the gift under the tree. No phone opener, no presenter.
import { THREE, scene, camera, key, rim, hemi, phys, mesh, group, rbox, canvasTex, instanced, rng, phone, redlensBox, setCam, ease, ramp, lerp, lerp3, clamp } from '../../web/studio.js';

const WORDS = await (await fetch(new URL('./words.json', import.meta.url))).json();
const low = WORDS.map((w) => w.w.toLowerCase().replace(/[^a-z0-9'-]/g, ''));
const at = (w, after = 0, off = -2) => { const i = low.indexOf(w, after); if (i < 0) throw new Error('word ' + w); return Math.max(0, Math.round(WORDS[i].s * 30) + off); };
const iB = low.indexOf('bevel');
const STEPS = [['bevel', 'Bevel + Subdivision'], ['pbr', 'PBR Materials'], ['instancing', 'Instancing'], ['procedural', 'Procedural Textures'], ['normal', 'Normal Maps'], ['reflections', 'Reflections'], ['glass', 'Glass Transmission'],
  ['emissive', 'Emissive Lighting'], ['soft', 'Soft Shadows'], ['ambient', 'Ambient Occlusion'], ['subsurface', 'Subsurface Scattering'], ['fabric', 'Fabric Sheen'], ['volumetric', 'Volumetric Light'], ['snow', 'Snow Simulation'], ['caustics', 'Caustics'],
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

// ---------- Christmas painters ----------
function planks(g, w, h, gray) { woodPaint(g, w, h, gray); g.strokeStyle = gray ? 'rgba(0,0,0,.8)' : 'rgba(25,12,5,.85)'; g.lineWidth = 4; const r = rng(51);
  for (let y = 0; y < h; y += h / 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); const off = r() * w; for (let x = off % (w / 2); x < w; x += w / 2) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + h / 6); g.stroke(); } } }
function wallpaper(g, w, h, gray) { g.fillStyle = gray ? '#808080' : '#1f3a2c'; g.fillRect(0, 0, w, h); g.fillStyle = gray ? 'rgba(255,255,255,.25)' : 'rgba(255,230,170,.07)'; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 18, h);
  g.strokeStyle = gray ? 'rgba(255,255,255,.3)' : 'rgba(220,190,120,.12)'; g.lineWidth = 3; for (let y = 32; y < h; y += 128) for (let x = 32; x < w; x += 128) { g.beginPath(); g.moveTo(x, y - 20); g.quadraticCurveTo(x + 20, y, x, y + 20); g.quadraticCurveTo(x - 20, y, x, y - 20); g.stroke(); }
  noiseFill(g, w, h, 20000, 0.15, 52, gray ? '0,0,0' : '0,0,0', 2); }
const papers = [
  (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#c8202e'; g.fillRect(0, 0, w, h); g.fillStyle = gray ? '#e0e0e0' : '#f4efe6'; for (let x = -h; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 28, 0); g.lineTo(x + 28 + h, h); g.lineTo(x + h, h); g.fill(); } },
  (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#1d5b3a'; g.fillRect(0, 0, w, h); g.fillStyle = gray ? '#e0e0e0' : '#e8c766'; for (let y = 20; y < h; y += 46) for (let x = (y / 46 % 2) * 23 + 20; x < w; x += 46) { g.beginPath(); g.arc(x, y, 7, 0, 6.29); g.fill(); } },
  (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#c9a24a'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 8000, 0.6, 53, '255,240,190', 1.4); g.strokeStyle = gray ? '#fff' : '#fff8e6'; g.lineWidth = 3;
    for (let y = 50; y < h; y += 110) for (let x = 50; x < w; x += 110) for (let a = 0; a < 6; a++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a * 1.047) * 26, y + Math.sin(a * 1.047) * 26); g.stroke(); } },
  (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#22356e'; g.fillRect(0, 0, w, h); g.fillStyle = gray ? '#e0e0e0' : '#ffffff'; const r = rng(54); for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, s = 6 + r() * 10; g.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? s * 0.45 : s; g.lineTo(x + Math.cos(k * 0.628 - 1.57) * rr, y + Math.sin(k * 0.628 - 1.57) * rr); } g.fill(); } },
  (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#f2ede4'; g.fillRect(0, 0, w, h); g.strokeStyle = gray ? '#202020' : '#c8202e'; g.lineWidth = 10; for (let x = 0; x < w; x += 60) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } g.strokeStyle = gray ? '#404040' : '#1d5b3a'; g.lineWidth = 4; for (let y = 0; y < h; y += 60) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }];
const satin = (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#a5121f'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 3) { g.fillStyle = `rgba(255,255,255,${(Math.sin(x * 0.3) + 1) * (gray ? 0.12 : 0.05)})`; g.fillRect(x, 0, 2, h); } };
const glitter = (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#ffffff'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 30000, 1, 55, '255,255,255', 1.6); noiseFill(g, w, h, 30000, 0.7, 56, '0,0,0', 1.6); };
const skyNight = (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b1433'); gr.addColorStop(0.7, '#23386e'); gr.addColorStop(1, '#5a6fa0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#f4f0dc'; g.beginPath(); g.arc(w * 0.7, h * 0.22, 34, 0, 6.29); g.fill(); g.fillStyle = 'rgba(10,15,30,.95)'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 12) { const tr = (Math.floor(x / 60) % 2) ? 70 + (x % 60) * 1.2 : 70 + (60 - x % 60) * 1.2; g.lineTo(x, h - tr * 0.6); } g.lineTo(w, h); g.fill();
  g.fillStyle = '#dfe6f2'; g.fillRect(0, h * 0.94, w, h * 0.06); };

export function build() {
  const R = rng(97); const S = group([0, 0, 0]);
  // room: plank floor, wallpaper wall, window with a snowy night outside
  surface(pair(new THREE.PlaneGeometry(8, 6), new THREE.PlaneGeometry(8, 6), [0, 0, 0.4], S, { rot: [-Math.PI / 2, 0, 0], cast: false }), '#6b4429', 0.5, 0, planks, { cc: 0.5, bump: 2.5, rep: [3, 2.2] });
  surface(pair(new THREE.PlaneGeometry(8, 6), new THREE.PlaneGeometry(8, 6), [0, 3, -1.6], S, { cast: false }), '#1f3a2c', 0.85, 0, wallpaper, { bump: 2, rep: [4, 3] });
  const WX = 1.05, WY = 1.35; const skyT = canvasTex(512, 640, skyNight); const win = mesh(new THREE.PlaneGeometry(0.9, 1.15), new THREE.MeshBasicMaterial({ map: skyT, color: '#000', toneMapped: false }), [WX, WY, -1.59], S, { cast: false });
  const frame = []; [[0, 0.6, 1.02, 0.07], [0, -0.6, 1.02, 0.07], [-0.48, 0, 0.07, 1.26], [0.48, 0, 0.07, 1.26], [0, 0, 0.035, 1.16], [0, 0, 0.9, 0.035]].forEach(([x, y, w, h]) => frame.push(...pair(new THREE.BoxGeometry(w, h, 0.06), rbox(w, h, 0.06, 0.015, 3), [WX + x, WY + y, -1.57], S)));
  frame.push(...pair(new THREE.BoxGeometry(1.2, 0.05, 0.24), rbox(1.2, 0.05, 0.24, 0.015, 3), [WX, WY - 0.66, -1.48], S)); surface(frame, '#efe9dd', 0.45, 0, speckle, { size: 256, bump: 1, cc: 0.2 });
  const sillSnow = mesh(rbox(1.0, 0.06, 0.05, 0.025, 3), phys('#ffffff', 0.7, 0, { emissive: new THREE.Color('#9fb4ff'), emissiveIntensity: 0.08 }), [WX, WY - 0.6, -1.6], S); sillSnow.visible = false;
  // snow outside the window (simulation: falling flakes, clipped to the window)
  const flM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, toneMapped: false, depthWrite: false }); const NF = 500, fseed = []; for (let i = 0; i < NF; i++) fseed.push([R() * 0.86 - 0.43, R(), R() * 6.28, 0.6 + R() * 0.8]);
  const flakes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.006, 6), flM, NF); flakes.frustumCulled = false; S.add(flakes);
  // candles on the sill (subsurface wax)
  const candleS = surface([0, 1, 2].flatMap((i) => pair(new THREE.CylinderGeometry(0.045, 0.045, 0.12 + i * 0.05, 6), new THREE.CylinderGeometry(0.045, 0.045, 0.12 + i * 0.05, 48, 3), [WX - 0.35 + i * 0.1, WY - 0.62 + (0.12 + i * 0.05) / 2, -1.45], S)), '#efe6d2', 0.55, 0,
    (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#efe6d2'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 5000, 0.15, 57, '120,100,70', 1.5); }, { size: 256, bump: 1 });
  const flameT = canvasTex(128, 256, (g, w, h) => { g.filter = 'blur(3px)'; const gr = g.createRadialGradient(w / 2, h * 0.8, 0, w / 2, h * 0.6, h * 0.5); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(0.4, 'rgba(255,180,70,.9)'); gr.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, h * 0.1); g.quadraticCurveTo(w * 0.85, h * 0.7, w / 2, h * 0.95); g.quadraticCurveTo(w * 0.15, h * 0.7, w / 2, h * 0.1); g.fill(); });
  const cFlameM = new THREE.MeshBasicMaterial({ map: flameT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  [0, 1, 2].forEach((i) => mesh(new THREE.PlaneGeometry(0.04, 0.08), cFlameM, [WX - 0.35 + i * 0.1, WY - 0.62 + 0.12 + i * 0.05 + 0.04, -1.45], S, { cast: false }));
  const candleL = new THREE.PointLight('#ffb060', 0, 2.2, 1.6); candleL.position.set(WX - 0.25, WY - 0.4, -1.3); scene.add(candleL);
  // the tree: trunk + four cone tiers, then thousands of instanced needles
  const T = group([0, 0, -0.5], S); const tiers = [[0.25, 0.95, 0.78], [0.68, 1.35, 0.62], [1.08, 1.72, 0.46], [1.42, 2.08, 0.3]];
  const maxR = (h) => Math.max(0, ...tiers.map(([a, b, r]) => (h >= a && h <= b ? r * (b - h) / (b - a) : 0)));
  surface(pair(new THREE.CylinderGeometry(0.06, 0.08, 0.35, 6), new THREE.CylinderGeometry(0.06, 0.08, 0.35, 32), [0, 0.17, 0], T), '#4a3122', 0.9, 0, (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#4a3122'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 6000, 0.4, 58, gray ? '0,0,0' : '20,10,5', 2); }, { size: 256, bump: 3 });
  const coneS = surface(tiers.flatMap(([a, b, r]) => pair(new THREE.ConeGeometry(r, b - a, 6, 1, true), new THREE.ConeGeometry(r, b - a, 64, 6, true), [0, (a + b) / 2, 0], T)), '#1f4a2a', 0.8, 0, null, { side: THREE.DoubleSide });
  const sprigT = canvasTex(256, 512, (g, w, h) => { g.clearRect(0, 0, w, h); const r = rng(61); g.strokeStyle = '#6b4a2a'; g.lineWidth = 6; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 10); g.stroke();
    for (let y = h - 10; y > 14; y -= 7) for (const s of [-1, 1]) { const l = (w * 0.42) * (0.55 + 0.45 * (y / h)) * (0.8 + r() * 0.3); g.strokeStyle = `hsl(${125 + r() * 20},${45 + r() * 20}%,${26 + r() * 22}%)`; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w / 2 + s * l, y - l * 0.55); g.stroke(); } });
  const NN = 3400, nG = new THREE.PlaneGeometry(0.11, 0.22).rotateX(-Math.PI / 2).translate(0, 0, 0.09); const needleM = new THREE.MeshStandardMaterial({ map: sprigT, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6, envMapIntensity: 0 });
  const nseed = []; for (let i = 0; i < NN; i++) { const h = 0.28 + R() * 1.78, a = R() * 6.28, rr = maxR(h) * (0.74 + R() * 0.3); nseed.push([Math.cos(a) * rr, h, Math.sin(a) * rr, a, 0.6 + R() * 0.7]); }
  const tgt = new THREE.Vector3(); const needles = instanced(nG, needleM, NN, (d, i) => { const [x, y, z, a, s] = nseed[i]; d.position.set(x, y, z); tgt.set(x * 1.5, y - 0.18 - R() * 0.2, z * 1.5); d.lookAt(tgt.add(T.position)); d.scale.setScalar(s); }, T);
  needles.visible = false; needles.castShadow = false; needles.receiveShadow = false; const nTint = [new THREE.Color('#d8ecd8'), new THREE.Color('#b0d0b0'), new THREE.Color('#8fb08f')]; for (let i = 0; i < NN; i++) needles.setColorAt(i, nTint[i % 3]); needles.instanceColor.needsUpdate = true;
  // ornaments: 30 on the front of the tree; plastic -> glitter -> chrome / glass
  const ornCols = ['#c8202e', '#e8c766', '#2f6fd0', '#c8202e', '#e8e2f4', '#c9a24a']; const orns = []; const glitterS = [];
  for (let i = 0; i < 30; i++) { const h = 0.4 + (i / 30) * 1.5 + R() * 0.05, a = Math.PI / 2 + (R() - 0.5) * 2.4, rr = maxR(h) * 0.98 + 0.02, s = 0.04 + R() * 0.03; const kind = i % 3;
    const [m0, m1] = pair(new THREE.IcosahedronGeometry(s, 0), new THREE.SphereGeometry(s, 32, 20), [Math.cos(a) * rr, h, Math.sin(a) * rr], T); orns.push({ meshes: [m0, m1], kind, col: ornCols[i % 6] }); }
  const ornMats = ornCols.map((c) => ({ flat: phys(c, 0.4, 0), tex: phys(c, 0.35, 0.5, { map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.35)'; for (let y = 20; y < h; y += 40) g.fillRect(0, y, w, 12); }) }),
    glit: phys(c, 0.3, 0.7, { bumpMap: canvasTex(256, 256, glitter), bumpScale: 4, clearcoat: 0.6 }), chrome: phys(c, 0.08, 1, { clearcoat: 1 }),
    glass: new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.03, metalness: 0.1, transparent: true, opacity: 0.42, clearcoat: 1, iridescence: 0.5, depthWrite: false }) }));
  const ornMat = (o, st) => { const M = ornMats[ornCols.indexOf(o.col)]; if (st.glass && o.kind === 2) return M.glass; if (st.refl && o.kind === 1) return M.chrome; if (st.nrm) return M.glit; if (st.tex) return M.tex; if (st.pbr) return M.flat; return clay; };
  // star on top (extruded)
  const sh = new THREE.Shape(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? 0.045 : 0.11, a = Math.PI / 2 + k * Math.PI / 5; k ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  const starA = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }).center(), clay, [0, 2.16, 0], T), starB = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 4 }).center(), clay, [0, 2.16, 0], T); starB.visible = false; swaps.push([starA, starB]);
  const starM = phys('#e8c766', 0.2, 1, { clearcoat: 1, emissive: new THREE.Color('#ffd76a'), emissiveIntensity: 0 });
  // fairy lights spiraling around the tree (3 colors)
  const NL = 150, lightCols = ['#ffd38a', '#ff6a5a', '#7ad1ff']; const lightMats = lightCols.map(() => new THREE.MeshBasicMaterial({ color: '#333', toneMapped: false }));
  const fairy = lightCols.map((c, ci) => instanced(new THREE.SphereGeometry(0.012, 10, 8).scale(1, 1.3, 1), lightMats[ci], NL / 3, (d, i) => { const t = (i * 3 + ci) / NL, h = 0.32 + t * 1.72, a = t * 6.28 * 7 + 0.4, rr = maxR(h) + 0.015; d.position.set(Math.cos(a) * rr, h, Math.sin(a) * rr); }, T));
  fairy.forEach((m) => { m.castShadow = false; m.receiveShadow = false; }); const treeL = new THREE.PointLight('#ffb070', 0, 4, 1.4); treeL.position.set(0, 1.1, 0.2); scene.add(treeL);
  // tree skirt + presents with satin ribbons
  const skirtS = surface(pair(new THREE.RingGeometry(0.12, 0.95, 6, 1), new THREE.RingGeometry(0.12, 0.95, 64, 2), [0, 0.006, -0.5], S, { rot: [-Math.PI / 2, 0, 0], cast: false }), '#a5121f', 0.9, 0,
    (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#a5121f'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 40000, 0.25, 59, '255,255,255', 1.2); noiseFill(g, w, h, 40000, 0.3, 60, '0,0,0', 1.2); }, { size: 512, bump: 2 });
  const gifts = [[-0.48, 0.0, 0.34, 0.28, 0.3, 0.3], [0.5, -0.1, 0.4, 0.22, 0.28, -0.4], [-0.15, 0.25, 0.26, 0.2, 0.22, 0.15], [0.3, 0.32, 0.3, 0.16, 0.26, 0.5], [-0.62, 0.38, 0.22, 0.34, 0.2, -0.2]];
  const ribbonMeshes = []; const giftS = gifts.map(([x, z, w, h, d, ry], i) => { const G = group([x, 0, z], S); G.rotation.y = ry; const s = surface(pair(new THREE.BoxGeometry(w, h, d), rbox(w, h, d, 0.012, 3), [0, h / 2, 0], G), '#c8202e', 0.6, 0, papers[i], { size: 512, bump: 1.2 });
    ribbonMeshes.push(...pair(new THREE.BoxGeometry(w + 0.004, h + 0.004, 0.035), rbox(w + 0.004, h + 0.004, 0.035, 0.004, 2), [0, h / 2, 0], G), ...pair(new THREE.BoxGeometry(0.035, h + 0.004, d + 0.004), rbox(0.035, h + 0.004, d + 0.004, 0.004, 2), [0, h / 2, 0], G));
    ribbonMeshes.push(...pair(new THREE.TorusGeometry(0.035, 0.012, 4, 6), new THREE.TorusGeometry(0.035, 0.012, 12, 24), [0.03, h + 0.02, 0], G, { rot: [0, 0.5, 0.6] }), ...pair(new THREE.TorusGeometry(0.035, 0.012, 4, 6), new THREE.TorusGeometry(0.035, 0.012, 12, 24), [-0.03, h + 0.02, 0], G, { rot: [0, -0.5, -0.6] })); return s; });
  const ribbonS = surface(ribbonMeshes, '#a5121f', 0.35, 0, satin, { size: 256, bump: 0.6, cc: 0.4 });
  // contact AO, wall AO, moonlight shafts, warm haze, caustics
  const blobT = canvasTex(128, 128, blob); const aoM = new THREE.MeshBasicMaterial({ map: blobT, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  [[0, -0.5, 1.6], ...gifts.map(([x, z, w, h, d]) => [x, z, Math.max(w, d) * 1.6])].forEach(([x, z, s]) => mesh(new THREE.PlaneGeometry(s, s), aoM, [x, 0.01, z], S, { rot: [-Math.PI / 2, 0, 0], cast: false }));
  const wallAO = mesh(new THREE.PlaneGeometry(8, 0.5), new THREE.MeshBasicMaterial({ map: canvasTex(32, 128, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(0,0,0,.8)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), transparent: true, opacity: 0, depthWrite: false }), [0, 0.25, -1.595], S, { cast: false });
  const shaftT = canvasTex(256, 512, shaftPaint); const shaftM = new THREE.MeshBasicMaterial({ map: shaftT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, color: '#9fb6ff' });
  const shafts = [0, 1].map((i) => { const m = mesh(new THREE.PlaneGeometry(0.9, 2.6), shaftM, [WX - 0.2 - i * 0.1, 0.9, -0.95], S, { cast: false }); m.rotation.set(-0.85, 0.5 + i * 0.15, 0.3); return m; });
  const hazeT = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,170,90,.8)'); gr.addColorStop(1, 'rgba(255,120,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const hazeM = new THREE.MeshBasicMaterial({ map: hazeT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); [0, 1].forEach((i) => mesh(new THREE.PlaneGeometry(2.4 + i * 0.6, 2.8 + i * 0.6), hazeM, [0, 1.1, -0.6 + i * 0.4], S, { cast: false }));
  const caustT = canvasTex(512, 512, causticPaint); const caustM = new THREE.MeshBasicMaterial({ map: caustT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: new THREE.Color('#ffc08a').multiplyScalar(2) });
  const causts = [[0.15, 0.55, 0.5], [-0.35, 0.6, 0.4], [0.6, 0.45, 0.35]].map(([x, z, s]) => mesh(new THREE.PlaneGeometry(s, s), caustM, [x, 0.012, z], S, { rot: [-Math.PI / 2, 0, x], cast: false }));
  const dustM = new THREE.MeshBasicMaterial({ color: '#ffe2b8', transparent: true, opacity: 0, toneMapped: false, depthWrite: false }); const ND = 500, dseed = []; for (let i = 0; i < ND; i++) dseed.push([-1.2 + R() * 2.4, 0.1 + R() * 2.4, -1.4 + R() * 2.2, R() * 6.28, 0.4 + R()]);
  const dust = new THREE.InstancedMesh(new THREE.SphereGeometry(0.004, 6, 4), dustM, ND); dust.frustumCulled = false; scene.add(dust); const tmp = new THREE.Object3D();
  const starWorld = new THREE.Vector3(0, 2.16, -0.5);
  // the gift: Redlens box with a red ribbon cross
  const giftG = group([0.05, 0, 0.62], S); const box = redlensBox(0.5); giftG.add(box); const rbM = phys('#c8202e', 0.35, 0, { clearcoat: 0.6, sheen: 1, sheenColor: new THREE.Color('#ff8080') });
  mesh(new THREE.BoxGeometry(0.035, 0.28, 0.065), rbM, [0.15, 0.137, 0], giftG); [1, -1].forEach((s) => mesh(new THREE.TorusGeometry(0.04, 0.013, 12, 24), rbM, [0.15 + s * 0.035, 0.29, 0], giftG, { rot: [0, s * 0.4, s * 0.7] })); giftG.visible = false;

  key.castShadow = false;
  return { frame(f) {
    const on = (n, d = 10) => ramp(f, B[n], B[n] + d);
    const bev = f >= B.bevel, pbr = on('pbr', 6), inst = on('instancing', 18), tex = f >= B.procedural, nrm = f >= B.normal, refl = on('reflections', 14), gl = f >= B.glass, emis = on('emissive', 16), soft = f >= B.soft, ao = on('ambient', 12),
      sss = on('subsurface', 14), sheen = on('fabric', 12), vol = on('volumetric', 16), snow = on('snow', 16), caus = on('caustics', 14), dof = on('depth', 14), bloom = on('bloom', 14), flare = on('lens', 12), grain = on('film', 8), grade = on('color', 16);
    const tw = (i) => 0.75 + 0.25 * Math.sin(f * 0.21 + i * 1.7);
    swaps.forEach(([a, b]) => { a.visible = !bev; b.visible = bev; });
    const tier = pbr < 0.5 ? 0 : 1 + (tex ? 1 : 0) + (nrm ? 2 : 0); // normal maps also switch on roughness maps here
    for (const s of surfaces) { const m = s.v[Math.min(4, tier)]; s.meshes.forEach((x) => { x.material = m; }); if (m !== clay) { m.envMapIntensity = refl * 1.1; m.clearcoat = s.cc * Math.max(0.3, refl); } }
    // instancing: needles grow in from the tips; the solid cones darken to read as depth inside the tree
    needles.visible = inst > 0; needles.scale.setScalar(Math.max(0.001, ease.out(inst))); needleM.envMapIntensity = refl * 0.5;
    coneS.v.forEach((m) => { if (m !== clay) m.color.set('#1f4a2a').lerp(new THREE.Color('#0d2614'), inst); }); coneS.meshes.forEach((m) => m.scale.set(lerp(1, 0.74, inst), 1, lerp(1, 0.74, inst)));
    const st = { pbr: pbr > 0.5, tex, nrm, refl: refl > 0.3, glass: gl }; orns.forEach((o) => { const m = ornMat(o, st); o.meshes.forEach((x) => (x.material = m)); });
    Object.values(ornMats).forEach((M) => Object.values(M).forEach((m) => (m.envMapIntensity = 0.2 + refl)));
    starA.material = starB.material = pbr > 0.5 ? starM : clay; starM.envMapIntensity = refl; starM.emissiveIntensity = 1.4 * emis;
    candleS.v.forEach((m) => { if (m !== clay) { m.emissive = m.emissive || new THREE.Color(); m.emissive.set('#ff9a4a'); m.emissiveIntensity = 0.45 * sss; } });
    [skirtS, ribbonS].forEach((s) => s.v.forEach((m) => { if (m !== clay) { m.sheen = sheen; m.sheenRoughness = 0.3; m.sheenColor = new THREE.Color('#ffb0b8'); } }));
    // lighting: flat clay light, then a dark room lit by the tree, star, candles and moonlight
    hemi.color.set('#ffffff').lerp(new THREE.Color('#34406e'), emis); hemi.groundColor.set('#4a4d55'); hemi.intensity = lerp(1.6, 0.18, emis);
    const kk = ramp(f, B.gift, B.red + 6); key.color.set('#ffffff').lerp(new THREE.Color('#a9bcff'), emis).lerp(new THREE.Color('#ffd0a0'), kk);
    key.position.set(lerp(lerp(-1.6, 1.6, emis), 0.8, kk), lerp(2.8, 2.0, kk), lerp(lerp(2.2, -1.2, emis), 2.6, kk)); key.target.position.set(lerp(0, 0.05, kk), lerp(0.6, 0.2, kk), lerp(-0.4, 0.6, kk)); key.target.updateMatrixWorld(); key.angle = 0.9; key.penumbra = 0.85;
    key.intensity = lerp(26, 22, emis) + 45 * kk; key.castShadow = soft; key.shadow.radius = 7; key.shadow.bias = -0.0004;
    rim.position.set(-1.6, 1.6, 2.2); rim.target.position.set(0, 0.8, -0.5); rim.target.updateMatrixWorld(); rim.intensity = 8 * emis; rim.color.set('#ffb080');
    treeL.intensity = 6 * emis * (0.9 + 0.1 * Math.sin(f * 0.2)); candleL.intensity = 1.0 * emis; cFlameM.opacity = emis; win.material.color.setScalar(0.25 + 1.0 * emis);
    lightMats.forEach((m, ci) => m.color.set('#333').lerp(new THREE.Color(lightCols[ci]).multiplyScalar(1.8 * tw(ci)), emis));
    aoM.opacity = 0.75 * ao; wallAO.material.opacity = 0.6 * ao; shaftM.opacity = 0.22 * vol * (1 - 0.7 * kk); hazeM.opacity = 0.12 * vol;
    caustM.opacity = 0.7 * caus; causts.forEach((m, i) => (m.rotation.z = i + Math.sin(f * 0.02 + i) * 0.08));
    flM.opacity = snow; flakes.visible = snow > 0; sillSnow.visible = snow > 0; sillSnow.scale.set(1, Math.max(0.001, snow), 1); dustM.opacity = 0.6 * Math.max(vol, 0); dust.visible = vol > 0;
    if (snow > 0) { for (let i = 0; i < NF; i++) { const [x, p, a, sp] = fseed[i]; const t = (p + f * 0.004 * sp) % 1; tmp.position.set(WX + x + Math.sin(t * 8 + a) * 0.02, WY + 0.55 - t * 1.1, -1.585); tmp.scale.setScalar(0.7 + (i % 4) * 0.25); tmp.rotation.set(0, 0, 0); tmp.updateMatrix(); flakes.setMatrixAt(i, tmp.matrix); } flakes.instanceMatrix.needsUpdate = true; }
    if (vol > 0) { for (let i = 0; i < ND; i++) { const [x, y, z, p0, sp] = dseed[i]; tmp.position.set(x + Math.sin(f * 0.01 * sp + p0) * 0.15, y + ((f * 0.0015 * sp) % 0.3) - 0.15, z + Math.cos(f * 0.008 * sp + p0) * 0.1); tmp.scale.setScalar(0.6 + (i % 5) * 0.25); tmp.updateMatrix(); dust.setMatrixAt(i, tmp.matrix); } dust.instanceMatrix.needsUpdate = true; }
    giftG.visible = f >= B.red - 4; if (giftG.visible) giftG.scale.setScalar(Math.max(0.001, Math.min(1.04, ease.back(ramp(f, B.red - 4, B.red + 10)))));
    // camera: wide, then holds on what each keyword changes, then back out, then down to the gift
    const hold = (a, b, p, l) => [[B[a] + 10, p, l], [B[b] - 6, p, l]];
    const K = [[0, [0, 1.15, 4.6], [0, 1.0, -0.5]], [B.instancing - 4, [0, 1.15, 4.2], [0, 1.0, -0.5]], ...hold('instancing', 'procedural', [0.45, 1.35, 1.1], [0.05, 1.2, -0.5]),
      ...hold('procedural', 'normal', [0.35, 0.55, 1.5], [0.1, 0.2, -0.05]), ...hold('normal', 'reflections', [-0.25, 1.05, 1.0], [-0.2, 1.0, -0.4]), ...hold('reflections', 'glass', [0.2, 1.45, 1.1], [0.1, 1.38, -0.4]),
      ...hold('glass', 'emissive', [-0.05, 0.8, 0.95], [-0.12, 0.75, -0.3]), ...hold('emissive', 'ambient', [0, 1.15, 4.2], [0, 1.05, -0.5]), ...hold('ambient', 'subsurface', [0.25, 0.55, 2.0], [0, 0.2, -0.3]),
      ...hold('subsurface', 'fabric', [0.95, 0.95, -0.2], [0.85, 0.85, -1.5]), ...hold('fabric', 'volumetric', [-0.35, 0.5, 1.3], [-0.3, 0.12, -0.1]), ...hold('volumetric', 'snow', [0.4, 1.2, 3.6], [0.4, 1.0, -0.8]),
      ...hold('snow', 'caustics', [0.95, 1.35, -0.4], [1.05, 1.3, -1.6]), ...hold('caustics', 'depth', [0.3, 0.9, 1.95], [0.1, 0.0, 0.5]), [B.depth + 12, [0.15, 1.05, 3.4], [0, 0.95, -0.5]],
      [B.same, [0, 1.1, 4.2], [0, 1.0, -0.5]], [B.gift + 4, [0, 1.1, 4.2], [0, 1.0, -0.5]], [B.temp + 10, [0.05, 0.78, 2.9], [0.05, 0.34, 0.5]]];
    let ki = 0; while (ki < K.length - 2 && f >= K[ki + 1][0]) ki++; const [f0, p0, l0] = K[ki], [f1, p1, l1] = K[ki + 1]; const kt = ease.io(clamp((f - f0) / Math.max(1, f1 - f0)));
    const pos = lerp3(p0, p1, kt), look = lerp3(l0, l1, kt); const ek = ramp(f, B.gift, B.temp + 10);
    const sway = Math.sin(f * 0.011) * 0.03 * (1 - ek); setCam([pos[0] + sway, pos[1] + Math.sin(f * 0.017) * 0.01, pos[2]], look, 38);
    let flareFx = null; if (flare > 0) { camera.updateMatrixWorld(); const v = starWorld.clone().project(camera); flareFx = { x: (v.x + 1) / 2, y: (1 - v.y) / 2, k: flare * 0.8 * (1 - ramp(f, B.gift, B.red)) }; }
    let step = null; STEPS.forEach(([n, label], i) => { const nxt = i < STEPS.length - 1 ? B[STEPS[i + 1][0]] : B.same; if (f >= B[n] && f < nxt) step = { t: ramp(f, B[n], B[n] + 6), label, n: i + 1, of: 20, y: 250 }; });
    if (f >= B.gift && f < B.temp + 6) step = { t: ramp(f, B.gift, B.gift + 8) * (1 - ramp(f, B.temp - 4, B.temp + 6)), label: 'The Best Gift', y: 250 };
    const dofK = dof * (1 - ramp(f, B.gift, B.red));
    return { step, fx: { bloom: bloom * 0.75, vignette: grade, dof: dofK, focusY: 0.52, focusR: 0.22, grade, grain: grain * 0.7, flare: flareFx } };
  } };
}
