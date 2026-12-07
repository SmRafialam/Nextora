import Image from "next/image";
import { sceneImg, type SceneKey } from "@/lib/catalog";

/** A full-bleed lifestyle photo for a section (fills its positioned parent). */
export function ScenePhoto({ k, alt, sizes = "(max-width: 760px) 100vw, 50vw", priority, position }: { k: SceneKey; alt: string; sizes?: string; priority?: boolean; position?: string }) {
  return <Image src={sceneImg(k)} alt={alt} fill sizes={sizes} priority={priority} style={{ objectFit: "cover", objectPosition: position ?? "50% 50%" }} />;
}
