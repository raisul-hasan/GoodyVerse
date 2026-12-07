"use client";
import Link from "next/link";
import { useId, useRef, useState, type ReactNode } from "react";
import { Tabs } from "../ui/tabs";
import { useRouter } from "next/navigation";
import {
  saveTaxonomyAction,
  publishTaxonomyAction,
} from "@/server/admin/actions";
import type { TaxonomySnapshot } from "@/server/catalog/schemas";
import type { MediaItem } from "@/server/media/service";
import { Button } from "../ui/button";
import { Input, Select } from "../ui/form-controls";
import { FormField } from "../ui/form-field";
import { Dialog } from "../ui/dialog";
import { ContentEditor } from "./content-editor";
import { MediaPicker } from "./media-picker";

type TaxonomyDraft = Omit<TaxonomySnapshot, "schema" | "id" | "media"> & {
  id?: string;
  version: number;
};
export function CatalogSections({
  items,
}: {
  items: readonly { id: string; label: string; content: ReactNode }[];
}) {
  return (
    <div className="admin-catalog-sections">
      <Tabs items={items} label="Catalog sections" />
    </div>
  );
}
export type TaxonomyChoice = {
  id: string;
  name: string;
  status: string;
  type?: "book" | "stationery";
};
export function TaxonomyEditor({
  kind,
  initial,
  version = 0,
  status = "draft",
  categories,
  media,
  onSaved,
}: {
  kind: TaxonomySnapshot["kind"];
  initial?: TaxonomySnapshot | null;
  version?: number;
  status?: string;
  categories: readonly TaxonomyChoice[];
  media: readonly MediaItem[];
  onSaved?: (choice: TaxonomyChoice) => void;
}) {
  const prefix = useId();
  const router = useRouter();
  const [draft, setDraft] = useState<TaxonomyDraft>(() =>
    initial
      ? {
          id: initial.id,
          version,
          kind: initial.kind,
          name: initial.name,
          slug: initial.slug,
          description: initial.description,
          type: initial.type,
          parentId: initial.parentId,
          imageMediaId: initial.imageMediaId,
          sortOrder: initial.sortOrder,
        }
      : {
          version: 0,
          kind,
          name: "",
          slug: null,
          description: [],
          type: kind === "category" ? "book" : null,
          parentId: null,
          imageMediaId: null,
          sortOrder: 0,
        },
  );
  const [savedStatus, setSavedStatus] = useState(status);
  const [dirty, setDirty] = useState(!initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [images, setImages] = useState([...media]);
  const [picking, setPicking] = useState(false);
  const [confirming, setConfirming] = useState<"publish" | "archive" | null>(
    null,
  );
  const trigger = useRef<HTMLButtonElement>(null);
  const imageTrigger = useRef<HTMLButtonElement>(null);
  function update(patch: Partial<TaxonomyDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
    setDirty(true);
    setMessage("");
  }
  async function save() {
    setPending(true);
    setError("");
    setMessage("");
    try {
      const result = await saveTaxonomyAction(draft);
      if (!result.ok) throw new Error(result.error);
      setDraft((current) => ({ ...current, ...result.data }));
      setDirty(false);
      const nextStatus = savedStatus === "archived" ? "draft" : savedStatus;
      setSavedStatus(nextStatus);
      setMessage("Draft saved.");
      onSaved?.({
        id: result.data.id,
        name: draft.name,
        status: nextStatus,
        ...(draft.type ? { type: draft.type } : {}),
      });
      router.refresh();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "The catalog item could not be saved.",
      );
    } finally {
      setPending(false);
    }
  }
  async function changePublication() {
    if (!draft.id || !confirming) return;
    setPending(true);
    setError("");
    try {
      const result = await publishTaxonomyAction({
        kind: draft.kind,
        id: draft.id,
        version: draft.version,
        operation: confirming,
      });
      if (!result.ok) throw new Error(result.error);
      const nextStatus = confirming === "publish" ? "published" : "archived";
      setDraft((current) => ({ ...current, version: result.data.version }));
      setSavedStatus(nextStatus);
      setConfirming(null);
      setMessage(
        confirming === "publish"
          ? "Catalog item published."
          : "Catalog item archived.",
      );
      onSaved?.({
        id: result.data.id,
        name: draft.name,
        status: nextStatus,
        ...(draft.type ? { type: draft.type } : {}),
      });
      router.refresh();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "The publication change could not complete.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <section className="editor-card form-stack" aria-label={"Edit " + kind}>
      <h2>
        {draft.id ? "Edit " : "Add "}
        {kind}
      </h2>
      <fieldset disabled={pending} className="form-stack">
        <legend className="sr-only">Catalog details</legend>
        <div className="editor-grid">
          <FormField id={prefix + "-name"} label="Name">
            <Input
              id={prefix + "-name"}
              maxLength={250}
              value={draft.name}
              onChange={(event) => update({ name: event.target.value })}
            />
          </FormField>
          <FormField
            id={prefix + "-slug"}
            label="URL slug"
            hint="Lowercase letters, numbers and single hyphens."
          >
            <Input
              id={prefix + "-slug"}
              maxLength={150}
              value={draft.slug ?? ""}
              onChange={(event) => update({ slug: event.target.value || null })}
            />
          </FormField>
          {kind === "category" && (
            <>
              <FormField id={prefix + "-type"} label="Product type">
                <Select
                  id={prefix + "-type"}
                  value={draft.type ?? "book"}
                  onChange={(event) =>
                    update({
                      type:
                        event.target.value === "stationery"
                          ? "stationery"
                          : "book",
                      parentId: null,
                    })
                  }
                >
                  <option value="book">Book</option>
                  <option value="stationery">Stationery</option>
                </Select>
              </FormField>
              <FormField id={prefix + "-parent"} label="Parent category">
                <Select
                  id={prefix + "-parent"}
                  value={draft.parentId ?? ""}
                  onChange={(event) =>
                    update({ parentId: event.target.value || null })
                  }
                >
                  <option value="">No parent</option>
                  {categories
                    .filter(
                      (category) =>
                        category.id !== draft.id &&
                        category.type === draft.type &&
                        category.status !== "archived",
                    )
                    .map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                </Select>
              </FormField>
              <FormField id={prefix + "-order"} label="Display order">
                <Input
                  id={prefix + "-order"}
                  type="number"
                  min={0}
                  step={1}
                  value={draft.sortOrder}
                  onChange={(event) =>
                    update({ sortOrder: Number(event.target.value) })
                  }
                />
              </FormField>
            </>
          )}
        </div>
        {kind !== "tag" && (
          <>
            <ContentEditor
              value={draft.description}
              onChange={(description) => update({ description })}
              label={kind === "author" ? "Biography" : "Description"}
              media={images}
              initialImageSearch={draft.name}
              onMediaUploaded={(item) =>
                setImages((current) => [item, ...current])
              }
              onBusyChange={setPending}
            />
            <p className="form-hint">
              {draft.imageMediaId
                ? "Selected image: " +
                  (images.find((image) => image.id === draft.imageMediaId)
                    ?.alt ?? "Saved image")
                : "No image selected."}
            </p>
            <div className="button-row">
              <Button
                ref={imageTrigger}
                variant="outline"
                onClick={() => setPicking(true)}
              >
                {kind === "author"
                  ? "Choose portrait"
                  : "Choose category image"}
              </Button>
              {draft.imageMediaId && (
                <Button
                  variant="ghost"
                  onClick={() => update({ imageMediaId: null })}
                >
                  Remove selected image
                </Button>
              )}
            </div>
          </>
        )}
      </fieldset>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {message && <p role="status">{message}</p>}
      <div className="button-row">
        <Button loading={pending} onClick={save}>
          Save {kind} draft
        </Button>
        {draft.id && !dirty && (
          <Link
            className="button"
            href={"/admin/content/preview/" + kind + "/" + draft.id}
            target="_blank"
            rel="noopener"
          >
            Preview saved {kind}
          </Link>
        )}
        <Button
          disabled={pending || dirty || !draft.id}
          variant="outline"
          onClick={(event) => {
            trigger.current = event.currentTarget;
            setError("");
            setConfirming("publish");
          }}
        >
          Publish {kind}
        </Button>
        <Button
          disabled={pending || dirty || !draft.id || savedStatus === "archived"}
          variant="ghost"
          onClick={(event) => {
            trigger.current = event.currentTarget;
            setError("");
            setConfirming("archive");
          }}
        >
          Archive {kind}
        </Button>
      </div>
      <p className="form-hint">
        Status: {savedStatus}
        {dirty ? " · Unsaved changes" : ""}. Saving keeps the current public
        version unchanged.
      </p>
      <Dialog
        open={picking}
        onOpenChange={(open) => {
          if (!pending) setPicking(open);
        }}
        title="Choose a catalog image"
        returnFocusRef={imageTrigger}
      >
        {picking && (
          <MediaPicker
            initialSearch={draft.name}
            media={images}
            selected={draft.imageMediaId ? [draft.imageMediaId] : []}
            single
            onUploaded={(item) => setImages((current) => [item, ...current])}
            onBusyChange={setPending}
            onChange={(ids) => {
              update({ imageMediaId: ids[0] ?? null });
              setPicking(false);
            }}
          />
        )}
      </Dialog>
      <Dialog
        open={confirming !== null}
        onOpenChange={(open) => {
          if (!open && !pending) setConfirming(null);
        }}
        title={
          confirming === "archive"
            ? "Archive catalog item?"
            : "Publish catalog item?"
        }
        returnFocusRef={trigger}
      >
        <div className="form-stack">
          <p>
            {confirming === "archive"
              ? "This hides the item from public catalog navigation while preserving its history."
              : "This makes the saved name, URL and description public."}
          </p>
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
          <Button
            loading={pending}
            variant={confirming === "archive" ? "destructive" : "primary"}
            onClick={changePublication}
          >
            {confirming === "archive" ? "Confirm archive" : "Confirm publish"}
          </Button>
        </div>
      </Dialog>
    </section>
  );
}
