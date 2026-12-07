// Nestora "Glow" gallery: a dark stage with a draggable, endless row of glowing smart products,
// and a cinematic reveal onto an oak plinth in a dark plaster room. Plain Three.js, loaded lazily.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type ModelKey = "halo" | "orbit" | "hum" | "lumo" | "arc";
export type FrameState = { intro: number; ui: number; title: number; card: number; phase: Phase; index: number };
export type Phase = "row" | "opening" | "open" | "closing";
export type GalleryScene = {
  /** Row offset in screen pixels (drag/scroll); converted to world units at the row's depth. */
  setOffset(px: number): void;
  /** Cursor position from the centre of the canvas, in pixels (product-view parallax). */
  setPointer(x: number, y: number): void;
  pick(clientX: number, clientY: number): number;
  /** Index of the product nearest the screen centre. */
  centreIndex(): number;
  open(i: number): void;
  close(): void;
  resize(w: number, h: number): void;
  frame(dt: number): FrameState;
  dispose(): void;
};

const GLOW = new THREE.Color("#ffb066");
const clamp = (x: number) => Math.min(Math.max(x, 0), 1);
const sineInOut = (x: number) => -(Math.cos(Math.PI * clamp(x)) - 1) / 2;
const cubicOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
const cubicInOut = (x: number) => { const t = clamp(x); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

// ─── Procedural textures (no image downloads) ─────────────────────────────────

function noiseTexture(base: string, spread: number, size = 256, repeat = 4) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  const img = g.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * spread;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
  // soft blotches, like limewash
  for (let k = 0; k < 40; k++) {
    g.fillStyle = `rgba(${Math.random() < 0.5 ? "0,0,0" : "255,240,220"},${Math.random() * 0.05})`;
    g.beginPath();
    g.arc(Math.random() * size, Math.random() * size, 10 + Math.random() * 50, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  return t;
}

function woodTexture() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#2b1d14";
  g.fillRect(0, 0, 512, 128);
  for (let y = 0; y < 128; y += 1) {
    const a = 0.04 + 0.06 * Math.abs(Math.sin(y * 0.37 + Math.sin(y * 0.05) * 3));
    g.fillStyle = `rgba(${y % 7 < 3 ? "80,55,36" : "15,10,7"},${a})`;
    g.fillRect(0, y, 512, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function glowSprite() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,190,120,0.9)");
  grad.addColorStop(0.35, "rgba(255,150,80,0.35)");
  grad.addColorStop(1, "rgba(255,150,80,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// ─── Product models (origin at the bottom centre, about 0.6–0.95 units tall) ───

type Model = { group: THREE.Group; light: THREE.PointLight; glow: THREE.Material[]; height: number };

/** Adds a part to a model at height y. */
const at = (g: THREE.Group, m: THREE.Mesh, y: number) => { m.position.y = y; g.add(m); return m; };
const brass = () => new THREE.MeshPhysicalMaterial({ color: "#b8925a", metalness: 1, roughness: 0.32 });
const emissive = (color: string, intensity: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(color), emissiveIntensity: intensity, roughness: 0.6, ...extra });

function shadowed<T extends THREE.Object3D>(o: T) {
  o.traverse((m) => { if (m instanceof THREE.Mesh) { m.castShadow = true; m.receiveShadow = true; } });
  return o;
}
function warmLight(y: number, intensity: number) {
  const l = new THREE.PointLight("#ffb36b", intensity, 3.2, 2);
  l.position.set(0, y, 0.05);
  return l;
}

function halo(): Model {
  const g = new THREE.Group();
  const b = brass();
  at(g, new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.035, 64), b), 0.018);
  at(g, new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.56, 16), b), 0.31);
  const opal = new THREE.MeshPhysicalMaterial({ color: "#f4ece0", emissive: GLOW.clone().lerp(new THREE.Color("#fff1dc"), 0.45), emissiveIntensity: 0.75, roughness: 0.38, clearcoat: 0.6, side: THREE.DoubleSide });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.33, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), opal);
  dome.scale.y = 0.78;
  dome.position.y = 0.58;
  g.add(dome);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.07, 24, 16), emissive("#ffd49a", 3));
  core.position.y = 0.62;
  g.add(core);
  const light = warmLight(0.55, 1.6);
  g.add(light);
  return { group: shadowed(g), light, glow: [opal, core.material as THREE.Material], height: 0.84 };
}

