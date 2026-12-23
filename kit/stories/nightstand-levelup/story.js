// engine: studio  —  LEVEL-UP format: "same scene, nine keywords later". A gray blockout nightstand upgrades one keyword at a time
// (bevel, PBR, reflections, emissive, soft shadows, particles, depth of field, bloom, color grading), then keyword ten: the Redlens glass lands.
import { THREE, scene, camera, key, rim, hemi, phys, glow, mesh, group, rbox, canvasTex, redraw, instanced, rng, phone, redlensBox, setCam, ease, ramp, lerp, lerp3, clamp } from '../../web/studio.js';

const WORDS = await (await fetch(new URL('./words.json', import.meta.url))).json();
const low = WORDS.map((w) => w.w.toLowerCase().replace(/[^a-z0-9'-]/g, ''));
const at = (w, after = 0, off = -2) => { const i = low.indexOf(w, after); if (i < 0) throw new Error('word ' + w); return Math.max(0, Math.round(WORDS[i].s * 30) + off); };
const iNow = low.indexOf('now');
export const B = { now: at('now'), bevel: at('bevel'), pbr: at('pbr'), refl: at('reflections'), emis: at('emissive'), shadow: at('soft'), part: at('particles'), dof: at('depth'), bloom: at('bloom'), grade: at('color', iNow), same: at('same'), blue: at('blasting'), ten: at('keyword', low.indexOf('same')), red: at('redlens', 0, 0), temp: at('screen', low.indexOf('redlens')) };
B.end = Math.round(WORDS[WORDS.length - 1].e * 30) + 45; export const TOTAL = B.end;
const STEPS = [['bevel', 'Bevel + Subdivision'], ['pbr', 'PBR Materials'], ['refl', 'Reflections'], ['emis', 'Emissive Lighting'], ['shadow', 'Soft Shadows'], ['part', 'Particles'], ['dof', 'Depth of Field'], ['bloom', 'Bloom'], ['grade', 'Color Grading']];

const clay = phys('#9c9ea3', 0.85, 0, { envMapIntensity: 0 });
const reals = []; // [mesh, realMaterial, clearcoatTarget]
function obj(sharpGeo, smoothGeo, real, pos, parent, o = {}) { // two versions: blockout (sharp) and beveled; clay until PBR
  const a = mesh(sharpGeo, clay, pos, parent, o), b = mesh(smoothGeo, clay, pos, parent, o); b.visible = false; real.envMapIntensity = 0; reals.push({ a, b, real, cc: real.clearcoat || 0 }); return { a, b }; }
function feed(g, w, h, blue) { g.fillStyle = blue ? '#eef5ff' : '#0f1116'; g.fillRect(0, 0, w, h); const R = rng(9);
  g.fillStyle = blue ? '#1d6bff' : '#2a2f3a'; g.fillRect(0, 0, w, 120); g.fillStyle = '#fff'; g.font = '700 54px "DM Sans"'; g.textAlign = 'center'; g.fillText('11:48', w / 2, 82);
  for (let i = 0; i < 5; i++) { const y = 150 + i * 230; g.fillStyle = blue ? ['#7fb2ff', '#a8c8ff', '#5e9bff', '#c9dcff', '#8fbcff'][i] : '#20242d'; g.beginPath(); g.roundRect(30, y, w - 60, 200, 26); g.fill();
    g.fillStyle = blue ? 'rgba(20,60,160,.45)' : 'rgba(255,255,255,.12)'; g.fillRect(60, y + 140, 200 + R() * 200, 18); } }

export function build() {
  const R = rng(23);
  // ---------- set: nightstand top, back wall, window ----------
  const S = group([0, 0, 0]);
  obj(new THREE.BoxGeometry(2.6, 1.7, 0.14), rbox(2.6, 1.7, 0.14, 0.05, 4), phys('#6b4126', 0.42, 0, { clearcoat: 0.55, clearcoatRoughness: 0.25 }), [0, -0.07, 0], S, { rot: [-Math.PI / 2, 0, 0] });
  const wallReal = phys('#1a2333', 0.8, 0); obj(new THREE.PlaneGeometry(8, 6), new THREE.PlaneGeometry(8, 6), wallReal, [0, 2, -1.1], S, { cast: false });
  const win = mesh(new THREE.PlaneGeometry(1.2, 1.5), new THREE.MeshBasicMaterial({ color: '#0b1630', toneMapped: false }), [0.75, 2.05, -1.09], S, { cast: false });
  const moon = mesh(new THREE.CircleGeometry(0.12, 32), new THREE.MeshBasicMaterial({ color: '#000000', toneMapped: false }), [0.95, 2.4, -1.085], S, { cast: false });
  const frameM = phys('#d9d4c8', 0.5); obj(new THREE.BoxGeometry(1.3, 0.06, 0.05), rbox(1.3, 0.06, 0.05, 0.02, 3), frameM, [0.75, 2.05, -1.07], S); obj(new THREE.BoxGeometry(0.06, 1.6, 0.05), rbox(0.06, 1.6, 0.05, 0.02, 3), frameM, [0.75, 2.05, -1.07], S);
  // ---------- lamp ----------
  const L = group([-0.48, 0, -0.45], S); const brass = phys('#b8893a', 0.28, 1, { clearcoat: 0.3 });
  obj(new THREE.CylinderGeometry(0.22, 0.24, 0.08, 6), new THREE.CylinderGeometry(0.22, 0.24, 0.08, 48), brass, [0, 0.04, 0], L);
  obj(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 5), new THREE.CylinderGeometry(0.025, 0.025, 1.0, 24), brass, [0, 0.55, 0], L);
  const shadeReal = phys('#efe2c6', 0.7, 0, { side: THREE.DoubleSide, transmission: 0, emissive: new THREE.Color('#ffb25c'), emissiveIntensity: 0 });
  const shade = obj(new THREE.CylinderGeometry(0.22, 0.36, 0.42, 6, 1, true), new THREE.CylinderGeometry(0.22, 0.36, 0.42, 64, 1, true), shadeReal, [0, 1.15, 0], L); clay.side = THREE.DoubleSide;
  const bulb = mesh(new THREE.SphereGeometry(0.08, 24, 16), new THREE.MeshBasicMaterial({ color: '#333', toneMapped: false }), [0, 1.08, 0], L, { cast: false });
  const lampLight = new THREE.PointLight('#ffb066', 0, 6, 1.6); lampLight.position.set(-0.48, 1.1, -0.45); scene.add(lampLight);
  // ---------- book stack ----------
  const books = [['#2e4a7d', 0.7, 0.5, 0.09], ['#8a2e2e', 0.62, 0.46, 0.08], ['#d9cdb0', 0.66, 0.48, 0.07]]; let by = 0;
  books.forEach(([c, w, d, h], i) => { obj(new THREE.BoxGeometry(w, d, h), rbox(w, d, h, 0.02, 3), phys(c, 0.6, 0, { clearcoat: 0.2 }), [-0.42 + i * 0.03, by + h / 2, 0.38], S, { rot: [-Math.PI / 2, 0, 0.1 - i * 0.12] }); by += h; });
  // ---------- mug ----------
  const M = group([0.6, 0, 0.32], S); const cer = phys('#e9e4da', 0.18, 0, { clearcoat: 1 });
  obj(new THREE.CylinderGeometry(0.15, 0.13, 0.3, 6), new THREE.CylinderGeometry(0.15, 0.13, 0.3, 48), cer, [0, 0.15, 0], M);
  obj(new THREE.TorusGeometry(0.08, 0.02, 4, 6), new THREE.TorusGeometry(0.08, 0.02, 16, 32), cer, [0.16, 0.16, 0], M, { rot: [0, 0, 0] });
  mesh(new THREE.CircleGeometry(0.135, 40), phys('#3a2112', 0.15, 0, { clearcoat: 1 }), [0, 0.28, 0], M, { rot: [-Math.PI / 2, 0, 0], cast: false });
  // ---------- phone on a stand ----------
  const stand = phys('#2b2d33', 0.35, 0.6); obj(new THREE.BoxGeometry(0.5, 0.4, 0.06), rbox(0.5, 0.4, 0.06, 0.03, 3), stand, [0.08, 0.03, 0.02], S, { rot: [-Math.PI / 2, 0, 0] });
  obj(new THREE.BoxGeometry(0.42, 0.5, 0.05), rbox(0.42, 0.5, 0.05, 0.03, 3), stand, [0.08, 0.26, -0.1], S, { rot: [-0.32, 0, 0] });
  const ph = phone({ draw: (g, w, h) => feed(g, w, h, false) }); ph.scale.setScalar(0.52); ph.position.set(0.08, 0.6, 0.02); ph.rotation.x = -0.3; S.add(ph);
  const scr = ph.userData.scr; let scrMesh = null; ph.traverse((m) => { if (m.isMesh && m.material.map === scr) scrMesh = m; }); scrMesh.material.color.setScalar(0);
  const phoneBody = []; ph.children.forEach((m) => { if (m.isMesh && m !== scrMesh) phoneBody.push({ m, real: m.material }); });
  // ---------- dust particles in the lamp light ----------
  const dustM = new THREE.MeshBasicMaterial({ color: '#ffd9a8', transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
  const ND = 700, dseed = []; for (let i = 0; i < ND; i++) dseed.push([-1.2 + R() * 2.4, 0.15 + R() * 2.0, -0.9 + R() * 1.6, R() * 6.28, 0.4 + R()]);
  const dust = new THREE.InstancedMesh(new THREE.SphereGeometry(0.006, 6, 4), dustM, ND); dust.frustumCulled = false; scene.add(dust); const tmp = new THREE.Object3D();
  // ---------- the Redlens box ----------
  const box = redlensBox(0.52); box.position.set(0.04, 0, 0.8); box.rotation.y = 0.05; S.add(box); box.visible = false;

  key.castShadow = false; let lastBlue = false;
  return { frame(f) {
    const k = (n, d = 10) => ramp(f, B[n], B[n] + d);
    const bev = f >= B.bevel, pbr = k('pbr', 6), refl = k('refl', 14), emis = k('emis', 16), part = k('part', 24), dof = k('dof', 14), bloom = k('bloom', 14), grade = k('grade', 16);
    // geometry + materials
    for (const r of reals) { r.a.visible = !bev; r.b.visible = bev; const m = pbr > 0.5 ? r.real : clay; r.a.material = m; r.b.material = m; r.real.envMapIntensity = refl * 1.1; r.real.clearcoat = r.cc * refl; }
    phoneBody.forEach(({ m, real }) => { m.material = pbr > 0.5 ? real : clay; if (!bev) m.visible = true; real.envMapIntensity = 0.2 + refl; });
    // lights: flat studio light for the blockout, night + lamp after "emissive"
    hemi.color.set('#ffffff'); hemi.groundColor.set('#4a4d55'); hemi.intensity = lerp(1.7, 0.18, emis); hemi.color.lerp(new THREE.Color('#4a6aa8'), emis);
    key.color.set('#ffd2a0').lerp(new THREE.Color('#ffffff'), 1 - emis); key.position.set(-1.6, 2.6, 1.2); key.target.position.set(0.1, 0.3, 0); key.target.updateMatrixWorld(); key.angle = 0.7; key.penumbra = 0.9;
    key.intensity = lerp(28, 14, emis) + 55 * ramp(f, B.temp, B.temp + 10); key.castShadow = f >= B.shadow; key.shadow.radius = 6;
    rim.position.set(1.6, 2.2, -1.0); rim.target.position.set(0, 0.6, 0); rim.target.updateMatrixWorld(); rim.intensity = 22 * emis; rim.color.set('#7fa6ff');
    lampLight.intensity = 9 * emis; shadeReal.emissiveIntensity = 0.55 * emis; bulb.material.color.set('#333333').lerp(new THREE.Color('#fff0d0'), emis).multiplyScalar(1 + 1.5 * emis);
    win.material.color.set('#0b1630').lerp(new THREE.Color('#1c3a78'), emis); moon.material.color.setScalar(1.4 * emis);
    // screen: off in the blockout, on at "emissive", cold and bright at "blasting blue light", then the glass lands
    const blue = f >= B.blue; if (blue !== lastBlue) { lastBlue = blue; redraw(scr, (g, w, h) => feed(g, w, h, blue)); }
    scrMesh.material.color.setScalar(1.25 * emis * (blue ? 1.15 : 1));
    if (f >= B.ten - 4) ph.setGlass(1 - ease.in(ramp(f, Math.max(B.ten - 4, B.red - 24), B.red - 2))); else ph.setGlass(null);
    box.visible = f >= B.temp; if (box.visible) box.scale.setScalar(Math.max(0.001, Math.min(1.04, ease.back(ramp(f, B.temp, B.temp + 12)))));
    // dust
    dustM.opacity = 0.85 * part; dust.visible = part > 0;
    if (part > 0) { for (let i = 0; i < ND; i++) { const [x, y, z, ph0, sp] = dseed[i]; tmp.position.set(x + Math.sin(f * 0.01 * sp + ph0) * 0.15, y + ((f * 0.0015 * sp) % 0.3) - 0.15, z + Math.cos(f * 0.008 * sp + ph0) * 0.1); tmp.scale.setScalar(0.6 + (i % 5) * 0.25); tmp.updateMatrix(); dust.setMatrixAt(i, tmp.matrix); } dust.instanceMatrix.needsUpdate = true; }
    // camera: one slow push in across all nine keywords, then settle on the phone + box
    const pk = ease.io(ramp(f, 0, B.same)), ek = ease.io(ramp(f, B.ten - 10, B.temp + 10));
    const pos = lerp3(lerp3([0.55, 1.55, 4.9], [0.2, 1.05, 3.35], pk), [0.0, 0.78, 3.35], ek), look = lerp3(lerp3([0, 0.85, 0], [0.04, 0.68, 0], pk), [0.0, 0.46, 0.2], ek);
    const sway = Math.sin(f * 0.012) * 0.06 * (1 - ek); setCam([pos[0] + sway, pos[1], pos[2]], look, 34);
    // overlays
    let step = null; STEPS.forEach(([n, label], i) => { const nxt = i < 8 ? B[STEPS[i + 1][0]] : B.same; if (f >= B[n] && f < nxt) step = { t: ramp(f, B[n], B[n] + 8), label, n: i + 1, of: 9, y: 250 }; });
    if (f >= B.ten && f < B.temp + 6) step = { t: ramp(f, B.ten, B.ten + 8) * (1 - ramp(f, B.temp - 4, B.temp + 6)), label: 'Redlens', n: 10, of: 9, y: 250 };
    const pres = f < B.bevel ? { t: ramp(f, 10, 22) * (1 - ramp(f, B.bevel - 8, B.bevel)), pose: 'point' } : (f >= B.same && f < B.ten ? { t: ramp(f, B.same, B.same + 12) * (1 - ramp(f, B.ten - 6, B.ten)), pose: 'wow' } : null);
    const card = f >= B.now - 30 && f < B.bevel ? null : null;
    return { step, presenter: pres, card, fx: { bloom: bloom, vignette: grade, dof: dof * (f < B.ten - 6 ? 1 : 1 - ramp(f, B.ten - 6, B.ten + 6)), focusY: 0.5, focusR: 0.2, grade } };
  } };
}
