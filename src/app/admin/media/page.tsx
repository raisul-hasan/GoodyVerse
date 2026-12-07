import { requireAdminPage } from "@/server/auth/admin-session";
import { listMedia } from "@/server/media/service";
import { MediaEditor } from "@/components/admin/media-editor";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
export default async function MediaPage() {
  const actor = await requireAdminPage("media.read");
  const media = await listMedia(actor.session.id);
  return (
    <section className="form-stack">
      <AdminPageHeader
        eyebrow="Media library"
        title="Images"
        description="Upload covers and website photos. Add descriptions, then select them in your products and pages."
      />
      <MediaEditor initial={media} />
    </section>
  );
}
