// Catalog seed data: the 16 pieces, 8 categories and 4 collections from the approved design.
// Prices here are whole taka for readability; the seed script converts them to paisa.
import type { ArtKind, Product } from "../src/lib/catalog";

export type SeedCategory = { slug: string; name: string; sub: string; kind: ArtKind; fill: string; bg: string; span?: "big" | "wide"; inset: string; size: string };
export type SeedCollection = { slug: string; title: [string, string]; intro: string; kind: ArtKind; fill: string; bg: string; ids: string[] };

const p = (x: Omit<Product, "slug" | "bgAlt" | "stock"> & { bgAlt?: string }): Product => ({
  ...x,
  stock: [],
  slug: x.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
  bgAlt: x.bgAlt ?? x.bg,
});
const c = (...pairs: [string, string][]) => pairs.map(([name, hex]) => ({ name, hex }));

export const PRODUCTS: Product[] = [
  p({ id: "halden", name: "Halden Linen Sofa", meta: "3-seater · Belgian linen", category: "living-room", type: "Sofas", price: 148000, kind: "sofa", bg: "#ECE4D7", bgAlt: "#E4DACA", badge: "Bestseller", isNew: false, colors: c(["Sage", "#8E9A89"], ["Oat", "#D8CBB5"], ["Clay", "#C68C70"]), description: "Deep, feather-wrapped seat cushions in stonewashed linen over a kiln-dried hardwood frame. Covers are removable and washable.", dimensions: "W 228 × D 96 × H 78 cm", material: "Stonewashed Belgian linen, kiln-dried hardwood, feather and foam cushions" }),
  p({ id: "orla", name: "Orla Lounge Chair", meta: "Bouclé · Solid ash", category: "furniture", type: "Chairs", price: 42500, kind: "chair", bg: "#E9E4DA", bgAlt: "#DED8CC", badge: "Bestseller", isNew: false, colors: c(["Clay", "#C68C70"], ["Bouclé", "#EFE8DC"], ["Charcoal", "#4A4B47"]), description: "A low, enveloping silhouette upholstered in soft bouclé, on tapered ash legs.", dimensions: "W 78 × D 82 × H 74 cm", material: "Wool-blend bouclé, solid ash" }),
  p({ id: "sorrel", name: "Sorrel Pleated Lamp", meta: "Linen shade · Brass", category: "lighting", type: "Table lamps", price: 9800, kind: "lamp", bg: "#F0E7DA", bgAlt: "#E8DCCB", isNew: false, colors: c(["Ivory", "#F3ECE1"], ["Sage", "#A3AE9F"], ["Terracotta", "#C68C70"]), description: "A hand-pleated linen shade casts a warm, diffused glow. Brushed brass stem, weighted base.", dimensions: "Ø 32 × H 52 cm", material: "Pleated linen, brushed brass" }),
  p({ id: "mira", name: "Mira Stoneware Vase", meta: "Hand-thrown · Matte glaze", category: "home-decor", type: "Vases", price: 3200, kind: "vase", bg: "#E6E3DA", bgAlt: "#DBD7CC", badge: "New", isNew: true, colors: c(["Terracotta", "#C68C70"], ["Chalk", "#F1ECE3"], ["Moss", "#788575"]), description: "Each vase is thrown by hand, so no two are quite alike. Watertight matte glaze.", dimensions: "Ø 18 × H 26 cm", material: "Glazed stoneware" }),
  p({ id: "tove", name: "Tove Oak Side Table", meta: "Solid white oak", category: "furniture", type: "Tables", price: 14500, kind: "table", bg: "#EFE6D8", bgAlt: "#E6DBC9", isNew: true, colors: c(["Natural oak", "#C9AE8A"], ["Smoked oak", "#6B523E"]), description: "A turned pedestal in solid white oak, finished with a hard-wax oil.", dimensions: "Ø 45 × H 52 cm", material: "Solid white oak, hard-wax oil" }),
  p({ id: "saga", name: "Saga Modular Sofa", meta: "4-seat · Wool blend", category: "living-room", type: "Sofas", price: 210000, kind: "sofa", bg: "#E9E1D3", bgAlt: "#E0D6C5", isNew: true, colors: c(["Oat", "#D8CBB5"], ["Charcoal", "#4A4B47"]), description: "Rearrangeable modules in a hard-wearing wool blend.", dimensions: "W 312 × D 102 × H 74 cm", material: "Wool blend, hardwood frame" }),
  p({ id: "juni", name: "Juni Accent Chair", meta: "Cotton velvet", category: "furniture", type: "Chairs", price: 36000, compareAt: 42000, kind: "chair", bg: "#EDE5DA", bgAlt: "#E3D9CC", badge: "Sale", isNew: true, colors: c(["Sage", "#8E9A89"], ["Rust", "#B5745A"]), description: "Compact, curved and generously padded.", dimensions: "W 70 × D 74 × H 80 cm", material: "Cotton velvet, beech" }),
  p({ id: "ellis", name: "Ellis Rattan Lamp", meta: "Hand-woven rattan", category: "lighting", type: "Floor lamps", price: 11900, kind: "lamp", bg: "#EFE8DD", bgAlt: "#E6DDCF", isNew: true, colors: c(["Natural", "#C9AE8A"], ["Black", "#3A3B38"]), description: "Woven by hand from natural rattan for a soft, patterned light.", dimensions: "Ø 40 × H 150 cm", material: "Natural rattan, steel" }),
  p({ id: "arlo", name: "Arlo Coffee Table", meta: "Travertine top", category: "living-room", type: "Tables", price: 28900, kind: "table", bg: "#E8E2D7", bgAlt: "#DED6C8", isNew: true, colors: c(["Travertine", "#E4D6C1"], ["Walnut", "#7A5A43"]), description: "Honed travertine on a sculpted pedestal base.", dimensions: "Ø 90 × H 38 cm", material: "Honed travertine" }),
  p({ id: "wren", name: "Wren Storage Cabinet", meta: "Oak veneer · 3 shelves", category: "storage", type: "Cabinets", price: 46000, kind: "shelf", bg: "#EDE6DB", bgAlt: "#E3DBCD", isNew: true, colors: c(["Oak", "#C9AE8A"], ["Ivory", "#EFE8DC"]), description: "Fluted doors with adjustable shelves inside.", dimensions: "W 90 × D 42 × H 120 cm", material: "Oak veneer, solid oak legs" }),
  p({ id: "luma", name: "Luma Linen Bed", meta: "Queen · Upholstered", category: "bedroom", type: "Beds", price: 98000, kind: "bed", bg: "#ECE5DA", bgAlt: "#E2D9CB", isNew: true, colors: c(["Oat", "#D8CBB5"], ["Sage", "#8E9A89"]), description: "A softly padded headboard in washed linen.", dimensions: "W 168 × L 212 × H 110 cm", material: "Washed linen, pine slats" }),
  p({ id: "nara", name: "Nara Bedside Cabinet", meta: "Ash · 1 drawer", category: "bedroom", type: "Bedside", price: 18500, kind: "shelf", bg: "#EEE8DE", isNew: false, colors: c(["Ash", "#D9C4A3"], ["Sage", "#8E9A89"]), description: "A rounded bedside with a soft-close drawer.", dimensions: "W 48 × D 38 × H 52 cm", material: "Solid ash" }),
  p({ id: "kiri", name: "Kiri Dining Table", meta: "Seats 6 · Solid oak", category: "kitchen-dining", type: "Tables", price: 86000, kind: "table", bg: "#E6E3DA", badge: "Bestseller", isNew: false, colors: c(["Natural oak", "#C9AE8A"], ["Smoked oak", "#6B523E"]), description: "A generous round table made for long dinners.", dimensions: "Ø 140 × H 75 cm", material: "Solid white oak" }),
  p({ id: "sela", name: "Sela Serving Bowl", meta: "Stoneware · Set of 2", category: "kitchen-dining", type: "Serveware", price: 4200, kind: "vase", bg: "#EFE6D8", isNew: false, colors: c(["Chalk", "#F1ECE3"], ["Terracotta", "#C68C70"]), description: "Reactive-glaze bowls for everyday sharing.", dimensions: "Ø 24 / Ø 18 cm", material: "Reactive-glaze stoneware" }),
  p({ id: "olive", name: "Olive Terracotta Planter", meta: "Indoor / outdoor", category: "outdoor", type: "Planters", price: 6800, compareAt: 8500, kind: "plant", bg: "#DFE3DA", badge: "Sale", isNew: false, colors: c(["Terracotta", "#C68C70"], ["Chalk", "#F1ECE3"]), description: "Frost-resistant terracotta with a drainage hole and saucer.", dimensions: "Ø 38 × H 36 cm", material: "Unglazed terracotta" }),
  p({ id: "tala", name: "Tala Ceramic Vase", meta: "Ribbed · Satin glaze", category: "home-decor", type: "Vases", price: 2800, kind: "vase", bg: "#ECE4D7", isNew: false, colors: c(["Moss", "#788575"], ["Chalk", "#F1ECE3"]), description: "A ribbed form that catches the light.", dimensions: "Ø 14 × H 22 cm", material: "Satin-glaze ceramic" }),
  // Smart home line-up (placeholder prices, specs and copy: replace with the real product data).
  p({ id: "lumo", name: "Lumo Motion Night Light", meta: "PIR motion sensor · USB-C rechargeable", category: "smart-home", type: "Motion lights", price: 1450, kind: "puck", bg: "#EDE7DC", badge: "New", isNew: true, colors: c(["Warm white", "#F3ECE1"], ["Sand", "#D8CBB5"]), description: "A soft pool of warm light that wakes as you walk past and fades away thirty seconds after. Magnetic mount for hallways, wardrobes and bedsides; one charge lasts for weeks.", dimensions: "Ø 9 × H 3.5 cm", material: "Frosted polycarbonate diffuser, aluminium back plate, rechargeable battery" }),
  p({ id: "arc", name: "Arc Motion Stair Light", meta: "Set of 3 · 120° wall sensor", category: "smart-home", type: "Motion lights", price: 3200, kind: "puck", bg: "#E9E4DA", isNew: true, colors: c(["Ivory", "#F1ECE3"], ["Charcoal", "#4A4B47"]), description: "Low, warm step lights that guide you up the stairs at night and switch off on their own. Wireless, renter-friendly and dimmed to a glow that never wakes the house.", dimensions: "W 12 × H 4 × D 2.5 cm each", material: "Aluminium, opal diffuser, rechargeable battery" }),
  p({ id: "halo", name: "Halo Smart Table Lamp", meta: "App & voice control · warm to cool", category: "smart-home", type: "Smart lamps", price: 7800, kind: "lamp", bg: "#EFE6D8", badge: "Bestseller", isNew: false, colors: c(["Opal", "#F3ECE1"], ["Clay", "#C68C70"]), description: "A hand-blown opal dome on a slim brass stem. Dim it from your phone, set it to sunrise in the morning and let it fade to candlelight when the evening winds down.", dimensions: "Ø 24 × H 34 cm", material: "Opal glass, brushed brass, Wi-Fi LED module" }),
  p({ id: "orbit", name: "Orbit Colour Bulb", meta: "E27 · Wi-Fi · 16 million colours", category: "smart-home", type: "Bulbs & strips", price: 1250, kind: "bulb", bg: "#ECE4D7", isNew: true, colors: c(["Amber glow", "#F3D9B0"], ["Daylight", "#F1ECE3"]), description: "Screw it into any lamp you already love and it becomes smart: warm amber for evenings, bright daylight for work, any colour for a party. No hub needed.", dimensions: "Ø 6 × H 11 cm", material: "Frosted glass, aluminium heat sink, E27 base" }),
  p({ id: "ribbon", name: "Ribbon LED Strip", meta: "5 m · app control · music sync", category: "smart-home", type: "Bulbs & strips", price: 2900, kind: "strip", bg: "#E6E3DA", isNew: false, colors: c(["Warm white", "#F3D9B0"], ["Colour", "#C68C70"]), description: "A soft line of light for under shelves, behind the TV or along the bed. Cut it to length, stick it in place and set the mood from your phone.", dimensions: "5 m, cuttable every 10 cm", material: "Silicone-coated LED strip, adhesive backing, Wi-Fi controller" }),
  p({ id: "hum", name: "Hum Smart Speaker", meta: "360° sound · light ring · home hub", category: "smart-home", type: "Smart devices", price: 9500, kind: "speaker", bg: "#E9E1D3", isNew: true, colors: c(["Oat", "#D8CBB5"], ["Charcoal", "#4A4B47"]), description: "Room-filling sound wrapped in wool felt, with a soft light ring that answers when you speak. It also runs your Nestora lights, plugs and sensors from one place.", dimensions: "Ø 11 × H 19 cm", material: "Wool-blend felt, aluminium top, Wi-Fi and Bluetooth" }),
  p({ id: "pulse", name: "Pulse Smart Plug", meta: "Energy monitor · schedules", category: "smart-home", type: "Smart devices", price: 1650, kind: "plug", bg: "#EEE8DE", isNew: false, colors: c(["White", "#F8F5EF"], ["Charcoal", "#4A4B47"]), description: "Make any lamp, fan or kettle smart. Set schedules, switch things off from anywhere and see exactly how much power each device uses.", dimensions: "W 6 × H 8.5 × D 4 cm", material: "Flame-retardant polycarbonate, Wi-Fi" }),
  p({ id: "sense", name: "Sense Motion Sensor", meta: "Triggers lights & alerts", category: "smart-home", type: "Smart devices", price: 1350, kind: "puck", bg: "#DFE3DA", isNew: false, colors: c(["White", "#F8F5EF"], ["Sage", "#8E9A89"]), description: "A small sensor that notices movement and tells the rest of your home: lights on in the hallway, a gentle alert on your phone, or nothing at all while you sleep.", dimensions: "Ø 5 × H 2 cm", material: "Polycarbonate, motion sensor, coin-cell battery" }),
];


