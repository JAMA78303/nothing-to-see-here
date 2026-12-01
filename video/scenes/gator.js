// "A man threw a live alligator through a drive-thru window" (Loxahatchee, Florida, 2015), in the 2D-characters-in-a-3D-world style.
// Sets along x: the DRIVE-THRU at 0 (a generic burger place, no real logo), the ROADSIDE + swamp at 30, the KITCHEN at 60,
// the COURT at 90 and a neon FLORIDA street at 120. The alligator is our own drawing.
import { THREE, scene, camera, sun, hemi, V, ease, lerp, start } from "./kit.js";
import { Pen } from "./vendor/toon.js";
import { cardShade } from "./vendor/cardshade.js";
import { setupStyle, setLight, aimSun, ctex, lam, lit, add, box, makeCard, makeMax, faceCamera, look, untone, CREAM, NOINK, CARD_W, CARD_H } from "./style2kit.js";

setupStyle({ ink: { widthNear: 4.2, widthFar: 2.8 }, blur: { aperture: 0.0024, maxblur: 0.007 } });
const rnd = (() => { let s = 23; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const T = (o, opts = {}, sc = 1) => makeCard({ ...o, skin: o.skin ?? CREAM }, { mode: "stand", expr: "neutral", ...opts }, null, sc);
const clampTex = t => { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
const glow = c => new THREE.MeshBasicMaterial({ color: c });
const overlay = (w, h, draw) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: clampTex(ctex(512, Math.round(512 * h / w), draw)), transparent: true, depthTest: false })); m.layers.set(NOINK); m.renderOrder = 20; scene.add(m); return m; };
const tag = (text, bg, w = 2.1, h = 0.55, fg = "#1a1a1a") => overlay(w, h, (g, W, H) => { g.fillStyle = bg; g.strokeStyle = "#1a1a1a"; g.lineWidth = 10; g.beginPath(); g.roundRect(6, 6, W - 12, H - 12, 30); g.fill(); g.stroke(); g.fillStyle = fg; g.font = `900 ${Math.round(H * 0.46)}px Arial Black, Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, W / 2, H / 2 + 3); });
const sign = (text, col, w, h, x, y, z) => { const m = add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: clampTex(ctex(512, Math.round(512 * h / w), (g, W, H) => { g.fillStyle = "#14121c"; g.fillRect(0, 0, W, H); g.shadowColor = col; g.shadowBlur = 28; g.strokeStyle = col; g.lineWidth = 10; g.strokeRect(14, 14, W - 28, H - 28); g.fillStyle = "#ffffff"; g.font = `900 ${Math.round(H * 0.5)}px Arial Black, Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, W / 2, H / 2 + 4); g.fillStyle = col; g.globalAlpha = 0.55; g.fillText(text, W / 2, H / 2 + 4); })) }), x, y, z); m.castShadow = false; return m; };

