import Link from "next/link";
import type { SceneKey } from "@/lib/catalog";
import { ScenePhoto } from "@/components/ScenePhoto";

const GALLERY: { title: string; tag: string; scene: SceneKey; alt: string; bg: string; col: string; row: string; hero?: boolean }[] = [
  { title: "The Dhanmondi Apartment", tag: "Living", scene: "living", alt: "A bright living room with a long green sofa", bg: "#E9DFD0", col: "1 / span 7", row: "span 5", hero: true },
  { title: "Morning light, slow rituals", tag: "Bedroom", scene: "bedroom", alt: "Sunlight across a bed and nightstand", bg: "#EEE8DE", col: "8 / span 5", row: "span 3" },
  { title: "A table for long dinners", tag: "Dining", scene: "dining", alt: "A candlelit table set for dinner", bg: "#E6E3DA", col: "8 / span 5", row: "span 2" },
  { title: "Green corners", tag: "Living", scene: "green", alt: "A snake plant in a ceramic pot by a white wall", bg: "#DFE3DA", col: "1 / span 4", row: "span 3" },
  { title: "The art of the shelf", tag: "Storage", scene: "shelf", alt: "Ceramic mugs on a wooden shelf", bg: "#E3DACB", col: "5 / span 8", row: "span 3" },
];

export function Inspiration() {
  return (
    <section id="inspire" className="nx-wrap" style={{ paddingTop: 140, paddingBottom: 140 }}>
      <div className="nx-reveal" style={{ textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 14, marginBottom: 56 }}>
        <p className="nx-eyebrow" style={{ margin: 0 }}>06 — The Nestora Journal</p>
        <h2 className="nx-h2">Homes that <span style={{ fontStyle: "italic" }}>inspire us</span></h2>
      </div>
      <div className="nx-gallery">
        {GALLERY.map((g) => (
          <Link key={g.title} href="/collections" className={`nx-gal nx-zoom nx-reveal${g.hero ? " g-hero" : ""}`} style={{ gridColumn: g.col, gridRow: g.row, borderRadius: 4, background: g.bg, display: "flex", alignItems: "flex-end", padding: 22 }}>
            <div className="nx-art" style={{ position: "absolute", inset: 0 }}><ScenePhoto k={g.scene} alt={g.alt} sizes={g.hero ? "(max-width: 760px) 100vw, 60vw" : "(max-width: 760px) 100vw, 40vw"} /></div>
            <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 4, background: "rgba(248,245,239,.9)", backdropFilter: "blur(6px)", padding: "12px 16px", borderRadius: 4 }}>
              <span style={{ fontSize: 10.5, letterSpacing: ".16em", textTransform: "uppercase", color: "#5E6A5B" }}>{g.tag}</span>
              <span className="nx-f" style={{ fontSize: 18 }}>{g.title}</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
