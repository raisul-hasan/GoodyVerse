"use client";
import Image from "next/image";
import { useState } from "react";
import { ImageWithFallback } from "../ui/image-with-fallback";
import { EmptyState } from "../ui/feedback";
export type GalleryImage = {
  mediaAssetId: string;
  variantId: string | null;
  isPrimary: boolean;
  alt: string;
  caption: string | null;
  width: number;
  height: number;
  focalX: number;
  focalY: number;
};
export function ProductGallery({
  images,
  preview = false,
  stationery = false,
}: {
  images: readonly GalleryImage[];
  preview?: boolean;
  stationery?: boolean;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected =
    images.find((image) => image.mediaAssetId === selectedId) ??
    images.find((image) => image.isPrimary) ??
    images[0];
  const source = (id: string, rendition: string) =>
    "/api/media/" +
    id +
    "?" +
    (preview ? "preview=1&" : "") +
    "rendition=" +
    rendition;
  if (!selected)
    return (
      <EmptyState title="No cover selected">
        Choose a primary product image before publishing.
      </EmptyState>
    );
  return (
    <div className="form-stack" role="region" aria-label="Product gallery">
      <figure>
        <ImageWithFallback
          src={source(selected.mediaAssetId, "1200")}
          alt={selected.alt}
          width={selected.width}
          height={selected.height}
          focalX={selected.focalX}
          focalY={selected.focalY}
          cover
          stationery={stationery}
        />
        {selected.caption && <figcaption>{selected.caption}</figcaption>}
      </figure>
      {images.length > 1 && (
        <div
          className="gallery-thumbnails"
          role="group"
          aria-label="Product images"
        >
          {images.map((image, index) => (
            <button
              className="gallery-thumbnail"
              style={{
                aspectRatio: stationery
                  ? "var(--stationery-ratio)"
                  : "var(--cover-ratio)",
              }}
              key={image.mediaAssetId}
              type="button"
              aria-label={"View image " + (index + 1)}
              aria-pressed={image.mediaAssetId === selected.mediaAssetId}
              onClick={() => setSelectedId(image.mediaAssetId)}
            >
              <Image
                src={source(image.mediaAssetId, "360")}
                alt=""
                width={image.width}
                height={image.height}
                unoptimized
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
