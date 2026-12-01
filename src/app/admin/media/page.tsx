import { requireAdminPage } from "@/server/auth/admin-session";
import { listMedia } from "@/server/media/service";
import { MediaEditor } from "@/components/admin/media-editor";
export default async function MediaPage() {
  const actor = await requireAdminPage("media.read");
  const media = await listMedia(actor.session.id);
  return (
    <section className="form-stack">
      <header>
        <p className="eyebrow">Library</p>
        <h1>Images</h1>
        <p>
          Upload, describe and position images before selecting them in your
          content.
        </p>
      </header>
      <MediaEditor initial={media} />
    </section>
  );
}