// ---------------- the alligator (side view, facing right) ----------------
function drawGator(g, o) {
  const p = new Pen(g); g.clearRect(0, 0, 1000, 500); const ph = (o.phase || 0) * Math.PI * 2;
  const green = "#5f8a3a", dark = "#3f6a2a", belly = "#d8d49a", fly = !!o.fly, by = fly ? 250 : 330;
  // legs: splayed out when flying, crawling otherwise
  for (const [lx, off, c] of [[330, 0, dark], [640, Math.PI, dark], [370, Math.PI, green], [680, 0, green]]) {
    const a = fly ? -0.9 + 0.3 * Math.sin(ph * 3 + off) : 0.5 * Math.sin(ph + off);
    p.line([[lx, by + 30], [lx + Math.sin(a) * 70, by + 30 + Math.cos(a) * 70]], c, 30);
    p.ell(lx + Math.sin(a) * 78, by + 30 + Math.cos(a) * 78, 22, 12, c);
  }
  // tail: a long taper that swishes
  const sw = (fly ? 50 : 25) * Math.sin(ph * (fly ? 3 : 1));
  p.poly([[260, by - 45], [150, by - 30 + sw * 0.4], [30, by - 10 + sw], [150, by + 20 + sw * 0.4], [270, by + 50]], green);
  for (let i = 0; i < 5; i++) { const x = 230 - i * 40, y = by - 38 + sw * (i / 6) + i * 6; p.poly([[x - 14, y + 4], [x, y - 16], [x + 14, y + 4]], dark); }
  p.ell(480, by, 230, 80, green);
  p.ell(480, by + 40, 200, 34, belly, 0);
  for (let i = 0; i < 8; i++) p.ell(310 + i * 50, by - 66, 16, 10, dark);
  // head + jaws (open when o.snap)
  const open = o.snap ? 0.35 + 0.15 * Math.sin(ph * 4) : 0.06, hx = 700, hy = by - 20;
  const up = [[hx, hy - 40], [hx + 260, hy - 18 - open * 120], [hx + 285, hy - open * 120], [hx, hy + 10]];
  const lo = [[hx, hy + 10], [hx + 250, hy + 10 + open * 90], [hx + 265, hy + 30 + open * 90], [hx, hy + 55]];
  if (o.snap) p.poly([[hx + 10, hy], [hx + 255, hy - open * 110], [hx + 245, hy + 15 + open * 85]], "#c4545a", 0);
  for (let i = 0; i < 8; i++) { const t = 0.15 + i * 0.1, x = hx + t * 260; p.poly([[x - 8, hy + 4 - t * open * 115], [x, hy + 22 - t * open * 115], [x + 8, hy + 4 - t * open * 115]], "#ffffff", 4); p.poly([[x - 8, hy + 14 + t * open * 85], [x, hy - 4 + t * open * 85], [x + 8, hy + 14 + t * open * 85]], "#ffffff", 4); }
  p.poly(up, green); p.poly(lo, green);
  p.ell(hx + 70, hy - 50, 34, 26, green);
  if (o.shades) { p.poly([[hx + 30, hy - 66], [hx + 125, hy - 66], [hx + 118, hy - 38], [hx + 36, hy - 38]], "#14141a"); p.stroke([[hx + 30, hy - 62], [hx - 20, hy - 70]], 7); }
  else { p.dot(hx + 76, hy - 54, 15, "#f2e24a"); p.poly([[hx + 74, hy - 66], [hx + 80, hy - 54], [hx + 74, hy - 42]], "#1a1a1a", 0); }
  p.dot(hx + 262, hy - 30 - open * 120, 6, "#1a1a1a");
}
const gTex = o => clampTex(ctex(1000, 500, g => drawGator(g, o)));
const GATOR = {
  walk: [0, 0.25, 0.5, 0.75].map(ph => gTex({ phase: ph })), snap: [0, 0.25, 0.5, 0.75].map(ph => gTex({ phase: ph, snap: true })),
  fly: [0, 0.33, 0.66].map(ph => gTex({ phase: ph, fly: true, snap: true })), shades: gTex({ shades: true }), still: gTex({}),
};
function makeGator(len = 1.6) {
  const mat = cardShade(new THREE.MeshLambertMaterial({ map: GATOR.still, alphaTest: 0.5, side: THREE.DoubleSide }));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(len, len / 2), mat); m.layers.set(NOINK); m.castShadow = true;
  const g = new THREE.Group(); g.add(m); m.position.y = len / 4 - len * 0.04; scene.add(g);
  g.userData.set = (tex, dir = 1) => { mat.map = tex; m.scale.x = dir; }; g.userData.mesh = m; return g;
}
const gator = makeGator(1.6), gator2 = makeGator(2.3);

// ---------------- ground + night sky bits ----------------
{
  const asphalt = lam({ map: ctex(256, 256, (g, w, h) => { g.fillStyle = "#3a3a42"; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? "20,20,24" : "90,90,100"},0.5)`; g.fillRect(rnd() * w, rnd() * h, 2, 2); } }, 40, 8) });
  const road = add(new THREE.PlaneGeometry(200, 30), asphalt, 70, 0, 4); road.rotation.x = -Math.PI / 2;
  const stars = new THREE.Mesh(new THREE.PlaneGeometry(400, 120), new THREE.MeshBasicMaterial({ map: ctex(1024, 300, (g, w, h) => { g.fillStyle = "#0e1430"; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.7})`; g.fillRect(rnd() * w, rnd() * h * 0.8, 2, 2); } }), fog: false }));
  stars.position.set(60, 40, -90); stars.layers.set(NOINK); scene.add(stars);
  const moon = add(new THREE.CircleGeometry(3, 32), new THREE.MeshBasicMaterial({ color: "#f4efd8", fog: false }), 40, 26, -85); moon.castShadow = false;
}

