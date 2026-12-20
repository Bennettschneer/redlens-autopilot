// engine: studio  —  "Broadway Lights": Dec 20, 1880 Brush arc lamps light Broadway (about two dozen lamps, hung 20-50 ft up because the light was so harsh);
// within a decade scores of cities had arc lighting (History.com, The Marginalian, Wikimedia/Google Arts & Culture). Chain: arc spark -> street of lamps -> 50 ft pole -> gas lamp -> glowing cities -> phone -> Redlens.
import { THREE, scene, camera, key, phys, glow, mesh, group, rbox, canvasTex, redraw, instanced, rng, phone, redlensBox, lightAt, setCam, shotCam, ease, ramp, lerp, lerp3, clamp } from '../../web/studio.js';

const WORDS = await (await fetch(new URL('./words.json', import.meta.url))).json();
const low = WORDS.map((w) => w.w.toLowerCase().replace(/[^a-z0-9']/g, ''));
const at = (w, after = 0, off = -3) => { const i = low.indexOf(w, after); return Math.max(0, Math.round(WORDS[i].s * 30) + off); };
export const B = { street: at('on'), harsh: at('they'), gas: at('gas'), cities: at('within'), hand: at('now'), give: at('give'), red: at('redlens', 0, 0), temp: at('tempered') };
B.end = Math.round(WORDS[WORDS.length - 1].e * 30) + 45; export const TOTAL = B.end;
const ST = { arc: [0, 0, 0], street: [40, 0, 0], map: [100, 0, 0], phone: [160, 0, 0] };
const o = (p, d) => [p[0] + d[0], p[1] + d[1], p[2] + d[2]];
const hot = (c, i) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), toneMapped: false });

