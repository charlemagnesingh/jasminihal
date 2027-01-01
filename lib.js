// Small helpers shared by the outdoor scene and the room.
import * as THREE from "three";

export function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const sm = (t) => t * t * (3 - 2 * t);
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const h = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return L(
    L(L(h(0, 0, 0), h(1, 0, 0), xf), L(h(0, 1, 0), h(1, 1, 0), xf), yf),
    L(L(h(0, 0, 1), h(1, 0, 1), xf), L(h(0, 1, 1), h(1, 1, 1), xf), yf), zf);
}
export const fbm = (x, y, z) => noise3(x, y, z) * 0.6 + noise3(x * 2.1, y * 2.1, z * 2.1) * 0.3 + noise3(x * 4.3, y * 4.3, z * 4.3) * 0.1;

export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
export function speckle(g, w, h, n, alpha, seed = 7) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${alpha * r()})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
}
export function blotches(g, w, h, n, rgb, alpha, rMin, rMax, seed = 3) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, rad = rMin + r() * (rMax - rMin), a = alpha * r();
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, `rgba(${rgb},${a})`); grd.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grd; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}

/** Wood grain. planks > 0 adds plank seams (for floors). */
export function woodTex({ base = "#3a2414", w = 512, h = 512, planks = 0, repeat, seed = 1, grain = 1 } = {}) {
  return canvasTex(w, h, (g) => {
    const r = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const rows = planks || 1;
    for (let p = 0; p < rows; p++) {
      const y0 = (p * h) / rows, ph = h / rows;
      if (planks) {   // each plank a slightly different tone, with staggered joints
        let x = -r() * w * 0.5;
        while (x < w) {
          const len = w * (0.35 + r() * 0.5);
          g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,220,180"},${0.04 + r() * 0.08})`;
          g.fillRect(x, y0, len, ph);
          g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(x, y0, 2, ph);
          x += len;
        }
      }
      for (let i = 0; i < 70 * grain; i++) {   // grain streaks
        const yy = y0 + r() * ph, amp = 1 + r() * 4, f = 0.004 + r() * 0.01, ph0 = r() * 6;
        g.strokeStyle = `rgba(${r() < 0.7 ? "0,0,0" : "255,210,160"},${0.05 + r() * 0.12})`;
        g.lineWidth = 0.6 + r() * 2;
        g.beginPath();
        for (let x = 0; x <= w; x += 8) g.lineTo(x, yy + Math.sin(x * f + ph0) * amp + Math.sin(x * f * 3.7) * amp * 0.3);
        g.stroke();
      }
      if (planks) { g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(0, y0, w, 2); }
    }
    for (let i = 0; i < 3; i++) {             // a few knots
      const x = r() * w, y = r() * h;
      for (let k = 6; k > 0; k--) { g.strokeStyle = `rgba(0,0,0,${0.06 * k})`; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, k * 4, k * 1.6, 0, 0, Math.PI * 2); g.stroke(); }
    }
    speckle(g, w, h, w * h * 0.02, 0.06, seed + 2);
  }, repeat);
}

/** MeshStandardMaterial with a sensible envMapIntensity for this dim, warm room. */
export const mat = (p = {}) => new THREE.MeshStandardMaterial({ envMapIntensity: 0.22, ...p });