// ---------------- the DRIVE-THRU at x 0 ----------------
const winLight = new THREE.PointLight("#ffd9a0", 6, 8, 1.2); winLight.position.set(0, 2, -1.0); scene.add(winLight);
{
  const brick = lam({ map: ctex(256, 256, (g, w, h) => { g.fillStyle = "#c9b48a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#a8936a"; g.lineWidth = 3; for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (y / 32) % 2 * 32; x < w; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } } }, 6, 3) });
  // front wall with a window hole: four boxes around the opening (window 1.6 wide, from y 1.0 to 2.2)
  box(4.2, 4.0, 0.3, brick, -3.0, 2.0, 0); box(4.2, 4.0, 0.3, brick, 3.0, 2.0, 0);
  box(1.8, 1.0, 0.3, brick, 0, 0.5, 0); box(1.8, 1.8, 0.3, brick, 0, 3.1, 0);
  box(1.8, 0.08, 0.45, lit({ color: "#cfd4da" }), 0, 1.02, 0.08);                         // the sill
  box(10, 0.5, 0.5, lit({ color: "#d6402e" }), 0, 4.2, 0.05); box(10, 0.12, 0.55, lit({ color: "#f2c84a" }), 0, 3.95, 0.05);
  sign("BURGERS", "#ff5a4a", 3.0, 0.8, -2.8, 3.0, 0.17); sign("PICK UP", "#4ae0ff", 1.5, 0.45, 0, 2.5, 0.17);
  // inside: a warm back wall, a menu board, a counter
  box(8, 4, 0.2, lit({ color: "#f2dcb0" }), 0, 2, -3.2); box(8, 0.1, 3.2, lit({ color: "#e8d8b8" }), 0, 4, -1.6);
  const floor = add(new THREE.PlaneGeometry(8, 3.2), lit({ map: ctex(128, 128, (g, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? "#e8e4dc" : "#c8463a"; g.fillRect(i * 32, j * 32, 32, 32); } }, 6, 3) }), 0, 0.01, -1.6); floor.rotation.x = -Math.PI / 2;
  box(3.0, 0.95, 0.6, lit({ color: "#b8bcc4" }), 0, 0.48, -0.5);
  const menu = add(new THREE.PlaneGeometry(2.2, 0.9), new THREE.MeshBasicMaterial({ map: ctex(440, 180, (g, w, h) => { g.fillStyle = "#1a1a22"; g.fillRect(0, 0, w, h); g.fillStyle = "#f2c84a"; g.font = "bold 30px Arial"; g.fillText("BURGER  $4", 30, 50); g.fillText("FRIES   $2", 30, 95); g.fillText("SHAKE   $3", 30, 140); g.fillStyle = "#ff5a4a"; g.fillText("OPEN 24H", 270, 140); }) }), 0, 2.9, -3.08);
  menu.castShadow = false;
  // palms either side
  for (const x of [-5.6, 5.4]) palm(x, -0.4, 1);
  // a lamp post
  box(0.12, 5, 0.12, lit({ color: "#3a3a40" }), 4.6, 2.5, 2.6); add(new THREE.SphereGeometry(0.22, 12, 8), glow("#ffe7b0"), 4.6, 5.0, 2.6);
}
function palm(x, z, s) {
  const trunk = new THREE.Group(); trunk.position.set(x, 0, z); scene.add(trunk);
  for (let i = 0; i < 8; i++) add(new THREE.CylinderGeometry(0.13 * s, 0.17 * s, 0.7 * s, 8), lam({ color: i % 2 ? "#8a6a44" : "#7a5a38" }), Math.sin(i * 0.25) * 0.15 * s, (0.35 + i * 0.68) * s, 0, trunk);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, leaf = add(new THREE.ConeGeometry(0.28 * s, 2.4 * s, 4), lam({ color: i % 2 ? "#3f7a3a" : "#2f6a32" }), Math.cos(a) * 1.0 * s, 5.4 * s, Math.sin(a) * 1.0 * s, trunk); leaf.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25); leaf.scale.z = 0.25; }
  return trunk;
}

// an open-top jeep (so the driver shows): at the window for the throw, at the roadside for the pick-up
function truck(col) {
  const g = new THREE.Group(); scene.add(g); const body = lit({ color: col }), dark = lit({ color: "#1e1e24" }), glass = lit({ color: "#8ab0c8" });
  box(3.8, 0.9, 1.8, body, 0, 0.85, 0, g); box(1.2, 0.2, 1.8, body, 1.3, 1.37, 0, g);
  box(0.06, 0.5, 1.6, glass, 0.68, 1.55, 0, g); box(0.08, 0.08, 1.7, dark, 0.68, 1.82, 0, g);
  box(0.25, 0.45, 1.6, dark, -1.0, 1.45, 0, g);   // back seat
  for (const [x, z] of [[1.4, 0.95], [-1.4, 0.95], [1.4, -0.95], [-1.4, -0.95]]) { const w = add(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 18), dark, x, 0.42, z, g); w.rotation.x = Math.PI / 2; }
  for (const z of [0.6, -0.6]) { const l = add(new THREE.SphereGeometry(0.13, 10, 8), glow("#fff6c8"), 2.2, 0.85, z, g); l.scale.x = 0.4; l.position.y = 1.0; }
  return g;
}
const pickup = truck("#e8b830");
const driver = T({ jacket: "#f2f2ea", pants: "#3b4a6a", boots: "#2a2a2a", hat: "cap", cap: "#c8463a" }, { expr: "grin", seed: 51 }, 0.85);