export function build() {
  const R = rng(31); const iron = phys('#2b2f36', 0.35, 0.9), brass = phys('#c9a54a', 0.25, 1);
  // ---------- 1) one arc lamp in macro: two carbon rods and a blinding arc ----------
  const A = group(ST.arc); mesh(new THREE.CircleGeometry(20, 64), phys('#0b0c10', 0.3), [0, 0, 0], A, { rot: [-Math.PI / 2, 0, 0], cast: false });
  const lampHead = (parent, s = 1) => { const g = group([0, 0, 0], parent); g.scale.setScalar(s);
    mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 16), phys('#1c1c1f', 0.6), [0, 0.62, 0], g); mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 16), phys('#1c1c1f', 0.6), [0, -0.62, 0], g);
    const arc = mesh(new THREE.SphereGeometry(0.11, 24, 16), hot('#fff6e0', 4), [0, 0, 0], g, { cast: false }); const halo = mesh(new THREE.SphereGeometry(0.3, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffe9c0', transparent: true, opacity: 0.25, toneMapped: false }), [0, 0, 0], g, { cast: false });
    const globe = mesh(new THREE.SphereGeometry(0.42, 40, 30), phys('#ffffff', 0.05, 0, { transmission: 0.9, thickness: 0.05, transparent: true, opacity: 0.35, clearcoat: 1 }), [0, 0, 0], g, { cast: false });
    mesh(new THREE.TorusGeometry(0.42, 0.025, 12, 48), brass, [0, 0.3, 0], g, { rot: [Math.PI / 2, 0, 0] }); mesh(new THREE.ConeGeometry(0.5, 0.35, 32, 1, true), iron, [0, 0.62, 0], g);
    return { g, arc, halo }; };
  const big = lampHead(A, 1.6); big.g.position.set(0, 1.8, 0); const sparkM = hot('#ffd27a', 3); const sparks = [];
  for (let i = 0; i < 40; i++) sparks.push(mesh(new THREE.SphereGeometry(0.012, 6, 4), sparkM, [0, 0, 0], A, { cast: false }));
  // ---------- 2) Broadway 1880: cobbles, buildings, a row of tall lamps ----------
  const S = group(ST.street); mesh(new THREE.PlaneGeometry(60, 60), phys('#111216', 0.6), [0, 0, 0], S, { rot: [-Math.PI / 2, 0, 0], cast: false });
  instanced(new THREE.BoxGeometry(0.28, 0.08, 0.18), phys('#3a3833', 0.45, 0, { clearcoat: 0.6 }), 5200, (d, i) => { const r = Math.floor(i / 260), c = i % 260; d.position.set(-1.9 + (r % 20) * 0.2 + (c % 2) * 0.1, 0.03, -c * 0.2 + 6); d.rotation.y = (R() - 0.5) * 0.1; d.scale.set(0.95 + R() * 0.1, 0.6 + R() * 0.6, 1); }, S);
  const winM = hot('#ffcf7a', 1.4), wallM = phys('#1d1a18', 0.8);
  for (const side of [-1, 1]) for (let k = 0; k < 14; k++) { const h = 6 + R() * 6, z = 6 - k * 3.6; mesh(new THREE.BoxGeometry(2.6, h, 3.3), wallM, [side * 4.4, h / 2, z], S);
    for (let fl = 0; fl < Math.floor(h / 1.6); fl++) for (let w = 0; w < 3; w++) if (R() > 0.55) mesh(new THREE.PlaneGeometry(0.35, 0.6), winM, [side * (4.4 - 1.31), 1 + fl * 1.6, z - 1 + w], S, { rot: [0, -side * Math.PI / 2, 0], cast: false }); }
  const NL = 23, lamps = []; for (let i = 0; i < NL; i++) { const side = i % 2 ? 1 : -1, z = 4 - i * 2.2; const pole = group([side * 2.4, 0, z], S);
    mesh(new THREE.CylinderGeometry(0.06, 0.09, 6.0, 12), iron, [0, 3.0, 0], pole); mesh(new THREE.BoxGeometry(0.06, 0.06, 1.0), iron, [-side * 0.45, 5.9, 0], pole, { rot: [0, Math.PI / 2, 0] });
    const h = lampHead(pole, 0.6); h.g.position.set(-side * 0.9, 5.6, 0); let pl = null; if (i % 4 === 0) { pl = new THREE.PointLight('#ffe3b0', 0, 16, 1.2); pl.position.set(-side * 0.9, 5.2, 0); pole.add(pl); } lamps.push({ ...h, pl }); }
  const gas = group([-1.4, 0, 3.0], S); mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.4, 12), iron, [0, 1.2, 0], gas); mesh(rbox(0.3, 0.4, 0.3, 0.04), phys('#ffffff', 0.05, 0, { transparent: true, opacity: 0.3 }), [0, 2.6, 0], gas, { cast: false });
  const flame = mesh(new THREE.SphereGeometry(0.06, 16, 12), hot('#ffb347', 2), [0, 2.55, 0], gas, { cast: false, scale: [1, 1.6, 1] }); const gasL = new THREE.PointLight('#ffa040', 0.8, 3, 2); gasL.position.set(0, 2.6, 0); gas.add(gasL);
  // ---------- 3) cities glowing from above: thousands of lights spreading ----------
  const Mp = group(ST.map); mesh(new THREE.PlaneGeometry(40, 40), phys('#06080d', 0.6), [0, 0, 0], Mp, { rot: [-Math.PI / 2, 0, 0], cast: false });
  const cities = []; for (let c = 0; c < 26; c++) cities.push([(R() - 0.5) * 16, (R() - 0.5) * 22, 0.4 + R() * 1.4, R()]);
  const NC = 7000; const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 6, 4), hot('#ffd28a', 2.2), NC); Mp.add(dots); const dseed = [];
  for (let i = 0; i < NC; i++) { const c = cities[i % cities.length]; const a = R() * 6.283, r = Math.pow(R(), 1.6) * c[2]; dseed.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[3] + R() * 0.25, r / c[2]]); }
  const tmp = new THREE.Object3D();
  // ---------- 4) phone in the dark, Redlens, box ----------
  const F = group(ST.phone); mesh(new THREE.CircleGeometry(30, 64), phys('#0b0c10', 0.32), [0, 0, 0], F, { rot: [-Math.PI / 2, 0, 0], cast: false });
  mesh(new THREE.CylinderGeometry(1.1, 1.15, 0.18, 64), phys('#14161c', 0.5, 0.5), [0, 0.09, 0], F);
  const ph = phone({ draw: (g, w, h) => drawFeed(g, w, h) }); ph.position.set(0, 1.35, 0); F.add(ph);
  const box = redlensBox(1.25); box.position.set(-0.08, 0.18, 0.75); F.add(box);

  return { frame(f) {
    const t = f / 30; let card = null, pres = null;
    if (f < B.street) { lightAt(ST.arc, 20, 40); const fl = 1 + Math.sin(f * 1.7) * 0.15 + Math.sin(f * 4.3) * 0.08; big.halo.scale.setScalar(fl); big.arc.scale.setScalar(0.9 + (fl - 1) * 2);
      sparks.forEach((s, i) => { const k = ((t * 1.3 + i / 40) % 1); const a = i * 2.4; s.position.set(Math.cos(a) * k * 0.9, 1.8 - k * k * 1.4 + Math.sin(a) * 0.1, Math.sin(a) * k * 0.9); s.scale.setScalar(1 - k); });
      shotCam(f, 0, B.street - 1, [[0.15, 1.85, 1.2], [0, 1.8, 0]], [[0.5, 2.1, 3.6], [0, 1.75, 0]], [28, 34]); pres = { t: ramp(f, 20, 32) * (1 - ramp(f, B.street - 8, B.street)), pose: 'point' }; }
    else if (f < B.cities) { lightAt(o(ST.street, [0, 4, -8]), 12, 20); const k = ramp(f, B.street, B.street + 40);
      lamps.forEach((L, i) => { const on = clamp((k * (NL + 4) - i) / 3); const fl = on * (0.92 + Math.sin(f * 1.3 + i) * 0.08); if (L.pl) L.pl.intensity = fl * 45; L.arc.material = on > 0.5 ? L.arc.material : L.arc.material; L.arc.scale.setScalar(Math.max(0.001, on)); L.halo.scale.setScalar(Math.max(0.001, on * 1.2)); });
      flame.scale.set(1, 1.6 + Math.sin(f * 0.9) * 0.2, 1);
      if (f < B.harsh) { shotCam(f, B.street, B.harsh - 1, [o(ST.street, [0.2, 1.4, 8]), o(ST.street, [0, 3.5, -20])], [o(ST.street, [0, 2.0, 4]), o(ST.street, [0, 4.0, -20])], 40);
        card = { t: ramp(f, B.street + 6, B.street + 18) * (1 - ramp(f, B.harsh - 8, B.harsh)), big: '1880', small: 'Broadway goes electric', tag: 'NEW YORK', y: 0.7 }; }
      else if (f < B.gas) { shotCam(f, B.harsh, B.gas - 1, [o(ST.street, [0.9, 1.0, 4.8]), o(ST.street, [-1.4, 3.0, -0.4])], [o(ST.street, [0.6, 1.4, 3.6]), o(ST.street, [-1.5, 5.4, -0.4])], [40, 36]);
        card = { t: ramp(f, B.harsh + 10, B.harsh + 22), big: '50 FT', small: 'hung that high because it was so harsh', tag: 'UP HIGH', y: 0.72 }; pres = { t: ramp(f, B.harsh + 14, B.harsh + 26), pose: 'wow' }; }
      else { shotCam(f, B.gas, B.cities - 1, [o(ST.street, [-0.6, 2.4, 4.6]), o(ST.street, [-1.4, 2.5, 3.0])], [o(ST.street, [-0.9, 2.5, 4.2]), o(ST.street, [-1.4, 2.5, 3.0])], 30); flame.scale.multiplyScalar(0.8 + Math.sin(f * 2.1) * 0.25); } }
    else if (f < B.hand) { lightAt(ST.map, 5, 5); const k = ramp(f, B.cities, B.hand - 10);
      for (let i = 0; i < NC; i++) { const [x, z, t0, rr] = dseed[i]; const on = clamp((k * 1.6 - t0 - rr * 0.4) * 4); tmp.position.set(x, 0.03, z); tmp.scale.setScalar(Math.max(0.001, on * (0.7 + (i % 5) * 0.12))); tmp.updateMatrix(); dots.setMatrixAt(i, tmp.matrix); } dots.instanceMatrix.needsUpdate = true;
      shotCam(f, B.cities, B.hand - 1, [o(ST.map, [0, 5, 8]), o(ST.map, [0, 0, 0])], [o(ST.map, [0, 11, 7]), o(ST.map, [0, 0, -1])], 40);
      card = { t: ramp(f, B.cities + 10, B.cities + 22), big: 'A DECADE', small: 'and dozens of cities were glowing', tag: 'SPREADING', y: 0.74 }; }
    else { lightAt(o(ST.phone, [0, 1, 0]), 70, 60); ph.rotation.y = -0.25 + Math.sin(f * 0.02) * 0.05; ph.setGlass(f >= B.give - 10 ? 1 - ease.in(ramp(f, B.red - 26, B.red - 2)) : null);
      box.visible = f >= B.temp; if (box.visible) box.scale.setScalar(Math.max(0.001, Math.min(1.04, ease.back(ramp(f, B.temp, B.temp + 12)))));
      if (f < B.temp) shotCam(f, B.hand, B.temp - 1, [o(ST.phone, [0.6, 1.6, 6.2]), o(ST.phone, [0, 1.35, 0])], [o(ST.phone, [0.3, 1.45, 5.0]), o(ST.phone, [0, 1.35, 0])], 32);
      else shotCam(f, B.temp, B.end - 1, [o(ST.phone, [0.3, 1.3, 6.4]), o(ST.phone, [0.05, 1.0, 0])], [o(ST.phone, [0.28, 1.25, 5.9]), o(ST.phone, [0.05, 1.0, 0])], 32);
      pres = { t: ramp(f, B.hand + 8, B.hand + 20) * (1 - ramp(f, B.give - 8, B.give)), pose: 'wave' }; }
    return { card, presenter: pres };
  } };
}
function drawFeed(g, w, h) { g.fillStyle = '#0f1117'; g.fillRect(0, 0, w, h); const cols = ['#f6ae2d', '#3f88c5', '#e94f37', '#44bba4', '#8e6fd1'];
  for (let i = 0; i < 4; i++) { const y = 120 + i * 300; g.fillStyle = cols[i % 5]; g.beginPath(); g.roundRect(30, y, w - 60, 260, 26); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(80, y + 50, 26, 0, 7); g.fill(); }
  g.fillStyle = '#fff'; g.font = '700 44px "DM Sans"'; g.fillText('For you', 34, 80); }
