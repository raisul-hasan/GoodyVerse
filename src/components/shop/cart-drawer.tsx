"use client";
import Link from "next/link";
import { Drawer } from "../ui/drawer";
import { useShopping } from "./shopping-provider";
import { CartView } from "./cart-view";
export function CartDrawer() {
  const shopping = useShopping();
  if (!shopping?.enabled) return null;
  return (
    <Drawer
      open={shopping.drawerOpen}
      onOpenChange={shopping.setDrawerOpen}
      title="Your cart"
      returnFocusRef={shopping.cartReturnFocusRef}
    >
      <div className="form-stack">
        <CartView compact />
        <Link
          href="/cart"
          prefetch={false}
          className="button"
          data-variant="outline"
          onClick={() => shopping.setDrawerOpen(false)}
        >
          View full cart
        </Link>
      </div>
    </Drawer>
  );
}
