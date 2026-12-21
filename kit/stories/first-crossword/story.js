// engine: studio  —  "First Crossword": Dec 21, 1913, New York World "Word-Cross", diamond grid with FUN filled in; a typesetting error
// a few weeks later made it "Cross-Word" (Wikipedia/Arthur Wynne, PBS, NZ Herald, Guinness). Chain: diamond grid -> 1913 newspaper -> metal type swaps -> stacks of papers -> phone grid -> Redlens.
import { THREE, scene, camera, key, phys, glow, mesh, group, rbox, canvasTex, redraw, instanced, rng, phone, redlensBox, lightAt, setCam, shotCam, ease, ramp, lerp, lerp3, clamp } from '../../web/studio.js';

const WORDS = await (await fetch(new URL('./words.json', import.meta.url))).json();
const low = WORDS.map((w) => w.w.toLowerCase().replace(/[^a-z0-9'-]/g, ''));
const at = (w, after = 0, off = -3) => { const i = low.indexOf(w, after); return Math.max(0, Math.round(WORDS[i].s * 30) + off); };
export const B = { paper: at('on'), fun: at('with'), swap: at('a', low.indexOf('in.') + 1 || low.indexOf('in') + 1), became: at('and', low.indexOf('accident,') > 0 ? low.indexOf('accident,') : 0), hooked: at('cross-word', 0, 16), grid: at('now'), give: at('give'), red: at('redlens', 0, 0), temp: at('tempered') };
B.end = Math.round(WORDS[WORDS.length - 1].e * 30) + 45; export const TOTAL = B.end;
const ST = { grid: [0, 0, 0], paper: [40, 0, 0], type: [80, 0, 0], stack: [120, 0, 0], phone: [160, 0, 0] };
const o = (p, d) => [p[0] + d[0], p[1] + d[1], p[2] + d[2]];

// the 1913 diamond grid layout (our own simplified diamond with a hollow centre; FUN across the top)
const DIAMOND = []; for (let r = -4; r <= 4; r++) { const w = 4 - Math.abs(r); for (let c = -w; c <= w; c++) { if (Math.abs(r) <= 1 && Math.abs(c) <= 1 - Math.abs(r) + 0) continue; DIAMOND.push([c, r]); } }
function letterTex(ch, bg = '#f4efe2', fg = '#1a1a1a') { return canvasTex(128, 128, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a2a2a'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); if (ch) { g.fillStyle = fg; g.font = '86px "Archivo Black"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, w / 2, h / 2 + 6); } }); }
function newsTex() { return canvasTex(1024, 1400, (g, w, h) => {
  g.fillStyle = '#efe6cf'; g.fillRect(0, 0, w, h); const R = (() => { let s = 3; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(120,100,70,${R() * 0.08})`; g.fillRect(R() * w, R() * h, 2, 2); }
  g.fillStyle = '#1c1a16'; g.font = '84px "Archivo Black"'; g.textAlign = 'center'; g.fillText('FUN', w / 2, 120); g.font = '600 28px "DM Sans"'; g.fillText('SUNDAY  •  DECEMBER 21, 1913', w / 2, 170); g.fillRect(60, 190, w - 120, 4);
  g.font = '700 40px "DM Sans"'; g.fillText("WORD-CROSS PUZZLE", w / 2, 250);
  const cx = w / 2, cy = 640, s = 56; for (const [c, r] of DIAMOND) { g.fillStyle = '#fbf7ec'; g.fillRect(cx + c * s - s / 2, cy + r * s - s / 2, s, s); g.strokeStyle = '#1c1a16'; g.lineWidth = 3; g.strokeRect(cx + c * s - s / 2, cy + r * s - s / 2, s, s); }
  g.font = '40px "Archivo Black"'; g.fillStyle = '#1c1a16'; g.textBaseline = 'middle'; ['F', 'U', 'N'].forEach((ch, i) => g.fillText(ch, cx + (i - 1) * s, cy - 3 * s + 3));
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = '24px "DM Sans"'; for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(28,26,22,.55)'; g.fillRect(70 + (i % 2) * 460, 960 + Math.floor(i / 2) * 44, 300 + R() * 120, 12); } }); }

export function build() {
  const R = rng(41);
  // ---------- 1) glossy diamond grid of tiles (macro), FUN filled in ----------
  const G = group(ST.grid); mesh(new THREE.CircleGeometry(20, 64), phys('#0b0c10', 0.3), [0, 0, 0], G, { rot: [-Math.PI / 2, 0, 0], cast: false });
  const blank = phys('#e9e2d0', 0.35, 0, { clearcoat: 0.8 }); const tgeo = new THREE.BoxGeometry(0.46, 0.12, 0.46); const tiles = [];
  DIAMOND.forEach(([c, r], i) => { const funIdx = r === -3 && Math.abs(c) <= 1 ? c + 1 : -1;
    const mat = funIdx >= 0 ? phys('#ffffff', 0.35, 0, { clearcoat: 0.8, map: letterTex('FUN'[funIdx], '#f4efe2', '#c8202e') }) : blank;
    const m = mesh(tgeo, funIdx >= 0 ? [blank, blank, mat, blank, blank, blank] : blank, [c * 0.5, 0.06, r * 0.5], G); tiles.push({ m, d: Math.hypot(c, r) }); });
  // ---------- 2) the 1913 newspaper on a desk with a pencil ----------
  const P = group(ST.paper); mesh(new THREE.PlaneGeometry(30, 30), phys('#2b1a0e', 0.5, 0, { clearcoat: 0.4 }), [0, 0, 0], P, { rot: [-Math.PI / 2, 0, 0], cast: false });
  const paper = mesh(new THREE.PlaneGeometry(2.6, 3.55, 1, 1), phys('#b9b4a8', 0.85, 0, { map: newsTex() }), [0, 0.01, 0], P, { rot: [-Math.PI / 2, 0, 0.08] });
  const pencil = group([0.9, 0.05, 0.2], P); mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.4, 6), phys('#f2b632', 0.4, 0, { clearcoat: 0.6 }), [0, 0, 0], pencil, { rot: [0, 0, Math.PI / 2] });
  mesh(new THREE.ConeGeometry(0.035, 0.12, 6), phys('#e2c39a', 0.6), [-0.76, 0, 0], pencil, { rot: [0, 0, Math.PI / 2] }); mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.12, 12), phys('#c9ccd2', 0.25, 1), [0.73, 0, 0], pencil, { rot: [0, 0, Math.PI / 2] });
  // ---------- 3) metal type blocks: WORD-CROSS swaps to CROSS-WORD ----------
  const T = group(ST.type); mesh(new THREE.PlaneGeometry(30, 30), phys('#16120e', 0.45, 0.3), [0, 0, 0], T, { rot: [-Math.PI / 2, 0, 0], cast: false });
  const lead = phys('#8d9096', 0.28, 1); const typeLetters = 'WORD-CROSS'.split(''); const blocks = [];
  typeLetters.forEach((ch, i) => { const g = group([0, 0, 0], T); mesh(new THREE.BoxGeometry(0.42, 0.9, 0.42), lead, [0, 0.45, 0], g);
    const face = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#6f737a'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8eaee'; x.font = '100px "Archivo Black"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.translate(w / 2, h / 2); x.scale(-1, 1); x.fillText(ch, 0, 8); x.restore(); });
    mesh(new THREE.PlaneGeometry(0.4, 0.4), phys('#ffffff', 0.3, 0.8, { map: face }), [0, 0.905, 0], g, { rot: [-Math.PI / 2, 0, 0], cast: false });
    const print = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#efe6cf'; x.fillRect(0, 0, w, h); x.fillStyle = '#1c1a16'; x.font = '100px "Archivo Black"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, w / 2, h / 2 + 8); });
    blocks.push({ g, ch, i }); });
  instanced(new THREE.BoxGeometry(0.42, 0.9, 0.42), lead, 600, (d, i) => { d.position.set((i % 30 - 15) * 0.46, 0.45 - 0.02 * R(), -1.2 - Math.floor(i / 30) * 0.46); d.scale.y = 0.9 + R() * 0.1; }, T);
  // printed word above the type tray
  const wordT = canvasTex(1024, 200, (g, w, h) => {}); const wordPlane = mesh(new THREE.PlaneGeometry(2.7, 0.53), phys('#c9c4b8', 0.85, 0, { map: wordT }), [0, 2.05, -1.6], T, { cast: false });
  // ---------- 4) thousands of newspapers stacking up ----------
  const K = group(ST.stack); mesh(new THREE.PlaneGeometry(40, 40), phys('#0c0d11', 0.4), [0, 0, 0], K, { rot: [-Math.PI / 2, 0, 0], cast: false });
  const paperM = phys('#a8a397', 0.85, 0, { map: newsTex() }); const NP = 900; const papers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.012, 1.2), paperM, NP); papers.castShadow = papers.receiveShadow = true; K.add(papers);
  const pseed = []; for (let i = 0; i < NP; i++) { const s = i % 9; pseed.push([(s % 3 - 1) * 1.3 + (R() - 0.5) * 0.06, (Math.floor(s / 3) - 1) * 1.6 + (R() - 0.5) * 0.06, Math.floor(i / 9) * 0.014, (R() - 0.5) * 0.12, i / NP]); }
  const tmp = new THREE.Object3D();
  // ---------- 5) phone with a grid of app icons, Redlens, box ----------
  const F = group(ST.phone); mesh(new THREE.CircleGeometry(30, 64), phys('#0b0c10', 0.32), [0, 0, 0], F, { rot: [-Math.PI / 2, 0, 0], cast: false });
  mesh(new THREE.CylinderGeometry(1.1, 1.15, 0.18, 64), phys('#14161c', 0.5, 0.5), [0, 0.09, 0], F);
  const ph = phone({ draw: (g, w, h) => drawIcons(g, w, h) }); ph.position.set(0, 1.35, 0); F.add(ph);
  const box = redlensBox(1.25); box.position.set(-0.08, 0.18, 0.75); F.add(box);
  let lastWord = '';

  return { frame(f) {
    const t = f / 30; let card = null, pres = null;
    if (f < B.paper) { lightAt(ST.grid, 40, 40); const k = ramp(f, 0, B.paper - 1);
      tiles.forEach(({ m, d }) => { const p = ease.back(clamp(k * 3 - d * 0.18)); m.position.y = 0.06 + (1 - Math.min(1, p)) * 0.6; m.scale.setScalar(Math.max(0.001, Math.min(1, p))); });
      shotCam(f, 0, B.paper - 1, [[0.3, 2.2, 0.2], [0, 0, -1.4]], [[0.8, 7.0, 4.6], [0, 0, -0.2]], [36, 40]); pres = { t: ramp(f, 20, 32) * (1 - ramp(f, B.paper - 8, B.paper)), pose: 'point' }; }
    else if (f < B.swap) { lightAt(o(ST.paper, [0, 0, 0]), 26, 20); key.color.set('#ffe6c4'); const k = ramp(f, B.paper, B.swap - 1);
      pencil.position.set(0.6 + Math.sin(t * 3) * 0.15, 0.05, -0.9 + Math.cos(t * 2) * 0.05); pencil.rotation.y = 0.6;
      shotCam(f, B.paper, B.swap - 1, [o(ST.paper, [0.4, 3.6, 2.6]), o(ST.paper, [0, 0, -0.2])], [o(ST.paper, [0.1, 2.0, 0.6]), o(ST.paper, [0, 0, -0.75])], 36);
      card = { t: ramp(f, B.paper + 6, B.paper + 18) * (1 - ramp(f, B.fun - 6, B.fun + 2)), big: '1913', small: 'a newspaper tries a new puzzle', tag: 'DEC 21', y: 0.78 }; if (f >= B.fun) pres = { t: ramp(f, B.fun + 4, B.fun + 16), pose: 'wow' }; }
    else if (f < B.hooked) { key.color.set('#fff1e0'); lightAt(o(ST.type, [0, 0.8, 0]), 80, 60); const k = ease.io(ramp(f, B.became - 10, B.became + 20));
      // WORD-CROSS: W O R D - C R O S S (indices 0..9). Swap halves: CROSS moves left, WORD moves right.
      blocks.forEach(({ g, i }) => { const start = (i - 4.5) * 0.46; let end; if (i <= 3) end = (i + 6 - 4.5) * 0.46; else if (i === 4) end = (5 - 4.5) * 0.46 - 0.0; else end = (i - 5 - 4.5) * 0.46;
        const lift = Math.sin(k * Math.PI) * (i <= 3 ? 0.6 : i >= 5 ? -0.0 : 0) ; g.position.set(lerp(start, end, k), (i <= 3 ? lift : 0), (i <= 3 ? Math.sin(k * Math.PI) * 0.7 : 0) + 0.3); });
      const word = k < 0.5 ? 'WORD-CROSS' : 'CROSS-WORD'; if (word !== lastWord) { lastWord = word; redraw(wordT, (g, w, h) => { g.fillStyle = '#efe6cf'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c1a16'; g.font = '130px "Archivo Black"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(word, w / 2, h / 2 + 10); }); }
      shotCam(f, B.swap, B.hooked - 1, [o(ST.type, [-0.6, 5.0, 7.4]), o(ST.type, [0, 1.0, -0.4])], [o(ST.type, [0.5, 4.6, 6.8]), o(ST.type, [0, 1.1, -0.4])], 40);
      card = { t: ramp(f, B.became + 6, B.became + 18), big: 'TYPO', small: 'Word-Cross becomes Cross-Word', tag: 'BY ACCIDENT', y: 0.76 }; }
    else if (f < B.grid) { lightAt(o(ST.stack, [0, 0.5, 0]), 24, 40); const k = ramp(f, B.hooked, B.grid - 4);
      for (let i = 0; i < NP; i++) { const [x, z, y, ry, p] = pseed[i]; const on = clamp((k * 1.15 - p) * 6); tmp.position.set(x, y + (1 - on) * 3 + 0.006, z); tmp.rotation.set(0, ry + (1 - on) * 1.5, 0); tmp.scale.setScalar(on > 0 ? 1 : 0.001); tmp.updateMatrix(); papers.setMatrixAt(i, tmp.matrix); } papers.instanceMatrix.needsUpdate = true;
      shotCam(f, B.hooked, B.grid - 1, [o(ST.stack, [3.0, 2.0, 4.6]), o(ST.stack, [0, 0.6, 0])], [o(ST.stack, [2.2, 2.6, 3.6]), o(ST.stack, [0, 0.9, 0])], 38);
      card = { t: ramp(f, B.hooked + 6, B.hooked + 18), big: 'HOOKED', small: 'a new puzzle every week', tag: 'READERS', y: 0.78 }; }
    else { lightAt(o(ST.phone, [0, 1, 0]), 70, 60); ph.rotation.y = -0.25 + Math.sin(f * 0.02) * 0.05; ph.setGlass(f >= B.give - 10 ? 1 - ease.in(ramp(f, B.red - 26, B.red - 2)) : null);
      box.visible = f >= B.temp; if (box.visible) box.scale.setScalar(Math.max(0.001, Math.min(1.04, ease.back(ramp(f, B.temp, B.temp + 12)))));
      if (f < B.temp) shotCam(f, B.grid, B.temp - 1, [o(ST.phone, [0.6, 1.6, 6.2]), o(ST.phone, [0, 1.35, 0])], [o(ST.phone, [0.3, 1.45, 5.0]), o(ST.phone, [0, 1.35, 0])], 32);
      else shotCam(f, B.temp, B.end - 1, [o(ST.phone, [-0.08, 1.3, 6.2]), o(ST.phone, [-0.08, 1.0, 0])], [o(ST.phone, [-0.08, 1.25, 5.9]), o(ST.phone, [-0.08, 1.0, 0])], 33);
      pres = { t: ramp(f, B.grid + 8, B.grid + 20) * (1 - ramp(f, B.give - 8, B.give)), pose: 'wave' }; }
    return { card, presenter: pres };
  } };
}
function drawIcons(g, w, h) { g.fillStyle = '#121521'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '700 90px "DM Sans"'; g.textAlign = 'center'; g.fillText('9:41', w / 2, 150);
  const cols = ['#f6ae2d', '#3f88c5', '#e94f37', '#44bba4', '#8e6fd1', '#ef8fa0', '#6aa84f', '#f08a4b']; for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) { g.fillStyle = cols[(r * 4 + c * 3) % 8]; g.beginPath(); g.roundRect(48 + c * 132, 240 + r * 150, 104, 104, 26); g.fill(); } }
