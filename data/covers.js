/*
 * Draws a cover for a movie / TV show (DVD, portrait) or an album (square record sleeve)
 * when no cover image is given. Used by the 3D room and by /entertainment/.
 */
const PALETTES = [
  ["#1d2a44", "#d9b871", "#efe4c6"], ["#2e3b2a", "#b9c98f", "#e8dfc8"], ["#6e2a24", "#e8c27a", "#f2e6cf"],
  ["#22201e", "#c9a96a", "#f0e6d2"], ["#3d4f5c", "#e3b87a", "#f1ece0"], ["#40304a", "#d7a66b", "#efe3d3"],
];
function hashStr(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

function wrap(g, text, maxW) {
  const words = text.split(/\s+/), lines = [];
  let line = "";
  for (const w of words) {
    const t = line ? line + " " + w : w;
    if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

/** kind: "dvd" | "vinyl". img: an already-loaded Image to use instead (optional). */
export function drawCover(g, w, h, item, kind = "dvd", img = null) {
  if (img) {
    const k = Math.max(w / img.width, h / img.height);
    g.drawImage(img, (w - img.width * k) / 2, (h - img.height * k) / 2, img.width * k, img.height * k);
    return;
  }
  const title = item.title || "Untitled";
  const hsh = hashStr(title);
  const [bg, accent, ink] = PALETTES[hsh % PALETTES.length];
  const desert = /dune|desert|sand|arrakis/i.test(title);

  if (desert) {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#2a1408"); sky.addColorStop(0.45, "#b8541e"); sky.addColorStop(0.62, "#e89a4a"); sky.addColorStop(1, "#5a2a10");
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    // two suns
    g.fillStyle = "rgba(255,226,170,.95)"; g.beginPath(); g.arc(w * 0.66, h * 0.36, w * 0.13, 0, Math.PI * 2); g.fill();
    g.fillStyle = "rgba(255,200,140,.65)"; g.beginPath(); g.arc(w * 0.36, h * 0.3, w * 0.06, 0, Math.PI * 2); g.fill();
    // dunes
    const layers = [["#7a3614", 0.58], ["#5a2610", 0.68], ["#3a170a", 0.8]];
    layers.forEach(([c, y0], i) => {
      g.fillStyle = c; g.beginPath(); g.moveTo(0, h);
      for (let x = 0; x <= w; x += w / 40) g.lineTo(x, h * y0 + Math.sin(x / w * 6 + i * 2 + hsh % 7) * h * 0.035 + Math.sin(x / w * 13 + i) * h * 0.012);
      g.lineTo(w, h); g.closePath(); g.fill();
    });
  } else {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = accent; g.lineWidth = Math.max(1, w * 0.006);
    const motif = hsh % 3, cx = w / 2, cy = h * (kind === "vinyl" ? 0.42 : 0.4);
    if (motif === 0) for (let i = 1; i < 9; i++) { g.beginPath(); g.arc(cx, cy, w * 0.045 * i, 0, Math.PI * 2); g.stroke(); }
    else if (motif === 1) for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(w * 0.15, cy - w * 0.3 + i * w * 0.045); g.lineTo(w * 0.85, cy - w * 0.3 + i * w * 0.045); g.stroke(); }
    else { g.fillStyle = accent; g.beginPath(); g.arc(cx, cy, w * 0.22, 0, Math.PI * 2); g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(cx + w * 0.08, cy - w * 0.05, w * 0.2, 0, Math.PI * 2); g.fill(); }
  }

  // title block
  const ty = kind === "vinyl" ? h * 0.78 : h * 0.74;
  g.fillStyle = desert ? "#f6e6c8" : ink;
  g.textAlign = "center"; g.textBaseline = "middle";
  let size = w * 0.13;
  g.font = `italic ${size}px "Instrument Serif", Georgia, serif`;
  let lines = wrap(g, title, w * 0.84);
  while (lines.length > 2 && size > w * 0.07) { size *= 0.88; g.font = `italic ${size}px "Instrument Serif", Georgia, serif`; lines = wrap(g, title, w * 0.84); }
  lines.forEach((l, i) => g.fillText(l, w / 2, ty + (i - (lines.length - 1) / 2) * size * 1.02));
  const sub = item.artist || item.note || "";
  if (sub) {
    g.font = `${w * 0.045}px "IBM Plex Mono", ui-monospace, monospace`;
    g.globalAlpha = 0.85;
    g.fillText(sub.toUpperCase(), w / 2, ty + (lines.length / 2) * size * 1.02 + w * 0.06);
    g.globalAlpha = 1;
  }
  if (kind === "dvd") { // a thin band across the top, like a DVD case
    g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(0, 0, w, h * 0.05);
    g.fillStyle = "rgba(255,255,255,.75)"; g.font = `${w * 0.04}px "IBM Plex Mono", monospace`;
    g.fillText("DVD", w / 2, h * 0.026);
  }
}

/** Loads item.cover (if any). `base` is the path from the current page to the site root. */
export function loadCoverImage(item, base = "") {
  if (!item.cover) return Promise.resolve(null);
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => res(im); im.onerror = () => res(null);
    im.src = base + item.cover;
  });
}
