"use client";
import { useEffect, useRef, useState } from "react";
import { useCatalog } from "@/components/CatalogProvider";
import { formatBDT } from "@/lib/format";
import { useShop } from "@/store/shop";
import { ProductArt } from "@/components/ProductArt";
import { productImg } from "@/lib/catalog";
import { IconArrowRight } from "@/components/icons";
import { ScenePhoto } from "@/components/ScenePhoto";

// Marker positions in the photo's own coordinates (0–1 across and down the square image), mapped to the
// cropped scene below, so they stay on the sofa, chair, lamp and vase at any screen size.
const SPOTS = [
  { id: "halden", u: 0.48, v: 0.628 },
  { id: "orla", u: 0.232, v: 0.753 },
  { id: "sorrel", u: 0.646, v: 0.338 },
  { id: "mira", u: 0.711, v: 0.67 },
];
const PHOTO_ASPECT = 1; // width / height of the room photo
const POS_Y = 0.62; // matches objectPosition "50% 62%"

function RoomScene() {
  return <ScenePhoto k="room" alt="A calm living room with a green sofa, an armchair, a floor lamp and a coffee table" sizes="(max-width: 760px) 100vw, 1280px" position="50% 62%" />;
}

export function ShopTheRoom() {
  const { getProduct } = useCatalog();
  const [open, setOpen] = useState<string | null>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 16, h: 9 });
  useEffect(() => {
    const el = sceneRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // object-fit: cover maths: scale the photo to cover the box, then offset by the object-position.
  const place = (u: number, v: number) => {
    const sc = Math.max(box.w / PHOTO_ASPECT, box.h);
    const iw = sc * PHOTO_ASPECT, ih = sc;
    const x = (box.w - iw) * 0.5 + u * iw, y = (box.h - ih) * POS_Y + v * ih;
    return { x: (x / box.w) * 100, y: (y / box.h) * 100 };
  };
  const add = useShop((s) => s.add), say = useShop((s) => s.say), quick = useShop((s) => s.openQuick);
  const spot = SPOTS.find((s) => s.id === open);
  const spotPos = spot ? place(spot.u, spot.v) : undefined;
  const sp = spot ? getProduct(spot.id) : undefined;
  const total = SPOTS.reduce((t, s) => t + (getProduct(s.id)?.price ?? 0), 0);

  return (
    <section id="room" style={{ marginTop: 120, background: "#2A2B28", color: "#F8F5EF", padding: "120px 0" }}>
      <div className="nx-wrap">
        <div className="nx-reveal nx-sec-head">
          <div>
            <p className="nx-eyebrow" style={{ margin: "0 0 14px", color: "#C9D1C6" }}>03 — Shop the room</p>
            <h2 className="nx-h2">The Sage <span style={{ fontStyle: "italic", color: "#E2B49C" }}>Reading Corner</span></h2>
          </div>
          <p style={{ margin: 0, maxWidth: 360, fontSize: 15, lineHeight: 1.7, color: "#CFCBC2" }}>Tap the markers to explore each piece. Everything you see is ready to ship.</p>
        </div>
        <div ref={sceneRef} className="nx-reveal nx-roomscene" style={{ position: "relative", aspectRatio: "16 / 9", minHeight: 420, borderRadius: 4, overflow: "hidden", background: "#6E7B6B" }}>
          <RoomScene />
          {SPOTS.map((s) => {
            const p = getProduct(s.id), at = place(s.u, s.v);
            return <button key={s.id} className="nx-spot" aria-label={`View ${p?.name}`} aria-expanded={open === s.id} onClick={() => setOpen(open === s.id ? null : s.id)} style={{ left: `${at.x}%`, top: `${at.y}%` }}><span /></button>;
          })}
          {spot && sp && spotPos && (
            <div key={spot.id} className="nx-pop nx-spotcard" style={{ position: "absolute", left: `${spotPos.x}%`, top: `${Math.min(Math.max(spotPos.y, 24), 74)}%`, transform: `translate(${spotPos.x > 55 ? "calc(-100% - 24px)" : "24px"}, -50%)`, width: 300, background: "#F8F5EF", color: "#222321", borderRadius: 6, padding: 14, display: "flex", gap: 14, alignItems: "center", boxShadow: "0 30px 60px rgba(0,0,0,.3)" }}>
              <div style={{ width: 84, height: 84, flex: "none", borderRadius: 4, background: sp.bg, padding: 8 }}><ProductArt kind={sp.kind} fill={sp.colors[0].hex} img={productImg(sp.id)} sizes="160px" /></div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0, flex: 1 }}>
                <span className="nx-f" style={{ fontSize: 18, lineHeight: 1.15 }}>{sp.name}</span>
                <span style={{ fontSize: 14, fontWeight: 600 }}>{formatBDT(sp.price)}</span>
                <div style={{ display: "flex", gap: 14, marginTop: 4 }}>
                  <button onClick={() => { add(sp.id); say(`${sp.name} added to your bag`); }} style={{ border: 0, background: "none", padding: "6px 0", cursor: "pointer", fontSize: 12, fontWeight: 600, letterSpacing: ".08em", textTransform: "uppercase", textDecoration: "underline", textUnderlineOffset: 4 }}>Add to bag</button>
                  <button onClick={() => quick(sp.id)} style={{ border: 0, background: "none", padding: "6px 0", cursor: "pointer", fontSize: 12, letterSpacing: ".08em", textTransform: "uppercase", color: "#4A4B47" }}>Details</button>
                </div>
              </div>
            </div>
          )}
        </div>
        <div style={{ marginTop: 28, display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
          <span style={{ fontSize: 14, color: "#CFCBC2" }}>4 pieces · Complete the look for <strong style={{ color: "#F8F5EF" }}>{formatBDT(total)}</strong></span>
          <button className="nx-btn nx-light" onClick={() => { SPOTS.forEach((s) => add(s.id)); say("The Reading Corner — 4 pieces added to your bag"); }}>Add all to bag <IconArrowRight /></button>
        </div>
      </div>
    </section>
  );
}
