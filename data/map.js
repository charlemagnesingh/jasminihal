/*
 * Draws the vintage map onto a <canvas>. Used by the 3D room (as a texture on the
 * framed map and the globe) and by /travel/ (as the big map with pins).
 */
import { LAND } from "./land.js";

export const PIN_COLORS = { been: "#a3242a", want: "#24477a" };
const LAT_TOP = 80, LAT_BOTTOM = -58;

/** Returns a function (lon, lat) → [x, y] inside the map area of a w×h canvas. */
export function projector(w, h, pad) {
  const ix = pad, iy = pad, iw = w - pad * 2, ih = h - pad * 2;
  return (lon, lat) => [ix + ((lon + 180) / 360) * iw, iy + ((LAT_TOP - lat) / (LAT_TOP - LAT_BOTTOM)) * ih];
}

function rand(seed) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

/**
 * opts.frame  — draw border, title and legend (false for the globe)
 * opts.globe  — full −90…90 latitude range, no padding
 */
export function drawMap(g, w, h, opts = {}) {
  const frame = opts.frame !== false;
  const s = w / 2000;                       // scale for line widths
  const pad = frame ? Math.round(70 * s) : 0;
  const proj = opts.globe
    ? (lon, lat) => [((lon + 180) / 360) * w, ((90 - lat) / 180) * h]
    : projector(w, h, pad);
  const r = rand(42);

  // parchment
  g.fillStyle = "#e6d3a8"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) {            // stains and foxing
    const x = r() * w, y = r() * h, rad = (30 + r() * 220) * s;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    const a = 0.03 + r() * 0.07;
    grd.addColorStop(0, `rgba(140,95,40,${a})`); grd.addColorStop(0.7, `rgba(140,95,40,${a * 0.5})`); grd.addColorStop(1, "rgba(140,95,40,0)");
    g.fillStyle = grd; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const vig = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
  vig.addColorStop(0, "rgba(90,55,20,0)"); vig.addColorStop(1, "rgba(90,55,20,.45)");
  g.fillStyle = vig; g.fillRect(0, 0, w, h);

  // graticule
  g.save();
  g.strokeStyle = "rgba(95,62,28,.28)"; g.lineWidth = 1.2 * s; g.setLineDash([6 * s, 6 * s]);
  for (let lon = -180; lon <= 180; lon += 30) { const [x0, y0] = proj(lon, opts.globe ? 90 : LAT_TOP), [, y1] = proj(lon, opts.globe ? -90 : LAT_BOTTOM); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0, y1); g.stroke(); }
  for (let lat = -60; lat <= 80; lat += 20) { const [x0, y0] = proj(-180, lat), [x1] = proj(180, lat); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.stroke(); }
  g.setLineDash([]);
  g.strokeStyle = "rgba(140,40,30,.35)"; g.lineWidth = 1.6 * s;   // equator
  { const [x0, y0] = proj(-180, 0), [x1] = proj(180, 0); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.stroke(); }
  g.restore();

  // land
  const path = new Path2D();
  const addRing = (ring, shift) => {
    for (let i = 0; i < ring.length; i += 2) {
      const [x, y] = proj(ring[i] + shift, ring[i + 1]);
      i ? path.lineTo(x, y) : path.moveTo(x, y);
    }
    path.closePath();
  };
  for (const ring of LAND) {
    let lo = 180, hi = -180;
    for (let i = 0; i < ring.length; i += 2) { lo = Math.min(lo, ring[i]); hi = Math.max(hi, ring[i]); }
    addRing(ring, 0);
    if (hi > 180) addRing(ring, -360);      // the part that spills past the date line
    if (lo < -180) addRing(ring, 360);
  }
  // keep the land inside the map's frame
  g.save();
  { const [x0, y0] = proj(-180, opts.globe ? 90 : LAT_TOP), [x1, y1] = proj(180, opts.globe ? -90 : LAT_BOTTOM); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); }
  // old-fashioned water lines hugging the coast
  g.save();
  g.lineJoin = "round";
  for (let k = 5; k >= 1; k--) {
    g.strokeStyle = `rgba(80,60,35,${0.05 + 0.03 * (5 - k)})`;
    g.lineWidth = k * 7 * s;
    g.stroke(path);
    g.strokeStyle = "#e3cfa2"; g.lineWidth = k * 7 * s - 2.2 * s; g.stroke(path);
  }
  g.restore();
  g.fillStyle = "#d4b97c"; g.fill(path, "evenodd");
  // hatch shading on land
  g.save(); g.clip(path, "evenodd");
  g.strokeStyle = "rgba(110,75,30,.12)"; g.lineWidth = 1 * s;
  for (let x = -h; x < w; x += 9 * s) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h, h); g.stroke(); }
  g.restore();
  g.strokeStyle = "#5a3b1c"; g.lineWidth = 1.6 * s; g.lineJoin = "round"; g.stroke(path);
  g.restore();

  if (frame) {
    // compass rose in the South Pacific
    const [cx, cy] = proj(-128, -36), R = 95 * s;
    g.save(); g.translate(cx, cy);
    g.strokeStyle = "#5a3b1c"; g.lineWidth = 1.5 * s;
    g.beginPath(); g.arc(0, 0, R * 0.72, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(0, 0, R * 0.62, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4, L = i % 2 ? R * 0.55 : R;
      g.save(); g.rotate(a);
      g.fillStyle = i % 2 ? "#8a6a3a" : "#5a3b1c";
      g.beginPath(); g.moveTo(0, -L); g.lineTo(R * 0.11, 0); g.lineTo(0, R * 0.11); g.lineTo(-R * 0.11, 0); g.closePath(); g.fill();
      g.restore();
    }
    g.fillStyle = "#3e2810"; g.font = `${Math.round(30 * s)}px "Instrument Serif", Georgia, serif`;
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("N", 0, -R - 22 * s);
    g.restore();

    // title cartouche
    const title = opts.title || "Places Been & Bound For";
    const [tx] = proj(0, 0), ty = h - pad - 70 * s;
    g.font = `italic ${Math.round(64 * s)}px "Instrument Serif", Georgia, serif`;
    const tw = g.measureText(title).width + 90 * s;
    g.fillStyle = "rgba(233,214,170,.92)"; g.strokeStyle = "#5a3b1c"; g.lineWidth = 2 * s;
    g.beginPath(); g.roundRect(tx - tw / 2, ty - 46 * s, tw, 92 * s, 10 * s); g.fill(); g.stroke();
    g.beginPath(); g.roundRect(tx - tw / 2 + 8 * s, ty - 38 * s, tw - 16 * s, 76 * s, 6 * s); g.stroke();
    g.fillStyle = "#3e2810"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(title, tx, ty + 4 * s);

    // legend
    if (opts.legend !== false) {
      const lx = w - pad - 330 * s, ly = h - pad - 120 * s;
      g.fillStyle = "rgba(233,214,170,.92)"; g.strokeStyle = "#5a3b1c"; g.lineWidth = 2 * s;
      g.beginPath(); g.roundRect(lx, ly, 300 * s, 100 * s, 8 * s); g.fill(); g.stroke();
      g.font = `${Math.round(30 * s)}px "Instrument Serif", Georgia, serif`; g.textAlign = "left";
      [["been", "Been there"], ["want", "Want to go"]].forEach(([k, label], i) => {
        const y = ly + 32 * s + i * 38 * s;
        g.fillStyle = PIN_COLORS[k]; g.beginPath(); g.arc(lx + 34 * s, y, 11 * s, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#3e2810"; g.fillText(label, lx + 60 * s, y + 2 * s);
      });
    }

    // double border with a ticked scale
    g.strokeStyle = "#3e2810"; g.lineWidth = 3 * s; g.strokeRect(pad * 0.45, pad * 0.45, w - pad * 0.9, h - pad * 0.9);
    g.lineWidth = 1.5 * s; g.strokeRect(pad - 6 * s, pad - 6 * s, w - pad * 2 + 12 * s, h - pad * 2 + 12 * s);
    for (let lon = -180; lon < 180; lon += 10) {
      const [x] = proj(lon, 0);
      g.fillStyle = (lon / 10) % 2 ? "#3e2810" : "#e6d3a8";
      g.fillRect(x, pad * 0.45 + 3 * s, ((10 / 360) * (w - pad * 2)), pad * 0.55 - 12 * s);
      g.fillRect(x, h - pad + 9 * s, ((10 / 360) * (w - pad * 2)), pad * 0.55 - 12 * s);
    }
  }

  // paper grain
  const gr = rand(7);
  for (let i = 0; i < (w * h) / 180; i++) {
    g.fillStyle = `rgba(${gr() < 0.5 ? "60,40,20" : "255,250,235"},${0.05 * gr()})`;
    g.fillRect(gr() * w, gr() * h, 1.5 * s + 1, 1.5 * s + 1);
  }
  return proj;
}
