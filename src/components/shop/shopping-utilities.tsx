"use client";
import { useId } from "react";
import Link from "next/link";
import { useShopping } from "./shopping-provider";
import { Button } from "../ui/button";
export function ShoppingUtilities({ kind }: { kind: "favorites" | "cart" }) {
  const shopping = useShopping();
  const id = useId();
  if (!shopping?.enabled) return null;
  return (
    <>
      {kind === "favorites" && (
        <Link
          href="/favorites"
          prefetch={false}
          className="button icon-button header-favorites"
          data-variant="ghost"
          aria-label="Your favorites"
        >
          <svg
            className="ui-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <path d="M12 21S2 15 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 7-10 13-10 13Z" />
          </svg>
          {shopping.state && (
            <span className="shopping-count" aria-hidden="true">
              {shopping.state.favorites.length}
            </span>
          )}
        </Link>
      )}
      {kind === "cart" && (
        <>
          <Button
            variant="ghost"
            className="icon-button cart-trigger"
            aria-label="Your cart"
            aria-describedby={id}
            aria-haspopup="dialog"
            aria-expanded={shopping.drawerOpen}
            onClick={(event) => shopping.openCart(event.currentTarget)}
          >
            <svg
              className="ui-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="M2 3h3l3 12h11l3-9H6M9 19h1m8 0h1" />
            </svg>
            {shopping.state && (
              <span className="shopping-count" aria-hidden="true">
                {shopping.state.units}
              </span>
            )}
          </Button>
          <span id={id} className="sr-only">
            {shopping.state
              ? `${shopping.state.units} items in cart`
              : "Open your cart"}
          </span>
        </>
      )}
    </>
  );
}
