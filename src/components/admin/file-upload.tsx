"use client";
import { useId, useState, type FormEvent } from "react";
import { z } from "zod";
import { Button } from "../ui/button";
import { Input } from "../ui/form-controls";
import { FormField } from "../ui/form-field";
import type { MediaItem } from "@/server/media/service";
import { uploadAdminImage } from "@/lib/admin-upload";

z.config({ jitless: true });
const replySchema = z.strictObject({
  ok: z.literal(true),
  media: z.strictObject({
    id: z.uuid(),
    alt: z.string().min(1).max(250),
    caption: z.string().nullable(),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    focalX: z.number().int().min(0).max(100),
    focalY: z.number().int().min(0).max(100),
    status: z.literal("ready"),
    createdAt: z.iso.datetime().transform((value) => new Date(value)),
  }),
});
export function FileUpload({
  onUploaded,
  onBusyChange,
}: {
  onUploaded: (media: MediaItem) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const prefix = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const image = values.get("image");
    if (
      !(image instanceof File) ||
      image.size === 0 ||
      image.size > 10_000_000
    ) {
      setError("Choose one JPEG, PNG or WebP up to 10 MB.");
      return;
    }
    const body = new FormData();
    body.set("image", image);
    body.set(
      "metadata",
      JSON.stringify({
        alt: String(values.get("alt") ?? ""),
        caption: "",
        focalX: 50,
        focalY: 50,
      }),
    );
    setPending(true);
    onBusyChange?.(true);
    setError("");
    try {
      const response = await uploadAdminImage(
        image,
        JSON.parse(String(body.get("metadata"))),
      );
      const result: unknown = await response.json();
      if (!response.ok) {
        const failure = z
          .object({ error: z.string().max(250) })
          .safeParse(result);
        throw new Error(
          failure.success
            ? failure.data.error
            : "This image could not be uploaded.",
        );
      }
      const parsed = replySchema.safeParse(result);
      if (!parsed.success)
        throw new Error(
          "The upload reply could not be read. Reload the media library before trying again.",
        );
      onUploaded(parsed.data.media);
      form.reset();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "The upload could not complete. Please try again.",
      );
    } finally {
      setPending(false);
      onBusyChange?.(false);
    }
  }
  return (
    <form
      onSubmit={submit}
      className="editor-card form-stack"
      aria-busy={pending}
    >
      <h3>Upload an image</h3>
      <p className="form-hint">
        JPEG, PNG or WebP, up to 10 MB. Images stay private until referenced by
        published content.
      </p>
      <FormField id={prefix + "-file"} label="Image file">
        <Input
          id={prefix + "-file"}
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required
          disabled={pending}
        />
      </FormField>
      <FormField
        id={prefix + "-alt"}
        label="Alt text"
        hint="Describe the cover or object for someone who cannot see it."
      >
        <Input
          id={prefix + "-alt"}
          name="alt"
          maxLength={250}
          required
          disabled={pending}
        />
      </FormField>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <Button type="submit" loading={pending}>
        {pending ? "Uploading…" : "Upload image"}
      </Button>
    </form>
  );
}
