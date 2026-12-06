"use client";
import { useId, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Button } from "../ui/button";
import { Input, Select, Checkbox } from "../ui/form-controls";
import { FormField } from "../ui/form-field";
import { Dialog } from "../ui/dialog";
import { formatMoney, parseTakaToPoisha } from "@/lib/money";
import { parsePercentToBps, type PolicyDraft } from "@/server/commerce/schemas";
import { takaInput, percentInput } from "@/server/commerce/client";
import {
  saveCommerceAction,
  publishCommerceAction,
} from "@/app/admin/commerce/actions";
import type { getCommerceEditor } from "@/server/commerce/settings";
import type { commerceReadiness } from "@/server/commerce/readiness";
type State = {
  editor: Awaited<ReturnType<typeof getCommerceEditor>>;
  readiness: Awaited<ReturnType<typeof commerceReadiness>>;
};
const subscribe = () => () => {};
export function CommerceSettingsEditor({ initial }: { initial: State }) {
  const prefix = useId(),
    trigger = useRef<HTMLButtonElement>(null);
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const [state, setState] = useState(initial),
    [draft, setDraft] = useState<PolicyDraft>(initial.editor.data);
  const [vat, setVat] = useState(percentInput(draft.vatRateBps)),
    [threshold, setThreshold] = useState(
      takaInput(draft.codHighValueThresholdPoisha),
    );
  const [pending, setPending] = useState(false),
    [dirty, setDirty] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const [operation, setOperation] = useState<"publish" | "unpublish" | null>(
    null,
  );
  const busy = pending || !hydrated;
  function update(patch: Partial<PolicyDraft>) {
    setDraft((value) => ({ ...value, ...patch }));
    setDirty(true);
    setMessage("");
  }
  function apply(next: State) {
    setState(next);
    setDraft(next.editor.data);
    setVat(percentInput(next.editor.data.vatRateBps));
    setThreshold(takaInput(next.editor.data.codHighValueThresholdPoisha));
    setDirty(false);
  }
  async function save() {
    setPending(true);
    setError("");
    setMessage("");
    try {
      const data = {
        ...draft,
        vatRateBps: vat === "" ? null : parsePercentToBps(vat),
        codHighValueThresholdPoisha:
          threshold === "" ? null : parseTakaToPoisha(threshold),
      };
      const result = await saveCommerceAction({
        version: state.editor.version,
        data,
      });
      if (!result.ok) throw new Error(result.error);
      apply(result.data);
      setMessage("Checkout policy draft saved. Public rules are unchanged.");
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "The draft could not be saved.",
      );
    } finally {
      setPending(false);
    }
  }
  async function publish() {
    if (!operation) return;
    setPending(true);
    setError("");
    setMessage("");
    try {
      const result = await publishCommerceAction({
        version: state.editor.version,
        operation,
      });
      if (!result.ok) throw new Error(result.error);
      apply(result.data);
      setMessage(
        operation === "publish"
          ? "Checkout policy published."
          : "Checkout policy unpublished. New orders are unavailable until it is published again.",
      );
      setOperation(null);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "The policy could not be changed.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <section className="form-stack">
      <header>
        <p className="eyebrow">Commerce</p>
        <h1>Checkout policy</h1>
        <p>
          Save a draft, review it and deliberately publish the rules used at
          checkout.
        </p>
        <p>
          Saved version: {state.editor.version} · Published revision:{" "}
          {state.editor.publishedRevision ?? "None"}
        </p>
      </header>
      <section className="panel form-stack" aria-label="Checkout readiness">
        <h2>Before orders can open</h2>
        <ul>
          <li>
            Published checkout rules:{" "}
            {state.readiness.hasPolicy ? "Ready" : "Not ready"}
          </li>
          <li>
            Published terms and returns pages:{" "}
            {state.readiness.legalCurrent ? "Ready" : "Needs review"}
          </li>
          <li>
            Published COD delivery area:{" "}
            {state.readiness.hasCodDelivery ? "Ready" : "Not ready"}
          </li>
        </ul>
        <p>
          {state.readiness.ready
            ? "These prerequisites are complete. New order availability also depends on the local checkout switch."
            : "Publish the missing settings before accepting orders."}
        </p>
        <div className="button-row">
          <Link href="/admin/delivery" prefetch={false}>
            Delivery areas
          </Link>
          <Link href="/admin/content/pages" prefetch={false}>
            Policy pages
          </Link>
        </div>
      </section>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {message && <p role="status">{message}</p>}
      <fieldset disabled={busy} className="form-stack">
        <legend>Checkout policy draft</legend>
        <div className="editor-grid">
          <FormField
            id={prefix + "-number"}
            label="First order number"
            hint={
              state.editor.numberLocked
                ? "Locked because orders already exist."
                : "Enter the number after GV-. Failed attempts may leave gaps; references are never reused."
            }
          >
            <Input
              id={prefix + "-number"}
              type="number"
              min="1"
              step="1"
              value={draft.firstOrderNumber ?? ""}
              disabled={state.editor.numberLocked}
              onChange={(event) =>
                update({
                  firstOrderNumber:
                    event.target.value === ""
                      ? null
                      : Number(event.target.value),
                })
              }
            />
          </FormField>
          <FormField id={prefix + "-vat-mode"} label="Product VAT treatment">
            <Select
              id={prefix + "-vat-mode"}
              value={draft.vatMode ?? ""}
              onChange={(event) =>
                update({
                  vatMode:
                    event.target.value === ""
                      ? null
                      : event.target.value === "inclusive"
                        ? "inclusive"
                        : event.target.value === "exclusive"
                          ? "exclusive"
                          : "none",
                })
              }
            >
              <option value="">Choose a treatment</option>
              <option value="none">VAT is not added</option>
              <option value="inclusive">Prices include VAT</option>
              <option value="exclusive">VAT is added at checkout</option>
            </Select>
          </FormField>
          <FormField
            id={prefix + "-rate"}
            label="VAT rate (%)"
            hint="Enter the confirmed rate. Enter 0 when VAT is not added."
          >
            <Input
              id={prefix + "-rate"}
              inputMode="decimal"
              value={vat}
              onChange={(event) => {
                setVat(event.target.value);
                setDirty(true);
                setMessage("");
              }}
            />
          </FormField>
          <FormField
            id={prefix + "-delivery-vat"}
            label="Delivery VAT treatment"
          >
            <Select
              id={prefix + "-delivery-vat"}
              value={draft.deliveryVatMode ?? ""}
              onChange={(event) =>
                update({
                  deliveryVatMode:
                    event.target.value === ""
                      ? null
                      : event.target.value === "inclusive"
                        ? "inclusive"
                        : event.target.value === "exclusive"
                          ? "exclusive"
                          : "none",
                })
              }
            >
              <option value="">Choose a treatment</option>
              <option value="none">No VAT on delivery</option>
              <option value="inclusive">Delivery fee includes VAT</option>
              <option value="exclusive">VAT is added to delivery</option>
            </Select>
          </FormField>
          <FormField
            id={prefix + "-cap"}
            label="Maximum open COD orders per phone"
          >
            <Input
              id={prefix + "-cap"}
              type="number"
              min="1"
              max="100"
              step="1"
              value={draft.codOpenOrderLimit ?? ""}
              onChange={(event) =>
                update({
                  codOpenOrderLimit:
                    event.target.value === ""
                      ? null
                      : Number(event.target.value),
                })
              }
            />
          </FormField>
          <FormField id={prefix + "-high-rule"} label="High-value COD rule">
            <Select
              id={prefix + "-high-rule"}
              value={draft.codHighValueRule ?? ""}
              onChange={(event) =>
                update({
                  codHighValueRule:
                    event.target.value === ""
                      ? null
                      : event.target.value === "call"
                        ? "call"
                        : event.target.value === "decline"
                          ? "decline"
                          : "none",
                })
              }
            >
              <option value="">Choose a rule</option>
              <option value="none">No separate high-value rule</option>
              <option value="call">
                Require a confirmation call above the threshold
              </option>
              <option value="decline">
                Do not accept COD above the threshold
              </option>
            </Select>
          </FormField>
          <FormField
            id={prefix + "-threshold"}
            label="High-value COD threshold (Tk)"
            hint="Leave empty only when no separate high-value rule is selected."
          >
            <Input
              id={prefix + "-threshold"}
              inputMode="decimal"
              value={threshold}
              onChange={(event) => {
                setThreshold(event.target.value);
                setDirty(true);
                setMessage("");
              }}
            />
          </FormField>
          <FormField id={prefix + "-terms"} label="Published terms page">
            <Select
              id={prefix + "-terms"}
              value={draft.termsPageId ?? ""}
              onChange={(event) =>
                update({ termsPageId: event.target.value || null })
              }
            >
              <option value="">Choose a published page</option>
              {state.editor.legalPages.map((page) => (
                <option value={page.id} key={page.id}>
                  {page.title} (/{page.slug})
                </option>
              ))}
            </Select>
          </FormField>
          <FormField id={prefix + "-returns"} label="Published returns page">
            <Select
              id={prefix + "-returns"}
              value={draft.returnsPageId ?? ""}
              onChange={(event) =>
                update({ returnsPageId: event.target.value || null })
              }
            >
              <option value="">Choose a published page</option>
              {state.editor.legalPages.map((page) => (
                <option value={page.id} key={page.id}>
                  {page.title} (/{page.slug})
                </option>
              ))}
            </Select>
          </FormField>
        </div>
        <Checkbox
          label="A person will confirm first-time COD orders by phone before confirmation"
          checked={draft.manualConfirmationReady === true}
          onChange={(event) =>
            update({ manualConfirmationReady: event.target.checked })
          }
        />
      </fieldset>
      <details className="panel">
        <summary>Preview the saved draft</summary>
        <dl className="product-specifications">
          <div>
            <dt>Starting reference</dt>
            <dd>
              {state.editor.data.firstOrderNumber === null
                ? "Not set"
                : "GV-" + state.editor.data.firstOrderNumber}
            </dd>
          </div>
          <div>
            <dt>Product VAT</dt>
            <dd>
              {state.editor.data.vatMode ?? "Not set"} ·{" "}
              {state.editor.data.vatRateBps === null
                ? "Rate not set"
                : percentInput(state.editor.data.vatRateBps) + "%"}
            </dd>
          </div>
          <div>
            <dt>Delivery VAT</dt>
            <dd>{state.editor.data.deliveryVatMode ?? "Not set"}</dd>
          </div>
          <div>
            <dt>Open COD limit per phone</dt>
            <dd>{state.editor.data.codOpenOrderLimit ?? "Not set"}</dd>
          </div>
          <div>
            <dt>High-value rule</dt>
            <dd>
              {state.editor.data.codHighValueRule ?? "Not set"}
              {state.editor.data.codHighValueThresholdPoisha !== null
                ? " above " +
                  formatMoney(state.editor.data.codHighValueThresholdPoisha)
                : ""}
            </dd>
          </div>
          <div>
            <dt>Human confirmation</dt>
            <dd>
              {state.editor.data.manualConfirmationReady
                ? "Acknowledged"
                : "Not acknowledged"}
            </dd>
          </div>
        </dl>
        <p>
          Unsaved changes do not appear in this preview. The selected policy
          pages must remain published.
        </p>
      </details>
      <div className="button-row">
        <Button loading={busy} disabled={!dirty} onClick={save}>
          Save checkout draft
        </Button>
        <Button
          disabled={busy || dirty || !state.editor.id}
          onClick={(event) => {
            trigger.current = event.currentTarget;
            setOperation("publish");
          }}
        >
          Publish checkout policy
        </Button>
        <Button
          variant="outline"
          disabled={busy || !state.editor.published}
          onClick={(event) => {
            trigger.current = event.currentTarget;
            setOperation("unpublish");
          }}
        >
          Unpublish checkout policy
        </Button>
      </div>
      <Dialog
        open={operation !== null}
        onOpenChange={(open) => {
          if (!open && !pending) setOperation(null);
        }}
        title={
          operation === "unpublish"
            ? "Unpublish checkout policy?"
            : "Publish this saved checkout policy?"
        }
        returnFocusRef={trigger}
      >
        <p>
          {operation === "unpublish"
            ? "New orders will be unavailable. Existing order history and fulfilment stay available."
            : "The saved VAT, COD and policy choices will become authoritative for new checkout reviews."}
        </p>
        <Button loading={pending} onClick={publish}>
          {operation === "unpublish" ? "Confirm unpublish" : "Confirm publish"}
        </Button>
      </Dialog>
    </section>
  );
}
