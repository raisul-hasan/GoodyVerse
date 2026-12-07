"use client";

import { useId, useRef, useState, type ReactNode } from "react";

type TabItem = Readonly<{
  id: string;
  label: string;
  content: ReactNode;
  disabled?: boolean;
}>;
export function Tabs({
  items,
  label,
  selectedId,
  onSelectedIdChange,
}: {
  items: readonly TabItem[];
  label: string;
  selectedId?: string;
  onSelectedIdChange?: (id: string) => void;
}) {
  const prefix = useId();
  const [selected, setSelected] = useState(
    items.find((item) => !item.disabled)?.id,
  );
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const currentId = selectedId ?? selected;
  const activeId = items.some((item) => item.id === currentId && !item.disabled)
    ? currentId
    : items.find((item) => !item.disabled)?.id;
  function select(id: string) {
    if (selectedId === undefined) setSelected(id);
    onSelectedIdChange?.(id);
  }
  return (
    <div>
      <div role="tablist" aria-label={label} className="tabs-list">
        {items.map((item, index) => (
          <button
            key={item.id}
            ref={(element) => {
              refs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`${prefix}-${item.id}-tab`}
            aria-controls={`${prefix}-${item.id}-panel`}
            aria-selected={activeId === item.id}
            disabled={item.disabled}
            tabIndex={activeId === item.id ? 0 : -1}
            onClick={() => select(item.id)}
            onKeyDown={(event) => {
              if (
                !["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)
              )
                return;
              event.preventDefault();
              const enabled = items
                .map((tab, tabIndex) => (!tab.disabled ? tabIndex : -1))
                .filter((tabIndex) => tabIndex >= 0);
              const current = enabled.indexOf(index);
              const next =
                event.key === "Home"
                  ? enabled[0]
                  : event.key === "End"
                    ? enabled.at(-1)
                    : enabled[
                        (current +
                          (event.key === "ArrowLeft" ? -1 : 1) +
                          enabled.length) %
                          enabled.length
                      ];
              if (next === undefined) return;
              select(items[next].id);
              refs.current[next]?.focus();
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          role="tabpanel"
          id={`${prefix}-${item.id}-panel`}
          aria-labelledby={`${prefix}-${item.id}-tab`}
          hidden={activeId !== item.id}
          tabIndex={0}
          className="tab-panel"
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
