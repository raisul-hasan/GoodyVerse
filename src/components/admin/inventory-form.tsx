"use client";
import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { adjustInventoryAction } from "@/server/admin/actions";
import { Button } from "../ui/button";
import { Input, Select, Textarea } from "../ui/form-controls";
import { FormField } from "../ui/form-field";
import { EmptyState } from "../ui/feedback";

export type InventoryChoice = {
  id: string;
  sku: string;
  stock: number;
  productTitle?: string;
};
export function InventoryForm({
  variants,
  onPosted,
}: {
  variants: readonly InventoryChoice[];
  onPosted?: () => void | Promise<void>;
}) {
  const prefix = useId();
  const router = useRouter();
  const [submissionKey, setSubmissionKey] = useState(() => crypto.randomUUID());
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setPending(true);
    setError("");
    setMessage("");
    try {
      const result = await adjustInventoryAction({
        variantId: String(values.get("variantId") ?? ""),
        submissionKey,
        delta: Number(values.get("delta")),
        reason: String(values.get("reason")),
        note: String(values.get("note") ?? ""),
      });
      if (!result.ok) throw new Error(result.error);
      setSubmissionKey(crypto.randomUUID());
      form.reset();
      setMessage(
        result.data.duplicate
          ? "This stock change was already recorded."
          : "Stock change recorded.",
      );
      try {
        if (onPosted) await onPosted();
        else router.refresh();
      } catch {
        setMessage(
          "Stock change recorded. Reload this page to see the latest quantity.",
        );
      }
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "The stock change could not complete. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }
  if (variants.length === 0)
    return (
      <EmptyState title="No saved variants">
        Save a product variant before recording stock.
      </EmptyState>
    );
  return (
    <form
      onSubmit={submit}
      className="editor-card form-stack"
      aria-busy={pending}
    >
      <h2>Record a stock change</h2>
      <p className="form-hint">
        Posting changes the stock quantity immediately, including for published
        products. Positive quantities add stock; negative quantities remove it.
      </p>
      <fieldset disabled={pending} className="form-stack">
        <legend className="sr-only">Stock movement</legend>
        <FormField id={prefix + "-variant"} label="Variant">
          <Select id={prefix + "-variant"} name="variantId" required>
            {variants.map((variant) => (
              <option key={variant.id} value={variant.id}>
                {variant.sku} — {variant.stock} in stock
                {variant.productTitle ? " — " + variant.productTitle : ""}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField id={prefix + "-delta"} label="Quantity change">
          <Input
            id={prefix + "-delta"}
            type="number"
            step={1}
            name="delta"
            required
          />
        </FormField>
        <FormField id={prefix + "-reason"} label="Reason">
          <Select id={prefix + "-reason"} name="reason">
            <option value="restock">Receipt / opening stock</option>
            <option value="adjustment">Correction</option>
            <option value="write_off">Write-off</option>
          </Select>
        </FormField>
        <FormField id={prefix + "-note"} label="Explanation">
          <Textarea
            id={prefix + "-note"}
            name="note"
            maxLength={1000}
            required
            rows={3}
          />
        </FormField>
      </fieldset>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {message && <p role="status">{message}</p>}
      <Button type="submit" loading={pending}>
        Post stock change
      </Button>
    </form>
  );
}
