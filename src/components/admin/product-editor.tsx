"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createProductAction,
  getProductAction,
  saveProductAction,
} from "@/server/admin/actions";
import type { getProductDraft } from "@/server/catalog/admin";
import type {
  ProductSaveInput,
  TaxonomySnapshot,
} from "@/server/catalog/schemas";
import type { MediaItem } from "@/server/media/service";
import { formatMoney } from "@/lib/money";
import type { ContentBlock } from "@/lib/content-blocks";
import { Button } from "../ui/button";
import { Input, Select, Textarea, Checkbox } from "../ui/form-controls";
import { FormField } from "../ui/form-field";
import { AdminEditorSections } from "./admin-editor-sections";
import { AdminStatus } from "./admin-status";
import { Dialog } from "../ui/dialog";
import { ContentEditor } from "./content-editor";
import { VariantEditor } from "./variant-editor";
import { InventoryForm } from "./inventory-form";
import { MediaPicker } from "./media-picker";
import { PublicationControls } from "./publication-controls";
import { TaxonomyEditor, type TaxonomyChoice } from "./taxonomy-editor";

type ProductState = Awaited<ReturnType<typeof getProductDraft>>;
type EditorInput = Omit<ProductSaveInput, "description"> & {
  description: ContentBlock[];
};
type TaxonomyOptions = {
  authors: readonly TaxonomyChoice[];
  categories: readonly TaxonomyChoice[];
  tags: readonly TaxonomyChoice[];
};
function inputFromState(state: ProductState): EditorInput {
  const { schema, media, variants, images, ...fields } = state.draft;
  void schema;
  void media;
  const amount = (value: number) =>
    formatMoney(value).slice(3).replaceAll(",", "");
  return {
    ...fields,
    version: state.version,
    variants: variants.map(
      ({ pricePoisha, compareAtPricePoisha, ...variant }) => ({
        ...variant,
        price: amount(pricePoisha),
        compareAtPrice:
          compareAtPricePoisha === null ? null : amount(compareAtPricePoisha),
      }),
    ),
    images: images.map(({ mediaAssetId, variantId, isPrimary }) => ({
      mediaAssetId,
      variantId,
      isPrimary,
    })),
  };
}
export function NewProductForm() {
  const [type, setType] = useState<"book" | "stationery">("book");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  async function create() {
    setPending(true);
    setError("");
    try {
      const result = await createProductAction({ type });
      if (!result.ok) throw new Error(result.error);
      router.push("/admin/products/" + result.data.id);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "The draft could not be started.",
      );
      setPending(false);
    }
  }
  return (
    <div className="editor-card form-stack">
      <FormField id="new-product-type" label="Product type">
        <Select
          id="new-product-type"
          value={type}
          disabled={pending}
          onChange={(event) =>
            setType(event.target.value === "stationery" ? "stationery" : "book")
          }
        >
          <option value="book">Book</option>
          <option value="stationery">Stationery</option>
        </Select>
      </FormField>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <Button loading={pending} onClick={create}>
        Start draft
      </Button>
      <p className="form-hint">
        The new product starts private, with no stock. Save, preview and publish
        when its details are ready.
      </p>
    </div>
  );
}
export function ProductEditor({
  initial,
  taxonomy,
  media: initialMedia,
}: {
  initial: ProductState;
  taxonomy: TaxonomyOptions;
  media: readonly MediaItem[];
}) {
  const prefix = useId();
  const router = useRouter();
  const [draft, setDraft] = useState(() => inputFromState(initial));
  const [status, setStatus] = useState<string>(initial.status);
  const [publishedSlug, setPublishedSlug] = useState(initial.publishedSlug);
  const [stocks, setStocks] = useState(initial.stock);
  const [options, setOptions] = useState(taxonomy);
  const [media, setMedia] = useState([...initialMedia]);
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [inlineKind, setInlineKind] = useState<TaxonomySnapshot["kind"] | null>(
    null,
  );
  const [leavePath, setLeavePath] = useState<string | null>(null);
  const [selectedSection, setSelectedSection] = useState("details");
  const leaveTrigger = useRef<HTMLElement>(null);
  const taxonomyTrigger = useRef<HTMLButtonElement>(null);
  function update(patch: Partial<EditorInput>) {
    setDraft((current) => ({ ...current, ...patch }));
    setDirty(true);
    setMessage("");
  }
  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const interceptLink = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const anchor =
        event.target instanceof Element
          ? event.target.closest("a[href]")
          : null;
      if (
        !(anchor instanceof HTMLAnchorElement) ||
        anchor.target === "_blank" ||
        anchor.hasAttribute("download")
      )
        return;
      const url = new URL(anchor.href);
      if (
        url.origin !== location.origin ||
        (url.pathname === location.pathname && url.search === location.search)
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      leaveTrigger.current = anchor;
      setLeavePath(url.pathname + url.search + url.hash);
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", interceptLink, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", interceptLink, true);
    };
  }, [dirty]);
  function apply(state: ProductState) {
    setDraft(inputFromState(state));
    setStatus(state.status);
    setPublishedSlug(state.publishedSlug);
    setStocks(state.stock);
    setDirty(false);
  }
  async function reload(stockOnly = false) {
    const result = await getProductAction(draft.id);
    if (!result.ok) throw new Error(result.error);
    if (stockOnly) setStocks(result.data.stock);
    else apply(result.data);
    router.refresh();
  }
  async function save() {
    setPending(true);
    setError("");
    setMessage("");
    try {
      const result = await saveProductAction(draft);
      if (!result.ok) throw new Error(result.error);
      apply(result.data);
      setMessage(
        result.refreshPending
          ? "Draft saved. Reload this page to refresh the view."
          : "Draft saved. The public version is unchanged.",
      );
      router.refresh();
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
  const selectedCategories = options.categories.filter(
    (category) =>
      category.type === draft.type && category.status !== "archived",
  );
  const textFields = [
    "language",
    "isbn",
    "dimensions",
    "binding",
    "paper",
    "coverFinish",
    "genreNote",
    "publisherBrand",
  ] as const;
  const labels = {
    language: "Language",
    isbn: "ISBN",
    dimensions: "Dimensions",
    binding: "Binding",
    paper: "Paper",
    coverFinish: "Cover finish",
    genreNote: "Genre note",
    publisherBrand: "Publisher / brand",
  };
  function chooseImages(ids: string[]) {
    const oldPrimary = draft.images.find(
      (image) => image.variantId === null && image.isPrimary,
    )?.mediaAssetId;
    const primary =
      oldPrimary && ids.includes(oldPrimary) ? oldPrimary : ids[0];
    update({
      images: [
        ...ids.map((mediaAssetId) => ({
          mediaAssetId,
          variantId: null,
          isPrimary: mediaAssetId === primary,
        })),
        ...draft.images.filter((image) => image.variantId !== null),
      ],
    });
  }
  const details = (
    <div className="form-stack">
      <div className="editor-grid">
        <FormField id={prefix + "-type"} label="Product type">
          <Select
            id={prefix + "-type"}
            value={draft.type}
            onChange={(event) =>
              update({
                type:
                  event.target.value === "stationery" ? "stationery" : "book",
                categoryIds: [],
              })
            }
          >
            <option value="book">Book</option>
            <option value="stationery">Stationery</option>
          </Select>
        </FormField>
        <FormField id={prefix + "-title"} label="Title">
          <Input
            id={prefix + "-title"}
            value={draft.title}
            maxLength={250}
            onChange={(event) => update({ title: event.target.value })}
          />
        </FormField>
        <FormField id={prefix + "-slug"} label="URL slug">
          <Input
            id={prefix + "-slug"}
            value={draft.slug ?? ""}
            maxLength={150}
            onChange={(event) => update({ slug: event.target.value || null })}
          />
          <Button
            variant="ghost"
            onClick={() => {
              const slug = draft.title
                .normalize("NFKD")
                .replace(/[\u0300-\u036f]/g, "")
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, "")
                .slice(0, 150)
                .replace(/-+$/, "");
              if (slug) update({ slug });
              else
                setError(
                  "Enter a URL slug using lowercase Latin letters, numbers and hyphens.",
                );
            }}
          >
            Suggest URL slug
          </Button>
        </FormField>
        <FormField id={prefix + "-author"} label="Author">
          <Select
            id={prefix + "-author"}
            value={draft.authorId ?? ""}
            onChange={(event) =>
              update({ authorId: event.target.value || null })
            }
          >
            <option value="">Choose an author</option>
            {options.authors
              .filter((author) => author.status !== "archived")
              .map((author) => (
                <option key={author.id} value={author.id}>
                  {author.name} · {author.status}
                </option>
              ))}
          </Select>
        </FormField>
      </div>
      <FormField id={prefix + "-summary"} label="Short summary">
        <Textarea
          id={prefix + "-summary"}
          rows={3}
          maxLength={1000}
          value={draft.summary}
          onChange={(event) => update({ summary: event.target.value })}
        />
      </FormField>
      <ContentEditor
        value={draft.description}
        onChange={(description) => update({ description })}
        media={media}
        initialImageSearch={draft.title}
        onMediaUploaded={(item) => setMedia((current) => [item, ...current])}
        onBusyChange={setPending}
      />
      <fieldset className="editor-card form-stack">
        <legend>Categories</legend>
        {selectedCategories.length === 0 && (
          <p className="form-hint">Add a category for this product type.</p>
        )}
        {selectedCategories.map((category) => (
          <Checkbox
            key={category.id}
            label={category.name + " · " + category.status}
            checked={draft.categoryIds.includes(category.id)}
            onChange={(event) =>
              update({
                categoryIds: event.target.checked
                  ? [...draft.categoryIds, category.id]
                  : draft.categoryIds.filter((id) => id !== category.id),
              })
            }
          />
        ))}
      </fieldset>
      <fieldset className="editor-card form-stack">
        <legend>Tags</legend>
        {options.tags
          .filter((tag) => tag.status !== "archived")
          .map((tag) => (
            <Checkbox
              key={tag.id}
              label={tag.name + " · " + tag.status}
              checked={draft.tagIds.includes(tag.id)}
              onChange={(event) =>
                update({
                  tagIds: event.target.checked
                    ? [...draft.tagIds, tag.id]
                    : draft.tagIds.filter((id) => id !== tag.id),
                })
              }
            />
          ))}
      </fieldset>
      <div className="button-row">
        {(["author", "category", "tag"] as const).map((kind) => (
          <Button
            key={kind}
            variant="outline"
            onClick={(event) => {
              taxonomyTrigger.current = event.currentTarget;
              setInlineKind(kind);
            }}
          >
            Add {kind}
          </Button>
        ))}
      </div>
      <div className="editor-grid">
        {textFields.map((field) => (
          <FormField key={field} id={prefix + field} label={labels[field]}>
            <Input
              id={prefix + field}
              maxLength={
                field === "isbn"
                  ? 30
                  : field === "publisherBrand"
                    ? 200
                    : field === "genreNote"
                      ? 250
                      : 100
              }
              value={draft[field] ?? ""}
              onChange={(event) =>
                update({ [field]: event.target.value || null })
              }
            />
          </FormField>
        ))}
        <FormField id={prefix + "-pages"} label="Page count (optional)">
          <Input
            id={prefix + "-pages"}
            type="number"
            min={1}
            step={1}
            value={draft.pages ?? ""}
            onChange={(event) =>
              update({
                pages: event.target.value ? Number(event.target.value) : null,
              })
            }
          />
        </FormField>
      </div>
      <Checkbox
        label="Feature this product"
        checked={draft.isFeatured}
        onChange={(event) => update({ isFeatured: event.target.checked })}
      />
    </div>
  );
  const images = (
    <div className="form-stack">
      <MediaPicker
        key={draft.title}
        initialSearch={draft.title}
        media={media}
        selected={draft.images
          .filter((image) => image.variantId === null)
          .map((image) => image.mediaAssetId)}
        onUploaded={(item) => setMedia((current) => [item, ...current])}
        onBusyChange={setPending}
        onChange={chooseImages}
      />
      {draft.images.map((image, index) => (
        <fieldset
          key={image.mediaAssetId + ":" + index}
          className="editor-card form-stack"
        >
          <legend>Selected image {index + 1}</legend>
          <p>
            {media.find((item) => item.id === image.mediaAssetId)?.alt ??
              "Saved image"}
          </p>
          <FormField id={prefix + "-image-" + index} label="Gallery">
            <Select
              id={prefix + "-image-" + index}
              value={image.variantId ?? ""}
              onChange={(event) =>
                update({
                  images: draft.images.map((item, position) =>
                    position === index
                      ? {
                          ...item,
                          variantId: event.target.value || null,
                          isPrimary: false,
                        }
                      : item,
                  ),
                })
              }
            >
              <option value="">Product gallery</option>
              {draft.variants
                .filter((variant) => variant.id)
                .map((variant) => (
                  <option key={variant.id} value={variant.id}>
                    {variant.sku}
                  </option>
                ))}
            </Select>
          </FormField>
          <Checkbox
            label="Primary image for this gallery"
            checked={image.isPrimary}
            onChange={(event) =>
              update({
                images: draft.images.map((item, position) => ({
                  ...item,
                  isPrimary:
                    position === index
                      ? event.target.checked
                      : item.variantId === image.variantId &&
                          event.target.checked
                        ? false
                        : item.isPrimary,
                })),
              })
            }
          />
          <div className="button-row">
            <Button
              variant="ghost"
              disabled={index === 0}
              onClick={() => {
                const next = [...draft.images];
                [next[index - 1], next[index]] = [next[index], next[index - 1]];
                update({ images: next });
              }}
            >
              Move image up
            </Button>
            <Button
              variant="ghost"
              disabled={index === draft.images.length - 1}
              onClick={() => {
                const next = [...draft.images];
                [next[index + 1], next[index]] = [next[index], next[index + 1]];
                update({ images: next });
              }}
            >
              Move image down
            </Button>
            <Button
              variant="ghost"
              onClick={() =>
                update({
                  images: draft.images.filter(
                    (_, position) => position !== index,
                  ),
                })
              }
            >
              Remove image from draft
            </Button>
          </div>
        </fieldset>
      ))}
    </div>
  );
  return (
    <div className="form-stack admin-editor-top">
      <Link href="/admin/products" prefetch={false} className="admin-back-link">
        Back to products
      </Link>
      <header className="editor-heading">
        <div>
          <p className="eyebrow">Product editor</p>
          <h1>{draft.title || "New product draft"}</h1>
          <p className="form-hint admin-editor-state">
            Status: <AdminStatus status={status} /> ·{" "}
            {dirty ? "Unsaved changes" : "Saved"}
          </p>
        </div>
      </header>
      <div className="admin-editor-actions" aria-label="Product draft actions">
        <Button loading={pending} onClick={save}>
          Save draft
        </Button>
        <Button
          variant="outline"
          disabled={dirty || pending || draft.version === 0}
          onClick={() =>
            router.push("/admin/products/" + draft.id + "/preview")
          }
        >
          Preview saved draft
        </Button>
        <Button
          variant="outline"
          onClick={() => setSelectedSection("publication")}
        >
          Review &amp; publish
        </Button>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {message && <p role="status">{message}</p>}
      <fieldset disabled={pending} className="form-stack">
        <legend className="sr-only">Product draft fields</legend>
        <AdminEditorSections
          label="Product editor sections"
          selectedId={selectedSection}
          onSelectedIdChange={setSelectedSection}
          items={[
            { id: "details", label: "Details", content: details },
            { id: "images", label: "Images", content: images },
            {
              id: "variants",
              label: "Variants",
              content: (
                <VariantEditor
                  value={draft.variants}
                  onChange={(variants) => update({ variants })}
                  type={draft.type}
                  stocks={stocks}
                />
              ),
            },
            {
              id: "inventory",
              label: "Inventory",
              content: (
                <InventoryForm
                  variants={draft.variants.flatMap((variant) =>
                    variant.id
                      ? [
                          {
                            id: variant.id,
                            sku: variant.sku,
                            stock:
                              stocks.find((stock) => stock.id === variant.id)
                                ?.stock ?? 0,
                          },
                        ]
                      : [],
                  )}
                  onPosted={() => reload(true)}
                />
              ),
            },
            {
              id: "publication",
              label: "Publication",
              content: (
                <div className="form-stack">
                  <FormField
                    id={prefix + "-seo-title"}
                    label="Search title (optional)"
                  >
                    <Input
                      id={prefix + "-seo-title"}
                      value={draft.seoTitle ?? ""}
                      maxLength={150}
                      onChange={(event) =>
                        update({ seoTitle: event.target.value || null })
                      }
                    />
                  </FormField>
                  <FormField
                    id={prefix + "-seo-description"}
                    label="Search description (optional)"
                  >
                    <Textarea
                      id={prefix + "-seo-description"}
                      value={draft.seoDescription ?? ""}
                      maxLength={300}
                      rows={3}
                      onChange={(event) =>
                        update({ seoDescription: event.target.value || null })
                      }
                    />
                  </FormField>
                  <p>
                    Publish the author, categories and tags before publishing
                    this product. A primary image and an active variant are
                    required.
                  </p>
                  <PublicationControls
                    id={draft.id}
                    version={draft.version}
                    dirty={dirty}
                    status={status}
                    onChanged={() => reload()}
                    onBusyChange={setPending}
                  />
                  {publishedSlug && status === "published" && (
                    <Link
                      prefetch={false}
                      href={"/product/" + publishedSlug}
                      target="_blank"
                      rel="noreferrer"
                    >
                      View live product
                    </Link>
                  )}
                </div>
              ),
            },
          ]}
        />
      </fieldset>
      <Dialog
        open={inlineKind !== null}
        onOpenChange={(open) => {
          if (!open) setInlineKind(null);
        }}
        title={"Add " + (inlineKind ?? "catalog item")}
        returnFocusRef={taxonomyTrigger}
      >
        {inlineKind && (
          <TaxonomyEditor
            key={inlineKind}
            kind={inlineKind}
            categories={options.categories}
            media={media}
            onSaved={(choice) => {
              setOptions((current) => {
                const key =
                  inlineKind === "author"
                    ? "authors"
                    : inlineKind === "category"
                      ? "categories"
                      : "tags";
                return {
                  ...current,
                  [key]: [
                    ...current[key].filter((item) => item.id !== choice.id),
                    choice,
                  ],
                };
              });
            }}
          />
        )}
      </Dialog>
      <Dialog
        open={leavePath !== null}
        onOpenChange={(open) => {
          if (!open) setLeavePath(null);
        }}
        title="Leave unsaved changes?"
        returnFocusRef={leaveTrigger}
      >
        <div className="form-stack">
          <p>
            Your latest edits have not been saved. Stay here to save the draft
            first.
          </p>
          <Button
            variant="destructive"
            onClick={() => {
              const path = leavePath;
              setLeavePath(null);
              setDirty(false);
              if (path) router.push(path);
            }}
          >
            Leave without saving
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