export const CATEGORIES: SeedCategory[] = [
  { slug: "smart-home", name: "Smart Home", sub: "Motion lights, smart lamps, devices", kind: "bulb", fill: "#F3D9B0", bg: "#EFE6D8", span: "big", inset: "12% 26% 30%", size: "44px" },
  { slug: "living-room", name: "Living Room", sub: "Sofas, armchairs, coffee tables", kind: "sofa", fill: "#8E9A89", bg: "#E9DFD0", inset: "12% 14% 38%", size: "26px" },
  { slug: "bedroom", name: "Bedroom", sub: "Beds, linen, bedside", kind: "bed", fill: "#D8CBB5", bg: "#EEE8DE", inset: "12% 14% 38%", size: "26px" },
  { slug: "kitchen-dining", name: "Kitchen & Dining", sub: "Tables, ceramics, serveware", kind: "table", fill: "#C9AE8A", bg: "#E6E3DA", inset: "12% 14% 38%", size: "26px" },
  { slug: "home-decor", name: "Home Décor", sub: "Vases, objects, textiles", kind: "vase", fill: "#C68C70", bg: "#EFE6D8", inset: "10% 20% 38%", size: "26px" },
  { slug: "lighting", name: "Lighting", sub: "Table, floor, pendant", kind: "lamp", fill: "#F3ECE1", bg: "#DCD5C7", inset: "10% 20% 38%", size: "26px" },
  { slug: "furniture", name: "Furniture", sub: "Chairs, tables, benches", kind: "chair", fill: "#4A4B47", bg: "#E9E4DA", inset: "12% 18% 38%", size: "26px" },
  { slug: "storage", name: "Storage", sub: "Cabinets, shelves, baskets", kind: "shelf", fill: "#C9AE8A", bg: "#EDE6DB", inset: "10% 22% 38%", size: "26px" },
  { slug: "outdoor", name: "Outdoor Living", sub: "Planters, loungers, lanterns", kind: "plant", fill: "#C68C70", bg: "#DFE3DA", inset: "8% 24% 38%", size: "26px" },
];


