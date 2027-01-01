// Procedural house plants: monstera, fern, snake plant, pothos (trailing), pilea, succulents.
// Leaves are bent planes with painted, alpha-cut canvas textures.
import * as THREE from "three";
import { rng, canvasTex, mat } from "./lib.js";

// ── leaf textures ─────────────────────────────────────────────────────────
function leafCanvas(kind) {
  return canvasTex(256, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cx = w / 2;
    const fillGrad = (c0, c1) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, c0); gr.addColorStop(1, c1); return gr; };
    if (kind === "monstera") {
      g.fillStyle = fillGrad("#1f4a2a", "#2f6a38");
      g.beginPath(); g.moveTo(cx, h * 0.98);
      g.bezierCurveTo(w * 1.05, h * 0.85, w * 1.02, h * 0.2, cx, h * 0.02);
      g.bezierCurveTo(-w * 0.02, h * 0.2, -w * 0.05, h * 0.85, cx, h * 0.98); g.fill();
      // the splits
      g.globalCompositeOperation = "destination-out";
      for (let i = 0; i < 7; i++) {
        const y = h * (0.18 + i * 0.11);
        for (const s of [-1, 1]) {
          g.beginPath(); g.moveTo(cx + s * w * 0.56, y - h * 0.05);
          g.quadraticCurveTo(cx + s * w * 0.28, y + h * 0.01, cx + s * w * 0.1, y + h * 0.05);
          g.quadraticCurveTo(cx + s * w * 0.3, y - h * 0.005, cx + s * w * 0.56, y - h * 0.02); g.fill();
        }
        if (i > 1 && i < 6) for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * w * 0.2, y - h * 0.045, w * 0.028, h * 0.012, 0, 0, Math.PI * 2); g.fill(); }
      }
      g.globalCompositeOperation = "source-over";
    } else if (kind === "heart") {
      g.fillStyle = fillGrad("#2f6b2c", "#4a8a3a");
      g.beginPath(); g.moveTo(cx, h * 0.02);
      g.bezierCurveTo(w * 0.98, h * 0.35, w * 0.9, h * 0.92, cx, h * 0.86);
      g.bezierCurveTo(w * 0.1, h * 0.92, w * 0.02, h * 0.35, cx, h * 0.02); g.fill();
      g.fillStyle = "rgba(230,220,140,.25)";                // pothos variegation
      for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(cx + (i % 2 ? 30 : -34), h * (0.3 + i * 0.09), 14, 40, (i % 2 ? 0.4 : -0.4), 0, Math.PI * 2); g.fill(); }
    } else if (kind === "fern") {
      g.strokeStyle = "#2e5a22"; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, h); g.lineTo(cx, 0); g.stroke();
      for (let i = 0; i < 26; i++) {
        const y = h * (0.04 + i * 0.037), len = w * 0.46 * Math.sin(Math.PI * (0.12 + (i / 26) * 0.85));
        g.fillStyle = i % 2 ? "#3c7a2c" : "#346d28";
        for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * len / 2, y + 6, len / 2, 7, s * 0.35, 0, Math.PI * 2); g.fill(); }
      }
    } else if (kind === "snake") {
      g.fillStyle = fillGrad("#2a4a26", "#3e6a34");
      g.beginPath(); g.moveTo(cx - w * 0.3, h); g.quadraticCurveTo(cx - w * 0.34, h * 0.3, cx, 0); g.quadraticCurveTo(cx + w * 0.34, h * 0.3, cx + w * 0.3, h); g.fill();
      g.save(); g.clip();
      g.strokeStyle = "rgba(170,190,110,.35)"; g.lineWidth = 6;
      for (let y = 20; y < h; y += 28) { g.beginPath(); for (let x = 0; x < w; x += 8) g.lineTo(x, y + Math.sin(x * 0.08 + y) * 6); g.stroke(); }
      g.strokeStyle = "#c9b24a"; g.lineWidth = 10; g.beginPath(); g.moveTo(cx - w * 0.3, h); g.quadraticCurveTo(cx - w * 0.34, h * 0.3, cx, 0); g.quadraticCurveTo(cx + w * 0.34, h * 0.3, cx + w * 0.3, h); g.stroke();
      g.restore();
    } else if (kind === "round") {
      g.fillStyle = fillGrad("#3a7a34", "#4f9442");
      g.beginPath(); g.arc(cx, h / 2, w * 0.46, 0, Math.PI * 2); g.fill();
    }
    // midrib + veins
    if (kind !== "fern" && kind !== "snake") {
      g.strokeStyle = "rgba(200,230,150,.35)"; g.lineWidth = 3;
      g.beginPath(); g.moveTo(cx, h * 0.97); g.lineTo(cx, h * 0.06); g.stroke();
      g.lineWidth = 1.5; g.globalCompositeOperation = "source-atop";
      for (let i = 0; i < 9; i++) { const y = h * (0.2 + i * 0.08); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx, y + 20); g.quadraticCurveTo(cx + s * w * 0.2, y, cx + s * w * 0.45, y - 24); g.stroke(); } }
      g.globalCompositeOperation = "source-over";
    }
  });
}
const LEAF = {};
const leafMat = (kind) => (LEAF[kind] ||= mat({ map: leafCanvas(kind), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.55, envMapIntensity: 0.5 }));

