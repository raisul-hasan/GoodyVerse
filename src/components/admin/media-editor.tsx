"use client";
import Image from "next/image";
import { useId, useState, useSyncExternalStore } from "react";
import { updateMediaAction, archiveMediaAction } from "@/server/admin/actions";
import type { MediaItem } from "@/server/media/service";
import { Button } from "../ui/button";
import { Input, Textarea, Checkbox } from "../ui/form-controls";
import { FormField } from "../ui/form-field";
import { EmptyState } from "../ui/feedback";
import { FileUpload } from "./file-upload";
import { AdminStatus } from "./admin-status";

function MediaDetails({
  item,
  onChanged,
}: {
  item: MediaItem;
  onChanged: (item: MediaItem) => void;
}) {
  const prefix = useId();
  const [alt, setAlt] = useState(item.alt);
  const [caption, setCaption] = useState(item.caption ?? "");
  const [focalX, setFocalX] = useState(item.focalX);
  const [focalY, setFocalY] = useState(item.focalY);
  const [archiveConfirmed, setArchiveConfirmed] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function save() {
    setPending(true);
    setError("");
    setMessage("");
    try {
      const result = await updateMediaAction({
        id: item.id,
        alt,
        caption,
        focalX,
        focalY,
      });
      if (!result.ok) throw new Error(result.error);
      onChanged(result.data);
      setMessage(
        "Image details saved. Save a new draft and republish its content to update saved image details.",
      );
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Image details could not be saved.",
      );
    } finally {
      setPending(false);
    }
  }
  async function archive() {
    if (!archiveConfirmed) return;
    setPending(true);
    setError("");
    try {
      const result = await archiveMediaAction(item.id);
      if (!result.ok) throw new Error(result.error);
      onChanged({ ...item, status: "archived" });
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "This image could not be archived.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="form-stack">
      <Image
        src={"/api/media/" + item.id + "?preview=1&rendition=720"}
        alt={alt || item.alt}
        width={item.width}
        height={item.height}
        unoptimized
        className="media-cover-preview"
        style={{ objectPosition: focalX + "% " + focalY + "%" }}
      />
      <fieldset disabled={pending} className="form-stack">
        <legend className="sr-only">Image details</legend>
        <FormField id={prefix + "-alt"} label="Alt text">
          <Input
            id={prefix + "-alt"}
            value={alt}
            maxLength={250}
            onChange={(event) => setAlt(event.target.value)}
          />
        </FormField>
        <FormField id={prefix + "-caption"} label="Caption">
          <Textarea
            id={prefix + "-caption"}
            value={caption}
            maxLength={1000}
            rows={3}
            onChange={(event) => setCaption(event.target.value)}
          />
        </FormField>
        <FormField
          id={prefix + "-x"}
          label="Horizontal focal point"
          hint="0 is left; 100 is right."
        >
          <Input
            id={prefix + "-x"}
            type="range"
            min={0}
            max={100}
            step={1}
            value={focalX}
            onChange={(event) => setFocalX(Number(event.target.value))}
          />
        </FormField>
        <FormField
          id={prefix + "-y"}
          label="Vertical focal point"
          hint="0 is top; 100 is bottom."
        >
          <Input
            id={prefix + "-y"}
            type="range"
            min={0}
            max={100}
            step={1}
            value={focalY}
            onChange={(event) => setFocalY(Number(event.target.value))}
          />
        </FormField>
      </fieldset>
      <p className="form-hint">
        The preview shows a cover crop. Moving the focal point keeps the full
        stored image.
      </p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {message && <p role="status">{message}</p>}
      <Button loading={pending} onClick={save}>
        Save image details
      </Button>
      <Checkbox
        label="I want to archive this unused image"
        checked={archiveConfirmed}
        onChange={(event) => setArchiveConfirmed(event.target.checked)}
        disabled={pending}
      />
      <Button
        variant="outline"
        disabled={!archiveConfirmed || pending}
        onClick={archive}
      >
        Archive image
      </Button>
      <p className="form-hint">
        Referenced images and their history cannot be archived. Image files are
        retained.
      </p>
    </div>
  );
}
const subscribeHydration = () => () => {};
const clientHydrated = () => true;
const serverHydrated = () => false;
export function MediaEditor({ initial }: { initial: readonly MediaItem[] }) {
  const [media, setMedia] = useState([...initial]);
  const [search, setSearch] = useState("");
  const ready = useSyncExternalStore(
    subscribeHydration,
    clientHydrated,
    serverHydrated,
  );
  const visible = media.filter((item) =>
    item.alt.toLocaleLowerCase().includes(search.toLocaleLowerCase()),
  );
  return (
    <div className="admin-media-layout">
      <aside>
        <FileUpload
          onUploaded={(item) => setMedia((current) => [item, ...current])}
        />
      </aside>
      <div className="form-stack">
        <FormField id="media-library-search" label="Search image descriptions">
          <Input
            id="media-library-search"
            type="search"
            value={search}
            disabled={!ready}
            onChange={(event) => setSearch(event.target.value)}
          />
        </FormField>
        {visible.length === 0 ? (
          <EmptyState title="No matching images">
            Upload an image or change your search.
          </EmptyState>
        ) : (
          <ul className="media-grid">
            {visible.map((item) => (
              <li className="editor-card form-stack" key={item.id}>
                {item.status === "ready" && (
                  <div className="admin-library-cover">
                    <Image
                      src={"/api/media/" + item.id + "?preview=1&rendition=360"}
                      alt={item.alt}
                      width={item.width}
                      height={item.height}
                      unoptimized
                    />
                  </div>
                )}
                <h2>{item.alt || "Unfinished upload"}</h2>
                <p className="form-hint">
                  <AdminStatus status={item.status} /> · {item.width} ×{" "}
                  {item.height}
                </p>
                {item.status === "ready" ? (
                  <details>
                    <summary>Edit image details</summary>
                    <MediaDetails
                      item={item}
                      onChanged={(changed) =>
                        setMedia((current) =>
                          current.map((old) =>
                            old.id === changed.id ? changed : old,
                          ),
                        )
                      }
                    />
                  </details>
                ) : (
                  <p className="form-hint">
                    {item.status === "failed" || item.status === "pending"
                      ? "This image is private and cannot be published. Upload it again to try a new copy."
                      : "This image is archived."}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
