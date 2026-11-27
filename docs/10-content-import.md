# 10. OPTIONAL admin CSV import/export (not the default content workflow)

**Important change:** CSV or SQL is **not required** to add products or website content. The owner creates and edits real products and images using `/admin/products` and `/admin/media` (see `docs/11-admin-cms-and-media.md`). CSV remains an **optional admin-only bulk-import feature** for a large inventory, not a prerequisite for launch. There is no 'prepare spreadsheet' task blocking product creation.

If the owner later wants bulk loading, an authorized administrator can visit **Admin → Products → Import CSV**, preview changes and validate all rows before confirming. The importer must call the **same** catalog services, validations, media references, inventory movement service, audit log and publication gates used by manual admin forms. A CSV is never imported into production by running an unaudited database script.

## Suggested future CSV format (one row per variant)

| Column | Required | Notes |
|---|---|---|
| `product_slug` | yes | unique per product, lowercase-hyphenated |
| `type` | yes | `book` / `stationery` |
| `title` | yes | |
| `author` | for books | inline-create or match existing name |
| `category` | yes | existing category name/slug; new categories created through admin |
| `extra_categories` | optional | semicolon-separated |
| `tags`, `collections` | optional | semicolon-separated |
| `summary`, `description` | summary yes | editorial content |
| `language`, `isbn`, `pages`, `dimensions` | optional | book metadata |
| `binding`, `paper`, `cover_finish` | optional | book specs |
| `sku` | yes | unique sellable variant |
| `edition`, `format` | for books | `local_premium`, `original_imported`; `paperback`, `hardcover` when applicable |
| `color`, `size` | for stationery | |
| `price_taka` | yes | text decimal e.g. `322.00`; validated into integer poisha on server |
| `compare_at_price_taka` | optional | must be valid vs selling price |
| `opening_stock` | yes for new variants | opening movement, NOT direct update of current stock |
| `availability`, `low_stock_threshold`, `weight_grams` | depends | validated server-side |
| `media_asset_ids` | recommended | choose previously uploaded/admin-managed assets |
| `image_alt` | required for new images | meaningful cover description |
| `is_featured` | optional | |

## Import safeguards

- Permission **admin only** plus 2FA; no staff or customer may import.
- Show preview: new/updated products, variant changes, images, stock delta, affected pages, validation errors. Require confirmation.
- Upsert by SKU and stable product identity; reject duplicate SKUs/ambiguous mappings and conflicts. Existing stock cannot be silently overwritten: import stock changes become explicit movements with audit entries.
- Do not publish automatically unless admin explicitly selects Publish and all publish validations pass.
- Broken/missing media references prevent publish; never import arbitrary remote image URLs without validation.
- Record upload/import batch, row outcomes, audit changes and a safe rollback proposal (not unsafe automatic deletion when orders already exist).
- Test repeated import, partial failure, stock invariants, invalid pricing, non-admin denial, and historical order snapshot integrity.

**For a new owner or a small catalog, use the admin forms, not this file.**
