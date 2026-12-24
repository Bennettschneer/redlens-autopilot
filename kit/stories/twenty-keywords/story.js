// engine: studio  —  "Your Claude videos look like this? Add these twenty keywords to your prompt." One desk setup at sunset that upgrades
// one rendering keyword at a time, twenty in all, with every surface built to be as detailed as possible. No presenter. Then keyword 21: Redlens.
import { THREE, scene, camera, key, rim, hemi, phys, mesh, group, rbox, canvasTex, instanced, rng, phone, redlensBox, setCam, ease, ramp, lerp, lerp3, clamp } from '../../web/studio.js';

const WORDS = await (await fetch(new URL('./words.json', import.meta.url))).json();
const low = WORDS.map((w) => w.w.toLowerCase().replace(/[^a-z0-9'-]/g, ''));
const at = (w, after = 0, off = -2) => { const i = low.indexOf(w, after); if (i < 0) throw new Error('word ' + w); return Math.max(0, Math.round(WORDS[i].s * 30) + off); };
const iB = low.indexOf('bevel');
const STEPS = [['bevel', 'Bevel + Subdivision'], ['pbr', 'PBR Materials'], ['procedural', 'Procedural Textures'], ['normal', 'Normal Maps'], ['roughness', 'Roughness Maps'], ['reflections', 'Reflections'], ['glass', 'Glass Transmission'],
  ['emissive', 'Emissive Lighting'], ['soft', 'Soft Shadows'], ['ambient', 'Ambient Occlusion'], ['subsurface', 'Subsurface Scattering'], ['volumetric', 'Volumetric Light'], ['particles', 'Particles'], ['caustics', 'Caustics'],
  ['depth', 'Depth of Field'], ['chromatic', 'Chromatic Aberration'], ['bloom', 'Bloom'], ['lens', 'Lens Flare'], ['film', 'Film Grain'], ['color', 'Color Grading']];
export const B = {}; STEPS.forEach(([w]) => (B[w] = at(w, iB)));
Object.assign(B, { add: at('add'), same: at('same'), ten: at('keyword', low.indexOf('same')), red: at('redlens', 0, 0), temp: at('screen', low.indexOf('redlens')) });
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

export function build() {
  const R = rng(91); const S = group([0, 0, 0]);
  // desk + wall + desk mat
  surface(pair(new THREE.BoxGeometry(2.8, 1.9, 0.12), rbox(2.8, 1.9, 0.12, 0.05, 4), [0, -0.06, 0], S, { rot: [-Math.PI / 2, 0, 0] }), '#6b4429', 0.45, 0, woodPaint, { cc: 0.6, bump: 2.5, rep: [1.2, 1] });
  surface(pair(new THREE.PlaneGeometry(8, 6), new THREE.PlaneGeometry(8, 6), [0, 2, -1.15], S, { cast: false }), '#3b3f4a', 0.9, 0, plaster, { bump: 4, rep: [4, 3] });
  surface(pair(new THREE.BoxGeometry(1.25, 0.62, 0.012), rbox(1.25, 0.62, 0.012, 0.05, 3), [-0.22, 0.006, 0.42], S, { rot: [-Math.PI / 2, 0, 0.06] }), '#2c2f36', 0.95, 0, felt, { size: 512, bump: 2 });
  // window: sunset sky, frame, 14 blinds
  const skyT = canvasTex(512, 640, skyPaint); const win = mesh(new THREE.PlaneGeometry(0.95, 1.2), new THREE.MeshBasicMaterial({ map: skyT, color: '#000', toneMapped: false }), [0.62, 1.55, -1.14], S, { cast: false });
  const frame = []; [[0, 0.63, 1.05, 0.06], [0, -0.63, 1.05, 0.06], [-0.5, 0, 0.06, 1.3], [0.5, 0, 0.06, 1.3], [0, 0, 0.03, 1.2]].forEach(([x, y, w, h]) => frame.push(...pair(new THREE.BoxGeometry(w, h, 0.05), rbox(w, h, 0.05, 0.015, 3), [0.62 + x, 1.55 + y, -1.12], S)));
  surface(frame, '#e6e2d8', 0.45, 0, speckle, { size: 256, bump: 1 });
  const slatsA = instanced(new THREE.BoxGeometry(0.98, 0.012, 0.035), clay, 14, (d, i) => { d.position.set(0.62, 2.12 - i * 0.042, -1.1); d.rotation.x = 0.9; }, S);
  const slatsB = instanced(rbox(0.98, 0.012, 0.035, 0.005, 2), clay, 14, (d, i) => { d.position.set(0.62, 2.12 - i * 0.042, -1.1); d.rotation.x = 0.9; }, S); slatsB.visible = false; swaps.push([slatsA, slatsB]);
  surface([slatsA, slatsB], '#f1eee7', 0.5, 0, speckle, { size: 256, bump: 1 });
  // sticky notes on the wall
  const notes = []; [['#ffe066', -0.72, 1.7, 0.1], ['#ff9ec7', -0.5, 1.55, -0.08], ['#8fe3ff', -0.78, 1.42, 0.05]].forEach(([c, x, y, rz], i) => { const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(30,30,60,.7)'; g.lineWidth = 5; for (let k = 0; k < 4; k++) { g.beginPath(); let x0 = 30; g.moveTo(x0, 60 + k * 45); for (let s = 0; s < 12; s++) { x0 += 14; g.lineTo(x0, 60 + k * 45 + Math.sin(s * 2 + i + k) * 6); } g.stroke(); } noiseFill(g, w, h, 800, 0.1, 20 + i); });
    const [a, b] = pair(new THREE.PlaneGeometry(0.2, 0.2), new THREE.PlaneGeometry(0.2, 0.2, 6, 6), [x, y, -1.13], S, { rot: [0, 0, rz], cast: false }); surface([a, b], c, 0.8, 0, (g, w, h, gray) => { if (gray) { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 3000, 0.3, 30 + i, '255,255,255', 1.5); } else g.drawImage(t.image, 0, 0, w, h); }, { size: 256, bump: 0.6 });
    const pos = b.geometry.attributes.position; for (let k = 0; k < pos.count; k++) if (pos.getY(k) > 0.05) pos.setZ(k, (pos.getY(k) - 0.05) * 0.25); pos.needsUpdate = true; b.geometry.computeVertexNormals(); });
  // keyboard: case, 61 keys, legends decal
  const KB = group([-0.22, 0.012, 0.42], S); KB.rotation.y = 0.06;
  surface(pair(new THREE.BoxGeometry(1.0, 0.36, 0.04), rbox(1.0, 0.36, 0.04, 0.03, 3), [0, 0.02, 0], KB, { rot: [-Math.PI / 2, 0, 0] }), '#c9ccd2', 0.32, 1, brushed, { size: 512, bump: 0.6 });
  const kplace = (d, i) => { const r = Math.floor(i / 14), c = i % 14; d.position.set(-0.43 + c * 0.066, 0.055, -0.13 + r * 0.068); d.rotation.set(-Math.PI / 2, 0, 0); };
  const keysA = instanced(new THREE.BoxGeometry(0.056, 0.058, 0.03), clay, 56, kplace, KB), keysB = instanced(rbox(0.056, 0.058, 0.03, 0.012, 3), clay, 56, kplace, KB); keysB.visible = false; swaps.push([keysA, keysB]);
  surface([keysA, keysB], '#ede8de', 0.5, 0, (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#ede8de'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 4000, 0.25, 21, gray ? '255,255,255' : '120,110,90', 1.2); }, { size: 128, bump: 1.5, cc: 0.2 });
  const legT = canvasTex(1024, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(40,40,48,.85)'; g.font = '600 26px "DM Sans"'; g.textAlign = 'center'; const rows = ['1234567890-=⌫', 'QWERTYUIOP[]\\', 'ASDFGHJKL;\'⏎', 'ZXCVBNM,./⇧'];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 14; c++) { const ch = rows[r][c] || ''; g.fillText(ch, (c + 0.5) * w / 14, (r + 0.6) * h / 4); } });
  const legM = new THREE.MeshBasicMaterial({ map: legT, transparent: true, opacity: 0, depthWrite: false }); mesh(new THREE.PlaneGeometry(0.924, 0.272), legM, [0, 0.0722, -0.028], KB, { rot: [-Math.PI / 2, 0, 0], cast: false });
  // plant: terracotta pot, soil, pebbles, veined leaves on stems
  const P = group([-0.66, 0, -0.52], S);
  surface(pair(new THREE.CylinderGeometry(0.18, 0.14, 0.32, 6, 1), new THREE.CylinderGeometry(0.18, 0.14, 0.32, 64, 4), [0, 0.16, 0], P), '#b8613f', 0.75, 0, terracotta, { size: 512, bump: 3, rep: [2, 1] });
  surface(pair(new THREE.CylinderGeometry(0.165, 0.165, 0.02, 6), new THREE.CylinderGeometry(0.165, 0.165, 0.02, 48), [0, 0.3, 0], P), '#3a2616', 0.95, 0, (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#3a2616'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 9000, 0.6, 22, gray ? '255,255,255' : '120,90,60', 2.5); noiseFill(g, w, h, 9000, 0.6, 23, '0,0,0', 2.5); }, { size: 256, bump: 4 });
  const peb = instanced(new THREE.IcosahedronGeometry(0.012, 1), phys('#cfc6b8', 0.6), 40, (d, i) => { const a = R() * 6.28, rr = R() * 0.14; d.position.set(Math.cos(a) * rr, 0.312, Math.sin(a) * rr); d.scale.set(1, 0.6, 0.8 + R() * 0.5); }, P); peb.visible = false;
  const leafT = canvasTex(256, 512, leafPaint); const lseed = []; for (let i = 0; i < 34; i++) { const a = R() * 6.28, h = 0.42 + R() * 0.55, rr = 0.03 + R() * 0.16; lseed.push([Math.cos(a) * rr, h, Math.sin(a) * rr, a, 0.7 + R() * 0.6]); }
  const lplace = (d, i) => { const [x, y, z, a, s] = lseed[i]; d.position.set(x, y, z); d.rotation.set(-0.9 + (y - 0.4) * 0.6, -a, 0.2); d.scale.setScalar(s); };
  const leavesA = instanced(new THREE.BoxGeometry(0.08, 0.008, 0.17), clay, 34, lplace, P);
  const lg = new THREE.PlaneGeometry(0.1, 0.2, 2, 6); { const p = lg.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, -Math.abs(p.getX(k)) * 0.6 + Math.sin((p.getY(k) + 0.1) * 12) * 0.006); lg.rotateX(-Math.PI / 2); lg.computeVertexNormals(); }
  const leafMats = [new THREE.MeshPhysicalMaterial({ color: '#9c9ea3', roughness: 0.85, alphaMap: leafT, alphaTest: 0.5, side: THREE.DoubleSide, envMapIntensity: 0 }), new THREE.MeshPhysicalMaterial({ map: leafT, alphaTest: 0.5, roughness: 0.45, side: THREE.DoubleSide, clearcoat: 0.4, envMapIntensity: 0, emissive: new THREE.Color('#9be36a'), emissiveMap: leafT, emissiveIntensity: 0 })];
  const leavesB = instanced(lg, leafMats[0], 34, lplace, P); leavesB.visible = false; swaps.push([leavesA, leavesB]);
  const stems = instanced(new THREE.CylinderGeometry(0.004, 0.006, 1, 5), phys('#4a7a3a', 0.6), 34, (d, i) => { const [x, y, z] = lseed[i]; d.position.set(x / 2, (0.3 + y) / 2, z / 2); d.scale.set(1, y - 0.3, 1); d.lookAt(new THREE.Vector3(x, y + 5, z).add(P.position)); }, P); stems.visible = false;
  // coffee: speckled cup + saucer + crema + steam
  const C = group([0.84, 0, 0.55], S);
  const cupMeshes = [...pair(new THREE.CylinderGeometry(0.13, 0.11, 0.2, 6, 1, true), new THREE.CylinderGeometry(0.13, 0.11, 0.2, 64, 1, true), [0, 0.13, 0], C, { }),
    ...pair(new THREE.TorusGeometry(0.06, 0.016, 4, 6, Math.PI), new THREE.TorusGeometry(0.06, 0.016, 16, 32, Math.PI), [0.13, 0.13, 0], C, { rot: [0, 0, -Math.PI / 2] }),
    ...pair(new THREE.CylinderGeometry(0.22, 0.2, 0.025, 6), new THREE.CylinderGeometry(0.22, 0.2, 0.025, 64), [0, 0.0125, 0], C)];
  surface(cupMeshes, '#e8e2d6', 0.2, 0, speckle, { size: 512, bump: 0.8, cc: 1, side: THREE.DoubleSide });
  const cremaT = canvasTex(256, 256, crema); const cremaM = [clay, phys('#6b3a18', 0.2, 0, { clearcoat: 1 }), phys('#ffffff', 0.2, 0, { map: cremaT, clearcoat: 1 })];
  const cremaMesh = mesh(new THREE.CircleGeometry(0.125, 48), clay, [0, 0.2, 0], C, { rot: [-Math.PI / 2, 0, 0], cast: false });
  const steamT = canvasTex(128, 512, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 3; i++) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 16; g.beginPath(); for (let y = h; y > 0; y -= 8) g.lineTo(w / 2 + Math.sin(y * 0.03 + i * 2) * 26, y); g.stroke(); }
    g.globalCompositeOperation = 'destination-in'; const m = g.createLinearGradient(0, h, 0, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(0.2, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, w, h); });
  steamT.wrapT = THREE.RepeatWrapping; const steamM = new THREE.MeshBasicMaterial({ map: steamT, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }); const steam = [0, 1].map((i) => mesh(new THREE.PlaneGeometry(0.16, 0.5), steamM, [0, 0.47, 0], C, { rot: [0, i * 1.57, 0], cast: false }));
  // water glass with ice (transmission) + caustic on the desk
  const Gl = group([0.56, 0, 0.06], S); const glassClay = clay;
  const glassM = new THREE.MeshPhysicalMaterial({ color: '#eef6ff', roughness: 0.04, transmission: 1, thickness: 0.05, ior: 1.5, clearcoat: 1, side: THREE.DoubleSide, envMapIntensity: 0 });
  const glassPBR = phys('#dfe6ee', 0.3, 0, { transparent: true, opacity: 0.7, side: THREE.DoubleSide });
  const glassMeshes = pair(new THREE.CylinderGeometry(0.1, 0.085, 0.3, 6, 1, true), new THREE.CylinderGeometry(0.1, 0.085, 0.3, 64, 1, true), [0, 0.15, 0], Gl);
  const waterMeshes = pair(new THREE.CylinderGeometry(0.093, 0.083, 0.2, 6), new THREE.CylinderGeometry(0.093, 0.083, 0.2, 64), [0, 0.1, 0], Gl);
  const waterM = new THREE.MeshPhysicalMaterial({ color: '#d8ecff', roughness: 0.03, transparent: true, opacity: 0.35, clearcoat: 1, envMapIntensity: 0 });
  const lemon = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.008, 32), phys('#f2d04a', 0.4, 0, { transparent: true, opacity: 0.9 }), [0.02, 0.18, 0], Gl, { rot: [1.2, 0, 0.3] }); lemon.visible = false;
  const caustT = canvasTex(512, 512, causticPaint); const caustM = new THREE.MeshBasicMaterial({ map: caustT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: new THREE.Color('#ffcf8a').multiplyScalar(2.2) });
  const caust = mesh(new THREE.PlaneGeometry(0.42, 0.42), caustM, [0.5, 0.004, 0.3], S, { rot: [-Math.PI / 2, 0, 0], cast: false });
  // phone on a brushed-metal stand + braided cable
  const standMeshes = [...pair(new THREE.BoxGeometry(0.5, 0.4, 0.06), rbox(0.5, 0.4, 0.06, 0.03, 3), [0.1, 0.03, -0.1], S, { rot: [-Math.PI / 2, 0, 0] }), ...pair(new THREE.BoxGeometry(0.42, 0.5, 0.05), rbox(0.42, 0.5, 0.05, 0.03, 3), [0.1, 0.26, -0.22], S, { rot: [-0.32, 0, 0] })];
  surface(standMeshes, '#b9bcc2', 0.3, 1, brushed, { size: 512, bump: 0.5 });
  const curve = new THREE.CatmullRomCurve3([[0.1, 0.05, -0.3], [0.15, 0.012, -0.5], [-0.2, 0.012, -0.62], [-0.45, 0.012, -0.3], [-0.95, 0.012, -0.2]].map((p) => new THREE.Vector3(...p)));
  const braid = (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#e9e9ec'; g.fillRect(0, 0, w, h); g.strokeStyle = gray ? 'rgba(0,0,0,.6)' : 'rgba(120,120,130,.6)'; g.lineWidth = 3; for (let x = -h; x < w; x += 10) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h, h); g.stroke(); g.beginPath(); g.moveTo(x + h, 0); g.lineTo(x, h); g.stroke(); } };
  surface(pair(new THREE.TubeGeometry(curve, 24, 0.009, 3), new THREE.TubeGeometry(curve, 160, 0.009, 12), [0, 0, 0], S), '#e9e9ec', 0.6, 0, braid, { size: 256, bump: 2, rep: [40, 1] });
  const ph = phone({ draw: feed }); ph.scale.setScalar(0.52); ph.position.set(0.1, 0.6, -0.1); ph.rotation.x = -0.3; S.add(ph);
  const scr = ph.userData.scr; let scrMesh = null; ph.traverse((m) => { if (m.isMesh && m.material.map === scr) scrMesh = m; }); scrMesh.material.color.setScalar(0);
  const phoneBody = []; ph.children.forEach((m) => { if (m.isMesh && m !== scrMesh) phoneBody.push({ m, real: m.material }); });
  const smudgeT = canvasTex(256, 512, (g, w, h) => { g.clearRect(0, 0, w, h); const r = rng(33); for (let i = 0; i < 9; i++) { const x = r() * w, y = r() * h; for (let k = 0; k < 7; k++) { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(x, y, 10 + k * 4, 14 + k * 5, r(), 0, 6.29); g.stroke(); } } });
  const smudge = mesh(new THREE.PlaneGeometry(0.98, 2.06), new THREE.MeshBasicMaterial({ map: smudgeT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), [0, 0, 0.06], ph, { cast: false });
  // contact shadows (ambient occlusion) under everything
  const blobT = canvasTex(128, 128, blob); const aoM = new THREE.MeshBasicMaterial({ map: blobT, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  [[0.84, 0.55, 0.6], [0.56, 0.06, 0.3], [-0.66, -0.52, 0.5], [0.1, -0.12, 0.7], [-0.22, 0.42, 1.2]].forEach(([x, z, s]) => mesh(new THREE.PlaneGeometry(s, s * (s > 1 ? 0.45 : 1)), aoM, [x, 0.002, z], S, { rot: [-Math.PI / 2, 0, 0], cast: false }));
  const wallAO = mesh(new THREE.PlaneGeometry(3, 0.5), new THREE.MeshBasicMaterial({ map: canvasTex(32, 128, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(0,0,0,.8)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), transparent: true, opacity: 0, depthWrite: false }), [0, 0.25, -1.145], S, { cast: false });
  // volumetric light shafts through the blinds
  const shaftT = canvasTex(256, 512, shaftPaint); const shaftM = new THREE.MeshBasicMaterial({ map: shaftT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const shafts = [0, 1, 2].map((i) => { const m = mesh(new THREE.PlaneGeometry(1.0, 2.4), shaftM, [0.42 - i * 0.12, 1.0, -0.55], S, { cast: false }); m.rotation.set(-0.95, 0.35 + i * 0.12, 0.25); return m; });
  // dust motes + sun light
  const dustM = new THREE.MeshBasicMaterial({ color: '#ffd9a8', transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
  const ND = 900, dseed = []; for (let i = 0; i < ND; i++) dseed.push([-1.0 + R() * 2.0, 0.1 + R() * 2.1, -1.0 + R() * 1.7, R() * 6.28, 0.4 + R()]);
  const dust = new THREE.InstancedMesh(new THREE.SphereGeometry(0.005, 6, 4), dustM, ND); dust.frustumCulled = false; scene.add(dust); const tmp = new THREE.Object3D();
  const sunL = new THREE.PointLight('#ffa860', 0, 6, 1.4); sunL.position.set(0.62, 1.4, -0.8); scene.add(sunL);
  const sunWorld = new THREE.Vector3(0.62 - 0.475 + 0.95 * 0.38, 1.55 + 0.6 - 1.2 * 0.7, -1.13);
  const box = redlensBox(0.52); box.position.set(0.1, 0, 0.86); box.rotation.y = 0.03; S.add(box); box.visible = false;

  key.castShadow = false;
  return { frame(f) {
    const on = (n, d = 10) => ramp(f, B[n], B[n] + d);
    const bev = f >= B.bevel, pbr = on('pbr', 6), tex = f >= B.procedural, nrm = f >= B.normal, rgh = f >= B.roughness, refl = on('reflections', 14), gl = f >= B.glass, emis = on('emissive', 16), soft = f >= B.soft, ao = on('ambient', 12),
      sss = on('subsurface', 14), vol = on('volumetric', 16), part = on('particles', 20), caus = on('caustics', 14), dof = on('depth', 14), ca = on('chromatic', 10), bloom = on('bloom', 14), flare = on('lens', 12), grain = on('film', 8), grade = on('color', 16);
    swaps.forEach(([a, b]) => { a.visible = !bev; b.visible = bev; });
    const tier = pbr < 0.5 ? 0 : 1 + (tex ? 1 : 0) + (nrm ? 1 : 0) + (rgh ? 1 : 0);
    for (const s of surfaces) { const m = s.v[tier]; s.meshes.forEach((x) => { x.material = m; }); if (m !== clay) { m.envMapIntensity = refl * 1.1; m.clearcoat = s.cc * Math.max(0.3, refl); } }
    leavesB.material = leafMats[pbr > 0.5 ? 1 : 0]; leafMats[1].envMapIntensity = refl * 0.6; leafMats[1].emissiveIntensity = 1.1 * sss; peb.visible = stems.visible = tex; legM.opacity = tex ? 1 : 0;
    cremaMesh.material = cremaM[pbr < 0.5 ? 0 : tex ? 2 : 1]; cremaM[1].envMapIntensity = cremaM[2].envMapIntensity = refl;
    glassMeshes.forEach((m) => { m.material = gl ? glassM : pbr > 0.5 ? glassPBR : clay; }); waterMeshes.forEach((m) => { m.material = pbr > 0.5 ? waterM : clay; }); glassM.envMapIntensity = waterM.envMapIntensity = glassPBR.envMapIntensity = 0.3 + refl; lemon.visible = gl;
    phoneBody.forEach(({ m, real }) => { m.material = pbr > 0.5 ? real : clay; real.envMapIntensity = 0.2 + refl; }); smudge.material.opacity = rgh ? 0.12 * (1 - ramp(f, B.ten - 6, B.ten + 6)) : 0;
    // lighting: flat clay light, then sunset through the window
    hemi.color.set('#ffffff').lerp(new THREE.Color('#56609a'), emis); hemi.groundColor.set('#4a4d55'); hemi.intensity = lerp(1.6, 0.26, emis);
    const kk = ramp(f, B.temp - 6, B.temp + 6); key.color.set('#ffffff').lerp(new THREE.Color('#ffa458'), emis);
    key.position.set(lerp(1.0, 0.9, kk), lerp(2.3, 2.0, kk), lerp(-1.6, 2.6, kk)); key.target.position.set(lerp(-0.1, 0.1, kk), 0.15, lerp(0.3, 0.8, kk)); key.target.updateMatrixWorld(); key.angle = 0.8; key.penumbra = 0.85;
    key.intensity = lerp(24, 42, emis) + 40 * kk; key.castShadow = soft; key.shadow.radius = 7; key.shadow.bias = -0.0004;
    rim.position.set(-1.4, 1.4, 2.4); rim.target.position.set(0, 0.4, 0); rim.target.updateMatrixWorld(); rim.intensity = 16 * emis; rim.color.set('#9fb4ff');
    sunL.intensity = 5 * emis; win.material.color.setScalar(0.22 + 1.1 * emis); scrMesh.material.color.setScalar(1.2 * emis);
    aoM.opacity = 0.75 * ao; wallAO.material.opacity = 0.6 * ao; shaftM.opacity = 0.32 * vol * (1 - 0.6 * kk);
    dustM.opacity = 0.85 * part; dust.visible = part > 0; steamM.opacity = 0.45 * part; steamT.offset.y = -f * 0.004; steam.forEach((m, i) => (m.rotation.y = i * 1.57 + f * 0.004));
    caustM.opacity = 0.9 * caus; caust.rotation.z = Math.sin(f * 0.02) * 0.06;
    if (part > 0) { for (let i = 0; i < ND; i++) { const [x, y, z, p0, sp] = dseed[i]; tmp.position.set(x + Math.sin(f * 0.01 * sp + p0) * 0.15, y + ((f * 0.0015 * sp) % 0.3) - 0.15, z + Math.cos(f * 0.008 * sp + p0) * 0.1); tmp.scale.setScalar(0.6 + (i % 5) * 0.25); tmp.updateMatrix(); dust.setMatrixAt(i, tmp.matrix); } dust.instanceMatrix.needsUpdate = true; }
    if (f >= B.ten - 4) ph.setGlass(1 - ease.in(ramp(f, Math.max(B.ten - 4, B.red - 24), B.red - 2))); else ph.setGlass(null);
    box.visible = f >= B.temp; if (box.visible) box.scale.setScalar(Math.max(0.001, Math.min(1.04, ease.back(ramp(f, B.temp, B.temp + 12)))));
    // camera: wide, slow drift in across all twenty, then settle on the phone + box
    // camera path: wide, then close-ups that show off each surface keyword, then back out, then the phone + box
    const hold = (a, b, p, l) => [[B[a] + 10, p, l], [B[b] - 6, p, l]];
    const K = [[0, [-0.5, 1.55, 5.0], [0, 0.78, -0.1]], [B.procedural - 6, [-0.1, 1.12, 3.7], [0.05, 0.52, 0]],
      ...hold('procedural', 'normal', [-0.25, 0.7, 2.0], [-0.2, 0.12, 0.2]), ...hold('normal', 'roughness', [-0.08, 0.55, 1.55], [-0.18, 0.05, 0.3]), ...hold('roughness', 'reflections', [0.22, 0.72, 1.55], [0.1, 0.46, -0.1]),
      ...hold('reflections', 'glass', [0.92, 0.5, 1.85], [0.84, 0.12, 0.55]), ...hold('glass', 'emissive', [0.66, 0.42, 1.05], [0.56, 0.17, 0.06]), ...hold('emissive', 'ambient', [0.3, 1.05, 3.2], [0.12, 0.6, -0.1]),
      ...hold('ambient', 'subsurface', [0.2, 0.62, 1.9], [0.2, 0.1, 0.0]), ...hold('subsurface', 'volumetric', [-0.35, 0.82, 1.9], [-0.62, 0.55, -0.5]), ...hold('volumetric', 'caustics', [0.2, 1.15, 3.3], [0.25, 0.8, -0.3]),
      ...hold('caustics', 'depth', [0.72, 0.6, 1.35], [0.52, 0.04, 0.28]), [B.depth + 12, [0.35, 1.0, 3.0], [0.12, 0.55, -0.1]], [B.same, [0.38, 1.05, 3.25], [0.12, 0.6, -0.1]], [B.temp + 10, [0.1, 0.8, 3.7], [0.1, 0.46, 0.3]]];
    let ki = 0; while (ki < K.length - 2 && f >= K[ki + 1][0]) ki++; const [f0, p0, l0] = K[ki], [f1, p1, l1] = K[ki + 1]; const kt = ease.io(clamp((f - f0) / Math.max(1, f1 - f0)));
    const pos = lerp3(p0, p1, kt), look = lerp3(l0, l1, kt); const ek = ramp(f, B.ten, B.temp + 10);
    const sway = Math.sin(f * 0.011) * 0.03 * (1 - ek); setCam([pos[0] + sway, pos[1] + Math.sin(f * 0.017) * 0.01 * (1 - ek), pos[2]], look, 34);
    let flareFx = null; if (flare > 0) { camera.updateMatrixWorld(); const v = sunWorld.clone().project(camera); flareFx = { x: (v.x + 1) / 2, y: (1 - v.y) / 2, k: flare * (1 - ramp(f, B.ten - 6, B.ten + 10)) }; }
    let step = null; STEPS.forEach(([n, label], i) => { const nxt = i < STEPS.length - 1 ? B[STEPS[i + 1][0]] : B.same; if (f >= B[n] && f < nxt) step = { t: ramp(f, B[n], B[n] + 6), label, n: i + 1, of: 20, y: 250 }; });
    if (f < B.add) step = { t: ramp(f, 4, 12), label: 'Your Claude video', y: 250 };
    if (f >= B.ten && f < B.temp + 6) step = { t: ramp(f, B.ten, B.ten + 8) * (1 - ramp(f, B.temp - 4, B.temp + 6)), label: 'Redlens', n: 21, of: 20, y: 250 };
    const dofK = dof * (1 - ramp(f, B.ten - 6, B.ten + 6));
    return { step, fx: { bloom: bloom * 0.75, vignette: grade, dof: dofK, focusY: 0.5, focusR: 0.2, grade, ca: ca * 0.8 * (1 - ramp(f, B.ten - 6, B.ten + 6)), grain: grain * 0.7, flare: flareFx } };
  } };
}
