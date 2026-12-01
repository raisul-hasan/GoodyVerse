"use client";

import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";
import { Button } from "./button";

export function Dialog({
  open,
  onOpenChange,
  title,
  children,
  position,
  returnFocusRef,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  position?: "right" | "bottom";
  returnFocusRef?: RefObject<HTMLElement | null>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      const trigger = returnFocusRef?.current ?? document.activeElement;
      previousFocus.current = trigger instanceof HTMLElement ? trigger : null;
      dialog.showModal();
    }
    if (!open && dialog.open) dialog.close();
  }, [open, returnFocusRef]);
  return (
    <dialog
      ref={ref}
      className="dialog"
      data-position={position}
      aria-labelledby={titleId}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onOpenChange(false);
      }}
      onClose={(event) => {
        if (event.target !== event.currentTarget) return;
        previousFocus.current?.focus({ preventScroll: true });
        onOpenChange(false);
      }}
    >
      <div className="dialog-heading">
        <h2 id={titleId}>{title}</h2>
        <Button
          variant="ghost"
          onClick={() => onOpenChange(false)}
          aria-label={`Close ${title}`}
        >
          Close
        </Button>
      </div>
      {children}
    </dialog>
  );
}
