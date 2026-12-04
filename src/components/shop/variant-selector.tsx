"use client";
import { useId, useState } from "react";
import { ProductGallery, type GalleryImage } from "./product-gallery";
import { Price } from "./price";
import { Select } from "../ui/form-controls";
import { FormField } from "../ui/form-field";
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
}: {
  variants: readonly DisplayVariant[];
  images: readonly GalleryImage[];
  preview?: boolean;
  stationery?: boolean;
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
    <div className="editor-grid">
      <ProductGallery
        key={selected?.id ?? "empty"}
        images={gallery}
        preview={preview}
        stationery={stationery}
      />
      {selected ? (
        <div className="form-stack">
          <FormField
            id={prefix + "-variant"}
            label="Choose an edition or option"
          >
            <Select
              id={prefix + "-variant"}
              value={selected.id}
              onChange={(event) => setSelectedId(event.target.value)}
            >
              {variants.map((variant) => (
                <option key={variant.id} value={variant.id}>
                  {variantLabel(variant) +
                    (!variant.isActive ? " (inactive draft)" : "")}
                </option>
              ))}
            </Select>
          </FormField>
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
