// engine: studio  —  "What if you asked AI for a disco ball?" Twenty rendering keywords at a New Year's party, every surface detailed;
// ends on "at midnight, every screen comes out" with the Redlens box. No phone opener, no presenter.
import { THREE, scene, camera, key, rim, hemi, phys, mesh, group, rbox, canvasTex, instanced, rng, phone, redlensBox, setCam, ease, ramp, lerp, lerp3, clamp } from '../../web/studio.js';

const WORDS = await (await fetch(new URL('./words.json', import.meta.url))).json();
const low = WORDS.map((w) => w.w.toLowerCase().replace(/[^a-z0-9'-]/g, ''));
const at = (w, after = 0, off = -2) => { const i = low.indexOf(w, after); if (i < 0) throw new Error('word ' + w); return Math.max(0, Math.round(WORDS[i].s * 30) + off); };
const iB = low.indexOf('bevel');
const STEPS = [['bevel', 'Bevel + Subdivision'], ['pbr', 'PBR Materials'], ['instancing', 'Instancing'], ['procedural', 'Procedural Textures'], ['normal', 'Normal Maps'], ['roughness', 'Roughness Maps'], ['reflections', 'Reflections'],
  ['emissive', 'Emissive Lighting'], ['soft', 'Soft Shadows'], ['ambient', 'Ambient Occlusion'], ['subsurface', 'Subsurface Scattering'], ['fabric', 'Fabric Sheen'], ['volumetric', 'Volumetric Light'], ['caustics', 'Caustics'], ['particles', 'Particles'],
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

// ---------- party painters ----------
const danceFloor = (g, w, h, gray) => { const n = 8, s = w / n; const cols = ['#1a1030', '#101a30', '#20102a', '#0e1424']; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = gray ? ((x + y) % 2 ? '#707070' : '#909090') : cols[(x * 3 + y * 5) % 4]; g.fillRect(x * s, y * s, s, s); }
  g.strokeStyle = gray ? '#202020' : '#05060a'; g.lineWidth = 6; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); } noiseFill(g, w, h, 20000, 0.15, 151, '255,255,255', 1.4); };
const velvet = (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#3a0a18'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 4) { const v = (Math.sin(x * 0.045) + 1) / 2; g.fillStyle = gray ? `rgba(255,255,255,${v * 0.3})` : `rgba(255,120,150,${v * 0.12})`; g.fillRect(x, 0, 3, h); } noiseFill(g, w, h, 20000, 0.2, 152, '0,0,0', 1.4); };
const satin = (c) => (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : c; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 3) { g.fillStyle = `rgba(255,255,255,${(Math.sin(x * 0.12) + 1) * (gray ? 0.15 : 0.05)})`; g.fillRect(x, 0, 2, h); } noiseFill(g, w, h, 6000, 0.1, 153, '0,0,0', 1.2); };
const hatPaint = (a, b) => (g, w, h, gray) => { g.fillStyle = gray ? '#d0d0d0' : a; g.fillRect(0, 0, w, h); g.fillStyle = gray ? '#404040' : b; for (let x = -h; x < w; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 18, 0); g.lineTo(x + 18 + h, h); g.lineTo(x + h, h); g.fill(); } noiseFill(g, w, h, 4000, 0.4, 154, '255,240,200', 1.2); };
const glitter2 = (g, w, h, gray) => { g.fillStyle = gray ? '#808080' : '#c9a24a'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 30000, 1, 155, '255,255,255', 1.6); noiseFill(g, w, h, 30000, 0.7, 156, '0,0,0', 1.6); };

