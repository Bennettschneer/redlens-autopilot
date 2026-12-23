// engine: studio  —  LEVEL-UP format, meta version: "Your Claude videos look like this? Add these nine keywords to your prompt."
// A gray blockout desk setup upgrades one keyword at a time, then keyword ten: the Redlens glass lands.
import { THREE, scene, camera, key, rim, hemi, phys, glow, mesh, group, rbox, canvasTex, redraw, instanced, rng, phone, redlensBox, setCam, ease, ramp, lerp, lerp3, clamp } from '../../web/studio.js';

const WORDS = await (await fetch(new URL('./words.json', import.meta.url))).json();
const low = WORDS.map((w) => w.w.toLowerCase().replace(/[^a-z0-9'-]/g, ''));
const at = (w, after = 0, off = -2) => { const i = low.indexOf(w, after); if (i < 0) throw new Error('word ' + w); return Math.max(0, Math.round(WORDS[i].s * 30) + off); };
const iB = low.indexOf('bevel');
export const B = { add: at('add'), bevel: at('bevel'), pbr: at('pbr'), refl: at('reflections'), emis: at('emissive'), shadow: at('soft'), part: at('particles'), dof: at('depth'), bloom: at('bloom'), grade: at('color', iB), same: at('same'), ten: at('keyword', low.indexOf('same')), red: at('redlens', 0, 0), temp: at('screen', low.indexOf('redlens')) };
B.end = Math.round(WORDS[WORDS.length - 1].e * 30) + 45; export const TOTAL = B.end;
const STEPS = [['bevel', 'Bevel + Subdivision'], ['pbr', 'PBR Materials'], ['refl', 'Reflections'], ['emis', 'Emissive Lighting'], ['shadow', 'Soft Shadows'], ['part', 'Particles'], ['dof', 'Depth of Field'], ['bloom', 'Bloom'], ['grade', 'Color Grading']];

const clay = phys('#9c9ea3', 0.85, 0, { envMapIntensity: 0, side: THREE.DoubleSide });
const reals = [];
function obj(sharpGeo, smoothGeo, real, pos, parent, o = {}) { const a = mesh(sharpGeo, clay, pos, parent, o), b = mesh(smoothGeo, clay, pos, parent, o); b.visible = false; real.envMapIntensity = 0; reals.push({ a, b, real, cc: real.clearcoat || 0 }); return { a, b }; }
function feed(g, w, h) { g.fillStyle = '#f3f1ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1a1a'; g.font = '700 54px "DM Sans"'; g.textAlign = 'center'; g.fillText('5:42', w / 2, 82);
  const cols = ['#e8a87c', '#85cdca', '#d4a5e6', '#f6d186', '#9ad1a0']; for (let i = 0; i < 5; i++) { const y = 140 + i * 230; g.fillStyle = cols[i]; g.beginPath(); g.roundRect(30, y, w - 60, 200, 26); g.fill(); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(60, y + 140, 180 + i * 40, 18); } }

export function build() {
  const R = rng(31); const S = group([0, 0, 0]);
  // desk, wall, window with a sunset, LED strip
  obj(new THREE.BoxGeometry(2.6, 1.7, 0.14), rbox(2.6, 1.7, 0.14, 0.05, 4), phys('#5a3a22', 0.38, 0, { clearcoat: 0.6, clearcoatRoughness: 0.2 }), [0, -0.07, 0], S, { rot: [-Math.PI / 2, 0, 0] });
  obj(new THREE.PlaneGeometry(8, 6), new THREE.PlaneGeometry(8, 6), phys('#232733', 0.85, 0), [0, 2, -1.1], S, { cast: false });
  const skyT = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2c3e78'); gr.addColorStop(0.5, '#e0628a'); gr.addColorStop(0.8, '#ffb35c'); gr.addColorStop(1, '#ffd98c'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const win = mesh(new THREE.PlaneGeometry(1.1, 1.4), new THREE.MeshBasicMaterial({ map: skyT, color: '#000', toneMapped: false }), [0.85, 2.0, -1.09], S, { cast: false });
  const frameM = phys('#e4e0d6', 0.5); obj(new THREE.BoxGeometry(1.2, 0.06, 0.05), rbox(1.2, 0.06, 0.05, 0.02, 3), frameM, [0.85, 2.0, -1.07], S); obj(new THREE.BoxGeometry(0.06, 1.5, 0.05), rbox(0.06, 1.5, 0.05, 0.02, 3), frameM, [0.85, 2.0, -1.07], S);
  const ledM = new THREE.MeshBasicMaterial({ color: '#000', toneMapped: false }); mesh(new THREE.BoxGeometry(2.4, 0.035, 0.03), ledM, [-0.3, 1.45, -1.08], S, { cast: false });
  const ledLight = new THREE.PointLight('#8a6cff', 0, 5, 1.5); ledLight.position.set(-0.4, 1.35, -0.8); scene.add(ledLight);
  // keyboard: base + 56 keys (instanced, sharp vs rounded)
  const KB = group([-0.25, 0, 0.42], S); KB.rotation.y = 0.08; obj(new THREE.BoxGeometry(0.95, 0.34, 0.035), rbox(0.95, 0.34, 0.035, 0.03, 3), phys('#d8d4cc', 0.4, 0.2), [0, 0.018, 0], KB, { rot: [-Math.PI / 2, 0, 0] });
  const keyReal = phys('#f2efe8', 0.35, 0, { clearcoat: 0.6 }); keyReal.envMapIntensity = 0;
  const place = (d, i) => { const r = Math.floor(i / 14), c = i % 14; d.position.set(-0.42 + c * 0.0645, 0.05, -0.12 + r * 0.075); d.rotation.set(-Math.PI / 2, 0, 0); };
  const keysA = instanced(new THREE.BoxGeometry(0.055, 0.062, 0.03), clay, 56, place, KB), keysB = instanced(rbox(0.055, 0.062, 0.03, 0.012, 3), clay, 56, place, KB); keysB.visible = false;
  // plant: pot + leaves
  const P = group([-0.62, 0, -0.45], S); const potReal = phys('#c76b4a', 0.55, 0, { clearcoat: 0.3 });
  obj(new THREE.CylinderGeometry(0.17, 0.13, 0.3, 6), new THREE.CylinderGeometry(0.17, 0.13, 0.3, 48), potReal, [0, 0.15, 0], P);
  const leafReal = phys('#3f8a4a', 0.45, 0, { clearcoat: 0.4, side: THREE.DoubleSide }); leafReal.envMapIntensity = 0; const lseed = [];
  for (let i = 0; i < 46; i++) { const a = R() * 6.28, h = 0.35 + R() * 0.6, rr = 0.05 + R() * 0.2; lseed.push([Math.cos(a) * rr, h, Math.sin(a) * rr, a, 0.6 + R() * 0.6]); }
  const lplace = (d, i) => { const [x, y, z, a, s] = lseed[i]; d.position.set(x, y, z); d.rotation.set(0.6 - y * 0.4, -a, 0.3); d.scale.set(s, s, s); };
  const leavesA = instanced(new THREE.BoxGeometry(0.07, 0.008, 0.16), clay, 46, lplace, P), leavesB = instanced(new THREE.SphereGeometry(0.08, 16, 8).scale(0.55, 0.08, 1.1), clay, 46, lplace, P); leavesB.visible = false;
  // coffee cup
  const M = group([0.62, 0, 0.3], S); const cer = phys('#2f3542', 0.2, 0, { clearcoat: 1 });
  obj(new THREE.CylinderGeometry(0.14, 0.12, 0.26, 6), new THREE.CylinderGeometry(0.14, 0.12, 0.26, 48), cer, [0, 0.13, 0], M);
  obj(new THREE.TorusGeometry(0.075, 0.02, 4, 6), new THREE.TorusGeometry(0.075, 0.02, 16, 32), cer, [0.15, 0.14, 0], M);
  mesh(new THREE.CircleGeometry(0.125, 40), phys('#3a2112', 0.15, 0, { clearcoat: 1 }), [0, 0.24, 0], M, { rot: [-Math.PI / 2, 0, 0], cast: false });
  // phone on a stand
  const stand = phys('#c9ccd2', 0.25, 1); obj(new THREE.BoxGeometry(0.5, 0.4, 0.06), rbox(0.5, 0.4, 0.06, 0.03, 3), stand, [0.12, 0.03, -0.12], S, { rot: [-Math.PI / 2, 0, 0] });
  obj(new THREE.BoxGeometry(0.42, 0.5, 0.05), rbox(0.42, 0.5, 0.05, 0.03, 3), stand, [0.12, 0.26, -0.24], S, { rot: [-0.32, 0, 0] });
  const ph = phone({ draw: feed }); ph.scale.setScalar(0.52); ph.position.set(0.12, 0.6, -0.12); ph.rotation.x = -0.3; S.add(ph);
  const scr = ph.userData.scr; let scrMesh = null; ph.traverse((m) => { if (m.isMesh && m.material.map === scr) scrMesh = m; }); scrMesh.material.color.setScalar(0);
  const phoneBody = []; ph.children.forEach((m) => { if (m.isMesh && m !== scrMesh) phoneBody.push({ m, real: m.material }); });
  // dust in the sunbeam
  const dustM = new THREE.MeshBasicMaterial({ color: '#ffd9a8', transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
  const ND = 700, dseed = []; for (let i = 0; i < ND; i++) dseed.push([-1.2 + R() * 2.4, 0.15 + R() * 2.0, -0.9 + R() * 1.6, R() * 6.28, 0.4 + R()]);
  const dust = new THREE.InstancedMesh(new THREE.SphereGeometry(0.006, 6, 4), dustM, ND); dust.frustumCulled = false; scene.add(dust); const tmp = new THREE.Object3D();
  const box = redlensBox(0.52); box.position.set(0.06, 0, 0.8); box.rotation.y = -0.04; S.add(box); box.visible = false;

  key.castShadow = false;
  return { frame(f) {
    const k = (n, d = 10) => ramp(f, B[n], B[n] + d);
    const bev = f >= B.bevel, pbr = k('pbr', 6), refl = k('refl', 14), emis = k('emis', 16), part = k('part', 24), dof = k('dof', 14), bloom = k('bloom', 14), grade = k('grade', 16);
    for (const r of reals) { r.a.visible = !bev; r.b.visible = bev; const m = pbr > 0.5 ? r.real : clay; r.a.material = m; r.b.material = m; r.real.envMapIntensity = refl * 1.1; r.real.clearcoat = r.cc * refl; }
    keysA.visible = !bev; keysB.visible = bev; keysA.material = keysB.material = pbr > 0.5 ? keyReal : clay; keyReal.envMapIntensity = refl;
    leavesA.visible = !bev; leavesB.visible = bev; leavesA.material = leavesB.material = pbr > 0.5 ? leafReal : clay; leafReal.envMapIntensity = refl;
    phoneBody.forEach(({ m, real }) => { m.material = pbr > 0.5 ? real : clay; real.envMapIntensity = 0.2 + refl; });
    // flat light for the blockout, sunset + LED glow after "emissive"
    hemi.color.set('#ffffff').lerp(new THREE.Color('#6a5aa8'), emis); hemi.groundColor.set('#4a4d55'); hemi.intensity = lerp(1.7, 0.3, emis);
    key.color.set('#ffffff').lerp(new THREE.Color('#ffb36b'), emis); key.position.set(1.9, 2.2, 1.0); key.target.position.set(-0.1, 0.3, 0); key.target.updateMatrixWorld(); key.angle = 0.7; key.penumbra = 0.9;
    key.intensity = lerp(28, 40, emis) + 30 * ramp(f, B.temp, B.temp + 10); key.castShadow = f >= B.shadow; key.shadow.radius = 6;
    rim.position.set(-1.6, 2.2, -0.8); rim.target.position.set(0, 0.6, 0); rim.target.updateMatrixWorld(); rim.intensity = 26 * emis; rim.color.set('#8a7cff');
    ledLight.intensity = 7 * emis; ledM.color.set('#000').lerp(new THREE.Color('#9b7bff'), emis).multiplyScalar(1 + emis); win.material.color.setScalar(0.25 + 1.0 * emis);
    scrMesh.material.color.setScalar(1.15 * emis);
    if (f >= B.ten - 4) ph.setGlass(1 - ease.in(ramp(f, Math.max(B.ten - 4, B.red - 24), B.red - 2))); else ph.setGlass(null);
    box.visible = f >= B.temp; if (box.visible) box.scale.setScalar(Math.max(0.001, Math.min(1.04, ease.back(ramp(f, B.temp, B.temp + 12)))));
    dustM.opacity = 0.85 * part; dust.visible = part > 0;
    if (part > 0) { for (let i = 0; i < ND; i++) { const [x, y, z, ph0, sp] = dseed[i]; tmp.position.set(x + Math.sin(f * 0.01 * sp + ph0) * 0.15, y + ((f * 0.0015 * sp) % 0.3) - 0.15, z + Math.cos(f * 0.008 * sp + ph0) * 0.1); tmp.scale.setScalar(0.6 + (i % 5) * 0.25); tmp.updateMatrix(); dust.setMatrixAt(i, tmp.matrix); } dust.instanceMatrix.needsUpdate = true; }
    const pk = ease.io(ramp(f, 0, B.same)), ek = ease.io(ramp(f, B.ten - 10, B.temp + 10));
    const pos = lerp3(lerp3([-0.45, 1.6, 4.9], [-0.1, 1.1, 3.4], pk), [0.06, 0.8, 3.7], ek), look = lerp3(lerp3([0, 0.75, 0], [0.06, 0.6, -0.05], pk), [0.06, 0.46, 0.25], ek);
    const sway = Math.sin(f * 0.012) * 0.06 * (1 - ek); setCam([pos[0] + sway, pos[1], pos[2]], look, 34);
    let step = null; STEPS.forEach(([n, label], i) => { const nxt = i < 8 ? B[STEPS[i + 1][0]] : B.same; if (f >= B[n] && f < nxt) step = { t: ramp(f, B[n], B[n] + 8), label, n: i + 1, of: 9, y: 250 }; });
    if (f >= B.ten && f < B.temp + 6) step = { t: ramp(f, B.ten, B.ten + 8) * (1 - ramp(f, B.temp - 4, B.temp + 6)), label: 'Redlens', n: 10, of: 9, y: 250 };
    if (f < B.add) step = { t: ramp(f, 4, 12), label: 'Your Claude video', y: 250 };
    const pres = f < B.bevel ? { t: ramp(f, 10, 22) * (1 - ramp(f, B.bevel - 8, B.bevel)), pose: 'point' } : (f >= B.same && f < B.ten ? { t: ramp(f, B.same, B.same + 12) * (1 - ramp(f, B.ten - 6, B.ten)), pose: 'wow' } : null);
    return { step, presenter: pres, fx: { bloom, vignette: grade, dof: dof * (f < B.ten - 6 ? 1 : 1 - ramp(f, B.ten - 6, B.ten + 6)), focusY: 0.5, focusR: 0.2, grade } };
  } };
}
