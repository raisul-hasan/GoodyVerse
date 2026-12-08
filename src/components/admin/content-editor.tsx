"use client";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  useSyncExternalStore,
} from "react";
import type { ContentBlock } from "@/lib/content-blocks";
import { Button } from "../ui/button";
import { Input, Select, Textarea, Checkbox } from "../ui/form-controls";
import { FormField } from "../ui/form-field";
import { Dialog } from "../ui/dialog";
import { MediaPicker } from "./media-picker";
import type { MediaItem } from "@/server/media/service";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  saveCmsAction,
  publishCmsAction,
  searchCmsReferencesAction,
} from "@/server/admin/actions";
import type { getCmsDraft } from "@/server/cms/admin";
import type { CmsKind, CmsSaveInput } from "@/server/cms/schemas";
import { NavigationEditor } from "./navigation-editor";
import { SettingsEditor } from "./settings-editor";

export function ContentEditor({
  value,
  onChange,
  label = "Description",
  media,
  onMediaUploaded,
  onBusyChange,
  initialImageSearch = "",
}: {
  value: readonly ContentBlock[];
  onChange: (blocks: ContentBlock[]) => void;
  label?: string;
  media?: readonly MediaItem[];
  onMediaUploaded?: (item: MediaItem) => void;
  onBusyChange?: (busy: boolean) => void;
  initialImageSearch?: string;
}) {
  const prefix = useId();
  const [picking, setPicking] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState<MediaItem[]>([]);
  const trigger = useRef<HTMLButtonElement>(null);
  const available = [
    ...(media ?? []),
    ...uploaded.filter((item) => !media?.some((old) => old.id === item.id)),
  ];
  function replace(index: number, block: ContentBlock) {
    onChange(value.map((old, position) => (position === index ? block : old)));
  }
  function move(index: number, offset: number) {
    const next = [...value];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    onChange(next);
  }
  return (
    <fieldset className="form-stack">
      <legend>{label}</legend>
      {value.length === 0 && (
        <p className="form-hint">Add paragraphs, headings, lists or links.</p>
      )}
      {value.map((block, index) => (
        <fieldset key={index} className="editor-card form-stack">
          <legend>Block {index + 1}</legend>
          {block.type === "paragraph" || block.type === "heading" ? (
            <>
              {block.type === "heading" && (
                <FormField id={prefix + index + "-level"} label="Heading level">
                  <Select
                    id={prefix + index + "-level"}
                    value={block.level}
                    onChange={(event) =>
                      replace(index, {
                        ...block,
                        level: event.target.value === "2" ? 2 : 3,
                      })
                    }
                  >
                    <option value="2">Section heading</option>
                    <option value="3">Subheading</option>
                  </Select>
                </FormField>
              )}
              <FormField
                id={prefix + index + "-text"}
                label={
                  block.type === "heading" ? "Heading text" : "Paragraph text"
                }
              >
                <Textarea
                  id={prefix + index + "-text"}
                  rows={block.type === "heading" ? 2 : 4}
                  maxLength={block.type === "heading" ? 500 : 4000}
                  value={block.text}
                  onChange={(event) =>
                    replace(index, { ...block, text: event.target.value })
                  }
                />
              </FormField>
            </>
          ) : block.type === "list" ? (
            <>
              <FormField
                id={prefix + index + "-items"}
                label="List items"
                hint="One item per line."
              >
                <Textarea
                  id={prefix + index + "-items"}
                  rows={4}
                  value={block.items.join("\n")}
                  onChange={(event) =>
                    replace(index, {
                      ...block,
                      items: event.target.value.split(/\r?\n/),
                    })
                  }
                />
              </FormField>
              <Checkbox
                label="Number this list"
                checked={block.ordered}
                onChange={(event) =>
                  replace(index, { ...block, ordered: event.target.checked })
                }
              />
            </>
          ) : block.type === "link" ? (
            <>
              <FormField id={prefix + index + "-label"} label="Link label">
                <Input
                  id={prefix + index + "-label"}
                  maxLength={500}
                  value={block.label}
                  onChange={(event) =>
                    replace(index, { ...block, label: event.target.value })
                  }
                />
              </FormField>
              <FormField
                id={prefix + index + "-href"}
                label="Link destination"
                hint="Use a path inside this shop, beginning with /."
              >
                <Input
                  id={prefix + index + "-href"}
                  value={block.href}
                  onChange={(event) =>
                    replace(index, { ...block, href: event.target.value })
                  }
                />
              </FormField>
            </>
          ) : (
            <div className="form-stack">
              <p>
                {available.find((image) => image.id === block.mediaAssetId)
                  ?.alt ?? "Saved content image"}
              </p>
              <FormField
                id={prefix + index + "-caption"}
                label="Image block caption"
              >
                <Input
                  id={prefix + index + "-caption"}
                  maxLength={500}
                  value={block.caption ?? ""}
                  onChange={(event) =>
                    replace(index, { ...block, caption: event.target.value })
                  }
                />
              </FormField>
            </div>
          )}
          <div className="button-row">
            <Button
              variant="ghost"
              disabled={index === 0}
              onClick={() => move(index, -1)}
              aria-label={"Move block " + (index + 1) + " up"}
            >
              Move up
            </Button>
            <Button
              variant="ghost"
              disabled={index === value.length - 1}
              onClick={() => move(index, 1)}
              aria-label={"Move block " + (index + 1) + " down"}
            >
              Move down
            </Button>
            <Button
              variant="ghost"
              onClick={() =>
                onChange(value.filter((_, position) => position !== index))
              }
              aria-label={"Remove block " + (index + 1)}
            >
              Remove
            </Button>
          </div>
        </fieldset>
      ))}
      <div className="button-row">
        {media && (
          <Button
            ref={trigger}
            variant="outline"
            disabled={value.length >= 100}
            onClick={() => setPicking(true)}
          >
            Add image
          </Button>
        )}
        <Button
          variant="outline"
          disabled={value.length >= 100}
          onClick={() => onChange([...value, { type: "paragraph", text: "" }])}
        >
          Add paragraph
        </Button>
        <Button
          variant="outline"
          disabled={value.length >= 100}
          onClick={() =>
            onChange([...value, { type: "heading", level: 2, text: "" }])
          }
        >
          Add heading
        </Button>
        <Button
          variant="outline"
          disabled={value.length >= 100}
          onClick={() =>
            onChange([...value, { type: "list", ordered: false, items: [""] }])
          }
        >
          Add list
        </Button>
        <Button
          variant="outline"
          disabled={value.length >= 100}
          onClick={() =>
            onChange([...value, { type: "link", label: "", href: "/" }])
          }
        >
          Add link
        </Button>
      </div>
      {media && (
        <Dialog
          open={picking}
          title="Choose a content image"
          returnFocusRef={trigger}
          onOpenChange={(open) => {
            if (!uploading) setPicking(open);
          }}
        >
          {picking && (
            <MediaPicker
              initialSearch={initialImageSearch}
              media={available}
              single
              selected={[]}
              onBusyChange={(busy) => {
                setUploading(busy);
                onBusyChange?.(busy);
              }}
              onUploaded={(item) => {
                setUploaded((current) => [item, ...current]);
                onMediaUploaded?.(item);
              }}
              onChange={(ids) => {
                if (ids[0]) {
                  onChange([
                    ...value,
                    { type: "image", mediaAssetId: ids[0], caption: "" },
                  ]);
                  setPicking(false);
                }
              }}
            />
          )}
        </Dialog>
      )}
    </fieldset>
  );
}