function orbit(): Model {
  const g = new THREE.Group();
  const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.16, 48), new THREE.MeshPhysicalMaterial({ color: "#1c1a18", roughness: 0.45, clearcoat: 0.4 }));
  holder.position.y = 0.08;
  g.add(holder);
  const metal = new THREE.MeshStandardMaterial({ color: "#c9c4bc", metalness: 1, roughness: 0.28 });
  for (let i = 0; i < 4; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.008, 8, 40), metal);
    r.rotation.x = Math.PI / 2;
    r.position.y = 0.17 + i * 0.022;
    g.add(r);
  }
  at(g, new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.09, 32), metal), 0.2);
  const prof = [[0.07, 0], [0.08, 0.04], [0.12, 0.1], [0.2, 0.22], [0.235, 0.33], [0.22, 0.43], [0.17, 0.5], [0.09, 0.545], [0, 0.56]].map(([x, y]) => new THREE.Vector2(x, y));
  const glass = new THREE.MeshPhysicalMaterial({ color: "#fff6ea", roughness: 0.05, metalness: 0, transparent: true, opacity: 0.32, clearcoat: 1, emissive: GLOW, emissiveIntensity: 0.12, side: THREE.DoubleSide, depthWrite: false });
  const bulb = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), glass);
  bulb.position.y = 0.245;
  g.add(bulb);
  // Filament: a loose spiral on a glass stem.
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60, a = t * Math.PI * 6;
    pts.push(new THREE.Vector3(Math.cos(a) * 0.05 * Math.sin(Math.PI * t), 0.36 + t * 0.2, Math.sin(a) * 0.05 * Math.sin(Math.PI * t)));
  }
  const filMat = emissive("#ffcf86", 5);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.0045, 6), filMat));
  at(g, new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.01, 0.14, 8), new THREE.MeshStandardMaterial({ color: "#fff", transparent: true, opacity: 0.4 })), 0.31);
  const light = warmLight(0.5, 1.3);
  g.add(light);
  holder.castShadow = true;
  return { group: g, light, glow: [glass, filMat], height: 0.81 };
}

function hum(): Model {
  const g = new THREE.Group();
  const felt = new THREE.MeshStandardMaterial({ color: "#b9ab95", roughness: 1, map: noiseTexture("#b9ab95", 38, 128, 3) });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.6, 72), felt);
  body.position.y = 0.32;
  g.add(body);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 72, 24, 0, Math.PI * 2, 0, Math.PI / 2), felt);
  cap.scale.y = 0.22;
  cap.position.y = 0.62;
  g.add(cap);
  at(g, new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.012, 64), new THREE.MeshStandardMaterial({ color: "#2a2724", metalness: 0.9, roughness: 0.35 })), 0.665);
  at(g, new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.215, 0.03, 72), new THREE.MeshStandardMaterial({ color: "#1d1b19", roughness: 0.6 })), 0.015);
  const ringMat = emissive("#ffb46b", 3.2);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.007, 12, 120), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.672;
  g.add(ring);
  const light = warmLight(0.7, 0.9);
  g.add(light);
  return { group: shadowed(g), light, glow: [ringMat], height: 0.69 };
}

function lumo(): Model {
  const g = new THREE.Group();
  const oak = new THREE.MeshStandardMaterial({ color: "#8a6a4c", roughness: 0.7, map: woodTexture() });
  const block = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.12, 0.24, 4, 0.03), oak);
  block.position.y = 0.06;
  g.add(block);
  const alu = new THREE.MeshStandardMaterial({ color: "#d9d4cb", metalness: 1, roughness: 0.35 });
  const face = new THREE.MeshPhysicalMaterial({ color: "#fff4e4", emissive: new THREE.Color("#ffc58a"), emissiveIntensity: 0.8, roughness: 0.5 });
  const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.07, 72), [alu, face, alu]);
  puck.rotation.x = Math.PI / 2;
  puck.position.set(0, 0.37, 0);
  g.add(puck);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 24, 12), new THREE.MeshPhysicalMaterial({ color: "#151413", roughness: 0.15, clearcoat: 1 }));
  eye.position.set(0, 0.52, 0.04);
  eye.scale.z = 0.4;
  g.add(eye);
  const light = warmLight(0.37, 1.2);
  light.position.z = 0.25;
  g.add(light);
  return { group: shadowed(g), light, glow: [face], height: 0.62 };
}

