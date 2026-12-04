import Link from "next/link";
import type { ContentBlock } from "@/lib/content-blocks";
import { isSafeLink } from "@/lib/links";
import { ImageWithFallback } from "../ui/image-with-fallback";
type ContentImage = {
  id: string;
  alt: string;
  width: number;
  height: number;
  focalX: number;
  focalY: number;
};
export function ContentBlocks({
  blocks,
  images = [],
  preview = false,
}: {
  blocks: readonly ContentBlock[];
  images?: readonly ContentImage[];
  preview?: boolean;
}) {
  const byId = new Map(images.map((image) => [image.id, image]));
  return (
    <div className="content-prose">
      {blocks.map((block, index) => {
        if (block.type === "paragraph") return <p key={index}>{block.text}</p>;
        if (block.type === "heading")
          return block.level === 2 ? (
            <h2 key={index}>{block.text}</h2>
          ) : (
            <h3 key={index}>{block.text}</h3>
          );
        if (block.type === "list") {
          const items = block.items.map((item, position) => (
            <li key={position}>{item}</li>
          ));
          return block.ordered ? (
            <ol key={index}>{items}</ol>
          ) : (
            <ul key={index}>{items}</ul>
          );
        }
        if (block.type === "link")
          return isSafeLink(block.href) ? (
            <p key={index}>
              <Link prefetch={false} href={block.href}>
                {block.label}
              </Link>
            </p>
          ) : null;
        const image = byId.get(block.mediaAssetId);
        return image ? (
          <figure key={index}>
            <ImageWithFallback
              src={
                "/api/media/" +
                image.id +
                (preview ? "?preview=1&rendition=1200" : "?rendition=1200")
              }
              alt={image.alt}
              width={image.width}
              height={image.height}
              focalX={image.focalX}
              focalY={image.focalY}
            />
            {block.caption && <figcaption>{block.caption}</figcaption>}
          </figure>
        ) : (
          <p key={index} className="form-hint">
            This image is unavailable.
          </p>
        );
      })}
    </div>
  );
}
