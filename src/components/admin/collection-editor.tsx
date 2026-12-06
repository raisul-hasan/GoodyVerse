"use client";
import Link from "next/link";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import {
  saveCollectionAction,
  publishCollectionAction,
  searchCollectionProductsAction,
} from "@/server/admin/actions";
import type { getCollectionDraft } from "@/server/catalog/collections";
import type { CollectionSaveInput } from "@/server/catalog/schemas";
import type { ContentBlock } from "@/lib/content-blocks";
import type { MediaItem } from "@/server/media/service";
import { Button } from "../ui/button";
import { Input, Checkbox } from "../ui/form-controls";
import { FormField } from "../ui/form-field";
import { Dialog } from "../ui/dialog";
import { ContentEditor } from "./content-editor";
import { MediaPicker } from "./media-picker";

type CollectionState = Awaited<ReturnType<typeof getCollectionDraft>>;
type CollectionInput = Omit<CollectionSaveInput, "description"> & {
  description: ContentBlock[];
};
type ProductChoice = { id: string; title: string; status: string };
function inputFromState(state: CollectionState): CollectionInput {
  const { schema, media, ...fields } = state.draft;
  void schema;
  void media;
  return { ...fields, version: state.version };
}
const subscribeHydration = () => () => {};
const clientHydrated = () => true;
const serverHydrated = () => false;
export function NewCollectionForm() {
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    clientHydrated,
    serverHydrated,
  );
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  async function create() {
    setPending(true);
    setError("");
    try {
      const result = await saveCollectionAction({
        name,
        slug: null,
        version: 0,
        description: [],
        imageMediaId: null,
        productIds: [],
        isFeatured: false,
        sortOrder: 0,
      });
      if (!result.ok) throw new Error(result.error);
      router.push("/admin/collections/" + result.data.id);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "The collection could not be started.",
      );
      setPending(false);
    }
  }
  return (
    <div className="editor-card form-stack">
      <FormField id="new-collection-name" label="New collection name">
        <Input
          id="new-collection-name"
          value={name}
          maxLength={250}
          disabled={pending || !hydrated}
          onChange={(event) => setName(event.target.value)}
        />
      </FormField>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <Button
        loading={pending}
        disabled={!hydrated || !name.trim()}
        onClick={create}
      >
        Start collection draft
      </Button>
    </div>
  );
}
export function CollectionEditor({
  initial,
  media: initialMedia,
}: {
  initial: CollectionState;
  media: readonly MediaItem[];
}) {
  const prefix = useId();
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    clientHydrated,
    serverHydrated,
  );
  const router = useRouter();
  const [draft, setDraft] = useState(() => inputFromState(initial));
  const [status, setStatus] = useState<string>(initial.status);
  const [products, setProducts] = useState<ProductChoice[]>(initial.products);
  const [matches, setMatches] = useState<ProductChoice[]>([]);
  const [search, setSearch] = useState("");
  const [media, setMedia] = useState([...initialMedia]);
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState(false);
  const busy = pending || !hydrated;
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [operation, setOperation] = useState<"publish" | "archive" | null>(
    null,
  );
  const [leavePath, setLeavePath] = useState<string | null>(null);
  const trigger = useRef<HTMLElement>(null);
  function update(patch: Partial<CollectionInput>) {
    setDraft((current) => ({ ...current, ...patch }));
    setDirty(true);
    setMessage("");
  }
  useEffect(() => {
    if (!dirty) return;
    const unload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const click = (event: MouseEvent) => {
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
      trigger.current = anchor;
      setLeavePath(url.pathname + url.search + url.hash);
    };
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("click", click, true);
    };
  }, [dirty]);
  function apply(state: CollectionState) {
    setDraft(inputFromState(state));
    setStatus(state.status);
    setProducts(state.products);
    setDirty(false);
  }
  async function save() {
    setPending(true);
    setError("");
    setMessage("");
    try {
      const result = await saveCollectionAction(draft);
      if (!result.ok) throw new Error(result.error);
      apply(result.data);
      setMessage("Collection draft saved.");
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "This draft could not be saved.",
      );
    } finally {
      setPending(false);
    }
  }
  async function publish() {
    if (!operation) return;
    setPending(true);
    setError("");
    try {
      const result = await publishCollectionAction({
        id: draft.id,
        version: draft.version,
        operation,
      });
      if (!result.ok) throw new Error(result.error);
      apply(result.data);
      setOperation(null);
      setMessage(
        operation === "publish"
          ? "Collection published."
          : "Collection archived.",
      );
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "The publication could not complete.",
      );
    } finally {
      setPending(false);
    }
  }
  async function find() {
    setPending(true);
    setError("");
    try {
      const result = await searchCollectionProductsAction(search);
      if (!result.ok) throw new Error(result.error);
      setMatches(result.data);
      setMessage(
        result.data.length
          ? "Select products from the search results."
          : "No matching products.",
      );
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Products could not be searched.",
      );
    } finally {
      setPending(false);
    }
  }
  function move(index: number, offset: number) {
    const ids = [...draft.productIds];
    [ids[index], ids[index + offset]] = [ids[index + offset], ids[index]];
    update({ productIds: ids });
  }
  return (
    <section className="form-stack">
      <header>
        <p className="eyebrow">Collection editor</p>
        <h1>{draft.name}</h1>
        <p>
          Status: {status} · Saved version: {draft.version}
        </p>
      </header>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {message && <p role="status">{message}</p>}
      <fieldset className="form-stack" disabled={busy}>
        <legend className="sr-only">Collection details</legend>
        <FormField id={prefix + "-name"} label="Collection name">
          <Input
            id={prefix + "-name"}
            value={draft.name}
            maxLength={250}
            onChange={(event) => update({ name: event.target.value })}
          />
        </FormField>
        <FormField id={prefix + "-slug"} label="Collection URL slug">
          <Input
            id={prefix + "-slug"}
            value={draft.slug ?? ""}
            maxLength={150}
            onChange={(event) => update({ slug: event.target.value })}
          />
        </FormField>
        <ContentEditor
          value={draft.description}
          onChange={(description) => update({ description })}
          label="Collection story"
          media={media}
          initialImageSearch={draft.name}
          onMediaUploaded={(item) => setMedia((current) => [item, ...current])}
          onBusyChange={setPending}
        />
        <Checkbox
          label="Featured collection"
          checked={draft.isFeatured}
          onChange={(event) => update({ isFeatured: event.target.checked })}
        />
        <FormField id={prefix + "-order"} label="Collection sort order">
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
        <h2>Cover image</h2>
        <MediaPicker
          key={initial.id}
          initialSearch={initial.draft.name}
          media={media}
          single
          selected={draft.imageMediaId ? [draft.imageMediaId] : []}
          onBusyChange={setPending}
          onChange={(ids) => update({ imageMediaId: ids[0] ?? null })}
          onUploaded={(item) => setMedia((current) => [item, ...current])}
        />
        <h2>Products in this collection</h2>
        <p className="form-hint">
          Draft products may be selected, but publish them before publishing the
          collection. An empty collection is allowed.
        </p>
        <ol className="form-stack">
          {draft.productIds.map((id, index) => (
            <li className="editor-card" key={id}>
              <p>
                {products.find((product) => product.id === id)?.title ||
                  "Untitled draft"}
              </p>
              <div className="button-row">
                <Button
                  variant="outline"
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                >
                  Move product {index + 1} up
                </Button>
                <Button
                  variant="outline"
                  disabled={index === draft.productIds.length - 1}
                  onClick={() => move(index, 1)}
                >
                  Move product {index + 1} down
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    update({
                      productIds: draft.productIds.filter(
                        (value) => value !== id,
                      ),
                    })
                  }
                >
                  Remove product {index + 1}
                </Button>
              </div>
            </li>
          ))}
        </ol>
        <FormField
          id={prefix + "-search"}
          label="Find a collection product by title or SKU"
        >
          <Input
            id={prefix + "-search"}
            type="search"
            maxLength={200}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </FormField>
        <Button variant="outline" onClick={find}>
          Search collection products
        </Button>
        <p className="form-hint">
          Up to 100 matches per search. Narrow the title or SKU to find an older
          product.
        </p>
        <ul className="form-stack">
          {matches.map((product) => (
            <li className="editor-card" key={product.id}>
              <Checkbox
                label={
                  (product.title || "Untitled draft") +
                  " (" +
                  product.status +
                  ")"
                }
                checked={draft.productIds.includes(product.id)}
                disabled={
                  !draft.productIds.includes(product.id) &&
                  draft.productIds.length >= 200
                }
                onChange={(event) => {
                  setProducts((current) =>
                    current.some((old) => old.id === product.id)
                      ? current
                      : [...current, product],
                  );
                  update({
                    productIds: event.target.checked
                      ? [...draft.productIds, product.id]
                      : draft.productIds.filter((id) => id !== product.id),
                  });
                }}
              />
            </li>
          ))}
        </ul>
      </fieldset>
      <div className="button-row">
        <Button loading={busy} disabled={!dirty} onClick={save}>
          Save collection draft
        </Button>
        {!dirty && (
          <Link
            className="button button-outline"
            prefetch={false}
            href={"/admin/collections/" + initial.id + "?preview=1"}
          >
            Preview saved collection
          </Link>
        )}
        <Button
          disabled={busy || dirty}
          onClick={(event) => {
            trigger.current = event.currentTarget;
            setError("");
            setOperation("publish");
          }}
        >
          Publish collection
        </Button>
        <Button
          variant="outline"
          disabled={busy || dirty || status === "archived"}
          onClick={(event) => {
            trigger.current = event.currentTarget;
            setError("");
            setOperation("archive");
          }}
        >
          Archive collection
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
          if (!open && !busy) setOperation(null);
        }}
        title={
          operation === "archive"
            ? "Archive this collection?"
            : "Publish this saved collection?"
        }
        returnFocusRef={trigger}
      >
        <div className="form-stack">
          <p>
            {operation === "archive"
              ? "This hides the collection and keeps its history. Products remain separately published."
              : "The saved story, cover and ordered products will become public."}
          </p>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <Button loading={busy} onClick={publish}>
            {operation === "archive" ? "Confirm archive" : "Confirm publish"}
          </Button>
        </div>
      </Dialog>
      <Dialog
        open={leavePath !== null}
        onOpenChange={(open) => {
          if (!open) setLeavePath(null);
        }}
        title="Leave unsaved collection changes?"
        returnFocusRef={trigger}
      >
        <div className="form-stack">
          <p>Your unsaved changes will be lost.</p>
          <Button onClick={() => setLeavePath(null)}>Stay and edit</Button>
          <Button
            variant="outline"
            onClick={() => {
              if (leavePath) {
                setDirty(false);
                router.push(leavePath);
                setLeavePath(null);
              }
            }}
          >
            Leave without saving
          </Button>
        </div>
      </Dialog>
    </section>
  );
}