function arc(): Model {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: "#6f675e", roughness: 0.95, map: noiseTexture("#6f675e", 50, 128, 2) });
  const step = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.62, 0.36, 4, 0.02), stone);
  step.position.y = 0.31;
  g.add(step);
  const tread = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.05, 0.42, 4, 0.015), stone);
  tread.position.set(0, 0.645, 0.02);
  g.add(tread);
  const fixture = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.08, 0.035, 4, 0.012), new THREE.MeshStandardMaterial({ color: "#1f1d1b", metalness: 0.6, roughness: 0.4 }));
  fixture.position.set(0, 0.22, 0.195);
  g.add(fixture);
  const slotMat = emissive("#ffc58a", 4);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.012, 0.012), slotMat);
  slot.position.set(0, 0.183, 0.205);
  g.add(slot);
  const light = new THREE.SpotLight("#ffb36b", 3, 2.2, 0.9, 0.8, 2);
  light.position.set(0, 0.2, 0.25);
  light.target.position.set(0, -0.5, 0.9);
  g.add(light, light.target);
  shadowed(g);
  return { group: g, light: light as unknown as THREE.PointLight, glow: [slotMat], height: 0.67 };
}

const BUILDERS: Record<ModelKey, () => Model> = { halo, orbit, hum, lumo, arc };

// ─── Room for the product view ───────────────────────────────────────────────

function archShape(w: number, h: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(-w / 2, h - w / 2);
  s.absarc(0, h - w / 2, w / 2, Math.PI, 0, true);
  s.lineTo(w / 2, 0);
  s.lineTo(-w / 2, 0);
  return s;
}

