import { GlowGallery, type GlowProduct } from "@/components/home/glow/GlowGallery";
import type { ModelKey } from "@/components/home/glow/scene";
import { CategoryGrid } from "@/components/home/CategoryGrid";
import { FeaturedProducts } from "@/components/home/FeaturedProducts";
import { ShopTheRoom } from "@/components/home/ShopTheRoom";
import { Editorial } from "@/components/home/Editorial";
import { NewArrivals } from "@/components/home/NewArrivals";
import { Inspiration } from "@/components/home/Inspiration";
import { Newsletter } from "@/components/home/Newsletter";
import { getAllProducts, newArrivals } from "@/server/catalog";

export default async function HomePage() {
  const all = await getAllProducts();
  // The eight glowing pieces in the gallery row, in order, each with its 3D model.
  const GALLERY: ModelKey[] = ["lumo", "halo", "ember", "orbit", "dune", "hum", "nova", "arc"];
  const glow = GALLERY.flatMap((id): GlowProduct[] => {
    const p = all.find((x) => x.id === id);
    return p ? [{ id: p.id, slug: p.slug, name: p.name, price: p.price, description: p.description, colors: p.colors, model: id }] : [];
  });
  return (
    <>
      {glow.length > 0 && <GlowGallery products={glow} />}
      <CategoryGrid />
      <FeaturedProducts />
      <ShopTheRoom />
      <Editorial />
      <NewArrivals items={await newArrivals()} />
      <Inspiration />
      <Newsletter />
    </>
  );
}