export const CATEGORY_COPY: Record<string, [string, string, string]> = {
  all: ["All", "products", "Furniture, lighting and objects chosen to live well together — and to last."],
  "smart-home": ["Smart", "Home", "Lights that find you, lamps that listen and devices that quietly look after the house."],
  "living-room": ["Living", "Room", "Deep sofas, honest tables and soft light for the room you gather in."],
  bedroom: ["The", "Bedroom", "Washed linen, warm wood and calm forms for slower mornings."],
  "kitchen-dining": ["Kitchen &", "Dining", "Tables for long dinners and stoneware made for every day."],
  "home-decor": ["Home", "Décor", "Hand-thrown vessels and quiet objects that finish a room."],
  lighting: ["Warm", "Lighting", "Pleated linen, rattan and brass — light that feels like evening."],
  furniture: ["Considered", "Furniture", "Chairs and tables in solid wood and natural upholstery."],
  storage: ["Quiet", "Storage", "Cabinets and shelves that keep life beautifully in order."],
  outdoor: ["Outdoor", "Living", "Planters and pieces for balconies, rooftops and gardens."],
};


export const COLLECTIONS: SeedCollection[] = [
  { slug: "the-linen-edit", title: ["The Linen", "Edit"], intro: "Soft, slow, lived-in — washed linen across sofas, beds and light.", kind: "sofa", fill: "#8E9A89", bg: "#E9DFD0", ids: ["halden", "luma", "sorrel", "nara"] },
  { slug: "sage-reading-corner", title: ["The Sage", "Reading Corner"], intro: "Everything from our Shop the Room scene, ready to ship together.", kind: "chair", fill: "#C68C70", bg: "#DFE3DA", ids: ["halden", "orla", "sorrel", "mira"] },
  { slug: "long-dinners", title: ["Made for", "Long Dinners"], intro: "A generous table, honest stoneware and a light worth lingering under.", kind: "table", fill: "#C9AE8A", bg: "#E6E3DA", ids: ["kiri", "sela", "ellis", "tala"] },
  { slug: "under-10000", title: ["Under", "৳ 10,000"], intro: "Small pieces that change a room — all under ten thousand taka.", kind: "vase", fill: "#C68C70", bg: "#EFE6D8", ids: ["sorrel", "mira", "sela", "olive", "tala"] },
  { slug: "light-that-finds-you", title: ["Light that", "finds you"], intro: "Motion lights and smart lamps that switch on as you arrive and fade when you leave.", kind: "bulb", fill: "#F3D9B0", bg: "#EFE6D8", ids: ["lumo", "arc", "halo", "orbit", "sense"] },
];
