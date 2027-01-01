/*
 * A Bengal cat that wanders around the room: golden coat with dark rosettes,
 * striped legs, ringed tail with a black tip. It walks a loop around the rug,
 * stops now and then to look around (often right at you) or sit for a while,
 * and sits down to purr if you click it.
 */
import * as THREE from "three";
import { rng, canvasTex, mat } from "./lib.js";
import { pbr } from "./assets.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ── coat textures ─────────────────────────────────────────────────────────
function coatTex(seed) {
  return canvasTex(1024, 512, (g, w, h) => {
    // warm gold along the back, fading to a cream belly (the top of the canvas is the spine)
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#9a5a1e"); gr.addColorStop(0.35, "#c2813a"); gr.addColorStop(0.7, "#d9a867"); gr.addColorStop(1, "#efdcb8");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(seed);
    // rosettes: a broken dark ring around a rust-brown centre
    for (let i = 0; i < 170; i++) {
      const x = r() * w, y = 30 + Math.pow(r(), 1.3) * h * 0.78;
      const rx = 10 + r() * 16, ry = rx * (0.6 + r() * 0.3), a = (r() - 0.5) * 0.6;
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = "rgba(120,62,22,.75)"; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "rgba(34,20,10,.9)"; g.lineWidth = 3 + r() * 3;
      const arcs = 3 + ((r() * 3) | 0);
      for (let k = 0; k < arcs; k++) { const s0 = (k / arcs) * Math.PI * 2 + r() * 0.4; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, s0, s0 + (Math.PI * 2) / arcs - 0.5); g.stroke(); }
      g.restore();
    }
    // a few solid spots on the belly side
    for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(40,24,12,.6)"; g.beginPath(); g.arc(r() * w, h * 0.78 + r() * h * 0.2, 3 + r() * 5, 0, Math.PI * 2); g.fill(); }
    // fine fur grain
    for (let i = 0; i < 9000; i++) { const x = r() * w, y = r() * h; g.strokeStyle = `rgba(${r() < 0.5 ? "255,235,200" : "60,30,10"},.12)`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5, y + 2); g.stroke(); }
  });
}
const stripesTex = (bands, tipDark) => canvasTex(128, 256, (g, w, h) => {
  g.fillStyle = "#c68a44"; g.fillRect(0, 0, w, h);
  g.fillStyle = "rgba(34,20,10,.85)";
  for (let i = 0; i < bands; i++) { const y = ((i + 0.5) / bands) * h; g.fillRect(0, y - 5, w, 9); }
  if (tipDark) { g.fillStyle = "#1c120a"; g.fillRect(0, h * 0.82, w, h * 0.18); }
});