type CmsState = Awaited<ReturnType<typeof getCmsDraft>>;
export type CmsReference = { id: string; label: string; status: string };
type ReferenceResource = "product" | "category" | "collection";
function CmsReferencePicker({
  resource,
  selected,
  initial,
  onChange,
  onBusyChange,
}: {
  resource: ReferenceResource;
  selected: readonly string[];
  initial: readonly CmsReference[];
  onChange: (ids: string[]) => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const prefix = useId();
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<CmsReference[]>([]);
  const [known, setKnown] = useState([...initial]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function search() {
    onBusyChange(true);
    setError("");
    setMessage("");
    try {
      const result = await searchCmsReferencesAction({
        resource,
        search: query,
      });
      if (!result.ok) throw new Error(result.error);
      setMatches(result.data);
      setKnown((current) => [
        ...current,
        ...result.data.filter(
          (item) => !current.some((old) => old.id === item.id),
        ),
      ]);
      setMessage(
        result.data.length
          ? "Choose from these search results."
          : "No matching items.",
      );
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Search could not complete.",
      );
    } finally {
      onBusyChange(false);
    }
  }
  function move(index: number, offset: number) {
    const ids = [...selected];
    [ids[index], ids[index + offset]] = [ids[index + offset], ids[index]];
    onChange(ids);
  }
  return (
    <fieldset className="form-stack">
      <legend>Selected {resource}s</legend>
      {selected.length === 0 && (
        <p className="form-hint">No {resource}s selected.</p>
      )}
      <ol className="form-stack">
        {selected.map((id, index) => (
          <li className="editor-card" key={id}>
            <p>
              {known.find((item) => item.id === id)?.label ||
                "Saved " + resource}
            </p>
            <div className="button-row">
              <Button
                variant="outline"
                disabled={index === 0}
                onClick={() => move(index, -1)}
              >
                Move {resource} {index + 1} up
              </Button>
              <Button
                variant="outline"
                disabled={index === selected.length - 1}
                onClick={() => move(index, 1)}
              >
                Move {resource} {index + 1} down
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  onChange(selected.filter((value) => value !== id))
                }
              >
                Remove {resource} {index + 1}
              </Button>
            </div>
          </li>
        ))}
      </ol>
      <FormField id={prefix + "-search"} label={"Find a " + resource}>
        <Input
          id={prefix + "-search"}
          type="search"
          value={query}
          maxLength={200}
          onChange={(event) => setQuery(event.target.value)}
        />
      </FormField>
      <Button variant="outline" onClick={search}>
        Search {resource}s
      </Button>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {message && <p role="status">{message}</p>}
      <p className="form-hint">
        Up to 100 matches. Narrow your search for older items. Select up to 50;
        publish them before publishing this section.
      </p>
      <ul className="form-stack">
        {matches.map((item) => (
          <li className="editor-card" key={item.id}>
            <Checkbox
              label={
                (item.label || "Untitled draft") + " (" + item.status + ")"
              }
              checked={selected.includes(item.id)}
              disabled={!selected.includes(item.id) && selected.length >= 50}
              onChange={(event) =>
                onChange(
                  event.target.checked
                    ? [...selected, item.id]
                    : selected.filter((id) => id !== item.id),
                )
              }
            />
          </li>
        ))}
      </ul>
    </fieldset>
  );
}
export function newCmsInput(kind: CmsKind): CmsSaveInput {
  switch (kind) {
    case "homepage":
      return {
        kind,
        version: 0,
        key: "",
        type: "hero",
        eyebrow: "",
        title: "",
        text: "",
        body: [],
        imageMediaId: null,
        ctaLabel: "",
        ctaHref: null,
        secondaryCtaLabel: "",
        secondaryCtaHref: null,
        productIds: [],
        categoryIds: [],
        collectionIds: [],
        sortOrder: 0,
      };
    case "page":
      return {
        kind,
        version: 0,
        title: "",
        slug: null,
        body: [],
        seoTitle: null,
        seoDescription: null,
      };
    case "navigation":
      return { kind, version: 0, key: "header", name: "", items: [] };
    case "settings":
      return {
        kind,
        version: 0,
        key: "store",
        businessName: "",
        tagline: "",
        address: "",
        phone: "",
        email: "",
        hours: "",
        socialLinks: [],
      };
    case "banner":
      return {
        kind,
        version: 0,
        placement: "announcement",
        title: "",
        text: "",
        imageMediaId: null,
        linkUrl: null,
      };
  }
}
function cmsInputFromState(state: CmsState): CmsSaveInput {
  const { schema, media, ...fields } = state.draft;
  void schema;
  void media;
  return { ...fields, version: state.version };
}
const subscribeHydration = () => () => {};
const clientHydrated = () => true;
const serverHydrated = () => false;
const cmsDraftSavedMessage =
  "Content draft saved. The public version is unchanged.";
