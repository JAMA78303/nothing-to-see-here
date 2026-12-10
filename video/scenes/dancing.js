// "The Dancing Plague of 1518" (Strasbourg), in the 2D-characters-in-a-3D-world style.
// Sets along x: the STREET at 0 (half-timbered houses, the cathedral spire), the STAGE square at 40, the mountain SHRINE at 80,
// a modern LAB at 120 for the ending.
import { THREE, scene, camera, sun, hemi, V, ease, lerp, start } from "./kit.js";
import { Pen, bodyFront } from "./vendor/toon.js";
import { cardShade } from "./vendor/cardshade.js";
import { setupStyle, setLight, aimSun, ctex, lam, lit, add, box, makeCard, makeMax, faceCamera, look, untone, maxHair, MAX, CREAM, NOINK, CARD_W, CARD_H } from "./style2kit.js";

setupStyle({ ink: { widthNear: 4.2, widthFar: 2.8 }, blur: { aperture: 0.0024, maxblur: 0.007 } });
const rnd = (() => { let s = 91; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const T = (o, opts = {}, sc = 1, extra = null) => makeCard({ ...o, skin: o.skin ?? CREAM }, { mode: "stand", expr: "neutral", ...opts }, extra, sc);
const clampTex = t => { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
const overlay = (w, h, draw) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: clampTex(ctex(512, Math.round(512 * h / w), draw)), transparent: true, depthTest: false })); m.layers.set(NOINK); m.renderOrder = 20; scene.add(m); return m; };
const tag = (text, bg, w = 2.1, h = 0.55, fg = "#1a1a1a") => overlay(w, h, (g, W, H) => { g.fillStyle = bg; g.strokeStyle = "#1a1a1a"; g.lineWidth = 10; g.beginPath(); g.roundRect(6, 6, W - 12, H - 12, 30); g.fill(); g.stroke(); g.fillStyle = fg; g.font = `900 ${Math.round(H * 0.46)}px Arial Black, Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, W / 2, H / 2 + 3); });
const face = o => o;

// ---------------- dancers: 8 pre-drawn dance frames per outfit, swapped on a card (fast for a big crowd) ----------------
const SK = ["#f6f1e6", "#f5c9a0", "#ecd0b6", "#c99067"];
const TUNICS = ["#8a4a3a", "#4a6a3a", "#3a5a8a", "#9a7a3a", "#6a3a6a", "#5a5a5a", "#a85a2a", "#2f6a6a"];
const OUTFITS = [...Array(12)].map((_, i) => i % 2
  ? { jacket: TUNICS[i % 8], pants: "#4a3a2a", boots: "#3a2a1a", skin: SK[i % 4], hat: "bonnet", dress: ["#a8503a", "#5a7a9a", "#c8a050", "#7a5a8a"][i % 4] }
  : { jacket: TUNICS[i % 8], pants: ["#5a4a3a", "#3a3a4a", "#6a5a3a"][i % 3], boots: "#3a2a1a", skin: SK[(i + 1) % 4], hat: i % 4 === 0 ? "cap" : null, cap: "#6a3a2a", hair: ["#3a2a1a", "#8a5a2a", "#c8a060"][i % 3] });
const EXPRS = ["nervous", "shock", "dazed", "nervous"];
const dTex = (outfit, phase, expr, seed, extra) => {
  const cv = document.createElement("canvas"); cv.width = 300; cv.height = 500; const g = cv.getContext("2d"); g.scale(0.5, 0.5);
  const p = new Pen(g); bodyFront(p, { ...outfit }, { mode: "dance", phase, expr, seed, facing: 0 }); if (extra) extra(p, {});
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const PH = 8;
const DANCE = OUTFITS.map((o, i) => [...Array(PH)].map((_, k) => dTex(o, k / PH, EXPRS[i % 4], 200 + i)));
const DGEO = new THREE.PlaneGeometry(CARD_W, CARD_H); DGEO.translate(0, CARD_H / 2 - CARD_H * 0.025, 0);
const blobM = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false });
const crowd = [...Array(60)].map((_, i) => {
  const mat = cardShade(new THREE.MeshLambertMaterial({ map: DANCE[i % 12][0], alphaTest: 0.5, side: THREE.DoubleSide }));
  const m = new THREE.Mesh(DGEO, mat); m.layers.set(NOINK); m.castShadow = true; scene.add(m);
  const b = new THREE.Mesh(new THREE.CircleGeometry(0.4, 20), blobM); b.rotation.x = -Math.PI / 2; b.scale.y = 0.45; b.layers.set(NOINK); scene.add(b);
  return { m, b, o: i % 12, sp: 1.4 + rnd() * 0.8, off: rnd(), r1: rnd(), r2: rnd() };
});
// place a crowd dancer: x, z, and pose ("dance" | "flop": lying on its back, legs still going)
const D = (d, x, z, time, pose = "dance", sc = 1) => {
  d.m.visible = d.b.visible = true; const f = Math.floor(((time * d.sp + d.off) % 1) * PH);
  d.m.material.map = DANCE[d.o][f]; d.m.scale.set(sc, sc, 1);
  if (pose === "flop") { d.m.position.set(x, 0.08, z); d.m.rotation.set(-1.25, 0, Math.PI / 2 * (d.r1 < 0.5 ? 1 : -1)); }
  else { d.m.position.set(x, 0.05 * Math.abs(Math.sin((time * d.sp + d.off) * Math.PI * 2)), z); d.m.rotation.set(0, Math.atan2(camera.position.x - x, camera.position.z - z), 0); }
  d.b.position.set(x, 0.012, z);
};

// ---------------- Max: a townsman whose legs won't stop ----------------
const MAXO = { ...MAX, jacket: "#7a5a3a", pants: "#4a3a2a", boots: "#3a2a1a" };
const maxDance = [...Array(PH)].map((_, k) => dTex(MAXO, k / PH, "m_shock", 4, (p) => maxHair(p, MAX.hair, 4, 0)));
const maxDanceW = [...Array(PH)].map((_, k) => dTex(MAXO, k / PH, "m_worried", 4, (p) => maxHair(p, MAX.hair, 4, 0)));
const maxCard = (() => {
  const mat = cardShade(new THREE.MeshLambertMaterial({ map: maxDance[0], alphaTest: 0.5, side: THREE.DoubleSide }));
  const m = new THREE.Mesh(DGEO, mat); m.layers.set(NOINK); m.castShadow = true; scene.add(m);
  const b = new THREE.Mesh(new THREE.CircleGeometry(0.4, 20), blobM); b.rotation.x = -Math.PI / 2; b.scale.y = 0.45; b.layers.set(NOINK); scene.add(b);
  return { m, b };
})();
const maxStill = makeMax({}, MAXO);

// the woman who started it, and the onlookers
const TROF = { jacket: "#8a3a3a", pants: "#4a3a2a", boots: "#3a2a1a", skin: "#f5c9a0", hat: "bonnet", dress: "#b84a3a" };
const trofD = [...Array(PH)].map((_, k) => dTex(TROF, k / PH, "dazed", 31));
const trof = (() => { const mat = cardShade(new THREE.MeshLambertMaterial({ map: trofD[0], alphaTest: 0.5, side: THREE.DoubleSide })); const m = new THREE.Mesh(DGEO, mat); m.layers.set(NOINK); m.castShadow = true; scene.add(m); return m; })();
const DOC = { jacket: "#7a1a2a", pants: "#1a1a22", boots: "#1a1a1a", hat: "cap", cap: "#1a1a22", dress: "#7a1a2a", moustache: "#d8d4c8" };
const doctors = [0, 1].map(i => T({ ...DOC, moustache: i ? "#5a3a20" : "#d8d4c8" }, { expr: "stern", seed: 60 + i }));
const band = [0, 1, 2].map(i => T({ jacket: ["#c8a040", "#3a6a3a", "#8a3a6a"][i], pants: "#3a2a1a", boots: "#3a2a1a", hat: "cap", cap: ["#8a2a2a", "#2a4a2a", "#4a2a4a"][i] }, { expr: "grin", seed: 70 + i }));
const LABC = { jacket: "#f2f2f2", pants: "#3a4a6a", boots: "#2a2a2a", hat: null };
const scientists = [0, 1].map(i => T({ ...LABC, skin: SK[i * 3], moustache: i ? undefined : "#5a3a20", hair: i ? "#1a1a1a" : "#8a6a3a" }, { expr: "nervous", seed: 80 + i }));
const people = [maxStill, ...doctors, ...band, ...scientists];

// ---------------- the STREET at x 0 ----------------
const timber = (w, h, wall, seed) => ctex(256, Math.round(256 * h / w), (g, W, H) => {
  g.fillStyle = wall; g.fillRect(0, 0, W, H); g.strokeStyle = "#4a2e1c"; g.lineWidth = 9;
  for (let y = 0; y <= H; y += H / 3) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  for (let x = 0; x <= W; x += W / 4) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  for (let i = 0; i < 4; i++) { const x = i * W / 4, y = (seed + i) % 3 * H / 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + W / 4, y + H / 3); g.moveTo(x + W / 4, y); g.lineTo(x, y + H / 3); g.stroke(); }
  for (let i = 0; i < 2; i++) { const x = W * (0.2 + i * 0.45), y = H * 0.45; g.fillStyle = "#2a3a4a"; g.fillRect(x, y, W * 0.18, H * 0.16); g.strokeStyle = "#4a2e1c"; g.lineWidth = 6; g.strokeRect(x, y, W * 0.18, H * 0.16); g.lineWidth = 9; }
});
function house(x, z, w, h, d, rotY, seed) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; scene.add(g);
  const wall = ["#efe2c4", "#f2d8b0", "#e8d0c0", "#f0e6cc", "#e6d6a8"][seed % 5];
  const front = lam({ map: timber(w, h, wall, seed) }), plain = lam({ color: wall });
  box(w, h, d, [plain, plain, plain, plain, front, plain], 0, h / 2, 0, g);
  const roof = add(new THREE.CylinderGeometry(0.05, w * 0.72, h * 0.75, 4, 1), lam({ color: ["#9a3a2a", "#7a3a2a", "#8a4a32"][seed % 3] }), 0, h + h * 0.36, 0, g);
  roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, d / w);
  box(0.8, 1.6, 0.06, lam({ color: "#4a2e1c" }), -w * 0.25, 0.8, d / 2 + 0.03, g);
  return g;
}
{
  const cob = lam({ map: ctex(256, 256, (g, w, h) => { g.fillStyle = "#8a7a62"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 20) for (let x = (y / 20) % 2 * 12; x < w; x += 24) { g.fillStyle = `rgb(${165 + rnd() * 30},${145 + rnd() * 25},${110 + rnd() * 20})`; g.beginPath(); g.ellipse(x, y, 10, 8, 0, 0, 7); g.fill(); } }, 30, 30) });
  const ground = add(new THREE.PlaneGeometry(260, 120), cob, 60, 0, -10); ground.rotation.x = -Math.PI / 2;
  // two rows of houses facing each other along the street (the street runs into the distance along -z)
  for (let i = 0; i < 9; i++) {
    house(-4.6, 2 - i * 4.2, 4, 6 + (i % 3) * 1.2, 4, Math.PI / 2, i);
    house(4.6, 2 - i * 4.2 - 1, 4, 6.4 + ((i + 1) % 3) * 1.1, 4, -Math.PI / 2, i + 2);
  }
  // the cathedral spire at the end of the street
  const st = lam({ color: "#b8684e" });
  box(8, 22, 6, st, 0, 11, -52); box(4.4, 14, 4.4, st, -1.5, 29, -52);
  const sp = add(new THREE.ConeGeometry(2.6, 18, 8), st, -1.5, 45, -52); void sp;
  const rose = add(new THREE.CircleGeometry(1.8, 24), lam({ color: "#4a3a6a" }), 0, 14, -48.9); rose.castShadow = false;
}
// window onlookers in the start shot
const lookers = [0, 1, 2].map(i => T({ jacket: TUNICS[i + 3], pants: "#4a3a2a", boots: "#3a2a1a", skin: SK[i], hat: i === 1 ? "bonnet" : null, dress: i === 1 ? "#5a7a9a" : undefined, hair: "#3a2a1a" }, { expr: "shock", seed: 40 + i }, 0.8));
lookers.forEach(c => (c.userData.sc = 0.8));
people.push(...lookers);
const counter = [tag("1 DANCER", "#ffffff", 2.0, 0.55), tag("34 DANCERS", "#ffd44a", 2.2, 0.55), tag("~400 DANCERS", "#ff7a6a", 2.5, 0.6)];
const days = [tag("DAY 1", "#ffffff", 1.2, 0.45), tag("DAY 3", "#ffffff", 1.2, 0.45), tag("DAY 6", "#ffd44a", 1.2, 0.45)];

// ---------------- the STAGE square at x 40 ----------------
const drum = new THREE.Group(), horn = new THREE.Group(), lute = new THREE.Group();
{
  const X = 40;
  for (let i = 0; i < 4; i++) house(X - 9 + i * 6, -9, 5.6, 6 + (i % 2) * 1.4, 4, 0, i + 5);
  const plank = lam({ map: ctex(256, 128, (g, w, h) => { g.fillStyle = "#9a6a3a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#6a4422"; g.lineWidth = 4; for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }, 2, 2) });
  box(7, 0.6, 4, plank, X, 0.3, -3.5);                                                        // the stage
  box(3.2, 0.6, 1.2, plank, X - 0.7, 0.9, -5.0);                                              // the band's riser
  for (let i = 0; i < 4; i++) box(0.5, 0.3, 0.6, plank, X - 1 + i * 0.01, 0.15, -1.2 + i * 0.0);
  const banner = add(new THREE.PlaneGeometry(4.2, 0.8), lam({ map: clampTex(ctex(420, 80, (g, w, h) => { g.fillStyle = "#c8a040"; g.fillRect(0, 0, w, h); g.fillStyle = "#6a2a1a"; g.font = "bold 46px Georgia"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("KEEP DANCING", w / 2, h / 2 + 3); })) }), X, 3.6, -5.4);
  banner.castShadow = false;
  for (const x of [X - 2.2, X + 2.2]) box(0.12, 4, 0.12, lam({ color: "#5a3a22" }), x, 2, -5.4);
  scene.add(drum, horn, lute);
  const dr = add(new THREE.CylinderGeometry(0.32, 0.32, 0.45, 16), lam({ color: "#c84a3a" }), 0, 0, 0, drum); dr.rotation.x = 0.2;
  add(new THREE.CylinderGeometry(0.33, 0.33, 0.04, 16), lam({ color: "#f2e8d0" }), 0, 0.23, 0.04, drum);
  const hn = add(new THREE.ConeGeometry(0.12, 0.7, 12, 1, true), lam({ color: "#d8b040", side: THREE.DoubleSide }), 0, 0, 0, horn); hn.rotation.z = Math.PI / 2;
  const lb = add(new THREE.SphereGeometry(0.22, 14, 10), lam({ color: "#b07a3a" }), 0, 0, 0, lute); lb.scale.set(1.1, 1, 0.45);
  const ln = box(0.5, 0.06, 0.04, lam({ color: "#6a4422" }), 0.38, 0.06, 0, lute); ln.rotation.z = 0.3;
}
const notes = [...Array(6)].map(() => overlay(0.3, 0.38, (g, W, H) => { g.fillStyle = "#1a1a1a"; g.beginPath(); g.ellipse(W * 0.35, H * 0.78, W * 0.22, H * 0.13, -0.4, 0, 7); g.fill(); g.fillRect(W * 0.52, H * 0.1, W * 0.08, H * 0.68); g.fillRect(W * 0.52, H * 0.1, W * 0.32, H * 0.1); }));
const tagCure = tag("CURE: MORE DANCING", "#9ad46a", 3.0, 0.55);

// ---------------- the mountain SHRINE at x 80 ----------------
{
  const X = 80;
  const hill = add(new THREE.SphereGeometry(30, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lam({ color: "#5f8a4a" }), X, -24, -26); hill.scale.set(1.4, 1, 1);
  for (let i = 0; i < 5; i++) { const m = add(new THREE.ConeGeometry(16 + rnd() * 8, 30 + rnd() * 10, 6), lam({ color: "#7a8aa0" }), X - 40 + i * 20, 12, -90); add(new THREE.ConeGeometry(5, 7, 6), lam({ color: "#f2f4f6" }), m.position.x, 12 + m.geometry.parameters.height / 2 - 3, -90); }
  for (let i = 0; i < 18; i++) { const x = X - 14 + rnd() * 28, z = -6 - rnd() * 12; if (Math.abs(x - X) < 3 && z > -9) continue; const s = 0.8 + rnd() * 0.6; add(new THREE.ConeGeometry(0.9 * s, 3.2 * s, 8), lam({ color: "#2f5a36" }), x, 1.6 * s, z); }
  const stone = lam({ color: "#c8bca8" });
  box(3.4, 3, 4, stone, X, 1.5, -6); const rf = add(new THREE.CylinderGeometry(0.05, 2.6, 1.8, 4), lam({ color: "#6a4a3a" }), X, 3.9, -6); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 1.15);
  box(0.12, 0.9, 0.12, lam({ color: "#c9a040" }), X, 5.2, -4.2); box(0.5, 0.12, 0.12, lam({ color: "#c9a040" }), X, 5.35, -4.2);
  box(1.0, 1.8, 0.05, lam({ color: "#4a2e1c" }), X, 0.9, -3.98);
  const grass = add(new THREE.PlaneGeometry(40, 20), lam({ color: "#6a9a4a" }), X, 0.01, -2); grass.rotation.x = -Math.PI / 2;
}
// a pile of little red shoes by the door
const shoes = [];
for (let i = 0; i < 12; i++) { const g = new THREE.Group(); g.position.set(79.3 + (i % 6) * 0.26, Math.floor(i / 6) * 0.09, 0.1 + (i % 2) * 0.18); g.rotation.y = rnd() * 1.2 - 0.6; scene.add(g); const red = lam({ color: "#d8303a" }); box(0.26, 0.07, 0.11, red, 0, 0.035, 0, g); box(0.1, 0.1, 0.11, red, -0.08, 0.08, 0, g); add(new THREE.SphereGeometry(0.055, 8, 6), red, 0.1, 0.06, 0, g); shoes.push(g); }
const tagStop = tag("...STOPPED", "#ffffff", 2.0, 0.55);

// ---------------- the LAB at x 120 (today) ----------------
{
  const X = 120;
  const fl = add(new THREE.PlaneGeometry(12, 8), lit({ color: "#d8dce2" }), X, 0.02, 0); fl.rotation.x = -Math.PI / 2;
  box(12, 4, 0.2, lit({ color: "#eef2f4" }), X, 2, -3);
  const board = add(new THREE.PlaneGeometry(3.6, 2.0), lit({ map: clampTex(ctex(720, 400, (g, w, h) => {
    g.fillStyle = "#fbfbf8"; g.fillRect(0, 0, w, h); g.strokeStyle = "#8a8a8a"; g.lineWidth = 12; g.strokeRect(0, 0, w, h);
    g.fillStyle = "#c8303a"; g.font = "900 120px Arial Black, Arial"; g.textAlign = "center"; g.fillText("WHY??", w / 2, 150);
    g.fillStyle = "#2a4a8a"; g.font = "bold 34px Arial"; g.textAlign = "left";
    g.fillText("stress?  hunger?", 40, 240); g.fillText("mass hysteria?", 40, 290); g.fillText("bad bread?", 400, 240); g.fillText("???", 470, 330);
    g.strokeStyle = "#2a4a8a"; g.lineWidth = 5; for (const [a, b, c, d] of [[300, 228, 395, 228], [250, 278, 470, 315]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
  })) }), X, 2.1, -2.88);
  board.castShadow = false;
  box(2, 0.9, 0.8, lit({ color: "#b8bcc4" }), X + 2.6, 0.45, -1.8);
  const dancerPic = add(new THREE.PlaneGeometry(0.6, 1.0), new THREE.MeshBasicMaterial({ map: DANCE[0][2], transparent: true }), X - 2.4, 1.8, -2.86); dancerPic.castShadow = false;
}
const qmarks = [...Array(5)].map(() => overlay(0.35, 0.5, (g, W, H) => { g.fillStyle = "#ffd44a"; g.strokeStyle = "#1a1a1a"; g.lineWidth = 8; g.font = `900 ${H * 0.9}px Arial Black, Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.strokeText("?", W / 2, H / 2); g.fillText("?", W / 2, H / 2); }));

