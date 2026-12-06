import { describe, it, expect } from "vitest";
import { randomUUID } from "node:crypto";
import { createAssuredFixture, database } from "./setup";
import { commerceZoneFixture } from "../helpers/commerce";
import {
  getDeliveryEditor,
  saveDeliveryZone,
  publishDeliveryZone,
} from "../../src/server/delivery/admin";
import {
  readDeliveryChoices,
  readPublishedDeliveryArea,
} from "../../src/server/delivery/public";
describe("guarded delivery publication and projections", () => {
  it("keeps changed fees and areas private until publication, then archives without deleting history", async () => {
    const { session } = await createAssuredFixture();
    const zone = await commerceZoneFixture(database, session.id);
    const area = await database.deliveryArea.findFirstOrThrow({
      where: { zoneId: zone.id, isActive: true },
    });
    const before = await readPublishedDeliveryArea(area.id, database);
    const editor = await getDeliveryEditor(session.id, zone.id, database);
    const changed = await saveDeliveryZone(
      session.id,
      {
        id: zone.id,
        version: editor.version,
        data: { ...editor.data, feePoisha: 9000 },
      },
      database,
    );
    expect(
      (await readPublishedDeliveryArea(area.id, database)).data.feePoisha,
    ).toBe(6000);
    const published = await publishDeliveryZone(
      session.id,
      { ...changed, operation: "publish" },
      database,
    );
    expect(
      (await readPublishedDeliveryArea(area.id, database)).data.feePoisha,
    ).toBe(9000);
    await expect(
      database.deliveryZoneRevision.update({
        where: { id: before.revisionId },
        data: { data: { tampered: true } },
      }),
    ).rejects.toThrow();
    await publishDeliveryZone(
      session.id,
      { ...published, operation: "archive" },
      database,
    );
    await expect(readPublishedDeliveryArea(area.id, database)).rejects.toThrow(
      "no longer available",
    );
    expect(
      await database.deliveryArea.findUnique({ where: { id: area.id } }),
    ).not.toBeNull();
    expect(
      await database.deliveryZoneRevision.count({ where: { zoneId: zone.id } }),
    ).toBe(2);
  });
  it("permits exactly one overlapping published assignment and rolls back the losing projection", async () => {
    const { session } = await createAssuredFixture();
    const data = {
      name: "Overlap fixture",
      feePoisha: 100,
      minDays: 0,
      maxDays: 1,
      codAvailable: true,
      areas: [
        {
          division: "Overlap " + randomUUID(),
          district: "Fixture district",
          area: "Fixture area",
        },
      ],
    };
    const first = await saveDeliveryZone(
      session.id,
      { version: 0, data },
      database,
    );
    const second = await saveDeliveryZone(
      session.id,
      { version: 0, data: { ...data, name: "Other fixture" } },
      database,
    );
    const results = await Promise.allSettled(
      [first, second].map((zone) =>
        publishDeliveryZone(
          session.id,
          { ...zone, operation: "publish" },
          database,
        ),
      ),
    );
    expect(
      results.filter((result) => result.status === "fulfilled"),
    ).toHaveLength(1);
    expect(
      await database.deliveryArea.count({
        where: { zoneId: { in: [first.id, second.id] }, isActive: true },
      }),
    ).toBe(1);
  });
  it("returns only published geography and denies staff publication", async () => {
    const actor = await createAssuredFixture();
    const zone = await commerceZoneFixture(database, actor.session.id);
    const [area] = zone.data.areas;
    const choices = await readDeliveryChoices(
      { division: area.division, district: area.district },
      database,
    );
    expect(choices.areas).toHaveLength(1);
    const editor = await getDeliveryEditor(actor.session.id, zone.id, database);
    const saved = await saveDeliveryZone(
      actor.session.id,
      {
        id: zone.id,
        version: editor.version,
        data: {
          ...editor.data,
          areas: [{ ...area, area: "Private replacement" }],
        },
      },
      database,
    );
    expect(
      (
        await readDeliveryChoices(
          { division: area.division, district: area.district },
          database,
        )
      ).areas[0].name,
    ).toBe(area.area);
    await database.user.update({
      where: { id: actor.actor.id },
      data: { role: "staff" },
    });
    await expect(
      publishDeliveryZone(
        actor.session.id,
        { ...saved, operation: "publish" },
        database,
      ),
    ).rejects.toThrow();
    await expect(
      getDeliveryEditor(actor.session.id, zone.id, database),
    ).rejects.toThrow();
  });
});
