// engine: studio  —  "The Blue Dot": your map's blue dot -> 1957 radio beep -> Doppler shift -> orbit -> "flip it" -> satellite navigation -> phone at night -> Redlens.
// Facts: Guier & Weiffenbach (Johns Hopkins APL) tracked Sputnik from the Doppler shift of its signal; McClure asked them to reverse it -> Transit (MIT Technology Review 2004; Smithsonian Time and Navigation).
import { THREE, scene, camera, key, phys, glow, mesh, group, rbox, canvasTex, redraw, instanced, rng, phone, redlensBox, lightAt, setCam, shotCam, ease, ramp, lerp, lerp3, clamp } from '../../web/studio.js';

const WORDS = await (await fetch(new URL('./words.json', import.meta.url))).json();
const low = WORDS.map((w) => w.w.toLowerCase().replace(/[^a-z0-9']/g, ''));
const at = (w, after = 0, off = -3) => { const i = low.indexOf(w, after); return Math.max(0, Math.round(WORDS[i].s * 30) + off); };
export const B = { y1957: at('in'), shift: at('from'), flip: at('then'), nav: at('that', low.indexOf('are')), night: at('now'), give: at('give'), red: at('redlens', 0, 0), temp: at('tempered') };
B.end = Math.round(WORDS[WORDS.length - 1].e * 30) + 45;
export const TOTAL = B.end;
const ST = { map: [0, 0, 0], radio: [40, 0, 0], orbit: [80, 0, 0], phone: [140, 0, 0] };
const o = (p, d) => [p[0] + d[0], p[1] + d[1], p[2] + d[2]];

function drawMap(g, w, h, t, dot = true) {
  g.fillStyle = '#10151f'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#1f2a3c'; g.lineWidth = 26; const R = (s) => { let x = s; return () => (x = (x * 16807) % 2147483647) / 2147483647; }; const r = R(5);
  for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(r() * w, 0); g.bezierCurveTo(r() * w, h * 0.3, r() * w, h * 0.7, r() * w, h); g.stroke(); }
  g.lineWidth = 10; g.strokeStyle = '#18202e'; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(0, r() * h); g.lineTo(w, r() * h); g.stroke(); }
  g.fillStyle = '#152a22'; g.beginPath(); g.ellipse(w * 0.25, h * 0.7, 120, 80, 0.3, 0, 7); g.fill(); g.fillStyle = '#13243a'; g.beginPath(); g.ellipse(w * 0.8, h * 0.25, 160, 60, -0.4, 0, 7); g.fill();
  if (dot) { const p = (t * 0.8) % 1; g.fillStyle = `rgba(46,140,255,${0.35 * (1 - p)})`; g.beginPath(); g.arc(w / 2, h / 2, 40 + p * 120, 0, 7); g.fill();
    g.fillStyle = 'rgba(46,140,255,.25)'; g.beginPath(); g.arc(w / 2, h / 2, 70, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h / 2, 34, 0, 7); g.fill(); g.fillStyle = '#2e8cff'; g.beginPath(); g.arc(w / 2, h / 2, 26, 0, 7); g.fill(); }
}
function drawDial(g, w, h, t) {
  const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.7); gr.addColorStop(0, '#ffd98a'); gr.addColorStop(1, '#b8792a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#3a2410'; g.lineWidth = 3; g.fillStyle = '#3a2410'; g.font = '700 26px "DM Sans"'; g.textAlign = 'center';
  for (let i = 0; i <= 10; i++) { const x = 30 + i * (w - 60) / 10; g.beginPath(); g.moveTo(x, h * 0.55); g.lineTo(x, h * 0.75); g.stroke(); if (i % 2 === 0) g.fillText(String(10 + i * 2), x, h * 0.45); }
  g.fillText('MC', w - 40, h * 0.92); g.strokeStyle = '#c0301f'; g.lineWidth = 6; const nx = 30 + (0.5 + Math.sin(t * 0.7) * 0.03) * (w - 60); g.beginPath(); g.moveTo(nx, h * 0.15); g.lineTo(nx, h * 0.9); g.stroke();
}
function drawScope(g, w, h, t, freq) {
  g.fillStyle = '#05160c'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(80,255,140,.15)'; g.lineWidth = 2; for (let x = 0; x < w; x += w / 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += h / 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.strokeStyle = '#5dff8a'; g.lineWidth = 6; g.shadowColor = '#5dff8a'; g.shadowBlur = 16; g.beginPath(); for (let x = 0; x <= w; x += 3) { const y = h / 2 + Math.sin(x / w * Math.PI * 2 * freq + t * 6) * h * 0.32; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.shadowBlur = 0;
}
function drawEarth(g, w, h) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0d2c55'); gr.addColorStop(0.5, '#1b4f8a'); gr.addColorStop(1, '#0d2c55'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = (() => { let s = 9; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(); g.fillStyle = '#2f6b3a';
  for (let k = 0; k < 7; k++) { const cx = r() * w, cy = h * (0.2 + r() * 0.6); for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(cx + (r() - 0.5) * 220, cy + (r() - 0.5) * 140, 20 + r() * 50, 12 + r() * 30, r() * 3, 0, 7); g.fill(); } }
  g.fillStyle = 'rgba(240,244,250,.9)'; g.fillRect(0, 0, w, h * 0.06); g.fillRect(0, h * 0.94, w, h * 0.06);
}

