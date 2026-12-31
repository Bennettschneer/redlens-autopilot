// engine: studio  —  REDLENS GLASS: product-only Keyframes ad, every render trick on the product itself (procedural + normal-mapped floors,
// clearcoat glass, edge glints, red caustics, volumetric beams, dust, DOF, bloom, flare, chromatic aberration, grain, grade). Synced to exact word timestamps.
import { THREE, scene, camera, key, rim, hemi, phys, glow, mesh, group, rbox, canvasTex, redraw, instanced, rng, phone, redlensBox, lightAt, setCam, shotCam, ease, ramp, lerp, lerp3, clamp } from '../../web/studio.js';

const WORDS = await (await fetch(new URL('./words.json', import.meta.url))).json();
const low = WORDS.map((w) => w.w.toLowerCase().replace(/[^a-z0-9'-]/g, ''));
const at = (w, after = 0, off = -3) => { const i = low.indexOf(w, after); if (i < 0) throw new Error('word ' + w); return Math.max(0, Math.round(WORDS[i].s * 30) + off); };
const iR2 = low.indexOf('redlens', low.indexOf('redlens') + 1);
export const B = { meet: at('meet'), nine: at('nine'), inside: at('look'), lab: at('lab'), stat: at('twenty-eight'), no: at('no'), works: at('just'), day: at('day'), red2: Math.round(WORDS[iR2].s * 30) - 4, price: at('thirty-five') };
B.end = Math.round(WORDS[WORDS.length - 1].e * 30) + 50; export const TOTAL = B.end;
const ST = { crack: [0, 0, 0], box: [30, 0, 0], hit: [60, 0, 0], layers: [90, 0, 0], stat: [120, 0, 0], phone: [150, 0, 0] };
const o = (p, d) => [p[0] + d[0], p[1] + d[1], p[2] + d[2]];

function crackPaint(g, w, h, k) { g.clearRect(0, 0, w, h); const r = rng(7); const cx = w * 0.56, cy = h * 0.38; g.lineCap = 'round';
  for (let i = 0; i < 22; i++) { let a = (i / 22) * 6.28 + r() * 0.2, x = cx, y = cy; const len = (0.35 + r() * 0.65) * h * 0.75 * k; let d = 0; g.beginPath(); g.moveTo(x, y);
    while (d < len) { const s = 14 + r() * 24; a += (r() - 0.5) * 0.5; x += Math.cos(a) * s; y += Math.sin(a) * s; d += s; g.lineTo(x, y); } g.strokeStyle = `rgba(235,245,255,${0.55 + r() * 0.4})`; g.lineWidth = 1.5 + r() * 2.5; g.stroke(); }
  for (let ring = 1; ring <= 4; ring++) { if (k < ring * 0.2) break; g.beginPath(); for (let t = 0; t <= 6.3; t += 0.25) { const rr = ring * 44 * (0.85 + r() * 0.3); g.lineTo(cx + Math.cos(t) * rr, cy + Math.sin(t) * rr); } g.strokeStyle = 'rgba(235,245,255,.5)'; g.lineWidth = 1.5; g.stroke(); }
  const gl = g.createRadialGradient(cx, cy, 0, cx, cy, 60); gl.addColorStop(0, `rgba(255,255,255,${0.9 * Math.min(1, k * 3)})`); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(cx - 60, cy - 60, 120, 120); }
function feed(g, w, h, s = 0) { g.fillStyle = '#0f1218'; g.fillRect(0, 0, w, h); const R = rng(3); const cols = [['#ff8a5c', '#ff4f7a'], ['#5cc8ff', '#3a6bff'], ['#b78cff', '#ff6fd8'], ['#ffd25c', '#ff8a3a'], ['#5cffb0', '#2fb7ff'], ['#ff8a5c', '#ff4f7a'], ['#5cc8ff', '#3a6bff']];
  for (let i = 0; i < 7; i++) { const y = 140 + i * 300 - (s % 300) - Math.floor(s / 300) * 0; const [a, b] = cols[(i + Math.floor(s / 300)) % 7]; const gr = g.createLinearGradient(30, y, w - 30, y + 260); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.beginPath(); g.roundRect(30, y, w - 60, 260, 30); g.fill();
    g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(60, y + 200, 180 + R() * 160, 18); }
  g.fillStyle = '#0f1218'; g.fillRect(0, 0, w, 120); g.fillStyle = '#fff'; g.font = '700 54px "DM Sans"'; g.textAlign = 'center'; g.fillText('11:58', w / 2, 82); }

export function build() {
  const R = rng(31);
  const nf = (g, w, h, n, a, seed, col, sz) => { const r = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${col},${r() * a})`; const q = sz * (0.5 + r()); g.fillRect(r() * w, r() * h, q, q); } };
  const floorT = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#0d0e12'; g.fillRect(0, 0, w, h); nf(g, w, h, 60000, 0.25, 3, '255,255,255', 1.4); nf(g, w, h, 60000, 0.5, 4, '0,0,0', 2); const r = rng(5); g.strokeStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 40; i++) { g.lineWidth = 1 + r() * 2; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 12; k++) { x += (r() - 0.5) * 120; y += (r() - 0.5) * 120; g.lineTo(x, y); } g.stroke(); } });
  const floorB = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); nf(g, w, h, 80000, 0.6, 6, '255,255,255', 1.6); nf(g, w, h, 80000, 0.6, 7, '0,0,0', 1.6); });
  const floorR = canvasTex(512, 512, (g, w, h) => { g.fillStyle = 'rgb(90,90,90)'; g.fillRect(0, 0, w, h); const r = rng(8); for (let i = 0; i < 30; i++) { const x = r() * w, y = r() * h, q = 30 + r() * 90; const gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, 'rgba(20,20,20,.9)'); gr.addColorStop(1, 'rgba(20,20,20,0)'); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); } });
  [floorT, floorB, floorR].forEach((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 8); }); floorB.colorSpace = floorR.colorSpace = THREE.NoColorSpace;
  const floorM = phys('#ffffff', 1, 0.2, { map: floorT, bumpMap: floorB, bumpScale: 1.5, roughnessMap: floorR, clearcoat: 0.35, clearcoatRoughness: 0.3 });
  const studio = (p) => { mesh(new THREE.CircleGeometry(30, 64), floorM, p, scene, { rot: [-Math.PI / 2, 0, 0], cast: false }); };
  const caustT = canvasTex(512, 512, (g, w, h) => { const r = rng(19); const pts = []; for (let i = 0; i < 260; i++) pts.push([r() * w, r() * h]); g.lineWidth = 3;
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]); if (d < 48) { g.strokeStyle = `rgba(255,236,220,${1 - d / 48})`; g.beginPath(); g.moveTo(...pts[i]); g.quadraticCurveTo(pts[i][0] + 12, pts[j][1] - 8, ...pts[j]); g.stroke(); } }
    g.globalCompositeOperation = 'destination-in'; const m = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, w, h); });
  const caustM = new THREE.MeshBasicMaterial({ map: caustT, color: new THREE.Color('#ff4a3a').multiplyScalar(1.8), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const beamT = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; const m = g.createLinearGradient(0, 0, w, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(0.5, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, w, h); });
  const beam = (p, c = '#ffe2d0', h = 4.5, r = 1.1, op = 0.1) => { const cg = new THREE.ConeGeometry(r, h, 48, 1, true); cg.translate(0, -h / 2, 0); return mesh(cg, new THREE.MeshBasicMaterial({ map: beamT, color: new THREE.Color(c), transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), [p[0], p[1] + h, p[2]], scene, { cast: false }); };
  const glintT = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,240,230,.6)'); gr.addColorStop(1, 'rgba(255,200,180,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(w / 2 - 1, 0, 2, h); g.fillRect(0, h / 2 - 1, w, 2); });
  const glintM = new THREE.SpriteMaterial({ map: glintT, color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const edgeGlint = (parent, s = 0.35) => { const sp = new THREE.Sprite(glintM); sp.scale.setScalar(s); parent.add(sp); return sp; };
  const edgePt = (t, w = 1.0, h = 2.1) => { const per = 2 * (w + h); let d = (((t % 1) + 1) % 1) * per; if (d < w) return [-w / 2 + d, h / 2]; d -= w; if (d < h) return [w / 2, h / 2 - d]; d -= h; if (d < w) return [w / 2 - d, -h / 2]; d -= w; return [-w / 2, -h / 2 + d]; };
  Object.values(ST).forEach((p) => studio(p));
  const glassMat = () => phys('#cfe0ff', 0.04, 0, { transparent: true, opacity: 0.22, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.2, side: THREE.DoubleSide, depthWrite: false });
  const edgeMat = phys('#e8f0ff', 0.08, 0.2, { clearcoat: 1, envMapIntensity: 2.5, transparent: true, opacity: 0.75 });
  const redLayerMat = phys('#ff2a2a', 0.15, 0, { transparent: true, opacity: 0.32, emissive: new THREE.Color('#ff2a1a'), emissiveIntensity: 0.25, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1 });
  function protector(scale = 1, red = true) { // a phone-shaped tempered-glass plate with a polished edge and the red layer inside
    const g = new THREE.Group(); mesh(rbox(1.0, 2.1, 0.028, 0.16, 8), glassMat(), [0, 0, 0], g, { cast: false });
    const ring = new THREE.Shape(); const hole = new THREE.Path(); const rr = (s, w, h, r) => { s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); };
    rr(ring, 1.0, 2.1, 0.16); rr(hole, 0.97, 2.07, 0.145); ring.holes.push(hole); mesh(new THREE.ExtrudeGeometry(ring, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 3, curveSegments: 24 }).translate(0, 0, -0.015), edgeMat, [0, 0, 0], g, { cast: false });
    if (red) mesh(rbox(0.96, 2.06, 0.004, 0.15, 8), redLayerMat, [0, 0, 0], g, { cast: false });
    mesh(new THREE.CircleGeometry(0.05, 32), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.0 }), [0, 0.92, 0.02], g, { cast: false }); g.scale.setScalar(scale); return g; }

  // ---------- 1) bare glass cracking in slow motion ----------
  const C = group(ST.crack); const bare = protector(0.55); bare.position.set(0, 1.35, 0); C.add(bare); const g1 = edgeGlint(bare, 0.5), g1b = edgeGlint(bare, 0.3); beam(o(ST.crack, [0, 0, 0]), '#ffd8c8', 4.5, 1.2, 0.09); mesh(new THREE.PlaneGeometry(1.8, 1.8), caustM, o(ST.crack, [0, 0.005, 0.1]), scene, { rot: [-Math.PI / 2, 0, 0], cast: false });
  const crackT = canvasTex(512, 1024, (g, w, h) => crackPaint(g, w, h, 0)); const crackM = new THREE.MeshBasicMaterial({ map: crackT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  crackM.opacity = 0;
  const shardM = phys('#dfeaff', 0.05, 0, { transparent: true, opacity: 0.6, clearcoat: 1, envMapIntensity: 2.5 }); const NSh = 160, shs = []; for (let i = 0; i < NSh; i++) shs.push([R() * 6.28, 0.4 + R() * 1.6, (R() - 0.5) * 2, R() * 6, 0.4 + R()]);
  const shards = instanced(new THREE.TetrahedronGeometry(0.018, 0), shardM, NSh, () => {}, C); const tmp = new THREE.Object3D();
  // ---------- 2) the box on a pedestal, glass rising behind it ----------
  const Bx = group(ST.box); mesh(new THREE.CylinderGeometry(1.1, 1.15, 0.2, 96), phys('#121419', 0.25, 0.6, { clearcoat: 1 }), [0, 0.1, 0], Bx);
  mesh(new THREE.TorusGeometry(1.12, 0.008, 8, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3a2a').multiplyScalar(2), toneMapped: false }), [0, 0.2, 0], Bx, { rot: [Math.PI / 2, 0, 0], cast: false });
  const box1 = redlensBox(1.0); box1.position.set(0, 0.2, 0.15); Bx.add(box1); const p2 = protector(0.62); p2.position.set(0, 1.2, -0.25); Bx.add(p2); const g2 = edgeGlint(p2, 0.4); beam(o(ST.box, [0, 0.2, 0]), '#ffc8c0', 4.2, 1.3, 0.08);
  // ---------- 3) 9H impact: steel ball drops on the glass ----------
  const Hh = group(ST.hit); const p3 = protector(1); p3.rotation.x = -Math.PI / 2; p3.position.set(0, 0.35, 0); Hh.add(p3); beam(o(ST.hit, [0, 0.35, 0]), '#d8e4ff', 4.2, 1.0, 0.08); mesh(new THREE.PlaneGeometry(1.4, 2.4), caustM, o(ST.hit, [0, 0.006, 0]), scene, { rot: [-Math.PI / 2, 0, 0], cast: false });
  [[-0.38, -0.9], [0.38, -0.9], [-0.38, 0.9], [0.38, 0.9]].forEach(([x, z]) => mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.33, 24), phys('#1c1f26', 0.3, 0.8), [x, 0.17, z], Hh));
  const ball = mesh(new THREE.SphereGeometry(0.11, 64, 40), phys('#e8ecf4', 0.12, 1, { clearcoat: 1, envMapIntensity: 3.5 }), [0, 2, 0.15], Hh);
  const waveM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#bfe0ff').multiplyScalar(2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); const wave = mesh(new THREE.RingGeometry(0.9, 1, 96), waveM, [0, 0.37, 0.15], Hh, { rot: [-Math.PI / 2, 0, 0], cast: false });
  // ---------- 4) exploded layers + blue light rays ----------
  const Ly = group(ST.layers); const L1 = protector(1, false), L2 = new THREE.Group(), L3 = new THREE.Group();
  mesh(rbox(0.96, 2.06, 0.01, 0.15, 8), redLayerMat.clone(), [0, 0, 0], L2, { cast: false }); L2.children[0].material.opacity = 0.6; L2.children[0].material.emissiveIntensity = 0.6;
  mesh(rbox(0.98, 2.08, 0.012, 0.155, 8), phys('#e8eef8', 0.6, 0, { transparent: true, opacity: 0.35, depthWrite: false }), [0, 0, 0], L3, { cast: false });
  [L1, L2, L3].forEach((l) => { l.rotation.x = -Math.PI / 2 + 0.35; Ly.add(l); });
  const NR = 520, rays = []; for (let i = 0; i < NR; i++) rays.push([(R() - 0.5) * 0.9, (R() - 0.5) * 1.8, R(), 0.7 + R() * 0.6, R() < 0.2821]);
  const rayBlue = new THREE.MeshBasicMaterial({ color: new THREE.Color('#3a7bff').multiplyScalar(2.4), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const rayMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.006, 0.006, 0.22), rayBlue, NR); rayMesh.frustumCulled = false; Ly.add(rayMesh);
  const flashM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3a2a').multiplyScalar(2.5), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const flashes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.014, 8, 6), flashM, NR); flashes.frustumCulled = false; Ly.add(flashes);
  const layerN = new THREE.Vector3(0, Math.cos(0.35), Math.sin(0.35)); const rayDir = new THREE.Vector3(0.25, -1, -0.35).normalize();
  // ---------- 5) the SGS gauge: a ring that fills to 28.21% ----------
  const Sg = group(ST.stat); const ringBg = mesh(new THREE.TorusGeometry(0.9, 0.035, 16, 160), phys('#1a1d24', 0.35, 0.6), [0, 1.3, -0.4], Sg);
  const arcM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3a2a').multiplyScalar(2.2), toneMapped: false }); let arc = mesh(new THREE.TorusGeometry(0.9, 0.04, 16, 160, 0.01), arcM, [0, 1.3, -0.38], Sg, { cast: false });
  const tickM = phys('#3a3f4a', 0.4, 0.6); for (let i = 0; i < 100; i++) { const a = Math.PI / 2 - (i / 100) * 6.283; mesh(new THREE.BoxGeometry(0.008, i % 10 ? 0.04 : 0.09, 0.01), tickM, [Math.cos(a) * 1.04, 1.3 + Math.sin(a) * 1.04, -0.4], Sg, { rot: [0, 0, a - Math.PI / 2], cast: false }); }
  const p5 = protector(0.55); p5.position.set(0, 1.3, 0.1); p5.rotation.y = 0.3; Sg.add(p5); let lastArc = -1; const g5 = edgeGlint(p5, 0.35); beam(o(ST.stat, [0, 0.2, 0]), '#ffc8c0', 4.4, 1.2, 0.07);
  // ---------- 6) the glass lands on a phone; 7) end hero ----------
  const Pg = group(ST.phone); mesh(new THREE.CylinderGeometry(1.2, 1.25, 0.18, 96), phys('#121419', 0.25, 0.6, { clearcoat: 1 }), [0, 0.09, 0], Pg);
  mesh(new THREE.TorusGeometry(1.22, 0.008, 8, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3a2a').multiplyScalar(2), toneMapped: false }), [0, 0.18, 0], Pg, { rot: [Math.PI / 2, 0, 0], cast: false });
  const skyDay = canvasTex(256, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a2a40'); gr.addColorStop(0.55, '#c86a4a'); gr.addColorStop(1, '#ffb070'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const skyNight = canvasTex(256, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#04060e'); gr.addColorStop(0.6, '#0c1630'); gr.addColorStop(1, '#1a2850'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(9); g.fillStyle = '#fff'; for (let i = 0; i < 120; i++) g.fillRect(r() * w, r() * h * 0.7, 1.2, 1.2); g.beginPath(); g.arc(w * 0.72, h * 0.2, 16, 0, 6.29); g.fill(); });
  const bgDay = mesh(new THREE.PlaneGeometry(9, 14), new THREE.MeshBasicMaterial({ map: skyDay, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }), o(ST.phone, [0, 3, -4]), scene, { cast: false }); const bgNight = mesh(new THREE.PlaneGeometry(9, 14), new THREE.MeshBasicMaterial({ map: skyNight, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }), o(ST.phone, [0, 3, -3.99]), scene, { cast: false });
  beam(o(ST.phone, [0, 0.18, 0]), '#ffd0c0', 4.6, 1.3, 0.06); const gph = new THREE.Sprite(glintM); gph.scale.setScalar(0.4); scene.add(gph);
  let scroll = 0; const ph = phone({ draw: (g, w, h) => feed(g, w, h, 0) }); ph.position.set(0, 1.35, 0); Pg.add(ph); const scrT = ph.userData.scr; ph.userData.glass.children[1].material.color.setRGB(0.95, 0.3, 0.2);
  const box2 = redlensBox(0.95); box2.position.set(-0.05, 0.18, 1.0); Pg.add(box2);
  const dustM = new THREE.MeshBasicMaterial({ color: '#ffd9c8', transparent: true, opacity: 0.5, toneMapped: false, depthWrite: false }); const ND = 500, ds = []; for (let i = 0; i < ND; i++) ds.push([(R() - 0.5) * 6, R() * 4, (R() - 0.5) * 6, R() * 6.28, 0.4 + R()]);
  const dust = new THREE.InstancedMesh(new THREE.SphereGeometry(0.006, 6, 4), dustM, ND); dust.frustumCulled = false; scene.add(dust);

  return { frame(f) {
    const t = f / 30; let card = null; let fx = { bloom: 0.9, vignette: 1, grain: 0.5, grade: 0.45, ca: 0.25, dof: 0.6, focusY: 0.45, focusR: 0.3, flare: null };
    const glintAt = (sp, k, w, h) => { const [x, y] = edgePt(k, w, h); sp.position.set(x, y, 0.02); };
    const station = f < B.meet ? ST.crack : f < B.nine ? ST.box : f < B.inside ? ST.hit : f < B.lab ? ST.layers : f < B.no ? ST.stat : ST.phone;
    for (let i = 0; i < ND; i++) { const [x, y, z, a, sp] = ds[i]; tmp.position.set(station[0] + x + Math.sin(f * 0.01 * sp + a) * 0.2, (y + f * 0.002 * sp) % 4, station[2] + z); tmp.scale.setScalar(0.6 + (i % 4) * 0.3); tmp.rotation.set(0, 0, 0); tmp.updateMatrix(); dust.setMatrixAt(i, tmp.matrix); } dust.instanceMatrix.needsUpdate = true;
    key.castShadow = true; rim.color.set('#9fc2ff'); key.color.set('#fff1e0');
    if (f < B.meet) { // 1) crack
      lightAt(o(ST.crack, [0, 1.3, 0]), 70, 80); rim.color.set('#ff7a6a'); bare.rotation.y = -0.7 + t * 0.35; bare.rotation.x = 0.12 + Math.sin(t * 0.8) * 0.05; bare.position.y = 1.35 + Math.sin(t * 1.4) * 0.03; fx.dof = 0.15;
      glintAt(g1, t * 0.22, 1.0, 2.1); glintAt(g1b, t * 0.22 + 0.5, 1.0, 2.1); camera.updateMatrixWorld(); const gv = g1.getWorldPosition(new THREE.Vector3()).project(camera); fx.flare = { x: (gv.x + 1) / 2, y: (1 - gv.y) / 2, k: 0.5 };
      for (let i = 0; i < NSh; i++) { const [a, sp, z, rr, s] = shs[i]; const e = Math.max(0, f - 10) * 0.012 * sp; tmp.position.set(0.06 + Math.cos(a) * e, 1.5 + Math.sin(a) * e - e * e * 0.15, 0.05 + z * e * 0.5); tmp.rotation.set(rr + f * 0.1 * s, rr, f * 0.07); tmp.scale.setScalar(f < 10 ? 0.001 : s); tmp.updateMatrix(); shards.setMatrixAt(i, tmp.matrix); } shards.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NSh; i++) { tmp.scale.setScalar(0.001); tmp.updateMatrix(); shards.setMatrixAt(i, tmp.matrix); } shards.instanceMatrix.needsUpdate = true;
      shotCam(f, 0, B.meet - 1, [o(ST.crack, [1.1, 1.9, 3.6]), o(ST.crack, [0, 1.3, 0])], [o(ST.crack, [0.35, 1.55, 2.5]), o(ST.crack, [0, 1.35, 0])], [30, 32]); }
    else if (f < B.nine) { // 2) the box
      lightAt(o(ST.box, [0, 0.5, 0]), 90, 70); rim.color.set('#ff6a5a'); const k = ramp(f, B.meet, B.nine - 1); Bx.rotation.y = -0.35 + k * 0.5;
      p2.position.y = lerp(0.6, 1.25, ease.out(ramp(f, B.meet, B.meet + 30))); p2.rotation.y = -0.4 + k * 0.6; glintAt(g2, t * 0.25, 1.0, 2.1); fx.dof = 0.4;
      shotCam(f, B.meet, B.nine - 1, [o(ST.box, [0.6, 0.95, 4.8]), o(ST.box, [0, 0.62, 0])], [o(ST.box, [-0.35, 1.0, 4.2]), o(ST.box, [0, 0.66, 0])], 34);
      card = { t: ramp(f, B.meet + 6, B.meet + 16), big: 'Redlens', small: 'screen protector', tag: 'MEET', y: 0.8 }; }
    else if (f < B.inside) { // 3) impact
      lightAt(o(ST.hit, [0, 0.4, 0]), 40, 22); const hitF = B.nine + 22; const tf = f - B.nine; let y;
      if (f < hitF) y = lerp(2.0, 0.47, ease.in(ramp(f, B.nine, hitF))); else { const u = (f - hitF) / 24; y = 0.47 + Math.max(0, Math.sin(Math.min(1, u) * Math.PI)) * 0.55 * Math.exp(-u * 0.4); if (u > 1) y = 0.47 + Math.abs(Math.sin(u * Math.PI)) * 0.55 * Math.exp(-u * 1.6); }
      ball.position.y = y; const w = ramp(f, hitF, hitF + 18); wave.scale.setScalar(0.05 + w * 0.9); waveM.opacity = f >= hitF ? (1 - w) * 0.9 : 0;
      p3.position.y = 0.35 - (f >= hitF ? Math.sin(Math.min(1, (f - hitF) / 6) * Math.PI) * 0.012 : 0);
      shotCam(f, B.nine, B.inside - 1, [o(ST.hit, [1.9, 1.35, 3.0]), o(ST.hit, [0, 0.75, 0.1])], [o(ST.hit, [1.4, 0.95, 2.4]), o(ST.hit, [0, 0.5, 0.1])], 34);
      card = { t: ramp(f, hitF + 4, hitF + 14), big: '9H', small: 'tempered glass', tag: 'HARDNESS', y: 0.8 }; }
    else if (f < B.lab) { // 4) exploded layers + rays
      lightAt(o(ST.layers, [0, 0.9, 0]), 60, 70); rim.color.set('#ff5a4a'); const k = ease.io(ramp(f, B.inside, B.inside + 26));
      L1.position.set(0, 0.9 + 0.38 * k, 0); L2.position.set(0, 0.9, 0); L3.position.set(0, 0.9 - 0.38 * k, 0);
      const pts = new THREE.Vector3(); for (let i = 0; i < NR; i++) { const [u, v, p, sp, stop] = rays[i]; const ph0 = (p + f * 0.02 * sp) % 1; const hit = new THREE.Vector3(u, v, 0).applyEuler(L2.rotation).add(L2.position);
        const dist = (ph0 - 0.5) * 3.2; const blocked = stop && dist > 0; pts.copy(hit).addScaledVector(rayDir, dist); tmp.position.copy(pts); tmp.lookAt(pts.clone().add(rayDir)); tmp.scale.setScalar(blocked ? 0.001 : 1); tmp.updateMatrix(); rayMesh.setMatrixAt(i, tmp.matrix);
        tmp.position.copy(hit); tmp.scale.setScalar(stop && dist > 0 && dist < 0.35 ? (1 - dist / 0.35) * 1.4 : 0.001); tmp.updateMatrix(); flashes.setMatrixAt(i, tmp.matrix); } rayMesh.instanceMatrix.needsUpdate = flashes.instanceMatrix.needsUpdate = true;
      shotCam(f, B.inside, B.lab - 1, [o(ST.layers, [1.9, 1.5, 2.6]), o(ST.layers, [0, 0.9, 0])], [o(ST.layers, [1.4, 1.2, 2.2]), o(ST.layers, [0, 0.92, 0])], 34);
      card = { t: ramp(f, B.inside + 30, B.inside + 40), big: 'Red layer', small: 'filters blue light in the glass', tag: 'INSIDE', y: 0.82 }; }
    else if (f < B.no) { // 5) SGS gauge
      lightAt(o(ST.stat, [0, 1.3, 0]), 70, 70); rim.color.set('#ff5a4a'); const k = ease.out(ramp(f, B.stat, B.stat + 40)); const a = Math.max(0.01, 6.283 * 0.2821 * k);
      if (Math.abs(a - lastArc) > 0.002) { lastArc = a; Sg.remove(arc); arc.geometry.dispose(); arc = mesh(new THREE.TorusGeometry(0.9, 0.045, 16, 160, a), arcM, [0, 1.3, -0.38], Sg, { rot: [0, 0, Math.PI / 2 - a], cast: false }); }
      p5.rotation.y = 0.3 + Math.sin(t * 0.8) * 0.15; p5.rotation.x = Math.sin(t * 0.6) * 0.08; glintAt(g5, t * 0.3, 1.0, 2.1); fx.dof = 0.3;
      shotCam(f, B.lab, B.no - 1, [o(ST.stat, [0.5, 1.4, 5.0]), o(ST.stat, [0, 1.3, 0])], [o(ST.stat, [0.1, 1.32, 4.6]), o(ST.stat, [0, 1.3, 0])], 34);
      const pct = (28.21 * k).toFixed(2); card = { t: ramp(f, B.lab + 4, B.lab + 14), big: f < B.stat ? 'SGS' : pct + '%', small: f < B.stat ? 'lab tested' : 'of HEV blue light filtered', tag: 'LAB TESTED', y: 0.82 }; }
    else { // 6) the glass lands on the phone, 7) end hero
      lightAt(o(ST.phone, [0, 1.0, 0]), 85, 75); rim.color.set('#ff6a5a'); const dn = ease.io(ramp(f, B.day, B.day + 24)); bgDay.material.opacity = ramp(f, B.no, B.no + 14) * (1 - dn) * 0.85; bgNight.material.opacity = dn * 0.9; key.color.set('#ffe0c8').lerp(new THREE.Color('#a8b8ff'), dn); fx.dof = 0.35; scroll += 9;
      { const [x, y] = edgePt(t * 0.2, 0.97, 2.07); gph.position.set(ST.phone[0] + x, ST.phone[1] + 1.35 + y, ST.phone[2] + 0.12); gph.material.opacity = ramp(f, B.works, B.works + 10); } redraw(scrT, (g, w, h) => feed(g, w, h, scroll)); ph.rotation.y = -0.28 + Math.sin(f * 0.02) * 0.05;
      ph.setGlass(1 - ease.in(ramp(f, B.no, B.works + 6))); box2.visible = f >= B.red2;
      if (box2.visible) box2.scale.setScalar(Math.max(0.001, Math.min(1.04, ease.back(ramp(f, B.red2, B.red2 + 12)))));
      if (f < B.red2) shotCam(f, B.no, B.red2 - 1, [o(ST.phone, [0.9, 1.9, 4.2]), o(ST.phone, [0, 1.4, 0])], [o(ST.phone, [0.35, 1.5, 5.0]), o(ST.phone, [0, 1.35, 0])], 32);
      else shotCam(f, B.red2, B.end - 1, [o(ST.phone, [0.3, 1.2, 6.6]), o(ST.phone, [0.0, 0.85, 0])], [o(ST.phone, [0.25, 1.15, 6.2]), o(ST.phone, [0.0, 0.85, 0])], 32);
      if (f < B.red2) card = { t: ramp(f, B.works, B.works + 10) * (1 - ramp(f, B.red2 - 8, B.red2)), big: '0 apps', small: 'no settings, it just works', tag: 'EVERY SCROLL', y: 0.8 };
      else card = { t: ramp(f, B.price - 2, B.price + 8), big: '$35', small: 'free US shipping · auriclabs.co', tag: 'REDLENS', y: 0.84 }; }
    return { card, fx };
  } };
}
