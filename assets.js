/*
 * Real-world assets for the room: photoscanned 3D models and surface textures
 * from Poly Haven (polyhaven.com, all CC0), compressed into /assets.
 *
 *   pbr("dark_wood", { repeat: [2, 2] })  → a material with colour, bump and roughness maps
 *   model("GreenChair_01", group)          → loads the model into `group` when it arrives
 */
import * as THREE from "three";
import { GLTFLoader } from "./vendor/jsm/loaders/GLTFLoader.js";

export const manager = new THREE.LoadingManager();
const texLoader = new THREE.TextureLoader(manager);
const gltfLoader = new GLTFLoader(manager);
let maxAniso = 8;
export function setAnisotropy(n) { maxAniso = n; }

const texCache = new Map();
function tex(file, srgb, repeat) {
  const key = file + (repeat ? repeat.join("x") : "");
  if (texCache.has(key)) return texCache.get(key);
  const t = texLoader.load("assets/tex/" + file);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = maxAniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, t);
  return t;
}

/** A physically based material from one of the texture sets in assets/tex. */
export function pbr(name, { repeat = [1, 1], color = 0xffffff, normalScale = 1, roughness = 1, envMapIntensity = 0.35, ...rest } = {}) {
  return new THREE.MeshStandardMaterial({
    map: tex(`${name}_diff.webp`, true, repeat),
    normalMap: tex(`${name}_nor.webp`, false, repeat),
    normalScale: new THREE.Vector2(normalScale, normalScale),
    roughnessMap: tex(`${name}_rough.webp`, false, repeat),
    roughness,
    color,
    envMapIntensity,
    ...rest,
  });
}

const modelCache = new Map();
function loadModel(name) {
  if (!modelCache.has(name)) modelCache.set(name, gltfLoader.loadAsync(`assets/models/${name}.glb`).then((g) => {
    g.scene.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) { m.envMapIntensity = 0.45; if (m.map) m.map.anisotropy = maxAniso; }
    });
    return g.scene;
  }));
  return modelCache.get(name);
}

/**
 * Put a copy of a model into `parent` once it has loaded.
 * `opts.part` keeps only the named node(s); `opts.fit` scales it to that height in metres;
 * `opts.ground` (default true) sets its base on y = 0; `opts.done(obj)` runs afterwards.
 */
export function model(name, parent, opts = {}) {
  return loadModel(name).then((src) => {
    let obj = src.clone(true);
    if (opts.part) {
      const names = [].concat(opts.part);
      const keep = new THREE.Group();
      obj.updateMatrixWorld(true);
      obj.traverse((o) => { if (names.includes(o.name)) keep.attach(o.clone(true)); });
      obj = keep;
    }
    const wrap = new THREE.Group(); wrap.add(obj);
    const box = new THREE.Box3().setFromObject(wrap);
    if (opts.fit) wrap.scale.setScalar(opts.fit / (box.max.y - box.min.y));
    if (opts.scale) wrap.scale.multiplyScalar(opts.scale);
    box.setFromObject(wrap);
    const c = box.getCenter(new THREE.Vector3());
    if (opts.center !== false) { obj.position.x -= c.x / wrap.scale.x; obj.position.z -= c.z / wrap.scale.z; }
    if (opts.ground !== false) obj.position.y -= box.min.y / wrap.scale.y;
    if (opts.rotate) wrap.rotation.y = opts.rotate;
    parent.add(wrap);
    if (opts.done) opts.done(wrap, obj);
    return wrap;
  }).catch((e) => { console.warn("model failed", name, e); });
}