function buildRoom(mobile: boolean) {
  const room = new THREE.Group();
  const mats: THREE.Material[] = [];
  const m = <T extends THREE.Material>(x: T) => { x.transparent = true; mats.push(x); return x; };

  const plaster = m(new THREE.MeshStandardMaterial({ color: "#5a4a3d", roughness: 1, map: noiseTexture("#5a4a3d", 26, 256, 3) }));
  // Back wall with an arched niche cut out of it.
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-6, 0); wallShape.lineTo(6, 0); wallShape.lineTo(6, 5); wallShape.lineTo(-6, 5); wallShape.lineTo(-6, 0);
  const niche = archShape(1.25, 2.55);
  const hole = new THREE.Path(niche.getPoints(48).map((p) => new THREE.Vector2(p.x - 0.55, p.y)));
  wallShape.holes.push(hole);
  const wall = new THREE.Mesh(new THREE.ShapeGeometry(wallShape, 48), plaster);
  wall.position.z = -2.4;
  wall.receiveShadow = true;
  room.add(wall);
  // Niche depth: extruded arch seen from inside, and a darker back.
  const nicheMat = m(new THREE.MeshStandardMaterial({ color: "#241c17", roughness: 1, side: THREE.BackSide, map: noiseTexture("#241c17", 20, 256, 2) }));
  const depth = new THREE.Mesh(new THREE.ExtrudeGeometry(archShape(1.25, 2.55), { depth: 0.45, bevelEnabled: false, curveSegments: 48 }), nicheMat);
  depth.position.set(-0.55, 0, -2.85);
  room.add(depth);
  const nicheBack = new THREE.Mesh(new THREE.ShapeGeometry(archShape(1.25, 2.55), 48), m(new THREE.MeshStandardMaterial({ color: "#1a1410", roughness: 1 })));
  nicheBack.position.set(-0.55, 0, -2.849);
  room.add(nicheBack);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), m(new THREE.MeshStandardMaterial({ color: "#211a15", roughness: 0.92, map: noiseTexture("#211a15", 14, 256, 6) })));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.001, 1.2);
  floor.receiveShadow = true;
  room.add(floor);

  // Dark oak plinth (right of centre): the product lands on its top.
  const oak = m(new THREE.MeshStandardMaterial({ color: "#5a4231", roughness: 0.75, map: woodTexture() }));
  const plinth = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.62, 0.78, 4, 0.025), oak);
  plinth.position.set(0.95, 0.31, -1.2);
  plinth.castShadow = plinth.receiveShadow = true;
  room.add(plinth);

  // Stone bench with a linen throw (bottom left).
  const stone = m(new THREE.MeshStandardMaterial({ color: "#4a4038", roughness: 0.95, map: noiseTexture("#4a4038", 30, 128, 2) }));
  const bench = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.44, 0.62, 4, 0.03), stone);
  bench.position.set(-2.15, 0.22, -1.65);
  bench.castShadow = bench.receiveShadow = true;
  room.add(bench);
  const linen = m(new THREE.MeshStandardMaterial({ color: "#a08c72", roughness: 1, map: noiseTexture("#a08c72", 30, 128, 4) }));
  const throwTop = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.04, 0.66, 4, 0.02), linen);
  throwTop.position.set(-1.75, 0.46, -1.63);
  const throwFall = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.36, 0.04, 4, 0.02), linen);
  throwFall.position.set(-1.75, 0.3, -1.31);
  throwTop.castShadow = throwFall.castShadow = true;
  room.add(throwTop, throwFall);

  // Dried branch in a small black vase (far left).
  const vaseMat = m(new THREE.MeshPhysicalMaterial({ color: "#121110", roughness: 0.35, clearcoat: 0.6 }));
  const vprof = [[0, 0], [0.12, 0], [0.16, 0.12], [0.14, 0.26], [0.07, 0.36], [0.06, 0.42]].map(([x, y]) => new THREE.Vector2(x, y));
  const vase = new THREE.Mesh(new THREE.LatheGeometry(vprof, 40), vaseMat);
  vase.position.set(-2.95, 0, -2.05);
  vase.castShadow = true;
  room.add(vase);
  const twig = m(new THREE.MeshStandardMaterial({ color: "#3b2f25", roughness: 1 }));
  const branch = (from: THREE.Vector3, dir: THREE.Vector3, len: number, depthLeft: number) => {
    const to = from.clone().add(dir.clone().multiplyScalar(len));
    const geo = new THREE.CylinderGeometry(0.006 * depthLeft, 0.009 * depthLeft, len, 6);
    geo.translate(0, len / 2, 0);
    const mesh = new THREE.Mesh(geo, twig);
    mesh.position.copy(from);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    mesh.castShadow = true;
    room.add(mesh);
    if (depthLeft > 1) for (const s of [-1, 1]) branch(to, dir.clone().add(new THREE.Vector3(s * 0.45, 0.25, s * 0.1)).normalize(), len * 0.62, depthLeft - 1);
  };
  branch(new THREE.Vector3(-2.95, 0.4, -2.05), new THREE.Vector3(0.12, 1, 0), 0.75, 4);

  // Warm light spot on the plaster above the plinth.
  const spot = new THREE.SpotLight("#ffcf9a", 0, 7, 0.42, 0.85, 1.6);
  spot.position.set(1.1, 3.6, 0.4);
  spot.target.position.set(0.95, 0.9, -2.2);
  spot.castShadow = true;
  spot.shadow.mapSize.set(mobile ? 512 : 1024, mobile ? 512 : 1024);
  room.add(spot, spot.target);

  return { room, mats, spot, plinthTop: new THREE.Vector3(0.95, 0.62, -1.2) };
}

// ─── Scene ───────────────────────────────────────────────────────────────────

