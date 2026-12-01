"use client";
import { useRef, useState } from "react";
import {
  publishProductAction,
  archiveProductAction,
} from "@/server/admin/actions";
import { Button } from "../ui/button";
import { Dialog } from "../ui/dialog";

export function PublicationControls({
  id,
  version,
  dirty,
  status,
  onChanged,
  onBusyChange,
}: {
  id: string;
  version: number;
  dirty: boolean;
  status: string;
  onChanged: () => void | Promise<void>;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [operation, setOperation] = useState<"publish" | "archive" | null>(
    null,
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  async function confirm() {
    if (!operation) return;
    setPending(true);
    onBusyChange?.(true);
    setError("");
    try {
      const result =
        operation === "publish"
          ? await publishProductAction({ id, version })
          : await archiveProductAction({ id, version });
      if (!result.ok) throw new Error(result.error);
      setOperation(null);
      await onChanged();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "The publication change could not complete.",
      );
    } finally {
      setPending(false);
      onBusyChange?.(false);
    }
  }
  return (
    <div className="form-stack">
      <div className="button-row">
        <Button
          disabled={dirty || pending || version === 0}
          onClick={(event) => {
            trigger.current = event.currentTarget;
            setError("");
            setOperation("publish");
          }}
        >
          {status === "published" ? "Publish saved changes" : "Publish product"}
        </Button>
        <Button
          variant="outline"
          disabled={dirty || pending || status === "archived"}
          onClick={(event) => {
            trigger.current = event.currentTarget;
            setError("");
            setOperation("archive");
          }}
        >
          Archive product
        </Button>
      </div>
      {dirty && (
        <p className="form-hint">
          Save the draft before previewing or publishing.
        </p>
      )}
      <Dialog
        open={operation !== null}
        onOpenChange={(open) => {
          if (!open && !pending) setOperation(null);
        }}
        title={
          operation === "archive"
            ? "Archive this product?"
            : "Publish this saved draft?"
        }
        returnFocusRef={trigger}
      >
        <div className="form-stack">
          <p>
            {operation === "archive"
              ? "This hides the product from the shop and keeps its content and stock history."
              : "The saved title, prices, selected images and categories will become public. Check the draft preview first."}
          </p>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <Button
            variant={operation === "archive" ? "destructive" : "primary"}
            loading={pending}
            onClick={confirm}
          >
            {operation === "archive" ? "Confirm archive" : "Confirm publish"}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
