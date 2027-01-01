/*
 * The landing page: a little house built into a hill.
 * Outside: a foggy night, a round door. Click it to go in.
 * Inside: a round room with two bookshelves that link to the shelf pages.
 *
 * Everything is built from code (no 3D model files). Three.js is vendored
 * in /vendor so the site has no CDN dependency.
 */
import * as THREE from "./vendor/three.module.min.js";

// ── shelves shown inside (edit labels / links / colors here) ──────────────
const SHELVES = [
  { name: "Nihal's Bookshelf", href: "bookshelf/", x: -1.75,
    featured: ["#1d2a44", "#ece6d6", "#2e3b2a"] },   // Technological Republic, Zero to One, Stranger in the Woods
  { name: "Jasmine's Bookshelf", href: "jasmine-bookshelf/", x: 1.75,
    featured: ["#6e2a24"] },                          // Stoner
];

// ── basics ────────────────────────────────────────────────────────────────
const canvas = document.getElementById("scene");
const veil = document.getElementById("veil");
const hint = document.getElementById("hint");
const hintName = document.getElementById("hintName");
const hintText = document.getElementById("hintText");
const introLine = document.getElementById("introLine");
const outsideBtn = document.getElementById("outside");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const SPEED = reduceMotion ? 0.25 : 1; // scales durations

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch (e) {
  document.documentElement.classList.add("nogl");
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

// seeded random + value noise
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const sm = (t) => t * t * (3 - 2 * t);
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const h = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return L(
    L(L(h(0, 0, 0), h(1, 0, 0), xf), L(h(0, 1, 0), h(1, 1, 0), xf), yf),
    L(L(h(0, 0, 1), h(1, 0, 1), xf), L(h(0, 1, 1), h(1, 1, 1), xf), yf), zf);
}
const fbm = (x, y, z) => noise3(x, y, z) * 0.6 + noise3(x * 2.1, y * 2.1, z * 2.1) * 0.3 + noise3(x * 4.3, y * 4.3, z * 4.3) * 0.1;

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
function speckle(g, w, h, n, alpha) {
  const r = rng(7);
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${alpha * r()})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
}

// ── tweens ────────────────────────────────────────────────────────────────
const tweens = [];
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function tween(dur, fn, ease = easeInOut) {
  return new Promise((res) => tweens.push({ t: 0, dur: Math.max(0.01, dur * SPEED), fn, ease, res }));
}
const wait = (s) => tween(s, () => {});
const lerp = (a, b, t) => a + (b - a) * t;
const setVeil = (o, color) => { if (color) veil.style.background = color; veil.style.opacity = o; };
const fadeVeil = (from, to, dur, color) => { if (color) veil.style.background = color; return tween(dur, (k) => setVeil(lerp(from, to, k))); };

// ══════════════════════════════════════════════════════════════════════════
//  OUTSIDE
// ══════════════════════════════════════════════════════════════════════════
const ext = new THREE.Scene();
ext.background = new THREE.Color(0x060a14);
ext.fog = new THREE.FogExp2(0x0b1120, 0.3);
const camE = new THREE.PerspectiveCamera(42, 1, 0.1, 400);

ext.add(new THREE.HemisphereLight(0x7184c4, 0x1b2414, 0.9));
const moonLight = new THREE.DirectionalLight(0xa9bcff, 1.1);
moonLight.position.set(-20, 30, 14);
ext.add(moonLight);

const FRONT = 0.6;               // z of the flat face cut into the hill
const DOOR_Y = 1.15, DOOR_R = 1.1;

const groundY = (x, z) => (fbm(x * 0.08, 0, z * 0.08) - 0.5) * 0.9 * Math.min(1, Math.abs(x) / 4 + 0.15);

// ground
{
  const g = new THREE.PlaneGeometry(260, 260, 160, 160);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, col = [];
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, groundY(x, z));
    const n = fbm(x * 0.2, 3, z * 0.2);
    c.setHSL(0.27 + n * 0.05, 0.35, 0.09 + n * 0.08);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  ext.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));
}