export function createGalleryScene(canvas: HTMLCanvasElement, keys: ModelKey[], opts: { mobile: boolean; reducedMotion: boolean }): GalleryScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, opts.mobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0b0a09");
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.22;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

  scene.add(new THREE.HemisphereLight("#ffe7cc", "#120e0b", 0.25));
  const key = new THREE.DirectionalLight("#ffe2c4", 0.55);
  key.position.set(-3, 6, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(opts.mobile ? 1024 : 2048, opts.mobile ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 5, bottom: -3 });
  key.shadow.radius = 6;
  key.shadow.bias = -0.0004;
  scene.add(key);

  // Invisible floor that only shows shadows, for the row.
  const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(30, 12), new THREE.ShadowMaterial({ opacity: 0.55 }));
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.receiveShadow = true;
  scene.add(shadowFloor);

  const { room, mats: roomMats, spot, plinthTop } = buildRoom(opts.mobile);
  scene.add(room);
  // Soft warm fill so the plaster and bench read in the product view.
  const roomFill = new THREE.PointLight("#ffb880", 0, 9, 1.5);
  roomFill.position.set(-1.2, 2.4, 1.2);
  scene.add(roomFill);

  const glowTex = glowSprite();
  const ROW_Z = 1.2;
  const items = keys.map((k, i) => {
    const model = BUILDERS[k]();
    const holder = new THREE.Group(); // position/scale; model.group spins inside it
    holder.add(model.group);
    model.group.traverse((o) => { o.userData.index = i; });
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.22 }));
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.003;
    holder.add(pool);
    scene.add(holder);
    const materials: THREE.Material[] = [];
    holder.traverse((o) => { if (o instanceof THREE.Mesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach((mm) => { if (!materials.includes(mm)) materials.push(mm); }); });
    materials.forEach((mm) => { mm.userData.baseOpacity = mm.opacity; mm.transparent = true; });
    return { key: k, model, holder, pool, materials, baseLight: model.light.intensity, rowX: 0 };
  });

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.45, 0.9);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let W = 1, H = 1, aspect = 1, spacing = 1.5, offsetPx = 0, pxToWorld = 0.003;
  let t = 0, phase: Phase = "row", sel = -1, introT = 0;
  const pointer = new THREE.Vector2(), pointerTarget = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();
  const flyFrom = new THREE.Vector3();

  const camRow = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
  const camProd = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
  const tmpPos = new THREE.Vector3(), tmpLook = new THREE.Vector3();

  function layout() {
    const portrait = aspect < 1;
    camera.fov = portrait ? 40 : 30;
    camRow.pos.set(0, portrait ? 1.25 : 1.1, portrait ? 9 : 7.4);
    camRow.look.set(0, portrait ? 0.35 : 0.6, 0);
    camProd.pos.set(portrait ? 0.95 : 0.35, portrait ? 1.6 : 1.3, portrait ? 5.4 : 4.3);
    camProd.look.set(portrait ? 0.95 : 0.55, portrait ? 0.95 : 0.9, -1.2);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const dist = camRow.pos.z - ROW_Z;
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist;
    const halfW = halfH * aspect;
    // Close enough that about four pieces show, but the loop seam stays just off-screen.
    spacing = Math.max(portrait ? 1.15 : 1.25, (2 * halfW + 1.1) / items.length);
    pxToWorld = (2 * halfH) / H;
  }

  const rowX = (i: number) => {
    const P = spacing * items.length;
    const raw = i * spacing + offsetPx * pxToWorld + spacing * 0.5 - P / 2;
    return ((((raw + P / 2) % P) + P) % P) - P / 2;
  };

  function setOpacity(it: (typeof items)[number], o: number) {
    it.holder.visible = o > 0.02;
    for (const mm of it.materials) mm.opacity = (mm.userData.baseOpacity as number) * o;
    it.model.light.intensity = it.baseLight * o;
  }

  function frame(dt: number): FrameState {
    introT = Math.min(introT + dt, 1);
    const intro = opts.reducedMotion ? 1 : cubicOut(introT);
    if (phase === "opening") { t = opts.reducedMotion ? 2.6 : Math.min(t + dt, 2.6); if (t >= 2.6) phase = "open"; }
    if (phase === "closing") {
      t = opts.reducedMotion ? 0.8 : Math.max(t - dt * 1.15, 0.8);
      if (t <= 0.8) { phase = "row"; t = 0; sel = -1; }
    }

    const spin = sineInOut(t / 0.8);
    const ui = 1 - cubicOut((t - 0.8) / 0.4);
    const roomK = sineInOut((t - 1.0) / 0.55);
    const fx = cubicInOut((t - 1.05) / 0.7), fy = cubicInOut((t - 1.05) / 0.75), fs = cubicInOut((t - 1.09) / 0.71), f = clamp((t - 1.05) / 0.75);
    const camK = cubicInOut((t - 1.0) / 0.8);

    // Parallax in the product view only (mouse), smoothed.
    pointer.lerp(pointerTarget, 1 - Math.exp(-dt / 0.07));
    const par = opts.reducedMotion ? 0 : roomK;
    tmpPos.lerpVectors(camRow.pos, camProd.pos, camK);
    // Moving the camera against the cursor while it keeps looking at the plinth makes the room
    // drift away from the cursor; deeper layers (the niche) move most, the product almost not at all.
    tmpPos.x -= (pointer.x / (W / 2)) * 0.3 * par;
    tmpPos.y -= (pointer.y / (H / 2)) * 0.16 * par;
    tmpLook.lerpVectors(camRow.look, camProd.look, camK);
    camera.position.copy(tmpPos);
    camera.lookAt(tmpLook);

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const x = rowX(i);
      it.rowX = x;
      if (i === sel && phase !== "row") {
        if (t < 1.05) flyFrom.set(x, 0, ROW_Z);
        const lift = Math.pow(Math.sin(Math.PI * Math.pow(f, 0.8)), 1.4) * 0.55;
        it.holder.position.set(THREE.MathUtils.lerp(flyFrom.x, plinthTop.x, fx), THREE.MathUtils.lerp(0, plinthTop.y, fy) + lift, THREE.MathUtils.lerp(ROW_Z, plinthTop.z, fy));
        it.holder.scale.setScalar(THREE.MathUtils.lerp(1, 1.12, fs));
        it.model.group.rotation.y = (opts.reducedMotion ? 0 : spin) * Math.PI * 2;
        it.pool.visible = f < 0.05;
        setOpacity(it, intro);
      } else {
        it.holder.position.set(x, (1 - intro) * -0.25, ROW_Z);
        it.holder.scale.setScalar(1);
        it.model.group.rotation.y = 0;
        it.pool.visible = true;
        setOpacity(it, intro * (phase === "row" ? 1 : ui));
      }
    }

    for (const mm of roomMats) mm.opacity = roomK;
    room.visible = roomK > 0.002;
    spot.intensity = roomK * 26;
    roomFill.intensity = roomK * 0.6;
    shadowFloor.visible = roomK < 0.98;
    (shadowFloor.material as THREE.ShadowMaterial).opacity = 0.55 * (1 - roomK);

    composer.render();
    return { intro, ui: phase === "row" ? 1 : ui, title: cubicOut((t - 1.8) / 0.4), card: cubicOut((t - 2.05) / 0.55), phase, index: sel };
  }

  return {
    setOffset(px) { offsetPx = px; },
    setPointer(x, y) { pointerTarget.set(x, y); },
    pick(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      raycaster.setFromCamera(new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1), camera);
      const hit = raycaster.intersectObjects(items.map((i) => i.model.group), true)[0];
      return hit ? (hit.object.userData.index as number) : -1;
    },
    centreIndex() {
      let best = 0;
      items.forEach((it, i) => { if (Math.abs(it.rowX) < Math.abs(items[best].rowX)) best = i; });
      return best;
    },
    open(i) {
      if (phase !== "row") return;
      sel = i; t = 0; phase = "opening";
      flyFrom.set(items[i].rowX, 0, ROW_Z);
    },
    close() { if (phase === "open" || phase === "opening") { phase = "closing"; if (t < 0.8) t = 0.8; } },
    resize(w, h) {
      W = w; H = h; aspect = w / h;
      renderer.setSize(w, h, false);
      composer.setSize(w, h);
      bloom.resolution.set(w / 2, h / 2);
      layout();
    },
    frame,
    dispose() {
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((mm) => { (mm as THREE.MeshStandardMaterial).map?.dispose(); mm.dispose(); });
        }
      });
      glowTex.dispose();
      envTex.dispose();
      pmrem.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };
}
