// Shared Three.js product models for Nestora: used by the homepage "Glow" gallery and by the
// studio page that renders the product images (scripts/render-products.mjs).
// Units are metres; every model stands on y = 0 and is centred on x/z.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type Model = { group: THREE.Group; glow: THREE.Material[]; height: number };
export type ModelKey =
  | "halden" | "orla" | "sorrel" | "mira" | "tove" | "saga" | "juni" | "ellis" | "arlo" | "wren" | "luma" | "nara" | "kiri" | "sela" | "olive" | "tala"
  | "lumo" | "arc" | "halo" | "orbit" | "ribbon" | "hum" | "pulse" | "sense" | "ember" | "dune" | "nova";

export const GLOW = new THREE.Color("#ffb066");

// ─── Textures (procedural, cached) ───────────────────────────────────────────

const texCache = new Map<string, THREE.Texture>();
function canvasTex(key: string, size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, repeat = 1, srgb = true) {
  const k = `${key}:${repeat}`;
  const hit = texCache.get(k);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d")!, size);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  texCache.set(k, t);
  return t;
}

/** Fine grain for fabric, plaster and stone (greyscale, multiplies the colour). */
export const grainTex = (amount = 40, repeat = 4) =>
  canvasTex(`grain${amount}`, 256, (g, s) => {
    const img = g.createImageData(s, s);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 255 - Math.random() * amount;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    for (let k = 0; k < 30; k++) {
      g.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`;
      g.beginPath();
      g.arc(Math.random() * s, Math.random() * s, 8 + Math.random() * 40, 0, Math.PI * 2);
      g.fill();
    }
  }, repeat);

/** Very fine, even grain for upholstery (no blotches, so it doesn't read as a print). */
const fineTex = () =>
  canvasTex("fine", 256, (g, s) => {
    const img = g.createImageData(s, s);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 255 - Math.random() * 16;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, 12);

/** Woven texture (bouclé, linen, felt): small loops. */
const weaveTex = (repeat = 6) =>
  canvasTex("weave", 256, (g, s) => {
    g.fillStyle = "#fff";
    g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 4) for (let x = 0; x < s; x += 4) {
      g.fillStyle = `rgba(0,0,0,${0.04 + Math.random() * 0.12})`;
      g.fillRect(x + (y % 8 ? 2 : 0), y, 2, 2);
    }
  }, repeat);

/** Wood grain (greyscale streaks), tinted by the material colour. */
const grainWood = (repeat = 1) =>
  canvasTex("wood", 512, (g, s) => {
    g.fillStyle = "#fff";
    g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y++) {
      const a = 0.05 + 0.12 * Math.abs(Math.sin(y * 0.21 + Math.sin(y * 0.031) * 4));
      g.fillStyle = `rgba(60,35,15,${a})`;
      g.fillRect(0, y, s, 1);
    }
    for (let k = 0; k < 12; k++) {
      g.strokeStyle = "rgba(60,35,15,0.12)";
      g.beginPath();
      const y0 = Math.random() * s;
      g.ellipse(Math.random() * s, y0, 30 + Math.random() * 60, 6 + Math.random() * 10, 0, 0, Math.PI * 2);
      g.stroke();
    }
  }, repeat);

/** Rattan / cane weave for lamp shades. */
const caneTex = () =>
  canvasTex("cane", 256, (g, s) => {
    g.fillStyle = "rgba(0,0,0,0)";
    g.clearRect(0, 0, s, s);
    g.strokeStyle = "#fff";
    g.lineWidth = 7;
    for (let i = -s; i < s * 2; i += 22) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + s, s); g.stroke();
      g.beginPath(); g.moveTo(i, s); g.lineTo(i + s, 0); g.stroke();
    }
  }, 3, false);

// ─── Materials ───────────────────────────────────────────────────────────────

const col = (hex: string) => new THREE.Color(hex);
export const fabric = (hex: string, opts: { sheen?: number; loops?: boolean } = {}) =>
  new THREE.MeshPhysicalMaterial({ color: col(hex), roughness: 0.92, map: opts.loops ? weaveTex(14) : fineTex(), sheen: opts.sheen ?? 0.6, sheenRoughness: 0.75, sheenColor: col(hex).lerp(col("#ffffff"), 0.35) });
export const velvet = (hex: string) =>
  new THREE.MeshPhysicalMaterial({ color: col(hex), roughness: 0.8, sheen: 1, sheenRoughness: 0.4, sheenColor: col(hex).lerp(col("#ffffff"), 0.5), map: fineTex() });
export const wood = (hex: string, rough = 0.62) =>
  new THREE.MeshPhysicalMaterial({ color: col(hex), roughness: rough, map: grainWood(1), clearcoat: 0.15, clearcoatRoughness: 0.6 });
export const stone = (hex: string, rough = 0.75) =>
  new THREE.MeshStandardMaterial({ color: col(hex), roughness: rough, map: grainTex(46, 2) });
export const ceramic = (hex: string, gloss = 0.45) =>
  new THREE.MeshPhysicalMaterial({ color: col(hex), roughness: 1 - gloss, clearcoat: gloss, clearcoatRoughness: 0.35, map: grainTex(22, 3) });
export const metal = (hex: string, rough = 0.32) => new THREE.MeshStandardMaterial({ color: col(hex), metalness: 1, roughness: rough });
export const plastic = (hex: string, rough = 0.45) => new THREE.MeshPhysicalMaterial({ color: col(hex), roughness: rough, clearcoat: 0.3 });
export const emissive = (hex: string, intensity: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color: col(hex), emissive: col(hex), emissiveIntensity: intensity, roughness: 0.6, ...extra });
const opal = (tint: string, glow: number) =>
  new THREE.MeshPhysicalMaterial({ color: col(tint), emissive: GLOW.clone().lerp(col("#fff1dc"), 0.45), emissiveIntensity: glow, roughness: 0.38, clearcoat: 0.6, side: THREE.DoubleSide });
const BRASS = "#b8925a", OAK = "#b58c63", DARK = "#1d1b19";

// ─── Geometry helpers ────────────────────────────────────────────────────────

const rbox = (w: number, h: number, d: number, r = 0.04) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2) * 0.999);
function add(g: THREE.Group, geo: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  g.add(o);
  return o;
}
const lathe = (pts: number[][], seg = 64) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
const legs = (g: THREE.Group, m: THREE.Material, h: number, xs: number[], zs: number[], r = 0.022, splay = 0) => {
  for (const x of xs) for (const z of zs) {
    const l = add(g, new THREE.CylinderGeometry(r, r * 0.75, h, 16), m, x, h / 2, z);
    l.rotation.set(Math.sign(z) * splay, 0, -Math.sign(x) * splay);
  }
};
/** Cone with soft pleats (lamp shades). */
function pleated(rTop: number, rBot: number, h: number, pleats: number, depth = 0.05) {
  const geo = new THREE.CylinderGeometry(rTop, rBot, h, pleats * 4, 1, true);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const k = 1 + depth * Math.cos(a * pleats);
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k);
  }
  geo.computeVertexNormals();
  return geo;
}

// ─── Furniture ───────────────────────────────────────────────────────────────

function sofa(fill: string, wide = false): Model {
  const g = new THREE.Group();
  const W = wide ? 2.9 : 2.25, D = wide ? 1.0 : 0.95;
  const body = fabric(fill), cushion = fabric(col(fill).lerp(col("#ffffff"), 0.08).getStyle());
  add(g, rbox(W, 0.36, D, 0.08), body, 0, wide ? 0.18 : 0.32, 0);
  add(g, rbox(W, 0.58, 0.24, 0.1), body, 0, wide ? 0.6 : 0.78, -D / 2 + 0.12);
  if (!wide) for (const x of [-W / 2 + 0.1, W / 2 - 0.1]) add(g, rbox(0.2, 0.6, D, 0.09), body, x, 0.56, 0);
  else for (const x of [-W / 2 + 0.11, W / 2 - 0.11]) add(g, rbox(0.22, 0.52, D, 0.1), body, x, 0.38, 0);
  const seats = wide ? 3 : 2, sw = (W - (wide ? 0.44 : 0.4)) / seats;
  for (let i = 0; i < seats; i++) {
    const x = -W / 2 + (wide ? 0.22 : 0.2) + sw * (i + 0.5);
    add(g, rbox(sw - 0.02, 0.17, D - 0.28, 0.08), cushion, x, wide ? 0.44 : 0.58, 0.08);
    const back = add(g, rbox(sw - 0.06, 0.46, 0.18, 0.09), cushion, x, wide ? 0.72 : 0.88, -D / 2 + 0.3);
    back.rotation.x = -0.12;
  }
  if (!wide) legs(g, wood("#3a2a1e"), 0.14, [-W / 2 + 0.12, W / 2 - 0.12], [-D / 2 + 0.12, D / 2 - 0.12], 0.025);
  add(g, rbox(0.42, 0.34, 0.12, 0.06), fabric("#c68c70"), -W / 2 + 0.55, wide ? 0.62 : 0.8, -D / 2 + 0.42).rotation.set(-0.2, 0.25, 0.08);
  return { group: g, glow: [], height: 0.92 };
}

function loungeChair(fill: string): Model {
  const g = new THREE.Group();
  const boucle = fabric(fill, { loops: true, sheen: 0.8 }), ash = wood(OAK);
  add(g, rbox(0.78, 0.2, 0.74, 0.1), boucle, 0, 0.42, 0.03);
  const back = add(g, rbox(0.8, 0.66, 0.2, 0.1), boucle, 0, 0.8, -0.3);
  back.rotation.x = -0.2;
  for (const x of [-0.42, 0.42]) add(g, rbox(0.12, 0.3, 0.7, 0.06), boucle, x, 0.56, 0);
  legs(g, ash, 0.34, [-0.32, 0.32], [-0.28, 0.28], 0.024, 0.1);
  return { group: g, glow: [], height: 1.1 };
}

function accentChair(fill: string): Model {
  const g = new THREE.Group();
  const v = velvet(fill), legM = metal(BRASS, 0.3);
  const seat = add(g, new THREE.CylinderGeometry(0.34, 0.33, 0.16, 64), v, 0, 0.46, 0.02);
  seat.scale.z = 0.9;
  const vs = velvet(fill);
  vs.side = THREE.DoubleSide;
  const shell = add(g, new THREE.CylinderGeometry(0.37, 0.35, 0.36, 64, 1, true, Math.PI * 0.15, Math.PI * 0.7), vs, 0, 0.68, 0);
  shell.rotation.y = Math.PI;
  shell.scale.set(1, 1, 0.95);
  legs(g, legM, 0.38, [-0.22, 0.22], [-0.2, 0.2], 0.014, 0.08);
  return { group: g, glow: [], height: 0.86 };
}

function tableLamp(fill: string): Model {
  const g = new THREE.Group();
  const b = metal(BRASS);
  add(g, new THREE.CylinderGeometry(0.11, 0.12, 0.025, 48), b, 0, 0.0125);
  add(g, new THREE.CylinderGeometry(0.009, 0.009, 0.34, 12), b, 0, 0.19);
  const shadeMat = new THREE.MeshPhysicalMaterial({ color: col(fill), roughness: 0.9, side: THREE.DoubleSide, emissive: GLOW.clone().lerp(col("#fff1dc"), 0.5), emissiveIntensity: 0.5, map: weaveTex(4) });
  add(g, pleated(0.09, 0.19, 0.2, 18, 0.06), shadeMat, 0, 0.4);
  const bulb = add(g, new THREE.SphereGeometry(0.035, 20, 12), emissive("#ffd49a", 3), 0, 0.36);
  return { group: g, glow: [shadeMat, bulb.material as THREE.Material], height: 0.5 };
}

function rattanFloorLamp(fill: string): Model {
  const g = new THREE.Group();
  const w = wood("#6b4e36");
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = add(g, new THREE.CylinderGeometry(0.012, 0.016, 1.32, 10), w, Math.cos(a) * 0.12, 0.64, Math.sin(a) * 0.12);
    leg.rotation.set(-Math.sin(a) * 0.14, 0, Math.cos(a) * 0.14); // feet splay outwards
  }
  const cane = new THREE.MeshStandardMaterial({ color: col(fill), roughness: 0.9, alphaMap: caneTex(), transparent: true, side: THREE.DoubleSide, alphaTest: 0.3 });
  const shade = add(g, new THREE.SphereGeometry(0.24, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.78), cane, 0, 1.42);
  shade.rotation.x = Math.PI;
  const inner = add(g, new THREE.SphereGeometry(0.2, 32, 16), new THREE.MeshStandardMaterial({ color: "#fff1dc", emissive: GLOW.clone().lerp(col("#fff1dc"), 0.5), emissiveIntensity: 1.1, transparent: true, opacity: 0.85 }), 0, 1.44);
  return { group: g, glow: [inner.material as THREE.Material], height: 1.68 };
}

function roundVase(fill: string): Model {
  const g = new THREE.Group();
  add(g, lathe([[0, 0], [0.06, 0], [0.11, 0.05], [0.135, 0.13], [0.12, 0.22], [0.07, 0.29], [0.045, 0.33], [0.05, 0.36], [0.042, 0.36], [0.038, 0.33]]), ceramic(fill, 0.25));
  const stem = new THREE.MeshStandardMaterial({ color: "#6b5a44", roughness: 1 });
  for (const [rx, rz, h] of [[0.2, 0.12, 0.42], [-0.18, -0.16, 0.36], [0.06, 0.28, 0.3]]) {
    const s = add(g, new THREE.CylinderGeometry(0.003, 0.004, h, 6), stem, 0, 0.34 + h / 2 - 0.05, 0);
    s.rotation.set(rx, 0, rz);
  }
  return { group: g, glow: [], height: 0.72 };
}

function ribbedVase(fill: string): Model {
  const g = new THREE.Group();
  const geo = lathe([[0, 0], [0.07, 0], [0.1, 0.06], [0.105, 0.2], [0.085, 0.3], [0.05, 0.36], [0.055, 0.4], [0.048, 0.4], [0.044, 0.36]], 96);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.035 * Math.cos(a * 24);
    p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
  }
  geo.computeVertexNormals();
  add(g, geo, ceramic(fill, 0.55));
  return { group: g, glow: [], height: 0.42 };
}

function bowls(fill: string): Model {
  const g = new THREE.Group();
  const prof = (s: number) => lathe([[0, 0], [0.07 * s, 0], [0.15 * s, 0.05 * s], [0.19 * s, 0.1 * s], [0.185 * s, 0.1 * s], [0.14 * s, 0.055 * s], [0.06 * s, 0.012 * s], [0, 0.012 * s]]);
  add(g, prof(1), ceramic(fill, 0.5), -0.05, 0, 0);
  const b2 = add(g, prof(0.72), ceramic(fill, 0.5), 0.2, 0, 0.12);
  b2.rotation.y = 0.6;
  return { group: g, glow: [], height: 0.16 };
}

function sideTable(fill: string): Model {
  const g = new THREE.Group();
  const w = wood(fill);
  add(g, new THREE.CylinderGeometry(0.25, 0.25, 0.035, 64), w, 0, 0.53);
  add(g, new THREE.CylinderGeometry(0.06, 0.075, 0.5, 32), w, 0, 0.26);
  add(g, new THREE.CylinderGeometry(0.18, 0.19, 0.03, 48), w, 0, 0.015);
  return { group: g, glow: [], height: 0.56 };
}

function coffeeTable(fill: string): Model {
  const g = new THREE.Group();
  const s = stone(fill, 0.55);
  add(g, new THREE.CylinderGeometry(0.46, 0.46, 0.05, 72), s, 0, 0.36);
  const ped = add(g, new THREE.CylinderGeometry(0.2, 0.28, 0.335, 48), s, 0, 0.1675);
  ped.scale.z = 0.8;
  return { group: g, glow: [], height: 0.4 };
}

function diningTable(fill: string): Model {
  const g = new THREE.Group();
  const w = wood(fill);
  add(g, rbox(1.9, 0.045, 0.92, 0.02), w, 0, 0.74);
  for (const x of [-0.82, 0.82]) {
    add(g, rbox(0.07, 0.7, 0.07, 0.01), w, x, 0.36, 0.36);
    add(g, rbox(0.07, 0.7, 0.07, 0.01), w, x, 0.36, -0.36);
  }
  add(g, rbox(1.6, 0.08, 0.04, 0.01), w, 0, 0.68, 0.38);
  add(g, rbox(1.6, 0.08, 0.04, 0.01), w, 0, 0.68, -0.38);
  add(g, lathe([[0, 0], [0.05, 0], [0.08, 0.08], [0.06, 0.16], [0.03, 0.2], [0.035, 0.22], [0.028, 0.22]]), ceramic("#efe8dc", 0.4), 0.3, 0.765, 0);
  return { group: g, glow: [], height: 0.98 };
}

function bed(fill: string): Model {
  const g = new THREE.Group();
  const up = fabric(fill), linen = fabric("#f3eee6"), throwM = fabric("#c68c70");
  add(g, rbox(1.72, 0.3, 2.1, 0.06), up, 0, 0.2, 0);
  add(g, rbox(1.78, 0.95, 0.14, 0.07), up, 0, 0.62, -1.05);
  add(g, rbox(1.62, 0.22, 2.0, 0.08), linen, 0, 0.46, 0.02);
  add(g, rbox(1.66, 0.08, 1.3, 0.05), linen, 0, 0.58, 0.34);
  add(g, rbox(1.7, 0.05, 0.42, 0.03), throwM, 0, 0.62, 0.8);
  for (const x of [-0.42, 0.42]) add(g, rbox(0.66, 0.16, 0.38, 0.08), linen, x, 0.66, -0.78).rotation.x = -0.35;
  legs(g, wood("#3a2a1e"), 0.06, [-0.8, 0.8], [-0.98, 0.98], 0.03);
  return { group: g, glow: [], height: 1.1 };
}

function cabinet(fill: string, small = false): Model {
  const g = new THREE.Group();
  const w = wood(fill), dark = wood("#3a2a1e");
  const W = small ? 0.48 : 0.95, H = small ? 0.5 : 1.15, D = small ? 0.4 : 0.42;
  add(g, rbox(W, H, D, 0.015), w, 0, H / 2 + 0.12, 0);
  if (small) {
    add(g, rbox(W - 0.06, 0.16, 0.01, 0.005), w, 0, H - 0.04, D / 2 + 0.002);
    add(g, new THREE.SphereGeometry(0.018, 16, 8), metal(BRASS), 0, H - 0.04, D / 2 + 0.02);
  } else {
    for (const x of [-W / 4, W / 4]) add(g, rbox(W / 2 - 0.03, H - 0.06, 0.01, 0.005), w, x, H / 2 + 0.12, D / 2 + 0.002);
    for (const x of [-0.03, 0.03]) add(g, rbox(0.012, 0.18, 0.02, 0.004), metal(BRASS), x, H / 2 + 0.12, D / 2 + 0.02);
  }
  legs(g, dark, 0.12, [-W / 2 + 0.06, W / 2 - 0.06], [-D / 2 + 0.06, D / 2 - 0.06], 0.018);
  add(g, lathe([[0, 0], [0.05, 0], [0.07, 0.06], [0.05, 0.14], [0.03, 0.17], [0.034, 0.19], [0.028, 0.19]]), ceramic("#c68c70", 0.3), W / 2 - 0.16, H + 0.12, 0);
  return { group: g, glow: [], height: H + 0.32 };
}

function planter(fill: string): Model {
  const g = new THREE.Group();
  add(g, lathe([[0, 0], [0.13, 0], [0.17, 0.04], [0.2, 0.3], [0.21, 0.34], [0.19, 0.34], [0.18, 0.31], [0, 0.31]]), stone(fill, 0.9));
  const trunkM = new THREE.MeshStandardMaterial({ color: "#5b4a3a", roughness: 1 });
  const trunk = add(g, new THREE.CylinderGeometry(0.018, 0.03, 0.75, 10), trunkM, 0, 0.66);
  trunk.rotation.z = 0.05;
  const leafM = [new THREE.MeshStandardMaterial({ color: "#7d8a6e", roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: "#9aa58b", roughness: 0.8 })];
  const leaf = new THREE.SphereGeometry(0.03, 8, 6);
  for (let i = 0; i < 150; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.random() * 0.26, y = 1.0 + Math.random() * 0.38 - r * 0.3;
    const l = add(g, leaf, leafM[i % 2], Math.cos(a) * r, y, Math.sin(a) * r);
    l.scale.set(0.5, 0.25, 1.6);
    l.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
  }
  return { group: g, glow: [], height: 1.42 };
}

// ─── Smart lighting and devices ──────────────────────────────────────────────

function halo(fill: string, glow = 0.75): Model {
  const g = new THREE.Group();
  const b = metal(BRASS);
  add(g, new THREE.CylinderGeometry(0.2, 0.22, 0.035, 64), b, 0, 0.018);
  add(g, new THREE.CylinderGeometry(0.013, 0.013, 0.56, 16), b, 0, 0.31);
  const dome = opal(fill, glow);
  add(g, new THREE.SphereGeometry(0.33, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), dome, 0, 0.58).scale.y = 0.78;
  const core = emissive("#ffd49a", glow * 4);
  add(g, new THREE.SphereGeometry(0.07, 24, 16), core, 0, 0.62);
  return { group: g, glow: [dome, core], height: 0.84 };
}

function orbit(fill: string): Model {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(0.14, 0.16, 0.16, 48), plastic(DARK, 0.45), 0, 0.08);
  const m = metal("#c9c4bc", 0.28);
  for (let i = 0; i < 4; i++) add(g, new THREE.TorusGeometry(0.07, 0.008, 8, 40), m, 0, 0.17 + i * 0.022).rotation.x = Math.PI / 2;
  add(g, new THREE.CylinderGeometry(0.075, 0.075, 0.09, 32), m, 0, 0.2);
  const glass = new THREE.MeshPhysicalMaterial({ color: col(fill).lerp(col("#ffffff"), 0.4), roughness: 0.05, transparent: true, opacity: 0.35, clearcoat: 1, emissive: col(fill).lerp(GLOW, 0.5), emissiveIntensity: 0.14, side: THREE.DoubleSide, depthWrite: false });
  add(g, lathe([[0.07, 0], [0.08, 0.04], [0.12, 0.1], [0.2, 0.22], [0.235, 0.33], [0.22, 0.43], [0.17, 0.5], [0.09, 0.545], [0, 0.56]]), glass, 0, 0.245);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * Math.PI * 6; pts.push(new THREE.Vector3(Math.cos(a) * 0.05 * Math.sin(Math.PI * t), 0.36 + t * 0.2, Math.sin(a) * 0.05 * Math.sin(Math.PI * t))); }
  const fil = emissive(col(fill).lerp(col("#ffcf86"), 0.6).getStyle(), 5);
  add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.0045, 6), fil);
  return { group: g, glow: [glass, fil], height: 0.81 };
}

function hum(fill: string): Model {
  const g = new THREE.Group();
  const felt = fabric(fill, { sheen: 0.3 });
  add(g, new THREE.CylinderGeometry(0.22, 0.23, 0.6, 72), felt, 0, 0.32);
  add(g, new THREE.SphereGeometry(0.22, 72, 24, 0, Math.PI * 2, 0, Math.PI / 2), felt, 0, 0.62).scale.y = 0.22;
  add(g, new THREE.CylinderGeometry(0.2, 0.2, 0.012, 64), metal("#2a2724", 0.35), 0, 0.665);
  add(g, new THREE.CylinderGeometry(0.23, 0.215, 0.03, 72), plastic(DARK, 0.6), 0, 0.015);
  const ring = emissive("#ffb46b", 3.2);
  add(g, new THREE.TorusGeometry(0.205, 0.007, 12, 120), ring, 0, 0.672).rotation.x = Math.PI / 2;
  return { group: g, glow: [ring], height: 0.69 };
}

function lumo(fill: string): Model {
  const g = new THREE.Group();
  add(g, rbox(0.5, 0.12, 0.24, 0.03), wood(OAK), 0, 0.06);
  const alu = metal("#d9d4cb", 0.35);
  const face = new THREE.MeshPhysicalMaterial({ color: col(fill), emissive: col("#ffc58a"), emissiveIntensity: 0.8, roughness: 0.5 });
  const puck = add(g, new THREE.CylinderGeometry(0.25, 0.25, 0.07, 72), [alu, face, alu], 0, 0.37);
  puck.rotation.x = Math.PI / 2;
  add(g, new THREE.SphereGeometry(0.03, 24, 12), new THREE.MeshPhysicalMaterial({ color: "#151413", roughness: 0.15, clearcoat: 1 }), 0, 0.52, 0.04).scale.z = 0.4;
  return { group: g, glow: [face], height: 0.62 };
}

function arc(fill: string): Model {
  const g = new THREE.Group();
  const s = stone("#6f675e", 0.95);
  add(g, rbox(0.72, 0.62, 0.36, 0.02), s, 0, 0.31);
  add(g, rbox(0.76, 0.05, 0.42, 0.015), s, 0, 0.645, 0.02);
  add(g, rbox(0.28, 0.08, 0.035, 0.012), plastic(fill === "#F1ECE3" ? "#e9e3d8" : fill, 0.4), 0, 0.22, 0.195);
  const slot = emissive("#ffc58a", 4);
  add(g, new THREE.BoxGeometry(0.22, 0.012, 0.012), slot, 0, 0.183, 0.205);
  return { group: g, glow: [slot], height: 0.67 };
}

function ribbon(fill: string): Model {
  const g = new THREE.Group();
  const reel = plastic("#2a2826", 0.5);
  const spool = add(g, new THREE.CylinderGeometry(0.16, 0.16, 0.05, 48), reel, -0.32, 0.16, -0.05);
  spool.rotation.x = Math.PI / 2;
  add(g, rbox(0.04, 0.2, 0.1, 0.01), reel, -0.32, 0.1, -0.05);
  const pts = [new THREE.Vector3(-0.32, 0.03, 0.0), new THREE.Vector3(-0.1, 0.012, 0.18), new THREE.Vector3(0.15, 0.012, 0.0), new THREE.Vector3(0.32, 0.012, -0.2), new THREE.Vector3(0.48, 0.012, 0.05)];
  const strip = emissive(col(fill).getStyle(), 3.2);
  const tube = add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.012, 8), strip);
  tube.scale.y = 0.5;
  add(g, rbox(0.1, 0.03, 0.06, 0.01), plastic("#f3eee6"), 0.52, 0.015, 0.06);
  return { group: g, glow: [strip], height: 0.34 };
}

function pulse(fill: string): Model {
  const g = new THREE.Group();
  const body = plastic(fill, 0.35);
  add(g, rbox(0.2, 0.28, 0.13, 0.045), body, 0, 0.14);
  add(g, new THREE.CylinderGeometry(0.055, 0.055, 0.012, 48), plastic(col(fill).offsetHSL(0, 0, -0.06).getStyle(), 0.3), 0, 0.16, 0.066).rotation.x = Math.PI / 2;
  for (const x of [-0.018, 0.018]) add(g, new THREE.CylinderGeometry(0.006, 0.006, 0.02, 12), plastic("#222"), x, 0.16, 0.07).rotation.x = Math.PI / 2;
  const led = emissive("#9fe0a0", 2.5);
  add(g, new THREE.SphereGeometry(0.008, 12, 8), led, 0, 0.06, 0.066);
  return { group: g, glow: [led], height: 0.3 };
}

function sense(fill: string): Model {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(0.06, 0.07, 0.02, 32), wood(OAK), 0, 0.01);
  const body = add(g, new THREE.SphereGeometry(0.11, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), plastic(fill, 0.35), 0, 0.12, 0);
  body.rotation.x = Math.PI / 2 - 0.25;
  add(g, new THREE.CylinderGeometry(0.11, 0.11, 0.025, 48), plastic(fill, 0.35), 0, 0.12, -0.012).rotation.x = Math.PI / 2 - 0.25;
  const lens = new THREE.MeshPhysicalMaterial({ color: "#f8f5ef", roughness: 0.2, clearcoat: 1, transmission: 0, emissive: col("#ffd9a8"), emissiveIntensity: 0.25 });
  add(g, new THREE.SphereGeometry(0.05, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lens, 0, 0.14, 0.095).rotation.x = Math.PI / 2 - 0.25;
  add(g, new THREE.CylinderGeometry(0.008, 0.012, 0.03, 10), plastic(DARK), 0, 0.03);
  return { group: g, glow: [lens], height: 0.24 };
}

function ember(fill: string): Model {
  const g = new THREE.Group();
  const shell = metal(fill === "#1D1B19" ? "#26231f" : "#a9a39a", 0.4);
  add(g, new THREE.CylinderGeometry(0.13, 0.14, 0.05, 48), shell, 0, 0.025);
  const glass = new THREE.MeshPhysicalMaterial({ color: "#fff2e2", roughness: 0.55, transparent: true, opacity: 0.88, emissive: GLOW.clone().lerp(col("#fff1dc"), 0.35), emissiveIntensity: 0.85 });
  add(g, new THREE.CylinderGeometry(0.115, 0.115, 0.28, 48), glass, 0, 0.19);
  add(g, new THREE.CylinderGeometry(0.135, 0.125, 0.06, 48), shell, 0, 0.36);
  const handle = add(g, new THREE.TorusGeometry(0.09, 0.008, 10, 48, Math.PI), wood(OAK), 0, 0.39);
  handle.scale.y = 1.2;
  const flame = emissive("#ffcf86", 5);
  add(g, new THREE.SphereGeometry(0.022, 16, 12), flame, 0, 0.2).scale.y = 1.8;
  return { group: g, glow: [glass, flame], height: 0.5 };
}

function dune(fill: string): Model {
  const g = new THREE.Group();
  const m = metal(fill === "#2A2826" ? "#2a2826" : BRASS, 0.35);
  add(g, new THREE.CylinderGeometry(0.11, 0.12, 0.02, 48), m, 0, 0.01);
  add(g, new THREE.CylinderGeometry(0.008, 0.008, 0.56, 12), m, 0, 0.29);
  const head = new THREE.Group();
  head.position.set(0, 0.6, 0);
  head.rotation.x = -0.55;
  g.add(head);
  add(head, new THREE.CylinderGeometry(0.07, 0.07, 0.07, 40), m, 0, 0, 0).rotation.x = Math.PI / 2;
  const lens = emissive("#ff9a52", 3.5);
  add(head, new THREE.CircleGeometry(0.06, 40), lens, 0, 0, 0.0352);
  // The "sunset" it throws onto the wall behind.
  const halo = new THREE.MeshBasicMaterial({ map: sunsetTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.85 });
  add(g, new THREE.PlaneGeometry(0.9, 0.9), halo, 0, 0.75, -0.45);
  return { group: g, glow: [lens, halo], height: 0.68 };
}
const sunsetTex = () =>
  canvasTex("sunset", 256, (g, s) => {
    const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    r.addColorStop(0, "rgba(255,170,90,0.95)");
    r.addColorStop(0.45, "rgba(240,110,60,0.55)");
    r.addColorStop(1, "rgba(200,70,40,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, s, s);
  });

function nova(fill: string): Model {
  const g = new THREE.Group();
  add(g, lathe([[0, 0], [0.14, 0], [0.15, 0.02], [0.13, 0.09], [0.08, 0.12], [0, 0.12]]), stone("#cbbba6", 0.6));
  const globe = opal(fill, 0.7);
  add(g, new THREE.SphereGeometry(0.2, 64, 32), globe, 0, 0.31);
  return { group: g, glow: [globe], height: 0.51 };
}

const BUILDERS: Record<ModelKey, (fill: string) => Model> = {
  halden: (f) => sofa(f), saga: (f) => sofa(f, true), orla: loungeChair, juni: accentChair, sorrel: tableLamp, ellis: rattanFloorLamp,
  mira: roundVase, tala: ribbedVase, sela: bowls, tove: sideTable, arlo: coffeeTable, kiri: diningTable, luma: bed,
  wren: (f) => cabinet(f), nara: (f) => cabinet(f, true), olive: planter,
  lumo, arc, halo: (f) => halo(f), orbit, ribbon, hum, pulse, sense, ember, dune, nova,
};

export const hasModel = (key: string): key is ModelKey => key in BUILDERS;

/** Builds a product model in the given finish colour. Meshes cast and receive shadows. */
export function buildModel(key: ModelKey, fill: string): Model {
  const m = BUILDERS[key](fill);
  m.group.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = true; o.receiveShadow = true; } });
  return m;
}
