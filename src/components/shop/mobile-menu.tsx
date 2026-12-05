"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "../ui/button";
import { Drawer } from "../ui/drawer";
import type { NavigationLink } from "./header";
export function NavigationList({
  items,
  parentId = null,
  onNavigate,
}: {
  items: readonly NavigationLink[];
  parentId?: string | null;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const children = items.filter((item) => (item.parentId ?? null) === parentId);
  if (!children.length) return null;
  return (
    <ul className="navigation-list">
      {children.map((item) => (
        <li key={item.id ?? item.href}>
          <Link
            prefetch={false}
            href={item.href}
            onClick={onNavigate}
            aria-current={
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(`${item.href}/`))
                ? "page"
                : undefined
            }
          >
            {item.label}
          </Link>
          {item.id && (
            <NavigationList
              items={items}
              parentId={item.id}
              onNavigate={onNavigate}
            />
          )}
        </li>
      ))}
    </ul>
  );
}
export function MobileMenu({
  items,
  accountAvailable = false,
}: {
  items: readonly NavigationLink[];
  accountAvailable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <div className="mobile-navigation">
      <Button variant="outline" ref={trigger} onClick={() => setOpen(true)}>
        Menu
      </Button>
      <Drawer
        open={open}
        onOpenChange={setOpen}
        title="Shop menu"
        returnFocusRef={trigger}
      >
        <nav aria-label="Mobile navigation">
          <NavigationList items={items} onNavigate={() => setOpen(false)} />
          {accountAvailable && (
            <Link
              prefetch={false}
              href="/account"
              onClick={() => setOpen(false)}
              className="button"
              data-variant="outline"
            >
              Your account
            </Link>
          )}
        </nav>
      </Drawer>
    </div>
  );
}
