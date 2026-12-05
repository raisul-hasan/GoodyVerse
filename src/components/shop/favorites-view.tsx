"use client";
import { useState } from "react";
import Link from "next/link";
import { useShopping } from "./shopping-provider";
import { ShoppingControls } from "./shopping-controls";
import { Button } from "../ui/button";
import { ImageWithFallback } from "../ui/image-with-fallback";
import { Price } from "./price";
import type { ShoppingProduct } from "@/server/shopping/schemas";
export function SavedProductCard({
  product,
  variantId = null,
  shared = false,
}: {
  product: ShoppingProduct;
  variantId?: string | null;
  shared?: boolean;
}) {
  const chosen = variantId
    ? product.variants.find((option) => option.id === variantId)
    : product.variants.length === 1
      ? product.variants[0]
      : undefined;
  const lowest = product.variants.reduce((a, b) =>
    a.effectivePricePoisha <= b.effectivePricePoisha ? a : b,
  );
  return (
    <article className="product-card">
      <Link
        href={`/product/${product.slug}`}
        prefetch={false}
        className="product-card-cover"
        aria-label={`View ${product.title}`}
      >
        {product.image && (
          <ImageWithFallback
            src={`/api/media/${product.image.id}?rendition=720`}
            alt={product.image.alt}
            width={product.image.width}
            height={product.image.height}
            cover
            stationery={product.type === "stationery"}
          />
        )}
      </Link>
      <div className="product-card-body">
        <h2>
          <Link href={`/product/${product.slug}`} prefetch={false}>
            {product.title}
          </Link>
        </h2>
        {product.variants.length > 1 && (
          <p className="form-hint">Options from</p>
        )}
        <Price {...(chosen ?? lowest)} />
        <ShoppingControls
          productId={product.id}
          title={product.title}
          variantId={chosen?.id}
          available={chosen?.availability === "in_stock" && chosen.stock > 0}
          needsOption={!chosen}
          href={`/product/${product.slug}`}
          allowFavorite={!shared}
        />
      </div>
    </article>
  );
}
export function FavoritesView() {
  const shopping = useShopping();
  return <FavoritesContents key={shopping?.viewerVersion ?? 0} />;
}
function FavoritesContents() {
  const shopping = useShopping();
  const [link, setLink] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  if (!shopping?.enabled)
    return <p role="status">Shopping is temporarily unavailable.</p>;
  const state = shopping.state;
  if (!state)
    return (
      <div className="form-stack">
        <p role={shopping.error ? "alert" : "status"}>
          {shopping.error || "Loading your favorites…"}
        </p>
        {shopping.error && (
          <Button onClick={() => void shopping.refresh()}>Try again</Button>
        )}
      </div>
    );
  return (
    <div className="form-stack">
      <div className="catalog-toolbar">
        <p role="status">
          {state.favorites.length} saved{" "}
          {state.favorites.length === 1 ? "item" : "items"}
        </p>
        <div className="shopping-actions">
          <Button
            variant="outline"
            disabled={shopping.pending || !state.favorites.length}
            onClick={async () => {
              setError("");
              try {
                const reply = await shopping.mutate("share-create");
                setLink(reply.shareLink ?? "");
                setMessage(
                  "Your private share link is ready. Anyone with it can view current published favorites until it expires.",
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
            {state.shareActive ? "Create replacement link" : "Share list"}
          </Button>
          <Button
            disabled={shopping.pending || !state.favorites.length}
            onClick={async (event) => {
              const trigger = event.currentTarget;
              setError("");
              try {
                await shopping.mutate("add-favorites");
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
            Add all to cart
          </Button>
        </div>
      </div>
      {state.pendingMerge && (
        <div className="panel">
          <p>
            Your guest lists are safe and still need to be brought into your
            account.
          </p>
          <Button
            disabled={shopping.pending}
            onClick={async () => {
              try {
                await shopping.mutate("merge");
              } catch (failure) {
                setError(
                  failure instanceof Error ? failure.message : "Please retry.",
                );
              }
            }}
          >
            Retry guest merge
          </Button>
        </div>
      )}
      {state.shareActive && (
        <section className="panel form-stack" aria-label="Sharing controls">
          <p>
            Sharing is active until{" "}
            {state.shareExpiresAt
              ? new Date(state.shareExpiresAt).toLocaleString("en-GB", {
                  timeZone: "Asia/Dhaka",
                })
              : "the link expires"}
            . Creating a replacement revokes the previous link.
          </p>
          {link && (
            <>
              <label>
                Private shared favorites link
                <input className="control" readOnly value={link} />
              </label>
              <Button
                variant="outline"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(link);
                    setMessage("Share link copied.");
                  } catch {
                    setMessage(
                      "Select and copy the private link from the field.",
                    );
                  }
                }}
              >
                Copy share link
              </Button>
            </>
          )}
          <Button
            variant="outline"
            disabled={shopping.pending}
            onClick={async () => {
              try {
                await shopping.mutate("share-revoke");
                setLink("");
                setMessage("Sharing stopped. The old link no longer works.");
              } catch (failure) {
                setError(
                  failure instanceof Error
                    ? failure.message
                    : "Please try again.",
                );
              }
            }}
          >
            Stop sharing
          </Button>
        </section>
      )}
      {message && <p role="status">{message}</p>}
      {(error || shopping.error) && (
        <p role="alert" className="form-error">
          {error || shopping.error}
        </p>
      )}
      {state.favorites.length ? (
        <div className="product-grid catalog-product-grid favorites-grid">
          {state.favorites.map((item) =>
            item.product ? (
              <SavedProductCard
                key={item.productId}
                product={item.product}
                variantId={item.variantId}
              />
            ) : (
              <article className="panel form-stack" key={item.productId}>
                <h2>Unavailable saved item</h2>
                <p>This product is no longer published.</p>
                <Button
                  variant="outline"
                  disabled={shopping.pending}
                  onClick={async () => {
                    try {
                      await shopping.mutate("favorite-remove", {
                        productId: item.productId,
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
                  Remove unavailable favorite
                </Button>
              </article>
            ),
          )}
        </div>
      ) : (
        <section className="panel form-stack">
          <h2>No favorites yet</h2>
          <p>Save a published book or stationery item to find it here later.</p>
          <Link href="/shop" prefetch={false}>
            Explore the shop
          </Link>
        </section>
      )}
    </div>
  );
}
