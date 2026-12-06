import { describe, it, expect } from "vitest";
import { database } from "./setup";
import { commerceCheckoutFixture } from "../helpers/commerce";
import { shoppingCustomerFixture } from "../helpers/shopping";
import {
  saveAddress,
  changeAddress,
  listAddresses,
} from "../../src/server/addresses/service";
describe("owned customer address book", () => {
  it("persists and edits only an owned address; defaults are unique and archival preserves history", async () => {
    const f = await commerceCheckoutFixture(database),
      owner = await shoppingCustomerFixture(database),
      other = await shoppingCustomerFixture(database);
    const fields = {
      version: 0,
      label: "Technical home",
      recipientName: f.input.contact.name,
      phone: f.input.contact.phone,
      addressLine: f.input.address.addressLine,
      postalCode: "1200",
      areaId: f.area.id,
      isDefault: false,
    };
    const first = await saveAddress(owner, fields, database),
      second = await saveAddress(
        owner,
        { ...fields, label: "Technical office" },
        database,
      );
    await expect(
      saveAddress(other, { ...fields, id: first.id }, database),
    ).rejects.toThrow("unavailable");
    await expect(
      changeAddress(other, { ...first, operation: "archive" }, database),
    ).rejects.toThrow("unavailable");
    expect(await listAddresses(other, database)).toEqual([]);
    const changed = await Promise.allSettled(
      [first, second].map((row) =>
        changeAddress(owner, { ...row, operation: "default" }, database),
      ),
    );
    expect(
      changed.filter((value) => value.status === "fulfilled").length,
    ).toBeGreaterThan(0);
    expect(
      await database.customerAddress.count({
        where: { userId: owner.userId, archivedAt: null, isDefault: true },
      }),
    ).toBe(1);
    const rows = await listAddresses(owner, database),
      selected = rows.find((row) => row.isDefault)!;
    await expect(
      saveAddress(
        owner,
        { ...fields, id: selected.id, version: selected.version - 1 },
        database,
      ),
    ).rejects.toThrow();
    const edited = await saveAddress(
      owner,
      {
        ...fields,
        id: selected.id,
        version: selected.version,
        label: "Edited fixture",
        isDefault: true,
      },
      database,
    );
    await changeAddress(owner, { ...edited, operation: "archive" }, database);
    const preserved = await database.customerAddress.findUniqueOrThrow({
      where: { id: edited.id },
    });
    expect(!!preserved.archivedAt).toBe(true);
    expect(preserved.isDefault).toBe(false);
    expect(await listAddresses(owner, database)).toHaveLength(1);
    expect(
      await database.auditLog.count({
        where: { entityId: edited.id, action: "customer.address.archived" },
      }),
    ).toBe(1);
    await database.user.update({
      where: { id: owner.userId },
      data: { status: "blocked" },
    });
    await expect(listAddresses(owner, database)).rejects.toThrow(
      "Sign in again",
    );
  });
  it("enforces the twenty-address cap during simultaneous additions", async () => {
    const f = await commerceCheckoutFixture(database),
      owner = await shoppingCustomerFixture(database);
    const fields = {
      version: 0,
      label: "Technical saved address",
      recipientName: f.input.contact.name,
      phone: f.input.contact.phone,
      addressLine: f.input.address.addressLine,
      postalCode: "",
      areaId: f.area.id,
      isDefault: false,
    };
    for (let index = 0; index < 19; index++)
      await saveAddress(
        owner,
        { ...fields, label: `Fixture ${index}` },
        database,
      );
    const result = await Promise.allSettled(
      ["A", "B"].map((label) =>
        saveAddress(owner, { ...fields, label }, database),
      ),
    );
    expect(result.filter((value) => value.status === "fulfilled")).toHaveLength(
      1,
    );
    expect(result.filter((value) => value.status === "rejected")).toHaveLength(
      1,
    );
    expect(await listAddresses(owner, database)).toHaveLength(20);
  });
});
