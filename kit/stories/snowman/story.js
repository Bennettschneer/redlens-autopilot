// engine: studio  —  "What if you asked AI for a snowman?" Twenty rendering keywords on a snowy yard at golden hour;
// ends on "too cold to go outside, everyone's scrolling" with the Redlens box. No phone opener, no presenter.
import { THREE, scene, camera, key, rim, hemi, phys, mesh, group, rbox, canvasTex, instanced, rng, phone, redlensBox, setCam, ease, ramp, lerp, lerp3, clamp } from '../../web/studio.js';

const WORDS = await (await fetch(new URL('./words.json', import.meta.url))).json();
const low = WORDS.map((w) => w.w.toLowerCase().replace(/[^a-z0-9'-]/g, ''));
const at = (w, after = 0, off = -2) => { const i = low.indexOf(w, after); if (i < 0) throw new Error('word ' + w); return Math.max(0, Math.round(WORDS[i].s * 30) + off); };
const iB = low.indexOf('bevel');
const STEPS = [['bevel', 'Bevel + Subdivision'], ['pbr', 'PBR Materials'], ['procedural', 'Procedural Textures'], ['displacement', 'Displacement'], ['normal', 'Normal Maps'], ['roughness', 'Roughness Maps'], ['instancing', 'Instancing'],
  ['reflections', 'Reflections'], ['emissive', 'Emissive Lighting'], ['soft', 'Soft Shadows'], ['ambient', 'Ambient Occlusion'], ['subsurface', 'Subsurface Scattering'], ['fabric', 'Fabric Sheen'], ['volumetric', 'Volumetric Light'], ['particles', 'Particles'],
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

// ---------- winter painters ----------
const snowPaint = (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#f2f5fb'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 40000, gray ? 0.5 : 0.08, 111, gray ? '255,255,255' : '160,180,220', 1.6); noiseFill(g, w, h, 40000, gray ? 0.5 : 0.06, 112, gray ? '0,0,0' : '120,140,190', 1.8);
  const r = rng(113); for (let i = 0; i < 120; i++) { const x = r() * w, y = r() * h, s = 20 + r() * 80; const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, gray ? 'rgba(0,0,0,.25)' : 'rgba(170,190,230,.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2); } };
const icyRough = (g, w, h) => { g.fillStyle = 'rgb(200,200,200)'; g.fillRect(0, 0, w, h); const r = rng(114); for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, s = 30 + r() * 90; const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, 'rgba(10,10,10,.95)'); gr.addColorStop(1, 'rgba(10,10,10,0)'); g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2); } noiseFill(g, w, h, 20000, 0.3, 115, '0,0,0', 1.4); };
function knitPaint(g, w, h, gray) { g.fillStyle = gray ? '#808080' : '#c8202e'; g.fillRect(0, 0, w, h); const cw = 20, ch = 26;
  for (let y = 0; y < h; y += ch) for (let x = 0; x < w; x += cw) for (const s of [-1, 1]) { g.save(); g.translate(x + cw / 2 + s * 4, y + ch / 2); g.rotate(s * 0.45); const gr = g.createLinearGradient(-5, 0, 5, 0);
    const band = Math.floor(y / ch) % 6 < 2; const c0 = gray ? '#404040' : band ? '#c9c1b2' : '#7d1426', c1 = gray ? '#e0e0e0' : band ? '#fff8ec' : '#e0485a'; gr.addColorStop(0, c0); gr.addColorStop(0.5, c1); gr.addColorStop(1, c0); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, 5, 12, 0, 0, 6.29); g.fill(); g.restore(); }
  noiseFill(g, w, h, 6000, 0.15, 116, '255,255,255', 1.2); }
const bark2 = (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#4a3122'; g.fillRect(0, 0, w, h); const r = rng(117); for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? '0,0,0' : '190,160,130'},${0.15 + r() * 0.3})`; g.lineWidth = 1 + r() * 3; const y = r() * h; g.beginPath(); g.moveTo(0, y); for (let x = 0; x < w; x += 16) g.lineTo(x, y + Math.sin(x * 0.07 + i) * 4); g.stroke(); } };
const carrotPaint = (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#f07a1c'; g.fillRect(0, 0, w, h); g.strokeStyle = gray ? 'rgba(0,0,0,.6)' : 'rgba(150,60,10,.6)'; g.lineWidth = 3; for (let y = 10; y < h; y += 22 + (y % 7)) { g.beginPath(); g.moveTo(0, y); g.lineTo(w * 0.6, y + 3); g.stroke(); } noiseFill(g, w, h, 4000, 0.2, 118, '255,200,120', 1.4); };
const satinBlack = (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#16161c'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 3) { g.fillStyle = `rgba(255,255,255,${(Math.sin(x * 0.2) + 1) * (gray ? 0.15 : 0.03)})`; g.fillRect(x, 0, 2, h); } };
const logWood = (g, w, h, gray) => { woodPaint(g, w, h, gray); g.strokeStyle = gray ? 'rgba(0,0,0,.7)' : 'rgba(20,10,4,.8)'; g.lineWidth = 6; for (let y = 0; y < h; y += h / 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } };
function skyGolden(g, w, h) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#36508f'); gr.addColorStop(0.45, '#9a8fc0'); gr.addColorStop(0.68, '#f0a98a'); gr.addColorStop(0.8, '#ffc27a'); gr.addColorStop(1, '#ffe0a8'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(119); for (let i = 0; i < 26; i++) { const x = r() * w, y = h * (0.25 + r() * 0.35), s = 40 + r() * 120; const cg = g.createRadialGradient(x, y, 0, x, y, s); cg.addColorStop(0, 'rgba(255,214,190,.35)'); cg.addColorStop(1, 'rgba(255,200,180,0)'); g.fillStyle = cg; g.fillRect(x - s, y - s, s * 2, s * 2); }
  g.fillStyle = '#fff2d0'; g.beginPath(); g.arc(w * 0.28, h * 0.8, 38, 0, 6.29); g.fill(); g.fillStyle = 'rgba(60,70,110,.85)'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 10) g.lineTo(x, h * 0.86 - Math.abs(Math.sin(x * 0.011)) * 60 - Math.sin(x * 0.03) * 12); g.lineTo(w, h); g.fill(); }

export function build() {
  const R = rng(121); const S = group([0, 0, 0]);
  // sky + snowy ground with real displacement
  const sky = mesh(new THREE.PlaneGeometry(26, 13), new THREE.MeshBasicMaterial({ map: canvasTex(512, 512, skyGolden), color: '#000', toneMapped: false }), [0, 4.5, -9], S, { cast: false });
  const gGeo = new THREE.PlaneGeometry(14, 12, 180, 150); gGeo.rotateX(-Math.PI / 2); const gp = gGeo.attributes.position; const flatY = new Float32Array(gp.count), dispY = new Float32Array(gp.count);
  for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i); const d = Math.hypot(x, z); let y = 0.06 * Math.sin(x * 1.7 + z * 0.9) + 0.04 * Math.sin(x * 4.1 - z * 3.3) + 0.012 * Math.sin(x * 13 + z * 11);
    y += 0.09 * Math.exp(-((d - 0.52) ** 2) / 0.02); y *= Math.min(1, d / 0.45); [[0.6, 1.2], [0.75, 1.65], [0.5, 2.1], [0.7, 2.55]].forEach(([fx, fz], k) => { const e = Math.hypot(x - fx * (k % 2 ? 1 : 0.85), z - fz); if (e < 0.11) y -= 0.05 * (1 - e / 0.11); }); flatY[i] = 0; dispY[i] = y; gp.setY(i, 0); }
  gGeo.computeVertexNormals(); const ground = mesh(gGeo, clay, [0, 0, -1], S, { cast: false }); const groundS = surface([ground], '#eef2fa', 0.75, 0, snowPaint, { bump: 2.5, rep: [6, 5] });
  // snowman: three lumpy snow balls
  const balls = [[0, 0.36, 0.42], [0, 0.95, 0.3], [0, 1.4, 0.21]]; const ballMeshes = []; const lump = [];
  balls.forEach(([x, y, r], k) => { const sg = new THREE.SphereGeometry(r, 96, 64); const p = sg.attributes.position; const base = p.array.slice(); const lumpy = p.array.slice();
    for (let i = 0; i < p.count; i++) { const vx = base[i * 3], vy = base[i * 3 + 1], vz = base[i * 3 + 2]; const n = 1 + 0.025 * Math.sin(vx * 23 + vy * 17 + k) + 0.015 * Math.sin(vz * 41 - vy * 29) + 0.008 * Math.sin(vx * 80 + vz * 70); lumpy[i * 3] = vx * n; lumpy[i * 3 + 1] = vy * n; lumpy[i * 3 + 2] = vz * n; }
    lump.push({ geo: sg, base, lumpy }); ballMeshes.push(...pair(new THREE.IcosahedronGeometry(r, 1), sg, [x, y, 0], S)); });
  const snowS = surface(ballMeshes, '#f6f8fc', 0.7, 0, snowPaint, { size: 1024, bump: 2, rep: [2, 2] });
  // coal eyes, mouth, buttons; carrot nose; stick arms with twigs
  const coal = []; const coalP = [[-0.07, 1.46, 0.185], [0.07, 1.46, 0.185], ...[-2, -1, 0, 1, 2].map((t) => [t * 0.045, 1.33 + Math.abs(t) * 0.014, 0.195 - Math.abs(t) * 0.008]), [0, 1.08, 0.285], [0, 0.95, 0.3], [0, 0.82, 0.288]];
  coalP.forEach((p, i) => coal.push(...pair(new THREE.IcosahedronGeometry(i < 2 ? 0.022 : i < 7 ? 0.013 : 0.024, 0), new THREE.IcosahedronGeometry(i < 2 ? 0.022 : i < 7 ? 0.013 : 0.024, 3), p, S)));
  const coalS = surface(coal, '#1a1a1e', 0.35, 0, (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#1a1a1e'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 6000, 0.8, 122, '255,255,255', 1.4); noiseFill(g, w, h, 6000, 0.8, 123, '0,0,0', 1.4); }, { size: 128, bump: 3, cc: 0.8 });
  surface(pair(new THREE.ConeGeometry(0.03, 0.18, 6), new THREE.ConeGeometry(0.03, 0.18, 32, 6), [0, 1.4, 0.29], S, { rot: [Math.PI / 2, 0, 0] }), '#f07a1c', 0.55, 0, carrotPaint, { size: 128, bump: 2, cc: 0.2 });
  const armMeshes = []; [1, -1].forEach((s) => { const c = new THREE.CatmullRomCurve3([[s * 0.26, 1.0, 0], [s * 0.45, 1.12, 0.02], [s * 0.62, 1.28, -0.02], [s * 0.7, 1.38, 0.0]].map((p) => new THREE.Vector3(...p)));
    armMeshes.push(...pair(new THREE.TubeGeometry(c, 8, 0.016, 4), new THREE.TubeGeometry(c, 40, 0.016, 10), [0, 0, 0], S));
    [[0.5, 1.15, 0.6], [0.62, 1.28, -0.5]].forEach(([fx, fy, a]) => { const t = new THREE.CatmullRomCurve3([[s * fx, fy, 0], [s * (fx + 0.06), fy + 0.08 + a * 0.02, 0.02], [s * (fx + 0.08), fy + 0.15, 0.0]].map((p) => new THREE.Vector3(...p))); armMeshes.push(...pair(new THREE.TubeGeometry(t, 4, 0.008, 4), new THREE.TubeGeometry(t, 16, 0.008, 8), [0, 0, 0], S)); }); });
  surface(armMeshes, '#4a3122', 0.85, 0, bark2, { size: 256, bump: 3, rep: [1, 4] });
  // knit scarf (wrap + hanging tail with fringe) and top hat
  const scarfMeshes = [...pair(new THREE.TorusGeometry(0.235, 0.045, 6, 12).scale(1, 0.55, 1), new THREE.TorusGeometry(0.235, 0.045, 24, 96).scale(1, 0.55, 1), [0, 1.2, 0], S, { rot: [Math.PI / 2, 0, 0] }),
    ...pair(new THREE.BoxGeometry(0.1, 0.32, 0.03), rbox(0.1, 0.32, 0.03, 0.012, 3), [0.12, 1.04, 0.24], S, { rot: [0.25, 0, 0.18] })];
  const scarfS = surface(scarfMeshes, '#c8202e', 0.9, 0, knitPaint, { size: 512, bump: 3, rep: [4, 1] });
  const fringe = instanced(new THREE.CylinderGeometry(0.004, 0.004, 0.05, 4), clay, 9, (d, i) => { d.position.set(0.105 + (i - 4) * 0.011 + 0.03, 0.885 - Math.abs(i - 4) * 0.002, 0.275); d.rotation.set(0.25, 0, 0.18); }, S);
  const hatMeshes = [...pair(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 8), new THREE.CylinderGeometry(0.2, 0.2, 0.02, 64), [0, 1.585, 0], S, { rot: [0.08, 0, -0.1] }), ...pair(new THREE.CylinderGeometry(0.13, 0.135, 0.24, 8), new THREE.CylinderGeometry(0.13, 0.135, 0.24, 64), [0, 1.71, 0], S, { rot: [0.08, 0, -0.1] })];
  const hatS = surface(hatMeshes, '#16161c', 0.35, 0, satinBlack, { size: 256, bump: 0.5, cc: 0.5 });
  const bandS = surface(pair(new THREE.CylinderGeometry(0.137, 0.137, 0.045, 8, 1, true), new THREE.CylinderGeometry(0.137, 0.137, 0.045, 64, 1, true), [0, 1.62, 0], S, { rot: [0.08, 0, -0.1] }), '#c8202e', 0.35, 0, knitPaint, { size: 256, bump: 1, cc: 0.4 });
  // background: three pines (instanced sprigs), a fence, a log cabin with warm windows + string lights
  const sprigT = canvasTex(256, 512, (g, w, h) => { g.clearRect(0, 0, w, h); const r = rng(124); g.strokeStyle = '#5a4028'; g.lineWidth = 6; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 10); g.stroke();
    for (let y = h - 10; y > 14; y -= 7) for (const s of [-1, 1]) { const l = (w * 0.42) * (0.55 + 0.45 * (y / h)) * (0.8 + r() * 0.3); g.strokeStyle = `hsl(${135 + r() * 20},${30 + r() * 20}%,${18 + r() * 18}%)`; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w / 2 + s * l, y - l * 0.55); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.85)'; for (let k = 0; k < 40; k++) { g.beginPath(); g.ellipse(w / 2 + (r() - 0.5) * w * 0.7, r() * h, 10 + r() * 16, 5 + r() * 6, 0, 0, 6.29); g.fill(); } });
  const pineCore = [], pines = [[-1.15, -3.0, 2.6], [-0.35, -3.9, 3.1], [1.55, -2.7, 2.4]]; const pineCoreMat = phys('#14301c', 0.9); pineCoreMat.envMapIntensity = 0;
  const sprigMeshes = []; const sprM = new THREE.MeshStandardMaterial({ map: sprigT, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.7, envMapIntensity: 0 });
  pines.forEach(([px, pz, ph]) => { const [a, b] = pair(new THREE.ConeGeometry(ph * 0.3, ph, 6), new THREE.ConeGeometry(ph * 0.3, ph, 48), [px, ph / 2, pz], S); pineCore.push(a, b);
    const seeds = []; for (let i = 0; i < 900; i++) { const hh = 0.15 + R() * (ph - 0.25), an = R() * 6.28, rr = ph * 0.3 * (1 - hh / ph) * (0.75 + R() * 0.4); seeds.push([Math.cos(an) * rr, hh, Math.sin(an) * rr]); }
    const v = new THREE.Vector3(); const im = instanced(new THREE.PlaneGeometry(0.2, 0.38).rotateX(-Math.PI / 2).translate(0, 0, 0.16), sprM, seeds.length, (d, i) => { const [x, y, z] = seeds[i]; d.position.set(px + x, y, pz + z); v.set(px + x * 1.6, y - 0.25, pz + z * 1.6); d.lookAt(v); }, S); im.castShadow = false; im.receiveShadow = false; im.visible = false; sprigMeshes.push(im); });
  surface(pineCore, '#2a5a36', 0.85, 0, null, {});
  const fence = []; for (let i = 0; i < 9; i++) { const x = -1.8 + i * 0.45; fence.push(...pair(new THREE.BoxGeometry(0.07, 0.55, 0.07), rbox(0.07, 0.55, 0.07, 0.015, 3), [x, 0.27, -2.0], S)); }
  [0.2, 0.42].forEach((y) => fence.push(...pair(new THREE.BoxGeometry(3.8, 0.05, 0.03), rbox(3.8, 0.05, 0.03, 0.012, 3), [0, y, -1.97], S)));
  surface(fence, '#7a5a3a', 0.8, 0, woodPaint, { size: 512, bump: 2, rep: [4, 1] });
  const fenceSnow = []; for (let i = 0; i < 9; i++) fenceSnow.push(...pair(new THREE.BoxGeometry(0.09, 0.035, 0.09), rbox(0.09, 0.035, 0.09, 0.016, 3), [-1.8 + i * 0.45, 0.565, -2.0], S)); fenceSnow.push(...pair(new THREE.BoxGeometry(3.8, 0.02, 0.05), rbox(3.8, 0.02, 0.05, 0.009, 3), [0, 0.455, -1.97], S));
  surface(fenceSnow, '#f6f8fc', 0.7, 0, snowPaint, { size: 256, bump: 1.5 });
  const CB = group([0.85, 0, -4.4], S); surface(pair(new THREE.BoxGeometry(1.6, 0.9, 1.0), rbox(1.6, 0.9, 1.0, 0.04, 3), [0, 0.45, 0], CB), '#6b4429', 0.8, 0, logWood, { size: 512, bump: 4 });
  const cang = 0.6; const croof = []; [1, -1].forEach((s) => croof.push(...pair(new THREE.BoxGeometry(1.8, 0.06, 0.66), rbox(1.8, 0.06, 0.66, 0.02, 3), [0, 1.1, s * 0.26], CB, { rot: [s * cang, 0, 0] }))); surface(croof, '#f6f8fc', 0.7, 0, snowPaint, { size: 512, bump: 2 });
  const cwinM = phys('#333333', 0.2, 0, { emissive: new THREE.Color('#ffb05a'), emissiveIntensity: 0 }); [-0.45, 0.45].forEach((x) => mesh(new THREE.PlaneGeometry(0.3, 0.28), cwinM, [x, 0.5, 0.505], CB, { cast: false })); mesh(new THREE.PlaneGeometry(0.28, 0.55), phys('#3a2414', 0.7), [0, 0.28, 0.505], CB, { cast: false });
  const bulbCols = ['#ffcf7a', '#ff7a6a', '#7ad1ff', '#9dff8a']; const bulbM = bulbCols.map(() => new THREE.MeshBasicMaterial({ color: '#222', toneMapped: false })); for (let i = 0; i < 18; i++) mesh(new THREE.SphereGeometry(0.018, 10, 8), bulbM[i % 4], [-0.8 + i * 0.094, 0.86 - Math.sin(i * 0.7) * 0.03, 0.56], CB, { cast: false });
  const cabinL = new THREE.PointLight('#ffa050', 0, 3, 1.5); cabinL.position.set(0.85, 0.5, -3.7); scene.add(cabinL);
  // AO, sun rays, snowfall, ground sparkles
  const blobT = canvasTex(128, 128, blob); const aoM = new THREE.MeshBasicMaterial({ map: blobT, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const ao1 = mesh(new THREE.PlaneGeometry(1.1, 1.1), aoM, [0, 0.03, 0], S, { rot: [-Math.PI / 2, 0, 0], cast: false });
  const shaftT = canvasTex(256, 512, shaftPaint); const shaftM = new THREE.MeshBasicMaterial({ map: shaftT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, color: '#ffd0a0' });
  const shafts = [0, 1, 2].map((i) => { const m = mesh(new THREE.PlaneGeometry(1.4, 6), shaftM, [-1.6 + i * 0.5, 1.6, -2.6 + i * 0.4], S, { cast: false }); m.rotation.set(0, 0.9, 1.1 + i * 0.05); return m; });
  const flM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, toneMapped: false, depthWrite: false }); const NF = 1400, fseed = []; for (let i = 0; i < NF; i++) fseed.push([(R() - 0.5) * 4, R(), (R() - 0.5) * 5 - 0.8, R() * 6.28, 0.5 + R()]);
  const flakes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.007, 6, 4), flM, NF); flakes.frustumCulled = false; scene.add(flakes); const tmp = new THREE.Object3D();
  const spkM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }); const NK = 900, kseed = []; for (let i = 0; i < NK; i++) { const x = (R() - 0.5) * 3.2, z = (R() - 0.5) * 3 + 0.3; kseed.push([x, z, R() * 6.28]); }
  const sparkles = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.006, 0), spkM, NK); sparkles.frustumCulled = false; scene.add(sparkles);
  const sunWorld = new THREE.Vector3(-26 * 0.22, 4.5 - 13 * 0.3, -9);
  // the gift box in the snow
  const giftG = group([0.1, 0.06, 0.85], S); const box = redlensBox(0.42); giftG.add(box); giftG.rotation.y = -0.1; const rbM = phys('#c8202e', 0.35, 0, { clearcoat: 0.6, sheen: 1, sheenColor: new THREE.Color('#ff8080') });
  mesh(new THREE.BoxGeometry(0.03, 0.235, 0.055), rbM, [0.13, 0.115, 0], giftG); [1, -1].forEach((s) => mesh(new THREE.TorusGeometry(0.034, 0.011, 12, 24), rbM, [0.13 + s * 0.03, 0.245, 0], giftG, { rot: [0, s * 0.4, s * 0.7] })); giftG.visible = false;
  let lastDisp = -1;

  key.castShadow = false;
  return { frame(f) {
    const on = (n, d = 10) => ramp(f, B[n], B[n] + d);
    const bev = f >= B.bevel, pbr = on('pbr', 6), tex = f >= B.procedural, disp = on('displacement', 14), nrm = f >= B.normal, rgh = f >= B.roughness, inst = on('instancing', 16), refl = on('reflections', 14), emis = on('emissive', 16), soft = f >= B.soft, ao = on('ambient', 12),
      sss = on('subsurface', 14), sheen = on('fabric', 12), vol = on('volumetric', 16), part = on('particles', 18), dof = on('depth', 14), bloom = on('bloom', 14), flare = on('lens', 12), grain = on('film', 8), grade = on('color', 16);
    swaps.forEach(([a, b]) => { a.visible = !bev; b.visible = bev; });
    const tier = pbr < 0.5 ? 0 : 1 + (tex ? 1 : 0) + (nrm ? 1 : 0) + (rgh ? 1 : 0);
    for (const s of surfaces) { const m = s.v[tier]; s.meshes.forEach((x) => { x.material = m; }); if (m !== clay) { m.envMapIntensity = 0.05 + refl * 1.1; m.clearcoat = s.cc * Math.max(0.3, refl); } }
    // displacement: ground drifts, the rim of piled snow and footprints appear; snow balls go lumpy
    if (disp !== lastDisp) { lastDisp = disp; const k = ease.io(disp); for (let i = 0; i < gp.count; i++) gp.setY(i, dispY[i] * k); gp.needsUpdate = true; gGeo.computeVertexNormals();
      lump.forEach(({ geo, base, lumpy }) => { const p = geo.attributes.position; for (let i = 0; i < p.array.length; i++) p.array[i] = base[i] + (lumpy[i] - base[i]) * k; p.needsUpdate = true; geo.computeVertexNormals(); }); }
    fringe.material = pbr > 0.5 ? scarfS.v[1] : clay; sprigMeshes.forEach((m) => { m.visible = inst > 0; m.scale.setScalar(1); m.count = Math.floor(900 * ease.out(inst)); }); pineCore.forEach((m) => m.scale.set(lerp(1, 0.72, inst), 1, lerp(1, 0.72, inst)));
    // subsurface: snow and its shadows pick up a soft blue translucency; sheen: the knit scarf and hat band get a velvet edge
    [snowS, groundS].forEach((s) => s.v.forEach((m) => { if (m !== clay) { m.emissive = m.emissive || new THREE.Color(); m.emissive.set('#7fa0e0'); m.emissiveIntensity = 0.12 * sss; } }));
    [scarfS, bandS].forEach((s) => s.v.forEach((m) => { if (m !== clay) { m.sheen = sheen; m.sheenRoughness = 0.35; m.sheenColor = new THREE.Color('#ffc8cc'); } }));
    // lighting: flat clay light, then a low golden-hour sun from behind-left with cool sky fill
    hemi.color.set('#ffffff').lerp(new THREE.Color('#8aa4e0'), emis); hemi.groundColor.set('#4a4d55').lerp(new THREE.Color('#9fb0d8'), emis); hemi.intensity = lerp(1.6, 0.55, emis);
    const kk = ramp(f, B.gift, B.red + 6); key.color.set('#ffffff').lerp(new THREE.Color('#ffb070'), emis);
    key.position.set(lerp(1.4, -2.6, emis), lerp(2.8, 1.6, emis), lerp(2.4, -2.2, emis)); key.target.position.set(0, 0.6, 0.3); key.target.updateMatrixWorld(); key.angle = 0.85; key.penumbra = 0.7;
    key.intensity = lerp(26, 60, emis); key.castShadow = soft; key.shadow.radius = 6; key.shadow.bias = -0.0004;
    rim.position.set(lerp(1.8, 0.6, kk), lerp(1.6, 1.2, kk), lerp(2.6, 3.0, kk)); rim.target.position.set(lerp(0, 0.1, kk), lerp(0.8, 0.2, kk), lerp(0, 0.85, kk)); rim.target.updateMatrixWorld(); rim.intensity = 12 * emis + 26 * kk; rim.color.set('#c8d4ff');
    sky.material.color.setScalar(0.35 + 0.95 * emis); cwinM.emissiveIntensity = 2.4 * emis; cabinL.intensity = 2 * emis; bulbM.forEach((m, i) => m.color.set('#222').lerp(new THREE.Color(bulbCols[i]).multiplyScalar(1.8), emis));
    aoM.opacity = 0.65 * ao; shaftM.opacity = 0.14 * vol;
    flM.opacity = 0.95 * part; flakes.visible = part > 0; spkM.opacity = part; sparkles.visible = part > 0;
    if (part > 0) { for (let i = 0; i < NF; i++) { const [x, p, z, a, sp] = fseed[i]; const t = (p + f * 0.0028 * sp) % 1; tmp.position.set(x + Math.sin(t * 9 + a) * 0.08, 2.6 - t * 2.6, z); tmp.scale.setScalar(0.6 + (i % 4) * 0.3); tmp.updateMatrix(); flakes.setMatrixAt(i, tmp.matrix); } flakes.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NK; i++) { const [x, z, a] = kseed[i]; const tw = Math.max(0, Math.sin(f * 0.09 + a * 7)); tmp.position.set(x, 0.03 + (disp > 0 ? 0.05 : 0), z - 1 + 1); tmp.scale.setScalar(0.3 + tw * 1.6); tmp.updateMatrix(); sparkles.setMatrixAt(i, tmp.matrix); } sparkles.instanceMatrix.needsUpdate = true; }
    giftG.visible = f >= B.red - 4; if (giftG.visible) giftG.scale.setScalar(Math.max(0.001, Math.min(1.04, ease.back(ramp(f, B.red - 4, B.red + 10)))));
    // camera: wide, then holds on what each keyword changes, then back out, then the gift
    const hold = (a, b, p, l) => [[B[a] + 10, p, l], [B[b] - 6, p, l]];
    const W = [0, 1.05, 4.4], WL = [0, 0.95, -0.4];
    const K = [[0, W, WL], [B.procedural - 6, [0.15, 1.05, 3.9], WL],
      ...hold('procedural', 'displacement', [0.3, 1.35, 1.05], [0.02, 1.25, 0.05]), ...hold('displacement', 'normal', [0.9, 0.32, 1.9], [0.25, 0.02, 0.4]), ...hold('normal', 'roughness', [0.42, 1.02, 0.8], [0.0, 0.95, 0.25]),
      ...hold('roughness', 'instancing', [0.65, 0.55, 2.3], [0.15, 0.15, 0.4]), ...hold('instancing', 'reflections', [-0.3, 1.25, 1.4], [-0.9, 1.25, -3.0]), ...hold('reflections', 'emissive', [0.2, 1.05, 0.95], [0.0, 0.95, 0.15]),
      ...hold('emissive', 'soft', [0.45, 1.05, 4.2], [0.3, 0.95, -1.5]), ...hold('soft', 'ambient', [0.7, 0.95, 3.4], [0, 0.6, 0.4]), ...hold('ambient', 'subsurface', [0.8, 0.5, 2.0], [0.1, 0.22, 0.1]),
      ...hold('subsurface', 'fabric', [-0.8, 0.95, 1.6], [0, 0.85, 0]), ...hold('fabric', 'volumetric', [0.3, 1.18, 0.85], [0.05, 1.12, 0.1]), ...hold('volumetric', 'particles', [0.6, 1.0, 4.3], [-0.4, 1.2, -1.5]),
      ...hold('particles', 'depth', [0.1, 1.1, 3.0], [0, 1.0, -0.2]), [B.depth + 12, [0.25, 1.35, 1.6], [0, 1.32, 0]], [B.same - 10, [0.25, 1.35, 1.6], [0, 1.32, 0]], [B.same + 10, W, WL], [B.gift + 4, W, WL], [B.temp + 10, [0.1, 1.0, 4.0], [0.08, 0.72, 0.3]]];
    let ki = 0; while (ki < K.length - 2 && f >= K[ki + 1][0]) ki++; const [f0, p0, l0] = K[ki], [f1, p1, l1] = K[ki + 1]; const kt = ease.io(clamp((f - f0) / Math.max(1, f1 - f0)));
    const pos = lerp3(p0, p1, kt), look = lerp3(l0, l1, kt); const ek = ramp(f, B.gift, B.temp + 10);
    const sway = Math.sin(f * 0.011) * 0.02 * (1 - ek); setCam([pos[0] + sway, pos[1] + Math.sin(f * 0.017) * 0.006, pos[2]], look, 34);
    let flareFx = null; if (flare > 0) { camera.updateMatrixWorld(); const v = sunWorld.clone().project(camera); flareFx = { x: (v.x + 1) / 2, y: (1 - v.y) / 2, k: flare * 0.6 * (1 - ramp(f, B.gift, B.red)) }; }
    let step = null; STEPS.forEach(([n, label], i) => { const nxt = i < STEPS.length - 1 ? B[STEPS[i + 1][0]] : B.same; if (f >= B[n] && f < nxt) step = { t: ramp(f, B[n], B[n] + 6), label, n: i + 1, of: 20, y: 250 }; });
    if (f >= B.red - 4 && f < B.temp + 6) step = { t: ramp(f, B.red - 4, B.red + 4) * (1 - ramp(f, B.temp - 4, B.temp + 6)), label: 'Redlens', y: 250 };
    const dofK = dof * (1 - ramp(f, B.same, B.same + 12));
    return { step, fx: { bloom: bloom * 0.6, vignette: grade, dof: dofK, focusY: 0.5, focusR: 0.2, grade, grain: grain * 0.7, flare: flareFx } };
  } };
}
