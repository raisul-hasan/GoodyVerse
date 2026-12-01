"use client";
import { useId, useRef, useState } from "react";
import type { ContentBlock } from "@/lib/content-blocks";
import { Button } from "../ui/button";
import { Input, Select, Textarea, Checkbox } from "../ui/form-controls";
import { FormField } from "../ui/form-field";
import { Dialog } from "../ui/dialog";
import { MediaPicker } from "./media-picker";
import type { MediaItem } from "@/server/media/service";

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
