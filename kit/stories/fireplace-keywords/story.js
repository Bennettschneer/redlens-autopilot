// engine: studio  —  "What if you asked AI for a phone by the fireplace?" Twenty rendering keywords, one at a time, every surface detailed.
// No presenter. Then keyword 21: Redlens.
import { THREE, scene, camera, key, rim, hemi, phys, mesh, group, rbox, canvasTex, instanced, rng, phone, redlensBox, setCam, ease, ramp, lerp, lerp3, clamp } from '../../web/studio.js';

const WORDS = await (await fetch(new URL('./words.json', import.meta.url))).json();
const low = WORDS.map((w) => w.w.toLowerCase().replace(/[^a-z0-9'-]/g, ''));
const at = (w, after = 0, off = -2) => { const i = low.indexOf(w, after); if (i < 0) throw new Error('word ' + w); return Math.max(0, Math.round(WORDS[i].s * 30) + off); };
const iB = low.indexOf('bevel');
const STEPS = [['bevel', 'Bevel + Subdivision'], ['pbr', 'PBR Materials'], ['procedural', 'Procedural Textures'], ['normal', 'Normal Maps'], ['roughness', 'Roughness Maps'], ['reflections', 'Reflections'], ['glass', 'Glass Transmission'],
  ['emissive', 'Emissive Lighting'], ['soft', 'Soft Shadows'], ['ambient', 'Ambient Occlusion'], ['subsurface', 'Subsurface Scattering'], ['fabric', 'Fabric Sheen'], ['volumetric', 'Volumetric Light'], ['particles', 'Particles'], ['caustics', 'Caustics'],
  ['depth', 'Depth of Field'], ['bloom', 'Bloom'], ['lens', 'Lens Flare'], ['film', 'Film Grain'], ['color', 'Color Grading']];
export const B = {}; STEPS.forEach(([w]) => (B[w] = at(w, iB)));
Object.assign(B, { add: at('now'), same: at('same'), ten: at('keyword', low.indexOf('same')), red: at('redlens', 0, 0), temp: at('screen', low.indexOf('redlens')) });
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

// ---------- fireplace-only painters ----------
function brick(g, w, h, gray) { const r = rng(41); g.fillStyle = gray ? '#303030' : '#2a1d18'; g.fillRect(0, 0, w, h); const bw = 128, bh = 48;
  for (let y = 0, row = 0; y < h; y += bh, row++) for (let x = -(row % 2) * bw / 2; x < w; x += bw) { const v = r(); g.fillStyle = gray ? `rgb(${170 + v * 60},${170 + v * 60},${170 + v * 60})` : `rgb(${120 + v * 50},${52 + v * 22},${38 + v * 14})`; g.fillRect(x + 4, y + 4, bw - 8, bh - 8);
    for (let k = 0; k < 40; k++) { g.fillStyle = gray ? `rgba(0,0,0,${r() * 0.3})` : `rgba(40,15,10,${r() * 0.35})`; g.fillRect(x + 4 + r() * (bw - 10), y + 4 + r() * (bh - 10), 2 + r() * 4, 2 + r() * 3); } }
  noiseFill(g, w, h, 12000, gray ? 0.2 : 0.12, 42, gray ? '0,0,0' : '20,10,8', 2); }
function knit(g, w, h, gray) { g.fillStyle = gray ? '#808080' : '#b3263a'; g.fillRect(0, 0, w, h); const cw = 24, ch = 32;
  for (let y = 0; y < h; y += ch) for (let x = 0; x < w; x += cw) { for (const s of [-1, 1]) { g.save(); g.translate(x + cw / 2 + s * 5, y + ch / 2); g.rotate(s * 0.45);
    const gr = g.createLinearGradient(-6, 0, 6, 0); gr.addColorStop(0, gray ? '#404040' : '#7d1426'); gr.addColorStop(0.5, gray ? '#e0e0e0' : '#e0485a'); gr.addColorStop(1, gray ? '#404040' : '#7d1426'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, 6, 15, 0, 0, 6.29); g.fill(); g.restore(); } }
  for (let y = 5 * ch; y < 7 * ch; y += ch) { g.fillStyle = gray ? 'rgba(255,255,255,.25)' : 'rgba(255,240,230,.55)'; g.fillRect(0, y + 2, w, ch - 4); } noiseFill(g, w, h, 8000, 0.15, 43, '255,255,255', 1.2); }
const wax = (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#efe6d2'; g.fillRect(0, 0, w, h); const r = rng(44); for (let i = 0; i < 30; i++) { g.strokeStyle = gray ? 'rgba(255,255,255,.4)' : 'rgba(255,255,245,.6)'; g.lineWidth = 6 + r() * 10; const x = r() * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 8, 40 + r() * 140); g.stroke(); } noiseFill(g, w, h, 5000, 0.12, 45, '120,100,70', 1.5); };
const bark = (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#4a3122'; g.fillRect(0, 0, w, h); const r = rng(46); for (let i = 0; i < 220; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? '0,0,0' : '200,170,140'},${0.15 + r() * 0.3})`; g.lineWidth = 1 + r() * 4; const x = r() * w; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y < h; y += 20) g.lineTo(x + Math.sin(y * 0.05 + i) * 6, y); g.stroke(); } };
function flamePaint(g, w, h) { g.clearRect(0, 0, w, h); g.filter = 'blur(5px)'; const r = rng(47); for (let i = 0; i < 14; i++) { const cx = w * (0.2 + r() * 0.6), hh = h * (0.5 + r() * 0.45), ww = w * (0.12 + r() * 0.12);
  const gr = g.createRadialGradient(cx, h, 0, cx, h - hh * 0.3, hh); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(0.25, 'rgba(255,190,70,.95)'); gr.addColorStop(0.6, 'rgba(255,90,20,.6)'); gr.addColorStop(1, 'rgba(255,40,0,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(cx - ww, h); g.quadraticCurveTo(cx - ww * 0.9, h - hh * 0.5, cx, h - hh); g.quadraticCurveTo(cx + ww * 0.9, h - hh * 0.5, cx + ww, h); g.fill(); } g.filter = 'none'; }

export function build() {
  const R = rng(93); const S = group([0, 0, 0]);
  // wooden side table + brick fireplace wall + firebox + mantel
  surface(pair(new THREE.BoxGeometry(2.8, 1.9, 0.12), rbox(2.8, 1.9, 0.12, 0.05, 4), [0, -0.06, 0], S, { rot: [-Math.PI / 2, 0, 0] }), '#6b4429', 0.45, 0, woodPaint, { cc: 0.6, bump: 2.5, rep: [1.2, 1] });
  surface(pair(new THREE.PlaneGeometry(8, 6), new THREE.PlaneGeometry(8, 6), [0, 2, -1.15], S, { cast: false }), '#7a3a2a', 0.85, 0, brick, { bump: 6, rep: [5, 4] });
  const FX = 0.62, FY = 0.62; mesh(new THREE.PlaneGeometry(0.9, 0.7), new THREE.MeshBasicMaterial({ color: '#0a0605' }), [FX, FY, -1.14], S, { cast: false });
  surface([...pair(new THREE.BoxGeometry(1.4, 0.1, 0.22), rbox(1.4, 0.1, 0.22, 0.03, 3), [FX, 1.08, -1.04], S), ...pair(new THREE.BoxGeometry(0.12, 0.8, 0.12), rbox(0.12, 0.8, 0.12, 0.03, 3), [FX - 0.52, 0.62, -1.09], S), ...pair(new THREE.BoxGeometry(0.12, 0.8, 0.12), rbox(0.12, 0.8, 0.12, 0.03, 3), [FX + 0.52, 0.62, -1.09], S)],
    '#e9e4da', 0.5, 0, speckle, { size: 512, bump: 1.2, cc: 0.2 });
  // logs + flames + ember bed
  const logs = []; [[-0.18, 0.32, 0.3], [0.16, 0.3, -0.3], [0, 0.38, 0.05]].forEach(([x, y, a]) => logs.push(...pair(new THREE.CylinderGeometry(0.05, 0.055, 0.5, 6), new THREE.CylinderGeometry(0.05, 0.055, 0.5, 32), [FX + x, y, -1.05], S, { rot: [0, a, Math.PI / 2] })));
  surface(logs, '#4a3122', 0.9, 0, bark, { size: 256, bump: 4 });
  const flameT = canvasTex(256, 256, flamePaint); const flameM = new THREE.MeshBasicMaterial({ map: flameT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const flames = [0, 1, 2].map((i) => mesh(new THREE.PlaneGeometry(0.55, 0.5), flameM, [FX + (i - 1) * 0.08, 0.6, -1.03 + i * 0.01], S, { rot: [0, (i - 1) * 0.5, 0], cast: false }));
  const emberBed = mesh(new THREE.PlaneGeometry(0.7, 0.12), new THREE.MeshBasicMaterial({ color: '#000', toneMapped: false }), [FX, 0.29, -1.08], S, { rot: [-1.2, 0, 0], cast: false });
  const fireL = new THREE.PointLight('#ff8a3a', 0, 5, 1.3); fireL.position.set(FX, 0.65, -0.8); scene.add(fireL);
  // string lights across the wall (24 bulbs on a wire)
  const wire = new THREE.CatmullRomCurve3([[-1.3, 1.75, -1.12], [-0.6, 1.55, -1.12], [0.1, 1.7, -1.12], [0.8, 1.52, -1.12], [1.4, 1.72, -1.12]].map((p) => new THREE.Vector3(...p)));
  mesh(new THREE.TubeGeometry(wire, 80, 0.004, 5), phys('#1d2a1d', 0.5), [0, 0, 0], S, { cast: false });
  const bulbCols = ['#ffcf7a', '#ff7a6a', '#7ad1ff', '#9dff8a', '#ffd86a']; const bulbM = bulbCols.map((c) => new THREE.MeshBasicMaterial({ color: '#222', toneMapped: false }));
  const bulbs = []; for (let i = 0; i < 24; i++) { const p = wire.getPoint(i / 23); bulbs.push(mesh(new THREE.SphereGeometry(0.018, 16, 10).scale(1, 1.4, 1), bulbM[i % 5], [p.x, p.y - 0.03, p.z + 0.01], S, { cast: false })); }
  // pillar candle (subsurface wax) with a little flame
  const Cn = group([-0.62, 0, -0.45], S);
  const candleS = surface(pair(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 6), new THREE.CylinderGeometry(0.11, 0.11, 0.42, 64, 4), [0, 0.21, 0], Cn), '#efe6d2', 0.55, 0, wax, { size: 256, bump: 1 });
  surface(pair(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 6), new THREE.CylinderGeometry(0.17, 0.17, 0.02, 64), [0, 0.01, 0], Cn), '#c9a15a', 0.3, 1, brushed, { size: 256, bump: 0.4 });
  const cFlameM = new THREE.MeshBasicMaterial({ map: flameT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const cFlame = [0, 1].map((i) => mesh(new THREE.PlaneGeometry(0.06, 0.1), cFlameM, [0, 0.48, 0], Cn, { rot: [0, i * 1.57, 0], cast: false }));
  const candleL = new THREE.PointLight('#ffb060', 0, 2, 1.6); candleL.position.set(-0.62, 0.55, -0.45); scene.add(candleL);
  const pine = instanced(new THREE.CylinderGeometry(0.003, 0.003, 0.05, 4), phys('#2f5a34', 0.6), 160, (d, i) => { const t = i / 160, a = i * 2.4; d.position.set(-0.9 + t * 0.55, 0.02, -0.25 + Math.sin(t * 5) * 0.04 + Math.cos(a) * 0.03); d.rotation.set(Math.PI / 2, 0, a); }, S); pine.visible = false;
  // knit blanket folded on the table (fabric sheen)
  const knitS = surface([...pair(new THREE.BoxGeometry(1.1, 0.55, 0.06), rbox(1.1, 0.55, 0.06, 0.03, 4), [-0.28, 0.03, 0.42], S, { rot: [-Math.PI / 2, 0, 0.08] }), ...pair(new THREE.BoxGeometry(1.0, 0.5, 0.06), rbox(1.0, 0.5, 0.06, 0.03, 4), [-0.3, 0.09, 0.43], S, { rot: [-Math.PI / 2, 0, 0.12] })],
    '#b3263a', 0.9, 0, knit, { size: 512, bump: 3, rep: [3, 1.5] });
  // cocoa mug with marshmallows
  const C = group([0.84, 0, 0.55], S);
  surface([...pair(new THREE.CylinderGeometry(0.13, 0.12, 0.22, 6, 1, true), new THREE.CylinderGeometry(0.13, 0.12, 0.22, 64, 1, true), [0, 0.11, 0], C), ...pair(new THREE.TorusGeometry(0.06, 0.016, 4, 6, Math.PI), new THREE.TorusGeometry(0.06, 0.016, 16, 32, Math.PI), [0.13, 0.12, 0], C, { rot: [0, 0, -Math.PI / 2] }), ...pair(new THREE.CylinderGeometry(0.12, 0.12, 0.01, 6), new THREE.CylinderGeometry(0.12, 0.12, 0.01, 48), [0, 0.005, 0], C)],
    '#2f5a40', 0.25, 0, (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#2f5a40'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 6000, 0.5, 48, gray ? '255,255,255' : '200,230,210', 1.8); }, { size: 512, bump: 0.8, cc: 1, side: THREE.DoubleSide });
  const cocoaM = [clay, phys('#4a2414', 0.25, 0, { clearcoat: 0.8 })]; const cocoa = mesh(new THREE.CircleGeometry(0.122, 48), clay, [0, 0.2, 0], C, { rot: [-Math.PI / 2, 0, 0], cast: false });
  const mallows = instanced(rbox(0.04, 0.04, 0.035, 0.012, 3), phys('#fbf6ee', 0.7), 9, (d, i) => { const a = i * 2.1, rr = 0.03 + (i % 3) * 0.025; d.position.set(Math.cos(a) * rr, 0.212, Math.sin(a) * rr); d.rotation.set(R() * 0.6, R() * 3, R() * 0.6); }, C); mallows.visible = false;
  const steamT = canvasTex(128, 512, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 3; i++) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 16; g.beginPath(); for (let y = h; y > 0; y -= 8) g.lineTo(w / 2 + Math.sin(y * 0.03 + i * 2) * 26, y); g.stroke(); }
    g.globalCompositeOperation = 'destination-in'; const m = g.createLinearGradient(0, h, 0, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(0.2, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, w, h); });
  steamT.wrapT = THREE.RepeatWrapping; const steamM = new THREE.MeshBasicMaterial({ map: steamT, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }); const steam = [0, 1].map((i) => mesh(new THREE.PlaneGeometry(0.16, 0.5), steamM, [0, 0.47, 0], C, { rot: [0, i * 1.57, 0], cast: false }));
  // glass ornament (transmission) with a metal cap + caustic
  const O = group([0.56, 0.13, 0.08], S);
  const glassM = new THREE.MeshPhysicalMaterial({ color: '#ffe0e6', roughness: 0.03, transmission: 1, thickness: 0.08, ior: 1.5, clearcoat: 1, iridescence: 0.6, envMapIntensity: 0 });
  const glassPBR = phys('#d9b3bb', 0.3, 0, { transparent: true, opacity: 0.75 });
  const orn = pair(new THREE.IcosahedronGeometry(0.13, 0), new THREE.SphereGeometry(0.13, 64, 40), [0, 0, 0], O);
  surface(pair(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 6), new THREE.CylinderGeometry(0.03, 0.03, 0.04, 32), [0, 0.14, 0], O), '#d9b45a', 0.25, 1, brushed, { size: 128, bump: 0.4 });
  const innerStar = mesh(new THREE.OctahedronGeometry(0.04, 0), new THREE.MeshBasicMaterial({ color: '#000', toneMapped: false }), [0, 0, 0], O, { cast: false });
  const caustT = canvasTex(512, 512, causticPaint); const caustM = new THREE.MeshBasicMaterial({ map: caustT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: new THREE.Color('#ffb4a0').multiplyScalar(2.2) });
  const caust = mesh(new THREE.PlaneGeometry(0.42, 0.42), caustM, [0.5, 0.004, 0.32], S, { rot: [-Math.PI / 2, 0, 0], cast: false });
  // phone on a brushed stand + braided cable
  surface([...pair(new THREE.BoxGeometry(0.5, 0.4, 0.06), rbox(0.5, 0.4, 0.06, 0.03, 3), [0.1, 0.03, -0.1], S, { rot: [-Math.PI / 2, 0, 0] }), ...pair(new THREE.BoxGeometry(0.42, 0.5, 0.05), rbox(0.42, 0.5, 0.05, 0.03, 3), [0.1, 0.26, -0.22], S, { rot: [-0.32, 0, 0] })], '#b9bcc2', 0.3, 1, brushed, { size: 512, bump: 0.5 });
  const curve = new THREE.CatmullRomCurve3([[0.1, 0.05, -0.3], [0.15, 0.012, -0.5], [-0.2, 0.012, -0.62], [-0.45, 0.012, -0.3], [-0.95, 0.012, -0.2]].map((p) => new THREE.Vector3(...p)));
  const braid = (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#e9e9ec'; g.fillRect(0, 0, w, h); g.strokeStyle = gray ? 'rgba(0,0,0,.6)' : 'rgba(120,120,130,.6)'; g.lineWidth = 3; for (let x = -h; x < w; x += 10) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h, h); g.stroke(); g.beginPath(); g.moveTo(x + h, 0); g.lineTo(x, h); g.stroke(); } };
  surface(pair(new THREE.TubeGeometry(curve, 24, 0.009, 3), new THREE.TubeGeometry(curve, 160, 0.009, 12), [0, 0, 0], S), '#e9e9ec', 0.6, 0, braid, { size: 256, bump: 2, rep: [40, 1] });
  const ph = phone({ draw: feed }); ph.scale.setScalar(0.52); ph.position.set(0.1, 0.6, -0.1); ph.rotation.x = -0.3; S.add(ph);
  const scr = ph.userData.scr; let scrMesh = null; ph.traverse((m) => { if (m.isMesh && m.material.map === scr) scrMesh = m; }); scrMesh.material.color.setScalar(0);
  const phoneBody = []; ph.children.forEach((m) => { if (m.isMesh && m !== scrMesh) phoneBody.push({ m, real: m.material }); });
  // contact AO + wall AO
  const blobT = canvasTex(128, 128, blob); const aoM = new THREE.MeshBasicMaterial({ map: blobT, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  [[0.84, 0.55, 0.45], [0.56, 0.08, 0.32], [-0.62, -0.45, 0.45], [0.1, -0.12, 0.7], [-0.28, 0.42, 1.25]].forEach(([x, z, s]) => mesh(new THREE.PlaneGeometry(s, s * (s > 1 ? 0.55 : 1)), aoM, [x, 0.002, z], S, { rot: [-Math.PI / 2, 0, 0], cast: false }));
  const wallAO = mesh(new THREE.PlaneGeometry(3, 0.5), new THREE.MeshBasicMaterial({ map: canvasTex(32, 128, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(0,0,0,.8)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), transparent: true, opacity: 0, depthWrite: false }), [0, 0.25, -1.145], S, { cast: false });
  // volumetric warm haze from the fire
  const hazeT = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h * 0.75, 0, w / 2, h * 0.75, w * 0.55); gr.addColorStop(0, 'rgba(255,150,70,.9)'); gr.addColorStop(0.5, 'rgba(255,110,40,.3)'); gr.addColorStop(1, 'rgba(255,90,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const hazeM = new THREE.MeshBasicMaterial({ map: hazeT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const haze = [0, 1, 2].map((i) => mesh(new THREE.PlaneGeometry(1.8 + i * 0.4, 1.6 + i * 0.3), hazeM, [FX - 0.05, 0.75, -0.9 + i * 0.3], S, { cast: false }));
  // embers rising from the fire + floating dust
  const embM = new THREE.MeshBasicMaterial({ color: '#ffae5a', transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
  const NE = 260, eseed = []; for (let i = 0; i < NE; i++) eseed.push([FX + (R() - 0.5) * 0.5, -1.02 + R() * 0.2, R(), 0.5 + R(), R() * 6.28]);
  const embers = new THREE.InstancedMesh(new THREE.SphereGeometry(0.006, 6, 4), embM, NE); embers.frustumCulled = false; scene.add(embers);
  const dustM = new THREE.MeshBasicMaterial({ color: '#ffd9a8', transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
  const ND = 600, dseed = []; for (let i = 0; i < ND; i++) dseed.push([-1.0 + R() * 2.0, 0.1 + R() * 2.1, -1.0 + R() * 1.7, R() * 6.28, 0.4 + R()]);
  const dust = new THREE.InstancedMesh(new THREE.SphereGeometry(0.004, 6, 4), dustM, ND); dust.frustumCulled = false; scene.add(dust); const tmp = new THREE.Object3D();
  const fireWorld = new THREE.Vector3(FX, 0.55, -1.05);
  const box = redlensBox(0.52); box.position.set(0.1, 0, 0.86); box.rotation.y = 0.03; S.add(box); box.visible = false;

  key.castShadow = false;
  return { frame(f) {
    const on = (n, d = 10) => ramp(f, B[n], B[n] + d);
    const bev = f >= B.bevel, pbr = on('pbr', 6), tex = f >= B.procedural, nrm = f >= B.normal, rgh = f >= B.roughness, refl = on('reflections', 14), gl = f >= B.glass, emis = on('emissive', 16), soft = f >= B.soft, ao = on('ambient', 12),
      sss = on('subsurface', 14), sheen = on('fabric', 12), vol = on('volumetric', 16), part = on('particles', 20), caus = on('caustics', 14), dof = on('depth', 14), bloom = on('bloom', 14), flare = on('lens', 12), grain = on('film', 8), grade = on('color', 16);
    const flick = 0.85 + 0.1 * Math.sin(f * 0.53) + 0.06 * Math.sin(f * 1.37 + 1) + 0.04 * Math.sin(f * 2.9);
    swaps.forEach(([a, b]) => { a.visible = !bev; b.visible = bev; });
    const tier = pbr < 0.5 ? 0 : 1 + (tex ? 1 : 0) + (nrm ? 1 : 0) + (rgh ? 1 : 0);
    for (const s of surfaces) { const m = s.v[tier]; s.meshes.forEach((x) => { x.material = m; }); if (m !== clay) { m.envMapIntensity = refl * 1.1; m.clearcoat = s.cc * Math.max(0.3, refl); } }
    // subsurface: wax glows from inside; sheen: knit picks up a soft velvet edge
    candleS.v.forEach((m) => { if (m !== clay) { m.emissive = m.emissive || new THREE.Color(); m.emissive.set('#ff9a4a'); m.emissiveIntensity = 0.35 * sss * flick; } });
    knitS.v.forEach((m) => { if (m !== clay) { m.sheen = sheen; m.sheenRoughness = 0.35; m.sheenColor = new THREE.Color('#ffc0c8'); } });
    pine.visible = mallows.visible = tex; cocoa.material = cocoaM[pbr > 0.5 ? 1 : 0]; cocoaM[1].envMapIntensity = refl;
    orn.forEach((m) => { m.material = gl ? glassM : pbr > 0.5 ? glassPBR : clay; }); glassM.envMapIntensity = glassPBR.envMapIntensity = 0.3 + refl;
    phoneBody.forEach(({ m, real }) => { m.material = pbr > 0.5 ? real : clay; real.envMapIntensity = 0.2 + refl; });
    // lighting: flat clay light, then a dark room lit by the fire, candle, string lights and screen
    hemi.color.set('#ffffff').lerp(new THREE.Color('#3a3f66'), emis); hemi.groundColor.set('#4a4d55'); hemi.intensity = lerp(1.6, 0.16, emis);
    const kk = ramp(f, B.temp - 6, B.temp + 6); key.color.set('#ffffff').lerp(new THREE.Color('#ff9a50'), emis);
    key.position.set(lerp(lerp(-1.4, 0.9, emis), 0.9, kk), lerp(2.4, 2.0, kk), lerp(lerp(1.6, -0.9, emis), 2.6, kk)); key.target.position.set(lerp(0, 0.1, kk), 0.15, lerp(0.2, 0.8, kk)); key.target.updateMatrixWorld(); key.angle = 0.85; key.penumbra = 0.85;
    key.intensity = lerp(24, 30 * flick, emis) + 40 * kk; key.castShadow = soft; key.shadow.radius = 7; key.shadow.bias = -0.0004;
    rim.position.set(-1.4, 1.4, 2.4); rim.target.position.set(0, 0.4, 0); rim.target.updateMatrixWorld(); rim.intensity = 10 * emis; rim.color.set('#8fa0ff');
    fireL.intensity = 7 * emis * flick; candleL.intensity = 1.2 * emis * flick; flameM.opacity = emis * flick; cFlameM.opacity = emis; flames.forEach((m, i) => { m.scale.y = 0.85 + 0.25 * Math.sin(f * (0.4 + i * 0.13) + i); });
    emberBed.material.color.set('#000').lerp(new THREE.Color('#ff5a1a'), emis * flick); innerStar.material.color.set('#000').lerp(new THREE.Color('#ffd27a'), emis).multiplyScalar(1.5);
    bulbs.forEach((b, i) => { const c = new THREE.Color(bulbCols[i % 5]); b.material.color.set('#222').lerp(c.multiplyScalar(1.6), emis); }); scrMesh.material.color.setScalar(1.15 * emis);
    aoM.opacity = 0.75 * ao; wallAO.material.opacity = 0.6 * ao; hazeM.opacity = 0.18 * vol * flick * (1 - 0.6 * kk);
    dustM.opacity = 0.7 * part; dust.visible = embers.visible = part > 0; embM.opacity = part; steamM.opacity = 0.45 * part; steamT.offset.y = -f * 0.004; steam.forEach((m, i) => (m.rotation.y = i * 1.57 + f * 0.004));
    caustM.opacity = 0.9 * caus * flick; caust.rotation.z = Math.sin(f * 0.02) * 0.06;
    if (part > 0) { for (let i = 0; i < ND; i++) { const [x, y, z, p0, sp] = dseed[i]; tmp.position.set(x + Math.sin(f * 0.01 * sp + p0) * 0.15, y + ((f * 0.0015 * sp) % 0.3) - 0.15, z + Math.cos(f * 0.008 * sp + p0) * 0.1); tmp.scale.setScalar(0.6 + (i % 5) * 0.25); tmp.updateMatrix(); dust.setMatrixAt(i, tmp.matrix); } dust.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NE; i++) { const [x, z, p, sp, a] = eseed[i]; const t = (p + f * 0.006 * sp) % 1; tmp.position.set(x + Math.sin(t * 9 + a) * 0.08, 0.45 + t * 1.1, z + t * 0.25); tmp.scale.setScalar((1 - t) * 1.6); tmp.updateMatrix(); embers.setMatrixAt(i, tmp.matrix); } embers.instanceMatrix.needsUpdate = true; }
    if (f >= B.ten - 4) ph.setGlass(1 - ease.in(ramp(f, Math.max(B.ten - 4, B.red - 24), B.red - 2))); else ph.setGlass(null);
    box.visible = f >= B.temp; if (box.visible) box.scale.setScalar(Math.max(0.001, Math.min(1.04, ease.back(ramp(f, B.temp, B.temp + 12)))));
    // camera: wide, then holds on what each keyword changes, then back out, then the phone + box
    const hold = (a, b, p, l) => [[B[a] + 10, p, l], [B[b] - 6, p, l]];
    const K = [[0, [-0.5, 1.55, 5.0], [0, 0.78, -0.1]], [B.procedural - 6, [-0.1, 1.12, 3.7], [0.05, 0.52, 0]],
      ...hold('procedural', 'normal', [-0.3, 0.62, 1.7], [-0.28, 0.05, 0.35]), ...hold('normal', 'roughness', [0.55, 0.95, 1.0], [0.62, 0.7, -1.1]), ...hold('roughness', 'reflections', [0.45, 0.42, 1.25], [0.3, 0.02, 0.15]),
      ...hold('reflections', 'glass', [0.92, 0.5, 1.85], [0.84, 0.15, 0.55]), ...hold('glass', 'emissive', [0.64, 0.3, 0.95], [0.56, 0.13, 0.08]), ...hold('emissive', 'ambient', [0.4, 1.0, 3.0], [0.3, 0.6, -0.4]),
      ...hold('ambient', 'subsurface', [0.2, 0.62, 1.9], [0.2, 0.1, 0.0]), ...hold('subsurface', 'fabric', [-0.4, 0.7, 1.3], [-0.6, 0.3, -0.45]), ...hold('fabric', 'volumetric', [-0.2, 0.5, 1.6], [-0.28, 0.08, 0.42]),
      ...hold('volumetric', 'particles', [0.45, 1.0, 2.6], [0.55, 0.65, -1.0]), ...hold('particles', 'caustics', [0.5, 0.9, 2.4], [0.5, 0.75, -0.9]), ...hold('caustics', 'depth', [0.66, 0.55, 1.3], [0.52, 0.04, 0.3]),
      [B.depth + 12, [0.35, 1.0, 3.0], [0.12, 0.55, -0.1]], [B.same, [0.38, 1.05, 3.25], [0.12, 0.6, -0.1]], [B.temp + 10, [0.1, 0.8, 3.7], [0.1, 0.46, 0.3]]];
    let ki = 0; while (ki < K.length - 2 && f >= K[ki + 1][0]) ki++; const [f0, p0, l0] = K[ki], [f1, p1, l1] = K[ki + 1]; const kt = ease.io(clamp((f - f0) / Math.max(1, f1 - f0)));
    const pos = lerp3(p0, p1, kt), look = lerp3(l0, l1, kt); const ek = ramp(f, B.ten, B.temp + 10);
    const sway = Math.sin(f * 0.011) * 0.03 * (1 - ek); setCam([pos[0] + sway, pos[1] + Math.sin(f * 0.017) * 0.01 * (1 - ek), pos[2]], look, 34);
    let flareFx = null; if (flare > 0) { camera.updateMatrixWorld(); const v = fireWorld.clone().project(camera); flareFx = { x: (v.x + 1) / 2, y: (1 - v.y) / 2, k: flare * 0.8 * flick * (1 - ramp(f, B.ten - 6, B.ten + 10)) }; }
    let step = null; STEPS.forEach(([n, label], i) => { const nxt = i < STEPS.length - 1 ? B[STEPS[i + 1][0]] : B.same; if (f >= B[n] && f < nxt) step = { t: ramp(f, B[n], B[n] + 6), label, n: i + 1, of: 20, y: 250 }; });
    if (f >= B.ten && f < B.temp + 6) step = { t: ramp(f, B.ten, B.ten + 8) * (1 - ramp(f, B.temp - 4, B.temp + 6)), label: 'Redlens', n: 21, of: 20, y: 250 };
    const dofK = dof * (1 - ramp(f, B.ten - 6, B.ten + 6));
    return { step, fx: { bloom: bloom * 0.75, vignette: grade, dof: dofK, focusY: 0.5, focusR: 0.2, grade, grain: grain * 0.7, flare: flareFx } };
  } };
}
