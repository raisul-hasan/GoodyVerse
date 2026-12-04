"use client";
import Image from "next/image";
import { useState } from "react";
export function ImageWithFallback({
  src,
  alt,
  width,
  height,
  focalX = 50,
  focalY = 50,
  cover = false,
  stationery = false,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  focalX?: number;
  focalY?: number;
  cover?: boolean;
  stationery?: boolean;
}) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  return (
    <div
      className="image-frame"
      style={{
        aspectRatio: cover
          ? stationery
            ? "var(--stationery-ratio)"
            : "var(--cover-ratio)"
          : width + "/" + height,
      }}
    >
      {failedSource === src ? (
        <div
          className="image-missing"
          role="img"
          aria-label={alt + " — image unavailable"}
        >
          <span>Image unavailable</span>
        </div>
      ) : (
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          unoptimized
          onError={() => setFailedSource(src)}
          style={{
            objectFit: cover ? "cover" : "contain",
            objectPosition: focalX + "% " + focalY + "%",
          }}
        />
      )}
    </div>
  );
}