// ---------------- the shots ----------------
const hideAll = () => {
  for (const c of people) c.visible = false; for (const d of crowd) d.m.visible = d.b.visible = false;
  maxCard.m.visible = maxCard.b.visible = false; trof.visible = false;
  for (const o of [...counter, ...days, ...notes, tagCure, tagStop, ...qmarks, drum, horn, lute]) o.visible = false;
};
const dancer = (m, texs, x, z, time, sp = 1.8) => { m.visible = true; m.material.map = texs[Math.floor((time * sp % 1) * PH)]; m.position.set(x, 0.05 * Math.abs(Math.sin(time * sp * Math.PI * 2)), z); m.rotation.set(0, Math.atan2(camera.position.x - x, camera.position.z - z), 0); };
const pop = (o, x, y, z, k0, k, s = 1) => { o.visible = k > k0; o.position.set(x, y, z); o.scale.setScalar(Math.min(1, (k - k0) * 10) * s); o.quaternion.copy(camera.quaternion); };

start((time, tl) => {
  const shot = tl.shot, k = tl.k, st = tl.since(shot);
  const lab = shot === "loop";
  setLight(shot === "shrine" ? "golden" : "day", { sunI: 3.0 }); sun.intensity = 3.0; hemi.intensity = lab ? 1.1 : 0.75;
  scene.background = new THREE.Color(shot === "shrine" ? "#f2c08a" : "#a9cdf0"); scene.fog = new THREE.Fog(untone(shot === "shrine" ? "#f0c898" : "#d6e4ee"), 40, 220);
  hideAll();
  let p, l;
  if (shot === "hook" || shot === "worse") {
    // the packed street: everyone dancing, Max in the middle with a face that says "help"
    p = V(lerp(0.3, 0.1, k), 1.6, lerp(5.6, 5.1, k)); l = V(0, 1.3, -4);
    const worse = shot === "worse";
    crowd.forEach((d, i) => {
      const row = Math.floor(i / 6), col = i % 6, x = -2.6 + col * 1.05 + (row % 2) * 0.5 + (d.r1 - 0.5) * 0.3, z = -0.6 - row * 1.4 - d.r2 * 0.5;
      if (Math.abs(x) < 0.6 && row < 1) return;
      const flop = worse && k > 0.45 && (i % 3 === 0) && row < 6;
      D(d, x, z, time, flop ? "flop" : "dance");
    });
    if (worse && k > 0.45) { maxCard.m.material.map = maxDanceW[Math.floor((time * 1.2 % 1) * PH)]; }
    dancer(maxCard.m, worse ? maxDanceW : maxDance, 0, 0.4, time, worse ? 1.2 : 2.0); maxCard.b.visible = true; maxCard.b.position.set(0, 0.012, 0.4);
    if (worse && k > 0.45) { const m = maxCard.m; m.position.set(0.2, 0.1, -0.1); m.rotation.set(-1.15, 0, Math.PI / 2); maxCard.b.visible = false; }
  } else if (shot === "start") {
    // one woman dancing alone in the street, neighbours staring from their doors
    p = V(lerp(0.2, 0.0, k), 1.45, lerp(5.0, 4.4, k)); l = V(0, 1.3, -3);
    dancer(trof, trofD, 0, -0.5, time, 1.6);
    lookers.forEach((c, i) => { c.visible = true; c.position.set([-1.35, 1.4, -1.6][i], 0, [-1.6, -2.6, -4.4][i]); c.userData.draw({ expr: "shock", seed: 40 + i }); });
    const d = k < 0.33 ? 0 : k < 0.66 ? 1 : 2; pop(days[d], 0, 2.75, -0.4, d === 0 ? 0.05 : d === 1 ? 0.33 : 0.66, k, 0.8);
  } else if (shot === "spread") {
    // the street fills up: 1 -> 34 -> ~400
    p = V(0, lerp(2.2, 4.2, ease(k)), lerp(5.5, 9.5, ease(k))); l = V(0, 0.8, -8);
    const n = k < 0.1 ? 1 : k < 0.5 ? 18 : 60;
    dancer(trof, trofD, 0, -0.5, time, 1.6);
    crowd.forEach((d, i) => { if (i >= n - 1) return; const row = Math.floor(i / 6), col = i % 6; D(d, -2.6 + col * 1.05 + (row % 2) * 0.5, -1.2 - row * 1.5 + (i % 2) * 0.4, time); });
    const c = k < 0.1 ? 0 : k < 0.5 ? 1 : 2; pop(counter[c], 0, lerp(3.0, 4.6, ease(k)), 0.5, c === 0 ? 0.0 : c === 1 ? 0.1 : 0.5, k, c === 2 ? 1.1 : 0.85);
  } else if (shot === "cure") {
    // doctors prescribe more dancing; a stage, a band, dancers on it
    if (k < 0.35) {
      p = V(40.2, 1.5, 4.9); l = V(40.2, 1.35, -1);
      doctors.forEach((c, i) => { c.visible = true; c.position.set(39.65 + i * 1.1, 0, 0.3 - i * 0.2); c.userData.draw({ expr: i ? "grin" : "stern", seed: 60 + i, prop: i ? undefined : ["hand", 0.15] }); });
      pop(tagCure, 40.2, 2.35, 0.6, 0.05, k, 0.5);
    } else {
      p = V(lerp(39.4, 39.3, k), 2.9, lerp(4.6, 4.1, k)); l = V(39.3, 2.1, -4);
      band.forEach((c, i) => { c.visible = true; c.position.set(38.55 + i * 0.75, 1.2, -5.0); c.userData.draw({ expr: "grin", seed: 70 + i, mode: "march", phase: (time * 1.8 + i * 0.3) % 1 }); });
      drum.visible = horn.visible = lute.visible = true; drum.position.set(38.55, 2.15, -4.6); horn.position.set(39.55, 2.95, -4.6); lute.position.set(40.05, 2.35, -4.6);
      drum.rotation.x = 0.2 + 0.05 * Math.sin(time * 20);
      crowd.forEach((d, i) => { if (i > 9) return; const onStage = i < 4; if (!onStage && (i - 4) % 3 === 1) return; D(d, onStage ? 38.25 + i * 0.7 : 37.6 + (i - 4) * 0.7, onStage ? -2.8 : -1.5, time, "dance", onStage ? 1 : 0.95); if (onStage) { d.m.position.y += 0.6; d.b.position.y = 0.612; } });
      notes.forEach((n, i) => { const u = (time * 0.6 + i / 6) % 1; n.visible = true; n.position.set(38.3 + i * 0.3 + 0.3 * Math.sin(time * 2 + i), 3.3 + u * 1.2, -4.4); n.quaternion.copy(camera.quaternion); n.scale.setScalar(0.8 * (1 - u * 0.5)); });
    }
  } else if (shot === "shrine") {
    // the mountain shrine: dancers in red shoes slow... and stop
    p = V(lerp(80.6, 80.3, k), 1.7, lerp(5.6, 5.0, k)); l = V(80, 1.5, -4);
    const stop = k > 0.6;
    crowd.forEach((d, i) => {
      if (i > 7) return; const x = 78.9 + (i % 4) * 0.75, z = -1.4 - Math.floor(i / 4) * 1.0;
      if (stop) { d.m.visible = d.b.visible = true; d.m.material.map = DANCE[d.o][0]; d.m.position.set(x, 0, z); d.m.rotation.set(0, Math.atan2(camera.position.x - x, camera.position.z - z), 0); d.b.position.set(x, 0.012, z); }
      else D(d, x, z, time * (1 - k * 0.8));
    });
    maxCard.m.visible = false; maxStill.visible = true; maxStill.position.set(80.6, 0, 0.9);
    maxStill.userData.draw(stop ? { expr: "m_happy" } : { expr: "m_worried", mode: "march", phase: (time * 1.5) % 1 });
    pop(tagStop, 80.2, 3.0, 0.4, 0.62, k, 0.62);
  } else if (lab) {
    // today: two scientists, a board full of question marks
    p = V(lerp(120.1, 120.0, k), 1.7, lerp(6.0, 5.5, k)); l = V(120, 1.7, -2);
    scientists.forEach((c, i) => { c.visible = true; c.position.set(119.35 + i * 1.3, 0, 0.4); c.userData.draw({ expr: k > 0.5 && i ? "shock" : "nervous", seed: 80 + i, prop: i ? undefined : ["hand", 0.3] }); });
    qmarks.forEach((q, i) => { q.visible = true; q.position.set(118.6 + i * 0.7, 3.2 + 0.12 * Math.sin(time * 3 + i), 0.2); q.quaternion.copy(camera.quaternion); q.scale.setScalar(Math.min(1, st * 3 - i * 0.2) > 0 ? Math.min(1, st * 3 - i * 0.2) : 0); });
  }
  camera.position.copy(p); camera.lookAt(l);
  // turn every standing dancer card toward the camera as it is THIS frame
  for (const m of [...crowd.map(d => d.m), maxCard.m, trof]) if (m.visible && m.rotation.x === 0) m.rotation.y = Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z);
  people.forEach((c, i) => { if (c.visible) c.children[0].position.y = (CARD_H / 2 - CARD_H * 0.025) * (c.userData.sc ?? 1) + 0.012 * Math.sin(time * 3 + i * 1.7); });
  for (const c of people) if (c.visible) faceCamera(c);
  if (look.bokeh) look.bokeh.uniforms.focus.value = camera.position.distanceTo(l);
  aimSun(shot === "shrine" ? 140 : -40, shot === "shrine" ? 25 : 50, V(camera.position.x, 0, -2), 60);
});