/** A plane leaf of given width/length, bent along its length (curl) and cupped across. */
function leafGeo(w, l, curl = 0.6, cup = 0.15, segs = 8) {
  const g = new THREE.PlaneGeometry(w, l, 2, segs);
  g.translate(0, l / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), t = p.getY(i) / l;
    const a = curl * t;
    const y = curl ? (Math.sin(a) / curl) * l : t * l;
    const z = curl ? ((1 - Math.cos(a)) / curl) * l : 0;
    p.setXYZ(i, x, y, z - cup * (x / w) * (x / w) * w * 4);
  }
  g.computeVertexNormals();
  return g;
}

// ── pots ──────────────────────────────────────────────────────────────────
const POT_COLORS = { terracotta: 0x9a5234, green: 0x1f3d2c, cream: 0xd9ccb0, brass: 0xb08a40, charcoal: 0x2a2624 };
export function pot(r = 0.22, h = 0.32, style = "terracotta") {
  const g = new THREE.Group();
  const m = mat({ color: POT_COLORS[style], roughness: style === "brass" ? 0.35 : style === "green" ? 0.3 : 0.85, metalness: style === "brass" ? 0.8 : 0 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.78, h, 28), m);
  body.position.y = h / 2; g.add(body);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.98, r * 0.09, 8, 28), m);
  rim.rotation.x = Math.PI / 2; rim.position.y = h; g.add(rim);
  const soil = new THREE.Mesh(new THREE.CircleGeometry(r * 0.92, 24), mat({ color: 0x2a1c12, roughness: 1 }));
  soil.rotation.x = -Math.PI / 2; soil.position.y = h - 0.03; g.add(soil);
  g.userData.top = h - 0.02;
  return g;
}

// build many leaves of one kind as one instanced mesh
function leaves(kind, geo, list) {
  const m = new THREE.InstancedMesh(geo, leafMat(kind), list.length);
  const o = new THREE.Object3D();
  list.forEach((L, i) => {
    o.position.copy(L.p); o.rotation.set(0, 0, 0);
    o.rotation.order = "YXZ"; o.rotation.y = L.yaw; o.rotation.x = L.tilt; o.rotation.z = L.roll || 0;
    o.scale.setScalar(L.s || 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
  });
  m.castShadow = true;
  return m;
}
const stemMat = mat({ color: 0x2f5a26, roughness: 0.8 });
function stem(a, b, bend = 0.15, r = 0.008) {
  const mid = a.clone().lerp(b, 0.5); mid.y += bend;
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 8, r, 5), stemMat);
}

// ── plants ────────────────────────────────────────────────────────────────
export function monstera(seed = 1, scale = 1) {
  const r = rng(seed), g = new THREE.Group();
  const p = pot(0.32, 0.46, "green"); g.add(p);
  const list = [];
  for (let i = 0; i < 11; i++) {
    const yaw = (i / 11) * Math.PI * 2 + r() * 0.4, rad = 0.15 + r() * 0.45, hgt = 0.7 + r() * 0.9;
    const tip = new THREE.Vector3(Math.sin(yaw) * rad, p.userData.top + hgt, Math.cos(yaw) * rad);
    g.add(stem(new THREE.Vector3(0, p.userData.top, 0), tip, 0.1, 0.012));
    list.push({ p: tip, yaw, tilt: 0.9 + r() * 0.6, roll: (r() - 0.5) * 0.4, s: 0.8 + r() * 0.4 });
  }
  g.add(leaves("monstera", leafGeo(0.55, 0.62, 0.5, 0.06), list));
  g.scale.setScalar(scale);
  return g;
}

export function fern(seed = 2, scale = 1, potStyle = "terracotta") {
  const r = rng(seed), g = new THREE.Group();
  const p = pot(0.2, 0.26, potStyle); g.add(p);
  const list = [];
  for (let i = 0; i < 22; i++) {
    const yaw = r() * Math.PI * 2;
    list.push({ p: new THREE.Vector3(Math.sin(yaw) * 0.04, p.userData.top, Math.cos(yaw) * 0.04), yaw, tilt: 0.25 + r() * 0.5, s: 0.7 + r() * 0.5 });
  }
  g.add(leaves("fern", leafGeo(0.2, 0.75, 2.2, 0.02, 12), list));
  g.scale.setScalar(scale);
  return g;
}

export function snakePlant(seed = 3, scale = 1) {
  const r = rng(seed), g = new THREE.Group();
  const p = pot(0.2, 0.34, "terracotta"); g.add(p);
  const list = [];
  for (let i = 0; i < 9; i++) {
    const yaw = r() * Math.PI * 2, d = r() * 0.1;
    list.push({ p: new THREE.Vector3(Math.sin(yaw) * d, p.userData.top - 0.02, Math.cos(yaw) * d), yaw: r() * Math.PI, tilt: (r() - 0.5) * 0.35, s: 0.7 + r() * 0.5 });
  }
  g.add(leaves("snake", leafGeo(0.13, 0.85, 0.15, 0.08), list));
  g.scale.setScalar(scale);
  return g;
}

