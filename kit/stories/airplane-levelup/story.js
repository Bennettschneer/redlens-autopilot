// engine: studio  —  LEVEL-UP format: "What if you asked AI for a phone on an airplane tray?" Gray blockout tray table upgrades one keyword
// at a time (bevel, PBR, glass, emissive, soft shadows, particles, depth of field, bloom, color grading), then keyword ten: the Redlens glass lands.
import { THREE, scene, camera, key, rim, hemi, phys, glow, mesh, group, rbox, canvasTex, redraw, instanced, rng, phone, redlensBox, setCam, ease, ramp, lerp, lerp3, clamp } from '../../web/studio.js';

const WORDS = await (await fetch(new URL('./words.json', import.meta.url))).json();
const low = WORDS.map((w) => w.w.toLowerCase().replace(/[^a-z0-9'-]/g, ''));
const at = (w, after = 0, off = -2) => { const i = low.indexOf(w, after); if (i < 0) throw new Error('word ' + w); return Math.max(0, Math.round(WORDS[i].s * 30) + off); };
const iB = low.indexOf('bevel');
export const B = { bevel: at('bevel'), pbr: at('pbr'), glass: at('glass'), emis: at('emissive'), shadow: at('soft'), part: at('particles'), dof: at('depth'), bloom: at('bloom'), grade: at('color', iB), same: at('same'), ten: at('keyword', low.indexOf('same')), red: at('redlens', 0, 0), temp: at('screen', low.indexOf('redlens')) };
B.end = Math.round(WORDS[WORDS.length - 1].e * 30) + 45; export const TOTAL = B.end;
const STEPS = [['bevel', 'Bevel + Subdivision'], ['pbr', 'PBR Materials'], ['glass', 'Glass Transmission'], ['emis', 'Emissive Lighting'], ['shadow', 'Soft Shadows'], ['part', 'Particles'], ['dof', 'Depth of Field'], ['bloom', 'Bloom'], ['grade', 'Color Grading']];

const clay = phys('#9c9ea3', 0.85, 0, { envMapIntensity: 0, side: THREE.DoubleSide });
const reals = [];
function obj(sharpGeo, smoothGeo, real, pos, parent, o = {}) { const a = mesh(sharpGeo, clay, pos, parent, o), b = mesh(smoothGeo, clay, pos, parent, o); b.visible = false; real.envMapIntensity = 0; reals.push({ a, b, real, cc: real.clearcoat || 0 }); return { a, b }; }
function feed(g, w, h) { g.fillStyle = '#f4f6fb'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.font = '700 54px "DM Sans"'; g.textAlign = 'center'; g.fillText('6:12', w / 2, 82);
  const cols = ['#9fc5ff', '#ffc89f', '#b7e4c7', '#f7a8c4', '#c3b5ff']; for (let i = 0; i < 5; i++) { const y = 140 + i * 230; g.fillStyle = cols[i]; g.beginPath(); g.roundRect(30, y, w - 60, 200, 26); g.fill(); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(60, y + 140, 200 + i * 30, 18); } }

export function build() {
  const R = rng(57); const S = group([0, 0, 0]);
  // tray table, cabin wall, oval window with a sunset above the clouds
  obj(new THREE.BoxGeometry(2.6, 1.7, 0.1), rbox(2.6, 1.7, 0.1, 0.12, 5), phys('#6f747c', 0.55, 0, { clearcoat: 0.25 }), [0, -0.05, 0], S, { rot: [-Math.PI / 2, 0, 0] });
  obj(new THREE.PlaneGeometry(8, 6), new THREE.PlaneGeometry(8, 6), phys('#5c616b', 0.7, 0), [0, 2, -1.1], S, { cast: false });
  const skyT = canvasTex(512, 640, (g, w, h) => { g.save(); g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 4, h / 2 - 4, 0, 0, 6.29); g.clip();
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#24366f'); gr.addColorStop(0.45, '#e86a7c'); gr.addColorStop(0.62, '#ffb15a'); gr.addColorStop(0.7, '#ffe2a0'); gr.addColorStop(1, '#ffffff'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(4); for (let i = 0; i < 70; i++) { const x = r() * w, y = h * 0.68 + r() * h * 0.32, s = 30 + r() * 70; const cg = g.createRadialGradient(x, y, 0, x, y, s); cg.addColorStop(0, 'rgba(255,240,225,.95)'); cg.addColorStop(1, 'rgba(255,210,180,0)'); g.fillStyle = cg; g.beginPath(); g.arc(x, y, s, 0, 6.29); g.fill(); }
    g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(w * 0.62, h * 0.6, 26, 0, 6.29); g.fill(); g.restore(); });
  const win = mesh(new THREE.PlaneGeometry(0.72, 0.9), new THREE.MeshBasicMaterial({ map: skyT, color: '#000', transparent: true, toneMapped: false }), [0.5, 1.4, -1.09], S, { cast: false });
  const trimReal = phys('#f1f1ef', 0.4, 0, { clearcoat: 0.4 }); obj(new THREE.TorusGeometry(0.4, 0.045, 4, 8).scale(0.9, 1.12, 1), new THREE.TorusGeometry(0.4, 0.045, 16, 64).scale(0.9, 1.12, 1), trimReal, [0.5, 1.4, -1.07], S);
  const shade = obj(new THREE.BoxGeometry(0.82, 0.32, 0.02), rbox(0.82, 0.32, 0.02, 0.05, 3), trimReal, [0.5, 1.82, -1.085], S);
  const winLight = new THREE.PointLight('#ffb070', 0, 6, 1.5); winLight.position.set(0.5, 1.3, -0.6); scene.add(winLight);
  // napkin + plastic cup with a drink, ice and bubbles
  const C = group([0.46, 0, 0.36], S); obj(new THREE.BoxGeometry(0.5, 0.5, 0.01), rbox(0.5, 0.5, 0.01, 0.02, 2), phys('#f4f1ea', 0.9, 0), [0, 0.005, 0], C, { rot: [-Math.PI / 2, 0, 0.3] });
  const cupClay = phys('#9c9ea3', 0.85, 0, { envMapIntensity: 0, side: THREE.DoubleSide });
  const cupPBR = phys('#f2f2f2', 0.35, 0, { side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
  const cupGlass = new THREE.MeshPhysicalMaterial({ color: '#eef4ff', roughness: 0.12, metalness: 0, transmission: 0.95, thickness: 0.06, ior: 1.45, side: THREE.DoubleSide, clearcoat: 1, envMapIntensity: 1.2 });
  const cupA = mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.34, 6, 1, true), cupClay, [0, 0.18, 0], C), cupB = mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.34, 48, 1, true), cupClay, [0, 0.18, 0], C); cupB.visible = false;
  const drinkReal = new THREE.MeshPhysicalMaterial({ color: '#5a2410', roughness: 0.08, clearcoat: 1 });
  const drinkA = mesh(new THREE.CylinderGeometry(0.138, 0.118, 0.24, 6), cupClay, [0, 0.135, 0], C), drinkB = mesh(new THREE.CylinderGeometry(0.138, 0.118, 0.24, 48), cupClay, [0, 0.135, 0], C); drinkB.visible = false;
  const iceReal = new THREE.MeshPhysicalMaterial({ color: '#f4f8ff', roughness: 0.05, transparent: true, opacity: 0.55, clearcoat: 1 });
  const ice = []; for (let i = 0; i < 4; i++) { const a = mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), cupClay, [Math.cos(i * 1.6) * 0.06, 0.24 + (i % 2) * 0.02, Math.sin(i * 1.6) * 0.06], C, { rot: [R(), R(), R()] }); const b = mesh(rbox(0.07, 0.07, 0.07, 0.015, 3), cupClay, [a.position.x, a.position.y, a.position.z], C, { rot: [a.rotation.x, a.rotation.y, a.rotation.z] }); b.visible = false; ice.push({ a, b }); }
  const bubM = new THREE.MeshBasicMaterial({ color: '#ffd9b8', transparent: true, opacity: 0, toneMapped: false, depthWrite: false }); const NB = 120, bseed = []; for (let i = 0; i < NB; i++) bseed.push([R() * 6.28, R() * 0.11, R(), 0.5 + R()]);
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.005, 6, 4), bubM, NB); bubbles.frustumCulled = false; C.add(bubbles);
  // pretzel bag (foil)
  const foil = phys('#2e64c8', 0.22, 0.85, { clearcoat: 0.6 }); obj(new THREE.BoxGeometry(0.42, 0.3, 0.05), rbox(0.42, 0.3, 0.05, 0.03, 3), foil, [-0.55, 0.03, 0.38], S, { rot: [-Math.PI / 2, 0, 0.35] });
  // seat-back latch
  obj(new THREE.BoxGeometry(0.3, 0.08, 0.06), rbox(0.3, 0.08, 0.06, 0.03, 3), phys('#6c7078', 0.35, 0.4), [-0.55, 1.6, -1.06], S);
  // phone on a stand
  const stand = phys('#2b2d33', 0.35, 0.6); obj(new THREE.BoxGeometry(0.5, 0.4, 0.06), rbox(0.5, 0.4, 0.06, 0.03, 3), stand, [-0.02, 0.03, -0.12], S, { rot: [-Math.PI / 2, 0, 0] });
  obj(new THREE.BoxGeometry(0.42, 0.5, 0.05), rbox(0.42, 0.5, 0.05, 0.03, 3), stand, [-0.02, 0.26, -0.24], S, { rot: [-0.32, 0, 0] });
  const ph = phone({ draw: feed }); ph.scale.setScalar(0.52); ph.position.set(-0.02, 0.6, -0.12); ph.rotation.x = -0.3; S.add(ph);
  const scr = ph.userData.scr; let scrMesh = null; ph.traverse((m) => { if (m.isMesh && m.material.map === scr) scrMesh = m; }); scrMesh.material.color.setScalar(0);
  const phoneBody = []; ph.children.forEach((m) => { if (m.isMesh && m !== scrMesh) phoneBody.push({ m, real: m.material }); });
  // dust in the window light
  const dustM = new THREE.MeshBasicMaterial({ color: '#ffd9a8', transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
  const ND = 600, dseed = []; for (let i = 0; i < ND; i++) dseed.push([-1.1 + R() * 2.2, 0.15 + R() * 2.0, -0.9 + R() * 1.6, R() * 6.28, 0.4 + R()]);
  const dust = new THREE.InstancedMesh(new THREE.SphereGeometry(0.006, 6, 4), dustM, ND); dust.frustumCulled = false; scene.add(dust); const tmp = new THREE.Object3D();
  const box = redlensBox(0.52); box.position.set(-0.02, 0, 0.85); box.rotation.y = 0.04; S.add(box); box.visible = false;

  key.castShadow = false;
  return { frame(f) {
    const k = (n, d = 10) => ramp(f, B[n], B[n] + d);
    const bev = f >= B.bevel, pbr = k('pbr', 6), gl = k('glass', 8), emis = k('emis', 16), part = k('part', 24), dof = k('dof', 14), bloom = k('bloom', 14), grade = k('grade', 16);
    const refl = Math.max(pbr * 0.4, gl);
    for (const r of reals) { r.a.visible = !bev; r.b.visible = bev; const m = pbr > 0.5 ? r.real : clay; r.a.material = m; r.b.material = m; r.real.envMapIntensity = refl; r.real.clearcoat = r.cc * refl; }
    cupA.visible = drinkA.visible = !bev; cupB.visible = drinkB.visible = bev; const cm = gl > 0.5 ? cupGlass : pbr > 0.5 ? cupPBR : cupClay; cupA.material = cupB.material = cm;
    drinkA.material = drinkB.material = pbr > 0.5 ? drinkReal : cupClay; ice.forEach(({ a, b }) => { a.visible = !bev; b.visible = bev; a.material = b.material = gl > 0.5 ? iceReal : pbr > 0.5 ? cupPBR : cupClay; });
    phoneBody.forEach(({ m, real }) => { m.material = pbr > 0.5 ? real : clay; real.envMapIntensity = 0.2 + refl; });
    // flat light for the blockout, then golden-hour window light
    hemi.color.set('#ffffff').lerp(new THREE.Color('#5a6aa8'), emis); hemi.groundColor.set('#4a4d55'); hemi.intensity = lerp(1.6, 0.2, emis);
    key.color.set('#ffffff').lerp(new THREE.Color('#ffa65c'), emis); const kk = ramp(f, B.temp - 6, B.temp + 6); key.position.set(lerp(1.4, 0.9, kk), lerp(2.4, 2.0, kk), lerp(-0.2, 2.6, kk)); key.target.position.set(-0.1, lerp(0.2, 0.15, kk), lerp(0.2, 0.8, kk)); key.target.updateMatrixWorld(); key.angle = 0.75; key.penumbra = 0.9;
    key.intensity = lerp(26, 22, emis) + 40 * ramp(f, B.temp, B.temp + 10); key.castShadow = f >= B.shadow; key.shadow.radius = 6;
    rim.position.set(-1.6, 2.2, 1.2); rim.target.position.set(0, 0.5, 0); rim.target.updateMatrixWorld(); rim.intensity = 14 * emis; rim.color.set('#8fa8ff');
    winLight.intensity = 5 * emis; win.material.color.setScalar(0.22 + 1.1 * emis); scrMesh.material.color.setScalar(1.15 * emis);
    if (f >= B.ten - 4) ph.setGlass(1 - ease.in(ramp(f, Math.max(B.ten - 4, B.red - 24), B.red - 2))); else ph.setGlass(null);
    box.visible = f >= B.temp; if (box.visible) box.scale.setScalar(Math.max(0.001, Math.min(1.04, ease.back(ramp(f, B.temp, B.temp + 12)))));
    dustM.opacity = 0.8 * part; dust.visible = part > 0; bubM.opacity = 0.9 * part; bubbles.visible = part > 0;
    if (part > 0) { for (let i = 0; i < ND; i++) { const [x, y, z, ph0, sp] = dseed[i]; tmp.position.set(x + Math.sin(f * 0.01 * sp + ph0) * 0.15, y + ((f * 0.0015 * sp) % 0.3) - 0.15, z + Math.cos(f * 0.008 * sp + ph0) * 0.1); tmp.scale.setScalar(0.6 + (i % 5) * 0.25); tmp.updateMatrix(); dust.setMatrixAt(i, tmp.matrix); } dust.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NB; i++) { const [a, r, p, sp] = bseed[i]; const y = 0.03 + ((p + f * 0.004 * sp) % 1) * 0.22; tmp.position.set(Math.cos(a) * r, y, Math.sin(a) * r); tmp.scale.setScalar(0.7 + (i % 3) * 0.3); tmp.updateMatrix(); bubbles.setMatrixAt(i, tmp.matrix); } bubbles.instanceMatrix.needsUpdate = true; }
    const pk = ease.io(ramp(f, 0, B.same)), ek = ease.io(ramp(f, B.ten - 10, B.temp + 10));
    const pos = lerp3(lerp3([0.5, 1.6, 4.9], [0.15, 1.1, 3.4], pk), [-0.02, 0.8, 3.7], ek), look = lerp3(lerp3([0.05, 0.8, 0], [0.04, 0.62, -0.05], pk), [-0.02, 0.46, 0.25], ek);
    const sway = Math.sin(f * 0.012) * 0.06 * (1 - ek); setCam([pos[0] + sway, pos[1], pos[2]], look, 34);
    let step = null; STEPS.forEach(([n, label], i) => { const nxt = i < 8 ? B[STEPS[i + 1][0]] : B.same; if (f >= B[n] && f < nxt) step = { t: ramp(f, B[n], B[n] + 8), label, n: i + 1, of: 9, y: 250 }; });
    if (f >= B.ten && f < B.temp + 6) step = { t: ramp(f, B.ten, B.ten + 8) * (1 - ramp(f, B.temp - 4, B.temp + 6)), label: 'Redlens', n: 10, of: 9, y: 250 };
    const pres = f < B.bevel ? { t: ramp(f, 10, 22) * (1 - ramp(f, B.bevel - 8, B.bevel)), pose: 'point' } : (f >= B.same && f < B.ten ? { t: ramp(f, B.same, B.same + 12) * (1 - ramp(f, B.ten - 6, B.ten)), pose: 'wow' } : null);
    return { step, presenter: pres, fx: { bloom: bloom * 0.6, vignette: grade, dof: dof * (f < B.ten - 6 ? 1 : 1 - ramp(f, B.ten - 6, B.ten + 6)), focusY: 0.5, focusR: 0.2, grade } };
  } };
}