// the hill, with a flat face cut into the front for the door
{
  const g = new THREE.SphereGeometry(1, 160, 100);
  const pos = g.attributes.position, col = [];
  const v = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = fbm(v.x * 2.2 + 5, v.y * 2.2, v.z * 2.2);
    const r = 1 + (n - 0.5) * 0.07;
    let x = v.x * 12 * r, y = v.y * 6.2 * r, z = v.z * 9 * r - 7;
    let face = false;
    if (z > FRONT) { z = FRONT; face = true; }
    pos.setXYZ(i, x, y, z);
    if (face) {
      // earth and stone
      const s = fbm(x * 1.4, y * 1.4, 9);
      c.setHSL(0.08, 0.22, 0.13 + s * 0.12);
    } else {
      const gN = fbm(x * 0.35, y * 0.35, z * 0.35);
      c.setHSL(0.26 + gN * 0.06, 0.42, 0.1 + gN * 0.1);
    }
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  ext.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));
}

// stones set around the doorway
{
  const r = rng(11);
  const mat = new THREE.MeshStandardMaterial({ color: 0x7d7468, roughness: 0.95, flatShading: true });
  const n = 22;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.PI / 2;
    if (Math.sin(a) < -0.55) continue; // leave the threshold open
    const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2 + r() * 0.06, 0), mat);
    s.position.set(Math.cos(a) * (DOOR_R + 0.22), DOOR_Y + Math.sin(a) * (DOOR_R + 0.22), FRONT + 0.05);
    s.scale.set(1.1, 1.1, 0.55);
    s.rotation.set(r() * 3, r() * 3, r() * 3);
    ext.add(s);
  }
  // threshold step
  const step = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.14, 32, 1, false, 0, Math.PI), mat);
  step.rotation.y = -Math.PI / 2;
  step.position.set(0, 0.02, FRONT);
  ext.add(step);
}

// warm light behind the door (visible once it opens)
const doorGlow = new THREE.Mesh(
  new THREE.CircleGeometry(DOOR_R, 64),
  new THREE.MeshBasicMaterial({ color: 0xffc98a, toneMapped: false })
);
doorGlow.position.set(0, DOOR_Y, FRONT + 0.01);
ext.add(doorGlow);
const doorLight = new THREE.PointLight(0xffa24a, 0, 14, 2);
doorLight.position.set(0, DOOR_Y, FRONT + 0.7);
ext.add(doorLight);

// the round door, hinged on its left edge
const doorTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = "#2c5a47"; g.fillRect(0, 0, w, h);
  const planks = 8;
  for (let i = 0; i < planks; i++) {
    g.fillStyle = `hsl(${152 + (i % 3) * 3}, 34%, ${22 + ((i * 37) % 7)}%)`;
    g.fillRect((i * w) / planks + 2, 0, w / planks - 4, h);
  }
  speckle(g, w, h, 5000, 0.18);
  g.strokeStyle = "rgba(0,0,0,.45)"; g.lineWidth = 14;
  g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 10, 0, Math.PI * 2); g.stroke();
});
const doorMat = new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.7, emissive: 0x000000 });
const doorPivot = new THREE.Group();
doorPivot.position.set(-DOOR_R, DOOR_Y, FRONT + 0.07);
ext.add(doorPivot);
const door = new THREE.Mesh(new THREE.CylinderGeometry(DOOR_R, DOOR_R, 0.1, 72), [
  new THREE.MeshStandardMaterial({ color: 0x1e3b2f, roughness: 0.8 }), doorMat, doorMat,
]);
door.rotation.x = Math.PI / 2;
door.position.x = DOOR_R;
doorPivot.add(door);
const brass = new THREE.MeshStandardMaterial({ color: 0xd4a94e, metalness: 0.7, roughness: 0.3, emissive: 0x3a2506 });
const knob = new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 16), brass);
knob.position.set(DOOR_R, 0, 0.1);
doorPivot.add(knob);
for (const y of [0.55, -0.55]) {
  const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.03), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.6, roughness: 0.5 }));
  hinge.position.set(0.3, y, 0.06);
  doorPivot.add(hinge);
}

