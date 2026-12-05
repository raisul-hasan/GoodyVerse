"use client";
import { useEffect, useRef, useState } from "react";
import { requestShopping } from "@/server/shopping/client";
import type { ShoppingProduct } from "@/server/shopping/schemas";
import { SavedProductCard } from "./favorites-view";
export function SharedFavoritesView() {
  const proof = useRef("");
  const [products, setProducts] = useState<ShoppingProduct[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const fragment = window.location.hash.slice(1);
    if (fragment) proof.current = fragment;
    window.history.replaceState(null, "", window.location.pathname);
    let active = true;
    async function load() {
      try {
        const reply = await requestShopping("shared-read", {
          token: proof.current,
        });
        if (active) setProducts(reply.shared ?? []);
      } catch {
        if (active)
          setError(
            "This shared list is unavailable or has expired. Reopen a current link from its owner.",
          );
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);
  if (error) return <p role="alert">{error}</p>;
  if (products === null) return <p role="status">Loading shared favorites…</p>;
  return (
    <div className="form-stack">
      <p role="status">
        {products.length} published {products.length === 1 ? "item" : "items"}{" "}
        in this read-only list.
      </p>
      {products.length ? (
        <div className="product-grid catalog-product-grid favorites-grid">
          {products.map((product) => (
            <SavedProductCard key={product.id} product={product} shared />
          ))}
        </div>
      ) : (
        <p>No published items are currently available in this shared list.</p>
      )}
    </div>
  );
}
