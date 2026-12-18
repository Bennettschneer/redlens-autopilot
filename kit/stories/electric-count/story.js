// "The Electric Count" (Dec 18, 1898: first land speed record, an electric car, 1 km in 57 s = 39 mph). Sunny French countryside.
import { THREE, scene, camera, toon, flat, mesh, box, cyl, sphere, capsule, group, sign, signTex, redraw, canvasTex, person, phone, redlensBox, tree, cloud, ground,
  sunAt, setCam, shotCam, ease, ramp, lerp, lerp3, clamp, blinkAt } from '../../web/engine.js';

export const B = { count: 113, run: 226, rec: 288, rival: 393, feed: 555, glass: 636, red: 721, temp: 748, end: 852 };
export const TOTAL = B.end;

export function build() {
  sunAt([0, 0, 0], 35, 40);
  ground('#9cc46a');
  // dirt road along x
  mesh(new THREE.PlaneGeometry(200, 3.2), toon('#d9bd8c'), [0, 0.005, 0], scene, { ink: false, cast: false, rot: [-Math.PI / 2, 0, 0] });
  for (let x = -60; x < 60; x += 3) mesh(new THREE.PlaneGeometry(1.2, 0.08), toon('#c7a774'), [x, 0.008, 0.9], scene, { ink: false, cast: false, rot: [-Math.PI / 2, 0, 0] });
  // poplars + fields
  for (let x = -50; x <= 50; x += 4.5) { if (!(x > -17 && x < -9) && !(x > 9 && x < 21) && !(x > -27 && x < -20)) tree([x, 0, -3.6], scene, 1.1, 'poplar'); tree([x + 2, 0, 7.5], scene, 1.0, 'poplar'); }
  for (let i = 0; i < 8; i++) { const c = ['#e9cf6a', '#b9d46a', '#d8b35a'][i % 3]; mesh(new THREE.PlaneGeometry(18, 14), toon(c), [-56 + i * 16, 0.003, -14], scene, { ink: false, cast: false, rot: [-Math.PI / 2, 0, 0] }); }
  for (const [x, y, z, s] of [[-20, 22, -70, 4], [10, 26, -80, 5], [35, 20, -65, 3.5], [-45, 24, -75, 4]]) cloud([x, y, z], s);
  // distant iron tower (public-domain 1889 landmark, simplified) to say "near Paris"
  const T = group([22, 0, -55]); const iron = toon('#8a6a4a');
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const leg = box(0.9, 9.4, 0.9, iron, [sx * 3.0, 4.3, sz * 3.0], T, { rot: [sz * -0.3, 0, sx * 0.3] }); }
  box(6, 0.5, 6, iron, [0, 8.5, 0], T); box(2.6, 9, 2.6, iron, [0, 13.2, 0], T, { r: 0.4 }); box(3.2, 0.4, 3.2, iron, [0, 17.5, 0], T); cyl(0.4, 0.9, 8, iron, [0, 21.6, 0], T, { seg: 4 }); cyl(0.05, 0.12, 3, iron, [0, 27, 0], T, { seg: 6 });
  // start + finish banners
  const banner = (x, txt) => { const g = group([x, 0, 0]); for (const z of [-1.9, 1.9]) cyl(0.07, 0.07, 3.2, toon('#6b4a32'), [0, 1.6, z], g, { seg: 10 });
    const t = signTex(txt, { w: 1024, h: 200, bg: '#fbf4e4', fg: '#b8322f', border: '#b8322f', size: 0.6 }); box(3.9, 0.62, 0.06, toon('#b8322f'), [0, 3.0, 0], g); mesh(new THREE.PlaneGeometry(3.8, 0.55), toon('#fff', { map: t }), [0, 3.0, 0.035], g, { ink: false, cast: false });
    mesh(new THREE.PlaneGeometry(3.8, 0.55), toon('#fff', { map: t }), [0, 3.0, -0.035], g, { ink: false, cast: false, rot: [0, Math.PI, 0] }); return g; };
  banner(-12, 'START'); banner(12, '1 KM');
  // timing stand at the finish with a giant stopwatch
  const stand = group([13.6, 0, -2.4], scene, -0.25); box(1.8, 0.85, 0.8, toon('#a8743f'), [0, 0.43, 0], stand);
  const swT = canvasTex(512, 512, (g) => drawWatch(g, 0)); const sw = group([0, 1.75, 0.0], stand);
  cyl(0.62, 0.62, 0.16, toon('#d8b04a'), [0, 0, 0], sw, { rot: [Math.PI / 2, 0, 0] }); mesh(new THREE.CircleGeometry(0.56, 40), flat('#ffffff', { map: swT }), [0, 0, 0.085], sw, { ink: false, cast: false });
  cyl(0.1, 0.1, 0.2, toon('#d8b04a'), [0, 0.72, 0], sw); cyl(0.04, 0.04, 0.85, toon('#6b4a32'), [0, -0.5, -0.1], sw, { seg: 8 });
  // record board + two podiums + trophy
  const boardT = signTex('39 MPH', { w: 1024, h: 512, bg: '#fbf4e4', fg: '#b8322f', size: 0.62 });
  const board = group([16, 0, -2.6], scene, -0.35); for (const x of [-1.05, 1.05]) cyl(0.07, 0.07, 2.4, toon('#6b4a32'), [x, 1.2, 0], board, { seg: 10 });
  box(2.3, 1.2, 0.08, toon('#6b4a32'), [0, 2.0, 0], board); const boardFace = mesh(new THREE.PlaneGeometry(2.15, 1.05), toon('#fff', { map: boardT }), [0, 2.0, 0.045], board, { ink: false, cast: false });
  const pods = [group([17.2, 0, 1.6]), group([19.6, 0, 1.6])]; pods.forEach((p, i) => box(1.1, i ? 0.55 : 0.55, 1.0, toon(i ? '#3f88c5' : '#44bba4'), [0, 0.28, 0], p));
  const trophy = group([17.2, 0.56, 1.6]); const gold = toon('#f0c23a'); cyl(0.16, 0.22, 0.12, gold, [0, 0.06, 0], trophy); cyl(0.05, 0.05, 0.25, gold, [0, 0.25, 0], trophy, { seg: 10 });
  mesh(new THREE.SphereGeometry(0.26, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), gold, [0, 0.62, 0], trophy, { rot: [Math.PI, 0, 0] }); for (const sd of [-1, 1]) mesh(new THREE.TorusGeometry(0.1, 0.025, 8, 16), gold, [sd * 0.28, 0.52, 0], trophy, { rot: [0, Math.PI / 2, 0] });
  // spectators near the finish
  const crowd = []; [[9.6, -2.2, '#e94f37', 'top'], [10.5, -2.6, '#3f88c5', 'cap'], [11.4, -2.3, '#f6ae2d', null], [8.7, -2.7, '#8e6fd1', null], [12.3, -2.6, '#44bba4', 'top']].forEach(([x, z, c, hat], i) => {
    const p = person({ shirt: c, skin: ['#f5c9a3', '#e0a57a', '#f2d0b4', '#b87a50', '#f5c9a3'][i], hat, seed: i * 3, hair: ['#3a2a22', '#6b4a32', '#2a2024', '#c98a3a', '#3a2a22'][i], moustache: i === 0 ? '#3a2a22' : null }); p.position.set(x, 0, z); p.rotation.y = -0.15 + (i % 2) * 0.3; scene.add(p); crowd.push(p); });

  // the electric car (our own simple 1898-style electric carriage) with the count
  const car = makeCar('#2f5d46', '#d8b04a'); scene.add(car);
  const count = person({ shirt: '#2f3a5a', coat: '#1f2a44', hat: 'top', moustache: '#3a2a22', seed: 7 }); count.scale.setScalar(0.92); count.position.set(-0.15, 0.62, 0); count.rotation.y = Math.PI / 2; car.add(count);
  const sparks = []; const sparkM = new THREE.MeshBasicMaterial({ color: '#7fd0ff', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  for (let i = 0; i < 10; i++) { const s = mesh(new THREE.PlaneGeometry(0.06, 0.32), sparkM, [0, 0, 0], car, { ink: false, cast: false }); sparks.push(s); }
  // the rival's torpedo car
  const rival = makeTorpedo(); scene.add(rival); const rivalDriver = person({ shirt: '#e94f37', hat: 'goggles', moustache: '#7a4a2e', seed: 9, skin: '#f2d0b4' }); rivalDriver.scale.setScalar(0.85); rivalDriver.position.set(0.1, 0.42, 0); rivalDriver.rotation.y = Math.PI / 2; rival.add(rivalDriver);
  // giant phone billboard by the road + Redlens box
  const scrollFeed = (g, w, h, off, blur) => drawFeed(g, w, h, off, blur);
  const ph = phone({ w: 1.5, h: 3.15, draw: (g, w, h) => drawFeed(g, w, h, 0, 0) }); ph.position.set(-24, 0.3, -0.6); ph.rotation.y = 0.12; scene.add(ph);
  box(1.0, 0.3, 0.6, toon('#6b4a32'), [-24, 0.15, -0.65], scene);
  const rbox = redlensBox(1.15); rbox.position.set(-23.35, 0, 0.45); rbox.rotation.y = -0.05; scene.add(rbox);
  const lines = []; const lineM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, depthWrite: false });
  for (let i = 0; i < 14; i++) { const l = mesh(new THREE.PlaneGeometry(2.2, 0.03), lineM, [0, 0, 0], scene, { ink: false, cast: false }); lines.push(l); }

  let lastRec = null, lastWatch = -1, lastFeed = '';
  return { frame(f) {
    const t = f / 30;
    // ---- car motion ----
    let cx = -16, moving = false;
    if (f < B.count) { cx = lerp(-9, 5, ease.io(ramp(f, 0, B.count - 1))); moving = true; }           // hook: zooms past
    else if (f < B.run) { cx = -13.5; }                                                                    // the count at the start line
    else if (f < B.rec) { cx = lerp(-13.5, 14, ease.in(ramp(f, B.run, B.rec - 4)) * 0.4 + ramp(f, B.run, B.rec - 4) * 0.6); moving = true; } // the timed kilometre
    else if (f < B.rival) { cx = lerp(14, 18.5, ease.out(ramp(f, B.rec, B.rec + 30))); moving = f < B.rec + 30; }
    else { cx = 30; }
    car.position.set(cx, 0, f < B.rival ? -0.35 : -0.35); car.visible = f < B.feed;
    car.userData.wheels.forEach((w) => (w.rotation.z = -cx / 0.55));
    count.pose({ t, sit: true, R: 'wheel', L: 'wheel', expr: f > B.rec - 10 && f < B.rival ? 'grin' : f < B.count ? 'grin' : 'smile', look: f >= B.count && f < B.run ? -0.8 : 0, blink: blinkAt(f, 2) });
    sparks.forEach((s, i) => { s.visible = moving; const k = (f * 0.37 + i * 0.61) % 1; s.position.set(-0.95 - k * 0.6, 0.55 + Math.sin(i * 7 + f) * 0.18, Math.cos(i * 3 + f * 0.5) * 0.25); s.rotation.set(0, Math.PI / 2, (i * 1.3 + f * 0.4) % 3); s.scale.setScalar(1 - k * 0.7); });
    // ---- rival car ----
    let rx = 40; if (f >= B.rival && f < B.feed) { const k = ramp(f, B.rival + 30, B.rival + 80); rx = lerp(-12, 23, ease.out(k)); }
    rival.position.set(rx, 0, 0.95); rival.visible = f >= B.rival && f < B.feed; rival.userData.wheels.forEach((w) => (w.rotation.z = -rx / 0.4));
    rivalDriver.pose({ t, sit: true, R: 'wheel', L: f > B.rival + 85 ? 'cheer' : 'wheel', expr: 'grin', blink: blinkAt(f, 5) });
    // ---- stopwatch ----
    const secs = f < B.run ? 0 : Math.min(57, (f - B.run) / (B.rec - 4 - B.run) * 57); const sk = Math.round(secs * 10);
    if (sk !== lastWatch) { lastWatch = sk; redraw(swT, (g) => drawWatch(g, secs)); }
    // ---- record board + trophy ping-pong ----
    const swaps = ['39 MPH', '41 MPH', '43 MPH', '49 MPH', '57 MPH', '65 MPH']; let si = 0; if (f >= B.rival + 70) si = Math.min(5, 1 + Math.floor((f - B.rival - 70) / 15));
    const rec = f < B.rec + 8 ? '? MPH' : swaps[si]; if (rec !== lastRec) { lastRec = rec; redraw(boardT, (g, w, h) => { const t2 = signTex(rec, { w, h, bg: '#fbf4e4', fg: '#b8322f', size: 0.62 }); g.drawImage(t2.userData.c, 0, 0); }); }
    const side = f < B.rival + 70 ? 0 : (si % 2 === 1 ? 1 : 0); const hop = f >= B.rival + 70 ? Math.sin(ramp((f - B.rival - 70) % 15, 0, 15) * Math.PI) * 0.6 : 0;
    const tx = side ? 19.6 : 17.2; trophy.position.set(lerp(trophy.position.x, tx, 0.35), 0.56 + hop, 1.6);
    // ---- crowd ----
    crowd.forEach((p, i) => { const cheer = f > B.rec - 6; p.pose({ t: t + i, L: cheer && i % 2 ? 'cheer' : 'hang', R: cheer ? 'cheer' : (i === 1 ? 'point' : 'hang'), expr: cheer ? (i % 2 ? 'shock' : 'grin') : 'smile', jump: cheer ? Math.abs(Math.sin(t * 7 + i)) * 0.12 : 0, blink: blinkAt(f, i) }); });
    // ---- feed phone ----
    const fk = f >= B.feed ? (f - B.feed) : 0; const spd = f >= B.feed && f < B.red ? 1 : 0.1; const off = Math.round(fk * 38 * spd + (f >= B.red ? (B.red - B.feed) * 38 : 0));
    const key = off + ':' + spd; if (f >= B.feed && key !== lastFeed) { lastFeed = key; redraw(ph.userData.scr, (g, w, h) => drawFeed(g, w, h, off, f < B.red ? 1 : 0)); }
    ph.setGlass(f >= B.glass ? 1 - ease.in(ramp(f, B.red - 24, B.red - 2)) : null);
    rbox.visible = f >= B.temp; if (rbox.visible) rbox.scale.setScalar(Math.max(0.001, Math.min(1.03, ease.back(ramp(f, B.temp, B.temp + 12)))));
    lines.forEach((l, i) => { l.visible = f >= B.feed && f < B.red; const k = ((f * 0.06 + i * 0.37) % 1); l.position.set(-24 + (i % 2 ? 1.25 : -1.25) + (i % 3) * 0.12, 0.6 + (i * 0.23) % 3 + 0.3, -0.3 + k * 1.4); l.rotation.set(0, Math.PI / 2, 0); });

    // ---- cameras ----
    if (f < B.count) { // hook: low by the road, car zooms past toward camera
      const k = ramp(f, 0, B.count - 1); setCam([lerp(-4.5, 3.5, ease.io(k)), 0.85, 3.6], [lerp(-7.5, 4.5, ease.io(k)), 0.95, -0.4], 42, 0.01, f);
    } else if (f < B.run) { shotCam(f, B.count, B.run - 1, [[-11.6, 1.6, 3.4], [-13.4, 1.25, -0.4]], [[-12.2, 1.5, 2.7], [-13.5, 1.25, -0.4]], 40); }
    else if (f < B.rec) { // tracking alongside the car, then the finish + stopwatch
      const k = ramp(f, B.run, B.rec - 1); if (k < 0.72) setCam([cx + 2.5, 1.4, 5.2], [cx + 0.8, 0.9, -0.3], 44, 0.012, f); else shotCam(f, B.run + 0.72 * (B.rec - B.run), B.rec - 1, [[13.4, 1.8, 2.6], [12.6, 1.4, -2.3]], [[13.5, 1.8, 1.8], [12.9, 1.5, -2.3]], 42);
    } else if (f < B.rival) { shotCam(f, B.rec, B.rival - 1, [[16.2, 2.0, 5.6], [16.4, 1.5, -1.4]], [[16.0, 1.9, 4.8], [16.2, 1.6, -1.6]], 42); }
    else if (f < B.feed) { const k = ramp(f, B.rival, B.feed - 1); if (k < 0.45) setCam([rx - 1.8, 1.3, 4.6], [rx + 0.5, 0.8, 0.6], 44, 0.012, f); else shotCam(f, B.rival + 0.45 * (B.feed - B.rival), B.feed - 1, [[18.2, 1.6, 5.6], [17.8, 1.15, -0.4]], [[18.2, 1.55, 5.0], [17.9, 1.2, -0.4]], 44); }
    else if (f < B.glass) { shotCam(f, B.feed, B.glass - 1, [[-22.6, 2.1, 4.6], [-24, 1.95, -0.6]], [[-23.2, 2.0, 3.8], [-24, 1.95, -0.6]], 40); }
    else if (f < B.temp) { shotCam(f, B.glass, B.temp - 1, [[-23.2, 2.0, 3.9], [-24, 1.95, -0.6]], [[-23.4, 1.95, 3.6], [-24, 1.95, -0.6]], 40); }
    else { shotCam(f, B.temp, B.end - 1, [[-23.0, 1.55, 5.1], [-23.45, 1.3, -0.1]], [[-23.05, 1.5, 4.7], [-23.45, 1.3, -0.1]], 40); }
  } };
}

