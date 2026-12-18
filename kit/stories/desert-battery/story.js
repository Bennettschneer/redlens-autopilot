// engine: studio  —  "Desert Battery": salt-flat brine -> evaporation ponds -> white powder -> lithium -> battery cells -> phone -> Redlens.
// Facts: brine ~10x saltier than seawater, left in solar evaporation ponds ~18 months (NPR / The World, 2022).
import { THREE, scene, camera, key, phys, glow, mesh, group, rbox, canvasTex, redraw, instanced, rng, phone, redlensBox, lightAt, setCam, shotCam, ease, ramp, lerp, lerp3, clamp } from '../../web/studio.js';

export const B = { flats: 100, sun: 278, powder: 373, cells: 440, day: 515, glass: 600, red: 647, temp: 670, end: 771 };
export const TOTAL = B.end;
const ST = { puddle: [0, 0, 0], ponds: [30, 0, 0], sun: [60, 0, 0], powder: [90, 0, 0], cells: [120, 0, 0], phone: [150, 0, 0] };
const o = (p, d) => [p[0] + d[0], p[1] + d[1], p[2] + d[2]];

export function build() {
  const R = rng(11);
  const salt = phys('#e9e5dc', 0.35, 0, { clearcoat: 0.4, envMapIntensity: 0.5 }), crust = phys('#4a453d', 0.95, 0, { envMapIntensity: 0.2 });
  // ---------- 1) puddle on a salt crust (macro) ----------
  const P = group(ST.puddle);
  mesh(new THREE.CircleGeometry(9, 64), crust, [0, 0, 0], P, { rot: [-Math.PI / 2, 0, 0], cast: false });
  const brineM = phys('#3fd0c9', 0.04, 0, { transmission: 0.6, thickness: 0.4, clearcoat: 1, ior: 1.33, transparent: true, opacity: 0.92 });
  const puddle = mesh(new THREE.CircleGeometry(1.6, 64), brineM, [0, 0.012, 0], P, { rot: [-Math.PI / 2, 0, 0], cast: false, scale: [1, 0.7, 1] });
  instanced(new THREE.BoxGeometry(0.05, 0.05, 0.05), salt, 4200, (d, i) => { let r, a; do { r = 1.1 + R() * 6; a = R() * Math.PI * 2; } while (r < 1.75 && Math.abs(Math.sin(a)) > 0.6); const s = 0.4 + R() * 1.6; d.position.set(Math.cos(a) * r, 0.02 * s, Math.sin(a) * r * 0.8); d.rotation.set(R() * 3, R() * 3, R() * 3); d.scale.setScalar(s); }, P);
  instanced(new THREE.OctahedronGeometry(0.09), salt, 260, (d, i) => { const a = R() * Math.PI * 2, r = 1.6 + R() * 0.5; d.position.set(Math.cos(a) * r * 1.05, 0.04, Math.sin(a) * r * 0.75); d.rotation.set(R(), R(), R()); d.scale.setScalar(0.6 + R()); }, P);

  // ---------- 2) evaporation ponds from above + the pipe ----------
  const Q = group(ST.ponds); mesh(new THREE.PlaneGeometry(40, 40), crust, [0, 0, 0], Q, { rot: [-Math.PI / 2, 0, 0], cast: false });
  const pondCols = ['#2fb9c4', '#36c6b6', '#5fd1a5', '#8fd98f', '#c9e38a', '#e6eaa8'];
  const pools = []; for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * 3.3, z = (Math.floor(i / 3) - 0.5) * 3.0;
    mesh(rbox(3.2, 2.9, 0.3, 0.2), phys('#7d766a', 0.85, 0, { envMapIntensity: 0.3 }), [x, 0.15, z], Q, { rot: [-Math.PI / 2, 0, 0] });
    const w = mesh(new THREE.PlaneGeometry(2.9, 2.6), phys(pondCols[i], 0.06, 0, { clearcoat: 1 }), [x, 0.31, z], Q, { rot: [-Math.PI / 2, 0, 0], cast: false }); pools.push(w); }
  const pipe = mesh(new THREE.CylinderGeometry(0.12, 0.12, 4, 24), phys('#9aa3ad', 0.3, 0.85), [-6.2, 0.9, -1.5], Q, { rot: [0, 0, Math.PI / 2 - 0.15] });
  const stream = mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.9, 16), phys('#56e0d8', 0.05, 0, { transparent: true, opacity: 0.75 }), [-4.2, 0.75, -1.5], Q, { rot: [0, 0, 0.2] });
  const drops = instanced(new THREE.SphereGeometry(0.03, 8, 6), phys('#7aeae2', 0.05), 60, (d) => d.position.set(0, -9, 0), Q);

  // ---------- 3) one pond in the sun: water drops, crystals grow ----------
  const Sg = group(ST.sun); mesh(new THREE.PlaneGeometry(30, 30), crust, [0, 0, 0], Sg, { rot: [-Math.PI / 2, 0, 0], cast: false });
  for (const [x, z, w, d] of [[0, -1.9, 5, 0.3], [0, 1.9, 5, 0.3], [-2.4, 0, 0.3, 4], [2.4, 0, 0.3, 4]]) mesh(rbox(w, d, 0.5, 0.1), phys('#7d766a', 0.85, 0, { envMapIntensity: 0.3 }), [x, 0.1, z], Sg, { rot: [-Math.PI / 2, 0, 0] });
  const water = mesh(new THREE.PlaneGeometry(4.5, 3.5), phys('#36c6b6', 0.05, 0, { clearcoat: 1, transparent: true, opacity: 0.85 }), [0, 0.2, 0], Sg, { rot: [-Math.PI / 2, 0, 0], cast: false });
  const growM = phys('#f7f4ee', 0.3, 0, { clearcoat: 0.6 }); const NG = 1800; const gseed = [];
  const grow = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), growM, NG); grow.castShadow = true; Sg.add(grow);
  for (let i = 0; i < NG; i++) gseed.push([(R() - 0.5) * 4.3, (R() - 0.5) * 3.3, R() * 3, R() * 3, 0.5 + R() * 1.8, R()]);
  const sunBall = mesh(new THREE.SphereGeometry(0.35, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.2, 0.7), toneMapped: false }), [3, 4, -6], Sg, { cast: false });

  // ---------- 4) white powder pile ----------
  const Pw = group(ST.powder); mesh(new THREE.CircleGeometry(12, 64), phys('#0c0d11', 0.35), [0, 0, 0], Pw, { rot: [-Math.PI / 2, 0, 0], cast: false });
  const powderM = phys('#e8e8e4', 0.6, 0, { envMapIntensity: 0.4 }); const NP = 6000;
  instanced(new THREE.IcosahedronGeometry(0.022, 0), powderM, NP, (d) => { const h = Math.pow(R(), 0.8), r = (1 - h) * 1.3 * Math.sqrt(R()), a = R() * 6.283; d.position.set(Math.cos(a) * r, h * 1.05 + 0.01, Math.sin(a) * r); d.rotation.set(R() * 3, R() * 3, 0); d.scale.setScalar(0.6 + R() * 0.9); }, Pw);
  mesh(new THREE.ConeGeometry(1.25, 1.0, 64, 1, true), powderM, [0, 0.49, 0], Pw);
  const falling = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.02, 0), powderM, 400); Pw.add(falling); const fseed = []; for (let i = 0; i < 400; i++) fseed.push([(R() - 0.5) * 0.25, (R() - 0.5) * 0.25, R()]);
  // lithium ingot that appears on "lithium"
  const ingot = mesh(rbox(0.9, 0.35, 0.45, 0.06), phys('#c9ccd2', 0.18, 1.0), [1.9, 0.18, 0.6], Pw, { rot: [0, -0.4, 0] });

  // ---------- 5) rows of battery cells ----------
  const C = group(ST.cells); mesh(new THREE.PlaneGeometry(60, 60), phys('#0a0b0e', 0.4), [0, 0, 0], C, { rot: [-Math.PI / 2, 0, 0], cast: false });
  const wrap = canvasTex(256, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#173a7a'); gr.addColorStop(0.5, '#2b63c7'); gr.addColorStop(1, '#173a7a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '900 54px "Archivo Black"'; g.save(); g.translate(w / 2, h / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText('Li-ion', 0, 18); g.restore(); g.fillStyle = '#c9ccd2'; g.fillRect(0, 0, w, 26); g.fillRect(0, h - 26, w, 26); });
  const cellM = phys('#ffffff', 0.28, 0.2, { map: wrap, clearcoat: 1, clearcoatRoughness: 0.15 });
  const NX = 26, NZ = 40; instanced(new THREE.CylinderGeometry(0.18, 0.18, 0.66, 24), cellM, NX * NZ, (d, i) => { d.position.set((i % NX - NX / 2) * 0.42, 0.33, -Math.floor(i / NX) * 0.42 + 2); }, C);
  instanced(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 16), phys('#d9dce2', 0.2, 1), NX * NZ, (d, i) => { d.position.set((i % NX - NX / 2) * 0.42, 0.68, -Math.floor(i / NX) * 0.42 + 2); }, C);

  // ---------- 6) phone on a pedestal, Redlens, box ----------
  const F = group(ST.phone); mesh(new THREE.CircleGeometry(30, 64), phys('#0b0c10', 0.32), [0, 0, 0], F, { rot: [-Math.PI / 2, 0, 0], cast: false });
  mesh(new THREE.CylinderGeometry(1.1, 1.15, 0.18, 64), phys('#14161c', 0.5, 0.5), [0, 0.09, 0], F);
  let lastPct = -1; const ph = phone({ draw: (g, w, h) => drawBattery(g, w, h, 0) }); ph.position.set(0, 1.35, 0); F.add(ph);
  const box = redlensBox(1.25); box.position.set(-0.08, 0.18, 0.75); F.add(box);

  return { frame(f) {
    const t = f / 30; let card = null, pres = null;
    if (f < B.flats) { lightAt(ST.puddle, 38, 50); const k = ramp(f, 0, B.flats - 1);
      shotCam(f, 0, B.flats - 1, [[1.2, 0.35, 2.4], [1.0, 0.0, 0.6]], [[0.5, 3.2, 5.0], [0, 0.0, -0.2]], [30, 36]);
      pres = { t: ramp(f, 30, 42) * (1 - ramp(f, 92, 99)), pose: 'point' }; }
    else if (f < B.sun) { lightAt(ST.ponds, 55, 45); const k = ramp(f, B.flats, B.sun - 1);
      shotCam(f, B.flats, B.sun - 1, [o(ST.ponds, [-7.5, 2.0, 3.2]), o(ST.ponds, [-4.6, 0.6, -1.5])], [o(ST.ponds, [0.5, 11.5, 7.0]), o(ST.ponds, [0, 0, -0.2])], [34, 38]);
      stream.scale.y = 0.85 + Math.sin(f * 0.8) * 0.1;
      const dm = new THREE.Object3D(); for (let i = 0; i < 60; i++) { const ph2 = ((f * 0.05 + i / 60) % 1); dm.position.set(-4.05 + ph2 * 0.25 + Math.sin(i) * 0.05, 0.75 - ph2 * 0.45, -1.5 + Math.cos(i * 3) * 0.06); dm.scale.setScalar(1 - ph2 * 0.5); dm.updateMatrix(); drops.setMatrixAt(i, dm.matrix); } drops.instanceMatrix.needsUpdate = true;
      card = { t: ramp(f, 158, 172) * (1 - ramp(f, B.sun - 12, B.sun - 2)), big: '10×', small: 'saltier than the ocean', tag: 'THE BRINE' }; }
    else if (f < B.powder) { const k = ramp(f, B.sun, B.powder - 1); lightAt(ST.sun, 60, 35); key.color.setRGB(1, 0.86, 0.66);
      sunBall.position.set(lerp(-5, 5, k), 3 + Math.sin(k * Math.PI) * 3, -7);
      water.position.y = lerp(0.3, 0.015, ease.io(k)); water.material.color.set(new THREE.Color('#36c6b6').lerp(new THREE.Color('#c9e38a'), k));
      const dm = new THREE.Object3D(); for (let i = 0; i < NG; i++) { const [x, z, rx, ry, s, ph2] = gseed[i]; const g2 = clamp((k - ph2 * 0.6) * 2.5); dm.position.set(x, 0.03 + g2 * 0.02 * s, z); dm.rotation.set(rx, ry, 0); dm.scale.setScalar(Math.max(0.001, g2 * s)); dm.updateMatrix(); grow.setMatrixAt(i, dm.matrix); } grow.instanceMatrix.needsUpdate = true;
      shotCam(f, B.sun, B.powder - 1, [o(ST.sun, [0, 3.2, 5.2]), o(ST.sun, [0, 0, -0.3])], [o(ST.sun, [0.6, 2.0, 3.4]), o(ST.sun, [0, 0, -0.2])], 36);
      card = { t: ramp(f, 330, 342), big: '18 MONTHS', small: 'baking in the sun', tag: 'EVAPORATION' }; pres = { t: ramp(f, 335, 347), pose: 'wow' }; }
    else if (f < B.cells) { key.color.set('#fff1e0'); lightAt(ST.powder, 45, 60); const k = ramp(f, B.powder, B.cells - 1);
      shotCam(f, B.powder, B.cells - 1, [o(ST.powder, [0.4, 1.2, 3.6]), o(ST.powder, [0, 0.6, 0])], [o(ST.powder, [1.8, 1.0, 3.2]), o(ST.powder, [0.9, 0.45, 0.3])], [30, 32]);
      const dm = new THREE.Object3D(); for (let i = 0; i < 400; i++) { const [x, z, ph2] = fseed[i]; const y = 2.6 - ((t * 0.9 + ph2) % 1) * 1.6; dm.position.set(x, y, z); dm.updateMatrix(); falling.setMatrixAt(i, dm.matrix); } falling.instanceMatrix.needsUpdate = true;
      const s = ease.back(ramp(f, 436, 446)); ingot.scale.setScalar(Math.max(0.001, s)); }
    else if (f < B.day) { key.color.set('#fff1e0'); lightAt(o(ST.cells, [0, 0, -2]), 160, 90); const k = ramp(f, B.cells, B.day - 1);
      setCam(o(ST.cells, [lerp(-1.5, 1.2, k), lerp(1.6, 1.0, k), lerp(3.4, -6, ease.io(k))]), o(ST.cells, [lerp(-0.5, 0.8, k), 0.2, lerp(-2, -12, ease.io(k))]), 38); }
    else { lightAt(o(ST.phone, [0, 1, 0]), 90, 60);
      const pct = Math.min(100, Math.round(ramp(f, B.day, B.day + 40) * 100)); if (pct !== lastPct) { lastPct = pct; redraw(ph.userData.scr, (g, w, h) => drawBattery(g, w, h, pct)); }
      ph.rotation.y = -0.25 + Math.sin(f * 0.02) * 0.05;
      ph.setGlass(f >= B.glass - 30 ? 1 - ease.in(ramp(f, B.red - 26, B.red - 2)) : null);
      box.visible = f >= B.temp; if (box.visible) box.scale.setScalar(Math.max(0.001, Math.min(1.04, ease.back(ramp(f, B.temp, B.temp + 12)))));
      if (f < B.temp) shotCam(f, B.day, B.temp - 1, [o(ST.phone, [0.6, 1.6, 6.2]), o(ST.phone, [0, 1.35, 0])], [o(ST.phone, [0.3, 1.45, 5.0]), o(ST.phone, [0, 1.35, 0])], 32);
      else shotCam(f, B.temp, B.end - 1, [o(ST.phone, [0.3, 1.3, 6.4]), o(ST.phone, [0.05, 1.0, 0])], [o(ST.phone, [0.28, 1.25, 5.9]), o(ST.phone, [0.05, 1.0, 0])], 32);
      pres = { t: ramp(f, B.day + 10, B.day + 22) * (1 - ramp(f, B.glass - 8, B.glass)), pose: 'wave' }; }
    return { card, presenter: pres };
  } };
}
function drawBattery(g, w, h, pct) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1d2333'); gr.addColorStop(1, '#0b0d13'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff'; g.font = '700 120px "DM Sans"'; g.textAlign = 'center'; g.fillText('9:41', w / 2, 260);
  const bw = 360, bh = 160, x = (w - bw) / 2, y = 520; g.strokeStyle = '#fff'; g.lineWidth = 10; g.beginPath(); g.roundRect(x, y, bw, bh, 30); g.stroke(); g.fillStyle = '#fff'; g.fillRect(x + bw + 8, y + 50, 22, 60);
  g.fillStyle = pct > 20 ? '#34c759' : '#ff3b30'; g.beginPath(); g.roundRect(x + 14, y + 14, (bw - 28) * pct / 100, bh - 28, 18); g.fill();
  g.fillStyle = '#fff'; g.font = '700 90px "DM Sans"'; g.fillText(pct + '%', w / 2, 840);
}
