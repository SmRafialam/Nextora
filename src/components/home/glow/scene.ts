// Nestora "Glow" gallery: a dark stage with a draggable, endless row of glowing smart products,
// and a cinematic reveal onto an oak plinth in a dark plaster room. Plain Three.js, loaded lazily.
//
// Performance: it only draws when something changes (row moves, reveal plays, cursor parallax);
// products have no lights of their own (the glow is emissive + bloom), shadows are only used in the
// reveal room, the pixel ratio is capped, and it drops resolution on slow devices.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { buildModel, grainTex, type ModelKey } from "@/lib/three/models";

export type { ModelKey };
export type Phase = "row" | "opening" | "open" | "closing";
export type FrameState = { intro: number; ui: number; title: number; card: number; phase: Phase; index: number; busy: boolean };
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

const clamp = (x: number) => Math.min(Math.max(x, 0), 1);
const sineInOut = (x: number) => -(Math.cos(Math.PI * clamp(x)) - 1) / 2;
const cubicOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
const cubicInOut = (x: number) => { const t = clamp(x); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

function radialTex(inner: string, mid: string, outer: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.35, mid);
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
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
  const plaster = (hex: string) => m(new THREE.MeshStandardMaterial({ color: hex, roughness: 1 })); // plain, soft plaster

  // Back wall with an arched niche cut out of it.
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-6, 0); wallShape.lineTo(6, 0); wallShape.lineTo(6, 5); wallShape.lineTo(-6, 5); wallShape.lineTo(-6, 0);
  wallShape.holes.push(new THREE.Path(archShape(1.25, 2.55).getPoints(48).map((p) => new THREE.Vector2(p.x - 0.55, p.y))));
  const wall = new THREE.Mesh(new THREE.ShapeGeometry(wallShape, 48), plaster("#5a4a3d"));
  wall.position.z = -2.4;
  wall.receiveShadow = true;
  room.add(wall);
  const nicheMat = plaster("#2b221c");
  nicheMat.side = THREE.BackSide;
  const depth = new THREE.Mesh(new THREE.ExtrudeGeometry(archShape(1.25, 2.55), { depth: 0.45, bevelEnabled: false, curveSegments: 48 }), nicheMat);
  depth.position.set(-0.55, 0, -2.85);
  room.add(depth);
  const nicheBack = new THREE.Mesh(new THREE.ShapeGeometry(archShape(1.25, 2.55), 48), plaster("#1e1813"));
  nicheBack.position.set(-0.55, 0, -2.849);
  room.add(nicheBack);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), m(new THREE.MeshStandardMaterial({ color: "#2a211b", roughness: 0.92, map: grainTex(20, 6) })));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.001, 1.2);
  floor.receiveShadow = true;
  room.add(floor);

  const oak = m(new THREE.MeshStandardMaterial({ color: "#5a4231", roughness: 0.75, map: woodTexture() }));
  const plinth = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.62, 0.78, 4, 0.025), oak);
  plinth.position.set(0.95, 0.31, -1.2);
  plinth.castShadow = plinth.receiveShadow = true;
  room.add(plinth);

  const stoneM = m(new THREE.MeshStandardMaterial({ color: "#4a4038", roughness: 0.95, map: grainTex(40, 2) }));
  const bench = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.44, 0.62, 4, 0.03), stoneM);
  bench.position.set(-2.15, 0.22, -1.65);
  bench.castShadow = bench.receiveShadow = true;
  room.add(bench);
  const linen = m(new THREE.MeshStandardMaterial({ color: "#a08c72", roughness: 1, map: grainTex(30, 4) }));
  const throwTop = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.04, 0.66, 4, 0.02), linen);
  throwTop.position.set(-1.75, 0.46, -1.63);
  const throwFall = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.36, 0.04, 4, 0.02), linen);
  throwFall.position.set(-1.75, 0.3, -1.31);
  room.add(throwTop, throwFall);

  const vaseMat = m(new THREE.MeshPhysicalMaterial({ color: "#121110", roughness: 0.35, clearcoat: 0.6 }));
  const vase = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.12, 0], [0.16, 0.12], [0.14, 0.26], [0.07, 0.36], [0.06, 0.42]].map(([x, y]) => new THREE.Vector2(x, y)), 40), vaseMat);
  vase.position.set(-2.95, 0, -2.05);
  room.add(vase);
  const twig = m(new THREE.MeshStandardMaterial({ color: "#3b2f25", roughness: 1 }));
  const branch = (from: THREE.Vector3, dir: THREE.Vector3, len: number, depthLeft: number) => {
    const to = from.clone().add(dir.clone().multiplyScalar(len));
    const geo = new THREE.CylinderGeometry(0.006 * depthLeft, 0.009 * depthLeft, len, 6);
    geo.translate(0, len / 2, 0);
    const mesh = new THREE.Mesh(geo, twig);
    mesh.position.copy(from);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    room.add(mesh);
    if (depthLeft > 1) for (const s of [-1, 1]) branch(to, dir.clone().add(new THREE.Vector3(s * 0.45, 0.25, s * 0.1)).normalize(), len * 0.62, depthLeft - 1);
  };
  branch(new THREE.Vector3(-2.95, 0.4, -2.05), new THREE.Vector3(0.12, 1, 0), 0.75, 4);

  // Warm light spot on the plaster above the plinth (the only shadow-casting light).
  const spot = new THREE.SpotLight("#ffcf9a", 0, 7, 0.42, 0.85, 1.6);
  spot.position.set(1.1, 3.6, 0.4);
  spot.target.position.set(0.95, 0.9, -2.2);
  spot.castShadow = true;
  spot.shadow.mapSize.set(mobile ? 512 : 1024, mobile ? 512 : 1024);
  room.add(spot, spot.target);

  return { room, mats, spot, plinthTop: new THREE.Vector3(0.95, 0.62, -1.2) };
}

