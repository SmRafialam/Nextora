import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllProducts } from "@/server/catalog";
import { Studio } from "@/components/studio/Studio";

export const metadata: Metadata = { title: "Studio", robots: { index: false } };

// Development tool for rendering product images; not available in production.
export default async function StudioPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const items = (await getAllProducts()).map((p) => ({ id: p.id, colors: p.colors.map((c) => c.hex) }));
  return <Studio items={items} />;
}