export function build() {
  const R = rng(21);
  // ---------- 1) the blue dot (macro on a phone map) ----------
  const M = group(ST.map); mesh(new THREE.CircleGeometry(20, 64), phys('#0b0c10', 0.3), [0, 0, 0], M, { rot: [-Math.PI / 2, 0, 0], cast: false });
  const mapPhone = phone({ draw: (g, w, h) => drawMap(g, w, h, 0) }); mapPhone.position.set(0, 0.07, 0); mapPhone.rotation.x = -Math.PI / 2; M.add(mapPhone);
  // ---------- 2) 1957 radio, headphones, oscilloscope ----------
  const Rg = group(ST.radio); mesh(new THREE.PlaneGeometry(30, 30), phys('#3a2414', 0.55, 0, { envMapIntensity: 0.5 }), [0, 0, 0], Rg, { rot: [-Math.PI / 2, 0, 0], cast: false });
  const wood = phys('#5a3518', 0.45, 0, { clearcoat: 0.6 }), metal = phys('#c9ccd2', 0.25, 1);
  mesh(rbox(2.4, 1.3, 1.1, 0.12), wood, [0, 0.66, 0], Rg);
  const dialT = canvasTex(600, 200, (g, w, h) => drawDial(g, w, h, 0)); mesh(new THREE.PlaneGeometry(1.7, 0.55), glow(dialT, 1.3), [0, 0.92, 0.56], Rg, { cast: false });
  for (const x of [-0.75, -0.25, 0.25, 0.75]) mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.1, 32), metal, [x, 0.35, 0.6], Rg, { rot: [Math.PI / 2, 0, 0] });
  const grill = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#2a1a0e'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a5a3a'; for (let y = 8; y < h; y += 16) g.fillRect(0, y, w, 6); });
  const scopeT = canvasTex(512, 384, (g, w, h) => drawScope(g, w, h, 0, 3)); const scope = group([1.9, 0, 0.3], Rg); scope.rotation.y = -0.35;
  mesh(rbox(1.1, 1.0, 0.9, 0.08), phys('#2c3e33', 0.5, 0.2), [0, 0.5, 0], scope); mesh(new THREE.PlaneGeometry(0.8, 0.6), glow(scopeT, 1.4), [0, 0.6, 0.46], scope, { cast: false });
  const hp = group([-1.6, 0.0, 0.7], Rg); hp.rotation.set(0, 0.6, 0); mesh(new THREE.TorusGeometry(0.4, 0.04, 12, 40, Math.PI), phys('#222', 0.4), [0, 0.42, 0], hp, { rot: [Math.PI / 2 - 0.2, 0, 0] });
  for (const x of [-0.4, 0.4]) mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 32), phys('#1a1a1a', 0.3, 0.2, { clearcoat: 0.5 }), [x, 0.12, 0], hp, { rot: [0, 0, Math.PI / 2] });
  // ---------- 3) globe, the first satellite, Doppler rings, stars, constellation ----------
  const Og = group(ST.orbit);
  instanced(new THREE.SphereGeometry(0.03, 6, 4), new THREE.MeshBasicMaterial({ color: '#cfd8ff' }), 2500, (d) => { const u = R() * 2 - 1, a = R() * 6.283, r = 30 + R() * 20; d.position.set(Math.sqrt(1 - u * u) * Math.cos(a) * r, u * r, Math.sqrt(1 - u * u) * Math.sin(a) * r); d.scale.setScalar(0.5 + R() * 2); }, Og);
  const earthT = canvasTex(1024, 512, (g, w, h) => drawEarth(g, w, h)); const globe = mesh(new THREE.SphereGeometry(2, 64, 48), phys('#ffffff', 0.7, 0, { map: earthT, envMapIntensity: 0.4 }), [0, 0, 0], Og);
  const atmo = mesh(new THREE.SphereGeometry(2.08, 64, 48), new THREE.MeshBasicMaterial({ color: '#5aa8ff', transparent: true, opacity: 0.12, side: THREE.BackSide }), [0, 0, 0], Og, { cast: false });
  const sat = group([0, 0, 0], Og); sat.scale.setScalar(1.8); mesh(new THREE.SphereGeometry(0.16, 32, 24), phys('#d9dde3', 0.12, 1), [0, 0, 0], sat);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.9, 6), phys('#c9ccd2', 0.2, 1), [-0.42, Math.sin(a) * 0.12, Math.cos(a) * 0.12], sat, { rot: [0, 0, Math.PI / 2 + Math.sin(a) * 0.2] }); }
  const rings = []; const ringM = new THREE.MeshBasicMaterial({ color: '#7fd0ff', transparent: true, opacity: 0.6, toneMapped: false, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) { const r = mesh(new THREE.TorusGeometry(1, 0.008, 6, 64), ringM.clone(), [0, 0, 0], Og, { cast: false }); rings.push(r); }
  const pin = group([0, 0, 0], Og); mesh(new THREE.SphereGeometry(0.07, 24, 16), new THREE.MeshBasicMaterial({ color: '#2e8cff', toneMapped: false }), [0, 0, 0], pin, { cast: false });
  const beams = []; for (let i = 0; i < 3; i++) beams.push(mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 6), new THREE.MeshBasicMaterial({ color: '#7fd0ff', transparent: true, opacity: 0.8, toneMapped: false }), [0, 0, 0], Og, { cast: false }));
  const NS = 30; const cons = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.13, 0.13), phys('#e3c66a', 0.2, 1), NS); Og.add(cons); const panels = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.09, 0.7), phys('#2a55b0', 0.25, 0.4, { clearcoat: 1 }), NS); Og.add(panels);
  const orbits = []; for (let p = 0; p < 6; p++) { const r = mesh(new THREE.TorusGeometry(3.1, 0.004, 4, 128), new THREE.MeshBasicMaterial({ color: '#9fb6d8', transparent: true, opacity: 0.35 }), [0, 0, 0], Og, { cast: false, rot: [Math.PI / 2 + 0.95, 0, p * Math.PI / 3] }); orbits.push(r); }
  // ---------- 4) phone in the dark, Redlens, box ----------
  const F = group(ST.phone); mesh(new THREE.CircleGeometry(30, 64), phys('#0b0c10', 0.32), [0, 0, 0], F, { rot: [-Math.PI / 2, 0, 0], cast: false });
  mesh(new THREE.CylinderGeometry(1.1, 1.15, 0.18, 64), phys('#14161c', 0.5, 0.5), [0, 0.09, 0], F);
  const ph = phone({ draw: (g, w, h) => drawMap(g, w, h, 0) }); ph.position.set(0, 1.35, 0); F.add(ph);
  const box = redlensBox(1.25); box.position.set(-0.08, 0.18, 0.75); F.add(box);
  const tmp = new THREE.Object3D(); const satPos = (a, inc = 0.5, r = 2.9) => new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * Math.sin(inc) * r, Math.sin(a) * Math.cos(inc) * r);

  return { frame(f) {
    const t = f / 30; let card = null, pres = null;
    if (f < B.y1957) { lightAt(ST.map, 50, 40); redraw(mapPhone.userData.scr, (g, w, h) => drawMap(g, w, h, t));
      shotCam(f, 0, B.y1957 - 1, [[0, 0.32, 0.02], [0, 0, 0]], [[0.6, 2.4, 1.6], [0, 0, 0]], [30, 34]);
      pres = { t: ramp(f, 24, 36) * (1 - ramp(f, B.y1957 - 8, B.y1957)), pose: 'point' }; }
    else if (f < B.shift) { lightAt(o(ST.radio, [0, 0.6, 0]), 70, 50); key.color.set('#ffdfb0');
      const fr = 3 + Math.sin(ramp(f, B.y1957, B.shift) * Math.PI * 2) * 1.6 + ramp(f, B.y1957, B.shift) * 2; redraw(scopeT, (g, w, h) => drawScope(g, w, h, t, fr)); redraw(dialT, (g, w, h) => drawDial(g, w, h, t));
      shotCam(f, B.y1957, B.shift - 1, [o(ST.radio, [-1.0, 1.5, 4.2]), o(ST.radio, [0.2, 0.7, 0])], [o(ST.radio, [1.1, 1.1, 2.6]), o(ST.radio, [1.4, 0.6, 0.2])], 34);
      card = { t: ramp(f, B.y1957 + 4, B.y1957 + 16) * (1 - ramp(f, B.y1957 + 70, B.y1957 + 80)), big: '1957', small: 'the first satellite is beeping', tag: 'LISTENING IN' }; }
    else if (f < B.nav) { key.color.set('#fff1e0'); lightAt(o(ST.orbit, [0, 0, 0]), 60, 60); globe.rotation.y = t * 0.05;
      const a = (f - B.shift) * 0.012 - 1.2; const sp = satPos(a); sat.position.copy(sp); sat.lookAt(0, 0, 0); sat.visible = true;
      rings.forEach((r, i) => { const k = ((t * 0.8 + i / rings.length) % 1); const dir = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)); r.position.copy(sp).addScaledVector(dir, k * 0.6); r.scale.setScalar(0.1 + k * 1.4); r.lookAt(camera.position); r.material.opacity = 0.7 * (1 - k); });
      const flipK = ramp(f, B.flip, B.flip + 20); pin.visible = f >= B.flip; const pp = new THREE.Vector3(0.6, 0.9, 1.7).normalize().multiplyScalar(2.02); pin.position.copy(pp); pin.scale.setScalar(Math.max(0.001, ease.back(flipK)) * (1 + Math.sin(t * 6) * 0.1));
      beams.forEach((b, i) => { b.visible = f >= B.flip + 10; const s2 = satPos(a - i * 0.5); const mid = s2.clone().add(pp).multiplyScalar(0.5); b.position.copy(mid); b.scale.set(1, s2.distanceTo(pp), 1); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), s2.clone().sub(pp).normalize()); });
      cons.visible = panels.visible = false; orbits.forEach((r) => (r.visible = false));
      if (f < B.flip) { shotCam(f, B.shift, B.flip - 1, [o(ST.orbit, [3.0, 1.6, 9.5]), o(ST.orbit, [1.2, 0.6, 0])], [o(ST.orbit, [2.0, 1.2, 8.2]), o(ST.orbit, [1.0, 0.5, 0])], 34);
        card = { t: ramp(f, B.shift + 10, B.shift + 22), big: 'DOPPLER', small: 'the beep shifts as it passes', tag: 'THE TRICK', y: 0.74 }; }
      else { shotCam(f, B.flip, B.nav - 1, [o(ST.orbit, [1.6, 2.6, 9.6]), o(ST.orbit, [0.4, 0.7, 0])], [o(ST.orbit, [1.2, 2.0, 8.0]), o(ST.orbit, [0.4, 0.9, 0.6])], 34);
        card = { t: ramp(f, B.flip + 14, B.flip + 26), big: 'FLIP IT', small: 'satellite known → find yourself', tag: 'THE IDEA', y: 0.74 }; pres = { t: ramp(f, B.flip + 20, B.flip + 32), pose: 'wow' }; } }
    else if (f < B.night) { lightAt(o(ST.orbit, [0, 0, 0]), 60, 60); globe.rotation.y = t * 0.05; sat.visible = false; rings.forEach((r) => (r.visible = false)); beams.forEach((b) => (b.visible = false)); pin.visible = true;
      cons.visible = panels.visible = true; orbits.forEach((r) => (r.visible = true)); const k = ramp(f, B.nav, B.nav + 30);
      for (let i = 0; i < NS; i++) { const p = i % 6, a = (i / 5) * Math.PI * 2 / 1 + t * 0.15 + p; const e = new THREE.Euler(Math.PI / 2 + 0.95, 0, p * Math.PI / 3); const v = new THREE.Vector3(Math.cos(a) * 3.1, Math.sin(a) * 3.1, 0).applyEuler(new THREE.Euler(0, 0, 0)); v.applyEuler(e);
        tmp.position.copy(v); tmp.lookAt(0, 0, 0); tmp.scale.setScalar(Math.max(0.001, ease.back(clamp(k * 2 - i / NS)))); tmp.updateMatrix(); cons.setMatrixAt(i, tmp.matrix); panels.setMatrixAt(i, tmp.matrix); } cons.instanceMatrix.needsUpdate = panels.instanceMatrix.needsUpdate = true;
      const a = ramp(f, B.nav, B.night) * 1.2; setCam(o(ST.orbit, [Math.sin(a) * 12, 3.5 - a, Math.cos(a) * 12]), o(ST.orbit, [0, 0, 0]), 36); }
    else { lightAt(o(ST.phone, [0, 1, 0]), 90, 60); key.color.set('#fff1e0'); redraw(ph.userData.scr, (g, w, h) => drawMap(g, w, h, t));
      ph.rotation.y = -0.25 + Math.sin(f * 0.02) * 0.05; ph.setGlass(f >= B.give - 10 ? 1 - ease.in(ramp(f, B.red - 26, B.red - 2)) : null);
      box.visible = f >= B.temp; if (box.visible) box.scale.setScalar(Math.max(0.001, Math.min(1.04, ease.back(ramp(f, B.temp, B.temp + 12)))));
      if (f < B.temp) shotCam(f, B.night, B.temp - 1, [o(ST.phone, [0.6, 1.6, 6.2]), o(ST.phone, [0, 1.35, 0])], [o(ST.phone, [0.3, 1.45, 5.0]), o(ST.phone, [0, 1.35, 0])], 32);
      else shotCam(f, B.temp, B.end - 1, [o(ST.phone, [0.3, 1.3, 6.4]), o(ST.phone, [0.05, 1.0, 0])], [o(ST.phone, [0.28, 1.25, 5.9]), o(ST.phone, [0.05, 1.0, 0])], 32);
      pres = { t: ramp(f, B.night + 8, B.night + 20) * (1 - ramp(f, B.give - 8, B.give)), pose: 'wave' }; }
    return { card, presenter: pres };
  } };
}
