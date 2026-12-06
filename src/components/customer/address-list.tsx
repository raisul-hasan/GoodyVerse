"use client";
import { useRef, useState } from "react";
import { Button } from "../ui/button";
import { Dialog } from "../ui/dialog";
import { AddressEditor } from "./address-editor";
import { requestAddresses } from "@/server/addresses/client";
import type { SavedAddress } from "@/server/addresses/schemas";
export function AddressList({
  initial,
  divisions,
}: {
  initial: SavedAddress[];
  divisions: string[];
}) {
  const [rows, setRows] = useState(initial),
    [editing, setEditing] = useState<SavedAddress | null | undefined>(
      undefined,
    ),
    [archive, setArchive] = useState<SavedAddress | null>(null),
    [pending, setPending] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const trigger = useRef<HTMLElement | null>(null);
  async function change(row: SavedAddress, operation: "default" | "archive") {
    setPending(true);
    setError("");
    setMessage("");
    try {
      setRows(
        (
          await requestAddresses("change", {
            id: row.id,
            version: row.version,
            operation,
          })
        ).addresses,
      );
      setArchive(null);
      setEditing(undefined);
      setMessage(
        operation === "archive"
          ? "Address archived. Past orders keep their original address."
          : "Default delivery address updated.",
      );
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "Please try again.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <section className="form-stack">
      <header>
        <h2>Saved addresses</h2>
        <p>
          Keep up to 20 active delivery addresses. Editing an address never
          changes past orders.
        </p>
      </header>
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
      <div>
        <Button
          disabled={pending || rows.length >= 20}
          onClick={() => {
            setEditing(null);
            setError("");
            setMessage("");
          }}
        >
          Add address
        </Button>
      </div>
      {editing !== undefined && (
        <AddressEditor
          key={editing?.id ?? "new"}
          address={editing}
          divisions={divisions}
          onSaved={(next) => {
            setRows(next);
            setEditing(undefined);
            setMessage("Address saved.");
          }}
          onCancel={() => setEditing(undefined)}
        />
      )}
      {rows.length ? (
        <div className="editor-grid">
          {rows.map((row) => (
            <article className="account-section form-stack" key={row.id}>
              <h3>
                {row.label}
                {row.isDefault ? " · Default" : ""}
              </h3>
              <p>
                {row.recipientName}
                <br />
                {row.phone}
              </p>
              <p>
                {row.addressLine}
                <br />
                {row.area}, {row.district}, {row.division}
                {row.postalCode && <> · {row.postalCode}</>}
              </p>
              {!row.available && (
                <p>
                  This area is no longer available for checkout. Edit this
                  address to choose a published delivery area.
                </p>
              )}
              <div className="button-row">
                <Button
                  variant="outline"
                  disabled={pending}
                  onClick={() => {
                    setEditing(row);
                    setError("");
                  }}
                >
                  Edit {row.label}
                </Button>
                {!row.isDefault && row.available && (
                  <Button
                    variant="outline"
                    disabled={pending}
                    onClick={() => void change(row, "default")}
                  >
                    Make {row.label} default
                  </Button>
                )}
                <Button
                  variant="ghost"
                  disabled={pending}
                  onClick={(event) => {
                    trigger.current = event.currentTarget;
                    setArchive(row);
                  }}
                >
                  Archive {row.label}
                </Button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="panel">
          <h3>No saved addresses</h3>
          <p>Add an address to use it at checkout.</p>
        </div>
      )}
      <Dialog
        open={!!archive}
        onOpenChange={(value) => {
          if (!value && !pending) setArchive(null);
        }}
        title="Archive this address?"
        returnFocusRef={trigger}
      >
        <p>
          This removes the address from your active choices. Past order
          addresses stay unchanged.
        </p>
        {error && <p role="alert">{error}</p>}
        <Button
          variant="destructive"
          loading={pending}
          onClick={() => {
            if (archive) void change(archive, "archive");
          }}
        >
          Confirm archive
        </Button>
      </Dialog>
    </section>
  );
}
