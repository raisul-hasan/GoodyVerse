import "server-only";
import { randomUUID } from "node:crypto";
import { getDatabase, type DatabaseClient, type Prisma } from "../db/client";
import { assertTransactionAdmin } from "../auth/admin-session";
import { cmsSnapshotSchema } from "../cms/schemas";
import {
  CommerceError,
  parseCommerce,
  commerceTransaction,
  recordCommerceAudit,
} from "./policy";
import {
  emptyPolicyDraft,
  policyDraftSchema,
  policySchema,
  savePolicySchema,
  publishPolicySchema,
  type PolicyDraft,
} from "./schemas";
type Reader = DatabaseClient | Prisma.TransactionClient;

async function legalPage(database: Reader, id: string) {
  const row = await database.page.findFirst({
    where: { id, status: "published", publishedAt: { lte: new Date() } },
    select: {
      id: true,
      publishedSlug: true,
      publishedSnapshotId: true,
      publishedSnapshot: { select: { data: true } },
    },
  });
  const parsed = cmsSnapshotSchema.safeParse(row?.publishedSnapshot?.data);
  if (
    !row ||
    !row.publishedSnapshotId ||
    !parsed.success ||
    parsed.data.kind !== "page" ||
    parsed.data.id !== row.id ||
    parsed.data.slug !== row.publishedSlug
  )
    throw new CommerceError(
      "Publish the selected policy page before saving these settings.",
    );
  return {
    pageId: row.id,
    snapshotId: row.publishedSnapshotId,
    data: parsed.data,
  };
}
async function legalChoices(database: Reader, selectedIds: string[]) {
  const pages = await database.page.findMany({
    where: { status: "published", publishedAt: { lte: new Date() } },
    select: { id: true, publishedSnapshot: { select: { data: true } } },
    orderBy: { createdAt: "desc" },
    take: 250,
  });
  const selected = selectedIds.length
    ? await database.page.findMany({
        where: {
          id: { in: selectedIds },
          status: "published",
          publishedAt: { lte: new Date() },
        },
        select: { id: true, publishedSnapshot: { select: { data: true } } },
      })
    : [];
  const selectedSet = new Set(selected.map((page) => page.id));
  return [
    ...selected,
    ...pages.filter((page) => !selectedSet.has(page.id)),
  ].flatMap((row) => {
    const parsed = cmsSnapshotSchema.safeParse(row.publishedSnapshot?.data);
    return parsed.success &&
      parsed.data.kind === "page" &&
      parsed.data.id === row.id
      ? [{ id: row.id, title: parsed.data.title, slug: parsed.data.slug }]
      : [];
  });
}
async function assertNumberBase(
  transaction: Prisma.TransactionClient,
  data: PolicyDraft,
) {
  const first = await transaction.order.findFirst({
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { policySnapshot: true },
  });
  if (!first) return;
  const previous = policySchema.safeParse(first.policySnapshot);
  if (
    !previous.success ||
    data.firstOrderNumber !== previous.data.firstOrderNumber
  )
    throw new CommerceError(
      "The starting order number is locked because an order already exists.",
      409,
    );
}
export async function getCommerceEditor(
  sessionId: string,
  database: DatabaseClient = getDatabase(),
) {
  return database.$transaction(async (transaction) => {
    await assertTransactionAdmin(transaction, sessionId, "commerce.read");
    const row = await transaction.commercePolicy.findUnique({
      where: { key: "checkout" },
      include: { draftRevision: true, publishedRevision: true },
    });
    const data = row?.draftRevision
      ? policyDraftSchema.parse(row.draftRevision.data)
      : { ...emptyPolicyDraft };
    const published = row?.publishedRevision
      ? policySchema.parse(row.publishedRevision.data)
      : null;
    return {
      id: row?.id ?? null,
      version: row?.version ?? 0,
      data,
      published,
      publishedAt: row?.publishedAt?.toISOString() ?? null,
      publishedRevision: row?.publishedRevision?.revision ?? null,
      numberLocked: Boolean(
        await transaction.order.findFirst({ select: { id: true } }),
      ),
      legalPages: await legalChoices(
        transaction,
        [
          data.termsPageId,
          data.returnsPageId,
          published?.termsPageId ?? null,
          published?.returnsPageId ?? null,
        ].filter((id): id is string => id !== null),
      ),
    };
  });
}
export async function saveCommercePolicy(
  sessionId: string,
  raw: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const input = parseCommerce(savePolicySchema, raw);
  return commerceTransaction(database, async (transaction) => {
    const actor = await assertTransactionAdmin(
      transaction,
      sessionId,
      "commerce.write",
    );
    const old = await transaction.commercePolicy.findUnique({
      where: { key: "checkout" },
    });
    if ((old?.version ?? 0) !== input.version)
      throw new CommerceError(
        "This policy changed. Reload before saving.",
        409,
      );
    const id = old?.id ?? randomUUID();
    const version = input.version + 1;
    if (old) {
      const claimed = await transaction.commercePolicy.updateMany({
        where: { id, version: input.version },
        data: { version, actorId: actor.user.id },
      });
      if (claimed.count !== 1)
        throw new CommerceError(
          "This policy changed. Reload before saving.",
          409,
        );
    } else
      await transaction.commercePolicy.create({
        data: { id, key: "checkout", version, actorId: actor.user.id },
      });
    await assertNumberBase(transaction, input.data);
    const terms = input.data.termsPageId
      ? await legalPage(transaction, input.data.termsPageId)
      : null;
    const returns = input.data.returnsPageId
      ? await legalPage(transaction, input.data.returnsPageId)
      : null;
    const revision = await transaction.commercePolicyRevision.create({
      data: {
        policyId: id,
        revision: version,
        data: input.data,
        actorId: actor.user.id,
        termsSnapshotId: terms?.snapshotId ?? null,
        returnsSnapshotId: returns?.snapshotId ?? null,
      },
    });
    await transaction.commercePolicy.update({
      where: { id },
      data: { draftRevisionId: revision.id },
    });
    await recordCommerceAudit(
      transaction,
      actor.user.id,
      "commerce.write",
      "commerce_policy",
      id,
      version,
    );
    return { id, version };
  });
}
export async function publishCommercePolicy(
  sessionId: string,
  raw: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const input = parseCommerce(publishPolicySchema, raw);
  return commerceTransaction(database, async (transaction) => {
    const actor = await assertTransactionAdmin(
      transaction,
      sessionId,
      "commerce.publish",
    );
    const row = await transaction.commercePolicy.findUnique({
      where: { key: "checkout" },
      include: { draftRevision: true },
    });
    if (!row || row.version !== input.version)
      throw new CommerceError(
        "This policy changed. Reload before publishing.",
        409,
      );
    const version = row.version + 1;
    const changed = await transaction.commercePolicy.updateMany({
      where: { id: row.id, version: input.version },
      data: { version, actorId: actor.user.id },
    });
    if (changed.count !== 1)
      throw new CommerceError(
        "This policy changed. Reload before publishing.",
        409,
      );
    if (input.operation === "publish") {
      const data = parseCommerce(
        policySchema,
        row.draftRevision?.data,
        "Complete every policy field, choose VAT/COD rules and confirm the human COD procedure before publishing.",
      );
      if (!row.draftRevision)
        throw new CommerceError("Save a complete draft first.");
      await assertNumberBase(transaction, data);
      const [terms, returns] = await Promise.all([
        legalPage(transaction, data.termsPageId),
        legalPage(transaction, data.returnsPageId),
      ]);
      if (
        terms.snapshotId !== row.draftRevision.termsSnapshotId ||
        returns.snapshotId !== row.draftRevision.returnsSnapshotId
      )
        throw new CommerceError(
          "A selected policy page changed. Review and save this draft again before publishing.",
          409,
        );
      await transaction.commercePolicy.update({
        where: { id: row.id },
        data: {
          publishedRevisionId: row.draftRevision.id,
          publishedAt: new Date(),
        },
      });
    } else
      await transaction.commercePolicy.update({
        where: { id: row.id },
        data: { publishedRevisionId: null, publishedAt: null },
      });
    await recordCommerceAudit(
      transaction,
      actor.user.id,
      "commerce.publish",
      "commerce_policy",
      row.id,
      version,
    );
    return { id: row.id, version };
  });
}
/** Published revisions only. Save Draft never changes public pricing or legal pointers. */
export async function readPublishedPolicy(database: Reader = getDatabase()) {
  const row = await database.commercePolicy.findUnique({
    where: { key: "checkout" },
    include: {
      publishedRevision: {
        include: { termsSnapshot: true, returnsSnapshot: true },
      },
    },
  });
  const revision = row?.publishedRevision;
  const parsed = policySchema.safeParse(revision?.data);
  if (
    !row?.publishedAt ||
    row.publishedAt.getTime() > Date.now() ||
    !revision ||
    !parsed.success
  )
    return null;
  const terms = cmsSnapshotSchema.safeParse(revision.termsSnapshot?.data);
  const returns = cmsSnapshotSchema.safeParse(revision.returnsSnapshot?.data);
  if (
    !terms.success ||
    terms.data.kind !== "page" ||
    !returns.success ||
    returns.data.kind !== "page"
  )
    return null;
  const current = await database.page.findMany({
    where: {
      id: { in: [parsed.data.termsPageId, parsed.data.returnsPageId] },
      status: "published",
      publishedAt: { lte: new Date() },
    },
    select: { id: true, publishedSnapshotId: true },
  });
  const legalCurrent =
    current.some(
      (page) =>
        page.id === parsed.data.termsPageId &&
        page.publishedSnapshotId === revision.termsSnapshotId,
    ) &&
    current.some(
      (page) =>
        page.id === parsed.data.returnsPageId &&
        page.publishedSnapshotId === revision.returnsSnapshotId,
    );
  return {
    id: row.id,
    revisionId: revision.id,
    data: parsed.data,
    legalCurrent,
    terms: { snapshotId: revision.termsSnapshotId!, data: terms.data },
    returns: { snapshotId: revision.returnsSnapshotId!, data: returns.data },
  };
}