export function build() {
  const R = rng(161); const S = group([0, 0, 0]);
  // dance floor, velvet curtain wall, side walls
  surface(pair(new THREE.PlaneGeometry(8, 8), new THREE.PlaneGeometry(8, 8), [0, 0, 0], S, { rot: [-Math.PI / 2, 0, 0], cast: false }), '#151a28', 0.25, 0.3, danceFloor, { bump: 1.5, rep: [2, 2], cc: 1 });
  const cg = new THREE.PlaneGeometry(9, 6, 240, 1); { const p = cg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.12 * Math.sin(p.getX(i) * 9) + 0.04 * Math.sin(p.getX(i) * 23)); cg.computeVertexNormals(); }
  surface(pair(new THREE.PlaneGeometry(9, 6), cg, [0, 3, -2.2], S, { cast: false }), '#3a0a18', 0.8, 0, velvet, { bump: 2, rep: [3, 1] });
  // disco ball + chain
  const BY = 1.75, BR = 0.36; const ballMeshes = pair(new THREE.IcosahedronGeometry(BR, 1), new THREE.SphereGeometry(BR, 96, 64), [0, BY, 0], S); const ballS = surface(ballMeshes, '#9aa0aa', 0.35, 1, null, {});
  mesh(new THREE.CylinderGeometry(0.008, 0.008, 2, 6), phys('#8a8f98', 0.3, 1), [0, BY + BR + 1, 0], S, { cast: false }); mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.05, 16), phys('#8a8f98', 0.3, 1), [0, BY + BR + 0.02, 0], S);
  const tileM = phys('#d8dde6', 0.28, 0.85, { clearcoat: 1 }); tileM.envMapIntensity = 0; const NT = 2600, tiles = []; for (let i = 0; i < NT; i++) { const y = 1 - (i + 0.5) * 2 / NT, r = Math.sqrt(1 - y * y), a = i * 2.39996; tiles.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)); }
  const Ball = group([0, BY, 0], S); const tv = new THREE.Vector3(); const tileIM = instanced(new THREE.BoxGeometry(0.03, 0.03, 0.006), tileM, NT, (d, i) => { const n = tiles[i]; d.position.copy(n).multiplyScalar(BR + 0.004); tv.copy(n).multiplyScalar(2); d.lookAt(tv); }, Ball); tileIM.visible = false; tileIM.castShadow = false;
  for (let i = 0; i < NT; i++) tileIM.setColorAt(i, new THREE.Color().setHSL(0.6, 0.05, 0.75 + R() * 0.25)); tileIM.instanceColor.needsUpdate = true;
  const NG = 260, gl = []; for (let i = 0; i < NG; i++) gl.push([Math.floor(R() * NT), R() * 6.28, 0.6 + R()]);
  const glintM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const glints = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.034, 0.034), glintM, NG); glints.frustumCulled = false; Ball.add(glints); const gtmp = new THREE.Object3D();
  // round party table with a satin cloth (fabric sheen), party hats, glitter confetti
  const clothP = []; for (let k = 0; k <= 16; k++) { const t = k / 16; clothP.push(new THREE.Vector2(0.72 + t * 0.06, 0.78 - t * 0.76)); } clothP.unshift(new THREE.Vector2(0, 0.79), new THREE.Vector2(0.7, 0.79));
  const clothG = new THREE.LatheGeometry(clothP, 240); { const p = clothG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i); if (y < 0.78) { const a = Math.atan2(z, x), k = (0.78 - y) / 0.76, f = 1 + 0.035 * Math.sin(a * 18) * k; p.setX(i, x * f); p.setZ(i, z * f); } } clothG.computeVertexNormals(); }
  const clothS = surface(pair(new THREE.CylinderGeometry(0.75, 0.78, 0.79, 8), clothG, [0, 0, 0], S, { rot: [0, 0, 0] }), '#c9a24a', 0.45, 0.2, satin('#c9a24a'), { size: 512, bump: 0.8, cc: 0.2, rep: [6, 1] });
  const hatS = []; [[-0.35, 0.18, '#1a1a1e', '#c9a24a'], [0.38, -0.12, '#c8202e', '#ffffff'], [0.05, -0.38, '#2f6fd0', '#c9a24a']].forEach(([x, z, a, b], i) => { const hs = surface(pair(new THREE.ConeGeometry(0.09, 0.26, 6, 1, true), new THREE.ConeGeometry(0.09, 0.26, 48, 1, true), [x, 0.79 + 0.13, z], S, { rot: [0.15 * (i - 1), 0, 0.2 * (i - 1)] }), a, 0.4, 0.2, hatPaint(a, b), { size: 256, bump: 1, cc: 0.4, side: THREE.DoubleSide }); hatS.push(hs);
    mesh(new THREE.SphereGeometry(0.025, 12, 8), phys('#f2f2f2', 0.9), [x + 0.035 * (i - 1), 0.79 + 0.26, z], S); });
  const confM = phys('#ffffff', 0.25, 0.8, { side: THREE.DoubleSide }); confM.envMapIntensity = 0; const confCols = ['#c9a24a', '#e8e8f0', '#c8202e', '#2f6fd0'].map((c) => new THREE.Color(c));
  const confTable = instanced(new THREE.PlaneGeometry(0.02, 0.012), confM, 260, (d) => { const a = R() * 6.28, r = Math.sqrt(R()) * 0.66; d.position.set(Math.cos(a) * r, 0.792, Math.sin(a) * r); d.rotation.set(-Math.PI / 2, 0, R() * 6); }, S); confTable.castShadow = false; confTable.visible = false;
  for (let i = 0; i < 260; i++) confTable.setColorAt(i, confCols[i % 4]); confTable.instanceColor.needsUpdate = true;
  // balloons (subsurface latex) with ribbons
  const balCols = ['#c9a24a', '#1a1a1e', '#e8e2f4', '#c9a24a', '#c8202e', '#e8e2f4']; const balloons = []; const balP = [[-1.05, 1.3, -0.6], [-0.8, 1.55, -0.9], [-1.25, 1.65, -1.0], [1.0, 1.25, -0.7], [1.25, 1.55, -1.0], [0.85, 1.7, -1.15]];
  balP.forEach(([x, y, z], i) => { const [a, b] = pair(new THREE.IcosahedronGeometry(0.2, 1), new THREE.SphereGeometry(0.2, 48, 32).scale(1, 1.18, 1), [x, y, z], S); const c = balCols[i];
    const m = [clay, phys(c, 0.3, c === '#c9a24a' ? 0.7 : 0, { clearcoat: 1 }), phys(c, 0.25, c === '#c9a24a' ? 0.7 : 0, { clearcoat: 1, emissive: new THREE.Color(c === '#1a1a1e' ? '#3a3a50' : c), emissiveIntensity: 0 })]; m.forEach((q) => { if (q !== clay) q.envMapIntensity = 0; }); balloons.push({ meshes: [a, b], m });
    const knot = mesh(new THREE.ConeGeometry(0.025, 0.04, 12), m[1], [x, y - 0.25, z], S); balloons[i].meshes.push(knot);
    const c2 = new THREE.CatmullRomCurve3([[x, y - 0.27, z], [x * 0.9 + 0.05, y - 0.7, z + 0.1], [x * 0.6, 0.79, z * 0.4 + 0.2]].map((p) => new THREE.Vector3(...p))); mesh(new THREE.TubeGeometry(c2, 30, 0.003, 4), phys('#e8e8f0', 0.3, 0.5), [0, 0, 0], S, { cast: false }); });
  // spotlight fixtures + floor glow tiles
  const fixM = phys('#1a1c22', 0.3, 0.8); const lensM = [0, 1].map(() => new THREE.MeshBasicMaterial({ color: '#222', toneMapped: false })); const fixP = [[-1.4, 2.9, -0.5], [1.4, 2.9, -0.5]];
  fixP.forEach(([x, y, z], i) => { const g = group([x, y, z], S); g.lookAt(0, BY, 0); mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.25, 32), fixM, [0, 0, 0], g, { rot: [Math.PI / 2, 0, 0] }); mesh(new THREE.CircleGeometry(0.09, 32), lensM[i], [0, 0, 0.126], g, { cast: false }); });
  const spotCols = ['#ff4a8a', '#4ab0ff']; const spotLights = fixP.map(([x, y, z], i) => { const s = new THREE.SpotLight(spotCols[i], 0, 6, 0.25, 0.6, 1.2); s.position.set(x, y, z); s.target.position.set(0, BY, 0); scene.add(s, s.target); return s; });
  const glowTiles = []; const gtM = ['#ff2a7a', '#2a8aff', '#c99aff', '#ffcf5a'].map((c) => new THREE.MeshBasicMaterial({ color: '#000', toneMapped: false, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  for (let i = 0; i < 14; i++) { const x = (Math.floor(R() * 8) - 4 + 0.5) * 0.5 * 2 / 2, z = (Math.floor(R() * 6) - 2 + 0.5) * 1.0 * 0.5; glowTiles.push(mesh(new THREE.PlaneGeometry(0.48, 0.48), gtM[i % 4], [x * 2, 0.004, z * 2 + 0.4], S, { rot: [-Math.PI / 2, 0, 0], cast: false })); }
  // AO, beams, reflected light spots (caustics), falling confetti
  const blobT = canvasTex(128, 128, blob); const aoM = new THREE.MeshBasicMaterial({ map: blobT, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); mesh(new THREE.PlaneGeometry(2.2, 2.2), aoM, [0, 0.006, 0], S, { rot: [-Math.PI / 2, 0, 0], cast: false });
  const beamT = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; const m = g.createLinearGradient(0, 0, w, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(0.5, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, w, h); });
  const beamMs = spotCols.map((c) => new THREE.MeshBasicMaterial({ map: beamT, color: new THREE.Color(c).multiplyScalar(1.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  fixP.forEach(([x, y, z], i) => { const from = new THREE.Vector3(x, y, z), to = new THREE.Vector3(0, BY, 0); const len = from.distanceTo(to); const cone = new THREE.ConeGeometry(0.34, len, 32, 1, true); cone.translate(0, -len / 2, 0); const m = mesh(cone, beamMs[i], [x, y, z], S, { cast: false }); m.lookAt(to); m.rotateX(-Math.PI / 2); });
  const NB = 48, rb = []; for (let i = 0; i < NB; i++) { const y = (R() - 0.3) * 1.2, a = R() * 6.28, r = Math.sqrt(Math.max(0, 1 - y * y)); rb.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)); }
  const rayM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff').multiplyScalar(1.4), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const rays = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.002, 0.008, 1, 6).translate(0, 0.5, 0), rayM, NB); rays.frustumCulled = false; S.add(rays);
  const spotT = canvasTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const spotM = new THREE.MeshBasicMaterial({ map: spotT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const NS = 220, sdirs = []; for (let i = 0; i < NS; i++) { const y = -0.6 + R() * 1.1, a = R() * 6.28, r = Math.sqrt(1 - y * y); sdirs.push([new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), R()]); }
  const spots = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.09, 0.09), spotM, NS); spots.frustumCulled = false; S.add(spots); for (let i = 0; i < NS; i++) spots.setColorAt(i, new THREE.Color(['#ffffff', '#ffb0d0', '#b0d8ff'][i % 3])); spots.instanceColor.needsUpdate = true;
  const fallM = phys('#ffffff', 0.25, 0.8, { side: THREE.DoubleSide }); fallM.envMapIntensity = 0.8; const NF = 700, fs = []; for (let i = 0; i < NF; i++) fs.push([(R() - 0.5) * 3.4, R(), (R() - 0.5) * 3 - 0.3, R() * 6.28, 0.5 + R()]);
  const falling = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.022, 0.012), fallM, NF); falling.frustumCulled = false; S.add(falling); for (let i = 0; i < NF; i++) falling.setColorAt(i, confCols[i % 4]); falling.instanceColor.needsUpdate = true;
  const tmp = new THREE.Object3D(); const ballWorld = new THREE.Vector3(-0.15, BY + 0.15, 0.3);
  const giftG = group([-0.05, 0.79, 0.42], S); const box = redlensBox(0.4); giftG.add(box); giftG.visible = false;

  key.castShadow = false;
  return { frame(f) {
    const on = (n, d = 10) => ramp(f, B[n], B[n] + d);
    const bev = f >= B.bevel, pbr = on('pbr', 6), inst = on('instancing', 16), tex = f >= B.procedural, nrm = f >= B.normal, rgh = f >= B.roughness, refl = on('reflections', 14), emis = on('emissive', 16), soft = f >= B.soft, ao = on('ambient', 12),
      sss = on('subsurface', 14), sheen = on('fabric', 12), vol = on('volumetric', 16), caus = on('caustics', 14), part = on('particles', 18), dof = on('depth', 14), bloom = on('bloom', 14), flare = on('lens', 12), grain = on('film', 8), grade = on('color', 16);
    swaps.forEach(([a, b]) => { a.visible = !bev; b.visible = bev; });
    const tier = pbr < 0.5 ? 0 : 1 + (tex ? 1 : 0) + (nrm ? 1 : 0) + (rgh ? 1 : 0);
    for (const s of surfaces) { const m = s.v[tier]; s.meshes.forEach((x) => { x.material = m; }); if (m !== clay) { m.envMapIntensity = 0.05 + refl * 1.2; m.clearcoat = s.cc * Math.max(0.3, refl); } }
    const spin = f * 0.008; Ball.rotation.y = spin; ballMeshes.forEach((m) => (m.rotation.y = spin));
    tileIM.visible = inst > 0; tileIM.count = Math.floor(NT * ease.out(inst)); glints.visible = refl > 0; glintM.opacity = refl * (0.5 + 0.5 * emis);
    if (refl > 0) { for (let i = 0; i < NG; i++) { const [ti, ph0, sp] = gl[i]; const n = tiles[ti]; const tw = Math.max(0, Math.sin(f * 0.15 * sp + ph0)); gtmp.position.copy(n).multiplyScalar(BR + 0.009); tv.copy(n).multiplyScalar(2); gtmp.lookAt(tv); gtmp.scale.setScalar(0.001 + tw * tw * 1.3); gtmp.updateMatrix(); glints.setMatrixAt(i, gtmp.matrix); } glints.instanceMatrix.needsUpdate = true; } tileM.envMapIntensity = 0.1 + refl * 2.2; tileM.roughness = rgh ? 0.22 : 0.35; confTable.visible = tex; confM.envMapIntensity = 0.1 + refl;
    balloons.forEach(({ meshes, m }) => { const mm = m[pbr < 0.5 ? 0 : sss > 0 ? 2 : 1]; meshes.forEach((x) => (x.material = mm)); m.forEach((q) => { if (q !== clay) { q.envMapIntensity = 0.1 + refl; q.emissiveIntensity = 0.35 * sss; } }); });
    clothS.v.forEach((m) => { if (m !== clay) { m.sheen = sheen; m.sheenRoughness = 0.3; m.sheenColor = new THREE.Color('#ffe8b0'); } });
    // lighting: flat clay light, then a dark party room with colored spots on the ball
    hemi.color.set('#ffffff').lerp(new THREE.Color('#5a3a8a'), emis); hemi.groundColor.set('#4a4d55').lerp(new THREE.Color('#1a1030'), emis); hemi.intensity = lerp(1.6, 0.22, emis);
    const kk = ramp(f, B.gift, B.red + 6); key.color.set('#ffffff').lerp(new THREE.Color('#ffd8b0'), emis);
    key.position.set(lerp(1.6, 1.2, emis), lerp(3.2, 3.0, emis), lerp(2.6, 1.6, emis)); key.target.position.set(0, lerp(1.0, 0.8, kk), lerp(0, 0.4, kk)); key.target.updateMatrixWorld(); key.angle = 0.6; key.penumbra = 0.8;
    key.intensity = lerp(28, 16, emis) + 26 * kk; key.castShadow = soft; key.shadow.radius = 6; key.shadow.bias = -0.0004;
    rim.position.set(-1.6, 2.2, 1.6); rim.target.position.set(0, 1.2, 0); rim.target.updateMatrixWorld(); rim.intensity = 14 * emis; rim.color.set('#c070ff');
    spotLights.forEach((s) => (s.intensity = 40 * emis)); lensM.forEach((m, i) => m.color.set('#222').lerp(new THREE.Color(spotCols[i]).multiplyScalar(2.2), emis));
    glowTiles.forEach((t, i) => { const c = new THREE.Color(['#ff2a7a', '#2a8aff', '#c99aff', '#ffcf5a'][i % 4]); const pulse = 0.5 + 0.5 * Math.sin(f * 0.12 + i * 1.7); t.material.color.set('#000').lerp(c.multiplyScalar(0.9 * pulse), emis); });
    aoM.opacity = 0.7 * ao; beamMs.forEach((m) => (m.opacity = 0.22 * vol)); rayM.opacity = 0.16 * vol;
    const ballC = new THREE.Vector3(0, BY, 0); const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), spin * 2);
    if (vol > 0) { for (let i = 0; i < NB; i++) { const d = rb[i].clone().applyQuaternion(q); tmp.position.copy(ballC).addScaledVector(d, BR); tmp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); tmp.scale.set(1, 3.2, 1); tmp.updateMatrix(); rays.setMatrixAt(i, tmp.matrix); } rays.instanceMatrix.needsUpdate = true; }
    rays.visible = vol > 0; spotM.opacity = caus; spots.visible = caus > 0;
    if (caus > 0) { for (let i = 0; i < NS; i++) { const [d0, s] = sdirs[i]; const d = d0.clone().applyQuaternion(q); let t = Infinity, nrmv = null;
      if (d.z < -0.01) { const tt = (-2.17 - ballC.z) / d.z; if (tt < t) { t = tt; nrmv = new THREE.Vector3(0, 0, 1); } } if (d.y < -0.01) { const tt = (0.008 - ballC.y) / d.y; if (tt < t) { t = tt; nrmv = new THREE.Vector3(0, 1, 0); } }
      if (!nrmv || t > 8) { tmp.scale.setScalar(0.001); } else { tmp.position.copy(ballC).addScaledVector(d, t); tmp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), nrmv); tmp.scale.setScalar(0.7 + s * 0.8); } tmp.updateMatrix(); spots.setMatrixAt(i, tmp.matrix); } spots.instanceMatrix.needsUpdate = true; }
    falling.visible = part > 0; if (part > 0) { for (let i = 0; i < NF; i++) { const [x, p, z, a, sp] = fs[i]; const t = (p + f * 0.003 * sp) % 1; tmp.position.set(x + Math.sin(t * 9 + a) * 0.1, 3.0 - t * 3.0, z); tmp.rotation.set(f * 0.1 * sp + a, a, f * 0.07); tmp.scale.setScalar(1); tmp.updateMatrix(); falling.setMatrixAt(i, tmp.matrix); } falling.instanceMatrix.needsUpdate = true; }
    giftG.visible = f >= B.red - 4; if (giftG.visible) giftG.scale.setScalar(Math.max(0.001, Math.min(1.04, ease.back(ramp(f, B.red - 4, B.red + 10)))));
    // camera: wide, then holds on what each keyword changes, then back out, then the box
    const hold = (a, b, p, l) => [[B[a] + 10, p, l], [B[b] - 6, p, l]];
    const W = [0, 1.35, 4.4], WL = [0, 1.2, -0.2];
    const K = [[0, W, WL], [B.instancing - 6, [0.1, 1.5, 3.4], [0, 1.45, 0]],
      ...hold('instancing', 'procedural', [0.38, 1.85, 1.15], [0, 1.72, 0]), ...hold('procedural', 'normal', [0.45, 1.15, 1.6], [0.05, 0.85, 0]), ...hold('normal', 'roughness', [0.7, 0.45, 2.2], [0.2, 0.0, 0.8]),
      ...hold('roughness', 'reflections', [-0.3, 1.8, 1.05], [0, 1.75, 0]), ...hold('reflections', 'emissive', [0.25, 1.65, 0.95], [0, 1.72, 0]), ...hold('emissive', 'soft', [0, 1.3, 4.2], [0, 1.25, -0.3]),
      ...hold('soft', 'ambient', [0.6, 1.2, 3.2], [0, 0.9, 0]), ...hold('ambient', 'subsurface', [0.55, 0.55, 1.9], [0, 0.4, 0]), ...hold('subsurface', 'fabric', [-0.7, 1.3, 1.1], [-1.0, 1.4, -0.8]),
      ...hold('fabric', 'volumetric', [0.55, 0.65, 1.4], [0.3, 0.5, 0.3]), ...hold('volumetric', 'caustics', [0, 0.7, 3.9], [0, 1.6, -0.5]), ...hold('caustics', 'particles', [0.3, 1.4, 2.6], [0.1, 1.3, -2.1]),
      ...hold('particles', 'depth', [0, 1.3, 3.0], [0, 1.3, 0]), [B.depth + 12, [0.2, 1.75, 1.6], [0, 1.72, 0]], [B.same, W, WL], [B.gift + 4, W, WL], [B.temp + 10, [0.0, 1.25, 3.1], [0.0, 1.0, 0.2]]];
    let ki = 0; while (ki < K.length - 2 && f >= K[ki + 1][0]) ki++; const [f0, p0, l0] = K[ki], [f1, p1, l1] = K[ki + 1]; const kt = ease.io(clamp((f - f0) / Math.max(1, f1 - f0)));
    const pos = lerp3(p0, p1, kt), look = lerp3(l0, l1, kt); const ek = ramp(f, B.gift, B.temp + 10);
    const sway = Math.sin(f * 0.011) * 0.02 * (1 - ek); setCam([pos[0] + sway, pos[1] + Math.sin(f * 0.017) * 0.006, pos[2]], look, 34);
    let flareFx = null; if (flare > 0) { camera.updateMatrixWorld(); const v = ballWorld.clone().project(camera); if (v.z < 1) flareFx = { x: (v.x + 1) / 2, y: (1 - v.y) / 2, k: flare * 0.5 * (0.6 + 0.4 * Math.sin(f * 0.2)) * (1 - ramp(f, B.gift, B.red)) }; }
    let step = null; STEPS.forEach(([n, label], i) => { const nxt = i < STEPS.length - 1 ? B[STEPS[i + 1][0]] : B.same; if (f >= B[n] && f < nxt) step = { t: ramp(f, B[n], B[n] + 6), label, n: i + 1, of: 20, y: 250 }; });
    if (f >= B.red - 4 && f < B.temp + 6) step = { t: ramp(f, B.red - 4, B.red + 4) * (1 - ramp(f, B.temp - 4, B.temp + 6)), label: 'Redlens', y: 250 };
    const dofK = dof * (1 - ramp(f, B.same, B.same + 12));
    return { step, fx: { bloom: bloom * 0.7, vignette: grade, dof: dofK, focusY: 0.5, focusR: 0.2, grade, grain: grain * 0.7, flare: flareFx } };
  } };
}
