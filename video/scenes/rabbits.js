// "Napoleon lost a fight to rabbits" (1807, as the story goes), in the 2D-characters-in-a-3D-world style.
// Sets along x: the MEADOW at 0 (the rabbit hunt, the charge), the CAGES at 30, the TREATY tent at 60, the CARRIAGE at 90.
import { THREE, scene, camera, sun, hemi, V, ease, lerp, start } from "./kit.js";
import { Pen } from "./vendor/toon.js";
import { cardShade } from "./vendor/cardshade.js";
import { setupStyle, setLight, aimSun, ctex, lam, lit, add, box, makeCard, makeMax, faceCamera, look, untone, CREAM, NOINK, CARD_W, CARD_H } from "./style2kit.js";

setupStyle({ ink: { widthNear: 4.2, widthFar: 2.8 }, blur: { aperture: 0.0024, maxblur: 0.007 } });
const rnd = (() => { let s = 77; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const T = (o, opts = {}, sc = 1, extra = null) => makeCard({ ...o, skin: o.skin ?? CREAM }, { mode: "stand", expr: "neutral", ...opts }, extra, sc);
const clampTex = t => { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
const overlay = (w, h, draw) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: clampTex(ctex(512, Math.round(512 * h / w), draw)), transparent: true, depthTest: false })); m.layers.set(NOINK); m.renderOrder = 20; scene.add(m); return m; };
const tag = (text, bg, w = 2.1, h = 0.55) => overlay(w, h, (g, W, H) => { g.fillStyle = bg; g.strokeStyle = "#1a1a1a"; g.lineWidth = 10; g.beginPath(); g.roundRect(6, 6, W - 12, H - 12, 30); g.fill(); g.stroke(); g.fillStyle = "#1a1a1a"; g.font = `900 ${Math.round(H * 0.46)}px Arial Black, Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, W / 2, H / 2 + 3); });
const bubble = (draw, w = 1.0, h = 0.8) => overlay(w, h, (g, W, H) => {
  g.fillStyle = "#ffffff"; g.strokeStyle = "#1a1a1a"; g.lineWidth = 10; g.beginPath(); g.ellipse(W / 2, H * 0.42, W * 0.46, H * 0.38, 0, 0, 7); g.fill(); g.stroke();
  for (const [x, y, r] of [[0.3, 0.86, 0.05], [0.22, 0.96, 0.03]]) { g.beginPath(); g.arc(W * x, H * y, W * r, 0, 7); g.fill(); g.stroke(); }
  draw(g, W, H);
});

// ---------------- the rabbit (side view, facing right) ----------------
function drawRabbit(g, o) {
  const p = new Pen(g); g.clearRect(0, 0, 400, 400);
  const fur = o.col, dark = o.dark, leap = !!o.leap, by = leap ? 220 : 270;
  const tilt = leap ? -0.25 : 0, rot = (x, y) => { const c = Math.cos(tilt), s = Math.sin(tilt), dx = x - 200, dy = y - by; return [200 + dx * c - dy * s, by + dx * s + dy * c]; };
  // back foot: tucked when sitting, stretched out behind when leaping
  if (leap) p.poly([rot(110, by + 20), rot(30, by + 70), rot(20, by + 92), rot(70, by + 80), rot(140, by + 40)], dark);
  else p.ell(150, by + 72, 70, 26, dark);
  p.ell(...rot(180, by), 110, 82, fur);                                             // body
  p.ell(...rot(80, by - 10), 26, 24, "#ffffff");                                   // tail
  if (leap) p.line([rot(270, by + 40), rot(320, by + 100)], dark, 22); else p.line([[262, by + 40], [268, by + 92]], dark, 22);
  const [hx, hy] = rot(285, by - 70);
  for (const [dx, c] of [[-24, dark], [6, fur]]) { p.ell(hx + dx, hy - 92, 22, 70, c, undefined, 0, 360, -12 + dx * 0.3); p.ell(hx + dx, hy - 92, 9, 46, "#f2b8c4", 0, 0, 360, -12 + dx * 0.3); }
  p.ell(hx, hy, 62, 54, fur);                                                       // head
  p.dot(hx + 22, hy - 10, 12, "#1a1a1a"); p.dot(hx + 26, hy - 14, 4, "#ffffff");
  p.dot(hx + 58, hy + 6, 8, "#e88a9a");
  p.stroke([[hx + 50, hy + 16], [hx + 56, hy + 24], [hx + 64, hy + 18]], 5);
  for (const dy of [-4, 8]) p.stroke([[hx + 62, hy + 8], [hx + 100, hy + dy]], 3);
  if (o.heart) { g.fillStyle = "#e8405a"; g.beginPath(); const x = hx + 10, y = hy - 190; g.moveTo(x, y + 20); g.bezierCurveTo(x - 40, y - 10, x - 10, y - 40, x, y - 14); g.bezierCurveTo(x + 10, y - 40, x + 40, y - 10, x, y + 20); g.fill(); }
}
const FURS = [["#f4f1ea", "#d8d2c4"], ["#b08a62", "#8a6a48"], ["#9a9aa2", "#76767e"], ["#3a3236", "#24201f"]];
const RT = FURS.map(([col, dark]) => ({
  sit: clampTex(ctex(400, 400, g => drawRabbit(g, { col, dark }))), leap: clampTex(ctex(400, 400, g => drawRabbit(g, { col, dark, leap: true }))),
  love: clampTex(ctex(400, 400, g => drawRabbit(g, { col, dark, heart: true }))),
}));
const RMAT = RT.map(t => ({ sit: new THREE.MeshLambertMaterial({ map: t.sit, alphaTest: 0.5, side: THREE.DoubleSide }), leap: new THREE.MeshLambertMaterial({ map: t.leap, alphaTest: 0.5, side: THREE.DoubleSide }), love: new THREE.MeshLambertMaterial({ map: t.love, alphaTest: 0.5, side: THREE.DoubleSide }) }));
RMAT.forEach(m => Object.values(m).forEach(cardShade));
const RGEO = new THREE.PlaneGeometry(0.55, 0.55); RGEO.translate(0, 0.25, 0);
const shadowM = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false });
const SGEO = new THREE.CircleGeometry(0.2, 16);
const rabbits = [...Array(220)].map((_, i) => {
  const m = new THREE.Mesh(RGEO, RMAT[i % 4].sit); m.layers.set(NOINK); scene.add(m);
  const s = new THREE.Mesh(SGEO, shadowM); s.rotation.x = -Math.PI / 2; s.scale.y = 0.4; s.layers.set(NOINK); scene.add(s);
  return { m, s, c: i % 4, r1: rnd(), r2: rnd(), r3: rnd(), r4: rnd() };
});
const R = (r, x, y, z, state, dir = 1, sc = 1, ground = 0) => {
  r.m.visible = true; r.m.material = RMAT[r.c][state]; r.m.position.set(x, y, z); r.m.quaternion.copy(camera.quaternion); r.m.scale.set(dir * sc, sc, 1);
  r.s.visible = ground !== null; if (ground !== null) { r.s.position.set(x, ground + 0.012, z); r.s.scale.set(sc, 0.4 * sc, 1); }
};

// ---------------- Napoleon: short, blue coat, a bicorne worn sideways ----------------
const hat = (p, o) => {
  if (o.nohat) return; const h = p.head; if (!h) return; const x = h.x, y = h.y - 92;
  p.poly([[x - 170, y + 30], [x - 120, y - 40], [x - 40, y - 100], [x + 40, y - 100], [x + 120, y - 40], [x + 170, y + 30], [x, y + 10]], "#1c1a22", 9);
  p.stroke([[x - 150, y + 18], [x, y + 2], [x + 150, y + 18]], 6, "#c9a040");
  p.ell(x + 70, y - 30, 22, 22, "#2a4aa0", 6); p.ell(x + 70, y - 30, 14, 14, "#ffffff", 0); p.ell(x + 70, y - 30, 6, 6, "#d8303a", 0);
};
const NAP = { jacket: "#1f3a7a", pants: "#f2f0e6", boots: "#1a1a1a", hat: null, buttons: "#e8c45a", belt: "#f2f0e6", hair: "#3a2a1a" };
const nap = T(NAP, { expr: "stern", seed: 12 }, 0.86, hat);
const hatFly = overlay(0.75, 0.42, (g, W, H) => { const s = W / 400; g.scale(s, s); const p = new Pen(g); p.head = { x: 200, y: 222 }; hat(p, {}); });
const max = makeMax({}, { jacket: "#2a3a6a", pants: "#f2f0e6", boots: "#1a1a1a", sash: "#c0353a", buttons: "#e8c45a" });
const tsar = T({ jacket: "#f2f0e6", pants: "#2a2a40", boots: "#1a1a1a", hat: null, buttons: "#c9a040", sash: "#3a6ab0", moustache: "#c8a060", hair: "#c8a060" }, { expr: "smile", seed: 33 }, 1);
const guards = [0, 1].map(i => T({ jacket: "#1f3a7a", pants: "#f2f0e6", boots: "#1a1a1a", hat: "shako_tall", belt: "#f2f0e6", rifle: true, moustache: "#3a2a1a" }, { expr: "stern", seed: 140 + i }));
const people = [nap, max, tsar, ...guards];

// ---------------- the meadow (x 0 .. 40) ----------------
{
  const grassT = ctex(256, 256, (g, w, h) => { g.fillStyle = "#79a84e"; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.strokeStyle = `rgba(${rnd() < 0.5 ? "70,110,40" : "160,200,110"},0.5)`; g.lineWidth = 2; const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y - 7); g.stroke(); } }, 70, 30);
  const grass = add(new THREE.PlaneGeometry(300, 120), lam({ map: grassT }), 50, 0, -20); grass.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 40; i++) { const x = -30 + i * 4 + rnd() * 2, z = -26 - rnd() * 10, s = 1 + rnd() * 0.8; box(0.4 * s, 2.4 * s, 0.4 * s, lam({ color: "#5a3a22" }), x, 1.2 * s, z); const c = add(new THREE.SphereGeometry(1.7 * s, 10, 8), lam({ color: rnd() < 0.5 ? "#3f7a3a" : "#4f8a3a" }), x, 3.4 * s, z); c.scale.y = 0.85; }
  for (let i = 0; i < 7; i++) { const m = add(new THREE.ConeGeometry(18 + rnd() * 8, 16 + rnd() * 10, 6), lam({ color: "#8a9ab0" }), -40 + i * 26, 6, -110); void m; }
  // flowers
  for (let i = 0; i < 300; i++) { const f = add(new THREE.SphereGeometry(0.05, 6, 4), lam({ color: ["#f2d24a", "#ffffff", "#e8708a"][i % 3] }), -10 + rnd() * 50, 0.05, -14 + rnd() * 18); f.castShadow = false; }
  // tents of the imperial camp
  for (let i = 0; i < 6; i++) { const t = add(new THREE.ConeGeometry(1.6, 2.4, 4), lam({ color: i % 2 ? "#f2eee0" : "#e8e0c8" }), -12 + i * 4.2, 1.2, -18); t.rotation.y = Math.PI / 4; }
}
// France flags around the hunt
function flag(x, z) {
  box(0.07, 3.6, 0.07, lam({ color: "#d8d4c8" }), x, 1.8, z);
  const f = add(new THREE.PlaneGeometry(1.2, 0.8), new THREE.MeshBasicMaterial({ map: ctex(90, 60, (c, w, h) => { c.fillStyle = "#24408a"; c.fillRect(0, 0, w / 3, h); c.fillStyle = "#ffffff"; c.fillRect(w / 3, 0, w / 3, h); c.fillStyle = "#d8303a"; c.fillRect(2 * w / 3, 0, w / 3, h); }), side: THREE.DoubleSide }), x + 0.62, 3.2, z);
  f.castShadow = false; return f;
}
const flags = [flag(-3.5, -4), flag(4, -5), flag(62.8, -2.2)];

// ---------------- the cages at x 30 ----------------
const lids = [];
{
  const wood = lam({ color: "#9a6a3a" }), bar = lam({ color: "#6b4a2b" });
  for (let i = 0; i < 7; i++) {
    const x = 27 + (i % 4) * 1.3 + (i >= 4 ? 0.65 : 0), z = -1.6 - (i >= 4 ? 1.1 : 0), y = i >= 4 ? 0 : 0;
    box(1.1, 0.08, 0.8, wood, x, 0.04 + y, z); box(1.1, 0.08, 0.8, wood, x, 0.7 + y, z); box(0.06, 0.7, 0.8, wood, x - 0.52, 0.37, z); box(0.06, 0.7, 0.8, wood, x + 0.52, 0.37, z);
    box(1.1, 0.7, 0.04, wood, x, 0.37, z - 0.38);
    const lid = new THREE.Group(); lid.position.set(x, 0.74, z + 0.38); scene.add(lid);
    for (let j = 0; j < 6; j++) box(0.03, 0.66, 0.03, bar, -0.45 + j * 0.18, -0.36, 0, lid);
    box(1.0, 0.04, 0.04, bar, 0, -0.04, 0, lid); box(1.0, 0.04, 0.04, bar, 0, -0.68, 0, lid);
    lids.push(lid);
  }
  for (let i = 0; i < 3; i++) { const s = add(new THREE.CylinderGeometry(0.3, 0.34, 0.6, 10), lam({ color: "#c8a060" }), 25.4 + i * 0.7, 0.3, -2.6); void s; }   // feed sacks
}
const tagFarm = tag("FARM RABBITS", "#ffd44a", 2.2, 0.55), tagWild = tag("NOT WILD", "#ff8a7a", 1.7, 0.5);
const carrotB = bubble((g, W, H) => { g.save(); g.translate(W / 2, H * 0.42); g.rotate(-0.6); g.fillStyle = "#f28a2a"; g.strokeStyle = "#1a1a1a"; g.lineWidth = 8; g.beginPath(); g.moveTo(-90, 0); g.quadraticCurveTo(0, -36, 70, -8); g.lineTo(70, 8); g.quadraticCurveTo(0, 36, -90, 0); g.fill(); g.stroke(); g.fillStyle = "#4f9a3a"; for (const a of [-0.5, 0, 0.5]) { g.save(); g.translate(70, 0); g.rotate(a); g.beginPath(); g.ellipse(36, 0, 36, 10, 0, 0, 7); g.fill(); g.stroke(); g.restore(); } g.restore(); }, 1.0, 0.8);
const dinnerT = tag("DINNER?!", "#ffffff", 1.5, 0.5);

// ---------------- the treaty tent at x 60 ----------------
{
  const X = 60;
  const floor = add(new THREE.PlaneGeometry(8, 6), lam({ map: ctex(128, 128, (g, w, h) => { g.fillStyle = "#8a3a2a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#c9a040"; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); }, 2, 2) }), X, 0.02, 0); floor.rotation.x = -Math.PI / 2;
  const canvasM = lam({ map: ctex(256, 64, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f2eee0" : "#d8c8a0"; g.fillRect(i * 32, 0, 32, h); } }, 3, 1) });
  box(9, 4.5, 0.1, canvasM, X, 2.25, -2.8);
  box(2.6, 0.08, 1.2, lam({ color: "#6b4a2b" }), X, 0.82, -0.6); for (const [dx, dz] of [[-1.2, -0.5], [1.2, -0.5], [-1.2, 0.5], [1.2, 0.5]]) box(0.08, 0.8, 0.08, lam({ color: "#5a3a22" }), X + dx, 0.4, -0.6 + dz);
  const cloth = box(2.7, 0.02, 1.3, lam({ color: "#2a4a8a" }), X, 0.87, -0.6); void cloth;
  const paper = box(0.6, 0.01, 0.8, lam({ map: clampTex(ctex(120, 160, (g, w, h) => { g.fillStyle = "#f4ecd2"; g.fillRect(0, 0, w, h); g.fillStyle = "#3a3a3a"; g.font = "bold 18px Georgia"; g.textAlign = "center"; g.fillText("TREATY", w / 2, 26); for (let y = 44; y < 130; y += 12) g.fillRect(14, y, w - 28, 3); g.font = "italic 16px Georgia"; g.fillText("N", w / 2, 150); })) }), X, 0.89, -0.5);
  void paper;
  const quill = add(new THREE.ConeGeometry(0.03, 0.45, 6), lam({ color: "#ffffff" }), X + 0.25, 1.0, -0.4); quill.rotation.z = -0.9;
  // a Russian flag next to the French one
  box(0.07, 3.6, 0.07, lam({ color: "#d8d4c8" }), X - 3.0, 1.8, -2.2);
  const rf = add(new THREE.PlaneGeometry(1.2, 0.8), new THREE.MeshBasicMaterial({ map: ctex(90, 60, (c, w, h) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h / 3); c.fillStyle = "#2a4aa0"; c.fillRect(0, h / 3, w, h / 3); c.fillStyle = "#d8303a"; c.fillRect(0, 2 * h / 3, w, h / 3); }), side: THREE.DoubleSide }), X - 2.38, 3.2, -2.2); rf.castShadow = false;
}

// ---------------- the carriage at x 90 ----------------
const carriage = new THREE.Group(); scene.add(carriage);
const door = new THREE.Group();
{
  const X = 90;
  const road = add(new THREE.PlaneGeometry(40, 3), lam({ color: "#b8a078" }), X, 0.015, 0.6); road.rotation.x = -Math.PI / 2;
  carriage.position.set(X, 0, -0.4);
  const body = lit({ color: "#24408a" }), gold = lit({ color: "#d8b040" }), dark = lit({ color: "#1a1a22" });
  box(2.2, 1.5, 1.5, body, 0, 1.45, 0, carriage); box(2.3, 0.1, 1.6, gold, 0, 2.25, 0, carriage); box(2.3, 0.1, 1.6, gold, 0, 0.7, 0, carriage);
  const roof = add(new THREE.CylinderGeometry(0.8, 0.8, 2.2, 16, 1, false, 0, Math.PI), body, 0, 2.3, 0, carriage); roof.rotation.z = Math.PI / 2; roof.scale.set(1, 1, 0.45);
  for (const x of [-0.6, 0.6]) { const w = box(0.55, 0.5, 0.02, lit({ color: "#f2e0a0" }), x, 1.75, 0.76, carriage); w.castShadow = false; }
  // the door (hinged on its left edge), with a gold N
  door.position.set(-0.3, 1.4, 0.77); carriage.add(door);
  box(0.6, 1.1, 0.05, body, 0.3, 0, 0, door);
  const n = add(new THREE.CircleGeometry(0.16, 20), lit({ map: clampTex(ctex(64, 64, (g, w, h) => { g.fillStyle = "#d8b040"; g.beginPath(); g.arc(32, 32, 31, 0, 7); g.fill(); g.fillStyle = "#24408a"; g.font = "bold 40px Georgia"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("N", 32, 34); })) }), 0.3, -0.15, 0.03, door); n.castShadow = false;
  for (const [x, z, r] of [[-0.75, 0.8, 0.62], [0.85, 0.8, 0.5], [-0.75, -0.8, 0.62], [0.85, -0.8, 0.5]]) { const w = add(new THREE.TorusGeometry(r, 0.05, 6, 24), dark, x, r, z, carriage); for (let i = 0; i < 6; i++) { const s = box(0.03, r * 2, 0.03, lit({ color: "#c8a040" }), x, r, z, carriage); s.rotation.z = i * Math.PI / 6; } void w; }
  box(0.8, 0.1, 1.2, dark, 1.5, 2.0, 0, carriage);                                 // coachman's bench
  for (let i = 0; i < 2; i++) { const t = add(new THREE.ConeGeometry(1.4, 1.8, 4), lam({ color: "#e8e0c8" }), X - 6 + i * 11, 0.9, -6); t.rotation.y = Math.PI / 4; }
}
const flagWhite = overlay(0.45, 0.5, (g, W, H) => { g.strokeStyle = "#6b4a2b"; g.lineWidth = 10; g.beginPath(); g.moveTo(30, 20); g.lineTo(30, H - 6); g.stroke(); g.fillStyle = "#ffffff"; g.strokeStyle = "#1a1a1a"; g.lineWidth = 6; g.beginPath(); g.moveTo(34, 24); g.quadraticCurveTo(W * 0.6, 10, W - 10, 30); g.lineTo(W - 16, H * 0.5); g.quadraticCurveTo(W * 0.6, H * 0.4, 34, H * 0.55); g.closePath(); g.fill(); g.stroke(); });
const tagBeat = tag("RABBITS 1 – 0 NAPOLEON", "#ffffff", 3.2, 0.5);

// ---------------- cameras ----------------
start((time, tl) => {
  const shot = tl.shot, k = tl.k, st = tl.since(shot);
  setLight("day", { sunI: 3.0 }); sun.intensity = 3.0; hemi.intensity = 0.75;
  scene.background = new THREE.Color("#a9d0f2"); scene.fog = new THREE.Fog(untone("#d8e8f0"), 40, 200);
  for (const c of people) c.visible = false;
  for (const r of rabbits) { r.m.visible = false; r.s.visible = false; }
  for (const o of [hatFly, tagFarm, tagWild, carrotB, dinnerT, flagWhite, tagBeat]) o.visible = false;
  flags.forEach((f, i) => (f.rotation.y = 0.25 * Math.sin(time * 3 + i)));
  lids.forEach(l => (l.rotation.x = 0)); door.rotation.y = 0; carriage.rotation.z = 0;
  const hop = (r, t) => Math.abs(Math.sin(t * 7 + r.r1 * 6)) * 0.35;

  let p, l;
  const napDraw = o => nap.userData.draw({ seed: 12, ...o });
  if (shot === "hook" || shot === "charge") {
    // the meadow: Napoleon at the front, a tide of rabbits leaping at him
    const hook = shot === "hook";
    nap.visible = true; const nx = hook ? 0 : lerp(0, -0.5, Math.min(1, k * 2));
    nap.position.set(nx, 0, 0);
    if (hook) {
      // frame 1: rabbits already in mid-leap all around him, hat already flying off
      napDraw({ expr: "shock", mode: "fall", nohat: true });
      hatFly.visible = true; hatFly.position.set(0.15 + st * 0.25, 2.25 + st * 0.5, 0.3); hatFly.rotation.z = st * 2.5; hatFly.quaternion.copy(camera.quaternion); hatFly.rotateZ(0.4 + st * 2.5);
      p = V(lerp(0.4, 0.3, k), 1.35, lerp(4.2, 3.7, k)); l = V(0, 1.2, -2);
      rabbits.forEach((r, i) => {
        if (i > 150) return;
        const lane = (r.r2 - 0.5) * 6, z = -14 + ((r.r3 * 16 + st * 5.5) % 16), y = hop(r, time);
        if (z > 2.4) return;
        const near = Math.max(0, z + 1.5) < 1.5 && Math.abs(lane) < 1.4;
        R(r, lane * (z > -1 ? 0.35 + r.r4 * 0.2 : 1), y + (near ? 0.6 + r.r4 * 1.0 : 0), z, y > 0.1 || near ? "leap" : "sit", lane > 0 ? -1 : 1, 1, 0);
      });
    } else {
      // a whole field of rabbits charging straight at him; he backs off, then turns and runs
      napDraw({ expr: k < 0.5 ? "nervous" : "shock", mode: k < 0.55 ? "stand" : "run", phase: (st * 2.2) % 1 });
      nap.position.x = lerp(0, 1.2, Math.max(0, (k - 0.55) / 0.45));
      p = V(lerp(1.2, 1.6, k), lerp(2.2, 2.6, k), 5.5); l = V(0, 0.8, -6);
      rabbits.forEach((r, i) => {
        const lane = (r.r2 - 0.5) * 14, z0 = -28 + r.r3 * 22, z = Math.min(z0 + st * 6.5, -0.4 - r.r4 * 1.5), y = hop(r, time);
        R(r, lane * (0.4 + 0.6 * Math.min(1, -z / 10)), y, z, y > 0.1 ? "leap" : "sit", lane > 0 ? -1 : 1, 1, 0);
      });
    }
  } else if (shot === "treaty") {
    p = V(lerp(60.15, 60.1, k), 1.6, lerp(5.0, 4.6, k)); l = V(60.1, 1.3, -1);
    nap.visible = tsar.visible = max.visible = true;
    nap.position.set(59.3, 0, 0.2); tsar.position.set(60.95, 0, -0.1); max.position.set(60.25, 0, -1.9);
    napDraw({ expr: k < 0.55 ? "stern" : "grin", prop: k < 0.55 ? "sip" : undefined, wave: k >= 0.55 ? Math.abs(Math.sin(time * 6)) : undefined });
    tsar.userData.draw({ expr: "smile", seed: 33 }); max.userData.draw({ expr: k < 0.55 ? "m_neutral" : "m_smile" });
    if (k > 0.55) {  // he dreams of a rabbit hunt
      const r = rabbits[0]; R(r, 59.05, 2.35 + 0.05 * Math.sin(time * 6), 0.35, "sit", 1, 0.9, null);
      carrotB.visible = false;
    }
  } else if (shot === "cages") {
    p = V(lerp(28.9, 28.7, k), 1.4, lerp(4.8, 4.4, k)); l = V(28.8, 0.8, -2);
    max.visible = true; max.position.set(lerp(26.8, 28.2, ease(Math.min(1, k * 2.5))), 0, 0.2);
    max.userData.draw(k < 0.4 ? { expr: "m_neutral", mode: "stroll", phase: (st * 1.3) % 1 } : { expr: "m_smile", wave: 0.5 });
    const open = Math.max(0, Math.min(1, (k - 0.35) / 0.15)); lids.forEach((ld, i) => (ld.rotation.x = open * 1.9 * Math.min(1, Math.max(0, open * 7 - i * 0.6))));
    rabbits.forEach((r, i) => {
      if (i > 90) return; const cage = i % 7, cx = 27 + (cage % 4) * 1.3 + (cage >= 4 ? 0.65 : 0), cz = -1.6 - (cage >= 4 ? 1.1 : 0);
      const out = Math.max(0, k - 0.42 - r.r1 * 0.25) * 6, y = out > 0 ? hop(r, time) : 0;
      if (out <= 0) { if (i < 21) R(r, cx - 0.3 + (i % 3) * 0.25, 0.08, cz - 0.1, "sit", 1, 0.7, null); return; }
      R(r, cx + (r.r2 - 0.5) * out * 1.6, y, cz + 0.4 + out * (0.4 + r.r3 * 0.6), y > 0.1 ? "leap" : "sit", r.r2 > 0.5 ? 1 : -1, 0.85, 0);
    });
  } else if (shot === "twist") {
    if (k < 0.38) {   // close-up on a rabbit: not wild at all
      p = V(28.6, 0.7, 1.9); l = V(28.6, 0.35, -2);
      const r = rabbits[1]; R(r, 28.6, 0, 0.2, Math.floor(time * 2) % 2 ? "sit" : "love", 1, 1.5, 0);
      tagFarm.visible = true; tagFarm.position.set(28.6, 1.12, 0.2); tagFarm.scale.setScalar(Math.min(1, st * 8) * 0.36); tagFarm.quaternion.copy(camera.quaternion);
      tagWild.visible = st > 0.9; tagWild.position.set(28.6, 0.95, 0.25); tagWild.scale.setScalar(0.32); tagFarm.visible = st <= 0.9; tagWild.quaternion.copy(camera.quaternion);
      // a farmer's feeding bucket behind, for the joke
    } else {          // ...they look at Napoleon and see the guy bringing dinner
      p = V(0.2, 1.4, 3.8); l = V(0, 1.0, -2);
      nap.visible = true; nap.position.set(0, 0, -0.4); napDraw({ expr: "nervous" });
      rabbits.forEach((r, i) => { if (i > 26) return; const a = (i / 26) * Math.PI + Math.PI, rad = 0.8 + (i % 3) * 0.45; R(r, Math.cos(a) * rad * 1.3, 0, -0.4 - Math.sin(a) * rad * 0.6, i % 4 === 0 ? "love" : "sit", Math.cos(a) < 0 ? 1 : -1, 0.9, 0); });
      carrotB.visible = true; carrotB.position.set(0.55, 2.2, -0.2); carrotB.scale.setScalar(Math.min(1, (k - 0.38) * 8) * 0.8); carrotB.quaternion.copy(camera.quaternion);
      dinnerT.visible = k > 0.7; dinnerT.position.set(-0.25, 2.75, -0.2); dinnerT.scale.setScalar(Math.min(1, (k - 0.7) * 10) * 0.7); dinnerT.quaternion.copy(camera.quaternion);
    }
  } else if (shot === "carriage") {
    p = V(lerp(89.6, 89.9, k), 1.6, 5.4); l = V(90, 1.3, -1);
    const run = Math.min(1, k / 0.4);
    nap.visible = run < 1; nap.position.set(lerp(87.2, 89.8, run), 0, 0.8); napDraw({ expr: "shock", mode: "run", phase: (st * 2.4) % 1, nohat: true });
    door.rotation.y = run < 1 ? -1.2 : k < 0.5 ? -1.2 * (1 - (k - 0.4) * 10) : 0;
    if (k > 0.45) carriage.rotation.z = 0.03 * Math.sin(time * 25);
    rabbits.forEach((r, i) => {
      if (i > 60) return; const t = Math.max(0, st - 0.3 - r.r1 * 1.2), y = hop(r, time);
      const x = 86 + t * 3.0 + r.r3 * 0.6, z = 0.4 + (r.r2 - 0.5) * 1.8;
      if (x > 89.4 && k > 0.5) {  // ...they get in through the windows
        if (i < 10) R(r, 89.4 + (i % 2) * 1.2 + (r.r4 - 0.5) * 0.2, 1.45 + 0.1 * Math.abs(Math.sin(time * 9 + i)), 0.4, "leap", 1, 0.7, null);
        return;
      }
      R(r, Math.min(x, 89.6), y, z, y > 0.1 ? "leap" : "sit", 1, 0.9, 0);
    });
  } else if (shot === "loop") {
    // inside view: Napoleon slumped in the carriage window, rabbits all over him, one waving a white flag
    p = V(90.05, 1.4, 4.6); l = V(90.05, 1.15, -1);
    nap.visible = true; nap.position.set(89.95, 0.0, 1.25); napDraw({ expr: "nervous", nohat: true, mode: "sit" });
    door.rotation.y = -1.3;
    // on his head, on each shoulder, in his lap, and a crowd at his feet
    const spots = [[0.0, 0.86, 1.3], [-0.3, 0.6, 1.4], [0.3, 0.6, 1.4], [-0.12, 0.28, 1.6], [0.22, 0.28, 1.6], [-0.7, 0.0, 1.7], [0.75, 0.0, 1.7], [-0.4, 0.0, 2.1], [0.5, 0.0, 2.1], [0.05, 0.0, 2.3]];
    spots.forEach(([dx, y, z], i) => { const r = rabbits[i]; R(r, 89.95 + dx, y + 0.03 * Math.abs(Math.sin(time * 6 + i)), z, i % 3 === 0 ? "love" : "sit", dx < 0 ? 1 : -1, 0.6, y < 0.1 ? 0 : null); });
    flagWhite.visible = true; flagWhite.position.set(90.15, 1.3, 1.32); flagWhite.quaternion.copy(camera.quaternion); flagWhite.rotateZ(0.2 * Math.sin(time * 8));
    tagBeat.visible = k > 0.45; tagBeat.position.set(90.05, 2.2, 1.3); tagBeat.scale.setScalar(Math.min(1, (k - 0.45) * 10) * 0.45); tagBeat.quaternion.copy(camera.quaternion);
  }
  camera.position.copy(p); camera.lookAt(l);
  // keep the camera-facing quads facing the final camera
  for (const r of rabbits) if (r.m.visible) r.m.quaternion.copy(camera.quaternion);

  people.forEach((c, i) => { if (c.visible) c.children[0].position.y = (CARD_H / 2 - CARD_H * 0.025) * (c === nap ? 0.86 : 1) + 0.012 * Math.sin(time * 3 + i * 1.7); });
  for (const c of people) if (c.visible) faceCamera(c);
  if (look.bokeh) look.bokeh.uniforms.focus.value = camera.position.distanceTo(l);
  aimSun(-40, 48, V(camera.position.x, 0, -2), 60);
});
