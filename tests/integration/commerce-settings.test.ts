import { describe, it, expect } from "vitest";
import { randomUUID } from "node:crypto";
import { createAssuredFixture, database } from "./setup";
import {
  commerceLegalFixture,
  commercePolicyFixture,
} from "../helpers/commerce";
import {
  getCommerceEditor,
  saveCommercePolicy,
  publishCommercePolicy,
  readPublishedPolicy,
} from "../../src/server/commerce/settings";
import { emptyPolicyDraft } from "../../src/server/commerce/schemas";
describe("guarded commerce policy revisions", () => {
  it("retains the current public policy until a deliberate complete publication", async () => {
    const { session } = await createAssuredFixture();
    await commercePolicyFixture(database, session.id);
    const before = await readPublishedPolicy(database);
    const editor = await getCommerceEditor(session.id, database);
    const saved = await saveCommercePolicy(
      session.id,
      {
        version: editor.version,
        data: { ...editor.data, codOpenOrderLimit: 7 },
      },
      database,
    );
    expect((await readPublishedPolicy(database))?.revisionId).toBe(
      before?.revisionId,
    );
    expect((await readPublishedPolicy(database))?.data.codOpenOrderLimit).toBe(
      10,
    );
    await publishCommercePolicy(
      session.id,
      { version: saved.version, operation: "publish" },
      database,
    );
    expect((await readPublishedPolicy(database))?.data.codOpenOrderLimit).toBe(
      7,
    );
    expect(
      await database.auditLog.count({
        where: {
          entity: "commerce_policy",
          entityId: saved.id,
          action: "commerce.publish",
        },
      }),
    ).toBeGreaterThan(0);
    await expect(
      database.commercePolicyRevision.update({
        where: { id: before!.revisionId },
        data: { data: { tampered: true } },
      }),
    ).rejects.toThrow();
  });
  it("rejects incomplete publication and stale writes atomically", async () => {
    const { session } = await createAssuredFixture();
    const current = await getCommerceEditor(session.id, database);
    const first = await database.order.findFirst({ select: { id: true } });
    const data = first
      ? { ...current.data, codOpenOrderLimit: null }
      : { ...emptyPolicyDraft };
    const saved = await saveCommercePolicy(
      session.id,
      { version: current.version, data },
      database,
    );
    await expect(
      publishCommercePolicy(
        session.id,
        { version: saved.version, operation: "publish" },
        database,
      ),
    ).rejects.toThrow("Complete every policy field");
    await expect(
      saveCommercePolicy(
        session.id,
        { version: current.version, data },
        database,
      ),
    ).rejects.toThrow("changed");
    const after = await getCommerceEditor(session.id, database);
    expect(after.version).toBe(saved.version);
  });
  it("requires current published legal revisions and fails readiness when a referenced page is unpublished", async () => {
    const { session } = await createAssuredFixture();
    const { data } = await commercePolicyFixture(database, session.id);
    const before = await readPublishedPolicy(database);
    expect(before?.legalCurrent).toBe(true);
    const { getCmsDraft } = await import("../../src/server/cms/admin");
    const { setCmsPublication } =
      await import("../../src/server/cms/publication");
    const legal = await getCmsDraft(
      session.id,
      { kind: "page", id: data.termsPageId },
      database,
    );
    await setCmsPublication(
      session.id,
      {
        kind: "page",
        id: data.termsPageId,
        version: legal.version,
        operation: "archive",
      },
      database,
    );
    expect((await readPublishedPolicy(database))?.legalCurrent).toBe(false);
    const editor = await getCommerceEditor(session.id, database);
    await expect(
      publishCommercePolicy(
        session.id,
        { version: editor.version, operation: "publish" },
        database,
      ),
    ).rejects.toThrow("Publish the selected policy page");
    expect((await readPublishedPolicy(database))?.revisionId).toBe(
      before?.revisionId,
    );
  });
  it("denies guest, staff and revoked administrators before changing data", async () => {
    const actor = await createAssuredFixture();
    const legal = await commerceLegalFixture(database, actor.session.id);
    const editor = await getCommerceEditor(actor.session.id, database);
    for (const role of ["staff", "customer"] as const) {
      await database.user.update({
        where: { id: actor.actor.id },
        data: { role },
      });
      await expect(
        getCommerceEditor(actor.session.id, database),
      ).rejects.toThrow();
      await expect(
        saveCommercePolicy(
          actor.session.id,
          { version: editor.version, data: { ...editor.data, ...legal } },
          database,
        ),
      ).rejects.toThrow();
      await expect(
        publishCommercePolicy(
          actor.session.id,
          { version: editor.version, operation: "unpublish" },
          database,
        ),
      ).rejects.toThrow();
    }
    await database.user.update({
      where: { id: actor.actor.id },
      data: { role: "admin", status: "blocked" },
    });
    await expect(
      getCommerceEditor(actor.session.id, database),
    ).rejects.toThrow();
    await expect(getCommerceEditor(randomUUID(), database)).rejects.toThrow();
  });
});