export function createGalleryScene(canvas: HTMLCanvasElement, products: { key: ModelKey; fill: string }[], opts: { mobile: boolean; reducedMotion: boolean }): GalleryScene {
  const maxRatio = Math.min(window.devicePixelRatio, opts.mobile ? 1.25 : 1.5);
  let ratio = maxRatio;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", stencil: false });
  renderer.setPixelRatio(ratio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0b0a09");
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.32;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  scene.add(new THREE.HemisphereLight("#ffe7cc", "#120e0b", 0.4));
  // Warm key light so the decor pieces (vases, chair, tree) read on the dark stage.
  const key = new THREE.DirectionalLight("#ffe2c4", 1.05);
  key.position.set(-3, 6, 5);
  scene.add(key);
  // One warm light that follows the chosen product in the reveal (instead of a light per product).
  const heroLight = new THREE.PointLight("#ffb36b", 0, 3.4, 2);
  scene.add(heroLight);
  const roomFill = new THREE.PointLight("#ffb880", 0, 9, 1.5);
  roomFill.position.set(-1.2, 2.4, 1.2);
  scene.add(roomFill);

  const { room, mats: roomMats, spot, plinthTop } = buildRoom(opts.mobile);
  scene.add(room);

  const glowTex = radialTex("rgba(255,190,120,0.9)", "rgba(255,150,80,0.35)", "rgba(255,150,80,0)");
  const shadowTex = radialTex("rgba(0,0,0,0.85)", "rgba(0,0,0,0.45)", "rgba(0,0,0,0)");
  const poolGeo = new THREE.PlaneGeometry(1.1, 1.1), blobGeo = new THREE.PlaneGeometry(0.75, 0.42);
  const ROW_Z = 1.2;
  const items = products.map((p, i) => {
    const model = buildModel(p.key, p.fill);
    // Show every piece at a similar height (an armchair and a night light side by side).
    const fit = THREE.MathUtils.clamp(0.8 / model.height, 0.5, 1.6);
    model.group.scale.setScalar(fit);
    const holder = new THREE.Group(); // position/scale; model.group spins inside it
    holder.add(model.group);
    model.group.traverse((o) => { o.userData.index = i; });
    const pool = new THREE.Mesh(poolGeo, new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: model.glow.length ? 0.22 : 0 }));
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.004;
    const blob = new THREE.Mesh(blobGeo, new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.7 }));
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.003;
    holder.add(pool, blob);
    scene.add(holder);
    const materials: THREE.Material[] = [];
    holder.traverse((o) => { if (o instanceof THREE.Mesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach((mm) => { if (!materials.includes(mm)) materials.push(mm); }); });
    materials.forEach((mm) => { mm.userData.baseOpacity = mm.opacity; mm.transparent = true; });
    return { model, holder, pool, blob, materials, rowX: 0, height: model.height * fit };
  });

  const samples = opts.mobile ? 0 : 4;
  const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples });
  const composer = new EffectComposer(renderer, target);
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
  let lastSig = "", slowFrames = 0, dirty = true;

  function layout() {
    const portrait = aspect < 1;
    camera.fov = portrait ? 40 : 30;
    camRow.pos.set(0, portrait ? 1.25 : 1.1, portrait ? 9 : 7.4);
    camRow.look.set(0, portrait ? 0.95 : 1.32, 0); // row sits low, leaving room for the headline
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
    dirty = true;
  }

  const rowX = (i: number) => {
    const P = spacing * items.length;
    const raw = i * spacing + offsetPx * pxToWorld + spacing * 0.5 - P / 2;
    return ((((raw + P / 2) % P) + P) % P) - P / 2;
  };

  function setOpacity(it: (typeof items)[number], o: number) {
    it.holder.visible = o > 0.02;
    for (const mm of it.materials) mm.opacity = (mm.userData.baseOpacity as number) * o;
  }

  const state = (intro: number, ui: number, busy: boolean): FrameState =>
    ({ intro, ui: phase === "row" ? 1 : ui, title: cubicOut((t - 1.8) / 0.4), card: cubicOut((t - 2.05) / 0.55), phase, index: sel, busy });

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

    const par = opts.reducedMotion ? 0 : roomK;
    pointer.lerp(pointerTarget, 1 - Math.exp(-dt / 0.07));
    const pointerSettled = pointer.distanceToSquared(pointerTarget) < 0.25;
    const busy = intro < 1 || phase === "opening" || phase === "closing" || (par > 0 && !pointerSettled);
    const sig = `${offsetPx.toFixed(2)}|${t.toFixed(4)}|${intro.toFixed(4)}|${(pointer.x * par).toFixed(1)}|${(pointer.y * par).toFixed(1)}`;
    if (!dirty && sig === lastSig) return state(intro, ui, busy); // nothing changed: skip drawing
    lastSig = sig;
    dirty = false;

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
        it.pool.visible = it.blob.visible = f < 0.05;
        setOpacity(it, intro);
        heroLight.position.set(it.holder.position.x, it.holder.position.y + it.height * 0.7, it.holder.position.z + 0.15);
      } else {
        it.holder.position.set(x, (1 - intro) * -0.25, ROW_Z);
        it.holder.scale.setScalar(1);
        it.model.group.rotation.y = 0;
        it.pool.visible = it.blob.visible = true;
        setOpacity(it, intro * (phase === "row" ? 1 : ui));
      }
    }

    for (const mm of roomMats) mm.opacity = roomK;
    room.visible = roomK > 0.002;
    spot.intensity = roomK * 26;
    roomFill.intensity = roomK * 0.6;
    heroLight.intensity = sel >= 0 && items[sel].model.glow.length ? roomK * 1.8 : 0;
    // Shadows only matter in the room; refresh them only while it is visible.
    renderer.shadowMap.needsUpdate = room.visible;

    const t0 = performance.now();
    composer.render();
    // Adaptive resolution: if frames are consistently slow, render fewer pixels.
    if (busy) {
      slowFrames = performance.now() - t0 > 22 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames > 20 && ratio > 0.75) { ratio = Math.max(0.75, ratio - 0.25); renderer.setPixelRatio(ratio); composer.setPixelRatio(ratio); slowFrames = 0; }
    }
    return state(intro, ui, busy);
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
      composer.setPixelRatio(ratio);
      composer.setSize(w, h);
      bloom.resolution.set(w / 2, h / 2);
      layout();
    },
    frame,
    dispose() {
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((mm) => mm.dispose());
        }
      });
      glowTex.dispose(); shadowTex.dispose(); envTex.dispose(); pmrem.dispose();
      composer.dispose(); target.dispose(); renderer.dispose();
    },
  };
}