// round windows, lit from inside
const windowLights = [];
for (const x of [-3.2, 3.2]) {
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.5, 48), new THREE.MeshBasicMaterial({ color: 0xffb15a, toneMapped: false }));
  glass.position.set(x, 1.45, FRONT + 0.02);
  ext.add(glass);
  const frame = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.07, 12, 48), new THREE.MeshStandardMaterial({ color: 0x3b2a1c, roughness: 0.8 }));
  frame.position.copy(glass.position); frame.position.z += 0.03;
  ext.add(frame);
  for (const rot of [0, Math.PI / 2]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1, 0.045, 0.03), frame.material);
    bar.position.copy(frame.position); bar.rotation.z = rot;
    ext.add(bar);
  }
  const l = new THREE.PointLight(0xffa04a, 6, 7, 2);
  l.position.set(x, 1.45, FRONT + 0.8);
  ext.add(l);
  windowLights.push(l);
}

// lantern post beside the path
const lantern = new THREE.Group();
{
  const wood = new THREE.MeshStandardMaterial({ color: 0x24190f, roughness: 0.9 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.1, 10), wood);
  post.position.y = 1.05;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.06), wood);
  arm.position.set(-0.22, 2.0, 0);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.2), new THREE.MeshBasicMaterial({ color: 0xffc070, toneMapped: false }));
  lamp.position.set(-0.42, 1.78, 0);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.14, 4), wood);
  cap.position.set(-0.42, 1.99, 0); cap.rotation.y = Math.PI / 4;
  lantern.add(post, arm, lamp, cap);
  const l = new THREE.PointLight(0xffab55, 9, 10, 2);
  l.position.set(-0.42, 1.7, 0.1);
  lantern.add(l);
  lantern.position.set(2.2, groundY(2.2, 3.2), 3.2);
  ext.add(lantern);
}

// stepping-stone path
{
  const r = rng(5);
  const mat = new THREE.MeshStandardMaterial({ color: 0x6c665c, roughness: 1, flatShading: true });
  for (let z = FRONT + 0.9; z < 20; z += 0.85 + r() * 0.2) {
    const x = Math.sin(z * 0.35) * 0.6 + (r() - 0.5) * 0.25;
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.32 + r() * 0.12, 0.38 + r() * 0.12, 0.08, 7), mat);
    s.position.set(x, groundY(x, z) + 0.03, z);
    s.rotation.y = r() * 3;
    ext.add(s);
  }
}

// trees, bushes and a chimney
{
  const r = rng(21);
  const bark = new THREE.MeshStandardMaterial({ color: 0x2a1d14, roughness: 1 });
  const pine = new THREE.MeshStandardMaterial({ color: 0x17301f, roughness: 1, flatShading: true });
  const leaf = new THREE.MeshStandardMaterial({ color: 0x1f3a22, roughness: 1, flatShading: true });
  const addPine = (x, z, s) => {
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.18 * s, 1.2 * s, 6), bark);
    trunk.position.y = 0.6 * s; t.add(trunk);
    for (let i = 0; i < 4; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry((1.5 - i * 0.3) * s, 1.7 * s, 8), pine);
      cone.position.y = (1.4 + i * 0.9) * s; cone.rotation.y = r() * 3; t.add(cone);
    }
    t.position.set(x, groundY(x, z), z); ext.add(t);
  };
  [[-11, -1, 1.6], [-14, -9, 2.1], [10.5, -3, 1.8], [14, -11, 2.3], [-7, -17, 2.4], [7, -19, 2.6], [-19, 4, 1.9], [18, 3, 1.7], [-24, -14, 2.8], [23, -16, 2.6]]
    .forEach(([x, z, s]) => addPine(x, z, s));

  // a broad tree on top of the hill
  const top = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 2.4, 8), bark);
  trunk.position.y = 1.2; top.add(trunk);
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1 + r() * 0.6, 1), leaf);
    b.position.set((r() - 0.5) * 2.4, 2.8 + r() * 1.0, (r() - 0.5) * 2.0); top.add(b);
  }
  top.position.set(3.5, 5.2, -8); ext.add(top);

  // bushes along the face of the hill
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (4.3 + r() * 3.2), z = FRONT + 0.2 + r() * 1.4;
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45 + r() * 0.45, 1), leaf);
    b.position.set(x, groundY(x, z) + 0.2, z); b.scale.y = 0.75; ext.add(b);
  }

  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.3, 10), new THREE.MeshStandardMaterial({ color: 0x5f574d, roughness: 1, flatShading: true }));
  chimney.position.set(-3.2, 5.6, -4.8); ext.add(chimney);
}

