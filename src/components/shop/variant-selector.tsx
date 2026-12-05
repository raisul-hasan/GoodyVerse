"use client";
import { useId, useState } from "react";
import { ProductGallery, type GalleryImage } from "./product-gallery";
import { Price } from "./price";
import { ShoppingControls } from "./shopping-controls";
import { EmptyState } from "../ui/feedback";
export type DisplayVariant = {
  id: string;
  sku: string;
  edition: string | null;
  format: string | null;
  color: string | null;
  size: string | null;
  stock: number;
  availability: "in_stock" | "out_of_stock" | "pre_order";
  isActive: boolean;
  lowStockThreshold: number | null;
  effectivePricePoisha: number;
  originalPricePoisha: number | null;
  discountPercent: number;
};
function variantLabel(variant: DisplayVariant) {
  return (
    [variant.edition, variant.format, variant.color, variant.size]
      .filter(Boolean)
      .join(" · ") || variant.sku
  );
}
export function VariantSelector({
  variants,
  images,
  preview = false,
  stationery = false,
  title,
  authorName,
  summary,
  productId,
  productSlug,
}: {
  variants: readonly DisplayVariant[];
  images: readonly GalleryImage[];
  preview?: boolean;
  stationery?: boolean;
  title?: string;
  authorName?: string;
  summary?: string;
  productId?: string;
  productSlug?: string;
}) {
  const prefix = useId();
  const [selectedId, setSelectedId] = useState(variants[0]?.id ?? "");
  const selected =
    variants.find((variant) => variant.id === selectedId) ?? variants[0];
  const specific = selected
    ? images.filter((image) => image.variantId === selected.id)
    : [];
  const general = images.filter((image) => image.variantId === null);
  const gallery = [...specific, ...general].filter(
    (image, index, values) =>
      values.findIndex((item) => item.mediaAssetId === image.mediaAssetId) ===
      index,
  );
  const available =
    selected?.isActive &&
    selected.availability === "in_stock" &&
    selected.stock > 0;
  return (
    <div className="product-overview">
      <ProductGallery
        key={selected?.id ?? "empty"}
        images={gallery}
        preview={preview}
        stationery={stationery}
      />
      {selected ? (
        <div className="product-information form-stack">
          {title && (
            <header className="form-stack">
              <p className="eyebrow">{stationery ? "Stationery" : "Books"}</p>
              <h1>{title}</h1>
              {authorName && <p className="muted">By {authorName}</p>}
              {summary && <p>{summary}</p>}
            </header>
          )}
          <fieldset className="variant-options">
            <legend>Choose an edition or option</legend>
            {variants.map((variant) => (
              <label className="variant-option" key={variant.id}>
                <input
                  type="radio"
                  name={prefix + "-variant"}
                  value={variant.id}
                  checked={selected.id === variant.id}
                  onChange={() => setSelectedId(variant.id)}
                />
                <span>
                  {variantLabel(variant) +
                    (!variant.isActive ? " (inactive draft)" : "")}
                </span>
              </label>
            ))}
          </fieldset>
          <h2>{variantLabel(selected)}</h2>
          <Price
            effectivePricePoisha={selected.effectivePricePoisha}
            originalPricePoisha={selected.originalPricePoisha}
            discountPercent={selected.discountPercent}
          />
          <p>SKU: {selected.sku}</p>
          <p role="status">
            {available
              ? "In stock"
              : selected.availability === "pre_order" && selected.isActive
                ? "Pre-order"
                : "Out of stock"}
          </p>
          {available &&
            selected.lowStockThreshold !== null &&
            selected.stock <= selected.lowStockThreshold && (
              <p>Only {selected.stock} remaining.</p>
            )}
          {preview && (
            <p>
              Stock: {selected.stock}
              {!selected.isActive &&
                " · Inactive in this draft; excluded from publication."}
            </p>
          )}
          {!preview && productId && productSlug && (
            <ShoppingControls
              productId={productId}
              title={title ?? "this item"}
              variantId={selected.id}
              available={available}
              href={"/product/" + productSlug}
              quantityInput
            />
          )}
          <p className="form-hint">Online ordering is not available yet.</p>
        </div>
      ) : (
        <EmptyState title="No variants saved">
          Add an active variant before publishing.
        </EmptyState>
      )}
    </div>
  );
}
