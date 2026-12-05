"use client";
import { useState } from "react";
import Link from "next/link";
import { useShopping } from "./shopping-provider";
import { Button } from "../ui/button";
export function ShoppingControls({
  productId,
  title,
  variantId,
  available = true,
  needsOption = false,
  href,
  allowFavorite = true,
  quantityInput = false,
}: {
  productId: string;
  title: string;
  variantId?: string;
  available?: boolean;
  needsOption?: boolean;
  href: string;
  allowFavorite?: boolean;
  quantityInput?: boolean;
}) {
  const shopping = useShopping();
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState("1");
  if (!shopping?.enabled) return null;
  const saved =
    shopping.state?.favorites.some((item) => item.productId === productId) ??
    false;
  return (
    <div className="form-stack shopping-controls">
      <div className="shopping-actions">
        {quantityInput && variantId && available && (
          <label className="quantity-field">
            <span className="sr-only">Quantity for {title}</span>
            <input
              className="control"
              type="number"
              min="1"
              max="10"
              step="1"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              disabled={shopping.pending}
            />
          </label>
        )}
        {needsOption ? (
          <Link
            href={href}
            prefetch={false}
            className="button"
            data-variant="primary"
          >
            Choose options
          </Link>
        ) : (
          <Button
            disabled={!variantId || !available || shopping.pending}
            onClick={async (event) => {
              const trigger = event.currentTarget;
              setError("");
              try {
                await shopping.mutate("add", {
                  variantId,
                  quantity: Number(quantity),
                });
                shopping.openCart(trigger);
              } catch (failure) {
                setError(
                  failure instanceof Error
                    ? failure.message
                    : "Please try again.",
                );
              }
            }}
          >
            Add to cart
          </Button>
        )}
        {allowFavorite && (
          <Button
            variant="outline"
            aria-pressed={saved}
            aria-label={
              (saved ? "Remove " : "Save ") +
              title +
              (saved ? " from favorites" : " to favorites")
            }
            disabled={shopping.pending}
            onClick={async () => {
              setError("");
              try {
                await shopping.mutate(
                  saved ? "favorite-remove" : "favorite-save",
                  {
                    productId,
                    ...(!saved ? { variantId: variantId ?? null } : {}),
                  },
                );
              } catch (failure) {
                setError(
                  failure instanceof Error
                    ? failure.message
                    : "Please try again.",
                );
              }
            }}
          >
            <svg
              className="ui-icon"
              viewBox="0 0 24 24"
              fill={saved ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="M12 21S2 15 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 7-10 13-10 13Z" />
            </svg>
            <span className="sr-only">Favorites</span>
          </Button>
        )}
      </div>
      {allowFavorite &&
        quantityInput &&
        saved &&
        variantId &&
        shopping.state?.favorites.find((item) => item.productId === productId)
          ?.variantId !== variantId && (
          <Button
            variant="outline"
            disabled={shopping.pending}
            onClick={async () => {
              try {
                await shopping.mutate("favorite-save", {
                  productId,
                  variantId,
                });
              } catch (failure) {
                setError(
                  failure instanceof Error
                    ? failure.message
                    : "Please try again.",
                );
              }
            }}
          >
            Save this option to favorites
          </Button>
        )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