// stars + moon
{
  const r = rng(3), pts = [];
  for (let i = 0; i < 1600; i++) {
    const u = r() * Math.PI * 2, v = Math.acos(r() * 0.95);
    pts.push(Math.cos(u) * Math.sin(v) * 180, Math.cos(v) * 180 + 10, Math.sin(u) * Math.sin(v) * 180);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  ext.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdfe6ff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85 })));
  const moon = new THREE.Mesh(new THREE.SphereGeometry(5, 32, 16), new THREE.MeshBasicMaterial({ color: 0xe9edff, fog: false }));
  moon.position.set(-55, 70, -150); ext.add(moon);
}

// fireflies
const flies = [];
const flyGeo = new THREE.BufferGeometry();
{
  const r = rng(9), pts = [];
  for (let i = 0; i < 70; i++) {
    const f = { x: (r() - 0.5) * 16, y: 0.3 + r() * 2.2, z: FRONT + 0.8 + r() * 9, p: r() * 10, s: 0.3 + r() * 0.6 };
    flies.push(f); pts.push(f.x, f.y, f.z);
  }
  flyGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  ext.add(new THREE.Points(flyGeo, new THREE.PointsMaterial({ color: 0xffe08a, size: 0.07, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })));
}

// ══════════════════════════════════════════════════════════════════════════
//  INSIDE
// ══════════════════════════════════════════════════════════════════════════
const int = new THREE.Scene();
int.background = new THREE.Color(0x120a05);
int.fog = new THREE.Fog(0x1a0f07, 9, 24);
const camI = new THREE.PerspectiveCamera(48, 1, 0.05, 100);

const ROOM_R = 7, WALL_H = 4.2;
int.add(new THREE.HemisphereLight(0xffd6a0, 0x3a2414, 0.7));

const plaster = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = "#cbb08a"; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 14000, 0.1);
}, [6, 2]);
const walls = new THREE.Mesh(new THREE.CylinderGeometry(ROOM_R, ROOM_R, WALL_H, 96, 1, true),
  new THREE.MeshStandardMaterial({ map: plaster, roughness: 0.95, side: THREE.BackSide }));
walls.position.y = WALL_H / 2;
int.add(walls);

const woodDark = new THREE.MeshStandardMaterial({ color: 0x4a2f1c, roughness: 0.8 });
const dome = new THREE.Mesh(new THREE.SphereGeometry(ROOM_R, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0x6b4a30, roughness: 0.9, side: THREE.BackSide }));
dome.scale.y = 0.42; dome.position.y = WALL_H; int.add(dome);
const ring = new THREE.Mesh(new THREE.TorusGeometry(ROOM_R - 0.05, 0.16, 10, 96), woodDark);
ring.rotation.x = Math.PI / 2; ring.position.y = WALL_H; int.add(ring);
for (let i = 0; i < 8; i++) {          // ceiling ribs
  const a = (i / 8) * Math.PI;
  const rib = new THREE.Mesh(new THREE.TorusGeometry(ROOM_R - 0.1, 0.1, 8, 48, Math.PI), woodDark);
  rib.rotation.y = a; rib.scale.y = 0.42; rib.position.y = WALL_H; int.add(rib);
}

