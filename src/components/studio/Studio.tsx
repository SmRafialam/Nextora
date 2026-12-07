"use client";
// Development-only product photo studio. scripts/render-products.mjs opens /studio in headless Chrome
// and calls window.__nxRender(key, colour) for every product colour, saving the results to public/renders.
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildModel, hasModel, type ModelKey } from "@/lib/three/models";

export type StudioItem = { id: string; colors: string[] };
declare global {
  interface Window { __nxRender?: (key: string, fill: string) => string; __nxList?: StudioItem[]; __nxReady?: boolean }
}

const W = 1000, H = 1250;

export function Studio({ items }: { items: StudioItem[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [last, setLast] = useState("");

  useEffect(() => {
    const canvas = ref.current!;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(W, H, false);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.VSMShadowMap;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
    scene.environmentIntensity = 0.55;

    // Soft warm key from the upper left (like a big window), cool-neutral fill, warm rim.
    const key = new THREE.DirectionalLight("#fff1e0", 2.2);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.radius = 14;
    key.shadow.blurSamples = 24;
    key.shadow.bias = -0.0004;
    scene.add(key, key.target);
    const fill = new THREE.DirectionalLight("#e8eef2", 0.45);
    scene.add(fill);
    const rim = new THREE.DirectionalLight("#ffd9b0", 0.7);
    scene.add(rim);
    scene.add(new THREE.HemisphereLight("#fff7ec", "#d9cbb6", 0.35));

    // Transparent floor that only keeps the shadow, plus a soft contact shade.
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.22 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    const aoTex = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const g = c.getContext("2d")!;
      const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      r.addColorStop(0, "rgba(40,28,18,0.38)");
      r.addColorStop(1, "rgba(40,28,18,0)");
      g.fillStyle = r;
      g.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    })();
    const ao = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false }));
    ao.rotation.x = -Math.PI / 2;
    ao.position.y = 0.001;
    scene.add(ao);

    const camera = new THREE.PerspectiveCamera(24, W / H, 0.05, 100);
    let current: THREE.Group | null = null;

    window.__nxRender = (keyName: string, hex: string) => {
      if (!hasModel(keyName)) return "";
      if (current) scene.remove(current);
      const model = buildModel(keyName as ModelKey, hex);
      current = model.group;
      scene.add(current);
      const box = new THREE.Box3().setFromObject(current);
      const size = box.getSize(new THREE.Vector3()), centre = box.getCenter(new THREE.Vector3());
      const radius = Math.max(size.x, size.z) * 0.5;
      ao.scale.set(radius * 3.2, radius * 2.2, 1);
      ao.position.set(centre.x, 0.001, centre.z);
      // Three-quarter view from slightly above; distance fits the object's bounding sphere.
      const r = size.length() * 0.5;
      // Fit the bounding sphere to the narrower of the vertical and horizontal fields of view (4:5 frame).
      const vHalf = THREE.MathUtils.degToRad(camera.fov / 2), hHalf = Math.atan(Math.tan(vHalf) * camera.aspect);
      const dist = (r / Math.sin(Math.min(vHalf, hHalf))) * 1.0;
      const az = THREE.MathUtils.degToRad(28), el = THREE.MathUtils.degToRad(size.y < 0.4 ? 24 : 11);
      camera.position.set(centre.x + Math.sin(az) * Math.cos(el) * dist, centre.y + Math.sin(el) * dist, centre.z + Math.cos(az) * Math.cos(el) * dist);
      camera.lookAt(centre.x, centre.y - size.y * 0.04, centre.z);
      const s = Math.max(size.x, size.y, size.z) * 2;
      // High, slightly front-left key: soft, short shadows that stay inside the frame.
      key.position.set(centre.x - s * 0.55, s * 3.2, centre.z + s * 0.9);
      key.target.position.copy(centre);
      Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.1, far: s * 8 });
      key.shadow.camera.updateProjectionMatrix();
      fill.position.set(centre.x + s * 2, s, centre.z + s * 2);
      rim.position.set(centre.x + s, s * 1.5, centre.z - s * 2);
      renderer.render(scene, camera);
      setLast(`${keyName} ${hex}`);
      return canvas.toDataURL("image/webp", 0.9);
    };
    window.__nxList = items;
    window.__nxReady = true;
    return () => { renderer.dispose(); pmrem.dispose(); window.__nxReady = false; };
  }, [items]);

  return (
    <main style={{ padding: 24, background: "#e9dfd0", minHeight: "100vh" }}>
      <p style={{ margin: "0 0 12px", fontSize: 13 }}>Product studio (development only). Last render: {last || "—"}</p>
      <canvas ref={ref} width={W} height={H} style={{ width: 400, height: 500, background: "repeating-conic-gradient(#ddd 0 25%, #f5f5f5 0 50%) 0 0/20px 20px" }} />
    </main>
  );
}
