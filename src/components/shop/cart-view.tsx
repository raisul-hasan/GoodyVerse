"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useShopping } from "./shopping-provider";
import { Button } from "../ui/button";
import { ImageWithFallback } from "../ui/image-with-fallback";
import { formatMoney } from "@/lib/money";
export function CartView({ compact = false }: { compact?: boolean }) {
  const shopping = useShopping();
  return <CartContents key={shopping?.viewerVersion ?? 0} compact={compact} />;
}
function CartContents({ compact }: { compact: boolean }) {
  const shopping = useShopping();
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [draftVersion, setDraftVersion] = useState<number | null>(null);
  const [failure, setFailure] = useState("");
  if (!shopping?.enabled)
    return <p role="status">Shopping is temporarily unavailable.</p>;
  const { state, pending } = shopping;
  if (!state)
    return (
      <div className="form-stack">
        <p role={shopping.error ? "alert" : "status"}>
          {shopping.error || "Loading your cart…"}
        </p>
        {shopping.error && (
          <Button onClick={() => void shopping.refresh()}>Try again</Button>
        )}
      </div>
    );
  async function update(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!shopping || !state) return;
    setFailure("");
    try {
      await shopping.mutate("update", {
        expectedVersion: draftVersion ?? state.cartVersion,
        items: state.cart.map((line) => ({
          variantId: line.variantId,
          quantity: Number(quantities[line.variantId] ?? line.quantity),
        })),
      });
      setQuantities({});
      setDraftVersion(null);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Please try again.");
    }
  }
  return (
    <div className="form-stack">
      <p role="status" className="cart-unit-count">
        {state.units} {state.units === 1 ? "item" : "items"} in cart
      </p>
      {state.notice && <p role="status">{state.notice}</p>}
      {state.pendingMerge && (
        <div className="panel form-stack">
          <p>
            Your guest items are safe and still need to be brought into your
            account.
          </p>
          <Button
            disabled={pending}
            onClick={async () => {
              try {
                await shopping.mutate("merge");
              } catch (error) {
                setFailure(
                  error instanceof Error ? error.message : "Please retry.",
                );
              }
            }}
          >
            Retry guest merge
          </Button>
        </div>
      )}
      {state.cart.length ? (
        <div className={compact ? "form-stack" : "cart-layout"}>
          <form
            onSubmit={update}
            aria-label={compact ? "Cart summary" : "Cart items"}
            className="form-stack"
          >
            <ul className="cart-lines">
              {state.cart.map((line) => (
                <li key={line.variantId} className="cart-line">
                  {line.product?.image && (
                    <div className="cart-cover">
                      <ImageWithFallback
                        src={`/api/media/${line.product.image.id}?rendition=360`}
                        alt={line.product.image.alt}
                        width={line.product.image.width}
                        height={line.product.image.height}
                        cover
                        stationery={line.product.type === "stationery"}
                      />
                    </div>
                  )}
                  <div className="form-stack cart-line-info">
                    <div>
                      {line.product ? (
                        <Link
                          href={`/product/${line.product.slug}`}
                          prefetch={false}
                          onClick={() => shopping.setDrawerOpen(false)}
                        >
                          {line.product.title}
                        </Link>
                      ) : (
                        <strong>Unavailable item</strong>
                      )}
                      {line.variant && (
                        <p className="form-hint">{line.variant.label}</p>
                      )}
                    </div>
                    <p>
                      {line.unitPricePoisha === null
                        ? "This item is no longer published."
                        : formatMoney(line.unitPricePoisha) + " each"}
                    </p>
                    {line.priceChanged && (
                      <p className="form-hint">
                        The price changed. Review it and update your cart to
                        acknowledge it.
                      </p>
                    )}
                    {line.issue && (
                      <p className="form-error">
                        {line.issue === "quantity"
                          ? `Only ${line.maxQuantity} can currently be added. Update the quantity.`
                          : line.issue === "pre-order"
                            ? "Pre-order purchasing is not available yet."
                            : "This item is currently unavailable. It is excluded from the subtotal."}
                      </p>
                    )}
                    {!compact ? (
                      <label className="quantity-field">
                        <span>Quantity</span>
                        <input
                          aria-label={`Quantity for ${line.product?.title ?? "unavailable item"}`}
                          className="control"
                          type="number"
                          min="1"
                          max="10"
                          step="1"
                          required
                          disabled={pending}
                          value={quantities[line.variantId] ?? line.quantity}
                          onChange={(event) => {
                            setDraftVersion((old) => old ?? state.cartVersion);
                            setQuantities((old) => ({
                              ...old,
                              [line.variantId]: event.target.value,
                            }));
                          }}
                        />
                      </label>
                    ) : (
                      <p className="form-hint">Quantity: {line.quantity}</p>
                    )}
                  </div>
                  <div className="cart-line-total form-stack">
                    <p>
                      {line.lineTotalPoisha === null
                        ? "Excluded"
                        : formatMoney(line.lineTotalPoisha)}
                    </p>
                    <Button
                      variant="ghost"
                      disabled={pending}
                      aria-label={`Remove ${line.product?.title ?? "unavailable item"} from cart`}
                      onClick={async () => {
                        setFailure("");
                        try {
                          await shopping.mutate("remove", {
                            variantId: line.variantId,
                            expectedVersion: state.cartVersion,
                          });
                          setQuantities({});
                          setDraftVersion(null);
                        } catch (error) {
                          setFailure(
                            error instanceof Error
                              ? error.message
                              : "Please try again.",
                          );
                        }
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
            {!compact && (
              <Button type="submit" loading={pending}>
                Update cart
              </Button>
            )}
          </form>
          <aside
            className="panel form-stack cart-summary"
            aria-label="Cart subtotal"
          >
            <h2>Cart summary</h2>
            {shopping.vatNotice && (
              <p className="form-hint">{shopping.vatNotice}</p>
            )}
            <dl className="product-specifications">
              <div>
                <dt>Available items subtotal</dt>
                <dd className="cart-subtotal">
                  {formatMoney(state.subtotalPoisha)}
                </dd>
              </div>
            </dl>
            <p className="form-hint">
              {shopping.checkoutEnabled
                ? "Delivery and any applicable VAT are calculated in the final checkout review."
                : "Checkout is not available yet. This subtotal excludes delivery and promotions."}
            </p>
            {shopping.checkoutEnabled &&
              !state.cart.some((line) => line.issue) && (
                <Link
                  className="button"
                  data-variant="primary"
                  href="/checkout"
                  prefetch={false}
                  onClick={() => shopping.setDrawerOpen(false)}
                >
                  Continue to checkout
                </Link>
              )}
            {state.cart.some((line) => line.issue) && (
              <p>
                Unavailable or invalid quantities are excluded. Review the
                marked items.
              </p>
            )}
          </aside>
        </div>
      ) : (
        <div className="panel form-stack">
          <h2>Your cart is empty</h2>
          <p>
            Explore the published books and stationery to find something you
            like.
          </p>
        </div>
      )}
      {(failure || shopping.error) && (
        <p role="alert" className="form-error">
          {failure || shopping.error}
        </p>
      )}
      {shopping.message && <p role="status">{shopping.message}</p>}
      <Link
        href="/shop"
        prefetch={false}
        onClick={() => shopping.setDrawerOpen(false)}
      >
        Continue shopping
      </Link>
    </div>
  );
}