const floorTex = canvasTex(1024, 1024, (g, w, h) => {
  const rows = 16, r = rng(4);
  for (let i = 0; i < rows; i++) {
    let x = -r() * 300;
    while (x < w) {
      const len = 180 + r() * 260;
      g.fillStyle = `hsl(${24 + r() * 8}, ${38 + r() * 12}%, ${20 + r() * 9}%)`;
      g.fillRect(x, (i * h) / rows, len, h / rows);
      g.fillStyle = "rgba(0,0,0,.5)";
      g.fillRect(x, (i * h) / rows, 2, h / rows);
      x += len;
    }
    g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, (i * h) / rows, w, 2);
  }
  speckle(g, w, h, 20000, 0.08);
}, [2, 2]);
const floor = new THREE.Mesh(new THREE.CircleGeometry(ROOM_R, 96), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.75 }));
floor.rotation.x = -Math.PI / 2; int.add(floor);

const rugTex = canvasTex(512, 512, (g, w, h) => {
  const bands = ["#4a1f1a", "#6e4028", "#3a1c18", "#86663a", "#2e1e16", "#5a2620", "#76582f", "#4a1f1a"];
  bands.forEach((c, i) => {
    g.fillStyle = c; g.beginPath(); g.arc(w / 2, h / 2, (w / 2) * (1 - i / bands.length), 0, Math.PI * 2); g.fill();
  });
  speckle(g, w, h, 9000, 0.18);
});
const rug = new THREE.Mesh(new THREE.CircleGeometry(2.6, 72), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 1 }));
rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.01, -1.6); int.add(rug);

// round window between the shelves, with the night outside
{
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.6, 48), new THREE.MeshBasicMaterial({ color: 0x24355e }));
  glass.position.set(0, 2.55, -ROOM_R + 0.06); int.add(glass);
  const frame = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.08, 12, 48), woodDark);
  frame.position.set(0, 2.55, -ROOM_R + 0.1); int.add(frame);
  for (const rot of [0, Math.PI / 2]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 0.04), woodDark);
    bar.position.copy(frame.position); bar.rotation.z = rot; int.add(bar);
  }
  const moonbeam = new THREE.PointLight(0x7f9cff, 2, 5, 2);
  moonbeam.position.set(0, 2.5, -ROOM_R + 1); int.add(moonbeam);
}

// hanging lantern + firelight from an unseen hearth
const hangLight = new THREE.PointLight(0xffb464, 30, 16, 2);
hangLight.position.set(0, 3.3, -1.2); int.add(hangLight);
{
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd08a, toneMapped: false }));
  lamp.position.copy(hangLight.position); int.add(lamp);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.6), new THREE.MeshBasicMaterial({ color: 0x111111 }));
  cord.position.set(0, 4.1, -1.2); int.add(cord);
}
const fireLight = new THREE.PointLight(0xff6a22, 18, 12, 2);
fireLight.position.set(-5.2, 0.7, 1.5); int.add(fireLight);

// bookshelves
const BOOK_COLORS = ["#6e2a24", "#1d2a44", "#2e3b2a", "#e6dcc4", "#8a6a3a", "#3d4f5c", "#5b3a4a", "#a2824f",
  "#24352f", "#7b5b3a", "#c9b48a", "#40304a", "#2b2b2b", "#8c3b2a", "#516248", "#b7a27a", "#27425a", "#6a5a3a"];

function plaqueTexture(text) {
  return canvasTex(1024, 220, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "#d9b463"); grd.addColorStop(0.5, "#b88d3e"); grd.addColorStop(1, "#8e6a2a");
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(60,40,10,.7)"; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = "#2e1f0c"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = 'italic 120px "Instrument Serif", Georgia, serif';
    g.fillText(text, w / 2, h / 2 + 6);
  });
}

