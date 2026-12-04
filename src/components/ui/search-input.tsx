"use client";
import { useRef, useState } from "react";
import { Button } from "./button";
import { Dialog } from "./dialog";
import { Input } from "./form-controls";
export function SearchInput({
  id,
  defaultValue = "",
  label = "Search catalog",
}: {
  id: string;
  defaultValue?: string;
  label?: string;
}) {
  return (
    <form
      role="search"
      aria-label={label}
      method="get"
      action="/search"
      className="search-form"
    >
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <Input
        id={id}
        name="q"
        type="search"
        maxLength={200}
        defaultValue={defaultValue}
        placeholder="Title, author or ISBN"
      />
      <Button type="submit">Search</Button>
    </form>
  );
}

export function HeaderSearch() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Button
        ref={trigger}
        variant="ghost"
        className="icon-button"
        aria-label="Search catalog"
        onClick={() => setOpen(true)}
      >
        <svg
          className="ui-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="m16 16 5 5" />
        </svg>
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Search catalog"
        returnFocusRef={trigger}
      >
        <div
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              setOpen(false);
            }
          }}
        >
          <SearchInput id="header-search" />
        </div>
      </Dialog>
    </>
  );
}
