import "server-only";
import { getDatabase, type DatabaseClient } from "../db/client";
import { assertTransactionAdmin } from "../auth/admin-session";
import { appendAudit } from "../audit/service";
import {
  CatalogError,
  EditConflictError,
  parseCatalogInput,
} from "../catalog/schemas";
import { cmsPublicationSchema, cmsSnapshotSchema } from "./schemas";
import {
  currentCms,
  cmsEntity,
  recordCmsRevision,
  validateCmsReferences,
} from "./admin";
export async function setCmsPublication(
  sessionId: string,
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const parsed = parseCatalogInput(cmsPublicationSchema, input);
  return database.$transaction(async (transaction) => {
    const actor = await assertTransactionAdmin(
      transaction,
      sessionId,
      parsed.kind === "settings" ? "settings.publish" : "cms.publish",
    );
    const row = await currentCms(transaction, parsed.kind, parsed.id);
    if (row.version !== parsed.version) throw new EditConflictError();
    const draft = parseCatalogInput(cmsSnapshotSchema, row.snapshots[0]?.data);
    let snapshot: { id: string } | null = null;
    if (parsed.operation === "publish") {
      if (draft.kind !== parsed.kind)
        throw new CatalogError("This draft does not match its content type.");
      if (
        draft.kind === "page" &&
        (!draft.title || !draft.slug || !draft.body.length)
      )
        throw new CatalogError(
          "Add a title, URL slug and page content before publishing.",
        );
      if (draft.kind === "settings" && !draft.businessName)
        throw new CatalogError(
          "Enter the confirmed business name before publishing.",
        );
      if (draft.kind === "navigation" && !draft.name)
        throw new CatalogError("Name the menu before publishing.");
      if (
        (draft.kind === "homepage" || draft.kind === "banner") &&
        !draft.title &&
        !draft.text
      )
        throw new CatalogError("Add a heading or text before publishing.");
      if (
        draft.kind === "homepage" &&
        Boolean(draft.ctaLabel) !== Boolean(draft.ctaHref)
      )
        throw new CatalogError(
          "Enter both a button label and its destination, or leave both empty.",
        );
      if (
        draft.kind === "homepage" &&
        Boolean(draft.secondaryCtaLabel) !== Boolean(draft.secondaryCtaHref)
      )
        throw new CatalogError(
          "Enter both a secondary button label and its destination, or leave both empty.",
        );
      await validateCmsReferences(transaction, draft, true);
      snapshot = await recordCmsRevision(
        transaction,
        actor.user.id,
        draft,
        parsed.version + 1,
        true,
      );
    }
    const data = {
      status:
        parsed.operation === "publish"
          ? ("published" as const)
          : ("archived" as const),
      version: { increment: 1 },
      updatedById: actor.user.id,
      ...(snapshot
        ? { publishedSnapshotId: snapshot.id, publishedAt: new Date() }
        : {}),
    };
    const where = { id: parsed.id, version: parsed.version };
    const changed =
      parsed.kind === "homepage"
        ? await transaction.homepageSection.updateMany({ where, data })
        : parsed.kind === "page"
          ? await transaction.page.updateMany({
              where,
              data: {
                ...data,
                ...(snapshot && draft.kind === "page"
                  ? { publishedSlug: draft.slug }
                  : {}),
              },
            })
          : parsed.kind === "navigation"
            ? await transaction.navigationMenu.updateMany({ where, data })
            : parsed.kind === "settings"
              ? await transaction.setting.updateMany({ where, data })
              : await transaction.banner.updateMany({ where, data });
    if (changed.count !== 1) throw new EditConflictError();
    await appendAudit(transaction, {
      actorId: actor.user.id,
      action: parsed.kind === "settings" ? "settings.publish" : "cms.publish",
      entity: cmsEntity(parsed.kind),
      entityId: parsed.id,
      before: { version: row.version, status: row.status },
      after: {
        version: parsed.version + 1,
        status: data.status,
        ...(snapshot ? { publicationId: snapshot.id } : {}),
      },
    });
    return { id: parsed.id, kind: parsed.kind, version: parsed.version + 1 };
  });
}