const shelfGroups = [];
function buildShelf(cfg, seed) {
  const W = 2.5, H = 3.3, D = 0.42, T = 0.08, rows = 5;
  const grp = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x4d311d, roughness: 0.75, emissive: 0x000000 });
  const add = (w, h, d, x, y, z, m = wood) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); grp.add(b); return b; };
  add(T, H, D, -W / 2 + T / 2, H / 2, 0);
  add(T, H, D, W / 2 - T / 2, H / 2, 0);
  add(W + 0.12, T * 1.4, D + 0.06, 0, H, 0.01);
  add(W, 0.14, D, 0, 0.07, 0);
  add(W, H, 0.03, 0, H / 2, -D / 2 + 0.015, new THREE.MeshStandardMaterial({ color: 0x2c1b10, roughness: 0.9 }));
  const rowH = (H - 0.14 - T * 1.4) / rows;
  for (let i = 1; i < rows; i++) add(W - T * 2, 0.05, D, 0, 0.14 + i * rowH, 0);

  // books (one instanced mesh per shelf)
  const r = rng(seed);
  const books = [];
  for (let row = 0; row < rows; row++) {
    const base = 0.14 + row * rowH + (row ? 0.025 : 0);
    let x = -W / 2 + T + 0.03;
    const end = W / 2 - T - 0.03;
    const featuredRow = row === 2;
    let fi = 0;
    while (x < end - 0.06) {
      if (r() < 0.05 && x > -W / 2 + 0.4) { x += 0.12 + r() * 0.15; continue; } // a gap
      const w = 0.05 + r() * 0.06;
      if (x + w > end) break;
      const h = rowH * (0.62 + r() * 0.28);
      let color = BOOK_COLORS[Math.floor(r() * BOOK_COLORS.length)];
      // put this person's real books in the middle of the middle shelf
      if (featuredRow && fi < cfg.featured.length && x > -0.35) { color = cfg.featured[fi++]; }
      books.push({ x: x + w / 2, y: base + h / 2, w, h, d: D * (0.62 + r() * 0.2), color });
      x += w + 0.004;
    }
  }
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ roughness: 0.85, emissive: 0x000000 }), books.length);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  books.forEach((b, i) => {
    m.makeScale(b.w, b.h, b.d); m.setPosition(b.x, b.y, -D / 2 + 0.03 + b.d / 2);
    inst.setMatrixAt(i, m); inst.setColorAt(i, c.set(b.color));
  });
  grp.add(inst);

  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.41), new THREE.MeshStandardMaterial({ map: plaqueTexture(cfg.name), metalness: 0.4, roughness: 0.45, emissive: 0x000000 }));
  plaque.position.set(0, H + 0.38, 0.05); grp.add(plaque);

  // light that brightens on hover
  const spot = new THREE.SpotLight(0xffc27a, 6, 7, 0.6, 0.6, 1.5);
  spot.position.set(0, H + 1.2, 2.2); spot.target.position.set(0, H / 2, 0);
  grp.add(spot, spot.target);

  // stand against the curved back wall, facing the middle of the room
  const z = -Math.sqrt(ROOM_R * ROOM_R - cfg.x * cfg.x) + 1.0;
  grp.position.set(cfg.x * 1.02, 0, z);
  grp.rotation.y = -Math.atan2(cfg.x, -z) * 0.55;
  grp.userData = { cfg, spot, glow: [wood, inst.material, plaque.material] };
  int.add(grp);
  shelfGroups.push(grp);
}
SHELVES.forEach((s, i) => buildShelf(s, 100 + i * 17));

// a small side table with a candle, for warmth
{
  const table = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.34, 0.06, 24), woodDark);
  table.position.set(0, 0.75, -4.6); int.add(table);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.75, 8), woodDark);
  leg.position.set(0, 0.375, -4.6); int.add(leg);
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 12), new THREE.MeshStandardMaterial({ color: 0xf1e6cc, roughness: 0.6 }));
  candle.position.set(0, 0.89, -4.6); int.add(candle);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a, toneMapped: false }));
  flame.scale.y = 1.8; flame.position.set(0, 1.04, -4.6); int.add(flame);
  const cl = new THREE.PointLight(0xffa552, 3, 4, 2); cl.position.set(0, 1.15, -4.5); int.add(cl);
}

// ══════════════════════════════════════════════════════════════════════════
//  STATE + INTERACTION
// ══════════════════════════════════════════════════════════════════════════
let mode = "outside";        // outside | opening | inside | leaving
let scene = ext, camera = camE;
let hovered = null;
const mouse = new THREE.Vector2(0, 0), target = new THREE.Vector2(0, 0), ndc = new THREE.Vector2(-9, -9);
const ray = new THREE.Raycaster();