export function bengalCat() {
  // short, soft fur: a real fur surface texture for the bumps, and sheen for the way light slides off it
  const furN = pbr("curly_teddy_natural", { repeat: [5, 5] }).normalMap;
  const fur = (map, color = 0xffffff) => new THREE.MeshPhysicalMaterial({ map, color, normalMap: furN, normalScale: new THREE.Vector2(0.45, 0.45), roughness: 0.88, sheen: 0.7, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xffe2b0), envMapIntensity: 0.15 });
  const coat = fur(coatTex(7));
  const legM = fur(stripesTex(5, false));
  const tailM = fur(stripesTex(7, true));
  const cream = fur(null, 0xead6b0);
  const pink = mat({ color: 0xb86f66, roughness: 0.6 });
  const dark = mat({ color: 0x120c08, roughness: 0.4 });
  const eyeM = mat({ color: 0x8fae3c, roughness: 0.15, emissive: 0x1a2408, envMapIntensity: 1.2 });
  const ball = new THREE.SphereGeometry(1, 24, 16);
  const mesh = (geo, m, p, s, parent) => { const o = new THREE.Mesh(geo, m); o.position.copy(p); if (s) o.scale.copy(s); o.castShadow = true; parent.add(o); return o; };

  // root sits on the floor and faces +x. `hips` is the pivot for sitting down.
  const root = new THREE.Group();
  const hips = new THREE.Group(); hips.position.set(-0.13, 0.22, 0); root.add(hips);
  const body = new THREE.Group(); body.position.set(0.13, 0, 0); hips.add(body);   // body-space origin ≈ middle of the torso
  mesh(ball, coat, V(0, 0.02, 0), V(0.2, 0.085, 0.082), body);          // torso
  mesh(ball, coat, V(0.12, 0.03, 0), V(0.095, 0.092, 0.083), body);     // chest
  mesh(ball, coat, V(-0.12, 0.03, 0), V(0.1, 0.095, 0.088), body);      // haunches
  mesh(ball, cream, V(0.03, -0.045, 0), V(0.13, 0.04, 0.06), body);     // belly

  // head on a neck
  const neck = new THREE.Group(); neck.position.set(0.18, 0.08, 0); body.add(neck);
  mesh(ball, coat, V(0.02, 0.02, 0), V(0.06, 0.068, 0.058), neck);
  const head = new THREE.Group(); head.position.set(0.07, 0.07, 0); neck.add(head);
  mesh(ball, coat, V(0, 0, 0), V(0.066, 0.058, 0.064), head);            // skull
  mesh(ball, cream, V(0.045, -0.02, 0), V(0.03, 0.026, 0.038), head);   // muzzle
  mesh(ball, cream, V(0.03, -0.035, 0), V(0.025, 0.014, 0.025), head);  // chin
  mesh(ball, pink, V(0.073, -0.006, 0), V(0.01, 0.008, 0.012), head);   // nose
  const eyes = [];
  for (const s of [-1, 1]) {
    const eye = new THREE.Group(); eye.position.set(0.05, 0.014, s * 0.03); head.add(eye);
    mesh(ball, eyeM, V(0, 0, 0), V(0.011, 0.012, 0.011), eye);
    mesh(ball, dark, V(0.006, 0, 0), V(0.006, 0.01, 0.003), eye);       // slit pupil
    eyes.push(eye);
    const ear = new THREE.Group(); ear.position.set(-0.005, 0.045, s * 0.036); ear.rotation.set(-s * 0.35, 0, -0.15); head.add(ear);
    mesh(new THREE.ConeGeometry(0.024, 0.05, 12), coat, V(0, 0.02, 0), null, ear);
    mesh(new THREE.ConeGeometry(0.015, 0.035, 10), pink, V(0.007, 0.016, 0), null, ear);
    // whiskers
    for (let k = 0; k < 3; k++) {
      const wsk = new THREE.Mesh(new THREE.CylinderGeometry(0.0008, 0.0006, 0.07, 3), cream);
      wsk.position.set(0.06, -0.018 + k * 0.006, s * 0.04); wsk.rotation.set(Math.PI / 2 + s * 0.1, 0, -s * (0.25 - k * 0.2)); wsk.rotation.order = "XZY"; head.add(wsk);
    }
  }

  // legs: each swings from its top; a short shin and a paw
  const legGeo = new THREE.CapsuleGeometry(0.022, 0.15, 4, 10);
  const legs = [];
  const makeLeg = (parent, x, y, z, phase, rear) => {
    const pivot = new THREE.Group(); pivot.position.set(x, y, z); parent.add(pivot);
    if (rear) mesh(ball, coat, V(0, -0.03, 0), V(0.05, 0.07, 0.035), pivot);   // thigh
    mesh(legGeo, legM, V(0, -0.1, 0), null, pivot);
    mesh(ball, cream, V(0.012, -0.2, 0), V(0.028, 0.016, 0.024), pivot);        // paw
    legs.push({ pivot, phase, rear });
  };
  // a cat walks one side then the other: left hind, left fore, right hind, right fore
  makeLeg(body, 0.13, 0, 0.05, 0.25, false);
  makeLeg(body, 0.13, 0, -0.05, 0.75, false);
  makeLeg(root, -0.13, 0.2, 0.055, 0.0, true);
  makeLeg(root, -0.13, 0.2, -0.055, 0.5, true);

  // tail: a chain of segments, so it can curve and flick
  const tail = [];
  let parent = new THREE.Group(); parent.position.set(-0.2, 0.05, 0); parent.rotation.z = 0.93; body.add(parent);
  const segGeo = new THREE.CapsuleGeometry(0.017, 0.045, 3, 8);
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Group(); seg.position.y = i ? 0.05 : 0; parent.add(seg);
    const m = mesh(segGeo, i >= 5 ? dark : tailM, V(0, 0.025, 0), null, seg);
    m.scale.setScalar(1 - i * 0.06);
    tail.push(seg); parent = seg;
  }

  // ── where it walks: a loop around the rug, clear of the furniture ──────
  const path = new THREE.CatmullRomCurve3([
    V(-2.4, 0, -0.4), V(-3.0, 0, -2.0), V(-2.6, 0, -3.6), V(-1.1, 0, -4.5), V(0.6, 0, -4.5),
    V(2.3, 0, -4.0), V(3.0, 0, -2.6), V(2.7, 0, -1.0), V(1.3, 0, -0.15), V(-0.6, 0, 0.1),
  ], true, "centripetal");
  const LEN = path.getLength();
  const r = rng(2024);
  const st = { u: r(), speed: 0, state: "walk", timer: 6 + r() * 8, sit: 0, sitT: 0, gait: 0, heading: 0, look: 0, lookT: 0, blink: 0, purr: 0 };
  const WALK = 0.3, STRIDE = 0.36;
  const p = V(0, 0, 0), tan = V(0, 0, 0), toCam = V(0, 0, 0);
  path.getPointAt(st.u, p); path.getTangentAt(st.u, tan);
  st.heading = Math.atan2(-tan.z, tan.x);

  function setState(s, time) { st.state = s; st.timer = time; }
  function pet() { setState("sit", 6 + r() * 3); st.purr = 6; }

  function update(t, dt, camera) {
    st.timer -= dt;
    // decide what to do next
    if (st.timer <= 0) {
      if (st.state === "walk") setState("look", 2 + r() * 3);
      else if (st.state === "look") setState(r() < 0.45 ? "sit" : "walk", r() < 0.45 ? 5 + r() * 6 : 7 + r() * 9);
      else setState("walk", 7 + r() * 9);
    }
    const targetSpeed = st.state === "walk" ? WALK : 0;
    st.speed += (targetSpeed - st.speed) * Math.min(1, dt * 2.5);
    st.sitT = st.state === "sit" ? 1 : 0;
    st.sit += (st.sitT - st.sit) * Math.min(1, dt * 2.2);

    // walk along the loop
    if (st.speed > 0.002) {
      st.u = (st.u + (st.speed * dt) / LEN) % 1;
      st.gait += (st.speed * dt) / STRIDE;
    }
    path.getPointAt(st.u, p); path.getTangentAt(st.u, tan);
    let want = Math.atan2(-tan.z, tan.x), d = want - st.heading;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    st.heading += d * Math.min(1, dt * 4);
    root.position.set(p.x, 0, p.z);
    root.rotation.y = st.heading;

    // legs and body bob
    const amp = 0.5 * Math.min(1, st.speed / WALK);
    for (const L of legs) {
      const ph = (st.gait + L.phase) * Math.PI * 2;
      const swing = Math.sin(ph) * amp;
      if (L.rear) L.pivot.rotation.z = swing * (1 - st.sit) + st.sit * 1.35;
      else L.pivot.rotation.z = swing * (1 - st.sit) - hips.rotation.z;
    }
    const bob = Math.abs(Math.sin(st.gait * Math.PI * 2)) * 0.006 * (amp / 0.5);
    hips.rotation.z = st.sit * 0.55;
    hips.position.y = 0.22 - st.sit * 0.14 + bob;
    legs[2].pivot.position.y = legs[3].pivot.position.y = hips.position.y - 0.004;

    // look around; when stopped, often look at you
    if (camera) {
      toCam.copy(camera.position).sub(root.position);
      let a = Math.atan2(-toCam.z, toCam.x) - st.heading;
      a = Math.atan2(Math.sin(a), Math.cos(a));
      const atYou = st.state !== "walk" && Math.abs(a) < 2.2;
      st.lookT = atYou ? THREE.MathUtils.clamp(a, -1.1, 1.1) : Math.sin(t * 0.4) * 0.3;
    }
    st.look += (st.lookT - st.look) * Math.min(1, dt * 3);
    neck.rotation.y = st.look * 0.45; head.rotation.y = st.look * 0.55;
    neck.rotation.z = -st.sit * 0.35 + (st.state === "walk" ? -0.08 : 0.05);
    head.rotation.z = -neck.rotation.z * 0.6 + st.sit * 0.25;

    // blink every few seconds (slowly while purring)
    st.blink -= dt;
    if (st.blink < 0) st.blink = 2.5 + r() * 4;
    const closing = st.purr > 0 ? 0.5 + 0.5 * Math.sin(t * 1.5) : st.blink < 0.12 ? 1 : 0;
    for (const e of eyes) e.scale.y = 1 - closing * 0.85;
    st.purr = Math.max(0, st.purr - dt);
    body.scale.y = 1 + (st.purr > 0 ? Math.sin(t * 24) * 0.006 : 0);

    // tail: held up in a curve while walking, curled round the paws when sitting, always flicking a little
    const flickAmt = st.state === "walk" ? 0.12 : 0.22;
    tail.forEach((seg, i) => {
      seg.rotation.z = i === 0 ? 0 : -0.16 * (1 - st.sit);
      seg.rotation.x = Math.sin(t * 1.8 - i * 0.6) * flickAmt * (i / 5) + st.sit * 0.28;
    });
    tail[0].parent.rotation.z = 0.93 + st.sit * 0.45;
  }

  return { root, update, pet, state: st };
}
