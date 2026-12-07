"use client";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { isAdminPath } from "@/lib/admin-navigation";
/** Presentation only. Server page and action guards still authorize administration. */
export function AdminPublicChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return pathname && isAdminPath(pathname) ? null : children;
}
