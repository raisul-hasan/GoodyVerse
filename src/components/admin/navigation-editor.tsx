"use client";
import { useId } from "react";
import type { CmsSaveInput } from "@/server/cms/schemas";
import { Button } from "../ui/button";
import { Input, Select, Checkbox } from "../ui/form-controls";
import { FormField } from "../ui/form-field";
type Menu = Extract<CmsSaveInput, { kind: "navigation" }>;
export function NavigationEditor({
  value,
  onChange,
}: {
  value: Menu;
  onChange: (menu: Menu) => void;
}) {
  const prefix = useId();
  function change(index: number, patch: Partial<Menu["items"][number]>) {
    onChange({
      ...value,
      items: value.items.map((item, position) =>
        position === index ? { ...item, ...patch } : item,
      ),
    });
  }
  function move(index: number, offset: number) {
    const items = [...value.items];
    [items[index], items[index + offset]] = [
      items[index + offset],
      items[index],
    ];
    onChange({ ...value, items });
  }
  return (
    <div className="form-stack">
      <FormField id={prefix + "-key"} label="Menu location">
        <Select
          id={prefix + "-key"}
          value={value.key}
          disabled={Boolean(value.id)}
          onChange={(event) =>
            onChange({
              ...value,
              key:
                event.target.value === "mobile"
                  ? "mobile"
                  : event.target.value === "footer"
                    ? "footer"
                    : "header",
            })
          }
        >
          <option value="header">Header</option>
          <option value="mobile">Mobile</option>
          <option value="footer">Footer</option>
        </Select>
      </FormField>
      <FormField id={prefix + "-name"} label="Menu name">
        <Input
          id={prefix + "-name"}
          value={value.name}
          maxLength={250}
          onChange={(event) => onChange({ ...value, name: event.target.value })}
        />
      </FormField>
      <p className="form-hint">
        Links use internal shop paths, such as /shop. Save new links before
        choosing them as parents. Removing a link retains its history.
      </p>
      {value.items.map((item, index) => (
        <fieldset
          className="editor-card form-stack"
          key={item.id ?? "new-" + index}
        >
          <legend>Menu link {index + 1}</legend>
          <FormField id={prefix + index + "-label"} label="Link label">
            <Input
              id={prefix + index + "-label"}
              maxLength={100}
              value={item.label}
              onChange={(event) => change(index, { label: event.target.value })}
            />
          </FormField>
          <FormField id={prefix + index + "-href"} label="Link destination">
            <Input
              id={prefix + index + "-href"}
              maxLength={2048}
              value={item.href}
              onChange={(event) => change(index, { href: event.target.value })}
            />
          </FormField>
          <FormField id={prefix + index + "-parent"} label="Parent link">
            <Select
              id={prefix + index + "-parent"}
              value={item.parentId ?? ""}
              onChange={(event) =>
                change(index, { parentId: event.target.value || null })
              }
            >
              <option value="">Top level</option>
              {value.items
                .filter((parent) => parent.id && parent.id !== item.id)
                .map((parent) => (
                  <option value={parent.id} key={parent.id}>
                    {parent.label || "Unnamed saved link"}
                  </option>
                ))}
            </Select>
          </FormField>
          <Checkbox
            label="Visible link"
            checked={item.isActive}
            onChange={(event) =>
              change(index, { isActive: event.target.checked })
            }
          />
          <div className="button-row">
            <Button
              variant="outline"
              disabled={index === 0}
              onClick={() => move(index, -1)}
            >
              Move link {index + 1} up
            </Button>
            <Button
              variant="outline"
              disabled={index === value.items.length - 1}
              onClick={() => move(index, 1)}
            >
              Move link {index + 1} down
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                onChange({
                  ...value,
                  items: value.items.filter(
                    (_, position) => position !== index,
                  ),
                })
              }
            >
              Remove link {index + 1}
            </Button>
          </div>
        </fieldset>
      ))}
      <Button
        variant="outline"
        disabled={value.items.length >= 100}
        onClick={() =>
          onChange({
            ...value,
            items: [
              ...value.items,
              { label: "", href: "/", parentId: null, isActive: true },
            ],
          })
        }
      >
        Add menu link
      </Button>
    </div>
  );
}
