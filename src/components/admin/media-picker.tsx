"use client";
import Image from "next/image";
import { useId, useState } from "react";
import { Input, Checkbox } from "../ui/form-controls";
import { FormField } from "../ui/form-field";
import { EmptyState } from "../ui/feedback";
import { FileUpload } from "./file-upload";
import type { MediaItem } from "@/server/media/service";

export function MediaPicker({
  media,
  selected,
  onChange,
  onUploaded,
  onBusyChange,
  single = false,
  initialSearch = "",
}: {
  media: readonly MediaItem[];
  selected: readonly string[];
  onChange: (ids: string[]) => void;
  onUploaded: (media: MediaItem) => void;
  onBusyChange?: (busy: boolean) => void;
  single?: boolean;
  initialSearch?: string;
}) {
  const prefix = useId();
  const [search, setSearch] = useState(initialSearch);
  const available = media.filter(
    (item) =>
      item.status === "ready" &&
      (selected.includes(item.id) ||
        item.alt.toLocaleLowerCase().includes(search.toLocaleLowerCase())),
  );
  return (
    <div className="form-stack">
      <FileUpload
        onBusyChange={onBusyChange}
        onUploaded={(item) => {
          onUploaded(item);
          onChange(single ? [item.id] : [...selected, item.id]);
        }}
      />
      <FormField
        id={prefix + "-search"}
        label="Find an image"
        hint={
          initialSearch
            ? "Clear the title search to browse the full media library. Selected images stay visible."
            : undefined
        }
      >
        <Input
          id={prefix + "-search"}
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </FormField>
      {available.length === 0 ? (
        <EmptyState title="No matching images">
          Upload an image or change your search.
        </EmptyState>
      ) : (
        <ul className="media-grid">
          {available.map((item) => (
            <li key={item.id} className="editor-card">
              <Image
                src={"/api/media/" + item.id + "?preview=1&rendition=360"}
                alt={item.alt}
                width={item.width}
                height={item.height}
                unoptimized
                className="media-thumbnail"
              />
              <Checkbox
                label={item.alt}
                checked={selected.includes(item.id)}
                onChange={(event) =>
                  onChange(
                    event.target.checked
                      ? single
                        ? [item.id]
                        : [...selected, item.id]
                      : selected.filter((id) => id !== item.id),
                  )
                }
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