function makeCar(body, trim) {
  const g = new THREE.Group(); const bm = toon(body), tm = toon(trim), blk = toon('#2a2024'), seat = toon('#7a2e2a');
  box(2.0, 0.42, 1.05, bm, [0, 0.62, 0], g, { r: 0.08 });               // chassis body
  box(0.7, 0.5, 1.0, bm, [-0.55, 1.0, 0], g, { r: 0.1 });               // rear seat box
  box(0.55, 0.12, 0.9, seat, [-0.2, 0.9, 0], g, { r: 0.05 });           // cushion
  box(0.55, 0.38, 0.95, toon('#c9a26a'), [0.65, 0.98, 0], g, { r: 0.05 }); // battery crate (front)
  const bolt = sign('⚡', 0.3, 0.3, [0.93, 1.0, 0], g, { bg: '#f6ae2d', fg: '#2a2024', border: null, ry: Math.PI / 2, size: 0.8 });
  cyl(0.02, 0.02, 0.55, blk, [0.25, 1.1, 0.2], g, { seg: 8, rot: [0, 0, -0.5] }); // tiller
  box(2.06, 0.05, 1.1, tm, [0, 0.42, 0], g, { r: 0.02, ink: 0.6 });
  const wheels = []; for (const [x, r] of [[-0.7, 0.55], [0.75, 0.42]]) for (const z of [-0.6, 0.6]) { const w = group([x, r, z], g); mesh(new THREE.TorusGeometry(r - 0.04, 0.05, 8, 28), blk, [0, 0, 0], w); for (let k = 0; k < 6; k++) box(0.03, (r - 0.06) * 2, 0.03, tm, [0, 0, 0], w, { rot: [0, 0, k * Math.PI / 6], ink: false, r: 0.005 }); cyl(0.07, 0.07, 0.1, tm, [0, 0, 0], w, { rot: [Math.PI / 2, 0, 0] }); wheels.push(w); }
  g.userData.wheels = wheels; return g;
}
function makeTorpedo() {
  const g = new THREE.Group(); const m = toon('#b9c2cc'), blk = toon('#2a2024');
  mesh(new THREE.CapsuleGeometry(0.42, 1.8, 8, 20), m, [0, 0.62, 0], g, { rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.9] });
  const wheels = []; for (const x of [-0.75, 0.75]) for (const z of [-0.45, 0.45]) { const w = group([x, 0.4, z], g); mesh(new THREE.TorusGeometry(0.34, 0.06, 8, 24), blk, [0, 0, 0], w); for (let k = 0; k < 6; k++) box(0.03, 0.62, 0.03, toon('#e94f37'), [0, 0, 0], w, { rot: [0, 0, k * Math.PI / 6], ink: false, r: 0.005 }); wheels.push(w); }
  g.userData.wheels = wheels; return g;
}
function drawWatch(g, s) {
  const w = 512; g.fillStyle = '#fffdf6'; g.beginPath(); g.arc(256, 256, 256, 0, 7); g.fill();
  g.strokeStyle = '#2a2024'; for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; g.lineWidth = i % 5 ? 4 : 10; const r0 = i % 5 ? 215 : 195; g.beginPath(); g.moveTo(256 + Math.sin(a) * r0, 256 - Math.cos(a) * r0); g.lineTo(256 + Math.sin(a) * 240, 256 - Math.cos(a) * 240); g.stroke(); }
  g.fillStyle = '#2a2024'; g.font = '70px "Archivo Black"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.toFixed(0) + 's', 256, 350);
  const a = s / 60 * Math.PI * 2; g.strokeStyle = '#b8322f'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + Math.sin(a) * 200, 256 - Math.cos(a) * 200); g.stroke(); g.fillStyle = '#b8322f'; g.beginPath(); g.arc(256, 256, 18, 0, 7); g.fill();
}
const FEED = [['#f6ae2d', 'dog in a hat'], ['#3f88c5', 'surf clip'], ['#e94f37', 'recipe hack'], ['#44bba4', 'gym fail'], ['#8e6fd1', 'car meet'], ['#ef8fa0', 'cat vs box'], ['#6aa84f', 'hike pov'], ['#f08a4b', 'skate trick']];
function drawFeed(g, w, h, off, blur) {
  g.fillStyle = '#101216'; g.fillRect(0, 0, w, h);
  const card = 520; const draw = (o, a) => { g.globalAlpha = a; for (let k = -1; k < 4; k++) { const n = Math.floor(o / card) + k; const y = n * card - o + 90; const [c, label] = FEED[((n % FEED.length) + FEED.length) % FEED.length];
      g.fillStyle = c; g.beginPath(); g.roundRect(24, y, w - 48, card - 40, 28); g.fill(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(70, y + 50, 26, 0, 7); g.fill();
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.moveTo(w / 2 - 40, y + 190); g.lineTo(w / 2 + 50, y + 240); g.lineTo(w / 2 - 40, y + 290); g.fill();
      g.fillStyle = '#fff'; g.font = '700 38px "DM Sans"'; g.fillText(label, 110, y + 62); } };
  if (blur) for (let i = 0; i < 6; i++) draw(off - i * 14, i ? 0.18 : 0.6); else draw(off, 1);
  g.globalAlpha = 1; g.fillStyle = '#101216'; g.fillRect(0, 0, w, 80); g.fillStyle = '#fff'; g.font = '700 40px "DM Sans"'; g.textAlign = 'left'; g.fillText('For you', 30, 55);
}