// A new draft URL remounts the editor. Carry only its confirmed notice, not content.
const pendingCmsSaveNotice: { value: { id: string; version: number } | null } =
  {
    value: null,
  };
export function CmsEditor({
  kind,
  initial,
  media: initialMedia,
  references = { product: [], category: [], collection: [] },
  embedded = false,
}: {
  kind: CmsKind;
  embedded?: boolean;
  initial?: CmsState | null;
  media: readonly MediaItem[];
  references?: Record<ReferenceResource, readonly CmsReference[]>;
}) {
  const prefix = useId();
  const router = useRouter();
  const [draft, setDraft] = useState<CmsSaveInput>(() =>
    initial ? cmsInputFromState(initial) : newCmsInput(kind),
  );
  const [status, setStatus] = useState<string>(initial?.status ?? "draft");
  const [media, setMedia] = useState([...initialMedia]);
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState(false);
  const [navigating, startNavigation] = useTransition();
  const [actionPending, startAction] = useTransition();
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    clientHydrated,
    serverHydrated,
  );
  const busy = pending || actionPending || navigating || !hydrated;
  const [error, setError] = useState("");
  const [message, setMessage] = useState(() => {
    const notice = pendingCmsSaveNotice.value;
    return typeof window !== "undefined" &&
      initial &&
      notice?.id === initial.id &&
      notice.version === initial.version
      ? cmsDraftSavedMessage
      : "";
  });
  useEffect(() => {
    if (initial?.id === pendingCmsSaveNotice.value?.id)
      pendingCmsSaveNotice.value = null;
  }, [initial?.id, initial?.version]);
  const [operation, setOperation] = useState<"publish" | "archive" | null>(
    null,
  );
  const [picking, setPicking] = useState(false);
  const [leavePath, setLeavePath] = useState<string | null>(null);
  const trigger = useRef<HTMLElement>(null);
  const imageTrigger = useRef<HTMLButtonElement>(null);
  const nextNavigation = useRef<string | null>(null);
  useEffect(() => {
    if (pending || actionPending || navigating || !nextNavigation.current)
      return;
    const path = nextNavigation.current;
    nextNavigation.current = null;
    startNavigation(() => router.push(path));
  }, [pending, actionPending, navigating, router, startNavigation]);
  const title =
    "title" in draft
      ? draft.title
      : draft.kind === "settings"
        ? draft.businessName
        : draft.name;
  function update(value: CmsSaveInput) {
    setDraft(value);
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
        event.ctrlKey ||
        event.metaKey ||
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
  function apply(state: CmsState) {
    setDraft(cmsInputFromState(state));
    setStatus(state.status);
    setDirty(false);
  }
  function save() {
    startAction(async () => {
      setPending(true);
      setError("");
      setMessage("");
      try {
        const result = await saveCmsAction(draft);
        if (!result.ok) throw new Error(result.error);
        if (!draft.id)
          pendingCmsSaveNotice.value = {
            id: result.data.id,
            version: result.data.version,
          };
        startAction(() => {
          apply(result.data);
          setMessage(cmsDraftSavedMessage);
        });
        if (!draft.id) {
          const id = result.data.id;
          nextNavigation.current =
            kind === "page"
              ? "/admin/content/pages/" + id
              : kind === "navigation"
                ? "/admin/content/navigation?edit=" + id
                : kind === "settings"
                  ? "/admin/settings"
                  : "/admin/content/homepage?kind=" + kind + "&edit=" + id;
        }
      } catch (failure) {
        setError(
          failure instanceof Error
            ? failure.message
            : "Content could not be saved.",
        );
      } finally {
        setPending(false);
      }
    });
  }
  function publish() {
    if (!draft.id || !operation) return;
    startAction(async () => {
      setPending(true);
      setError("");
      try {
        const result = await publishCmsAction({
          kind: draft.kind,
          id: draft.id,
          version: draft.version,
          operation,
        });
        if (!result.ok) throw new Error(result.error);
        startAction(() => {
          apply(result.data);
          setOperation(null);
          setMessage(
            operation === "publish"
              ? "Content published."
              : "Content archived.",
          );
        });
      } catch (failure) {
        setError(
          failure instanceof Error
            ? failure.message
            : "Publication could not complete.",
        );
      } finally {
        setPending(false);
      }
    });
  }
  return (
    <section className="form-stack admin-cms-editor">
      <header>
        <p className="eyebrow">
          {kind === "settings" ? "Public store settings" : "Content editor"}
        </p>
        {embedded ? (
          <h2>{title || "New " + kind + " draft"}</h2>
        ) : (
          <h1>{title || "New " + kind + " draft"}</h1>
        )}
        <p>
          Status: {status} · Saved version: {draft.version}
        </p>
      </header>
      <div className="admin-editor-actions" aria-label="Content draft actions">
        <Button loading={busy} disabled={!dirty} onClick={save}>
          Save content draft
        </Button>
        {draft.id && !dirty && (
          <Link
            className="button"
            prefetch={false}
            href={"/admin/content/preview/" + draft.kind + "/" + draft.id}
            target="_blank"
            rel="noopener"
          >
            Preview saved content
          </Link>
        )}
        <Button
          disabled={busy || dirty || !draft.id}
          onClick={(event) => {
            trigger.current = event.currentTarget;
            setError("");
            setOperation("publish");
          }}
        >
          Publish content
        </Button>
        <Button
          variant="outline"
          disabled={busy || dirty || !draft.id || status === "archived"}
          onClick={(event) => {
            trigger.current = event.currentTarget;
            setError("");
            setOperation("archive");
          }}
        >
          Archive content
        </Button>
      </div>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {message && !pending && !actionPending && <p role="status">{message}</p>}
      <fieldset disabled={busy} className="form-stack">
        <legend className="sr-only">Content draft fields</legend>
        {draft.kind === "navigation" ? (
          <NavigationEditor value={draft} onChange={update} />
        ) : draft.kind === "settings" ? (
          <SettingsEditor value={draft} onChange={update} />
        ) : (
          <>
            {draft.kind === "homepage" && (
              <>
                <FormField id={prefix + "-eyebrow"} label="Section eyebrow">
                  <Input
                    id={prefix + "-eyebrow"}
                    value={draft.eyebrow}
                    maxLength={100}
                    onChange={(event) =>
                      update({ ...draft, eyebrow: event.target.value })
                    }
                  />
                </FormField>
                <FormField
                  id={prefix + "-key"}
                  label="Section key"
                  hint="A stable lowercase identifier with hyphens. Create another section to use a different key."
                >
                  <Input
                    id={prefix + "-key"}
                    maxLength={150}
                    value={draft.key}
                    disabled={Boolean(draft.id)}
                    onChange={(event) =>
                      update({ ...draft, key: event.target.value })
                    }
                  />
                </FormField>
                <FormField id={prefix + "-type"} label="Section type">
                  <Select
                    id={prefix + "-type"}
                    value={draft.type}
                    onChange={(event) => {
                      const type = event.target.value;
                      if (
                        type === "hero" ||
                        type === "announcement" ||
                        type === "products" ||
                        type === "categories" ||
                        type === "collections" ||
                        type === "editorial"
                      )
                        update({
                          ...draft,
                          type,
                          productIds: [],
                          categoryIds: [],
                          collectionIds: [],
                        });
                    }}
                  >
                    <option value="hero">Hero</option>
                    <option value="announcement">Announcement</option>
                    <option value="products">Selected products</option>
                    <option value="categories">Selected categories</option>
                    <option value="collections">Selected collections</option>
                    <option value="editorial">Editorial text</option>
                  </Select>
                </FormField>
                <FormField id={prefix + "-order"} label="Section sort order">
                  <Input
                    id={prefix + "-order"}
                    type="number"
                    min={0}
                    step={1}
                    value={draft.sortOrder}
                    onChange={(event) =>
                      update({
                        ...draft,
                        sortOrder: Number(event.target.value),
                      })
                    }
                  />
                </FormField>
              </>
            )}
            <FormField id={prefix + "-title"} label="Content title">
              <Input
                id={prefix + "-title"}
                value={draft.title}
                maxLength={250}
                onChange={(event) =>
                  update({ ...draft, title: event.target.value })
                }
              />
            </FormField>
            {draft.kind === "page" ? (
              <>
                <FormField id={prefix + "-slug"} label="Page URL slug">
                  <Input
                    id={prefix + "-slug"}
                    maxLength={150}
                    value={draft.slug ?? ""}
                    onChange={(event) =>
                      update({ ...draft, slug: event.target.value })
                    }
                  />
                </FormField>
                <FormField id={prefix + "-seo-title"} label="SEO title">
                  <Input
                    id={prefix + "-seo-title"}
                    maxLength={150}
                    value={draft.seoTitle ?? ""}
                    onChange={(event) =>
                      update({ ...draft, seoTitle: event.target.value })
                    }
                  />
                </FormField>
                <FormField
                  id={prefix + "-seo-description"}
                  label="SEO description"
                >
                  <Textarea
                    id={prefix + "-seo-description"}
                    maxLength={300}
                    value={draft.seoDescription ?? ""}
                    onChange={(event) =>
                      update({ ...draft, seoDescription: event.target.value })
                    }
                  />
                </FormField>
              </>
            ) : (
              <FormField id={prefix + "-text"} label="Content summary">
                <Textarea
                  id={prefix + "-text"}
                  maxLength={1000}
                  value={draft.text}
                  onChange={(event) =>
                    update({ ...draft, text: event.target.value })
                  }
                />
              </FormField>
            )}
            {"body" in draft && (
              <ContentEditor
                value={draft.body}
                onChange={(body) => update({ ...draft, body })}
                label="Page or section content"
                media={media}
                initialImageSearch={title}
                onMediaUploaded={(item) =>
                  setMedia((current) => [item, ...current])
                }
                onBusyChange={setPending}
              />
            )}
            {draft.kind === "homepage" && (
              <>
                <FormField id={prefix + "-cta-label"} label="Button label">
                  <Input
                    id={prefix + "-cta-label"}
                    maxLength={100}
                    value={draft.ctaLabel}
                    onChange={(event) =>
                      update({ ...draft, ctaLabel: event.target.value })
                    }
                  />
                </FormField>
                <FormField id={prefix + "-cta-href"} label="Button destination">
                  <Input
                    id={prefix + "-cta-href"}
                    maxLength={2048}
                    value={draft.ctaHref ?? ""}
                    onChange={(event) =>
                      update({ ...draft, ctaHref: event.target.value })
                    }
                  />
                </FormField>
                <FormField
                  id={prefix + "-secondary-label"}
                  label="Secondary button label"
                >
                  <Input
                    id={prefix + "-secondary-label"}
                    value={draft.secondaryCtaLabel}
                    maxLength={100}
                    onChange={(event) =>
                      update({
                        ...draft,
                        secondaryCtaLabel: event.target.value,
                      })
                    }
                  />
                </FormField>
                <FormField
                  id={prefix + "-secondary-href"}
                  label="Secondary button destination"
                >
                  <Input
                    id={prefix + "-secondary-href"}
                    value={draft.secondaryCtaHref ?? ""}
                    maxLength={2048}
                    onChange={(event) =>
                      update({ ...draft, secondaryCtaHref: event.target.value })
                    }
                  />
                </FormField>
                {draft.type === "products" && (
                  <CmsReferencePicker
                    resource="product"
                    selected={draft.productIds}
                    initial={references.product}
                    onChange={(productIds) => update({ ...draft, productIds })}
                    onBusyChange={setPending}
                  />
                )}
                {draft.type === "categories" && (
                  <CmsReferencePicker
                    resource="category"
                    selected={draft.categoryIds}
                    initial={references.category}
                    onChange={(categoryIds) =>
                      update({ ...draft, categoryIds })
                    }
                    onBusyChange={setPending}
                  />
                )}
                {draft.type === "collections" && (
                  <CmsReferencePicker
                    resource="collection"
                    selected={draft.collectionIds}
                    initial={references.collection}
                    onChange={(collectionIds) =>
                      update({ ...draft, collectionIds })
                    }
                    onBusyChange={setPending}
                  />
                )}
              </>
            )}
            {draft.kind === "banner" && (
              <>
                <FormField id={prefix + "-placement"} label="Banner placement">
                  <Select
                    id={prefix + "-placement"}
                    value={draft.placement}
                    onChange={(event) =>
                      update({
                        ...draft,
                        placement:
                          event.target.value === "homepage"
                            ? "homepage"
                            : "announcement",
                      })
                    }
                  >
                    <option value="announcement">Header announcement</option>
                    <option value="homepage">Homepage banner</option>
                  </Select>
                </FormField>
                <FormField id={prefix + "-link"} label="Banner destination">
                  <Input
                    id={prefix + "-link"}
                    maxLength={2048}
                    value={draft.linkUrl ?? ""}
                    onChange={(event) =>
                      update({ ...draft, linkUrl: event.target.value })
                    }
                  />
                </FormField>
              </>
            )}
            {"imageMediaId" in draft && (
              <div className="button-row">
                <Button
                  variant="outline"
                  ref={imageTrigger}
                  onClick={() => setPicking(true)}
                >
                  Choose section image
                </Button>
                {draft.imageMediaId && (
                  <>
                    <p>Image selected. Save and preview to check its crop.</p>
                    <Button
                      variant="outline"
                      onClick={() => update({ ...draft, imageMediaId: null })}
                    >
                      Remove section image
                    </Button>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </fieldset>

      {dirty && (
        <p className="form-hint">
          Save the draft before previewing or publishing.
        </p>
      )}
      <Dialog
        open={picking}
        title="Choose a section image"
        returnFocusRef={imageTrigger}
        onOpenChange={(open) => {
          if (!busy) setPicking(open);
        }}
      >
        {picking && "imageMediaId" in draft && (
          <MediaPicker
            media={media}
            initialSearch={title}
            single
            selected={draft.imageMediaId ? [draft.imageMediaId] : []}
            onBusyChange={setPending}
            onUploaded={(item) => setMedia((current) => [item, ...current])}
            onChange={(ids) => {
              update({ ...draft, imageMediaId: ids[0] ?? null });
              setPicking(false);
            }}
          />
        )}
      </Dialog>
      <Dialog
        open={operation !== null}
        title={
          operation === "archive"
            ? "Archive this content?"
            : "Publish this saved content?"
        }
        returnFocusRef={trigger}
        onOpenChange={(open) => {
          if (!open && !busy) setOperation(null);
        }}
      >
        <div className="form-stack">
          <p>
            {operation === "archive"
              ? "This hides the content and retains its revision history."
              : "The saved content will become visible to visitors. Check its private preview first."}
          </p>
          {error && (
            <p role="alert" className="form-error">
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
        title="Leave unsaved content changes?"
        returnFocusRef={trigger}
        onOpenChange={(open) => {
          if (!open) setLeavePath(null);
        }}
      >
        <div className="form-stack">
          <p>Your unsaved content changes will be lost.</p>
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
