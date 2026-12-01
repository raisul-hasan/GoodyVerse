"use client";
import { useId } from "react";
import { Button } from "../ui/button";
import { Checkbox, Input, Select } from "../ui/form-controls";
import { FormField } from "../ui/form-field";
import type { ProductSaveInput } from "@/server/catalog/schemas";

type VariantInput = ProductSaveInput["variants"][number];
export function VariantEditor({
  value,
  onChange,
  type,
  stocks,
}: {
  value: readonly VariantInput[];
  onChange: (value: VariantInput[]) => void;
  type: "book" | "stationery";
  stocks: readonly { id: string; stock: number }[];
}) {
  const prefix = useId();
  const update = (index: number, patch: Partial<VariantInput>) =>
    onChange(
      value.map((variant, position) =>
        position === index ? { ...variant, ...patch } : variant,
      ),
    );
  return (
    <div className="form-stack">
      <p className="form-hint">
        Each version has its own SKU and price. Record stock separately in
        Inventory.
      </p>
      {value.map((variant, index) => (
        <fieldset className="editor-card form-stack" key={variant.id ?? index}>
          <legend>Variant {index + 1}</legend>
          <div className="editor-grid">
            <FormField id={prefix + index + "-sku"} label="SKU">
              <Input
                id={prefix + index + "-sku"}
                maxLength={100}
                value={variant.sku}
                onChange={(event) => update(index, { sku: event.target.value })}
              />
            </FormField>
            {(type === "book"
              ? (["edition", "format"] as const)
              : (["color", "size"] as const)
            ).map((field) => (
              <FormField
                key={field}
                id={prefix + index + field}
                label={field[0].toUpperCase() + field.slice(1)}
              >
                <Input
                  id={prefix + index + field}
                  maxLength={100}
                  value={variant[field] ?? ""}
                  onChange={(event) =>
                    update(index, { [field]: event.target.value || null })
                  }
                />
              </FormField>
            ))}
            <FormField id={prefix + index + "-price"} label="Price (Tk)">
              <Input
                id={prefix + index + "-price"}
                inputMode="decimal"
                value={variant.price}
                onChange={(event) =>
                  update(index, { price: event.target.value })
                }
              />
            </FormField>
            <FormField
              id={prefix + index + "-compare"}
              label="Compare-at price (Tk, optional)"
            >
              <Input
                id={prefix + index + "-compare"}
                inputMode="decimal"
                value={variant.compareAtPrice ?? ""}
                onChange={(event) =>
                  update(index, { compareAtPrice: event.target.value || null })
                }
              />
            </FormField>
            <FormField
              id={prefix + index + "-availability"}
              label="Availability"
            >
              <Select
                id={prefix + index + "-availability"}
                value={variant.availability}
                onChange={(event) =>
                  update(index, {
                    availability:
                      event.target.value === "pre_order"
                        ? "pre_order"
                        : event.target.value === "in_stock"
                          ? "in_stock"
                          : "out_of_stock",
                  })
                }
              >
                <option value="out_of_stock">Out of stock</option>
                <option value="in_stock">In stock</option>
                <option value="pre_order">Pre-order</option>
              </Select>
            </FormField>
            <FormField
              id={prefix + index + "-weight"}
              label="Weight in grams (optional)"
            >
              <Input
                id={prefix + index + "-weight"}
                type="number"
                min={1}
                step={1}
                value={variant.weightGrams ?? ""}
                onChange={(event) =>
                  update(index, {
                    weightGrams: event.target.value
                      ? Number(event.target.value)
                      : null,
                  })
                }
              />
            </FormField>
            <FormField
              id={prefix + index + "-threshold"}
              label="Low-stock threshold (optional)"
            >
              <Input
                id={prefix + index + "-threshold"}
                type="number"
                min={0}
                step={1}
                value={variant.lowStockThreshold ?? ""}
                onChange={(event) =>
                  update(index, {
                    lowStockThreshold: event.target.value
                      ? Number(event.target.value)
                      : null,
                  })
                }
              />
            </FormField>
          </div>
          <Checkbox
            label="Active in this draft"
            checked={variant.isActive}
            onChange={(event) =>
              update(index, { isActive: event.target.checked })
            }
          />
          <p className="form-hint">
            {variant.id
              ? "Recorded stock: " +
                (stocks.find((stock) => stock.id === variant.id)?.stock ?? 0)
              : "Save this variant before recording stock."}
          </p>
          <Button
            variant="ghost"
            onClick={() =>
              onChange(value.filter((_, position) => position !== index))
            }
          >
            Remove variant {index + 1} from draft
          </Button>
        </fieldset>
      ))}
      <Button
        variant="outline"
        disabled={value.length >= 100}
        onClick={() =>
          onChange([
            ...value,
            {
              sku: "",
              edition: null,
              format: null,
              color: null,
              size: null,
              price: "",
              compareAtPrice: null,
              availability: "out_of_stock",
              weightGrams: null,
              lowStockThreshold: null,
              isActive: true,
            },
          ])
        }
      >
        Add variant
      </Button>
      <p className="form-hint">
        Removing a variant from the draft preserves its stock history. Publish
        to change the public selection.
      </p>
    </div>
  );
}
