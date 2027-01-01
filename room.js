/*
 * The round room inside the hill.
 *
 *  Back wall (left → right, as you face it):
 *    record player + records (Music) · vintage map + armchair + globe (Travel)
 *    Nihal's bookshelf · round window with a window seat · Jasmine's bookshelf
 *    workbench with one object per skill (Skills) · DVD shelf (Movies / TV shows)
 *
 * The things on the walls come from the files in /data, so adding a place, a skill,
 * a movie or an album there shows up here and on its page.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "./vendor/jsm/geometries/RoundedBoxGeometry.js";
import { rng, canvasTex, speckle, blotches, woodTex, mat } from "./lib.js";
import * as P from "./plants.js";
import { bengalCat } from "./cat.js";
import { drawMap, projector, PIN_COLORS } from "./data/map.js";
import { drawCover, loadCoverImage } from "./data/covers.js";
import { PLACES } from "./data/travel.js";
import { SKILLS } from "./data/skills.js";
import { MUSIC, MOVIES, TV } from "./data/entertainment.js";

export const SHELVES = [
  { name: "Nihal's Bookshelf", section: "nihal", featured: ["#1d2a44", "#ece6d6", "#2e3b2a"] },
  { name: "Jasmine's Bookshelf", section: "jasmine", featured: ["#6e2a24"] },
];

const R = 7, WH = 3.9;
const deg = (d) => (d * Math.PI) / 180;
const rbox = (w, h, d, r = 0.02, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
/** Stand `obj` against the wall at angle theta (0 = straight ahead), `inset` from the wall, facing the middle. */
function place(obj, theta, inset, y = 0) {
  const rr = R - inset;
  obj.position.set(rr * Math.sin(theta), y, -rr * Math.cos(theta));
  obj.rotation.y = -theta;
  return obj;
}
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export function buildRoom(env) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0806);
  scene.fog = new THREE.Fog(0x0f0a07, 11, 26);
  scene.environment = env;
  const hotspots = [];
  let catRef = null;
  const animators = [];
  const textTextures = [];
  const hotspot = (obj, info) => { hotspots.push({ obj, ...info }); return obj; };
  function textTex(w, h, draw) { const t = canvasTex(w, h, draw); textTextures.push({ t, draw }); return t; }

  // ── materials ──────────────────────────────────────────────────────────
  const walnut = mat({ map: woodTex({ base: "#2a190f", seed: 11 }), roughness: 0.5 });
  const walnutDark = mat({ map: woodTex({ base: "#1c1109", seed: 12 }), roughness: 0.55 });
  const butcher = mat({ map: woodTex({ base: "#5a3820", seed: 14, planks: 6, grain: 0.7 }), roughness: 0.6 });
  const brass = mat({ color: 0xb8893a, metalness: 0.85, roughness: 0.32, envMapIntensity: 0.55 });
  const iron = mat({ color: 0x1b1a19, metalness: 0.7, roughness: 0.45 });
  const greenPaint = mat({ color: 0x1c3a2a, roughness: 0.42 });
  const leatherTex = (base, seed) => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 160, "20,8,2", 0.18, 20, 90, seed);
    blotches(g, w, h, 80, "255,200,150", 0.04, 20, 70, seed + 1);
    g.strokeStyle = "rgba(0,0,0,.12)"; g.lineWidth = 1;
    const r = rng(seed);
    for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + r() * 30, y + (r() - 0.5) * 20, x + 20 + r() * 40, y + (r() - 0.5) * 10); g.stroke(); }
    speckle(g, w, h, 30000, 0.08, seed + 2);
  });
  const leather = mat({ map: leatherTex("#4e2010", 21), roughness: 0.5, envMapIntensity: 0.3 });
  const leatherGreen = mat({ map: leatherTex("#1f3a2b", 22), roughness: 0.5, envMapIntensity: 0.6 });
  const velvet = (c) => mat({ color: c, roughness: 0.95, envMapIntensity: 0.1 });
  const glow = (hex, k = 3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), toneMapped: false });

  // ── shell: floor, walls, ceiling ──────────────────────────────────────
  {
    const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 96), mat({ map: woodTex({ base: "#1e120a", seed: 3, planks: 9, repeat: [3, 3], w: 1024, h: 1024, grain: 0.6 }), roughness: 0.72, envMapIntensity: 0.06 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

    const plaster = canvasTex(1024, 512, (g, w, h) => {
      g.fillStyle = "#1e3326"; g.fillRect(0, 0, w, h);
      blotches(g, w, h, 260, "8,18,12", 0.5, 30, 140, 5);
      blotches(g, w, h, 160, "90,130,95", 0.09, 30, 120, 6);
      speckle(g, w, h, 60000, 0.07, 7);
    }, [7, 1.2]);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(R, R, WH - 1.05, 128, 1, true), mat({ map: plaster, roughness: 0.92, side: THREE.BackSide, envMapIntensity: 0.15 }));
    upper.position.y = (WH + 1.05) / 2; upper.receiveShadow = true; scene.add(upper);

    const panels = canvasTex(1024, 256, (g, w, h) => {
      g.fillStyle = "#24160d"; g.fillRect(0, 0, w, h);
      const r = rng(9);
      for (let i = 0; i < 4; i++) {
        const x = i * (w / 4) + 18, pw = w / 4 - 36;
        g.fillStyle = `rgba(255,200,150,${0.03 + r() * 0.03})`; g.fillRect(x, 26, pw, h - 52);
        g.strokeStyle = "rgba(0,0,0,.6)"; g.lineWidth = 6; g.strokeRect(x, 26, pw, h - 52);
        g.strokeStyle = "rgba(255,210,160,.12)"; g.lineWidth = 2; g.strokeRect(x + 6, 32, pw - 12, h - 64);
        for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(0,0,0,${0.05 + r() * 0.1})`; g.lineWidth = 1 + r(); const yy = 30 + r() * (h - 60); g.beginPath(); g.moveTo(x, yy); g.lineTo(x + pw, yy + (r() - 0.5) * 6); g.stroke(); }
      }
    }, [14, 1]);
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.01, R - 0.01, 1.05, 128, 1, true), mat({ map: panels, roughness: 0.55, side: THREE.BackSide }));
    lower.position.y = 0.525; lower.receiveShadow = true; scene.add(lower);
    for (const [y, t] of [[1.05, 0.04], [0.06, 0.07], [WH, 0.16]]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R - t * 0.6, t, 10, 128), walnutDark);
      ring.rotation.x = Math.PI / 2; ring.position.y = y; scene.add(ring);
    }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 32, 0, Math.PI * 2, 0, Math.PI / 2),
      mat({ map: woodTex({ base: "#1e120a", seed: 8, planks: 14, repeat: [8, 1], w: 1024, h: 1024 }), roughness: 0.7, side: THREE.BackSide, envMapIntensity: 0.15 }));
    dome.scale.y = 0.42; dome.position.y = WH; scene.add(dome);
    for (let i = 0; i < 10; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(R - 0.12, 0.1, 8, 64, Math.PI), walnutDark);
      rib.rotation.y = (i / 10) * Math.PI; rib.scale.y = 0.42; rib.position.y = WH; scene.add(rib);
    }
  }

  // ── candles ───────────────────────────────────────────────────────────
  // Every light in the room is a candle. Each flame flickers on its own; a few carry a real light.
  const flames = [];
  const waxM = mat({ color: 0xe9dcc0, roughness: 0.55, envMapIntensity: 0.1 });
  const flameGeo = new THREE.SphereGeometry(1, 12, 8);
  const flameOuter = glow(0xff9a3c, 3.2), flameCore = glow(0xfff0c8, 6);
  const flick = (t, p) => 1 + Math.sin(t * 7.3 + p) * 0.05 + Math.sin(t * 13.1 + p * 1.7) * 0.035 + Math.sin(t * 23.7 + p * 2.9) * 0.02;
  /** A candle standing at the origin: `h` tall, `r` thick. Pass `light` for a real light above the flame. */
  function candle(h = 0.14, r = 0.018, light = null) {
    const g = new THREE.Group();
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, h, 14), waxM); wax.position.y = h / 2; g.add(wax);
    const drip = new THREE.Mesh(new THREE.TorusGeometry(r * 0.92, r * 0.22, 6, 14), waxM); drip.rotation.x = Math.PI / 2; drip.position.y = h - r * 0.2; g.add(drip);
    const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.012, 4), mat({ color: 0x111111 })); wick.position.y = h + 0.006; g.add(wick);
    const fl = new THREE.Group(); fl.position.y = h + 0.012;
    const s0 = Math.max(0.011, r * 0.55);
    const outer = new THREE.Mesh(flameGeo, flameOuter); outer.scale.set(s0, s0 * 2.3, s0); outer.position.y = s0 * 1.6; fl.add(outer);
    const core = new THREE.Mesh(flameGeo, flameCore); core.scale.set(s0 * 0.45, s0 * 1.2, s0 * 0.45); core.position.y = s0 * 1.0; fl.add(core);
    g.add(fl);
    let pl = null;
    if (light) { pl = new THREE.PointLight(0xff9b4a, light.intensity, light.distance || 5, 2); pl.position.y = h + 0.08; g.add(pl); }
    flames.push({ fl, pl, base: light ? light.intensity : 0, p: flames.length * 2.399 });
    return g;
  }
  animators.push((t) => {
    for (const f of flames) {
      const k = flick(t, f.p);
      f.fl.scale.set(1, 0.85 + (k - 1) * 4 + 0.15, 1);
      f.fl.rotation.z = Math.sin(t * 3.1 + f.p) * 0.08;
      if (f.pl) f.pl.intensity = f.base * k;
    }
  });
  /** A few pillar candles of different heights, e.g. on a tray or the floor. */
  function candleCluster(seed, lightIntensity = 0) {
    const g = new THREE.Group(), r = rng(seed);
    [[0, 0, 0.3, 0.05], [0.11, 0.05, 0.19, 0.045], [-0.06, 0.1, 0.13, 0.04]].forEach(([x, z, h, rad], i) => {
      const c = candle(h * (0.85 + r() * 0.3), rad, i === 0 && lightIntensity ? { intensity: lightIntensity, distance: 4 } : null);
      c.position.set(x, 0, z); g.add(c);
    });
    return g;
  }

  scene.add(new THREE.HemisphereLight(0xffc890, 0x140c06, 0.4));

  // a wrought-iron chandelier full of candles
  {
    const ch = new THREE.Group();
    const y = 3.05;
    const ring = (rad, yy, t = 0.016) => { const o = new THREE.Mesh(new THREE.TorusGeometry(rad, t, 8, 64), iron); o.rotation.x = Math.PI / 2; o.position.y = yy; ch.add(o); };
    ring(0.62, 0); ring(0.6, -0.06, 0.008); ring(0.3, 0.3);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.8, 10), iron); stem.position.y = 0.2; ch.add(stem);
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), brass); fin.position.y = -0.22; ch.add(fin);
    const drop = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 10), brass); drop.rotation.x = Math.PI; drop.position.y = -0.31; ch.add(drop);
    // S-scroll arms reaching out to each candle cup
    const N = 8;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.1, 0), new THREE.Vector3(ca * 0.25, -0.16, sa * 0.25), new THREE.Vector3(ca * 0.5, -0.06, sa * 0.5), new THREE.Vector3(ca * 0.62, 0.02, sa * 0.62)]);
      ch.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.011, 6), iron));
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.022, 0.03, 14), brass); cup.position.set(ca * 0.62, 0.03, sa * 0.62); ch.add(cup);
      const c = candle(0.13 + (i % 3) * 0.02, 0.016); c.position.set(ca * 0.62, 0.045, sa * 0.62); ch.add(c);
      if (i % 2 === 0) { const c2 = candle(0.1, 0.014); const b = a + Math.PI / N; c2.position.set(Math.cos(b) * 0.3, 0.32, Math.sin(b) * 0.3); ch.add(c2); }
    }
    // chains up to the ceiling
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4, p0 = new THREE.Vector3(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6), p1 = new THREE.Vector3(0, 0.9, 0);
      const len = p0.distanceTo(p1), link = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, len, 4), iron);
      link.position.copy(p0).lerp(p1, 0.5); link.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize()); ch.add(link);
    }
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 2.2, 4), iron); chain.position.y = 2.0; ch.add(chain);
    ch.position.set(0, y, -1.4);
    scene.add(ch);
    const pl = new THREE.PointLight(0xffa458, 30, 14, 2); pl.position.set(0, y + 0.15, -1.4); scene.add(pl);
    const spot = new THREE.SpotLight(0xffab66, 42, 12, 1.2, 0.9, 2);
    spot.position.set(0, y + 0.1, -1.4); spot.target.position.set(0, 0, -1.0);
    spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0004; spot.shadow.radius = 4;
    scene.add(spot, spot.target);
    flames.push({ fl: new THREE.Group(), pl, base: 30, p: 1.1 }, { fl: new THREE.Group(), pl: spot, base: 42, p: 2.3 });
    animators.push((t) => { ch.rotation.y = Math.sin(t * 0.25) * 0.03; });
  }

  // monkey sconces: little brass monkeys on the wall, each holding up a candle
  function monkeySconce() {
    const g = new THREE.Group();
    const bronze = mat({ color: 0x8a6428, metalness: 0.8, roughness: 0.34, envMapIntensity: 0.7 });
    const face = mat({ color: 0xc9a05a, metalness: 0.7, roughness: 0.3, envMapIntensity: 0.7 });
    const dark = mat({ color: 0x120d08, roughness: 0.3 });
    const add = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); g.add(o); return o; };
    const ball = new THREE.SphereGeometry(1, 20, 14);
    const limb = (a, b, r) => {  // a capsule from point a to point b
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
      const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 10), bronze);
      o.position.copy(A).lerp(B, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); g.add(o); return o;
    };
    // wall plate and the little perch it sits on
    const plate = add(new THREE.CylinderGeometry(0.075, 0.075, 0.018, 24), bronze, 0, 0.02, 0.009); plate.rotation.x = Math.PI / 2;
    add(rbox(0.13, 0.022, 0.2, 0.008), bronze, 0, -0.005, 0.1);
    // body
    add(ball, bronze, 0, 0.1, 0.13, 0.068, 0.09, 0.06);
    add(ball, face, 0, 0.09, 0.172, 0.042, 0.06, 0.025);                 // belly
    add(ball, bronze, 0, 0.215, 0.14, 0.056, 0.052, 0.052);             // head
    add(ball, face, 0, 0.205, 0.186, 0.038, 0.03, 0.02);                 // face
    add(ball, face, 0, 0.19, 0.2, 0.026, 0.018, 0.014);                  // muzzle
    for (const s of [-1, 1]) {
      add(ball, dark, s * 0.016, 0.222, 0.2, 0.007, 0.008, 0.005);       // eyes
      add(ball, bronze, s * 0.058, 0.22, 0.135, 0.012, 0.022, 0.02);    // ears
      add(ball, face, s * 0.062, 0.22, 0.138, 0.006, 0.014, 0.012);
      // legs hanging over the edge of the perch
      limb([s * 0.035, 0.04, 0.15], [s * 0.04, 0.03, 0.21], 0.019);
      limb([s * 0.04, 0.03, 0.21], [s * 0.042, -0.05, 0.215], 0.015);
      add(ball, bronze, s * 0.042, -0.065, 0.225, 0.017, 0.012, 0.022);
    }
    // left arm holds the wall plate, right arm holds the candle up high
    limb([-0.055, 0.14, 0.135], [-0.075, 0.08, 0.07], 0.013);
    limb([-0.075, 0.08, 0.07], [-0.06, 0.05, 0.025], 0.011);
    limb([0.055, 0.15, 0.135], [0.085, 0.24, 0.15], 0.013);
    limb([0.085, 0.24, 0.15], [0.07, 0.33, 0.16], 0.011);
    add(ball, bronze, 0.07, 0.335, 0.16, 0.016, 0.014, 0.016);
    const cup = add(new THREE.CylinderGeometry(0.03, 0.016, 0.03, 16), bronze, 0.07, 0.355, 0.16);
    cup.rotation.z = 0;
    const c = candle(0.1, 0.016, { intensity: 4.2, distance: 5 }); c.position.set(0.07, 0.37, 0.16); g.add(c);
    // curly tail
    const tail = new THREE.CatmullRomCurve3([[0, 0.05, 0.085], [0.03, -0.03, 0.07], [0.055, -0.1, 0.08], [0.04, -0.15, 0.11], [0.0, -0.14, 0.12], [0.005, -0.11, 0.11]].map((p) => new THREE.Vector3(...p)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(tail, 24, 0.008, 6), bronze));
    g.scale.setScalar(1.45);
    return g;
  }
  [[-18, 1.7], [18, 1.7], [-86, 1.75], [86, 1.75], [-129, 1.75], [129, 1.75]].forEach(([a, y], i) => {
    const m = monkeySconce(); if (i % 2) m.scale.x *= -1;   // mirror every other one so they face inward
    scene.add(place(m, deg(a), 0.0, y));
  });

  // ── dust motes drifting in the candlelight ──────────────────────────────
  {
    const r = rng(31), n = 140, g = new THREE.BufferGeometry(), seeds = [];
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) seeds.push([(r() - 0.5) * 6, 0.4 + r() * 2.8, -1.4 + (r() - 0.5) * 5, r() * 10]);
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffd9a0, size: 0.012, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })));
    animators.push((t) => {
      seeds.forEach(([x, y, z, p], i) => pos.set([x + Math.sin(t * 0.13 + p) * 0.4, y + Math.sin(t * 0.09 + p * 2) * 0.3, z + Math.cos(t * 0.11 + p) * 0.4], i * 3));
      g.attributes.position.needsUpdate = true;
    });
  }

  // ── polar bear hide ───────────────────────────────────────────────────
  {
    const W = 1024, H = 700, RW = 4.0, RD = 2.75, CZ = -1.5;   // canvas → 4 × 2.75 m on the floor
    const r = rng(77);
    // the outline: body, neck, four spread legs and a stubby tail
    const pelt = new Path2D();
    const oval = (x, y, rx, ry, a) => { const q = new Path2D(); q.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); pelt.addPath(q); };
    oval(470, 350, 300, 165, 0);
    oval(760, 372, 110, 92, 0.25);          // shoulders/neck
    oval(170, 350, 70, 55, 0);              // haunch
    oval(95, 350, 38, 26, 0);               // tail
    const legs = [[690, 250, 820, 80], [700, 470, 840, 640], [270, 235, 150, 70], [270, 465, 140, 630]];
    for (const [x0, y0, x1, y1] of legs) {
      const a = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0);
      oval((x0 + x1) / 2, (y0 + y1) / 2, len / 2 + 20, 62, a);
      oval(x1, y1, 58, 50, a);             // paw
    }
    const fur = ["#efe8d8", "#e6dcc6", "#f6f1e4", "#d8ccb2", "#cfc1a4"];
    const tex = canvasTex(W, H, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = "#e3d9c3"; g.fill(pelt);
      // soft shading: creamier along the spine, warmer toward the edges
      const sh = g.createRadialGradient(480, 350, 40, 480, 350, 420);
      sh.addColorStop(0, "rgba(255,252,242,.35)"); sh.addColorStop(1, "rgba(150,120,80,.35)");
      g.save(); g.clip(pelt); g.fillStyle = sh; g.fillRect(0, 0, w, h); g.restore();
      // thousands of hairs, combed outward from the spine; the ones near the edge stick out past it
      g.lineCap = "round";
      for (let i = 0; i < 52000; i++) {
        const x = r() * w, y = r() * h;
        if (!g.isPointInPath(pelt, x, y)) continue;
        const spineY = 350 + (x > 650 ? (x - 650) * 0.12 : 0);
        let a = Math.atan2(y - spineY, (x - 470) * 0.35);
        a += (r() - 0.5) * 0.9;
        const l = 7 + r() * 13;
        g.strokeStyle = fur[(r() * fur.length) | 0]; g.globalAlpha = 0.55 + r() * 0.45; g.lineWidth = 1 + r() * 1.6;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.4) * l * 0.5, y + Math.sin(a + 0.4) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
      }
      g.globalAlpha = 1;
      // dark claws on each paw
      for (const [x0, y0, x1, y1] of legs) {
        const a = Math.atan2(y1 - y0, x1 - x0);
        for (let k = -2; k <= 2; k++) {
          const b = a + k * 0.32, bx = x1 + Math.cos(b) * 50, by = y1 + Math.sin(b) * 44;
          g.strokeStyle = "#2a2420"; g.lineWidth = 5;
          g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.cos(b) * 22, by + Math.sin(b) * 22); g.stroke();
        }
      }
    });
    // a little loft: sample the silhouette, blur it, and raise the middle of the hide
    const GX = 160, GY = 110;
    const mask = document.createElement("canvas"); mask.width = GX; mask.height = GY;
    const mg = mask.getContext("2d"); mg.scale(GX / W, GY / H); mg.fillStyle = "#fff"; mg.fill(pelt);
    let hgt = Array.from(mg.getImageData(0, 0, GX, GY).data.filter((_, i) => i % 4 === 3), (v) => v / 255);
    for (let pass = 0; pass < 5; pass++) {
      const nx = hgt.slice();
      for (let y = 1; y < GY - 1; y++) for (let x = 1; x < GX - 1; x++) {
        const i = y * GX + x; nx[i] = (hgt[i] * 2 + hgt[i - 1] + hgt[i + 1] + hgt[i - GX] + hgt[i + GX]) / 6;
      }
      hgt = nx;
    }
    const geo = new THREE.PlaneGeometry(RW, RD, GX - 1, GY - 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.pow(hgt[i], 2) * 0.045);   // vertex order matches the canvas rows
    geo.computeVertexNormals();
    const hide = new THREE.Mesh(geo, mat({ map: tex, color: 0xb9b3a7, alphaTest: 0.5, roughness: 1, envMapIntensity: 0.05, side: THREE.DoubleSide }));
    hide.rotation.x = -Math.PI / 2; hide.position.set(0, 0.006, CZ); hide.receiveShadow = true; scene.add(hide);

    // the head, propped up and looking into the room
    const furTex = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = "#e3d9c3"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 5000; i++) {
        const x = r() * w, y = r() * h, a = -0.3 + (r() - 0.5) * 0.8, l = 4 + r() * 7;
        g.strokeStyle = fur[(r() * fur.length) | 0]; g.globalAlpha = 0.7; g.lineWidth = 1 + r();
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
      }
    }, [2, 2]);
    const furMat = mat({ map: furTex, color: 0xb9b3a7, roughness: 1, envMapIntensity: 0.05 });
    const dark = mat({ color: 0x141110, roughness: 0.35, envMapIntensity: 0.6 });
    const head = new THREE.Group();
    const part = (geo, m, x, y, z, sx, sy, sz) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; head.add(o); return o; };
    const ball = new THREE.SphereGeometry(1, 32, 24);
    const mouthM = mat({ color: 0x4a1612, roughness: 0.6 }), toothM = mat({ color: 0xe8e0c8, roughness: 0.4 });
    part(ball, furMat, -0.16, 0.07, 0, 0.24, 0.12, 0.25);     // neck ruff, lying on the hide
    part(ball, furMat, 0.0, 0.13, 0, 0.2, 0.13, 0.165);       // skull
    part(ball, furMat, 0.13, 0.15, 0, 0.13, 0.1, 0.12);       // brow
    const snout = part(new THREE.CapsuleGeometry(0.06, 0.17, 6, 16), furMat, 0.27, 0.13, 0, 1, 1, 1.05); snout.rotation.z = Math.PI / 2 + 0.12;
    const jaw = part(new THREE.CapsuleGeometry(0.045, 0.14, 6, 14), furMat, 0.24, 0.045, 0, 1, 1, 1.1); jaw.rotation.z = Math.PI / 2 - 0.2;
    part(ball, mouthM, 0.25, 0.085, 0, 0.13, 0.04, 0.05);     // inside of the open mouth
    part(ball, mouthM, 0.29, 0.07, 0, 0.07, 0.02, 0.035);     // tongue
    for (const s of [-1, 1]) {
      const up = part(new THREE.ConeGeometry(0.009, 0.035, 8), toothM, 0.36, 0.085, s * 0.03); up.rotation.z = Math.PI;
      part(new THREE.ConeGeometry(0.008, 0.03, 8), toothM, 0.33, 0.07, s * 0.027);
      part(ball, dark, 0.17, 0.2, s * 0.068, 0.014, 0.012, 0.012);            // eyes
      part(ball, furMat, -0.06, 0.225, s * 0.105, 0.03, 0.04, 0.028);        // small round ears, set back
      part(ball, mat({ color: 0x3a302a, roughness: 1 }), -0.045, 0.228, s * 0.108, 0.016, 0.024, 0.016);
    }
    part(ball, dark, 0.445, 0.15, 0, 0.036, 0.028, 0.046);    // big black nose
    const hx = -RW / 2 + (810 / W) * RW, hz = CZ - RD / 2 + (385 / H) * RD;
    head.position.set(hx, 0, hz);
    head.rotation.y = -0.85;       // turned toward the middle of the room
    scene.add(head);
  }

  // ══════════════════════════════════════════════════════════════════════
  //  BOOKSHELVES
  // ══════════════════════════════════════════════════════════════════════
  const BOOK_COLORS = ["#5e2420", "#1d2a44", "#2e3b2a", "#d9ccb0", "#7a5a32", "#34454f", "#4e3040", "#93733f",
    "#22332b", "#6a4a2e", "#b9a27a", "#3a2c44", "#232323", "#7c3424", "#46583f", "#a8936b", "#233c52", "#5d4f33"];
  function bookshelf(cfg, seed, potSide) {
    const W = 2.0, H = 2.55, D = 0.42, T = 0.07, rows = 4, AR = 0.66;
    const grp = new THREE.Group();
    const add = (geo, m, x, y, z) => { const b = new THREE.Mesh(geo, m); b.position.set(x, y, z); grp.add(b); return b; };
    add(rbox(T, H, D, 0.01), walnut, -W / 2 + T / 2, H / 2, 0);
    add(rbox(T, H, D, 0.01), walnut, W / 2 - T / 2, H / 2, 0);
    add(rbox(W + 0.1, T, D + 0.06, 0.015), walnut, 0, H, 0.01);
    add(rbox(W + 0.06, 0.14, D + 0.04, 0.01), walnutDark, 0, 0.07, 0.01);
    add(new THREE.BoxGeometry(W, H, 0.02), walnutDark, 0, H / 2, -D / 2 + 0.01);
    const rowH = (H - 0.14 - T) / rows;
    for (let i = 1; i < rows; i++) add(rbox(W - T * 2, 0.045, D, 0.008), walnut, 0, 0.14 + i * rowH, 0);
    // arched crown with a brass trim and the name plaque
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(AR, AR, 0.1, 48, 1, false, Math.PI / 2, Math.PI), walnut);
    arch.rotation.x = Math.PI / 2; arch.position.set(0, H + T / 2, 0.08); grp.add(arch);
    const trim = new THREE.Mesh(new THREE.TorusGeometry(AR - 0.03, 0.012, 6, 48, Math.PI), brass);
    trim.position.set(0, H + T / 2, 0.135); grp.add(trim);
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.22), mat({
      map: textTex(1024, 225, (g, w, h) => {
        const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, "#d8b264"); grd.addColorStop(0.5, "#b2863a"); grd.addColorStop(1, "#8a6526");
        g.fillStyle = grd; g.beginPath(); g.roundRect(0, 0, w, h, 40); g.fill();
        g.strokeStyle = "rgba(60,38,10,.75)"; g.lineWidth = 6; g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 30); g.stroke();
        g.fillStyle = "#2b1c0a"; g.textAlign = "center"; g.textBaseline = "middle";
        g.font = 'italic 124px "Instrument Serif", Georgia, serif'; g.fillText(cfg.name, w / 2, h / 2 + 6);
      }), metalness: 0.6, roughness: 0.35, transparent: true }));
    plaque.position.set(0, H + 0.3, 0.14); grp.add(plaque);

    // books
    const r = rng(seed), books = [];
    for (let row = 0; row < rows; row++) {
      const base = 0.14 + row * rowH + (row ? 0.022 : 0);
      let x = -W / 2 + T + 0.03;
      let end = W / 2 - T - 0.03, fi = 0;
      if (row === 3) end -= 0.36;                         // room for a little plant
      while (x < end - 0.05) {
        if (r() < 0.05 && x > -W / 2 + 0.4) { x += 0.1 + r() * 0.14; continue; }
        const bw = 0.045 + r() * 0.055;
        if (x + bw > end) break;
        const bh = rowH * (0.6 + r() * 0.3);
        let color = BOOK_COLORS[Math.floor(r() * BOOK_COLORS.length)];
        if (row === 2 && fi < cfg.featured.length && x > -0.3) color = cfg.featured[fi++];
        books.push({ x: x + bw / 2, y: base + bh / 2, w: bw, h: bh, d: D * (0.6 + r() * 0.22), color });
        x += bw + 0.004;
      }
      if (row === 0) {                                    // a stack lying flat
        for (let k = 0; k < 4; k++) books.push({ x: end - 0.16, y: base + 0.022 + k * 0.042, w: 0.26 - k * 0.02, h: 0.04, d: D * 0.7, color: BOOK_COLORS[(seed + k * 5) % BOOK_COLORS.length] });
      }
    }
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat({ roughness: 0.8 }), books.length);
    const m = new THREE.Matrix4(), c = new THREE.Color();
    books.forEach((b, i) => { m.makeScale(b.w, b.h, b.d); m.setPosition(b.x, b.y, -D / 2 + 0.03 + b.d / 2); inst.setMatrixAt(i, m); inst.setColorAt(i, c.set(b.color)); });
    inst.castShadow = true; grp.add(inst);
    // gold-stamped spine bands
    const bands = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), brass, books.length);
    books.forEach((b, i) => { m.makeScale(b.w * 0.98, 0.008, 0.002); m.setPosition(b.x, b.y + b.h * 0.3, -D / 2 + 0.031 + b.d); bands.setMatrixAt(i, m); });
    grp.add(bands);
    const pl = P.pilea(seed, 1, "green"); pl.position.set(W / 2 - T - 0.2, 0.14 + 3 * rowH + 0.022, 0.02); grp.add(pl);
    // pothos on the top corner, spilling down the side
    const po = P.pothos(seed + 3, [1.5, 1.1, 0.8], "terracotta", 0.9);
    po.position.set(potSide * (W / 2 - 0.16), H + T / 2, 0.02); grp.add(po);
    return grp;
  }
  [[-33, 0, 1], [33, 1, -1]].forEach(([a, i, side]) => {
    const b = place(bookshelf(SHELVES[i], 100 + i * 17, -side), deg(a), 0.32);
    scene.add(b);
    hotspot(b, { label: SHELVES[i].name, sub: "Click to open", section: SHELVES[i].section });
  });

  // ══════════════════════════════════════════════════════════════════════
  //  ROUND WINDOW + WINDOW SEAT
  // ══════════════════════════════════════════════════════════════════════
  {
    const g = new THREE.Group();
    const sky = canvasTex(512, 512, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#070d22"); gr.addColorStop(0.7, "#1a2a52"); gr.addColorStop(1, "#2b3a62");
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
      const r = rng(8); for (let i = 0; i < 180; i++) { c.fillStyle = `rgba(230,235,255,${0.3 + r() * 0.7})`; c.fillRect(r() * w, r() * h * 0.7, 1.5, 1.5); }
      c.fillStyle = "#f1eedd"; c.beginPath(); c.arc(w * 0.7, h * 0.28, 34, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#0b1430"; c.beginPath(); c.arc(w * 0.7 + 14, h * 0.28 - 8, 30, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#0c1610"; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 16) c.lineTo(x, h * 0.78 - Math.sin(x * 0.012) * 40 - Math.sin(x * 0.05) * 10); c.lineTo(w, h); c.fill();
    });
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.72, 64), new THREE.MeshBasicMaterial({ map: sky, color: 0xaab4d0 }));
    glass.position.set(0, 2.35, 0.01); g.add(glass);
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.08, 14, 64), greenPaint); frame.position.set(0, 2.35, 0.05); g.add(frame);
    const frame2 = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.04, 10, 64), walnutDark); frame2.position.set(0, 2.35, 0.04); g.add(frame2);
    for (let i = 0; i < 2; i++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.035, 0.03), greenPaint); bar.position.set(0, 2.35, 0.04); bar.rotation.z = (i * Math.PI) / 2; g.add(bar); }
    const sill = new THREE.Mesh(rbox(1.3, 0.05, 0.22, 0.01), walnut); sill.position.set(0, 1.58, 0.1); g.add(sill);
    const sc = P.succulents(41); sc.position.set(-0.4, 1.6, 0.1); g.add(sc);
    const sillCandle = candle(0.14, 0.03, { intensity: 2.5, distance: 3 }); sillCandle.position.set(0.38, 1.605, 0.1); g.add(sillCandle);
    const sillCandle2 = candle(0.09, 0.025); sillCandle2.position.set(0.5, 1.605, 0.06); g.add(sillCandle2);

    const seat = new THREE.Mesh(rbox(2.0, 0.5, 0.62, 0.03), walnut); seat.position.set(0, 0.25, 0.31); g.add(seat);
    for (const x of [-0.5, 0.5]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.34, 0.01), walnutDark); p.position.set(x, 0.25, 0.625); g.add(p); }
    const cushion = new THREE.Mesh(rbox(1.94, 0.13, 0.58, 0.06, 4), leather); cushion.position.set(0, 0.56, 0.32); g.add(cushion);
    [[-0.62, 0x6b4a1e, 0.25], [-0.2, 0x1f3d2c, -0.1], [0.62, 0x6e2a24, -0.3]].forEach(([x, col, rz]) => {
      const pil = new THREE.Mesh(rbox(0.4, 0.36, 0.13, 0.06, 4), velvet(col)); pil.position.set(x, 0.8, 0.12); pil.rotation.set(-0.25, 0, rz); g.add(pil);
    });
    place(g, 0, 0.02); scene.add(g);
    const moon = new THREE.PointLight(0x8aa4ff, 4, 6, 2); moon.position.set(0, 2.3, -R + 1.0); scene.add(moon);
  }

  // big plants either side of the window
  scene.add(place(P.monstera(3, 1.05), deg(-13), 0.7));
  { const stand = new THREE.Group(); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 24), walnut); top.position.y = 0.56; stand.add(top);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.56, 6), walnut); leg.position.set(Math.sin(a) * 0.18, 0.28, Math.cos(a) * 0.18); stand.add(leg); }
    const f = P.fern(9, 1.15, "green"); f.position.y = 0.58; stand.add(f); scene.add(place(stand, deg(13), 0.7)); }
  scene.add(place(P.snakePlant(5, 1.2), deg(-85), 0.75));
  scene.add(place(P.snakePlant(6, 1.1), deg(84), 0.75));
  // hanging planters
  [[-23, 4.6], [23, 4.6], [-78, 4.9], [78, 4.9]].forEach(([a, d], i) => {
    const h = P.hangingPlant(5.2, 2.75 + (i % 2) * 0.25, 60 + i);
    h.position.set(Math.sin(deg(a)) * d, 0, -Math.cos(deg(a)) * d); scene.add(h);
  });

  // ══════════════════════════════════════════════════════════════════════
  //  TRAVEL: vintage map, armchair, globe
  // ══════════════════════════════════════════════════════════════════════
  const been = PLACES.filter((p) => p.status === "been").length, want = PLACES.length - been;
  const travelSub = `${been} been · ${want} want to go`;
  {
    const MW = 2.5, MH = 1.53, TW = 2048, TH = Math.round(2048 * (MH / MW));
    const g = new THREE.Group();
    const frame = new THREE.Mesh(rbox(MW + 0.2, MH + 0.2, 0.07, 0.02), walnutDark); g.add(frame);
    const inner = new THREE.Mesh(rbox(MW + 0.06, MH + 0.06, 0.08, 0.01), brass); inner.position.z = 0.002; g.add(inner);
    const mapTex = textTex(TW, TH, (c, w, h) => drawMap(c, w, h));
    const map = new THREE.Mesh(new THREE.PlaneGeometry(MW, MH), mat({ map: mapTex, roughness: 0.85, envMapIntensity: 0.1 }));
    map.position.z = 0.046; g.add(map);
    const proj = projector(TW, TH, Math.round(70 * (TW / 2000)));
    PLACES.forEach((p) => {
      const [px, py] = proj(p.lon, p.lat);
      const pin = new THREE.Group();
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 10), mat({ color: PIN_COLORS[p.status] || PIN_COLORS.want, roughness: 0.3, envMapIntensity: 1 }));
      head.position.z = 0.05; pin.add(head);
      const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.05, 4), mat({ color: 0xcccccc, metalness: 1, roughness: 0.3 }));
      needle.rotation.x = Math.PI / 2; needle.position.z = 0.025; pin.add(needle);
      head.position.z = 0.055;
      pin.position.set((px / TW - 0.5) * MW, (0.5 - py / TH) * MH, 0.046);
      pin.rotation.set(0.15, -0.2, 0);
      g.add(pin);
    });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.09), mat({ map: textTex(512, 92, (c, w, h) => {
      c.fillStyle = "#b2863a"; c.beginPath(); c.roundRect(0, 0, w, h, 20); c.fill();
      c.fillStyle = "#2b1c0a"; c.font = '500 44px "IBM Plex Mono", monospace'; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("TRAVEL", w / 2, h / 2 + 2);
    }), metalness: 0.6, roughness: 0.35 }));
    label.position.set(0, -MH / 2 - 0.17, 0.02); g.add(label);
    place(g, deg(-62), 0.06, 2.3); scene.add(g);
    hotspot(g, { label: "Travel", sub: travelSub, section: "travel" });
  }
  // chesterfield armchair
  {
    const g = new THREE.Group();
    const add = (geo, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; g.add(o); return o; };
    add(rbox(1.05, 0.36, 0.88, 0.07, 4), leather, 0, 0.32, 0);
    add(rbox(0.74, 0.15, 0.72, 0.07, 4), leather, 0, 0.56, 0.06);
    add(rbox(1.05, 0.64, 0.24, 0.09, 4), leather, 0, 0.78, -0.34);
    for (const s of [-1, 1]) {
      add(rbox(0.2, 0.4, 0.88, 0.08, 4), leather, s * 0.44, 0.62, 0);
      add(new THREE.CylinderGeometry(0.13, 0.13, 0.9, 20), leather, s * 0.47, 0.84, 0, Math.PI / 2);
    }
    const btn = mat({ color: 0x2a1006, roughness: 0.5 });
    for (let row = 0; row < 3; row++) for (let col = 0; col < 5 - (row % 2); col++) {
      add(new THREE.SphereGeometry(0.014, 8, 6), btn, -0.32 + col * 0.16 + (row % 2) * 0.08, 0.66 + row * 0.13, -0.215);
    }
    for (const [x, z] of [[-0.42, -0.36], [0.42, -0.36], [-0.42, 0.36], [0.42, 0.36]]) add(new THREE.CylinderGeometry(0.04, 0.03, 0.14, 10), walnutDark, x, 0.07, z);
    const throwBlanket = new THREE.Mesh(rbox(0.42, 0.03, 0.9, 0.012), velvet(0x5a4a22)); throwBlanket.position.set(0.44, 1.0, 0.02); throwBlanket.rotation.z = -0.25; g.add(throwBlanket);
    const c = place(g, deg(-62), 2.05); c.rotation.y += 0.25; scene.add(c);
  }
  // a tall iron candelabra by the armchair
  {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.3, 6), iron); foot.position.set(Math.sin(a) * 0.1, 0.1, Math.cos(a) * 0.1); foot.rotation.set(Math.cos(a) * 0.9, 0, -Math.sin(a) * 0.9); g.add(foot); }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 1.3, 8), iron); pole.position.y = 0.82; g.add(pole);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), iron); knot.position.y = 0.7; g.add(knot);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.44, 6), iron); bar.rotation.z = Math.PI / 2; bar.position.y = 1.42; g.add(bar);
    [[-0.22, 1.44, 0.16], [0, 1.5, 0.22], [0.22, 1.44, 0.16]].forEach(([x, y, h], i) => {
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.02, 0.02, 14), iron); dish.position.set(x, y, 0); g.add(dish);
      const c = candle(h, 0.02, i === 1 ? { intensity: 8, distance: 6 } : null); c.position.set(x, y + 0.01, 0); g.add(c);
      if (i !== 1) { const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 6), iron); arm.position.set(x, y - 0.03, 0); g.add(arm); }
    });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 6), iron); post.position.y = 1.46; g.add(post);
    scene.add(place(g, deg(-76), 1.2));
  }
  // side table with a globe
  {
    const g = new THREE.Group();
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 28), walnut); top.position.y = 0.62; g.add(top);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.62, 6), walnut); leg.position.set(Math.sin(a) * 0.2, 0.31, Math.cos(a) * 0.2); leg.rotation.z = Math.sin(a) * 0.08; g.add(leg); }
    const globe = new THREE.Group();
    const earthTex = textTex(1024, 512, (c, w, h) => drawMap(c, w, h, { frame: false, globe: true }));
    const earth = new THREE.Mesh(new THREE.SphereGeometry(0.17, 40, 24), mat({ map: earthTex, roughness: 0.6, envMapIntensity: 0.4 }));
    globe.add(earth);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.008, 6, 48), brass); ring.rotation.y = Math.PI / 2; globe.add(ring);
    globe.rotation.z = deg(23); globe.position.y = 0.88; g.add(globe);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.03, 0.1, 10), brass); stem.position.y = 0.69; g.add(stem);
    const books = new THREE.Mesh(rbox(0.22, 0.05, 0.16, 0.005), mat({ color: 0x5e2420 })); books.position.set(0.12, 0.665, 0.12); books.rotation.y = 0.5; g.add(books);
    animators.push((t, dt) => { earth.rotation.y += dt * 0.12; });
    scene.add(place(g, deg(-49), 1.45));
    hotspot(g, { label: "Travel", sub: travelSub, section: "travel" });
  }

  // ══════════════════════════════════════════════════════════════════════
  //  MUSIC: record player on a credenza, records on the wall
  // ══════════════════════════════════════════════════════════════════════
  {
    const g = new THREE.Group();
    const body = new THREE.Mesh(rbox(1.8, 0.62, 0.5, 0.02), walnut); body.position.y = 0.43; g.add(body);
    for (const x of [-0.45, 0.45]) { const door = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.54, 0.01), walnutDark); door.position.set(x, 0.43, 0.252); g.add(door);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), brass); knob.position.set(x + (x < 0 ? 0.36 : -0.36), 0.43, 0.265); g.add(knob); }
    for (const [x, z] of [[-0.8, -0.18], [0.8, -0.18], [-0.8, 0.18], [0.8, 0.18]]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.012, 0.12, 8), walnutDark); leg.position.set(x, 0.06, z); g.add(leg); }
    const topY = 0.74;
    // record player
    const rp = new THREE.Group();
    const plinth = new THREE.Mesh(rbox(0.52, 0.09, 0.42, 0.015), mat({ map: woodTex({ base: "#4a2c18", seed: 30 }), roughness: 0.4 })); plinth.position.y = 0.045; rp.add(plinth);
    const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.02, 48), iron); platter.position.set(-0.05, 0.1, 0); rp.add(platter);
    const disc = new THREE.Group();
    const grooves = canvasTex(512, 512, (c, w, h) => {
      c.fillStyle = "#0c0c0c"; c.fillRect(0, 0, w, h);
      for (let rr = 90; rr < 250; rr += 2) { c.strokeStyle = `rgba(255,255,255,${0.02 + (rr % 7) * 0.006})`; c.beginPath(); c.arc(w / 2, h / 2, rr, 0, Math.PI * 2); c.stroke(); }
      c.fillStyle = "#8c2a22"; c.beginPath(); c.arc(w / 2, h / 2, 80, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#e6d3a8"; c.beginPath(); c.arc(w / 2, h / 2 - 30, 20, 0, Math.PI * 2); c.fill();
    });
    const vinylTop = new THREE.Mesh(new THREE.CircleGeometry(0.15, 64), mat({ map: grooves, roughness: 0.25, envMapIntensity: 1 }));
    vinylTop.rotation.x = -Math.PI / 2; disc.add(vinylTop);
    disc.position.set(-0.05, 0.112, 0); rp.add(disc);
    const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.03, 6), brass); spindle.position.set(-0.05, 0.12, 0); rp.add(spindle);
    const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.05, 16), brass); pivot.position.set(0.19, 0.115, -0.13); rp.add(pivot);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.27, 8), brass);
    arm.rotation.z = Math.PI / 2; arm.rotation.y = -0.75; arm.position.set(0.1, 0.14, -0.05); rp.add(arm);
    const headshell = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.012, 0.02), iron); headshell.position.set(0.0, 0.135, 0.045); headshell.rotation.y = -0.75; rp.add(headshell);
    rp.position.set(-0.15, topY, 0); rp.rotation.y = 0.15; g.add(rp);
    animators.push((t, dt) => { disc.rotation.y -= dt * 1.6; });
    // a little speaker and a plant
    const spk = new THREE.Group();
    const cab = new THREE.Mesh(rbox(0.26, 0.36, 0.24, 0.015), walnut); cab.position.y = 0.18; spk.add(cab);
    for (const [y, r0] of [[0.24, 0.07], [0.1, 0.045]]) { const cone = new THREE.Mesh(new THREE.CircleGeometry(r0, 24), iron); cone.position.set(0, y, 0.121); spk.add(cone); const rim = new THREE.Mesh(new THREE.TorusGeometry(r0, 0.006, 6, 24), brass); rim.position.set(0, y, 0.122); spk.add(rim); }
    spk.position.set(-0.7, topY, 0); spk.rotation.y = 0.2; g.add(spk);
    const po = P.pothos(71, [0.6, 0.9, 0.5], "green", 1); po.position.set(0.62, topY, 0); g.add(po);
    // wall shelves: a row of record spines, and a display ledge above
    const shelf1 = new THREE.Mesh(rbox(1.7, 0.04, 0.34, 0.01), walnut); shelf1.position.set(0, 1.42, -0.08); g.add(shelf1);
    for (const x of [-0.75, 0.75]) { const br = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.26), iron); br.position.set(x, 1.32, -0.1); g.add(br); }
    const r = rng(77), spines = [];
    for (let x = -0.78; x < 0.5; x += 0.02 + r() * 0.012) spines.push({ x, lean: (r() - 0.5) * 0.04, color: BOOK_COLORS[Math.floor(r() * BOOK_COLORS.length)] });
    const sleeves = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat({ roughness: 0.7 }), spines.length);
    const m = new THREE.Matrix4(), cc = new THREE.Color(), q = new THREE.Quaternion(), e = new THREE.Euler();
    spines.forEach((s, i) => { m.compose(new THREE.Vector3(s.x, 1.44 + 0.155, -0.08), q.setFromEuler(e.set(0, 0, s.lean)), new THREE.Vector3(0.014, 0.31, 0.31)); sleeves.setMatrixAt(i, m); sleeves.setColorAt(i, cc.set(s.color)); });
    g.add(sleeves);
    const bookend = new THREE.Mesh(rbox(0.05, 0.2, 0.18, 0.01), brass); bookend.position.set(0.56, 1.54, -0.08); g.add(bookend);
    const shelf2 = new THREE.Mesh(rbox(1.7, 0.04, 0.24, 0.01), walnut); shelf2.position.set(0, 2.0, -0.12); g.add(shelf2);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.04, 0.015), walnut); lip.position.set(0, 2.04, -0.005); g.add(lip);
    MUSIC.slice(0, 5).forEach((item, i, arr) => {
      const sleeve = coverCase(item, "vinyl", 0.3, 0.3, 0.008);
      sleeve.position.set((i - (arr.length - 1) / 2) * 0.33, 2.02 + 0.15, -0.09); sleeve.rotation.x = -0.12; g.add(sleeve);
      hotspot(sleeve, { label: item.title, sub: [item.artist, item.note].filter(Boolean).join(" · ") || "Music", section: "music" });
    });
    const sign = brassSign("MUSIC", 0.42); sign.position.set(0, 1.42, 0.095); g.add(sign);
    place(g, deg(-103), 0.32); scene.add(g);
    hotspot(g, { label: "Music", sub: MUSIC.length ? plural(MUSIC.length, "record", "records") : "Nothing on the shelf yet", section: "music" });
  }

  // ══════════════════════════════════════════════════════════════════════
  //  SKILLS: the workbench
  // ══════════════════════════════════════════════════════════════════════
  {
    const g = new THREE.Group();
    const top = new THREE.Mesh(rbox(2.3, 0.08, 0.78, 0.01), butcher); top.position.y = 0.9; g.add(top);
    for (const [x, z] of [[-1.08, -0.32], [1.08, -0.32], [-1.08, 0.32], [1.08, 0.32]]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.86, 0.08), walnut); leg.position.set(x, 0.43, z); g.add(leg); }
    const low = new THREE.Mesh(rbox(2.2, 0.04, 0.7, 0.008), walnut); low.position.y = 0.2; g.add(low);
    // a wooden crate and a coil of rope underneath
    const crate = new THREE.Group();
    for (let i = 0; i < 3; i++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.02), butcher); sl.position.set(0, 0.06 + i * 0.1, 0.17); crate.add(sl); const sb = sl.clone(); sb.position.z = -0.17; crate.add(sb); }
    for (const x of [-0.24, 0.24]) { const side = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.28, 0.36), butcher); side.position.set(x, 0.14, 0); crate.add(side); }
    crate.position.set(-0.6, 0.22, 0); g.add(crate);
    const rope = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.04, 8, 24), mat({ color: 0xb59a6a, roughness: 1 })); rope.rotation.x = Math.PI / 2; rope.position.set(0.5, 0.26, 0); g.add(rope);
    // pegboard with tools
    const peg = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1), mat({ map: canvasTex(880, 440, (c, w, h) => {
      c.fillStyle = "#1c3527"; c.fillRect(0, 0, w, h); blotches(c, w, h, 60, "0,0,0", 0.3, 20, 80, 3);
      c.fillStyle = "#0a130d"; for (let x = 20; x < w; x += 22) for (let y = 20; y < h; y += 22) { c.beginPath(); c.arc(x, y, 3.5, 0, Math.PI * 2); c.fill(); }
    }), roughness: 0.6 }));
    peg.position.set(0, 1.78, -0.38); g.add(peg);
    const pegFrame = new THREE.Mesh(rbox(2.3, 1.2, 0.03, 0.01), walnutDark); pegFrame.position.set(0, 1.78, -0.4); g.add(pegFrame);
    const tool = (parts, x, y, rz = 0) => { const t = new THREE.Group(); parts.forEach(([geo, m, px, py]) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, 0); t.add(o); }); t.position.set(x, y, -0.35); t.rotation.z = rz; g.add(t); };
    tool([[new THREE.CylinderGeometry(0.014, 0.018, 0.3, 8), walnut, 0, 0], [new THREE.BoxGeometry(0.13, 0.04, 0.04), iron, 0, 0.16]], -0.75, 1.9);
    const sawShape = new THREE.Shape(); sawShape.moveTo(0, 0); sawShape.lineTo(0.42, 0.02); sawShape.lineTo(0.42, 0.07); sawShape.lineTo(0, 0.12); sawShape.closePath();
    tool([[new THREE.ShapeGeometry(sawShape), mat({ color: 0x9a9a9a, metalness: 0.9, roughness: 0.35, side: THREE.DoubleSide }), 0, 0], [rbox(0.1, 0.13, 0.03, 0.01), walnut, -0.04, 0.06]], -0.35, 1.9);
    tool([[new THREE.BoxGeometry(0.5, 0.035, 0.008), mat({ color: 0xc8a24a, roughness: 0.6 }), 0, 0]], 0.35, 2.15);
    tool([[new THREE.CylinderGeometry(0.01, 0.01, 0.22, 6), iron, 0, 0], [new THREE.CylinderGeometry(0.02, 0.02, 0.1, 8), mat({ color: 0x7c3424, roughness: 0.5 }), 0, -0.14]], 0.7, 1.75, 0.2);
    tool([[new THREE.TorusGeometry(0.09, 0.02, 6, 20), mat({ color: 0xb59a6a, roughness: 1 }), 0, 0]], 0.95, 1.55);
    tool([[new THREE.BoxGeometry(0.04, 0.24, 0.02), walnut, 0, 0], [new THREE.BoxGeometry(0.03, 0.12, 0.006), iron, 0, -0.17]], 0.05, 1.62);
    const topShelf = new THREE.Mesh(rbox(2.3, 0.04, 0.22, 0.008), walnut); topShelf.position.set(0, 2.42, -0.3); g.add(topShelf);
    const jarM = mat({ color: 0xcfe0d6, roughness: 0.1, transparent: true, opacity: 0.35, envMapIntensity: 1.2 });
    [-0.9, -0.7, -0.5].forEach((x, i) => { const j = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12 + i * 0.02, 14), jarM); j.position.set(x, 2.5 + i * 0.01, -0.3); g.add(j); const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 14), brass); lid.position.set(x, 2.57 + i * 0.02, -0.3); g.add(lid); });
    const pl = P.pilea(81, 1.2, "terracotta"); pl.position.set(0.85, 2.44, -0.3); g.add(pl);
    const sc = P.succulents(82); sc.position.set(1.02, 0.94, -0.26); g.add(sc);
    // a brass chamberstick to work by
    const stick = new THREE.Group();
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.015, 24), brass); dish.position.y = 0.008; stick.add(dish);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.006, 6, 24), brass); rim.rotation.x = Math.PI / 2; rim.position.y = 0.016; stick.add(rim);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 16), brass); handle.position.set(0.1, 0.02, 0); stick.add(handle);
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.05, 14), brass); sock.position.y = 0.04; stick.add(sock);
    const sc2 = candle(0.15, 0.02, { intensity: 4.5, distance: 4 }); sc2.position.y = 0.06; stick.add(sc2);
    stick.position.set(-0.88, 0.95, -0.12); g.add(stick);
    const bc = candleCluster(83); bc.scale.setScalar(0.55); bc.position.set(-0.62, 2.44, -0.3); g.add(bc);

    // one object per skill
    const n = SKILLS.length, x0 = -0.5, x1 = 0.85;
    SKILLS.forEach((s, i) => {
      const obj = skillObject(s, i);
      obj.position.set(n === 1 ? (x0 + x1) / 2 : x0 + ((x1 - x0) * i) / (n - 1 || 1), 0.94, 0.05);
      obj.scale.setScalar(1.7);
      g.add(obj);
      hotspot(obj, { label: s.title, sub: "Skills to be acquired", section: "skills" });
    });
    const sign = brassSign("SKILLS TO BE ACQUIRED", 0.9); sign.position.set(0, 0.86, 0.396); g.add(sign);
    place(g, deg(62), 0.55); scene.add(g);
  }

  function skillObject(s, i) {
    const g = new THREE.Group();
    if (s.object === "plane") {
      const cream = mat({ color: 0xe8dcc0, roughness: 0.45 }), red = mat({ color: 0x8c2a22, roughness: 0.4 });
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.02, 20), walnutDark); stand.position.y = 0.01; g.add(stand);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 6), brass); rod.position.y = 0.09; g.add(rod);
      const plane = new THREE.Group();
      const fus = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.02, 0.38, 18), cream); fus.rotation.z = -Math.PI / 2; plane.add(fus);
      const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.043, 0.06, 18), red); cowl.rotation.z = -Math.PI / 2; cowl.position.x = 0.2; plane.add(cowl);
      const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.04, 12), red); spinner.rotation.z = -Math.PI / 2; spinner.position.x = 0.25; plane.add(spinner);
      const prop = new THREE.Group();
      for (const a of [0, Math.PI]) { const blade = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.1, 0.014), walnutDark); blade.position.y = Math.cos(a) * 0.05; prop.add(blade); }
      prop.position.x = 0.245; plane.add(prop);
      const wing = new THREE.Mesh(rbox(0.1, 0.01, 0.6, 0.004), cream); wing.position.set(0.05, 0.045, 0); plane.add(wing);
      for (const z of [-0.29, 0.29]) { const tip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.011, 0.04), red); tip.position.set(0.05, 0.045, z); plane.add(tip); }
      for (const z of [-0.14, 0.14]) { const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.08, 4), iron); strut.position.set(0.05, 0.005, z * 0.9); strut.rotation.x = z > 0 ? 0.9 : -0.9; plane.add(strut); }
      const stab = new THREE.Mesh(rbox(0.05, 0.006, 0.2, 0.002), cream); stab.position.set(-0.17, 0.01, 0); plane.add(stab);
      const fin = new THREE.Mesh(rbox(0.06, 0.07, 0.006, 0.002), red); fin.position.set(-0.17, 0.045, 0); plane.add(fin);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.07), mat({ color: 0x1a2530, roughness: 0.1, envMapIntensity: 1.5 })); glass.position.set(0.1, 0.03, 0); plane.add(glass);
      plane.position.y = 0.2; plane.rotation.set(0.05, 0.6, 0.12); g.add(plane);
      animators.push((t, dt) => { prop.rotation.x += dt * 9; });
    } else if (s.object === "brush") {
      const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4), mat({ map: canvasTex(300, 400, (c, w, h) => {
        c.fillStyle = "#efe6d2"; c.fillRect(0, 0, w, h); speckle(c, w, h, 3000, 0.08);
        c.strokeStyle = "#151515"; c.lineCap = "round"; c.lineJoin = "round";
        const stroke = (pts, wd) => { c.lineWidth = wd; c.beginPath(); pts.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
        stroke([[88, 120], [92, 235]], 14);                        // 中
        stroke([[88, 122], [210, 116], [204, 232]], 13);
        stroke([[94, 228], [202, 226]], 11);
        stroke([[148, 62], [150, 330]], 17);
        c.fillStyle = "#b3261e"; c.fillRect(220, 330, 40, 40);     // red seal
        c.fillStyle = "#efe6d2"; c.fillRect(228, 338, 10, 24); c.fillRect(244, 338, 10, 24);
      }), roughness: 0.9 }));
      paper.rotation.x = -Math.PI / 2; paper.rotation.z = 0.15; paper.position.set(-0.08, 0.002, 0.02); g.add(paper);
      const stone = new THREE.Mesh(rbox(0.13, 0.03, 0.2, 0.01), mat({ color: 0x2a2a2e, roughness: 0.35, envMapIntensity: 0.8 })); stone.position.set(0.16, 0.015, -0.04); g.add(stone);
      const ink = new THREE.Mesh(new THREE.CircleGeometry(0.04, 20), mat({ color: 0x050505, roughness: 0.05, envMapIntensity: 2 })); ink.rotation.x = -Math.PI / 2; ink.position.set(0.16, 0.031, -0.08); g.add(ink);
      const rest = new THREE.Mesh(rbox(0.1, 0.025, 0.03, 0.01), mat({ color: 0x3c5a48, roughness: 0.4 })); rest.position.set(0.12, 0.012, 0.11); g.add(rest);
      const brush = new THREE.Group();
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.008, 0.22, 8), mat({ color: 0xc9a870, roughness: 0.6 })); brush.add(handle);
      const tipM = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.045, 10), mat({ color: 0x151210, roughness: 0.8 })); tipM.rotation.x = Math.PI; tipM.position.y = -0.13; brush.add(tipM);
      brush.rotation.z = Math.PI / 2; brush.rotation.y = 0.35; brush.position.set(0.11, 0.032, 0.11); g.add(brush);
      const book = new THREE.Mesh(rbox(0.16, 0.035, 0.22, 0.005), mat({ color: 0x8c2a22, roughness: 0.6 })); book.position.set(-0.3, 0.018, -0.12); book.rotation.y = 0.3; g.add(book);
    } else {
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 20), mat({ color: 0xd8ece0, roughness: 0.08, transparent: true, opacity: 0.35, envMapIntensity: 1.5 })); jar.position.y = 0.1; g.add(jar);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.025, 20), brass); lid.position.y = 0.21; g.add(lid);
      const lbl = new THREE.Mesh(new THREE.CylinderGeometry(0.0705, 0.0705, 0.08, 20, 1, true, -0.9, 1.8), mat({ map: textTex(256, 96, (c, w, h) => {
        c.fillStyle = "#efe6d2"; c.fillRect(0, 0, w, h); c.fillStyle = "#2b1c0a"; c.font = 'italic 34px "Instrument Serif", Georgia, serif'; c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText(s.title.split(/\s+/).slice(0, 2).join(" "), w / 2, h / 2 + 2);
      }), roughness: 0.9 }));
      lbl.position.y = 0.1; g.add(lbl);
    }
    return g;
  }

  // ══════════════════════════════════════════════════════════════════════
  //  MOVIES + TV: DVD shelf with a little television on top
  // ══════════════════════════════════════════════════════════════════════
  function coverCase(item, kind, w, h, d) {
    const tex = textTex(kind === "vinyl" ? 360 : 280, 360 * (kind === "vinyl" ? 1 : 1.42) | 0, (c, cw, ch) => drawCover(c, cw, ch, item, kind, item._img));
    loadCoverImage(item, "").then((img) => { if (img) { item._img = img; const cv = tex.image; drawCover(cv.getContext("2d"), cv.width, cv.height, item, kind, img); tex.needsUpdate = true; } });
    const side = mat({ color: kind === "vinyl" ? 0xd9ccb0 : 0x141414, roughness: 0.4 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, side, side, mat({ map: tex, roughness: 0.35, envMapIntensity: 0.6 }), side]);
    const grp = new THREE.Group(); grp.add(box); return grp;
  }
  function brassSign(text, width) {
    const hgt = 0.075;
    return new THREE.Mesh(new THREE.PlaneGeometry(width, hgt), mat({ map: textTex(Math.round(width * 1400), 105, (c, w, h) => {
      const grd = c.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, "#d8b264"); grd.addColorStop(1, "#946c2a");
      c.fillStyle = grd; c.beginPath(); c.roundRect(0, 0, w, h, 18); c.fill();
      c.fillStyle = "#2b1c0a"; c.font = '500 50px "IBM Plex Mono", monospace'; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, w / 2, h / 2 + 3);
    }), metalness: 0.6, roughness: 0.35 }));
  }
  {
    const W = 1.3, H = 2.05, D = 0.34, T = 0.05;
    const g = new THREE.Group();
    const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
    add(rbox(T, H, D, 0.01), walnut, -W / 2 + T / 2, H / 2, 0);
    add(rbox(T, H, D, 0.01), walnut, W / 2 - T / 2, H / 2, 0);
    add(rbox(W + 0.06, T, D + 0.04, 0.01), walnut, 0, H, 0);
    add(rbox(W, 0.1, D, 0.01), walnutDark, 0, 0.05, 0);
    add(new THREE.BoxGeometry(W, H, 0.02), walnutDark, 0, H / 2, -D / 2 + 0.01);
    const ledges = [{ y: 1.3, label: "MOVIES", items: MOVIES, key: "movies", name: "Movies" }, { y: 0.62, label: "TV SHOWS", items: TV, key: "tv", name: "TV shows" }];
    ledges.forEach((L) => {
      const lg = new THREE.Group();
      const board = new THREE.Mesh(rbox(W - T * 2, 0.035, D, 0.006), walnut); board.position.y = 0; lg.add(board);
      const lip = new THREE.Mesh(new THREE.BoxGeometry(W - T * 2, 0.05, 0.015), walnut); lip.position.set(0, 0.03, D / 2 - 0.01); lg.add(lip);
      const sign = brassSign(L.label, 0.34); sign.position.set(0, 0.03, D / 2 + 0.0); lg.add(sign);
      const items = L.items.slice(0, 5);
      items.forEach((item, i) => {
        const dvd = coverCase(item, "dvd", 0.19, 0.27, 0.018);
        dvd.position.set((i - (items.length - 1) / 2) * 0.22, 0.155, 0.02); dvd.rotation.x = -0.13;
        lg.add(dvd);
        hotspot(dvd, { label: item.title, sub: item.note || L.name, section: L.key });
      });
      lg.position.y = L.y; g.add(lg);
      hotspot(lg, { label: L.name, sub: items.length ? plural(L.items.length, "title", "titles") : "Nothing on the shelf yet", section: L.key });
    });
    // bottom shelf: rows of DVD spines
    const r = rng(91), sp = [];
    for (let x = -W / 2 + T + 0.02; x < W / 2 - T - 0.03; x += 0.021) sp.push({ x, color: ["#141414", "#2a2a30", "#1d2a44", "#5e2420", "#d9ccb0", "#2e3b2a"][Math.floor(r() * 6)] });
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat({ roughness: 0.4 }), sp.length);
    const m = new THREE.Matrix4(), cc = new THREE.Color();
    sp.forEach((s, i) => { m.makeScale(0.016, 0.19, 0.27); m.setPosition(s.x, 0.1 + 0.095, -0.02); inst.setMatrixAt(i, m); inst.setColorAt(i, cc.set(s.color)); });
    g.add(inst);
    // little television on top
    const tv = new THREE.Group();
    tv.add(new THREE.Mesh(rbox(0.52, 0.4, 0.38, 0.06, 4), walnut));
    const screenTex = canvasTex(256, 200, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.6); gr.addColorStop(0, "#5a7a90"); gr.addColorStop(1, "#142028"); c.fillStyle = gr; c.fillRect(0, 0, w, h); speckle(c, w, h, 5000, 0.25, 12); });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.24), mat({ map: screenTex, color: 0x334048, roughness: 0.15, envMapIntensity: 1.2 }));
    screen.position.set(-0.05, 0.01, 0.191); tv.add(screen);
    const bezel = new THREE.Mesh(rbox(0.34, 0.28, 0.02, 0.03), iron); bezel.position.set(-0.05, 0.01, 0.18); tv.add(bezel);
    for (const y of [0.08, -0.04]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 12), brass); k.rotation.x = Math.PI / 2; k.position.set(0.19, y, 0.195); tv.add(k); }
    for (const s of [-1, 1]) { const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.34, 4), brass); ant.position.set(s * 0.08, 0.34, 0); ant.rotation.z = -s * 0.45; tv.add(ant); }
    tv.position.set(-0.2, H + 0.225, 0); tv.rotation.y = 0.12; g.add(tv);
    const fill = new THREE.PointLight(0xffa458, 4, 3.5, 2); fill.position.set(0, 1.5, 1.1); g.add(fill);
    flames.push({ fl: new THREE.Group(), pl: fill, base: 4, p: 5.5 });
    const cc2 = candle(0.2, 0.04); cc2.position.set(0.16, H + 0.025, 0.06); g.add(cc2);
    const f = P.fern(93, 0.75, "terracotta"); f.position.set(0.42, H + 0.025, 0); g.add(f);
    const vn = P.vine(new THREE.Vector3(0.5, H + 0.05, 0.12), 1.0, 94, new THREE.Vector3(0.05, 0, 0.1)); g.add(vn);
    place(g, deg(103), 0.3); scene.add(g);
  }

  // candles gathered on the floor here and there
  [[-42, 0.45, 91], [41, 0.4, 92], [-118, 0.5, 93], [118, 0.5, 94]].forEach(([a, inset, seed]) => {
    const c = candleCluster(seed); c.rotation.y = seed; scene.add(place(c, deg(a), inset));
  });
  // a green leather ottoman, and a stack of books by the armchair
  {
    const o = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.36, 32), leatherGreen); body.position.y = 0.22; o.add(body);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 10, 32), leatherGreen); rim.rotation.x = Math.PI / 2; rim.position.y = 0.4; o.add(rim);
    const topD = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 32), leatherGreen); topD.position.y = 0.42; o.add(topD);
    const btn = mat({ color: 0x0c1a12 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const b = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), btn); b.position.set(Math.sin(a) * 0.18, 0.44, Math.cos(a) * 0.18); o.add(b); }
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.78; const ft = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), walnutDark); ft.position.set(Math.sin(a) * 0.26, 0.03, Math.cos(a) * 0.26); o.add(ft); }
    const bk = new THREE.Mesh(rbox(0.2, 0.04, 0.28, 0.006), mat({ color: 0x1d2a44 })); bk.position.set(0.05, 0.46, 0); bk.rotation.y = 0.4; o.add(bk);
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.012, 24), brass); tray.position.set(-0.1, 0.446, 0.08); o.add(tray);
    const oc = candleCluster(95); oc.scale.setScalar(0.6); oc.position.set(-0.1, 0.452, 0.08); o.add(oc);
    o.position.set(1.75, 0, -3.1); scene.add(o);
    const stack = new THREE.Group();
    for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(rbox(0.3 - i * 0.02, 0.055, 0.22, 0.006), mat({ color: BOOK_COLORS[(i * 7) % BOOK_COLORS.length], roughness: 0.8 })); b.position.y = 0.03 + i * 0.056; b.rotation.y = (i % 2 ? 0.15 : -0.1); stack.add(b); }
    scene.add(place(stack, deg(-70), 2.9));
  }

  // ══════════════════════════════════════════════════════════════════════
  //  ART: an easel with a painting in progress
  // ══════════════════════════════════════════════════════════════════════
  {
    const g = new THREE.Group();
    const leg = (x, z, rx, rz, len) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, len, 8), walnut); o.position.set(x, len / 2 * Math.cos(rz), z); o.rotation.set(rx, 0, rz); g.add(o); };
    leg(-0.3, 0.05, 0, -0.16, 1.75); leg(0.3, 0.05, 0, 0.16, 1.75); leg(0, -0.35, -0.3, 0, 1.6);
    const ledge = new THREE.Mesh(rbox(0.72, 0.03, 0.08, 0.008), walnut); ledge.position.set(0, 0.72, 0.1); g.add(ledge);
    const clamp = new THREE.Mesh(rbox(0.1, 0.04, 0.05, 0.008), walnut); clamp.position.set(0, 1.5, 0.08); g.add(clamp);
    const paintTex = canvasTex(512, 640, (c, w, h) => {
      c.fillStyle = "#e9dfc9"; c.fillRect(0, 0, w, h);
      const sky = c.createLinearGradient(0, 0, 0, h * 0.6); sky.addColorStop(0, "#27405a"); sky.addColorStop(1, "#d9996a");
      c.fillStyle = sky; c.fillRect(30, 30, w - 60, h * 0.55);
      c.fillStyle = "#f3d9a4"; c.beginPath(); c.arc(w * 0.66, h * 0.4, 44, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#2e4a35"; c.beginPath(); c.moveTo(30, h * 0.62); for (let x = 30; x <= w - 30; x += 10) c.lineTo(x, h * 0.5 - Math.sin(x * 0.02) * 40 - Math.sin(x * 0.055) * 14); c.lineTo(w - 30, h * 0.62); c.fill();
      c.fillStyle = "#1c3024"; c.fillRect(30, h * 0.6, w - 60, h * 0.1);
      // the bottom is still pencil sketch: not finished yet
      c.strokeStyle = "rgba(60,50,40,.5)"; c.lineWidth = 2;
      for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(50, h * 0.72 + i * 26); c.bezierCurveTo(w * 0.3, h * 0.7 + i * 30, w * 0.6, h * 0.76 + i * 22, w - 50, h * 0.72 + i * 28); c.stroke(); }
      const r = rng(55); c.lineWidth = 6; c.lineCap = "round";
      for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(${r() < 0.5 ? "240,200,140" : "40,70,90"},.35)`; const x = 40 + r() * (w - 80), y = 40 + r() * h * 0.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 20 + r() * 30, y + (r() - 0.5) * 8); c.stroke(); }
    });
    const canvasBoard = new THREE.Mesh(rbox(0.62, 0.78, 0.025, 0.004), [mat({ color: 0xd8ccb0, roughness: 0.9 }), mat({ color: 0xd8ccb0, roughness: 0.9 }), mat({ color: 0xd8ccb0, roughness: 0.9 }), mat({ color: 0xd8ccb0, roughness: 0.9 }), mat({ map: paintTex, roughness: 0.8 }), mat({ color: 0xbfae8a, roughness: 0.9 })]);
    canvasBoard.position.set(0, 1.12, 0.11); canvasBoard.rotation.x = -0.1; g.add(canvasBoard);
    // a palette and brushes on a stool beside it
    const stool = new THREE.Group();
    const seatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.035, 20), walnut); seatTop.position.y = 0.5; stool.add(seatTop);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; const l = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.5, 6), walnut); l.position.set(Math.sin(a) * 0.12, 0.25, Math.cos(a) * 0.12); stool.add(l); }
    const palette = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.01, 24), mat({ color: 0x8a6238, roughness: 0.6 })); palette.scale.z = 0.75; palette.position.y = 0.523; stool.add(palette);
    ["#b3261e", "#e0b040", "#27405a", "#e9dfc9", "#2e4a35"].forEach((col, i) => { const blob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 6), mat({ color: col, roughness: 0.3 })); blob.scale.y = 0.4; blob.position.set(Math.cos(i * 0.9) * 0.08, 0.53, Math.sin(i * 0.9) * 0.055); stool.add(blob); });
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 14), mat({ color: 0x9a6a3a, roughness: 0.5 })); jar.position.set(-0.08, 0.565, -0.06); stool.add(jar);
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.2, 5), mat({ color: 0xc9a870 })); b.position.set(-0.08 + (i - 1) * 0.012, 0.66, -0.06); b.rotation.z = (i - 1) * 0.2; stool.add(b); }
    stool.position.set(0.52, 0, 0.2); g.add(stool);
    const e = place(g, deg(47), 1.35); e.rotation.y += 0.35; scene.add(e);
    hotspot(g, { label: "Art", sub: "Nothing hung yet", section: "art" });
  }

  // ══════════════════════════════════════════════════════════════════════
  //  A BENGAL CAT, wandering about
  // ══════════════════════════════════════════════════════════════════════
  {
    const cat = bengalCat();
    scene.add(cat.root);
    animators.push((t, dt, cam) => cat.update(t, dt, cam));
    catRef = cat;
    hotspot(cat.root, { label: "The Bengal cat", sub: "Click to pet", done: "Purrrr…", action: cat.pet });
  }

  // ── shadows + hover highlighting ──────────────────────────────────────
  scene.traverse((o) => {
    if (!o.isMesh) return;
    o.receiveShadow = true;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    o.castShadow = !ms.some((m) => m.alphaTest > 0 || m.side === THREE.BackSide || m.isMeshBasicMaterial || m.transparent);
  });
  // each mesh inside a hotspot gets its own material, so it can glow on hover
  for (const h of hotspots) h.obj.traverse((o) => {
    if (!o.isMesh || o.userData.ownMat) return;
    o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
    o.userData.ownMat = true;
  });
  const box = new THREE.Box3();
  scene.updateMatrixWorld(true);
  for (const h of hotspots) { box.setFromObject(h.obj); h.focus = box.getCenter(new THREE.Vector3()); h.obj.userData.hotspot = h; }

  return {
    scene,
    get cat() { return catRef; },
    hotspots,
    update: (t, dt, cam) => animators.forEach((f) => f(t, dt, cam)),
    refreshText() {
      for (const { t, draw } of textTextures) { const cv = t.image, c = cv.getContext("2d"); c.clearRect(0, 0, cv.width, cv.height); draw(c, cv.width, cv.height); t.needsUpdate = true; }
    },
  };
}

/** Make everything in a hotspot glow a little (or stop). */
export function setGlow(obj, on) {
  obj.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m.emissive) continue;
      const base = (m.userData.baseEmissive ??= m.emissive.getHex());
      m.emissive.setHex(on ? 0x3a2410 : base);
    }
  });
}
