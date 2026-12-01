import { requireAdminPage } from "@/server/auth/admin-session";
import { listInventory } from "@/server/inventory/service";
import { InventoryForm } from "@/components/admin/inventory-form";
import { formatDhakaDateTime } from "@/lib/dates";
export default async function InventoryPage() {
  const actor = await requireAdminPage("inventory.read");
  const variants = await listInventory(actor.session.id);
  return (
    <section className="form-stack">
      <header>
        <p className="eyebrow">Stock ledger</p>
        <h1>Inventory</h1>
        <p>Record receipts, opening quantities, corrections and write-offs.</p>
      </header>
      <InventoryForm
        variants={variants.map((variant) => ({
          id: variant.id,
          sku: variant.sku,
          stock: variant.stock,
          productTitle: variant.product.title,
        }))}
      />
      <h2>Recent movements</h2>
      {variants.map((variant) => (
        <section key={variant.id} className="editor-card form-stack">
          <h3>
            {variant.sku} — {variant.product.title || "Untitled draft"}
          </h3>
          <p>Current stock: {variant.stock}</p>
          {variant.movements.length ? (
            <ul className="activity-list">
              {variant.movements.map((movement) => (
                <li key={movement.id}>
                  <span>
                    {movement.delta > 0 ? "+" : ""}
                    {movement.delta} · {movement.reason}
                  </span>
                  <span>{movement.note}</span>
                  <time dateTime={movement.createdAt.toISOString()}>
                    {formatDhakaDateTime(movement.createdAt)}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <p className="form-hint">No movements recorded for this variant.</p>
          )}
        </section>
      ))}
      {variants.length > 0 && (
        <p className="form-hint">
          Showing the most recently updated {variants.length} variants, up to
          200, with ten recent movements each.
        </p>
      )}
    </section>
  );
}