const camPosE = new THREE.Vector3(0, 1.9, 22), lookE = new THREE.Vector3(0, 1.35, 0);
const camPosI = new THREE.Vector3(0, 1.65, 4.6), lookI = new THREE.Vector3(0, 1.75, -4.5);

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  for (const c of [camE, camI]) { c.aspect = w / h; c.updateProjectionMatrix(); }
  // pull back a little on tall (phone) screens so the door / both shelves fit
  const narrow = Math.max(0, 1.1 - w / h);
  camE.fov = 42 + narrow * 22; camI.fov = 50 + narrow * 30;
  camE.updateProjectionMatrix(); camI.updateProjectionMatrix();
}
addEventListener("resize", resize); resize();

function setHint(name, text, hot) {
  hintName.textContent = name || "";
  hintText.textContent = text;
  hint.classList.toggle("hot", !!hot);
}

canvas.addEventListener("pointermove", (e) => {
  target.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ndc.copy(target);
});
canvas.addEventListener("pointerleave", () => ndc.set(-9, -9));

function pick() {
  if (ndc.x < -2) return null;
  ray.setFromCamera(ndc, camera);
  if (mode === "outside") {
    return ray.intersectObjects([door, knob], false).length ? "door" : null;
  }
  if (mode === "inside") {
    for (const g of shelfGroups) if (ray.intersectObject(g, true).length) return g;
  }
  return null;
}

canvas.addEventListener("click", (e) => {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  const hit = pick();
  if (mode === "outside" && hit === "door") openDoor();
  else if (mode === "inside" && hit) goToShelf(hit);
});

function updateHover() {
  const hit = (mode === "outside" || mode === "inside") ? pick() : null;
  if (hit === hovered) return;
  hovered = hit;
  canvas.style.cursor = hit ? "pointer" : "default";
  if (mode === "outside") {
    doorMat.emissive.setHex(hit ? 0x1a2a10 : 0x000000);
    setHint("", hit ? "[ Open the door ]" : "[ Click the door ]", !!hit);
  } else if (mode === "inside") {
    for (const g of shelfGroups) {
      const on = g === hit;
      g.userData.glow.forEach((m) => m.emissive.setHex(on ? 0x2a1806 : 0x000000));
      g.userData.spot.intensity = on ? 16 : 6;
    }
    setHint(hit ? hit.userData.cfg.name : "", hit ? "[ Click to open ]" : "[ Choose a bookshelf ]", !!hit);
  }
}

// ── transitions ───────────────────────────────────────────────────────────
async function intro() {
  setVeil(1, "#05070d");
  introLine.classList.add("show");
  fadeVeil(1, 0, 3);
  tween(7.5, (k) => { ext.fog.density = lerp(0.3, 0.034, k); });
  tween(8.5, (k) => { camPosE.z = lerp(22, 11.5, k); camPosE.y = lerp(1.9, 2.1, k); });
  await wait(3.6);
  introLine.classList.remove("show");
  await wait(2.2);
  if (mode !== "outside") return;     // they already opened the door
  setHint("", "[ Click the door ]");
  hint.classList.add("show");
}

async function openDoor() {
  mode = "opening"; hovered = null; canvas.style.cursor = "default";
  doorMat.emissive.setHex(0x000000);
  hint.classList.remove("show");
  tween(1.8, (k) => { doorPivot.rotation.y = -1.75 * k; doorLight.intensity = 22 * k; });
  await wait(0.7);
  const from = camPosE.clone();
  tween(2.4, (k) => {
    camPosE.lerpVectors(from, new THREE.Vector3(0, DOOR_Y + 0.05, FRONT + 0.6), k);
    lookE.set(0, lerp(1.35, DOOR_Y, k), lerp(0, FRONT - 2, k));
  });
  await wait(1.8);
  await fadeVeil(0, 1, 0.7, "#ffd9a0");
  enterInside();
  await fadeVeil(1, 0, 1.2);
}

