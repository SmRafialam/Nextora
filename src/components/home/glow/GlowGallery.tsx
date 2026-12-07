"use client";
import Link from "next/link";
import { Gloock } from "next/font/google";
import { useEffect, useRef, useState } from "react";
import { formatBDT } from "@/lib/format";
import { useShop } from "@/store/shop";
import type { GalleryScene, ModelKey, Phase } from "./scene";

const gloock = Gloock({ weight: "400", subsets: ["latin"], display: "block", variable: "--font-gloock" });

export type GlowProduct = { id: string; slug: string; name: string; price: number; description: string; colors: { name: string; hex: string }[]; model: ModelKey };

const NAV = [
  { label: "Smart Home", href: "/shop/smart-home" },
  { label: "Motion lights", href: "/collections/light-that-finds-you" },
  { label: "Lighting", href: "/shop/lighting" },
  { label: "Furniture", href: "/shop/furniture" },
  { label: "New in", href: "/shop?sort=new" },
];

/**
 * Homepage opener: a dark stage with an endless, draggable row of glowing smart products.
 * Clicking one plays a cinematic reveal (360° turn, the room fades in, the piece glides onto a plinth,
 * then its name and a product card appear). In the product view the room moves away from the cursor.
 * Vertical scrolling still scrolls the page; drag, horizontal wheel, or ← → move the row.
 */