/** Trailing vine (pothos) hanging from `start`, falling `len` metres. Returns a group. */
export function vine(start, len, seed = 4, drift = new THREE.Vector3(0, 0, 0.25)) {
  const r = rng(seed), g = new THREE.Group();
  const pts = [];
  const n = 8;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push(new THREE.Vector3(
      start.x + drift.x * Math.sin(t * 2) + (r() - 0.5) * 0.06,
      start.y - len * t,
      start.z + drift.z * Math.sin(t * 1.6) + (r() - 0.5) * 0.06));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.006, 4), stemMat));
  const list = [];
  const count = Math.round(len * 22);
  for (let i = 0; i < count; i++) {
    const t = (i + r() * 0.5) / count, pnt = curve.getPoint(t);
    const yaw = r() * Math.PI * 2;
    list.push({ p: pnt, yaw, tilt: -1.9 - r() * 0.6, s: 0.55 + r() * 0.45 * (1 - t * 0.5) });
  }
  g.add(leaves("heart", leafGeo(0.09, 0.12, 0.3, 0.1, 3), list));
  return g;
}

/** A pot of pothos with vines spilling over the edge. */
export function pothos(seed = 5, lengths = [0.7, 1.1, 0.5], style = "terracotta", scale = 1) {
  const r = rng(seed), g = new THREE.Group();
  const p = pot(0.15, 0.18, style); g.add(p);
  const top = new THREE.Vector3(0, p.userData.top + 0.02, 0);
  // a tuft on top
  const tuft = [];
  for (let i = 0; i < 16; i++) { const yaw = r() * Math.PI * 2; tuft.push({ p: top.clone().add(new THREE.Vector3(Math.sin(yaw) * 0.06, 0, Math.cos(yaw) * 0.06)), yaw, tilt: 0.4 + r() * 0.7, s: 0.9 + r() * 0.4 }); }
  g.add(leaves("heart", leafGeo(0.09, 0.12, 0.3, 0.1, 3), tuft));
  lengths.forEach((L, i) => {
    const a = (i / lengths.length) * Math.PI * 2 + r();
    const s = new THREE.Vector3(Math.sin(a) * 0.15, top.y, Math.cos(a) * 0.15);
    g.add(vine(s, L, seed * 10 + i, new THREE.Vector3(Math.sin(a) * 0.2, 0, Math.cos(a) * 0.2)));
  });
  g.scale.setScalar(scale);
  return g;
}

export function pilea(seed = 6, scale = 1, style = "cream") {
  const r = rng(seed), g = new THREE.Group();
  const p = pot(0.1, 0.12, style); g.add(p);
  const list = [];
  for (let i = 0; i < 14; i++) {
    const yaw = r() * Math.PI * 2, d = 0.05 + r() * 0.1, hgt = 0.08 + r() * 0.14;
    const tip = new THREE.Vector3(Math.sin(yaw) * d, p.userData.top + hgt, Math.cos(yaw) * d);
    g.add(stem(new THREE.Vector3(0, p.userData.top, 0), tip, 0.03, 0.003));
    list.push({ p: tip, yaw, tilt: 1.3 + r() * 0.3, s: 1 });
  }
  g.add(leaves("round", leafGeo(0.08, 0.08, 0.1, 0.05, 2), list));
  g.scale.setScalar(scale);
  return g;
}

export function succulents(seed = 7) {
  const r = rng(seed), g = new THREE.Group();
  const p = pot(0.11, 0.09, "charcoal"); g.add(p);
  const m = mat({ color: 0x7a9a78, roughness: 0.6 });
  for (let i = 0; i < 5; i++) {
    const rosette = new THREE.Group();
    for (let k = 0; k < 10; k++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 5), m);
      leaf.position.set(0, 0.02, 0); leaf.rotation.set(0.9 - (k % 3) * 0.25, (k / 10) * Math.PI * 2, 0, "YXZ");
      leaf.translateY(0.025); rosette.add(leaf);
    }
    const a = r() * Math.PI * 2, d = r() * 0.06;
    rosette.position.set(Math.sin(a) * d, p.userData.top, Math.cos(a) * d);
    g.add(rosette);
  }
  return g;
}

/** Macramé-style hanging planter: ropes from `anchorY` down to a pot of pothos. */
export function hangingPlant(anchorY, potY, seed = 8, lengths = [0.8, 1.2, 0.6, 1.0]) {
  const g = new THREE.Group();
  const p = pothos(seed, lengths, "cream", 1);
  p.position.y = potY; g.add(p);
  const rope = mat({ color: 0xc9b48a, roughness: 1 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const a0 = new THREE.Vector3(0, anchorY, 0), b = new THREE.Vector3(Math.sin(a) * 0.15, potY + 0.12, Math.cos(a) * 0.15);
    const len = a0.distanceTo(b);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, len, 4), rope);
    c.position.copy(a0).lerp(b, 0.5); c.lookAt(b); c.rotateX(Math.PI / 2);
    g.add(c);
  }
  return g;
}
