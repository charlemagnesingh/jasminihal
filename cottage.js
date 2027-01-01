/*
 * The landing page: a little house built into a hill.
 * Outside (this file): a foggy night, a round door. Click it to go in.
 * Inside (room.js): a round room with the bookshelves, a map, a workbench,
 * a record player and a DVD shelf, each linking to its page.
 *
 * Everything is built from code (no 3D model files). Three.js is vendored in /vendor.
 */
import * as THREE from "three";
import { EffectComposer } from "./vendor/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "./vendor/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "./vendor/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "./vendor/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "./vendor/jsm/postprocessing/ShaderPass.js";
import { RoomEnvironment } from "./vendor/jsm/environments/RoomEnvironment.js";
import { RGBELoader } from "./vendor/jsm/loaders/RGBELoader.js";
import { N8AOPass } from "./vendor/n8ao/N8AO.js";
import { manager, setAnisotropy } from "./assets.js";
import { rng, fbm, canvasTex, speckle } from "./lib.js";
import { buildRoom, setGlow } from "./room.js";

// ── basics ────────────────────────────────────────────────────────────────
const canvas = document.getElementById("scene");
const veil = document.getElementById("veil");
const hint = document.getElementById("hint");
const hintName = document.getElementById("hintName");
const hintText = document.getElementById("hintText");
const introLine = document.getElementById("introLine");
const outsideBtn = document.getElementById("outside");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const coarse = matchMedia("(pointer: coarse)").matches;
const SPEED = reduceMotion ? 0.25 : 1; // scales durations

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
} catch (e) {
  document.documentElement.classList.add("nogl");
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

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
//  INSIDE (built in room.js)
// ══════════════════════════════════════════════════════════════════════════
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
setAnisotropy(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
const loadingEl = document.getElementById("loading");
manager.onProgress = (url, n, total) => { if (loadingEl) loadingEl.textContent = `Lighting the candles… ${Math.round((n / total) * 100)}%`; };
manager.onLoad = () => loadingEl && loadingEl.classList.add("done");
const room = buildRoom(envTex);
const int = room.scene;
// reflections inside come from a real photographed room (a wood-panelled reading room)
new RGBELoader(manager).load("assets/env/reading_room_1k.hdr", (hdr) => {
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  int.environment = pmrem.fromEquirectangular(hdr).texture;
  hdr.dispose();
});
const camI = new THREE.PerspectiveCamera(52, 1, 0.05, 60);
if (/[?&]debug\b/.test(location.search)) window.__cottage = { room, camI, view: () => view };

// ── post-processing: a soft glow around lamps, candles and fairy lights ───
// Inside, ambient occlusion darkens the creases where things meet (under furniture, between
// books, in the corners) which is most of what makes a render read as a real room.
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(ext, camE);
const ao = new N8AOPass(int, camI, innerWidth, innerHeight);
Object.assign(ao.configuration, { aoRadius: 0.55, distanceFalloff: 0.6, intensity: 3.2, aoSamples: 16, denoiseSamples: 8, denoiseRadius: 10, halfRes: true, gammaCorrection: false, color: new THREE.Color(0x0a0603) });
ao.enabled = false;
if (matchMedia("(pointer: coarse)").matches || Math.min(innerWidth, innerHeight) < 600) Object.assign(ao.configuration, { aoSamples: 8, denoiseSamples: 4 });   // lighter on phones
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.5, 0.95);
// a gentle lens vignette and a little film grain, applied after tone mapping
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, amount: { value: 1 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time, amount; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 d = vUv - 0.5; float v = smoothstep(0.85, 0.2, length(d * vec2(1.0, 0.8)));
      c.rgb *= mix(1.0, 0.55 + 0.45 * v, amount);
      c.rgb += (h(vUv * 913.0 + fract(time) * 71.0) - 0.5) * 0.028 * amount;
      gl_FragColor = c;
    }`,
});
composer.addPass(renderPass);
composer.addPass(ao);
composer.addPass(bloom);
composer.addPass(new OutputPass());
composer.addPass(grade);

// ══════════════════════════════════════════════════════════════════════════
//  STATE + INTERACTION
// ══════════════════════════════════════════════════════════════════════════
let mode = "outside";        // outside | opening | inside | focus (walking up to something) | panel (a section is open) | leaving
let scene = ext, camera = camE;
let hovered = null;
const mouse = new THREE.Vector2(0, 0), target = new THREE.Vector2(0, 0), ndc = new THREE.Vector2(-9, -9);
const ray = new THREE.Raycaster();

const camPosE = new THREE.Vector3(0, 1.9, 22), lookE = new THREE.Vector3(0, 1.35, 0);
// inside: stand near the middle and turn to look around
const camPosI = new THREE.Vector3(0, 1.62, 2.3);
const view = { yaw: 0, pitch: -0.05, yawT: 0, pitchT: -0.05 };
let lookOverride = null;     // a point to stare at while walking up to something
const lookPoint = new THREE.Vector3();

function setScene(s, c) {
  scene = s; camera = c; renderPass.scene = s; renderPass.camera = c;
  const inside = s === int;
  renderPass.enabled = !inside; ao.enabled = inside;   // the AO pass renders the room itself
  bloom.strength = inside ? 0.38 : 0.45; grade.uniforms.amount.value = inside ? 1 : 0.6;
}

function yawMax() {
  const hfov = 2 * Math.atan(Math.tan((camI.fov * Math.PI) / 360) * camI.aspect);
  return Math.max(0.5, Math.min(1.5, 1.9 - hfov / 2));
}

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  composer.setPixelRatio(Math.min(devicePixelRatio, 2));
  composer.setSize(w, h);
  ao.setSize(w * Math.min(devicePixelRatio, 2), h * Math.min(devicePixelRatio, 2));
  for (const c of [camE, camI]) c.aspect = w / h;
  // widen the view on tall (phone) screens
  const narrow = Math.max(0, 1.1 - w / h);
  camE.fov = 42 + narrow * 22; camI.fov = 52 + narrow * 22;
  camE.updateProjectionMatrix(); camI.updateProjectionMatrix();
}
addEventListener("resize", resize); resize();

function setHint(name, text, hot) {
  hintName.textContent = name || "";
  hintText.textContent = text;
  hint.classList.toggle("hot", !!hot);
}
const insideHint = () => (coarse ? "[ Drag to look around · tap anything ]" : "[ Move to look around · click anything ]");

// pointer: mouse moves the view; touch drags it
let drag = null;
canvas.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, yaw: view.yawT, moved: 0, type: e.pointerType }; });
addEventListener("pointerup", () => setTimeout(() => (drag = null), 0));
canvas.addEventListener("pointermove", (e) => {
  target.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  if (e.pointerType === "mouse") {
    ndc.copy(target);
    if (mode === "inside") {
      const x = target.x, ym = yawMax();
      view.yawT = Math.sign(x) * Math.pow(Math.abs(x), 1.25) * ym;
      view.pitchT = -0.05 + target.y * 0.12;
    }
  } else if (drag) {
    const dx = e.clientX - drag.x;
    drag.moved = Math.max(drag.moved, Math.hypot(dx, e.clientY - drag.y));
    if (mode === "inside") view.yawT = THREE.MathUtils.clamp(drag.yaw - (dx / innerWidth) * 2.4, -yawMax(), yawMax());
  }
});
canvas.addEventListener("pointerleave", () => ndc.set(-9, -9));

function pick() {
  if (ndc.x < -2) return null;
  ray.setFromCamera(ndc, camera);
  if (mode === "outside") return ray.intersectObjects([door, knob], false).length ? "door" : null;
  if (mode === "inside") {
    const hits = ray.intersectObjects(room.hotspots.map((h) => h.obj), true);
    for (const hit of hits) {                        // the innermost hotspot that was hit
      for (let o = hit.object; o; o = o.parent) if (o.userData.hotspot) return o.userData.hotspot;
    }
  }
  return null;
}

canvas.addEventListener("click", (e) => {
  if (drag && drag.type !== "mouse" && drag.moved > 10) return;   // that was a drag, not a tap
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  const hit = pick();
  if (mode === "outside" && hit === "door") openDoor();
  else if (mode === "inside" && hit && hit.action) { hit.action(); setHint(hit.label, hit.done || hit.sub, true); }
  else if (mode === "inside" && hit) goTo(hit);
  else if (mode === "inside" && coarse) { hovered && setGlow(hovered.obj, false); hovered = null; setHint("", insideHint()); }
});

function updateHover() {
  const hit = mode === "outside" || mode === "inside" ? pick() : null;
  if (hit === hovered) return;
  if (hovered && hovered.obj) setGlow(hovered.obj, false);
  hovered = hit;
  canvas.style.cursor = hit ? "pointer" : "default";
  if (mode === "outside") {
    doorMat.emissive.setHex(hit ? 0x1a2a10 : 0x000000);
    setHint("", hit ? "[ Open the door ]" : "[ Click the door ]", !!hit);
  } else if (mode === "inside") {
    if (hit) { setGlow(hit.obj, true); setHint(hit.label, hit.action ? hit.sub : `${hit.sub} →`, true); }
    else setHint("", insideHint());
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
  await fadeVeil(1, 0, 1.4);
}

function enterInside(instant, keepHash) {
  setScene(int, camI); mode = "inside"; lookOverride = null;
  view.yaw = view.yawT = 0; view.pitch = view.pitchT = -0.05;
  camPosI.set(0, 1.62, instant ? 2.3 : 4.2);
  if (!instant) tween(2.6, (k) => { camPosI.z = lerp(4.2, 2.3, k); });
  outsideBtn.hidden = false;
  introLine.classList.remove("show");
  setHint("", insideHint());
  hint.classList.add("show");
  if (!keepHash) history.replaceState(null, "", "#inside");
}

// walk up to the thing that was clicked, then open its section over the room
let backFrom = null;
async function goTo(h) {
  mode = "focus"; hint.classList.remove("show"); canvas.style.cursor = "default";
  if (hovered && hovered.obj) setGlow(hovered.obj, false);
  hovered = null;
  const from = camPosI.clone(), lookFrom = lookPoint.clone();
  const f = h.focus, dir = from.clone().sub(f).setY(0).normalize();
  const to = f.clone().add(dir.multiplyScalar(2.2)); to.y = Math.max(1.25, f.y + 0.1);
  backFrom = { pos: from, look: lookFrom };
  lookOverride = lookFrom.clone();
  tween(1.1, (k) => { camPosI.lerpVectors(from, to, k); lookOverride.lerpVectors(lookFrom, f, k); });
  await wait(0.75);
  Panel.open(h.section);
}

Panel.onopen = () => {
  if (mode === "outside" || mode === "opening" || mode === "leaving") { tweens.length = 0; enterInside(true, true); setVeil(0); }
  mode = "panel";
  hint.classList.remove("show");
  if (hovered && hovered.obj) setGlow(hovered.obj, false);
  hovered = null; canvas.style.cursor = "default";
};
Panel.onclose = async () => {
  if (mode !== "panel") return;
  mode = "focus";
  if (backFrom && lookOverride) {
    const from = camPosI.clone(), lookFrom = lookOverride.clone(), b = backFrom;
    await tween(1.0, (k) => { camPosI.lerpVectors(from, b.pos, k); lookOverride.lerpVectors(lookFrom, b.look, k); });
  }
  backFrom = null; lookOverride = null;
  mode = "inside";
  setHint("", insideHint()); hint.classList.add("show");
};

outsideBtn.addEventListener("click", async () => {
  if (mode !== "inside") return;
  mode = "leaving"; hint.classList.remove("show");
  if (hovered && hovered.obj) setGlow(hovered.obj, false);
  await fadeVeil(0, 1, 0.6, "#05070d");
  setScene(ext, camE); mode = "outside"; hovered = null;
  ext.fog.density = 0.034;
  doorPivot.rotation.y = 0; doorLight.intensity = 0;
  camPosE.set(0, 2.1, 11.5); lookE.set(0, 1.35, 0);
  outsideBtn.hidden = true;
  history.replaceState(null, "", location.pathname);
  setHint("", "[ Click the door ]"); hint.classList.add("show");
  await fadeVeil(1, 0, 1);
});

// ── loop ──────────────────────────────────────────────────────────────────
const clock = new THREE.Clock();
let frameNo = 0;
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
    view.yaw += (view.yawT - view.yaw) * 0.06;
    view.pitch += (view.pitchT - view.pitch) * 0.06;
    camI.position.set(camPosI.x, camPosI.y + Math.sin(t * 0.7) * 0.01, camPosI.z);
    lookPoint.set(
      camI.position.x + Math.sin(view.yaw) * 4,
      camI.position.y + Math.tan(view.pitch) * 4,
      camI.position.z - Math.cos(view.yaw) * 4);
    camI.lookAt(lookOverride || lookPoint);
    room.update(t, dt, camI);
  }

  // while a section is open the room is only a blurred backdrop, so draw it less often
  grade.uniforms.time.value = t;
  if (mode !== "panel" || (frameNo++ & 3) === 0) composer.render(dt);
  requestAnimationFrame(frame);
}

// ── start ─────────────────────────────────────────────────────────────────
(async () => {
  // redraw the painted text (plaques, map, covers) once the fonts have loaded
  try {
    await Promise.race([Promise.all([
      document.fonts.load('italic 120px "Instrument Serif"'),
      document.fonts.load('500 40px "IBM Plex Mono"'),
    ]), wait(3)]);
    room.refreshText();
  } catch (e) {}
})();

requestAnimationFrame(frame);
if (Panel.current) { enterInside(true, true); mode = "panel"; hint.classList.remove("show"); fadeVeil(1, 0, 0.9, "#0a0a0a"); }
else if (location.hash === "#inside") { enterInside(true); fadeVeil(1, 0, 0.9, "#0a0a0a"); }
else intro();
