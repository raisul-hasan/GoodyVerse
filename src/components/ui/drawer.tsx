"use client";

import type { ComponentProps } from "react";
import { Dialog } from "./dialog";

type DrawerProps = Omit<ComponentProps<typeof Dialog>, "position">;
export function Drawer(props: DrawerProps) {
  return <Dialog {...props} position="right" />;
}
export function BottomSheet(props: DrawerProps) {
  return <Dialog {...props} position="bottom" />;
}