function enterInside(instant) {
  scene = int; camera = camI; mode = "inside";
  camPosI.set(0, 1.65, instant ? 4.6 : 6.2);
  if (!instant) tween(2.2, (k) => { camPosI.z = lerp(6.2, 4.6, k); });
  outsideBtn.hidden = false;
  introLine.classList.remove("show");
  setHint("", "[ Choose a bookshelf ]");
  hint.classList.add("show");
  history.replaceState(null, "", "#inside");
}

async function goToShelf(g) {
  mode = "leaving"; hint.classList.remove("show"); canvas.style.cursor = "default";
  const from = camPosI.clone(), lookFrom = lookI.clone();
  const p = g.position;
  tween(1.3, (k) => {
    camPosI.lerpVectors(from, new THREE.Vector3(p.x * 0.9, 1.75, p.z + 2.4), k);
    lookI.lerpVectors(lookFrom, new THREE.Vector3(p.x, 1.7, p.z), k);
  });
  await wait(0.6);
  await fadeVeil(0, 1, 0.7, "#0a0a0a");
  location.href = g.userData.cfg.href;
}

outsideBtn.addEventListener("click", async () => {
  if (mode !== "inside") return;
  mode = "leaving"; hint.classList.remove("show");
  await fadeVeil(0, 1, 0.6, "#05070d");
  scene = ext; camera = camE; mode = "outside"; hovered = null;
  ext.fog.density = 0.034;
  doorPivot.rotation.y = 0; doorLight.intensity = 0;
  camPosE.set(0, 2.1, 11.5); lookE.set(0, 1.35, 0);
  outsideBtn.hidden = true;
  history.replaceState(null, "", location.pathname);
  setHint("", "[ Click the door ]"); hint.classList.add("show");
  await fadeVeil(1, 0, 1);
});

// coming back with the browser's back button
addEventListener("pageshow", (e) => {
  if (e.persisted && mode === "leaving") {
    tweens.length = 0;
    enterInside(true);
    setVeil(0);
  }
});

// ── loop ──────────────────────────────────────────────────────────────────
const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(0.1, clock.getDelta()), t = clock.elapsedTime;

  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    tw.t += dt;
    const k = Math.min(1, tw.t / tw.dur);
    tw.fn(tw.ease(k));
    if (k >= 1) { tweens.splice(i, 1); tw.res(); }
  }

  mouse.lerp(target, 0.04);
  updateHover();

  if (scene === ext) {
    camE.position.set(camPosE.x + mouse.x * 0.7, camPosE.y + mouse.y * 0.35, camPosE.z);
    camE.lookAt(lookE);
    const p = flyGeo.attributes.position;
    flies.forEach((f, i) => {
      p.setXYZ(i, f.x + Math.sin(t * f.s + f.p) * 0.4, f.y + Math.sin(t * f.s * 1.3 + f.p * 2) * 0.25, f.z + Math.cos(t * f.s + f.p) * 0.4);
    });
    p.needsUpdate = true;
    windowLights.forEach((l, i) => (l.intensity = 6 + Math.sin(t * 3 + i * 2) * 0.6 + Math.sin(t * 7.3 + i) * 0.4));
  } else {
    camI.position.set(camPosI.x + mouse.x * 0.45, camPosI.y + mouse.y * 0.2, camPosI.z);
    camI.lookAt(lookI);
    fireLight.intensity = 18 + Math.sin(t * 9) * 2.5 + Math.sin(t * 23) * 1.5;
  }

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// ── start ─────────────────────────────────────────────────────────────────
(async () => {
  // redraw plaques once the serif font has loaded
  try {
    await Promise.race([document.fonts.load('italic 120px "Instrument Serif"'), wait(2.5)]);
    shelfGroups.forEach((g) => {
      const m = g.userData.glow[2];
      m.map.dispose(); m.map = plaqueTexture(g.userData.cfg.name); m.needsUpdate = true;
    });
  } catch (e) {}
})();

requestAnimationFrame(frame);
if (location.hash === "#inside") { enterInside(true); fadeVeil(1, 0, 0.9, "#0a0a0a"); }
else intro();