export function GlowGallery({ products }: { products: GlowProduct[] }) {
  const stageRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chromeRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const sceneRef = useRef<GalleryScene | null>(null);
  const phaseRef = useRef<Phase>("row");
  const kickRef = useRef<() => void>(() => {});
  const [sel, setSel] = useState(0);
  const [colour, setColour] = useState(0);
  const [mode, setMode] = useState<"loading" | "ready" | "fallback">("loading");
  const [open, setOpen] = useState(false);
  const add = useShop((s) => s.add), say = useShop((s) => s.say);
  const p = products[sel];

  const openAt = (i: number) => {
    if (!sceneRef.current || phaseRef.current !== "row") return;
    setSel(i); setColour(0); setOpen(true);
    sceneRef.current.open(i);
    kickRef.current();
  };
  const close = () => { sceneRef.current?.close(); kickRef.current(); };

  useEffect(() => {
    const stage = stageRef.current, canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let scene: GalleryScene | null = null, raf = 0, last = performance.now(), visible = true, disposed = false, running = false, lastPick = 0;
    // Row motion in screen pixels.
    let offset = 0, target = 0, vel = 0, dragging = false, moved = 0, lastX = 0, lastT = 0, pid = -1, wheelActive = false;
    let prevPhase: Phase = "row";

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 8); // slow devices skip frames but keep the timing
      last = now;
      if (!scene) return;
      if (!dragging && phaseRef.current === "row") {
        if (wheelActive) {
          offset += (target - offset) * (1 - Math.exp(-dt / 0.16));
          if (Math.abs(target - offset) < 0.5) wheelActive = false;
        } else if (Math.abs(vel) > 1) {
          offset += vel * dt;
          vel *= Math.exp(-dt / 0.38);
        }
      }
      scene.setOffset(offset);
      const f = scene.frame(dt);
      phaseRef.current = f.phase;
      const chrome = f.intro * f.ui;
      if (chromeRef.current) { chromeRef.current.style.opacity = String(chrome); chromeRef.current.style.visibility = chrome < 0.02 ? "hidden" : "visible"; }
      if (titleRef.current) { titleRef.current.style.opacity = String(f.title); titleRef.current.style.transform = `translateY(${(1 - f.title) * 18}px)`; }
      if (cardRef.current) cardRef.current.style.opacity = String(f.card);
      if (closeRef.current) closeRef.current.style.opacity = String(f.card);
      if (prevPhase !== f.phase) {
        if (f.phase === "open") closeRef.current?.focus({ preventScroll: true });
        if (f.phase === "row") { setOpen(false); stage.focus({ preventScroll: true }); }
        prevPhase = f.phase;
      }
      // Keep the loop alive only while something moves; it is restarted by input (kick).
      const moving = dragging || wheelActive || Math.abs(vel) > 1;
      if (visible && !document.hidden && (f.busy || moving)) raf = requestAnimationFrame(loop);
      else running = false;
    };
    const kick = () => {
      if (running || !scene || !visible) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };
    kickRef.current = kick;

    const start = async () => {
      try {
        const { createGalleryScene } = await import("./scene");
        if (disposed) return;
        scene = createGalleryScene(canvas, products.map((x) => ({ key: x.model, fill: x.colors[0]?.hex ?? "#f3ece1" })), { mobile: window.innerWidth < 760, reducedMotion: reduced });
        sceneRef.current = scene;
        scene.resize(canvas.clientWidth, canvas.clientHeight);
        setMode("ready");
        kick();
      } catch {
        setMode("fallback"); // WebGL unavailable
      }
    };
    start();

    const onDown = (e: PointerEvent) => {
      if (phaseRef.current !== "row" || e.button !== 0) return;
      dragging = true; moved = 0; vel = 0; wheelActive = false; pid = e.pointerId;
      lastX = e.clientX; lastT = performance.now();
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = "grabbing";
      kick();
    };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      if (e.pointerType === "mouse") { scene?.setPointer(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2); if (phaseRef.current !== "row") kick(); }
      if (dragging && e.pointerId === pid) {
        const now = performance.now(), dx = e.clientX - lastX, dtm = Math.max(now - lastT, 1) / 1000;
        offset += dx; moved += Math.abs(dx);
        vel = vel * 0.6 + (dx / dtm) * 0.4;
        lastX = e.clientX; lastT = now;
        kick();
      } else if (scene && phaseRef.current === "row" && e.pointerType === "mouse" && performance.now() - lastPick > 90) {
        lastPick = performance.now();
        canvas.style.cursor = scene.pick(e.clientX, e.clientY) >= 0 ? "pointer" : "grab";
      }
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pid) return;
      dragging = false;
      canvas.style.cursor = "grab";
      if (performance.now() - lastT > 80) vel = 0;
      if (moved < 6 && scene) { const i = scene.pick(e.clientX, e.clientY); if (i >= 0) { vel = 0; openAt(i); } }
      kick();
    };
    const onCancel = () => { dragging = false; vel = 0; };
    const onWheel = (e: WheelEvent) => {
      // Only sideways scrolling moves the row, so the page still scrolls normally.
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
      if (!dx || phaseRef.current !== "row") return;
      e.preventDefault();
      if (!wheelActive) target = offset;
      target -= dx * (e.deltaMode === 1 ? 32 : 1);
      wheelActive = true; vel = 0;
      kick();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { close(); return; }
      if (phaseRef.current !== "row" || !scene) return;
      const step = 380 * Math.min(window.innerHeight / 900 * 0.74, window.innerWidth / 520, 1);
      if (e.key === "ArrowLeft") { e.preventDefault(); if (!wheelActive) target = offset; target += step; wheelActive = true; }
      if (e.key === "ArrowRight") { e.preventDefault(); if (!wheelActive) target = offset; target -= step; wheelActive = true; }
      if (e.key === "Enter" && e.target === stage) { e.preventDefault(); openAt(scene.centreIndex()); }
      kick();
    };
    const onLeave = () => { scene?.setPointer(0, 0); kick(); };
    const ro = new ResizeObserver(() => { scene?.resize(canvas.clientWidth, canvas.clientHeight); kick(); });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
    });
    io.observe(stage);

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onCancel);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    stage.addEventListener("keydown", onKey);
    document.addEventListener("mouseleave", onLeave);
    document.addEventListener("visibilitychange", kick);
    return () => {
      document.removeEventListener("visibilitychange", kick);
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      canvas.removeEventListener("wheel", onWheel);
      stage.removeEventListener("keydown", onKey);
      document.removeEventListener("mouseleave", onLeave);
      scene?.dispose();
      sceneRef.current = null;
    };
  }, [products]);

  const short = p.name.split(" ")[0];
  return (
    <section ref={stageRef} className={`nx-glow ${gloock.variable}${open ? " is-open" : ""}`} aria-label="Featured smart home and decor" aria-roledescription="carousel" tabIndex={0}>
      <canvas ref={canvasRef} className="nx-glow-canvas" aria-hidden="true" style={{ opacity: mode === "ready" ? 1 : 0 }} />
      <div className="nx-glow-atmos" aria-hidden="true" />

      <div ref={chromeRef} className="nx-glow-chrome" style={{ opacity: 0 }}>
        <div className="nx-glow-intro">
          <p className="nx-glow-eyebrow">Smart home · Lighting · Decor</p>
          <h2 className="nx-glow-word">A calmer,<br /><em>smarter</em> home.</h2>
          <p className="nx-glow-lede">Lights that find you, devices that listen and pieces made to last — chosen to make every room feel like yours.</p>
          <div className="nx-glow-cta">
            <Link href="/shop/smart-home" className="nx-glow-btn">Shop smart home</Link>
            <Link href="/shop" className="nx-glow-btn ghost">Explore everything</Link>
          </div>
        </div>
        <nav className="nx-glow-panel" aria-label="Shop smart home">
          <Link href="/search" className="nx-glow-search">Search<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="7" cy="7" r="5" /><path d="M11 11l3.5 3.5" /></svg></Link>
          <ul>{NAV.map((n) => <li key={n.href}><Link href={n.href}><span className="sq">{n.label}</span></Link></li>)}</ul>
        </nav>
        <p className="nx-glow-hint">Drag to explore · click a piece</p>
      </div>

      {mode === "fallback" && (
        <div className="nx-glow-fallback">
          <h2 className="nx-glow-word">A calmer, <em>smarter</em> home.</h2>
          <ul>{products.map((x) => <li key={x.id}><Link href={`/product/${x.slug}`}>{x.name} · {formatBDT(x.price)}</Link></li>)}</ul>
        </div>
      )}

      <div className="nx-glow-pdp" aria-live="polite" aria-hidden={!open}>
        <h3 ref={titleRef} id="glow-title" className="nx-glow-title" style={{ opacity: 0 }}><span className="sq">{short}.</span></h3>
        <div ref={cardRef} className="nx-glow-card" role="dialog" aria-labelledby="glow-title" aria-describedby="glow-copy" style={{ opacity: 0 }}>
          <p className="nx-glow-name">{p.name}</p>
          <p id="glow-copy" className="nx-glow-copy">{p.description}</p>
          <div className="nx-glow-colours" role="group" aria-label="Finish">
            {p.colors.map((c, i) => (
              <button key={c.name} type="button" aria-pressed={i === colour} onClick={() => setColour(i)} tabIndex={open ? 0 : -1}>
                <span style={{ background: c.hex }} />{c.name}
              </button>
            ))}
          </div>
          <p className="nx-glow-price"><span className="sq">{formatBDT(p.price)}</span></p>
          <div className="nx-glow-actions">
            <button type="button" className="nx-glow-add" tabIndex={open ? 0 : -1} onClick={() => { add(p.id, colour); say(`${p.name} added to your bag`); }}>Add to bag</button>
            <Link href={`/product/${p.slug}`} className="nx-glow-more" tabIndex={open ? 0 : -1}>Details</Link>
          </div>
        </div>
        <button ref={closeRef} type="button" className="nx-glow-close" onClick={close} tabIndex={open ? 0 : -1} style={{ opacity: 0 }}>Close</button>
      </div>

      <ul className="nx-sr">
        {products.map((x, i) => <li key={x.id}><button type="button" onClick={() => openAt(i)}>{x.name}, {formatBDT(x.price)}</button></li>)}
      </ul>
    </section>
  );
}
