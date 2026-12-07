// Catalog types and listing options shared by server and client code.
// Data now lives in PostgreSQL (see prisma/schema.prisma and src/server/catalog.ts).
// Prices on these objects are whole taka for display; the database stores paisa.

export type ArtKind = "sofa" | "chair" | "lamp" | "vase" | "table" | "bed" | "shelf" | "plant" | "bulb" | "speaker" | "puck" | "plug" | "strip";

export type Product = {
  id: string;
  slug: string;
  name: string;
  meta: string;
  category: string;
  type: string;
  price: number;
  compareAt?: number;
  kind: ArtKind;
  bg: string;
  bgAlt: string;
  badge?: "Bestseller" | "New" | "Sale";
  isNew: boolean;
  colors: { name: string; hex: string }[];
  /** Units in stock, by colour index. */
  stock: number[];
  description: string;
  dimensions: string;
  material: string;
};

export type Category = { slug: string; name: string; sub: string; kind: ArtKind; fill: string; bg: string; span?: "big" | "wide"; inset: string; size: string; headline: [string, string]; intro: string };
export type Collection = { slug: string; title: [string, string]; intro: string; kind: ArtKind; fill: string; bg: string; ids: string[] };

/** Listing headline for /shop (all products), from the approved Shop design. */
export const SHOP_ALL_COPY: [string, string, string] = ["All", "products", "Furniture, lighting and objects chosen to live well together — and to last."];

export const TONES: { key: string; label: string; hex: string; names: string[] }[] = [
  { key: "neutral", label: "Neutrals", hex: "#E4D6C1", names: ["Oat", "Ivory", "Bouclé", "Chalk", "Travertine", "Ash"] },
  { key: "green", label: "Greens", hex: "#8E9A89", names: ["Sage", "Moss"] },
  { key: "warm", label: "Warm", hex: "#C68C70", names: ["Clay", "Terracotta", "Rust"] },
  { key: "wood", label: "Wood", hex: "#C9AE8A", names: ["Natural oak", "Smoked oak", "Walnut", "Oak", "Natural"] },
  { key: "dark", label: "Dark", hex: "#4A4B47", names: ["Charcoal", "Black"] },
];
export const PRICE_BANDS = [
  { key: "u10", label: "Under ৳ 10,000", min: 0, max: 9999 },
  { key: "m50", label: "৳ 10,000 – 50,000", min: 10000, max: 50000 },
  { key: "o50", label: "Over ৳ 50,000", min: 50001, max: Infinity },
] as const;
export const SORTS = [
  { key: "featured", label: "Featured" },
  { key: "new", label: "Newest" },
  { key: "bestsellers", label: "Best sellers" },
  { key: "low", label: "Price: low to high" },
  { key: "high", label: "Price: high to low" },
] as const;

export type ListingQuery = { category?: string; ids?: string[]; q?: string; sort?: string; price?: string; tone?: string[]; isNew?: boolean; sale?: boolean };


/**
 * Product photos: free Unsplash photos (unsplash.com/license) of similar pieces, one per product.
 * PLACEHOLDERS: replace with real photos of your own products before selling. Sources: docs/photo-credits.md.
 */
export const PHOTOS: Record<string, string> = {
  halden: "photo-1590251024078-8a6d9f90b02d", saga: "photo-1759722665610-e13e59aa117b", orla: "photo-1763279934323-edb3735f6a6e",
  juni: "photo-1727907146890-0f7814b6e811", sorrel: "photo-1780140765084-88e4e0d75528", ellis: "photo-1673103350993-b1b3052dd12c",
  mira: "photo-1674390521253-79caf82d0ceb", tala: "photo-1597385326531-bfbf6c51c800", sela: "photo-1530006498959-b7884e829a04",
  tove: "photo-1611486212557-88be5ff6f941", arlo: "photo-1758915753437-87b43014c557", kiri: "photo-1758977404038-8aa1845d6635",
  luma: "photo-1617325247661-675ab4b64ae2", wren: "photo-1659398652648-b3b8b7c1beab", nara: "photo-1522771739844-6a9f6d5f14af",
  olive: "photo-1657790520920-3e6d94f9b81e", lumo: "photo-1649194271420-b2ff52418a62", arc: "photo-1584259432689-f6894ce102be",
  halo: "photo-1753932847231-7949af383b98", orbit: "photo-1623780569981-8ecf6b181928", ribbon: "photo-1601698015099-9459a95728fd",
  hum: "photo-1761384409444-2f8359d67a69", pulse: "photo-1586943029669-98ae685c5c4c", sense: "photo-1753039495488-434a2fe53e41",
  ember: "photo-1769595039596-a1946e655736", dune: "photo-1708232981795-2baec1d6687b", nova: "photo-1508705854614-be8c5cfdf17e",
};

/** Product image: its photo when there is one, otherwise the 3D render for that colour (scripts/render-products.mjs). */
export const productImg = (id: string, colour = 0) =>
  PHOTOS[id] ? `https://images.unsplash.com/${PHOTOS[id]}?auto=format&fit=crop&w=1600&q=80` : `/renders/${id}-${colour}.webp`;
export const isPhoto = (src?: string) => !!src && src.startsWith("https://");
/** A representative product image for each category tile. */
export const CATEGORY_IMG: Record<string, string> = {
  "smart-home": "halo", "living-room": "halden", bedroom: "luma", "kitchen-dining": "kiri", "home-decor": "mira",
  lighting: "ellis", furniture: "orla", storage: "wren", outdoor: "olive",
};

/** Lifestyle and material photos for page sections (Unsplash, free licence; sources in docs/photo-credits.md). */
export const SCENES = {
  room: "photo-1632119580908-ae947d4c7691", philosophy: "photo-1784652587200-5d812015800f",
  living: "photo-1738168246881-40f35f8aba0a", bedroom: "photo-1642204525589-978a8117a6e5", dining: "photo-1606380588787-8df71f764c00",
  green: "photo-1567225557594-88d73e55f2cb", shelf: "photo-1592178036823-ccb0e0e67562", about: "photo-1772797583328-f83bc3f94f80",
  auth: "photo-1646107543597-e95b90ba4081", oak: "photo-1644931551533-02906718127f", linen: "photo-1634665810235-011d663754e7",
  stoneware: "photo-1572725350945-a2d24faa89b0", rattan: "photo-1777332546255-818d0cc8aff9",
} as const;
export type SceneKey = keyof typeof SCENES;
export const sceneImg = (k: SceneKey) => `https://images.unsplash.com/${SCENES[k]}?auto=format&fit=crop&w=2000&q=80`;