// ---------------- the ROADSIDE + swamp at x 30 ----------------
{
  const X = 30;
  const grass = add(new THREE.PlaneGeometry(40, 10), lam({ color: "#3f5a34" }), X, 0.02, -6); grass.rotation.x = -Math.PI / 2;
  const water = add(new THREE.PlaneGeometry(40, 14), lit({ color: "#24414a" }), X, 0.03, -16); water.rotation.x = -Math.PI / 2; water.receiveShadow = false;
  for (let i = 0; i < 40; i++) { const r = add(new THREE.ConeGeometry(0.05, 1.0 + rnd() * 0.8, 4), lam({ color: "#5a7a3a" }), X - 12 + rnd() * 24, 0.5, -9.6 - rnd() * 1.4); r.rotation.z = (rnd() - 0.5) * 0.3; }
  for (let i = 0; i < 7; i++) { const x = X - 14 + i * 4.6 + rnd(); const t = box(0.4, 7, 0.4, lam({ color: "#4a3a2a" }), x, 3.5, -14 - rnd() * 4); void t; const c = add(new THREE.SphereGeometry(2.0, 10, 8), lam({ color: "#2c4a2a" }), x, 7, t.position.z); c.scale.y = 0.5; }
  for (let i = 0; i < 6; i++) box(0.5, 0.03, 0.12, glow("#f2e8c0"), X - 10 + i * 4, 0.02, 1.2);   // centre line
  box(0.12, 1.2, 0.12, lit({ color: "#d8d8d0" }), X + 3, 0.6, -2.2);
  const s = add(new THREE.PlaneGeometry(1.0, 0.8), lit({ map: clampTex(ctex(200, 160, (g, w, h) => { g.fillStyle = "#f2c84a"; g.beginPath(); g.moveTo(w / 2, 6); g.lineTo(w - 6, h / 2); g.lineTo(w / 2, h - 6); g.lineTo(6, h / 2); g.fill(); g.fillStyle = "#1a1a1a"; g.font = "bold 22px Arial"; g.textAlign = "center"; g.fillText("GATOR", w / 2, h / 2 - 4); g.fillText("XING", w / 2, h / 2 + 22); })), transparent: true }), X + 3, 1.5, -2.14);
  s.castShadow = false;
}
const glowM = new THREE.MeshBasicMaterial({ map: ctex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 1, 32, 32, 30); gr.addColorStop(0, "rgba(255,240,190,0.55)"); gr.addColorStop(1, "rgba(255,240,190,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false });
const beams = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.2), glowM); m.rotation.x = -Math.PI / 2; m.layers.set(NOINK); scene.add(m); return m; });

// ---------------- the KITCHEN at x 60 ----------------
{
  const X = 60;
  const fl = add(new THREE.PlaneGeometry(10, 6), lit({ map: ctex(128, 128, (g) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? "#e8e4dc" : "#c8463a"; g.fillRect(i * 32, j * 32, 32, 32); } }, 8, 5) }), X, 0.02, 0); fl.rotation.x = -Math.PI / 2;
  box(10, 4, 0.2, lit({ color: "#e8eef0" }), X, 2, -2.6);
  for (let i = 0; i < 10; i++) box(0.9, 0.9, 0.02, lit({ color: i % 2 ? "#dfe8ec" : "#cfdce2" }), X - 4.5 + i * 1.0, 1.6, -2.48);
  const steel = lit({ color: "#b8bec6" });
  box(6, 0.95, 0.8, steel, X, 0.48, -1.9);                                    // back counter (staff stand on top)
  box(6.05, 0.06, 0.85, lit({ color: "#d8dde2" }), X, 0.98, -1.9);
  for (let i = 0; i < 3; i++) { box(0.7, 0.3, 0.6, lit({ color: "#2a2a2e" }), X - 1.6 + i * 0.9, 1.15, -2.05); box(0.6, 0.06, 0.5, lit({ color: "#d8a83a" }), X - 1.6 + i * 0.9, 1.31, -2.05); }
  box(1.4, 0.7, 0.4, lit({ color: "#d6402e" }), X + 2.2, 2.6, -2.45); // a red heat lamp hood
  for (let i = 0; i < 5; i++) { const b = add(new THREE.CylinderGeometry(0.12, 0.1, 0.18, 12), lam({ color: "#f2c84a" }), X - 2.4 + i * 0.3, 1.1, -1.7); void b; }
  // fallen fries + a tipped cup on the floor
  for (let i = 0; i < 14; i++) { const f = box(0.25, 0.04, 0.04, lam({ color: "#f2c84a" }), X - 1.5 + rnd() * 3, 0.04, 0.4 + rnd() * 1.4); f.rotation.y = rnd() * 3; }
  const cup = add(new THREE.CylinderGeometry(0.12, 0.09, 0.3, 12), lam({ color: "#d6402e" }), X + 1.4, 0.12, 1.4); cup.rotation.z = Math.PI / 2;
}
const staff = [0, 1].map(i => T({ jacket: "#d6402e", pants: "#2a2a34", boots: "#1a1a1a", hat: "cap", cap: "#1a1a22", skin: ["#d9a77a", "#8a5a3a"][i] }, { expr: "shock", seed: 70 + i * 5 }));

