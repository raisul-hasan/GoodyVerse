import { z } from "zod";
import { poishaSchema, versionSchema } from "../commerce/schemas";
z.config({ jitless: true });
const place = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .refine((value) => !/\p{Cc}/u.test(value), "Use plain place names.");
export const areaSchema = z.strictObject({
  division: place,
  district: place,
  area: place,
});
export function normalizePlace(value: string) {
  return value.normalize("NFKC").trim().replace(/\s+/g, " ");
}
export function areaIdentity(value: z.infer<typeof areaSchema>) {
  return JSON.stringify(
    [value.division, value.district, value.area].map((part) =>
      normalizePlace(part).toLocaleLowerCase("en-US"),
    ),
  );
}
const areas = z
  .array(areaSchema)
  .max(100)
  .refine(
    (values) => new Set(values.map(areaIdentity)).size === values.length,
    "Choose each delivery area only once.",
  );
export const zoneDraftSchema = z.strictObject({
  name: z.string().trim().min(1).max(120),
  feePoisha: poishaSchema.nullable(),
  minDays: z.number().int().min(0).max(365).nullable(),
  maxDays: z.number().int().min(0).max(365).nullable(),
  codAvailable: z.boolean().nullable(),
  areas,
});
export const zoneSchema = zoneDraftSchema
  .extend({
    feePoisha: poishaSchema,
    minDays: z.number().int().min(0).max(365),
    maxDays: z.number().int().min(0).max(365),
    codAvailable: z.boolean(),
    areas: areas.refine(
      (values) => values.length > 0,
      "Select at least one delivery area.",
    ),
  })
  .refine(
    (value) => value.maxDays >= value.minDays,
    "Maximum delivery days must be at least the minimum.",
  );
export type ZoneDraft = z.infer<typeof zoneDraftSchema>;
export type DeliveryZoneData = z.infer<typeof zoneSchema>;
export const saveZoneSchema = z.strictObject({
  id: z.uuid().optional(),
  version: versionSchema,
  data: zoneDraftSchema,
});
export const publishZoneSchema = z.strictObject({
  id: z.uuid(),
  version: versionSchema,
  operation: z.enum(["publish", "archive"]),
});
export const deliveryChoicesSchema = z
  .strictObject({ division: place.optional(), district: place.optional() })
  .refine(
    (value) => !value.district || Boolean(value.division),
    "Choose a division first.",
  );
