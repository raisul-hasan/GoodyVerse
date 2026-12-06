"use client";
import { useId, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "../ui/button";
import { Input, Select } from "../ui/form-controls";
import { FormField } from "../ui/form-field";
import { Dialog } from "../ui/dialog";
import { formatMoney, parseTakaToPoisha } from "@/lib/money";
import { takaInput } from "@/server/commerce/client";
import type { ZoneDraft } from "@/server/delivery/schemas";
import type { getDeliveryEditor } from "@/server/delivery/admin";
import {
  saveDeliveryAction,
  publishDeliveryAction,
} from "@/app/admin/delivery/actions";
type State = Awaited<ReturnType<typeof getDeliveryEditor>>;
const subscribe = () => () => {};
export function DeliveryEditor({ initial }: { initial: State }) {
  const router = useRouter();
  const prefix = useId(),
    trigger = useRef<HTMLButtonElement>(null),
    hydrated = useSyncExternalStore(
      subscribe,
      () => true,
      () => false,
    );
  const [state, setState] = useState(initial),
    [draft, setDraft] = useState<ZoneDraft>(initial.data),
    [fee, setFee] = useState(takaInput(initial.data.feePoisha));
  const [pending, setPending] = useState(false),
    [dirty, setDirty] = useState(false),
    [message, setMessage] = useState(""),
    [error, setError] = useState("");
  const [operation, setOperation] = useState<"publish" | "archive" | null>(
    null,
  );
  const busy = pending || !hydrated;
  function update(patch: Partial<ZoneDraft>) {
    setDraft((value) => ({ ...value, ...patch }));
    setDirty(true);
    setMessage("");
  }
  function apply(data: State) {
    setState(data);
    setDraft(data.data);
    setFee(takaInput(data.data.feePoisha));
    setDirty(false);
  }
  async function save() {
    setPending(true);
    setError("");
    setMessage("");
    try {
      const result = await saveDeliveryAction({
        ...(state.id ? { id: state.id } : {}),
        version: state.version,
        data: {
          ...draft,
          feePoisha: fee === "" ? null : parseTakaToPoisha(fee),
        },
      });
      if (!result.ok) throw new Error(result.error);
      apply(result.data);
      setMessage(
        "Delivery zone draft saved. Public delivery rules are unchanged.",
      );
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "The delivery draft could not be saved.",
      );
    } finally {
      setPending(false);
    }
  }
  async function publish() {
    if (!state.id || !operation) return;
    setPending(true);
    setError("");
    setMessage("");
    try {
      const result = await publishDeliveryAction({
        id: state.id,
        version: state.version,
        operation,
      });
      if (!result.ok) throw new Error(result.error);
      apply(result.data);
      setMessage(
        operation === "publish"
          ? "Delivery zone published."
          : "Delivery zone archived. Existing orders keep their original delivery details.",
      );
      setOperation(null);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "The delivery zone could not be changed.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <section className="form-stack">
      <header>
        <p className="eyebrow">Commerce</p>
        <h1>Delivery zones</h1>
        <p>
          Choose actual delivery areas, fees, days and COD availability. Draft
          changes stay private.
        </p>
      </header>
      <div className="button-row">
        <Button
          disabled={busy}
          onClick={() => {
            if (initial.id) {
              router.push("/admin/delivery");
              return;
            }
            apply({
              id: null,
              version: 0,
              status: "draft",
              published: null,
              zones: state.zones,
              data: {
                name: "",
                feePoisha: null,
                minDays: null,
                maxDays: null,
                codAvailable: null,
                areas: [],
              },
            });
            setMessage("");
            setError("");
            setOperation(null);
          }}
        >
          New delivery zone
        </Button>
        <Link href="/admin/commerce" prefetch={false}>
          Checkout policy
        </Link>
      </div>
      <section className="panel form-stack" aria-label="Saved delivery zones">
        <h2>Saved zones</h2>
        {state.zones.length ? (
          <ul>
            {state.zones.map((zone) => (
              <li key={zone.id}>
                <Link href={"/admin/delivery?edit=" + zone.id} prefetch={false}>
                  {zone.name}
                </Link>{" "}
                · {zone.status}
              </li>
            ))}
          </ul>
        ) : (
          <p>No delivery zones have been saved.</p>
        )}
      </section>
      <header>
        <h2>{state.id ? "Edit delivery zone" : "New delivery zone"}</h2>
        <p>
          Status: {state.status} · Saved version: {state.version}
        </p>
      </header>
      {message && <p role="status">{message}</p>}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <fieldset disabled={busy} className="form-stack">
        <legend>Delivery draft fields</legend>
        <div className="editor-grid">
          <FormField id={prefix + "-name"} label="Zone name">
            <Input
              id={prefix + "-name"}
              maxLength={120}
              value={draft.name}
              onChange={(event) => update({ name: event.target.value })}
            />
          </FormField>
          <FormField id={prefix + "-fee"} label="Delivery fee (Tk)">
            <Input
              id={prefix + "-fee"}
              inputMode="decimal"
              value={fee}
              onChange={(event) => {
                setFee(event.target.value);
                setDirty(true);
                setMessage("");
              }}
            />
          </FormField>
          <FormField id={prefix + "-min"} label="Minimum delivery days">
            <Input
              id={prefix + "-min"}
              type="number"
              min="0"
              max="365"
              step="1"
              value={draft.minDays ?? ""}
              onChange={(event) =>
                update({
                  minDays:
                    event.target.value === ""
                      ? null
                      : Number(event.target.value),
                })
              }
            />
          </FormField>
          <FormField id={prefix + "-max"} label="Maximum delivery days">
            <Input
              id={prefix + "-max"}
              type="number"
              min="0"
              max="365"
              step="1"
              value={draft.maxDays ?? ""}
              onChange={(event) =>
                update({
                  maxDays:
                    event.target.value === ""
                      ? null
                      : Number(event.target.value),
                })
              }
            />
          </FormField>
          <FormField id={prefix + "-cod"} label="Cash on delivery available">
            <Select
              id={prefix + "-cod"}
              value={
                draft.codAvailable === null
                  ? ""
                  : draft.codAvailable
                    ? "yes"
                    : "no"
              }
              onChange={(event) =>
                update({
                  codAvailable:
                    event.target.value === ""
                      ? null
                      : event.target.value === "yes",
                })
              }
            >
              <option value="">Choose availability</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </Select>
          </FormField>
        </div>
        <fieldset className="form-stack">
          <legend>Areas in this zone</legend>
          <p>
            Enter division, district and area names. One area can belong to only
            one published zone.
          </p>
          {draft.areas.map((area, index) => (
            <fieldset className="editor-card form-stack" key={index}>
              <legend>Delivery area {index + 1}</legend>
              <div className="editor-grid">
                {(["division", "district", "area"] as const).map((field) => (
                  <FormField
                    key={field}
                    id={prefix + index + field}
                    label={
                      field === "division"
                        ? "Division"
                        : field === "district"
                          ? "District"
                          : "Area"
                    }
                  >
                    <Input
                      id={prefix + index + field}
                      maxLength={100}
                      value={area[field]}
                      onChange={(event) =>
                        update({
                          areas: draft.areas.map((old, position) =>
                            position === index
                              ? { ...old, [field]: event.target.value }
                              : old,
                          ),
                        })
                      }
                    />
                  </FormField>
                ))}
              </div>
              <Button
                variant="outline"
                onClick={() =>
                  update({
                    areas: draft.areas.filter(
                      (_, position) => position !== index,
                    ),
                  })
                }
              >
                Remove area {index + 1} from draft
              </Button>
            </fieldset>
          ))}
          <Button
            variant="outline"
            disabled={draft.areas.length >= 100}
            onClick={() =>
              update({
                areas: [
                  ...draft.areas,
                  { division: "", district: "", area: "" },
                ],
              })
            }
          >
            Add delivery area
          </Button>
        </fieldset>
      </fieldset>
      <details className="panel">
        <summary>Preview the saved delivery draft</summary>
        <dl className="product-specifications">
          <div>
            <dt>Zone</dt>
            <dd>{state.data.name || "Not set"}</dd>
          </div>
          <div>
            <dt>Fee</dt>
            <dd>
              {state.data.feePoisha === null
                ? "Not set"
                : formatMoney(state.data.feePoisha)}
            </dd>
          </div>
          <div>
            <dt>Delivery days</dt>
            <dd>
              {state.data.minDays ?? "Not set"}–
              {state.data.maxDays ?? "Not set"}
            </dd>
          </div>
          <div>
            <dt>COD</dt>
            <dd>
              {state.data.codAvailable === null
                ? "Not set"
                : state.data.codAvailable
                  ? "Available"
                  : "Unavailable"}
            </dd>
          </div>
        </dl>
        <ul>
          {state.data.areas.map((area, index) => (
            <li key={index}>
              {area.division} / {area.district} / {area.area}
            </li>
          ))}
        </ul>
        <p>Unsaved changes do not appear here.</p>
      </details>
      <div className="button-row">
        <Button loading={busy} disabled={!dirty} onClick={save}>
          Save delivery draft
        </Button>
        <Button
          disabled={busy || dirty || !state.id}
          onClick={(event) => {
            trigger.current = event.currentTarget;
            setOperation("publish");
          }}
        >
          Publish delivery zone
        </Button>
        <Button
          variant="outline"
          disabled={busy || !state.id || state.status === "archived"}
          onClick={(event) => {
            trigger.current = event.currentTarget;
            setOperation("archive");
          }}
        >
          Archive delivery zone
        </Button>
      </div>
      <Dialog
        open={operation !== null}
        onOpenChange={(open) => {
          if (!open && !pending) setOperation(null);
        }}
        title={
          operation === "archive"
            ? "Archive this delivery zone?"
            : "Publish this saved delivery zone?"
        }
        returnFocusRef={trigger}
      >
        <p>
          {operation === "archive"
            ? "This zone will stop accepting new deliveries. Existing order snapshots and all saved history remain."
            : "The saved fee, expected days, COD availability and areas will become available at checkout."}
        </p>
        <Button loading={pending} onClick={publish}>
          {operation === "archive" ? "Confirm archive" : "Confirm publish"}
        </Button>
      </Dialog>
    </section>
  );
}