// ---------------- the COURT at x 90 ----------------
{
  const X = 90;
  const fl = add(new THREE.PlaneGeometry(12, 8), lit({ color: "#8a6a4a" }), X, 0.02, 0); fl.rotation.x = -Math.PI / 2;
  box(12, 5, 0.2, lit({ map: ctex(256, 128, (g, w, h) => { g.fillStyle = "#6a4a32"; g.fillRect(0, 0, w, h); g.strokeStyle = "#523622"; g.lineWidth = 4; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }, 3, 1) }), X, 2.5, -3);
  box(3.4, 1.4, 1.0, lit({ color: "#5a3a22" }), X, 0.7, -2.0); box(3.6, 0.12, 1.1, lit({ color: "#7a5434" }), X, 1.45, -2.0);    // judge's bench
  const seal = add(new THREE.CircleGeometry(0.6, 32), lit({ color: "#c9a040" }), X, 3.4, -2.88); seal.castShadow = false;
  box(1.8, 0.75, 0.9, lit({ color: "#7a5434" }), X + 2.7, 0.38, 0.4);   // evidence table
  box(0.08, 2.4, 0.08, lit({ color: "#c9a040" }), X - 3.6, 1.2, -2.4);
  const fl2 = add(new THREE.PlaneGeometry(1.2, 0.8, 8, 1), new THREE.MeshBasicMaterial({ map: ctex(120, 80, (c, w, h) => { for (let i = 0; i < 13; i++) { c.fillStyle = i % 2 ? "#ffffff" : "#b22234"; c.fillRect(0, i * h / 13, w, h / 13 + 1); } c.fillStyle = "#3c3b6e"; c.fillRect(0, 0, w * 0.42, h * 7 / 13); }), side: THREE.DoubleSide }), X - 3.0, 2.1, -2.4); fl2.castShadow = false;
}
const cop = T({ jacket: "#22324a", pants: "#22324a", boots: "#111111", hat: "cap", cap: "#1a2232", buttons: "#e8c45a", belt: "#1a1a1a" }, { expr: "stern", seed: 88 });
const judge = T({ jacket: "#151518", pants: "#151518", boots: "#111111", hat: null, moustache: "#d8d4c8" }, { expr: "stern", seed: 95 });
const gavel = new THREE.Group(); scene.add(gavel);
{ const h = add(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 8), lam({ color: "#6b4a2b" }), 0, -0.2, 0, gavel); void h; const hd = add(new THREE.CylinderGeometry(0.08, 0.08, 0.26, 12), lam({ color: "#4a2e1a" }), 0, 0.02, 0, gavel); hd.rotation.z = Math.PI / 2; }
const tagWeapon = tag("DEADLY WEAPON", "#ff6a5a", 2.4, 0.55), tagProb = tag("1 YEAR PROBATION", "#ffe14a", 2.6, 0.55);
const arrow = overlay(0.6, 0.6, (g, W, H) => { g.fillStyle = "#ff6a5a"; g.strokeStyle = "#1a1a1a"; g.lineWidth = 12; g.beginPath(); g.moveTo(W * 0.35, 10); g.lineTo(W * 0.65, 10); g.lineTo(W * 0.65, H * 0.55); g.lineTo(W * 0.9, H * 0.55); g.lineTo(W / 2, H - 10); g.lineTo(W * 0.1, H * 0.55); g.lineTo(W * 0.35, H * 0.55); g.closePath(); g.fill(); g.stroke(); });
const bang = overlay(1.6, 1.0, (g, W, H) => { g.fillStyle = "#ffd400"; g.strokeStyle = "#1a1a1a"; g.lineWidth = 12; g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r = i % 2 ? 0.32 : 0.5; g.lineTo(W / 2 + Math.cos(a) * W * r, H / 2 + Math.sin(a) * H * r); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = "#c8102e"; g.font = "900 96px Arial Black, Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("BOOM!", W / 2, H / 2 + 6); });
const tagLen = tag("3.5 FT GATOR", "#9ad46a", 2.0, 0.5);

// ---------------- the FLORIDA neon street at x 120 ----------------
const palms = [];
{
  const X = 120;
  for (let i = 0; i < 6; i++) { palms.push(palm(X - 9 + i * 3.6, -3.4 - (i % 2) * 0.8, 1.1)); palms.push(palm(X - 7 + i * 3.6, 5.5, 1.1)); }
  const cols = ["#ff4fb8", "#4ae0ff", "#ffb84a", "#9a6aff"];
  for (let i = 0; i < 5; i++) { const x = X - 10 + i * 5, h = 4 + (i % 3) * 1.5; box(4.4, h, 3, lit({ color: ["#f2c0d0", "#c0e8f0", "#f2e0b0", "#d8c8f2", "#f2c0d0"][i] }), x, h / 2, -7); box(4.4, 0.1, 0.1, glow(cols[i % 4]), x, h - 0.4, -5.45); box(4.4, 0.1, 0.1, glow(cols[(i + 1) % 4]), x, 0.6, -5.45); }
  sign("FLORIDA", "#ff4fb8", 4.4, 1.1, X, 4.4, -5.4);
  for (let i = 0; i < 6; i++) box(0.5, 0.03, 0.12, glow("#f2e8c0"), X - 10 + i * 4, 0.02, 1.2);
}
// a convertible for the gator in shades
const vert = new THREE.Group(); scene.add(vert);
{
  const pink = lit({ color: "#ff6ab0" }), dark = lit({ color: "#1e1e24" });
  box(4.0, 0.6, 1.8, pink, 0, 0.7, 0, vert); box(1.2, 0.25, 1.8, pink, 1.3, 1.1, 0, vert);
  for (const [x, z] of [[1.3, 0.9], [-1.3, 0.9], [1.3, -0.9], [-1.3, -0.9]]) { const w = add(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 18), dark, x, 0.4, z, vert); w.rotation.x = Math.PI / 2; }
}
const sunset = new THREE.Mesh(new THREE.PlaneGeometry(160, 60), new THREE.MeshBasicMaterial({ map: ctex(32, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#2a1a5a"); gr.addColorStop(0.5, "#c8408a"); gr.addColorStop(0.8, "#ff9a4a"); gr.addColorStop(1, "#ffd27a"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), fog: false }));
sunset.position.set(120, 22, -60); sunset.layers.set(NOINK); scene.add(sunset);

// ---------------- Max: the night-shift drive-thru worker ----------------
const max = makeMax({}, { jacket: "#d6402e", pants: "#2a2a34" });
const people = [max, driver, ...staff, cop, judge];

// ---------------- cameras ----------------
const CAMS = {
  road:    [V(28.4, 1.3, 5.6), V(29.6, 1.0, -2)],
  kitchen: [V(60, 1.5, 4.9), V(60, 1.25, -1)],
  court:   [V(92.05, 1.7, 5.7), V(92.05, 1.45, -1)],
  release: [V(90, 2.2, 3.4), V(90, 2.1, -2)],
};

start((time, tl) => {
  const shot = tl.shot, k = tl.k, st = tl.since(shot);
  const loopShot = shot === "loop", inside = shot === "kitchen" || shot === "court" || (shot === "release" && k < 0.5);
  setLight(loopShot ? "golden" : "day", { sunI: 3.2 });
  sun.intensity = loopShot ? 3.4 : inside ? 3.2 : 0.9; hemi.intensity = loopShot ? 0.7 : inside ? 1.1 : 0.35;
  scene.background = new THREE.Color(loopShot ? "#c8408a" : "#0e1430");
  scene.fog = new THREE.Fog(untone(loopShot ? "#e88aa0" : "#141a3a"), 30, 140);
  winLight.intensity = shot === "hook" || shot === "throw" ? 6 : 0;
  for (const c of people) c.visible = false;
  sunset.visible = false;
  for (const o of [gator, gator2, pickup, vert, gavel, tagWeapon, tagProb, arrow, bang, tagLen, ...beams]) o.visible = false;
  gator.rotation.set(0, 0, 0); gator.userData.mesh.rotation.z = 0;
  const fly = GATOR.fly[Math.floor(time * 12) % 3];

  let p, l;
  if (shot === "hook" || shot === "throw") {
    // the jeep pulls up parallel to the wall; the driver's seat is right by the window
    pickup.visible = true; pickup.position.set(0.5, 0, 1.6); pickup.rotation.y = 0;
    driver.visible = true; driver.position.set(-0.1, 0.2, 1.2);
    max.visible = true; max.position.set(0.15, 0, -0.9);
    gator.visible = true; sunset.visible = false;
    if (shot === "hook") {
      // already mid-air on frame 1, in slow motion, filling the screen; then it lands inside and Max leaps
      const s = st < 2.0 ? st / 2.0 * 0.35 : Math.min(1, 0.35 + (st - 2.0) / 0.5 * 0.65);
      gator.position.set(lerp(0.35, 0.2, s), 1.75 + 0.35 * Math.sin(s * Math.PI) - (s > 0.85 ? (s - 0.85) * 3 : 0), lerp(2.1, -0.7, s)); gator.userData.set(fly, 1);
      gator.userData.mesh.rotation.z = 0.3 * Math.sin(time * 2.2);
      p = V(lerp(1.0, 0.9, k), 1.8, lerp(4.9, 4.6, k)); l = V(0.1, 1.7, 0.6);
      max.userData.draw({ expr: "m_shock", mode: s > 0.8 ? "fall" : "stand" });
      max.position.y = s > 0.8 ? 0.25 * Math.abs(Math.sin(st * 9)) : 0;
      driver.userData.draw({ expr: "grin", seed: 51, prop: ["hand", 1] });
    } else {
      // the windup and the throw, at full speed
      const thr = st > 0.9, s = thr ? Math.min(1, (st - 0.9) / 0.45) : 0;
      gator.position.set(lerp(-0.1, 0.2, s), 2.15 + 0.5 * Math.sin(s * Math.PI) - s * 0.6, lerp(1.25, -0.7, s));
      gator.userData.set(thr ? fly : GATOR.snap[Math.floor(time * 8) % 4], 1);
      driver.userData.draw({ expr: "grin", seed: 51, mode: thr ? "stand" : "fall", prop: thr ? ["hand", 1] : undefined });
      max.userData.draw({ expr: s > 0.85 ? "m_shock" : "m_neutral", mode: s > 0.85 ? "fall" : "stand" });
      p = V(lerp(1.7, 1.5, ease(k)), 2.0, lerp(5.8, 5.4, ease(k))); l = V(0.0, 1.7, 0.6);
      bang.visible = st > 1.4 && st < 2.1; bang.position.set(0.3, 2.9, 0.3); bang.scale.setScalar(Math.min(0.75, (st - 1.4) * 4)); bang.quaternion.copy(camera.quaternion);
    }
  } else if (shot === "road") {
    [p, l] = CAMS.road; p = p.clone().lerp(l, 0.12 * ease(k));
    pickup.visible = true; pickup.position.set(26.6, 0, 0.6); pickup.rotation.y = 0; sunset.visible = false;
    beams.forEach((b, i) => { b.visible = true; b.position.set(30.4, 0.04, 0.0 + i * 1.2); });
    driver.visible = true; driver.position.set(29.6, 0, 0.0);
    gator.visible = true;
    if (k < 0.6) {   // the gator on the verge, the man walking over to it
      gator.position.set(30.7, 0, -0.9); gator.userData.set(GATOR.snap[Math.floor(time * 4) % 4], -1);
      driver.position.x = lerp(28.6, 29.7, ease(Math.min(1, k / 0.5)));
      driver.userData.draw({ expr: "grin", seed: 51, mode: k < 0.5 ? "stroll" : "stand", phase: (st * 1.3) % 1 });
    } else {          // ...and picks it up, over his head
      driver.userData.draw({ expr: "grin", seed: 51, mode: "fall" });
      gator.position.set(29.6, 1.85 + 0.03 * Math.sin(time * 9), 0.15); gator.userData.set(GATOR.snap[Math.floor(time * 8) % 4], 1);
      gator.userData.mesh.rotation.z = 0.12 * Math.sin(time * 7);
    }
  } else if (shot === "kitchen") {
    [p, l] = CAMS.kitchen; p = p.clone().lerp(l, 0.15 * ease(k));
    gator.visible = true; const ph = st * 0.7, gx = 60 + 0.7 * Math.sin(ph * Math.PI);
    gator.position.set(gx, 0, 1.0); gator.userData.set(GATOR.snap[Math.floor(time * 8) % 4], Math.cos(ph * Math.PI) >= 0 ? 1 : -1);
    max.visible = true; max.position.set(59.45, 1.01, -1.85); max.userData.draw({ expr: "m_shock", mode: "fall" });
    staff.forEach((c, i) => { c.visible = i === 0; c.position.set(60.55 + i * 0.9, 1.01, -2.0 - i * 0.15); c.userData.draw({ expr: i ? "nervous" : "shock", mode: "fall", seed: 70 + i * 5 }); c.position.y = 1.01 + 0.08 * Math.abs(Math.sin(time * 10 + i)); });
    tagLen.visible = k > 0.25; tagLen.position.set(60, 2.55, 0.0); tagLen.scale.setScalar(Math.min(1, (k - 0.25) * 10) * 0.8); tagLen.quaternion.copy(camera.quaternion);
  } else if (shot === "court") {
    [p, l] = CAMS.court; p = p.clone().lerp(l, 0.12 * ease(k));
    cop.visible = true; cop.position.set(91.35, 0, 0.6); cop.userData.draw({ expr: "stern", seed: 88, prop: ["hand", 0.75] });
    gator.visible = true; gator.position.set(92.75, 0.76, 0.4); gator.userData.set(k > 0.5 ? GATOR.snap[Math.floor(time * 8) % 4] : GATOR.still, -1);
    tagWeapon.visible = k > 0.45; tagWeapon.position.set(92.15, 2.75, 0.6); tagWeapon.scale.setScalar(Math.min(1, (k - 0.45) * 10) * 0.75); tagWeapon.quaternion.copy(camera.quaternion);
    arrow.visible = tagWeapon.visible; arrow.position.set(92.75, 2.05 + 0.05 * Math.sin(time * 10), 0.6); arrow.quaternion.copy(camera.quaternion);
  } else if (shot === "release") {
    if (k < 0.5) {   // the judge bangs the gavel
      [p, l] = CAMS.release; p = p.clone().lerp(l, 0.1 * ease(k * 2));
      judge.visible = true; judge.position.set(90, 0.55, -2.6); judge.userData.draw({ expr: "stern", seed: 95, prop: ["gavel", Math.abs(Math.sin(st * 7))] });
      tagProb.visible = k > 0.1; tagProb.position.set(90, 3.25, -0.9); tagProb.scale.setScalar(Math.min(1, (k - 0.1) * 10) * 0.62); tagProb.quaternion.copy(camera.quaternion);
    } else {         // the gator slides back into the swamp
      const u = (k - 0.5) / 0.5;
      p = V(29.8, 1.3, -5.2); l = V(30.3, 0.4, -10); sunset.visible = false;
      gator.visible = true; gator.position.set(lerp(29.4, 30.9, u), -0.4 * Math.max(0, u - 0.45), lerp(-8.2, -10.2, u)); gator.userData.set(GATOR.walk[Math.floor(time * 6) % 4], 1);
      gator.rotation.y = 0;
    }
  } else if (loopShot) {
    // the gator in sunglasses cruising a neon Florida street at sunset
    const u = ease(k);
    vert.visible = true; vert.position.set(lerp(117, 122, k), 0, 0.6); sunset.visible = true;
    gator2.visible = true; gator2.position.set(vert.position.x - 0.65, 1.0, 0.6); gator2.userData.set(GATOR.shades, 1);
    gator2.userData.mesh.rotation.z = 0.05 * Math.sin(time * 4);
    p = V(vert.position.x + 2.6, lerp(2.3, 2.5, u), 7.2); l = V(vert.position.x - 0.2, 1.7, 0.0);
  }
  camera.position.copy(p); camera.lookAt(l);

  people.forEach((c, i) => { if (c.visible) c.children[0].position.y = (CARD_H / 2 - CARD_H * 0.025) + 0.012 * Math.sin(time * 3 + i * 1.7); });
  for (const c of people) if (c.visible) faceCamera(c);
  for (const g of [gator, gator2]) if (g.visible && shot !== "release") faceCamera(g);
  if (look.bokeh) look.bokeh.uniforms.focus.value = camera.position.distanceTo(l);
  aimSun(loopShot ? 160 : -40, loopShot ? 14 : 42, V(camera.position.x, 0, -2), 60);
});
